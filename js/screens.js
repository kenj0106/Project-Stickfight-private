import { icon } from './icons.js';
import {
  btn,
  tool,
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
import { MAPS } from './maps.js';
import { LEVELS } from './bots.js';
import { COLORS } from './player.js';
import { keyName } from './input.js';
import { clock } from './math.js';
import { preview } from './render.js';

export const modes = ['Duel', 'Teams', 'Free for all'];
export const mods = [
  ['None', 'Standard'],
  ['Random', 'Random'],
  ['rain', 'Weapon storm'],
  ['tiny', 'Pocket brawl'],
  ['leap', 'Super jumps'],
  ['boom', 'Explosive hits'],
  ['rockets', 'Rocket party'],
];
const tools = (s) =>
  `<div class="tools">${tool('profiles', 'Player profiles', 'profile')}${tool('mute', s.mute ? 'Unmute' : 'Mute', s.mute ? 'mute' : 'sound')}${tool('full', document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen', document.fullscreenElement ? 'shrink' : 'expand')}</div>`;
export function home(a) {
  const main = (target, name, sym, cls = '') =>
    btn(
      target,
      `<span>${name}</span>${icon('next').replace('<svg', '<svg class="chev"')}`,
      'menuBtn ' + cls,
      sym
    ).replace('<svg', '<svg class="symbol"');
  return screen(
    `${tools(a.settings)}
    <div class="titleMenu">
      <div class="logo" aria-label="Project Stickfight"><div class="project">PROJECT</div><div class="name">STICK<em>FIGHT</em></div></div>
      <div class="stack homeStack">${main('play', 'Play', 'play', 'primary')}${main('local', 'Local multiplayer', 'users')}${main('training', 'Training', 'target')}</div>
      <div class="homeLinks">${btn('settings', 'Settings', 'plain', 'gear')}${btn('controls', 'Controls', 'plain', 'keys')}${btn('admin', 'Admin panel', 'plain', 'admin')}${btn('credits', 'Credits', 'plain', 'info')}</div>
    </div>
    <div class="bar foot"><div class="flex"><kbd>↑</kbd><kbd>↓</kbd> Navigate &nbsp; <kbd>Enter</kbd> Select</div>
    <div class="flex">${btn('tutorial', 'How to play', 'plain', 'help')} <span class="version">v1.0.0</span></div></div>`,
    'home'
  );
}
function slotCard(a, p) {
  const i = p.id,
    human = p.role === 'Human',
    empty = p.role === 'Empty',
    duel = a.rules.mode === 'Duel';
  const team = a.rules.mode === 'Teams';
  const pad = a.touchPlayers.includes(p);
  const binds = a.settings.keys[i].map(keyName);
  const locked = duel && i > 1;
  return `<article class="slot card stack ${empty ? 'empty' : ''}" style="--player:${COLORS[i]}">
    <div class="bar"><h3>P${i + 1}</h3><span class="state">${empty ? 'OPEN' : icon('check') + ' READY'}</span></div>
    <div class="portrait">${empty ? btn('join:' + i, '+', 'join') : `<canvas width="238" height="180" data-portrait="${i}"></canvas>`}</div>
    <div class="display">${empty ? (locked ? 'Join FFA' : 'Join match') : esc(p.name)}</div>
    ${locked ? btn('join:' + i, 'Add player', 'option') : select('slot.' + i + '.role', duel || team ? ['Human', 'Bot'] : ['Human', 'Bot', 'Empty'], p.role, 'Player ' + (i + 1) + ' type')}
    ${
      human
        ? pad
          ? '<div class="binds touchReady">Touch controls</div>'
          : `<div class="binds">${binds.map((k) => '<kbd>' + esc(k) + '</kbd>').join('')}</div>`
        : p.role === 'Bot'
          ? select(
              'slot.' + i + '.level',
              LEVELS.map((l, j) => [j, l]),
              p.level,
              'Bot skill'
            )
          : '<div class="hint">Human or CPU</div>'
    }
    ${
      team
        ? select(
            'slot.' + i + '.team',
            [
              [0, 'Team A'],
              [1, 'Team B'],
            ],
            p.team,
            'Team'
          )
        : ''
    }
  </article>`;
}
export function lobby(a) {
  const r = a.rules;
  return screen(`${header('Choose fighters', a.local ? 'Local multiplayer' : 'Play', tabs('mode', ['1v1', '2v2', 'Free for all'], modes.indexOf(r.mode)))}
    <div class="grid four fighters">${a.players.map((p) => slotCard(a, p)).join('')}</div>
    <footer class="bar">
      <div class="flex">${btn('rules', 'Custom match', '', 'gear')} ${btn('profiles', 'Profiles', '', 'profile')} ${btn('controls', 'Controls', '', 'keys')}</div>
      <div class="flex"><span class="hint">${r.stocks} lives · ${r.duration ? clock(r.duration) : 'No timer'}</span>${btn('maps', 'Choose arena', 'primary', 'next')}</div>
    </footer>`);
}
export function rules(a) {
  const r = a.rules;
  const pick = (title, k, opts) => row(title, select('rule.' + k, opts, r[k], title));
  const on = (title, k) => row(title, toggle('rule.' + k, r[k]));
  const slide = (title, k, min, max) => row(title, range('rule.' + k, r[k], min, max, 0.05, '×'));
  return screen(`${header('Custom match', 'Match rules')}
    <div class="grid two">
      <div class="card stack"><h2>Match</h2>
        ${pick('Mode', 'mode', modes)}${pick('Lives', 'stocks', units)}${pick('Time limit', 'duration', times)}
        ${pick('Weapon drops', 'frequency', intervals)}${pick('Weapon rarity', 'rarity', ['Mixed', 'Any', 'Common', 'Rare', 'Epic'])}
        ${pick('Modifier', 'modifier', mods)}
      </div>
      <div class="card stack"><h2>Physics & combat</h2>
        ${slide('Gravity', 'gravity', 0.4, 1.8)}${slide('Knockback', 'knockback', 0.3, 2.5)}${slide('Damage', 'damage', 0.25, 3)}
        ${on('Automatic pickup', 'auto')}${on('Friendly fire', 'friendly')}${on('Environmental hazards', 'hazards')}
      </div>
    </div>
    <footer class="bar">${btn('resetRules', 'Use defaults', '', 'refresh')}${btn('back', 'Done', 'primary', 'check')}</footer>`);
}
const thumbs = [];
export function maps(a) {
  const r = a.rules;
  const voters = a.players.filter((p) => p.role === 'Human');
  const title = a.votes ? 'Vote • ' + esc(voters[a.votes.length].name) : 'Choose arena';
  const tag = a.votes ? 'Vote ' + (a.votes.length + 1) + ' of ' + voters.length : 'Stage select';
  return screen(`${header(title, tag, btn('randomMap', 'Random arena', '', 'random'))}
    <div class="grid four maps">${MAPS.map(
      (map, i) => `
      <button data-go="map:${i}" class="stageTile ${r.map === i ? 'selected' : ''}" style="--tint:${map.color}">
        <img alt="" src="${(thumbs[i] ??= preview(i))}">
        <div class="bar"><h3>${map.name}</h3>${r.map === i ? icon('check') : ''}</div>
        <small>${map.sub} · ${map.hazard === 'None' || !r.hazards ? 'No hazards' : map.hazard}</small>
      </button>`
    ).join('')}</div>
    <footer class="bar">${row('Hazards', toggle('rule.hazards', r.hazards))}
    <div class="flex">${a.votes ? btn('back', 'Cancel vote', '', 'close') : (voters.length > 1 ? btn('vote', 'Map vote', '', 'users') : '') + btn('start', 'Fight!', 'primary', 'play')}</div></footer>`);
}
export function pause(a) {
  const train = a.game.training;
  return `<section class="cover"><div class="card dialog center stack"><div class="eyebrow">${esc(a.game.stage.name)}</div><h1>Paused</h1>
    ${btn('resume', 'Resume', 'primary', 'play')}${btn('restart', 'Restart match', '', 'refresh')}
    ${train ? btn('lab', 'Training tools', '', 'target') : ''}${btn('settings', 'Settings', '', 'gear')}${btn('controls', 'Controls', '', 'keys')}
    ${btn('admin', 'Admin panel', '', 'admin')}${btn('home', 'Main menu', 'plain')}</div></section>`;
}
export function results(a) {
  const g = a.game;
  const winners = g.fighters.filter((f) => g.won(f));
  const title = g.rules.mode === 'Teams' ? 'Team ' + (g.winner ? 'B' : 'A') : esc(winners[0].name);
  return screen(
    `<div class="bar"><div><div class="eyebrow">Match complete &nbsp; / &nbsp; ${clock(g.time)} &nbsp; / &nbsp; ${g.stage.name}</div>
    <h1 style="color:${winners[0].color}">${title} wins!</h1></div>
    <div class="flex">${winners.map((f) => `<canvas width="204" height="180" data-portrait="${f.id}"></canvas>`).join('')}</div></div>
    <div class="card standings"><table><thead><tr>${['Rank', 'Fighter', 'KOs', 'Deaths', 'Dealt', 'Taken', 'Pickups', 'Best combo'].map((l) => '<th>' + l + '</th>').join('')}</tr></thead>
    <tbody>${g
      .ranked()
      .map(
        (f, i) =>
          `<tr style="color:${f.color}"><td>#${i + 1}</td><td>${esc(f.name)}</td><td>${f.stats.kills}</td><td>${f.stats.deaths}</td><td>${Math.round(f.stats.dealt)}%</td><td>${Math.round(f.stats.taken)}%</td><td>${f.stats.pickups}</td><td>×${f.stats.bestCombo}</td></tr>`
      )
      .join('')}</tbody></table></div>
    <div class="hint">${a.unlocks.length ? 'Unlocked • ' + a.unlocks.map(esc).join(' &nbsp; / &nbsp; ') : ''}</div>
    <footer class="bar">${btn('home', 'Main menu', '', 'back')}<div class="flex">${btn('maps', 'Change map', '', 'random')}${btn('restart', 'Rematch', 'primary', 'refresh')}</div></footer>`,
    'results'
  );
}
