import { rig } from './rig.js';
import { clamp, random, segmentDistance } from './math.js';
import { drop, equip } from './weapons.js';
import { breakPlatform } from './maps.js';

export const centerY = (f) => f.y - 44 * f.size;
export function enemies(g, a, b) {
  return a !== b && !(g.rules.mode === 'Teams' && a.team === b.team);
}
export function canHit(g, a, b) {
  return (
    !b.out &&
    !b.respawn &&
    !b.inv &&
    !b.dodge &&
    !b.mods.god &&
    (!a || enemies(g, a, b) || (g.rules.friendly && a !== b))
  );
}

export function forceAt(percent, power, charge = 0) {
  return power * (1 + charge * 0.73) * (0.77 + percent * 0.0145 + percent * percent * 0.000016);
}
export function hit(g, f, a, attack) {
  if (!canHit(g, a, f)) return false;
  const { dx, dy, charge = 0, type, w } = attack;
  const mult = a?.mods.strength ? 1.8 : 1;
  const damage = attack.damage * (1 + charge * 0.62) * g.rules.damage * mult;
  f.damage = Math.min(999, f.damage + damage);
  f.stats.taken += damage;
  if (a) {
    a.stats.dealt += damage;
    a.combo = a.comboTime && a.comboTarget === f.id ? a.combo + 1 : 1;
    a.comboTime = 0.94;
    a.comboTarget = f.id;
    a.stats.bestCombo = Math.max(a.stats.bestCombo, a.combo);
    f.lastHit = { id: a.id, time: g.time };
  }
  const len = Math.hypot(dx, dy) || 1;
  const strength =
    forceAt(f.damage, attack.power, charge) * g.rules.knockback * mult * (g.effect('super') ? 2.7 : 1);
  const carry = clamp((((a?.vx || 0) * dx) / len) * 0.13, -65, 120);
  const v = clamp(strength + carry, 60, 4800);
  const rapid = g.time - f.lastImpact < 0.26;
  f.hitChain = rapid ? f.hitChain + 1 : 1;
  f.lastImpact = g.time;
  const inertia = rapid ? 0.65 : 0.16;
  f.vx = clamp(f.vx * inertia + (dx / len) * v, -4900, 4900);
  f.vy = clamp(f.vy * inertia + (dy / len) * v, -4900, 4900);
  f.floor = null;
  const hard = v > 940 || charge > 0.72;
  if (hard) f.rig = rig(f, true);
  if (!f.armor || hard) f.stun = Math.max(f.stun, clamp(v / 2770 + 0.043, 0.065, 0.69));
  if (f.hitChain >= 4) {
    f.armor = 0.39;
    f.hitChain = 0;
    if (!hard) f.stun = Math.min(f.stun, 0.07);
  }
  f.hurt = 0.16;
  f.charging = false;
  f.windup = null;
  f.charge = 0;
  f.swing = 0;
  f.locked = 0;
  g.event(hard ? 'critical' : 'hit', f.x, centerY(f), {
    color: f.color,
    damage,
    dx,
    dy,
    v,
    w,
    attackType: type,
    target: f.id,
  });
  g.shake = Math.max(g.shake, clamp(v / 100, 2, 22));
  if (hard) g.stop = Math.max(g.stop, v > 1480 ? 0.079 : 0.046);
  if (g.effect('boom') && type !== 'blast')
    explode(g, {
      x: f.x,
      y: centerY(f),
      owner: a,
      w: { blast: 122, damage: 10, power: 356, color: '#ff922c' },
    });
  if (g.effect('oneHit')) g.eliminate(f);
  return true;
}

function aim(g, f, input) {
  const vertical = input.down ? 1 : input.up ? -1 : 0;
  let angle = vertical * (input.move ? 0.68 : 1.43);
  let best = vertical ? 0.38 : 0.265;
  for (const other of g.living) {
    if (!enemies(g, f, other)) continue;
    const dx = (other.x - f.x) * f.face;
    if (dx < 0) continue;
    const a = Math.atan2(centerY(other) - centerY(f), dx);
    if (Math.abs(a - angle) < best) {
      best = Math.abs(a - angle);
      angle = a;
    }
  }
  return angle;
}
function consume(g, f) {
  if (f.mods.ammo || g.effect('infinite')) return;
  if (--f.ammo <= 0) {
    g.event('empty', f.x, f.y);
    f.weapon = null;
    f.ammo = 0;
  }
}
function shoot(g, f, input, thrown = false) {
  f.inv = 0;
  const w = f.weapon;
  const angle = aim(g, f, input) - (w.gravity ? 0.31 : 0);
  f.aim = angle;
  for (let i = 0; i < (thrown ? 1 : w.count); i++) {
    const spread = w.count > 1 ? ((i / (w.count - 1)) * 2 - 1) * w.spread : random(-w.spread, w.spread);
    const dx = Math.cos(angle + spread) * f.face,
      dy = Math.sin(angle + spread);
    const speed = thrown ? 875 : w.speed;
    const x = f.x + dx * 36 * f.size,
      y = centerY(f) - 5 + dy * 36 * f.size + (w.dual && f.ammo % 2 ? 10 : 0);
    g.shots.push({
      x,
      y,
      vx: dx * speed + f.vx * 0.14,
      vy: dy * speed - (thrown ? 220 : 0),
      w,
      owner: f,
      thrown,
      ammo: f.ammo,
      age: 0,
      hit: new Set(),
      life: thrown ? 2 : w.life,
    });
  }
  f.vx -= f.face * (thrown ? 65 : w.recoil);
  f.vy -= Math.sin(angle) * (thrown ? 65 : w.recoil);
  f.pose = thrown || w.kind === 'throw' ? 'throw' : 'shoot';
  f.poseTime = 0;
  f.swing = 0.18;
  f.swingTime = 0.18;
  f.flash = 0.09;
  f.lastWeapon = w;
  f.cool = thrown ? 0.3 : w.rate;
  g.event(thrown ? 'throw' : 'fire', f.x + Math.cos(angle) * f.face * 58, centerY(f) + Math.sin(angle) * 58, {
    w,
    face: f.face,
  });
  if (thrown) equip(g, f, null);
  else consume(g, f);
}
function interact(g, f, input) {
  let best = 68 * f.size + 10,
    selected = null;
  for (const item of g.items) {
    if (item.lock === f && item.age < 0.8) continue;
    const dist = Math.hypot(f.x - item.x, centerY(f) - item.y);
    if (dist < best) {
      best = dist;
      selected = item;
    }
  }
  if (selected && (input.pick || (!f.weapon && g.rules.auto && !f.disarm))) {
    g.items.splice(g.items.indexOf(selected), 1);
    if (f.weapon) drop(g, f.weapon, f.x, f.y - 58, -f.face * 180, f, f.ammo);
    equip(g, f, selected.w, true);
    f.ammo = selected.ammo;
    f.disarm = 0.36;
  } else if (input.pick && f.weapon && !f.cool) {
    shoot(g, f, input, f.weapon.kind !== 'throw');
    f.disarm = 0.42;
  }
}
function beginSwing(g, f, input) {
  f.inv = 0;
  const w = f.weapon;
  const charge = clamp((f.charge - 0.16) / 0.78, 0, 1);
  const air = !f.floor;
  const kick = air || input.down || input.move || (f.combo % 2 === 1 && f.comboTime);
  const lift = input.up ? 2.35 : input.down && air ? -1.65 : (w?.lift ?? (kick ? 0.52 : 0.37));
  const wind = w?.id === 12 ? 0.145 : w?.id === 13 ? 0.074 : charge ? 0.092 : 0.043;
  f.lastWeapon = w;
  f.pose = w ? 'slash' : kick ? 'kick' : 'punch';
  f.poseTime = 0;
  f.swingTime = f.swing = wind + (w?.rate || 0.34) * 0.62;
  f.charging = false;
  f.charge = 0;
  f.attackBuffer = 0;
  f.cool = (w?.rate || (kick ? 0.34 : 0.27)) + charge * 0.22;
  f.aim = -Math.atan(lift);
  f.windup = {
    wait: wind,
    w,
    charge,
    lift,
    air,
    kick,
    reach: (w?.reach || (kick ? 111 : 92)) * f.size + charge * 23,
    damage: w?.damage || (kick ? 10 : 8),
    power: w?.power || (kick ? 375 : 308),
  };
  f.vx += f.face * (charge * 195 + (w?.recoil || 44));
  f.locked = wind + 0.04;
  g.event(w ? 'swing' : charge > 0.25 ? 'heavy' : kick ? 'kick' : 'punch', f.x, centerY(f), { w, charge });
}
function strike(g, f, s) {
  const { w, reach, lift, charge } = s;
  const x = f.x,
    y = centerY(f),
    dx = f.face,
    dy = -lift;
  const high = Math.abs(lift) > 1;
  const endX = x + dx * reach * (high ? 0.57 : 1),
    endY = y + (high ? Math.sign(dy) * reach : dy * reach * 0.34);
  g.box = { x, y, endX, endY, r: 31 * f.size, until: g.time + 0.13 };
  for (const target of g.living) {
    if (!canHit(g, f, target)) continue;
    const near = segmentDistance(target.x, centerY(target), x, y, endX, endY);
    if (near < (31 * f.size + 28 * target.size) ** 2 && (target.x - f.x) * dx > -33 * f.size) {
      hit(g, target, f, { ...s, dx, dy, type: w ? 'melee' : s.kick ? 'kick' : 'punch' });
    }
  }
  if (charge > 0.35 || w?.id === 12) {
    for (const p of g.stage.platforms)
      if (endX >= p.x && endX <= p.x + p.w && Math.abs(endY - p.y) < 90) breakPlatform(g, p);
  }
  if (w && f.weapon === w) consume(g, f);
}
export function act(g, f, input, dt) {
  if (f.windup) {
    f.windup.wait -= dt;
    if (f.windup.wait <= 0) {
      strike(g, f, f.windup);
      f.windup = null;
    }
    return;
  }
  if (input.pick || (g.rules.auto && !f.weapon && g.items.length)) interact(g, f, input);
  if (f.weapon && f.weapon.kind !== 'melee') {
    if ((input.attack || input.press) && !f.cool) shoot(g, f, input);
    return;
  }
  if (input.press && f.cool < 0.13) f.attackBuffer = 0.14;
  if (!f.cool && (f.attackBuffer || input.attack)) {
    f.charging = true;
    f.attackBuffer = 0;
  }
  if (f.charging) {
    f.charge += dt;
    if (!input.attack || input.release || f.charge >= 1.02) beginSwing(g, f, input);
  }
}
export function explode(g, s) {
  const { x, y, w, owner } = s;
  g.event('explosion', x, y, { color: w.color, r: w.blast });
  g.shake = Math.max(g.shake, 15);
  for (const f of g.living) {
    const dx = f.x - x,
      dy = centerY(f) - y;
    const d = Math.hypot(dx, dy);
    if (d > w.blast) continue;
    const scale = 1 - (0.5 * d) / w.blast;
    hit(g, f, owner, {
      dx: Math.sign(dx || 1) * Math.max(44, Math.abs(dx)),
      dy: Math.min(-35, dy - 39),
      damage: w.damage * scale,
      power: w.power * scale,
      w,
      type: 'blast',
    });
  }
  for (const p of g.stage.platforms)
    if (Math.abs(p.y - y) < w.blast && x >= p.x - 55 && x <= p.x + p.w + 55) breakPlatform(g, p);
}
export function projectiles(g, dt) {
  for (let i = g.shots.length - 1; i >= 0; i--) {
    const s = g.shots[i],
      { w, owner, thrown } = s;
    const x = s.x,
      y = s.y,
      r = thrown ? 16 : w.radius;
    s.age += dt;
    if (!s.stuck) {
      s.vy += dt * (thrown ? 1150 : w.gravity);
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    }
    let done = s.age >= s.life;
    for (const f of g.living) {
      if (done || s.hit.has(f.id) || !canHit(g, owner, f)) continue;
      const cy = clamp(s.y, f.y - 72 * f.size, f.y - 18 * f.size);
      if (segmentDistance(f.x, cy, x, y, s.x, s.y) > (r + 19 * f.size) ** 2) continue;
      s.hit.add(f.id);
      if (w.blast && !thrown) {
        done = true;
        break;
      }
      hit(g, f, owner, {
        damage: thrown ? 12 : w.damage,
        power: thrown ? 458 : w.power,
        dx: s.vx,
        dy: s.vy - Math.abs(s.vx) * 0.33,
        w,
        type: 'bullet',
      });
      done = thrown || !w.pierce;
    }
    if (!done && !s.stuck && (w.gravity || thrown || w.blast)) {
      for (const p of g.stage.platforms) {
        if (p.broken || s.x < p.x || s.x > p.x + p.w || y + r > p.y - p.dy + 0.5 || s.y + r < p.y) continue;
        s.y = p.y - r;
        if (thrown) done = true;
        else if (w.bounce) {
          s.vy = -s.vy * 0.57;
          s.vx *= 0.73;
        } else if (w.stick) s.stuck = true;
        else done = true;
        break;
      }
    }
    if (done || s.x < -250 || s.x > 1850 || s.y > 1120 || s.y < -400) {
      if (thrown && s.y < 880) drop(g, w, s.x, s.y, 0, owner, s.ammo);
      else if (w.blast && !thrown) explode(g, s);
      g.shots.splice(i, 1);
    }
  }
}
