import {
  btn,
  tabs,
  header,
  screen,
  select,
  row,
  toggle,
  range,
  esc,
  times,
  intervals,
  units,
} from './components.js';
import { actions, badges } from './storage.js';
import { COLORS } from './player.js';
import { keyName, pads } from './input.js';
import { clock } from './math.js';

export function settings(a) {
  const s = a.settings;
  const slide = (label, key) => row(label, range('pref.' + key, s[key]));
  const check = (label, key) => row(label, toggle('pref.' + key, s[key]));
  const list = (label, key, values) => row(label, select('pref.' + key, values, s[key], label));
  const content = [
    [
      slide('Master volume', 'master'),
      slide('Music', 'music'),
      slide('Sound effects', 'sfx'),
      check('Mute all', 'mute'),
      btn('soundTest', 'Test impact', '', 'sound'),
    ],
    [
      list('Graphics quality', 'quality', ['Low', 'Medium', 'High', 'Ultra']),
      slide('Particles', 'particles'),
      slide('Screen shake', 'shake'),
      check('Motion trails', 'trails'),
      check('Background animation', 'animated'),
      check('Damage numbers', 'numbers'),
      check('FPS counter', 'fps'),
      btn('full', document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen', '', 'expand'),
    ],
    [
      list('Default lives', 'stocks', units),
      list('Time limit', 'duration', times),
      list('Weapon frequency', 'frequency', intervals),
      check('Automatic pickup', 'auto'),
      slide('Camera sensitivity', 'camera'),
      check('Friendly fire', 'friendly'),
      check('Environmental hazards', 'hazards'),
    ],
    [
      check('Reduced motion', 'reduced'),
      check('Reduced flashing', 'flash'),
      check('High contrast', 'contrast'),
      check('Large HUD', 'large'),
      check('Player labels', 'labels'),
    ],
    [btn('controls', 'Edit bindings', '', 'keys'), btn('tester', 'Keyboard test', '', 'target')],
  ][a.prefTab];
  return screen(`${header('Settings', 'Preferences')}
    ${tabs('prefs', ['Audio', 'Graphics', 'Gameplay', 'Accessibility', 'Controls'], a.prefTab)}
    <div class="card grid two prefs">${content.join('')}</div>
    <p class="hint">Preferences save automatically on this device. Gameplay defaults apply to new matches.</p>
    <footer class="bar">${btn('defaults', 'Restore defaults', '', 'refresh')}${btn('back', 'Done', 'primary', 'check')}</footer>`);
}
export function controls(a) {
  const s = a.settings;
  const key = (id, k, code) =>
    btn(
      'bind:' + id + ':' + k,
      a.binding === id + ':' + k ? 'Press a key' : esc(keyName(code)),
      'key ' + (a.binding === id + ':' + k ? 'active' : '')
    );
  const n = pads();
  return screen(`${header('Controls', 'Input setup', btn('tester', 'Test keyboard', '', 'keys'))}
    <div class="touchSettings">${row('Touch controls', select('pref.touch', ['Auto', 'One player', 'Two players', 'Off'], s.touch, 'Touch controls'))}
    <p class="hint">Drag to move and aim. Pull down to drop. Tap Jump twice for a double jump. Hold Attack to charge. Item picks up or throws. Auto gives the first two humans touch controls on touchscreens.</p></div>
    <div class="card keys"><table><thead><tr><th>Action</th>${COLORS.map((color, i) => `<th style="color:${color}">Player ${i + 1}</th>`).join('')}</tr></thead>
    <tbody>${actions.map((action, k) => `<tr><td>${action}</td>${s.keys.map((codes, id) => '<td>' + key(id, k, codes[k]) + '</td>').join('')}</tr>`).join('')}
    <tr><td>Gamepad</td>${s.pads
      .map(
        (v, i) =>
          `<td>${select(
            'pad.' + i,
            [-1, 0, 1, 2, 3].map((j) => [j, j < 0 ? 'Off' : 'Pad ' + (j + 1) + (n[j] ? ' • on' : '')]),
            v,
            'Gamepad ' + (i + 1)
          )}</td>`
      )
      .join('')}</tr>
    </tbody></table></div>
    <div class="bar"><div class="flex">Admin shortcut ${key(-1, 0, s.admin)}</div><p class="hint">Select a key to rebind. Esc cancels. Hold attack to charge. Item picks up or throws.</p></div>
    <footer class="bar"><div class="flex">${btn('resetKeys', 'Reset controls', '', 'refresh')}${btn('compact', 'No numpad layout', '', 'keys')}</div>${btn('back', 'Done', 'primary', 'check')}</footer>`);
}
export function tester(a) {
  return screen(`${header('Keyboard test', 'Simultaneous input')}
    <div class="card stack center">
    <h2>Hold several keys together</h2>
    <p class="hint">Missing keys may indicate keyboard ghosting. Try different bindings or a controller.</p>
    <div id="held" class="flex"></div></div>
    <div class="grid four">${a.settings.keys
      .map(
        (list, i) => `<div class="card stack"><h2 style="color:${COLORS[i]}">Player ${i + 1}</h2>
    <div class="flex testKeys">${list.map((key, j) => `<span data-test="${esc(key)}"><kbd>${esc(keyName(key))}</kbd> ${actions[j]}</span>`).join('')}</div></div>`
      )
      .join('')}</div>
    <p class="hint">Standard gamepad • D-pad or stick to move, A to jump, X to attack, B to dodge, Y to pick up or throw.</p>
    <footer class="bar">${btn('back', 'Done', 'primary', 'check')}</footer>`);
}
export function profiles(a) {
  const book = a.book,
    p = book.profiles[a.profileTab];
  const hats = ['None', ...badges.filter((b) => b[3](p)).map((b) => b[2])];
  if (book.secret && !hats.includes('Top hat')) hats.push('Top hat');
  const index = a.profileTab;
  return screen(`${header('Player profiles', 'Local records', btn('history', 'Match history', '', 'trophy'))}
    ${tabs(
      'profile',
      COLORS.map((_, i) => 'Player ' + (i + 1)),
      index
    )}
    <div class="grid two">
      <article class="card stack">
        <div class="flex"><canvas width="220" height="180" data-portrait="${index}"></canvas>
        <div class="stack grow"><label class="field">Name<input data-field="name.${index}" maxlength="14" type="text" value="${esc(p.name)}"></label>
        <label class="field">Accessory${select('hat.' + index, hats, p.hat, 'Accessory')}</label></div></div>
        <div class="grid two">${[
          ['Matches', p.matches],
          ['Wins', p.wins],
          ['KOs', p.kills],
          ['Deaths', p.deaths],
          ['Damage dealt', Math.round(p.dealt) + '%'],
          ['Best combo', '×' + p.combo],
        ]
          .map(([k, v]) => row(k, '<em>' + v + '</em>'))
          .join('')}</div>
      </article>
      <article class="card stack">
        <h2>Achievements</h2>
        ${badges.map(([name, goal, hat, test]) => `<div class="bar award ${test(p) ? 'earned' : ''}"><div><b>${name}</b><p class="hint">${goal}</p></div><span>${test(p) ? '✓ ' : ''}${hat}</span></div>`).join('')}
      </article>
    </div>
    <footer class="bar"><p class="hint">Human fighters earn rewards in completed matches on this device.</p>${btn('back', 'Done', 'primary', 'check')}</footer>`);
}
export function history(a) {
  const data = a.book.history;
  return screen(`${header('Match history', 'Last 20 local matches')}
    <div class="scroll card">${
      data.length
        ? `<table><thead><tr><th>Date</th><th>Mode</th><th>Arena</th><th>Time</th><th>Winner</th></tr></thead><tbody>
      ${data.map((m) => `<tr><td>${esc(m.date)}</td><td>${esc(m.mode)}</td><td>${esc(m.map)}</td><td>${clock(m.time)}</td><td>${esc(m.winner)}</td></tr>`).join('')}
    </tbody></table>`
        : '<h2 class="center">Finish a match to start your history</h2>'
    }</div>
    <footer>${btn('back', 'Back', '', 'back')}</footer>`);
}
export function credits() {
  return screen(`${header('Credits', 'Project Stickfight')}
    <div class="card stack credit center">
      <h1>PROJECT <em>STICKFIGHT</em></h1>
      <p>Original local platform fighter • Version 1.0.0</p>
      <h3>Design, code, art & audio</h3><p>Made with Codex for kenj0106</p>
      <p class="hint">Procedural animation, Canvas artwork and an original Web Audio score.</p>
      <h3>Typography</h3><p>Anton by the Anton Project Authors<br>Barlow and Barlow Condensed by Jeremy Tribby</p>
      <p class="hint">SIL Open Font License 1.1 • See LICENSES.md for attribution.</p>
    </div>
    <footer class="bar">${btn('back', 'Main menu', '', 'back')}${btn('tutorial', 'How to play', 'primary', 'help')}</footer>`);
}
