import { pick } from './math.js';
import { record, initial, controls, compact, save } from './storage.js';
import { command } from './chaos.js';
import { WEAPONS, equip } from './weapons.js';
import { modes } from './screens.js';
import { MAPS } from './maps.js';

function mode(a, name) {
  a.rules.mode = name;
  for (const p of a.players) {
    if (name === 'Duel' && p.id >= 2) p.role = 'Empty';
    else if (p.role === 'Empty') p.role = a.local ? 'Human' : 'Bot';
    if (name === 'Teams') p.team = p.id % 2;
  }
  a.names();
}
function valid(a) {
  const count = a.players.filter((p) => p.role !== 'Empty').length;
  if (count < 2) {
    a.toast('Choose at least two fighters');
    return false;
  }
  if (a.rules.mode === 'Teams' && a.players.filter((p) => p.team === 0).length !== 2) {
    a.toast('Assign two fighters to each team');
    return false;
  }
  return true;
}
function back(a) {
  if (a.view === 'pause') {
    a.show('fight');
    return;
  }
  if (a.view === 'results') {
    a.show('home');
    return;
  }
  if (a.view === 'maps' && a.votes) {
    a.votes = null;
    a.render();
    return;
  }
  const parent = a.stack.pop();
  a.show(parent || (['admin', 'lab'].includes(a.view) ? 'fight' : 'home'));
}
function chaos(a, key, value, label) {
  command(a.game, key, { target: a.target, seconds: a.seconds, value, label });
  a.render();
}
function vote(a, i) {
  a.votes.push(i);
  const humans = a.players.filter((p) => p.role === 'Human');
  if (a.votes.length < humans.length) {
    a.render();
    return;
  }
  const scores = MAPS.map((_, idx) => a.votes.filter((v) => v === idx).length);
  a.rules.map = pick(scores.map((n, id) => (n === Math.max(...scores) ? id : -1)).filter((id) => id >= 0));
  a.votes = null;
  a.render();
  a.toast(MAPS[a.rules.map].name + ' won the vote');
}
export function navigate(a, action) {
  const [go, n, k] = action.split(':'),
    i = Number(n);
  const { settings: s, game: g } = a;
  switch (go) {
    case 'home':
      a.show('home');
      break;
    case 'back':
      back(a);
      break;
    case 'play':
    case 'local':
      a.resetSetup(go === 'local');
      a.show('lobby', true);
      break;
    case 'training':
    case 'tutorial':
      a.resetSetup();
      a.rules.mode = 'Training';
      a.rules.duration = 0;
      a.rules.map = 7;
      a.players[1].role = 'Dummy';
      a.names();
      if (go === 'tutorial') {
        a.lesson = 0;
        a.rules.auto = false;
        a.rules.frequency = 0;
      }
      a.start();
      break;
    case 'rules':
    case 'settings':
    case 'controls':
    case 'tester':
    case 'profiles':
    case 'history':
    case 'credits':
      if (go === 'settings') a.prefTab = 0;
      a.show(go, true);
      break;
    case 'admin':
      a.adminTab = 0;
      if (!g) {
        a.resetSetup();
        a.start('admin');
        a.stack.push('home');
      } else a.show('admin', true);
      break;
    case 'pause':
      if (!g.finished) a.show('pause');
      break;
    case 'resume':
      a.stack = [];
      a.show('fight');
      break;
    case 'lab':
      a.show('lab', true);
      break;
    case 'boxes':
      g.hitboxes = !g.hitboxes;
      a.render();
      break;
    case 'restart':
      if (a.lesson >= 0) a.lesson = 0;
      if (g.training) {
        a.players[1].role = g.fighters[1].role;
        a.rules.map = g.stage.id;
        a.names();
      }
      a.start();
      if (g.training) a.game.hitboxes = g.hitboxes;
      break;
    case 'skip':
      a.nextLesson();
      break;
    case 'maps':
      if (!valid(a)) break;
      a.votes = null;
      a.show('maps', true);
      break;
    case 'vote':
      a.votes = [];
      a.render();
      break;
    case 'map':
    case 'randomMap': {
      const id = go === 'map' ? i : pick(MAPS.map((_, idx) => idx).filter((x) => x !== a.rules.map));
      if (a.votes) vote(a, id);
      else {
        a.rules.map = id;
        a.render();
      }
      break;
    }
    case 'start':
      if (a.votes) a.toast('Finish voting or press Esc to cancel');
      else if (valid(a)) a.start();
      break;
    case 'mode':
      mode(a, modes[i]);
      a.render();
      break;
    case 'join':
      a.rules.mode = 'Free for all';
      a.players[i].role = 'Human';
      a.names();
      a.render();
      break;
    case 'resetRules': {
      const current = a.rules.mode;
      for (const key in a.rules) a.rules[key] = s[key];
      a.rules.mode = current;
      a.render();
      break;
    }
    case 'prefs':
      a.prefTab = i;
      a.render();
      break;
    case 'profile':
      a.profileTab = i;
      a.render();
      break;
    case 'defaults':
      Object.assign(s, structuredClone(initial));
      a.store();
      a.renderer.resize();
      a.render();
      a.toast('Default settings restored');
      break;
    case 'mute':
      s.mute = !s.mute;
      a.store();
      a.render();
      break;
    case 'full': {
      const request = document.fullscreenElement
        ? document.exitFullscreen?.()
        : document.documentElement.requestFullscreen?.();
      if (request) request.catch(() => a.toast('Fullscreen unavailable in this browser'));
      else a.toast('Fullscreen unavailable in this browser');
      break;
    }
    case 'soundTest':
      a.audio.play('critical');
      break;
    case 'bind':
      a.binding = n + ':' + k;
      a.render();
      break;
    case 'resetKeys':
    case 'compact':
      if (go === 'resetKeys') s.touch = initial.touch;
      s.keys = structuredClone(controls);
      if (go === 'compact') s.keys[3] = [...compact];
      s.admin = 'F2';
      s.pads = [0, 1, 2, 3];
      a.store();
      a.render();
      break;
    case 'adminTab':
      a.adminTab = i;
      a.render();
      break;
    case 'cmd':
      chaos(
        a,
        n,
        k ? Number(k) : undefined,
        document.querySelector('[data-go="' + action + '"]')?.textContent.trim()
      );
      break;
    case 'randomChaos':
      chaos(a, 'random');
      break;
  }
}
export function field(a, el) {
  const [scope, key, sub] = el.dataset.field.split('.');
  const { settings: s, game: g } = a;
  const v = el.type === 'checkbox' ? el.checked : el.value;
  const converted = (old) => (typeof old === 'number' ? Number(v) : v);
  const num = Number(v);
  switch (scope) {
    case 'pref':
      s[key] = converted(s[key]);
      a.store();
      if (key === 'quality') a.renderer.resize();
      if (key === 'touch') a.render();
      break;
    case 'rule':
      if (key === 'mode') mode(a, v);
      else a.rules[key] = converted(a.rules[key]);
      if (a.view === 'maps') a.render();
      break;
    case 'slot':
      a.players[key][sub] = converted(a.players[key][sub]);
      a.names();
      a.render();
      break;
    case 'name':
    case 'hat': {
      const p = a.book.profiles[key];
      p[scope] = v.trim().slice(0, 14) || 'Player ' + (Number(key) + 1);
      save('records', a.book);
      a.names();
      if (scope === 'hat') a.render();
      else el.value = p.name;
      break;
    }
    case 'pad': {
      const other = s.pads.indexOf(num);
      if (other >= 0 && num >= 0) s.pads[other] = s.pads[key];
      s.pads[key] = num;
      a.store();
      a.render();
      break;
    }
    case 'admin':
      if (key === 'target' || key === 'seconds') {
        a[key] = num;
        a.render();
      } else chaos(a, key === 'weapon' ? 'give' : key, num, el.getAttribute('aria-label') || key + ' ' + num);
      break;
    case 'lab':
      if (key === 'role') {
        g.fighters[1].role = v;
        g.fighters[1].name = v === 'Dummy' ? 'Dummy' : 'CPU 2';
        g.fighters[1].brain = null;
      }
      if (key === 'damage') g.fighters[1].damage = num;
      if (key === 'weapon') equip(g, g.fighters[0], WEAPONS[num] || null);
      if (key === 'map') g.changeMap(num);
      break;
  }
}
export function finish(a) {
  a.unlocks = record(a.game, a.book);
  a.stack = [];
  a.show('results');
}
