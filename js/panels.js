import { btn, tool, tabs, header, screen, select, row, range, esc } from './components.js';
import { powers, globals, events, gravities, speeds } from './chaos.js';
import { WEAPONS } from './weapons.js';
import { MAPS } from './maps.js';
import { clock } from './math.js';
import { keyName } from './input.js';

const arsenal = WEAPONS.map((w) => [w.id, w.name]);
const command = (id, name, on = false, v = '') =>
  btn('cmd:' + id + ':' + v, name, 'option ' + (on ? 'active' : ''));
const stages = MAPS.map((m, i) => [i, m.name]);
export function admin(a) {
  const g = a.game,
    f = g.fighters.find((p) => p.id === a.target) || g.fighters[0];
  const effectNames = Object.values(g.effects).map(
    (e) => esc(e.label) + (Number.isFinite(e.remaining) ? ' (' + Math.ceil(e.remaining) + 's)' : '')
  );
  let page;
  switch (a.adminTab) {
    case 0:
      page = `<div class="grid two">
      <div class="stack">
        <h3>Player powers</h3>
        <div class="grid two">${Object.entries(powers)
          .map(([k, v]) => command(k, k === 'freeze' && f.mods.freeze ? 'Unfreeze' : v, f.mods[k]))
          .join('')}</div>
        <h3>Actions</h3>
        <div class="grid two">${command('launch', 'Launch')}${command('eliminate', 'Eliminate')}${command('revive', 'Revive')}${command('warp', 'Teleport')}</div>
      </div>
      <div class="stack">
        <h3>Loadout & physics</h3>
        ${row('Give weapon', select('admin.weapon', [[-1, 'Unarmed'], ...arsenal], f.weapon?.id ?? -1, 'Give weapon'))}
        ${row('Damage', range('admin.damage', Math.round(f.damage), 0, 999))}
        ${row('Size', range('admin.size', f.mods.size || 1, 0.35, 2.5, 0.05, '×'))}
        ${row('Gravity', range('admin.gravityPlayer', f.gravity, -1.5, 2.5, 0.1, '×'))}
        <div class="grid two">${command('damage', 'Reset damage', false, 0)}${command('give', 'Remove weapon', false, -1)}</div>
      </div>
    </div>`;
      break;
    case 1:
      page = `<div class="grid four">
      ${Object.entries(gravities)
        .map(([name, v]) => command('gravity', name, g.effects.gravity?.value === v, v))
        .join('')}
      ${Object.entries(speeds)
        .map(([name, v]) => command('speedWorld', name, g.effects.speed?.value === v, v))
        .join('')}
      ${command('sudden', 'Sudden death', g.sudden)}
      ${Object.entries(globals)
        .map(([k, name]) => command(k, name, g.effect(k)))
        .join('')}
      ${g.fighters.length < 4 ? command('add', 'Add bot') : '<small class="center">All four slots filled</small>'}
      ${select('admin.map', stages, g.stage.id, 'Change arena')}${btn('restart', 'Restart match', 'option', 'refresh')}
    </div>`;
      break;
    case 2:
      page = `<div class="grid chaosEvents">${Object.entries(events)
        .map(([k, name]) => command(k, name, g.effect(k)))
        .join('')}</div>
      <p class="hint">Timed effects expire during play. Gear, damage and one-off actions apply immediately. Undo restores the previous game state.</p>`;
      break;
    case 3:
      page = `<div class="stack">${g.history.map((note) => '<p>' + esc(note) + '</p>').join('') || '<h3>No commands yet</h3>'}</div>`;
      break;
  }
  return screen(
    `${header('Chaos mode', 'Local admin panel', btn('randomChaos', 'Random chaos', 'primary', 'random'))}
    <div class="bar">${tabs('adminTab', ['Player', 'Global', 'Events', 'History'], a.adminTab)}
      <div class="flex">${select(
        'admin.target',
        g.fighters.map((p) => [p.id, 'P' + (p.id + 1) + ' • ' + p.name]),
        f.id,
        'Select player'
      )}
      ${select(
        'admin.seconds',
        [
          [0, 'Until removed'],
          [5, '5 seconds'],
          [10, '10 seconds'],
          [20, '20 seconds'],
          [30, '30 seconds'],
          [60, '60 seconds'],
        ],
        a.seconds,
        'Effect duration'
      )}</div>
    </div>
    <div class="card scroll grow adminBody">${page}</div>
    <div class="effects scroll"><em>Active</em> &nbsp; ${effectNames.join(' • ') || 'No modifiers'} ${g.sudden ? ' • Sudden death' : ''}</div>
    <footer class="bar">
      <div class="flex">${g.undo ? command('undo', 'Undo last') : ''}${command('reset', 'Reset all effects')}${btn('home', 'Main menu', 'plain')}</div>
      <div class="flex"><small>${esc(g.history[0] || 'Changes affect this match only')}</small>${btn('resume', g.countdown ? 'Start match' : 'Resume', 'primary', 'play')}</div>
    </footer>`,
    'admin'
  );
}
export function lab(a) {
  const g = a.game,
    f = g.fighters[0],
    bot = g.fighters[1];
  return `<section class="cover"><div class="card stack training">
    <div class="bar"><h1>Training tools</h1>${tool('resume', 'Resume', 'close')}</div>
    ${row('Opponent', select('lab.role', ['Dummy', 'Bot'], bot.role, 'Opponent'))}
    ${row('Target damage', range('lab.damage', Math.round(bot.damage), 0, 999))}
    ${row('Your weapon', select('lab.weapon', [[-1, 'Unarmed'], ...arsenal], f.weapon?.id ?? -1, 'Training weapon'))}
    ${row('Arena', select('lab.map', stages, g.stage.id, 'Arena'))}
    <div class="bar">${btn('boxes', 'Hitboxes', 'option ' + (g.hitboxes ? 'active' : ''))}${btn('restart', 'Reset arena', 'option', 'refresh')}${btn('home', 'Main menu', 'plain')}</div>
    ${btn('resume', 'Continue', 'primary', 'play')}
  </div></section>`;
}
export const lessons = [
  ['Move left and right', (keys) => keys[0] + ' and ' + keys[1] + ' • Hold to run'],
  ['Double jump', (keys) => 'Press ' + keys[2] + ' twice before landing'],
  ['Directional dash', (keys) => 'Hold a direction and press ' + keys[5]],
  ['Land a hit', (keys) => 'Get close and tap ' + keys[4] + ' to punch or kick'],
  ['Charge an attack', (keys) => 'Hold ' + keys[4] + ' for half a second, then release'],
  ['Pick up the pistol', (keys) => 'Stand beside it and press ' + keys[6]],
  ['Fire a shot', (keys) => 'Press ' + keys[4] + ' with the pistol equipped'],
  ['Training complete!', () => 'Practice freely or return to the menu'],
];
export function playHud(a) {
  const g = a.game;
  const lesson = a.lesson;
  const keys = a.touchPlayers.length
    ? ['Drag left', 'right', 'Jump', 'Down', 'Attack', 'Dash', 'Item']
    : a.settings.keys[0].map(keyName);
  const guide =
    lesson >= 0
      ? `<div class="lesson"><span class="eyebrow">${Math.min(lesson + 1, 7)} / 7</span>
    <b>${lessons[lesson][0]}</b><small>${esc(lessons[lesson][1](keys))}</small>
    ${btn(lesson === 7 ? 'home' : 'skip', lesson === 7 ? 'Done' : 'Skip', 'option')}</div>`
      : '';
  const score = a.mobile
    ? `<div class="scoreboard">
    <div class="matchTime"><b></b><span>${esc(g.stage.name)}</span></div>
    <div class="scores">${g.fighters
      .map(
        (f) => `<div class="score" style="--player:${f.color}">
      <strong>P${f.id + 1}${g.rules.mode === 'Teams' ? (f.team ? ' B' : ' A') : ''}</strong><span></span><b></b><small></small><i></i></div>`
      )
      .join('')}</div>
    </div>`
    : '';
  return `${score}<div class="tools">${g.training ? tool('lab', 'Training tools', 'target') + tool('restart', 'Reset arena', 'refresh') : ''}
    ${tool('pause', 'Pause • Esc', 'pause')}</div>${guide}
    <div class="inGame"><span>${esc(g.stage.name)}</span> &nbsp; <kbd>Esc</kbd> Pause &nbsp; <kbd>${esc(keyName(a.settings.admin))}</kbd> Chaos</div>`;
}

// Keep the scoreboard at screen resolution as the camera zooms.
export function scoreboard(ui, g) {
  const timer = ui.querySelector('.matchTime b');
  const cards = [...ui.querySelectorAll('.score')].map((node) => [...node.children]);
  const set = (el, text) => {
    if (el.textContent !== text) el.textContent = text;
  };
  return () => {
    set(
      timer,
      g.sudden ? 'Sudden death' : clock(g.rules.duration ? Math.ceil(g.rules.duration - g.time) : g.time)
    );
    g.fighters.forEach((f, i) => {
      const [, lives, damage, weapon, bar] = cards[i];
      set(lives, '♥ ' + (g.training || f.mods.lives ? '∞' : f.stocks));
      set(damage, f.out ? 'OUT' : f.respawn ? Math.ceil(f.respawn) + 's' : Math.round(f.damage) + '%');
      set(
        weapon,
        f.weapon ? f.weapon.name + ' · ' + (f.mods.ammo || g.effect('infinite') ? '∞' : f.ammo) : 'Unarmed'
      );
      const scale = 'scaleX(' + Math.max(0, 1 - f.dodgeCool / 0.84) + ')';
      if (bar.style.transform !== scale) bar.style.transform = scale;
    });
  };
}
