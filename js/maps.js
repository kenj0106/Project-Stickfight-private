import { clamp, pick } from './math.js';

// Rectangles use left, top, width. Only the thick bases block wall jumps.
// Fragile ledges respawn. Motion is sinusoidal around the rest position.
const base = (x, y, w) => ({ x, y, w, base: true });
const ledge = (x, y, w, extra) => ({ x, y, w, ...extra });
export const MAPS = [
  {
    name: 'Skyline',
    sub: 'Sunset rooftops',
    hazard: 'Gusts',
    color: '#ff9061',
    ground: [base(240, 665, 1120), ledge(310, 485, 280), ledge(1010, 485, 280), ledge(665, 335, 270)],
  },
  {
    name: 'Volcano',
    sub: 'Molten basin',
    hazard: 'Lava jets',
    color: '#ff6746',
    ground: [
      base(160, 635, 430),
      base(1010, 635, 430),
      base(610, 555, 380),
      ledge(325, 385, 235, { fragile: true }),
      ledge(1040, 385, 235, { fragile: true }),
    ],
  },
  {
    name: 'Neon City',
    sub: 'Midnight district',
    hazard: 'Laser sweep',
    color: '#ff64d4',
    ground: [
      base(375, 660, 850),
      ledge(125, 505, 290),
      ledge(1185, 505, 290),
      ledge(615, 385, 370, { mx: 150 }),
    ],
  },
  {
    name: 'Ice Mountain',
    sub: 'Glacial divide',
    hazard: 'Thin ice',
    color: '#8bf5ff',
    ice: true,
    ground: [
      base(190, 655, 510),
      base(900, 655, 510),
      ledge(665, 625, 270, { fragile: true }),
      ledge(355, 435, 265),
      ledge(980, 435, 265),
      ledge(690, 285, 220, { fragile: true }),
    ],
  },
  {
    name: 'Factory',
    sub: 'Steelworks',
    hazard: 'Pistons',
    color: '#ffc05c',
    ground: [
      base(185, 655, 385),
      base(1030, 655, 385),
      base(610, 625, 380),
      ledge(320, 390, 250, { my: 115 }),
      ledge(1030, 390, 250, { my: -115 }),
      ledge(685, 330, 230),
    ],
  },
  {
    name: 'Outer Space',
    sub: 'Orbital station',
    hazard: 'Meteors',
    color: '#b3a1ff',
    gravity: 0.69,
    ground: [
      base(480, 645, 640),
      base(115, 535, 245),
      base(1240, 535, 245),
      ledge(640, 365, 320, { my: 70 }),
    ],
  },
  {
    name: 'Forest Ruins',
    sub: 'Lost sanctuary',
    hazard: 'Crumbling stone',
    color: '#8bf096',
    ground: [
      base(215, 675, 1170),
      ledge(255, 440, 255, { fragile: true }),
      ledge(1090, 440, 255, { fragile: true }),
      ledge(620, 505, 360),
      ledge(640, 270, 320, { fragile: true }),
    ],
  },
  {
    name: 'The Void',
    sub: 'Pure competition',
    hazard: 'None',
    color: '#a598ff',
    ground: [base(245, 625, 1110), ledge(480, 430, 230), ledge(890, 430, 230)],
  },
];
export function makeStage(id) {
  const map = MAPS[id];
  return {
    ...map,
    id,
    platforms: map.ground.map((p) => ({
      ...p,
      h: p.base ? 58 : 23,
      x0: p.x,
      y0: p.y,
      w0: p.w,
      dx: 0,
      dy: 0,
      hp: 3,
      broken: 0,
    })),
    warning: null,
  };
}
export function spawnPoint(stage, index, count) {
  const xs = [[800], [465, 1135], [365, 1235, 800], [345, 1255, 625, 975]][count - 1];
  const target = xs[index];
  const candidates = stage.platforms.filter((p) => !p.broken && p.base);
  let best,
    cost = Infinity;
  for (const p of candidates) {
    const x = clamp(target, p.x + 50, p.x + p.w - 50);
    const score = Math.abs(x - target);
    if (score < cost) {
      best = { x, y: p.y, floor: p };
      cost = score;
    }
  }
  return best;
}

export function breakPlatform(game, p) {
  if (!p.fragile || !game.rules.hazards || p.broken) return;
  if (--p.hp > 0) return;
  p.broken = 5;
  game.event('shatter', p.x + p.w / 2, p.y, { color: game.stage.color });
}
export function updateStage(game, dt) {
  const { stage, time, rules } = game;
  const shrink = game.effect('shrink') ? Math.min(0.76, game.effectAge('shrink') * 0.018) : 0;
  for (const p of stage.platforms) {
    const oldX = p.x,
      oldY = p.y;
    if (p.broken > 0 && (p.broken = Math.max(0, p.broken - dt)) === 0) p.hp = 3;
    p.w = p.w0 * (1 - shrink);
    p.x = 800 + (p.x0 - 800) * (1 - shrink) + (p.mx || 0) * Math.sin(time * 1.12);
    p.y = p.y0 + (p.my || 0) * Math.sin(time * 1.3);
    p.dx = p.x - oldX;
    p.dy = p.y - oldY;
  }
  if (!rules.hazards || game.sudden) {
    stage.warning = null;
    return;
  }
  const cycle = time % 7;
  const id = stage.id;
  if (![0, 1, 2, 4, 5].includes(id)) return;
  if (cycle < 4.9) {
    stage.warning = null;
    return;
  }
  if (!stage.warning) {
    const x = pick([375, 800, 1225]);
    stage.warning = { x, sign: Math.random() < 0.5 ? 1 : -1, hit: new Set(), active: false };
    game.event('warning', x, 500);
  }
  const zone = stage.warning;
  zone.active = cycle >= 6.15;
  zone.progress = (cycle - 6.15) / 0.85;
  if (!zone.active) return;
  if (id === 5 && !zone.fired) {
    game.meteor(zone.x);
    zone.fired = true;
  }
  for (const f of game.living) {
    if (id === 0 && !f.floor && !f.mods.freeze) f.vx += zone.sign * dt * 420;
    if (![1, 2, 4].includes(id) || zone.hit.has(f)) continue;
    if (Math.abs(zone.x - f.x) < 68 && f.y > 280 && f.y < 800) {
      game.hit(f, null, {
        damage: 14,
        power: 570,
        dx: id === 2 ? zone.sign : 0.28 * zone.sign,
        dy: -1,
        type: 'hazard',
      });
      zone.hit.add(f);
    }
  }
}
