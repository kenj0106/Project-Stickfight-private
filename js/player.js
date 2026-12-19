import { integrateRig } from './rig.js';
import { clamp, approach } from './math.js';
import { breakPlatform } from './maps.js';
import { act } from './combat.js';

export const COLORS = ['#FFD600', '#2196F3', '#FF6D00', '#00E676'];
export const idle = { move: 0 };
export function fighter(slot, stocks) {
  return {
    ...slot,
    stocks,
    color: COLORS[slot.id],
    mods: {},
    size: 1,
    gravity: 1,
    stats: { kills: 0, deaths: 0, dealt: 0, taken: 0, pickups: 0, bestCombo: 0, streak: 0, bestStreak: 0 },
    damage: 0,
    respawn: 0,
    out: false,
    combo: 0,
    comboTime: 0,
    lastHit: null,
    deadAt: 0,
  };
}
const clocks = [
  'cool',
  'stun',
  'dodge',
  'dodgeCool',
  'coyote',
  'buffer',
  'dropTime',
  'jumpFx',
  'land',
  'swing',
  'inv',
  'pickup',
  'wallTime',
  'locked',
  'armor',
  'comboTime',
  'hurt',
  'disarm',
  'flash',
  'tap',
  'attackBuffer',
];
export function place(f, point, protection = 0) {
  for (const key of clocks) f[key] = 0;
  Object.assign(f, point, {
    vx: 0,
    vy: 0,
    face: point.x <= 800 ? 1 : -1,
    run: 0,
    jumps: 1,
    wall: 0,
    walk: 0,
    inv: protection,
    damage: 0,
    out: false,
    respawn: 0,
    combo: 0,
    lastHit: null,
    weapon: null,
    ammo: 0,
    charge: 0,
    charging: false,
    windup: null,
    pose: 'idle',
    aim: 0,
    poseTime: 0,
    spin: 0,
    hitChain: 0,
    lastImpact: -5,
    rig: null,
    brain: null,
    moveDir: 0,
  });
}
export function moveFighter(g, f, input, dt) {
  f.size = (f.mods.size || 1) * (g.effect('tiny') ? 0.47 : g.effect('giant') ? 1.85 : 1);
  if (f.mods.freeze) return;
  for (const k of clocks) if (f[k] > 0) f[k] = Math.max(0, f[k] - dt);
  if (!f.comboTime) f.combo = 0;
  if (f.floor) {
    const p = f.floor;
    if (p.broken || f.x < p.x - 8 || f.x > p.x + p.w + 8) f.floor = null;
    else {
      f.x += p.dx;
      f.y = p.y;
      f.jumps = 1;
      f.coyote = 0.098;
    }
  }
  if (f.stun || f.mods.root)
    input = f.mods.root && !f.stun ? { ...input, move: 0, jump: false, dodge: false, fall: false } : idle;
  if (input.jump) f.buffer = 0.125;
  if (input.fall && f.floor && !f.floor.base) {
    f.floor = null;
    f.coyote = 0;
    f.dropTime = 0.19;
    f.y += 6;
    f.vy = 280;
  }
  const dir = input.move || 0;
  if (dir && !f.dodge && !f.locked && !f.windup) f.face = dir;
  if (input.dodge && !f.dodgeCool && !f.windup) {
    f.dodge = 0.16;
    f.dodgeCool = 0.84;
    f.charging = false;
    f.charge = 0;
    f.buffer = 0;
    f.vx = (dir || -f.face) * (dir ? 840 : 515);
    f.vy = 0;
    g.event(dir ? 'dash' : 'dodge', f.x, f.y - 32, { color: f.color });
  }
  const gravity = g.gravity * f.gravity;
  if (
    f.buffer &&
    !f.stun &&
    !f.dodge &&
    !f.locked &&
    (f.coyote || f.wallTime || f.jumps || f.mods.jumps || gravity <= 0)
  ) {
    const wall = f.wallTime && !f.coyote;
    const air = !f.coyote && !wall;
    if (air) f.jumps = Math.max(0, f.jumps - 1);
    if (wall) {
      f.vx = -f.wall * 515;
      f.face = -f.wall;
      f.locked = 0.13;
    }
    f.vy = -(air ? 786 : 880) * (g.effect('leap') ? 1.48 : 1);
    f.floor = null;
    f.coyote = f.buffer = f.wallTime = 0;
    f.jumpFx = 0.24;
    f.flipped = air;
    g.event(air ? 'double' : 'jump', f.x, f.y, { color: f.color });
  }
  if (!f.stun && !f.dodge) {
    if (!f.mods.root) act(g, f, input, dt);
    else act(g, f, { ...input, pick: false }, dt);
    if (!f.locked) {
      f.walk = dir && f.moveDir === dir ? f.walk + dt : 0;
      f.moveDir = dir;
      const speed = (f.walk < 0.108 ? 235 : 403) * (f.mods.speed ? 1.85 : 1) * (f.charging ? 0.6 : 1);
      const accel = f.floor ? (g.stage.ice && g.rules.hazards ? 1030 : 4350) : dir ? 2240 : 1070;
      f.vx = approach(f.vx, dir * speed, accel * dt);
    }
  } else if (f.stun) {
    if (f.rig) integrateRig(f.rig, dt);
    f.spin += dt * clamp(f.vx * 0.008, -16, 16);
    f.vx *= Math.exp(-(f.floor ? 2.6 : 0.48) * dt);
  }
  if (!f.stun) {
    f.spin = 0;
    f.rig = null;
  }
  if (!f.dodge) {
    f.vy += dt * 2020 * gravity;
    if (input.down && !f.stun && !f.floor && (f.vy > -130 || gravity <= 0)) f.vy = Math.max(f.vy, 1000);
    if (!f.stun) f.vy = Math.min(1320, f.vy);
  }
  const x = f.x,
    y = f.y;
  f.x += f.vx * dt;
  f.y += f.vy * dt;
  const old = f.floor;
  f.floor = null;
  for (const p of g.stage.platforms) {
    if (p.broken) continue;
    if (
      f.x >= p.x - 7 &&
      f.x <= p.x + p.w + 7 &&
      (!f.dropTime || p.base) &&
      y <= p.y - p.dy + 1.5 &&
      f.y >= p.y &&
      f.vy >= 0
    ) {
      if (!old && f.vy > 320) {
        g.event('land', f.x, p.y, { color: f.color });
        f.land = 0.135;
        if (f.vy > 600) breakPlatform(g, p);
      }
      f.floor = p;
      f.y = p.y;
      f.vy = 0;
      f.jumps = 1;
      f.coyote = 0.098;
    } else if (p.base && y > p.y + 2 && y - 69 * f.size < p.y + p.h && !f.stun) {
      const side = x <= p.x && f.x >= p.x - 12 ? 1 : x >= p.x + p.w && f.x <= p.x + p.w + 12 ? -1 : 0;
      if (side) {
        f.x = side === 1 ? p.x - 12 : p.x + p.w + 12;
        f.wall = side;
        f.wallTime = 0.106;
        f.vx = 0;
        f.vy = Math.min(f.vy, 380);
      }
    }
  }
  f.run += Math.abs(f.x - x) / 22;
  f.poseTime += dt;
}
