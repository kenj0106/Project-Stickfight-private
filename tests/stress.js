import { Game, slots } from '../js/game.js';
import { command, powers, globals, events } from '../js/chaos.js';
import { pick } from '../js/math.js';
import { seed } from '../js/art.js';
import assert from 'node:assert/strict';
const rand = (Math.random = seed(108));
const tests = Object.keys({ ...powers, ...globals, ...events }).concat([
  'launch',
  'damage',
  'warp',
  'random',
  'reset',
  'give',
  'map',
  'speedWorld',
  'gravity',
  'revive',
  'size',
  'undo',
  'add',
  'eliminate',
  'sudden',
]);
let maxShots = 0,
  steps = 0,
  actions = 0;
for (let i = 0; i < 60; i++) {
  const g = new Game(
    { map: i % 8, mode: 'Free for all', stocks: 5, frequency: 2 },
    slots().map((p) => ({ ...p, role: 'Bot', level: (p.id + i) % 5 }))
  );
  for (let j = 0; j < 12000 && !g.finished; j++) {
    if (j > 360 && j % 175 === 0) {
      const key = pick(tests);
      const v = {
        map: Math.floor(rand() * 8),
        damage: rand() * 999,
        gravity: pick([-0.5, 0, 0.8, 1.85]),
        speedWorld: pick([0, 0.45, 1.6]),
        give: Math.floor(rand() * 19),
        size: rand() * 2 + 0.34,
      };
      command(g, key, { target: Math.floor(rand() * 4), seconds: 5, value: v[key] });
      actions++;
    }
    g.step();
    steps++;
    maxShots = Math.max(maxShots, g.shots.length);
    for (const p of [...g.fighters, ...g.shots, ...g.items])
      assert.ok(Number.isFinite(p.x + p.y + p.vx + p.vy));
    assert.ok(g.items.length <= 32 && g.history.length <= 36 && g.shots.length < 120);
  }
}
console.log({ steps, actions, maxShots });
