import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game, STEP, slots } from '../js/game.js';
import { canHit, forceAt, hit } from '../js/combat.js';
import { command, powers, globals, events } from '../js/chaos.js';
import { WEAPONS, drop, equip, randomWeapon } from '../js/weapons.js';
import { MAPS, breakPlatform } from '../js/maps.js';
import { Input, conflict } from '../js/input.js';
import { initial, blankRecord, record, compact } from '../js/storage.js';
import { seed } from '../js/art.js';

function match(rules = {}, players = slots()) {
  const g = new Game({ frequency: 0, hazards: false, map: 7, ...rules }, players);
  g.countdown = 0;
  for (const f of g.fighters) f.role = 'Human';
  return g;
}
function tick(g, n = 1, p1 = {}, p2 = {}) {
  for (let i = 0; i < n; i++) g.step(STEP, (id) => (id ? p2 : p1));
}
function sideBySide(g, dist = 94) {
  const [f, b] = g.fighters;
  f.x = 620;
  b.x = f.x + dist;
  return [f, b];
}
const attack = { damage: 11, power: 375, dx: 1, dy: -0.5 };
test('Keyboard queues fast taps, rejects conflicts and handles all four players together', () => {
  const s = structuredClone(initial),
    input = new Input(s);
  const g = match(
    { mode: 'Free for all' },
    slots().map((p) => ({ ...p, role: 'Human' }))
  );
  for (const keys of s.keys) {
    input.key(keys[1], true);
    input.key(keys[2], true);
    input.key(keys[2], false);
  }
  const xs = g.fighters.map((f) => f.x);
  for (let i = 0; i < 16; i++) g.step(STEP, (id) => input.read(id));
  for (const [i, f] of g.fighters.entries()) {
    assert.ok(f.vy < 0);
    assert.ok(f.x > xs[i]);
    assert.equal(f.jumps, 1);
  }
  input.clear();
  assert.equal(input.read(0).move, 0);
  assert.equal(conflict(s, 'KeyD'), 'Player 1');
  assert.equal(conflict(s, 'Escape'), 'Reserved key');
  assert.equal(conflict(s, 'F2'), 'Admin shortcut');
  for (const c of compact) assert.equal(conflict(s, c), undefined);
});
test('Double jump, fast fall and buffered landing', () => {
  const g = match(),
    f = g.fighters[0];
  f.x = 800;
  tick(g, 1, { jump: true });
  assert.ok(f.vy < 0);
  tick(g, 27);
  tick(g, 1, { jump: true });
  assert.equal(f.jumps, 0);
  tick(g, 12);
  const v = f.vy;
  tick(g, 1, { jump: true });
  assert.ok(f.vy > v);
  tick(g, 40);
  tick(g, 1, { down: true });
  assert.ok(f.vy >= 1000);
  f.y = 605;
  f.vy = 380;
  tick(g, 1, { jump: true });
  tick(g, 11);
  assert.ok(f.vy < 0);
  assert.ok(!f.floor);
});
test('Coyote jump, wall jump and dropping through upper ledges', () => {
  const g = match(),
    f = g.fighters[0];
  f.x = 248;
  tick(g, 12, { move: -1 });
  assert.equal(f.floor, null);
  assert.ok(f.coyote);
  tick(g, 1, { jump: true });
  assert.ok(f.vy < 0);
  assert.equal(f.jumps, 1);
  Object.assign(f, { x: 232, y: 657, vx: 100, vy: 100, coyote: 0, jumps: 0 });
  tick(g, 2, { move: 1 });
  assert.ok(f.wallTime > 0);
  tick(g, 1, { jump: true });
  assert.ok(f.vx < 0 && f.vy < 0);
  Object.assign(f, { floor: g.stage.platforms[1], x: 577, y: 430, vx: 0, vy: 0 });
  tick(g, 3, { fall: true });
  assert.equal(f.floor, null);
  assert.ok(f.y > 430);
});
test('Dashes and defensive dodges have limited immunity and a cooldown', () => {
  for (const move of [0, 1]) {
    const g = match(),
      [f, b] = g.fighters;
    tick(g, 1, { move, dodge: true });
    assert.equal(canHit(g, b, f), false);
    assert.equal(Math.sign(f.vx), move ? 1 : -1);
    tick(g, 21);
    assert.equal(canHit(g, b, f), true);
    tick(g, 1, { move, dodge: true });
    assert.equal(f.dodge, 0);
  }
});
test('Knockback grows beyond 100% without an automatic KO', () => {
  const g = match(),
    [f, b] = g.fighters;
  for (const n of [0, 25, 50, 75, 100, 150]) assert.ok(forceAt(n + 25, 325) > forceAt(n, 325));
  b.damage = 95;
  hit(g, b, f, attack);
  assert.equal(b.stocks, 3);
  assert.equal(b.damage, 106);
  assert.ok(b.vx > 0 && b.vy < 0);
  assert.equal(f.stats.dealt, b.stats.taken);
  assert.ok(forceAt(121, 325, 1) > forceAt(121, 325));
});
test('Charged attack is stronger than a tap and uses a longer cooldown', () => {
  const light = match(),
    heavy = match();
  const [l, b] = sideBySide(light),
    [h, t] = sideBySide(heavy);
  tick(light, 1, { press: true });
  tick(light, 9);
  tick(heavy, 103, { attack: true });
  tick(heavy, 1, { release: true });
  tick(heavy, 13);
  assert.ok(b.damage > 0);
  assert.ok(t.damage > b.damage);
  assert.ok(t.vx > b.vx);
  assert.ok(h.cool > l.cool);
  assert.ok(heavy.stop > 0);
});
test('Combos chain and rapid hitstun has a limit', () => {
  const g = match(),
    [f, b] = sideBySide(g);
  for (let i = 0; i < 4; i++) hit(g, b, f, attack);
  assert.equal(f.combo, 4);
  assert.ok(b.armor);
  assert.ok(b.stun <= 0.07);
  tick(g, 119);
  assert.equal(f.combo, 0);
});
test('Crossing a blast edge spends one life, tracks KOs and respawns safely', () => {
  const g = match({ stocks: 2 }),
    [f, b] = g.fighters;
  hit(g, b, f, attack);
  b.x = 1730;
  tick(g);
  assert.equal(f.stats.kills, 1);
  assert.equal(b.stocks, 1);
  assert.ok(b.respawn);
  tick(g, 183);
  assert.equal(b.damage, 0);
  assert.ok(b.inv);
  assert.equal(hit(g, b, f, attack), false);
  tick(g, 222);
  assert.equal(hit(g, b, f, attack), true);
  b.y = 1100;
  tick(g);
  assert.ok(g.finished);
  assert.ok(g.won(f));
  assert.equal(b.stats.deaths, 2);
});
test('Training has unlimited lives, a dummy and independent damage controls', () => {
  const g = match({ mode: 'Training', stocks: 1 }),
    [f, b] = g.fighters;
  b.role = 'Dummy';
  const x = b.x;
  for (let i = 0; i < 6; i++) {
    f.x = -400;
    tick(g, 72);
  }
  assert.ok(!g.finished);
  assert.equal(f.stocks, 1);
  assert.equal(b.x, x);
  command(g, 'damage', { target: 1, value: 430 });
  assert.equal(b.damage, 430);
});
test('Team damage filtering, team victory and team standings', () => {
  const players = slots().map((p) => ({ ...p, role: 'Human' }));
  const g = match({ mode: 'Teams', stocks: 1 }, players),
    [a, b, c, d] = g.fighters;
  assert.equal(canHit(g, a, c), false);
  g.rules.friendly = true;
  assert.ok(canHit(g, a, c));
  g.eliminate(b);
  g.checkWin();
  assert.ok(!g.finished);
  g.eliminate(d);
  g.checkWin();
  assert.ok(g.won(a) && g.won(c));
  assert.ok(!g.won(b));
});
test('Time ties enter sudden death, simultaneous KOs are replayed', () => {
  const g = match({ duration: 0.1 });
  tick(g, 15);
  assert.ok(g.sudden && !g.finished);
  for (const f of g.fighters) {
    assert.equal(f.damage, 180);
    assert.equal(f.stocks, 1);
    f.x = -299;
  }
  tick(g);
  assert.equal(g.living.length, 2);
  g.fighters[0].x = -280;
  tick(g);
  assert.equal(g.winner, 1);
});
test('Time limit resolves by stocks then damage', () => {
  const g = match({ duration: 0.05 });
  g.fighters[1].damage = 30;
  tick(g, 10);
  assert.equal(g.winner, 0);
  assert.ok(g.finished);
});
test('Automatic and manual pickup, replacement, throws, despawn and rarity', () => {
  const g = match({ auto: false }),
    [f] = g.fighters;
  drop(g, WEAPONS[0], f.x, f.y - 43);
  tick(g);
  assert.equal(f.weapon, null);
  tick(g, 1, { pick: true });
  assert.equal(f.weapon.id, 0);
  drop(g, WEAPONS[1], f.x, f.y - 44);
  tick(g, 1, { pick: true });
  assert.equal(f.weapon.id, 1);
  tick(g, 1, { pick: true });
  assert.equal(f.weapon, null);
  assert.ok(g.shots[0].thrown);
  g.items = [];
  g.shots = [];
  g.rules.auto = true;
  tick(g, 65);
  drop(g, WEAPONS[10], f.x, f.y - 42);
  tick(g);
  assert.equal(f.weapon.id, 10);
  drop(g, WEAPONS[3], 800);
  tick(g, 1810);
  assert.equal(g.items.length, 0);
  for (const [i, tier] of ['Common', 'Rare', 'Epic'].entries()) assert.equal(randomWeapon(tier).tier, i + 1);
});
for (const w of WEAPONS)
  test(w.name + ' lands a hit, spends ammunition and respects cooldown', () => {
    const g = match(),
      [f, b] = sideBySide(g, 87);
    equip(g, f, w);
    tick(g, 1, { attack: true, press: true });
    tick(g, 1, { release: true });
    assert.ok(f.cool > 0);
    const shots = g.shots.length;
    tick(g, 1, { attack: true, press: true });
    assert.ok(g.shots.length <= shots);
    tick(g, 100);
    assert.ok(f.stats.dealt > 0);
    assert.ok(b.stats.taken > 0);
    assert.equal(f.ammo, w.ammo - 1);
  });
for (const [map, stage] of MAPS.entries())
  test(stage.name + ' hosts a complete bot free-for-all', () => {
    const old = Math.random;
    Math.random = seed(999 + map);
    try {
      const g = new Game(
        { mode: 'Free for all', map, stocks: 2, duration: 120 },
        slots().map((p) => ({ ...p, role: 'Bot', level: (map + p.id) % 5 }))
      );
      for (let k = 0; k < 16000 && !g.finished; k++) g.step();
      assert.ok(g.finished && g.time < 120);
      assert.equal(g.ranked()[0].id, g.winner);
      assert.ok(g.fighters.some((f) => f.stats.pickups));
      for (const f of g.fighters) {
        assert.ok(Number.isFinite(f.x + f.y + f.vx + f.vy));
        assert.ok(f.stats.dealt > 0);
      }
    } finally {
      Math.random = old;
    }
  });
test('Moving platforms carry a fighter and fragile ledges break and return', () => {
  const g = match({ map: 4, hazards: true }),
    p = g.stage.platforms[3],
    f = g.fighters[0];
  Object.assign(f, { floor: p, x: p.x + 90, y: p.y });
  tick(g, 80);
  assert.ok(p.y !== p.y0);
  assert.equal(f.y, p.y);
  g.changeMap(3);
  const ice = g.stage.platforms.find((ledge) => ledge.fragile);
  for (let i = 0; i < 3; i++) breakPlatform(g, ice);
  assert.ok(ice.broken);
  tick(g, 612);
  assert.equal(ice.broken, 0);
  assert.equal(ice.hp, 3);
});
test('Every player toggle and global modifier activates and resets', () => {
  const g = match();
  for (const k of Object.keys(powers)) {
    command(g, k);
    assert.ok(g.fighters[0].mods[k]);
    command(g, k);
    assert.ok(!g.fighters[0].mods[k]);
  }
  for (const k of Object.keys(globals)) {
    command(g, k);
    assert.ok(g.effect(k));
    tick(g);
    command(g, 'reset');
    assert.equal(Object.keys(g.effects).length, 0);
  }
});
test('Timed pause expires, zero gravity is reversible, history is bounded', () => {
  const g = match();
  command(g, 'speedWorld', { value: 0, seconds: 0.25 });
  tick(g, 20);
  assert.equal(g.time, 0);
  tick(g, 20);
  assert.ok(g.time > 0);
  command(g, 'gravity', { value: 0 });
  assert.equal(g.gravity, 0);
  command(g, 'undo');
  assert.equal(g.gravity, 1);
  for (let i = 0; i < 44; i++) command(g, 'warp');
  assert.equal(g.history.length, 36);
});
test('Local events, admin actions, restore and adding bots', () => {
  for (const key of Object.keys(events)) {
    const g = match();
    command(g, key);
    tick(g, 10);
    command(g, 'undo');
    assert.equal(g.time, 0);
    assert.equal(g.fighters[0].damage, 0);
    assert.equal(g.fighters[0].weapon, null);
  }
  const g = match();
  command(g, 'map', { value: 3 });
  assert.equal(g.stage.id, 3);
  command(g, 'add');
  command(g, 'add');
  command(g, 'add');
  assert.equal(g.fighters.length, 4);
  command(g, 'eliminate');
  assert.ok(g.fighters[0].respawn);
  command(g, 'revive');
  assert.equal(g.living.length, 4);
  command(g, 'launch');
  assert.ok(g.fighters[0].vy < 0);
  command(g, 'size', { value: 2 });
  tick(g);
  assert.equal(g.fighters[0].size, 2);
  command(g, 'give', { value: 6 });
  assert.equal(g.fighters[0].weapon.id, 6);
  command(g, 'reset');
  assert.equal(g.fighters[0].size, 1);
});
test('Profiles only credit humans, unlock rewards and cap history', () => {
  const g = match({ stocks: 1 }),
    book = structuredClone(blankRecord);
  const [f, b] = g.fighters;
  b.role = 'Bot';
  hit(g, b, f, attack);
  g.eliminate(b);
  g.checkWin();
  const badges = record(g, book);
  assert.equal(book.profiles[1].matches, 0);
  assert.equal(book.profiles[0].wins, 1);
  assert.equal(badges.length, 2);
  for (let i = 0; i < 27; i++) record(g, book);
  assert.equal(book.history.length, 20);
});
test('Impact events retain hit type, source and critical strength for audio, VFX and tutorial', () => {
  const g = match(),
    [a, b] = sideBySide(g);
  const list = [];
  g.onEvent = (e) => list.push(e);
  tick(g, 1, { press: true });
  tick(g, 9);
  assert.deepEqual(
    list.map((e) => e.type),
    ['punch', 'hit']
  );
  assert.equal(list[1].attackType, 'punch');
  b.damage = 260;
  hit(g, b, a, { ...attack, type: 'melee' });
  assert.equal(list.at(-1).type, 'critical');
  assert.ok(list.at(-1).v > 940);
});
test('Swapping a partial magazine does not refill it', () => {
  const g = match({ auto: false }),
    [f] = g.fighters;
  equip(g, f, WEAPONS[4]);
  f.ammo = 1;
  drop(g, WEAPONS[2], f.x, f.y - 46);
  tick(g, 1, { pick: true });
  assert.equal(g.items[0].ammo, 1);
});
test('Fast and slow motion retain fixed simulation quanta', () => {
  for (const scale of [1.6, 0.45]) {
    const g = match();
    command(g, 'speedWorld', { value: scale });
    const simulate = g.simulate.bind(g);
    g.simulate = (dt, read) => {
      assert.equal(dt, STEP);
      simulate(dt, read);
    };
    tick(g, 120);
    assert.ok(Math.abs(g.time - scale) <= STEP + 0.0001);
  }
});
test('Active hero attacks cancel respawn protection', () => {
  const g = match(),
    [f] = g.fighters;
  g.spawn(f, true);
  assert.ok(f.inv);
  tick(g, 1, { press: true });
  assert.equal(f.inv, 0);
});
test('Pinned rigs stay finite while a fighter tumbles at extreme damage', () => {
  const g = match(),
    [f, b] = g.fighters;
  b.damage = 155;
  hit(g, b, f, attack);
  assert.ok(b.rig);
  tick(g, 27);
  for (const p of b.rig.pts) assert.ok(Number.isFinite(p.x + p.y + p.vx + p.vy));
  assert.equal(b.rig.pts[1].y, -58);
});
