import { clamp, pick, random, clock } from './math.js';
import { WEAPONS, equip } from './weapons.js';
import { fighter } from './player.js';
import { MAPS } from './maps.js';

export const powers = {
  god: 'God mode',
  lives: 'Infinite lives',
  ammo: 'Infinite ammo',
  jumps: 'Infinite jumps',
  speed: 'Super speed',
  strength: 'Super strength',
  freeze: 'Freeze',
  root: 'Disable movement',
};
export const globals = {
  infinite: 'Infinite weapons',
  rain: 'Weapon rain',
  explosives: 'Explosive rain',
  meteors: 'Meteor shower',
  oneHit: 'One-hit KO',
  teleport: 'Random teleports',
  super: 'Super knockback',
  tiny: 'Tiny fighters',
  giant: 'Giant fighters',
  invisible: 'Invisible fighters',
  shuffle: 'Random weapons',
  quake: 'Screen shake',
  leap: 'Super jumps',
  unstable: 'Random gravity',
  shrink: 'Shrinking arena',
  boom: 'Explosive hits',
};
export const events = {
  rockets: 'Rocket party',
  tiny: 'Pocket brawl',
  leap: 'Moon boots',
  rain: 'Weapon storm',
  unstable: 'Gravity roulette',
  shrink: 'Closing in',
  boom: 'Explosive fists',
  max: '999% damage',
  boss: 'Giant boss',
};
export const speeds = { 'Slow motion': 0.45, 'Freeze time': 0, 'Fast motion': 1.6 };
export const gravities = {
  'Low gravity': 0.4,
  'Zero gravity': 0,
  'Reverse gravity': -0.6,
  'High gravity': 1.65,
};

function remove(g, key) {
  const effect = g.effects[key];
  if (!effect) return;
  const f = g.fighters.find((p) => p.id === effect.player);
  if (f) {
    if (effect.prop === 'gravity') f.gravity = 1;
    else delete f.mods[effect.prop];
  }
  delete g.effects[key];
}
function effect(g, key, seconds, value, label, f, prop) {
  g.effects[key] = { start: g.time, remaining: seconds || Infinity, value, label, player: f?.id, prop };
  if (f) {
    if (prop === 'gravity') f.gravity = value;
    else f.mods[prop] = value;
  }
}
function teleport(g, f) {
  const p = pick(g.stage.platforms.filter((p) => !p.broken));
  f.x = p.x + p.w * random(0.18, 0.82);
  f.y = p.y - 55;
  f.vx = f.vy = 0;
  f.floor = null;
  g.event('respawn', f.x, f.y, { color: f.color });
}
function snapshot(g) {
  const state = { ...g };
  for (const key of ['onEvent', 'undo', 'history']) delete state[key];
  return structuredClone(state);
}
export function command(g, key, { target = 0, value, seconds = 0, label } = {}) {
  const f = g.fighters.find((p) => p.id === target) || g.fighters[0];
  const name = label || powers[key] || globals[key] || events[key] || key;
  let note = name;
  if (key === 'undo') {
    if (!g.undo) return;
    Object.assign(g, g.undo);
    g.undo = null;
    g.event('map', 800, 450);
  } else {
    // Only the last command is retained. Keep the event callback and history outside the snapshot.
    g.undo = snapshot(g);
    if (key === 'random') {
      key = pick(Object.keys(events));
      note = events[key];
    }
    if (Object.hasOwn(powers, key) || key === 'size' || key === 'gravityPlayer') {
      const prop = key === 'gravityPlayer' ? 'gravity' : key;
      const id = f.id + '-' + prop;
      note = f.name + ' · ' + name;
      if ((g.effect(id) && value === undefined) || value === 1) {
        remove(g, id);
        note += ' off';
      } else effect(g, id, seconds, value ?? true, note, f, prop);
    } else if (Object.hasOwn(globals, key)) {
      if (g.effect(key)) {
        remove(g, key);
        note += ' off';
      } else {
        if (key === 'giant') remove(g, 'tiny');
        if (key === 'tiny') remove(g, 'giant');
        if (key === 'unstable') remove(g, 'gravity');
        effect(g, key, seconds, true, note);
        g.chaosTimer = 0;
        if (key === 'rain') g.dropTimer = 0;
      }
    } else if (key === 'gravity' || key === 'speedWorld') {
      const id = key === 'speedWorld' ? 'speed' : 'gravity';
      if (id === 'gravity') remove(g, 'unstable');
      if (g.effects[id]?.value === value) remove(g, id);
      else effect(g, id, seconds, value, note);
    } else {
      switch (key) {
        case 'launch':
          f.vx = pick([-1, 1]) * 745;
          f.vy = -1420;
          f.stun = 0.44;
          f.floor = null;
          break;
        case 'eliminate':
          g.eliminate(f, true);
          break;
        case 'revive':
          f.stocks = Math.max(1, f.stocks);
          g.spawn(f, true);
          break;
        case 'warp':
          teleport(g, f);
          break;
        case 'damage':
          f.damage = clamp(value, 0, 999);
          break;
        case 'give':
          equip(g, f, WEAPONS[value] || null);
          break;
        case 'map':
          g.changeMap(clamp(value, 0, MAPS.length - 1));
          break;
        case 'sudden':
          g.suddenDeath();
          break;
        case 'rockets':
          for (const p of g.living) equip(g, p, WEAPONS[6]);
          break;
        case 'max':
          for (const p of g.living) p.damage = 999;
          break;
        case 'boss': {
          const boss = pick(g.living);
          if (!boss) break;
          for (const prop of ['size', 'strength'])
            effect(
              g,
              boss.id + '-' + prop,
              seconds,
              prop === 'size' ? 2.1 : true,
              boss.name + ' · Boss ' + prop,
              boss,
              prop
            );
          break;
        }
        case 'add': {
          const slot = g.players.find((p) => !g.fighters.some((o) => o.id === p.id));
          if (!slot) {
            note = 'All slots filled';
            break;
          }
          const bot = fighter({ ...slot, role: 'Bot' }, g.rules.stocks);
          g.fighters.push(bot);
          g.spawn(bot, true);
          if (g.rules.mode === 'Duel') g.rules.mode = 'Free for all';
          break;
        }
        case 'reset': {
          for (const id of Object.keys(g.effects)) remove(g, id);
          for (const p of g.fighters) {
            p.mods = {};
            p.size = p.gravity = 1;
          }
          g.shake = 0;
          g.shots = [];
          g.items = [];
          g.dropTimer = 1.55;
          break;
        }
        default:
          return;
      }
    }
  }
  g.history.unshift(clock(g.time) + '   ' + note);
  if (g.history.length > 36) g.history.pop();
}
export function updateChaos(g, dt) {
  // Durations use real unpaused time so a timed freeze can end itself.
  for (const [key, e] of Object.entries(g.effects)) {
    if ((e.remaining -= dt) <= 0) remove(g, key);
  }
  if (!g.scale) return;
  g.chaosTimer -= dt * g.scale;
  if (g.chaosTimer > 0) return;
  g.chaosTimer = 0.75;
  if (g.effect('infinite')) {
    for (const f of g.living) if (!f.weapon && !f.windup) equip(g, f, pick(WEAPONS));
  }
  if (g.effect('quake')) g.shake = 16;
  if (g.effect('meteors')) g.meteor(random(230, 1370));
  if (g.effect('explosives')) {
    const x = random(230, 1370);
    g.shots.push({
      w: pick(WEAPONS.slice(16)),
      x,
      y: -60,
      owner: null,
      vx: random(-80, 80),
      vy: 180,
      age: 0,
      hit: new Set(),
      life: 1.52,
    });
  }
  if (g.effect('unstable')) g.effects.unstable.value = pick([-0.35, 0.45, 1.1, 1.65]);
  if (g.effect('shuffle') || g.effect('teleport')) {
    if (g.nextShuffle > g.time) return;
    g.nextShuffle = g.time + 2.9;
    for (const f of g.living) {
      if (g.effect('shuffle')) equip(g, f, pick(WEAPONS));
      if (g.effect('teleport')) teleport(g, f);
    }
  }
}
