import { defaults } from './game.js';

export const actions = ['Left', 'Right', 'Jump', 'Drop', 'Attack', 'Dodge', 'Item'];
export const compact = ['KeyV', 'KeyN', 'KeyY', 'KeyB', 'Digit7', 'Digit8', 'Digit9'];
export const controls = [
  ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyF', 'KeyG', 'KeyH'],
  ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Comma', 'Period', 'Slash'],
  ['KeyJ', 'KeyL', 'KeyI', 'KeyK', 'KeyU', 'KeyO', 'KeyP'],
  ['Numpad4', 'Numpad6', 'Numpad8', 'Numpad5', 'Numpad1', 'Numpad2', 'Numpad3'],
];
export const initial = {
  master: 78,
  music: 40,
  sfx: 76,
  mute: false,
  quality: 'High',
  particles: 85,
  shake: 55,
  trails: true,
  animated: true,
  numbers: true,
  fps: false,
  camera: 65,
  reduced: globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false,
  flash: false,
  contrast: false,
  large: false,
  labels: true,
  touch: 'Auto',
  keys: controls,
  admin: 'F2',
  pads: [0, 1, 2, 3],
  ...defaults,
};
const emptyStats = () => ({
  matches: 0,
  wins: 0,
  kills: 0,
  deaths: 0,
  dealt: 0,
  pickups: 0,
  combo: 0,
  hat: 'None',
});
export const blankRecord = {
  profiles: Array.from({ length: 4 }, (_, i) => ({ ...emptyStats(), name: 'Player ' + (i + 1) })),
  history: [],
  secret: false,
};
export const badges = [
  ['First blood', 'Score a knockout', 'Bandana', (p) => p.kills > 0],
  ['Champion', 'Win a match', 'Crown', (p) => p.wins > 0],
  ['Collector', 'Pick up ten weapons', 'Visor', (p) => p.pickups >= 10],
  ['Flurry', 'Land a five-hit combo', 'Horns', (p) => p.combo >= 5],
  ['Heavy hitter', 'Deal 1,000% damage', 'Halo', (p) => p.dealt >= 1000],
  ['Star player', 'Play ten matches', 'Top hat', (p) => p.matches >= 10],
];
export function load(key, base) {
  try {
    const data = JSON.parse(localStorage.getItem('psf.' + key));
    return { ...structuredClone(base), ...data };
  } catch {
    return structuredClone(base);
  }
}
export function save(key, data) {
  try {
    localStorage.setItem('psf.' + key, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
export function record(game, book) {
  const unlocked = [];
  for (const f of game.fighters) {
    if (f.role !== 'Human') continue;
    const p = book.profiles[f.id],
      before = { ...p };
    p.matches++;
    if (game.won(f)) p.wins++;
    for (const k of ['kills', 'deaths', 'dealt', 'pickups']) p[k] += f.stats[k];
    p.combo = Math.max(p.combo, f.stats.bestCombo);
    for (const [name, , hat, test] of badges)
      if (test(p) && !test(before)) unlocked.push(p.name + ' · ' + name + ' + ' + hat);
  }
  book.history.unshift({
    winner: game.fighters
      .filter((f) => game.won(f))
      .map((f) => f.name)
      .join(' & '),
    time: game.time,
    map: game.stage.name,
    mode: game.rules.mode,
    date: new Date().toLocaleDateString(),
  });
  book.history.length = Math.min(20, book.history.length);
  save('records', book);
  return unlocked;
}
