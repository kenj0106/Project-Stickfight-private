import { clamp, distance, random } from './math.js';
import { enemies, centerY } from './combat.js';

export const LEVELS = ['Easy', 'Normal', 'Hard', 'Expert', 'Impossible'];
// Reactions, error radius, dodge chance and willingness to engage.
const ability = [
  [0.24, 54, 0.09, 0.59],
  [0.155, 33, 0.24, 0.75],
  [0.105, 20, 0.42, 0.84],
  [0.074, 11, 0.61, 0.93],
  [0.044, 4, 0.82, 0.99],
];
function nearestSafe(g, f) {
  let cost = Infinity,
    best;
  for (const p of g.stage.platforms) {
    if (p.broken) continue;
    const x = clamp(f.x, p.x + 46, p.x + p.w - 46);
    const value = Math.abs(x - f.x) + Math.abs(p.y - f.y) * 0.55 + (p.base ? 0 : 135);
    if (value < cost) {
      cost = value;
      best = { x, y: p.y };
    }
  }
  return best;
}
function over(p, x, margin = 0) {
  return !p.broken && x >= p.x + margin && x <= p.x + p.w - margin;
}
function chooseTarget(g, f, others) {
  let cost = Infinity,
    best;
  for (const o of others) {
    if (!enemies(g, f, o)) continue;
    const ally =
      g.rules.mode === 'Teams' && others.some((t) => t !== f && t.team === f.team && t.brain?.target === o);
    const value = distance(f, o) - Math.min(o.damage, 150) * 1.24 + (o.inv ? 490 : 0) + (ally ? 135 : 0);
    if (value < cost) {
      cost = value;
      best = o;
    }
  }
  return best;
}
export function think(g, f, dt) {
  if (f.role === 'Dummy') return { move: 0 };
  if (!f.brain) f.brain = { wait: 0, hold: 0, input: { move: 0 }, nextJump: 0, plan: 0 };
  const b = f.brain;
  b.wait -= dt;
  b.hold -= dt;
  b.nextJump -= dt;
  b.plan -= dt;
  const attack = b.hold > 0;
  if (b.wait > 0) return { ...b.input, attack };
  const [reaction, error, dodge, aggression] = ability[f.level ?? 1];
  b.wait = reaction * random(0.78, 1.19);
  const target = chooseTarget(g, f, g.living);
  b.target = target;
  const cmd = { move: 0, attack };
  const edges = {};
  if (!target) return cmd;
  const { platforms, warning } = g.stage;
  const safe = nearestSafe(g, f);
  const below = platforms.some((p) => over(p, f.x + f.vx * 0.13, 12) && p.y >= f.y - 8);
  if (b.crossUntil > g.time || (f.y < 450 && target.floor && Math.abs(target.x - f.x) < 250)) b.safe = null;
  else if (!f.floor && !below) b.safe = safe;
  if (f.floor || (b.safe && platforms.some((p) => over(p, f.x, 48) && p.y >= f.y - 8))) b.safe = null;
  const recover = !f.floor && (b.safe || f.y > 697);
  let goal = target;
  const dist = distance(f, target);
  if (!f.weapon && dist > 125 && !recover) {
    let best = Math.min(575, dist + 125);
    for (const item of g.items) {
      const cost = distance(item, f) - item.w.tier * 42;
      if (
        item.y > 200 &&
        item.y < 740 &&
        cost < best &&
        platforms.some((p) => over(p, item.x) && p.y >= item.y)
      ) {
        best = cost;
        goal = item;
      }
    }
  }
  if (goal !== target && distance(f, goal) < 102) edges.pick = true;
  if (b.plan <= 0) {
    b.plan = random(0.28, 0.61);
    b.off = random(-error, error);
    b.pressure = Math.random() < aggression;
    b.retreat = dist < 152 && (f.damage > 90 || f.weapon?.kind === 'gun') && Math.random() < 0.29;
  }
  let dx = goal.x - f.x + b.off,
    dy = goal.y - f.y;
  const ranged = f.weapon && f.weapon.kind !== 'melee';
  const danger = warning && [1, 2, 4, 5].includes(g.stage.id) && Math.abs(f.x - warning.x) < 105;
  const step = Math.sign(dx);
  const gap =
    f.floor &&
    !over(f.floor, f.x + step * 85) &&
    !platforms.some((p) => over(p, f.x + step * 91) && Math.abs(p.y - f.y) < 95);
  const chase = goal !== target || !ranged || dist > 535 || Math.abs(dy) > 94;
  if (recover) {
    dx = (b.safe || safe).x - f.x;
    dy = (b.safe || safe).y - f.y;
  } else if (danger) dx = (f.x > warning.x ? 1 : -1) * 137;
  else if ((b.retreat || (!b.pressure && dist < 168)) && f.floor && over(f.floor, f.x - step * 132, 24))
    dx = -step * 142;
  else if (!chase || (Math.abs(dx) < 53 && goal === target)) dx = 0;
  cmd.move = Math.abs(dx) > 13 ? Math.sign(dx) : 0;
  if (recover && Math.abs(dx) < 15) cmd.move = 0;
  const jump = () => {
    if (f.floor) b.crossUntil = g.time + 0.62;
    edges.jump = true;
    b.nextJump = 0.27;
  };
  if (!f.stun && b.nextJump <= 0 && f.y > (g.gravity < 0.85 ? 140 : 35)) {
    if (recover && (f.y > safe.y - 25 || f.wallTime || (f.vy > 80 && dy < 90))) {
      if (f.jumps || f.wallTime || f.coyote) jump();
      else if (!f.dodgeCool && f.vy > 0 && Math.abs(dx) > 150) edges.dodge = true;
    } else if (
      f.floor &&
      ((dy < -94 && Math.abs(dx) < 370) || (gap && cmd.move === step && Math.abs(dx) > 110) || danger)
    )
      jump();
    else if (!f.floor && f.jumps && f.vy > 25 && dy < -108 && Math.abs(dx) < 245) jump();
    else if (f.floor && !f.floor.base && dy > 105 && Math.abs(dx) < 220) edges.fall = true;
  }
  if (!recover && !f.dodgeCool && !f.charging && f.floor && Math.random() < dodge) {
    const threat = g.shots.some(
      (s) =>
        s.owner !== f &&
        Math.abs(s.y - centerY(f)) < 64 &&
        Math.abs(s.x - f.x) < 230 &&
        (f.x - s.x) * s.vx > 0
    );
    if (threat || (dist < 132 && (target.windup || target.charge > 0.3))) {
      const through = Math.sign(target.x - f.x) || 1;
      if (over(f.floor, f.x + through * 155, 8)) {
        cmd.move = through;
        edges.dodge = true;
      } else if (b.nextJump <= 0) jump();
    }
  }
  const tx = target.x - f.x,
    ty = centerY(target) - centerY(f);
  const range = ranged
    ? f.weapon.id === 3
      ? 270
      : f.weapon.gravity
        ? 430
        : 830
    : (f.weapon?.reach || 101) + 26;
  if (
    !recover &&
    !edges.dodge &&
    !f.stun &&
    !f.cool &&
    !f.windup &&
    !attack &&
    b.pressure &&
    dist < range &&
    !target.inv
  ) {
    const angle = Math.atan2(ty + random(-error, error), Math.abs(tx));
    const vertical = Math.abs(angle) > 0.99;
    if (!ranged || vertical || Math.abs(angle) < 0.86) {
      cmd.move = vertical && Math.sign(tx) === f.face ? 0 : Math.sign(tx);
      cmd.up = angle < -0.42;
      cmd.down = angle > 0.42;
      edges.press = true;
      if (!ranged && !f.charging && Math.random() < (target.damage > 53 ? 0.29 : 0.12)) {
        b.hold = random(0.26, 0.63);
        cmd.attack = true;
      } else cmd.attack = !!ranged;
    }
  }
  if (g.gravity <= 0 && f.y < goal.y - 105) cmd.down = true;
  b.input = { ...cmd, attack: false };
  return { ...cmd, ...edges };
}
