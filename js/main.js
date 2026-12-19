import { Game, defaults, slots, STEP } from './game.js';
import { TouchControls, touchPlayers, touchEnabled } from './touch.js';
import { Input, keyName, conflict } from './input.js';
import { load, save, initial, blankRecord } from './storage.js';
import { Renderer } from './render.js';
import { AudioEngine } from './audio.js';
import { titleArt } from './title.js';
import { drawFighter } from './actors.js';
import { COLORS } from './player.js';
import { drop, WEAPONS } from './weapons.js';
import * as screens from './screens.js';
import * as prefs from './preferences.js';
import * as panels from './panels.js';
import { esc } from './components.js';
import { navigate, field, finish } from './navigation.js';
import { box } from './art.js';

const stage = document.querySelector('#stage'),
  ui = document.querySelector('#ui'),
  fps = document.querySelector('#fps');
const settings = load('settings', initial);
const audio = new AudioEngine(settings),
  input = new Input(settings);
const touch = new TouchControls(document.querySelector('#pads'), input);
const renderer = new Renderer(document.querySelector('#arena'), settings);
const views = { ...screens, ...prefs, ...panels, fight: panels.playHud };
let toastTimer,
  accumulator = 0;
const a = {
  view: 'home',
  stack: [],
  settings,
  audio,
  input,
  renderer,
  book: load('records', blankRecord),
  players: slots(),
  rules: { ...defaults },
  game: null,
  profileTab: 0,
  prefTab: 0,
  adminTab: 0,
  target: 0,
  seconds: 0,
  binding: null,
  unlocks: [],
  lesson: -1,
  local: false,
  portraits: [],
  toast(message) {
    const node = document.querySelector('#toast');
    node.textContent = message;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (node.textContent = ''), 2450);
  },
  sync() {
    stage.classList.toggle('reduced', settings.reduced);
    stage.classList.toggle('contrast', settings.contrast);
    fps.hidden = !settings.fps;
    audio.mix();
  },
  store() {
    this.sync();
    if (!save('settings', settings)) this.toast('Storage unavailable • changes last this session');
  },
  resetSetup(local = false) {
    this.local = local;
    this.players = slots();
    this.lesson = -1;
    this.votes = null;
    this.rules = Object.fromEntries(Object.keys(defaults).map((k) => [k, settings[k] ?? defaults[k]]));
    if (local) this.players[1].role = 'Human';
    this.names();
  },
  names() {
    for (const p of this.players) {
      const profile = this.book.profiles[p.id];
      p.name = p.role === 'Bot' ? 'CPU ' + (p.id + 1) : p.role === 'Dummy' ? 'Dummy' : profile.name;
      p.hat = p.role === 'Human' ? profile.hat : 'None';
    }
  },
  show(view, push = false) {
    if (push) this.stack.push(this.view);
    this.view = view;
    this.binding = null;
    touch.clear();
    input.clear();
    accumulator = 0;
    document.querySelector('#toast').textContent = '';
    held.clear();
    if (view === 'home') {
      this.game = null;
      this.stack = [];
      this.resetSetup();
      renderer.fx.clear();
    }
    this.render();
  },
  render() {
    const scroll = stage.dataset.view === this.view ? ui.firstElementChild?.scrollTop : 0;
    stage.dataset.view = this.view;
    this.mobile = mobileLayout();
    stage.classList.toggle('mobile', this.mobile);
    stage.classList.toggle('largeHud', settings.large);
    this.touchPlayers = touchPlayers(settings, this.view === 'fight' ? this.game.fighters : this.players);
    touch.show(this.view === 'fight' ? this.touchPlayers : []);
    ui.innerHTML = views[this.view](this);
    if (scroll) ui.firstElementChild.scrollTop = scroll;
    this.hud = this.mobile && this.view === 'fight' ? panels.scoreboard(ui, this.game) : null;
    this.hud?.();
    if (renderer.mobile !== !!this.hud || (this.mobile && this.view === 'home')) {
      renderer.singlePad = this.touchPlayers.length === 1;
      renderer.mobile = !!this.hud;
      renderer.resize();
    }
    this.portraits = [...ui.querySelectorAll('[data-portrait]')].map((el) => {
      const id = Number(el.dataset.portrait);
      const p = this.view === 'results' ? this.game.fighters.find((f) => f.id === id) : this.players[id];
      return {
        c: el.getContext('2d'),
        p: {
          ...p,
          x: el.width / 2,
          y: el.height - 6,
          id,
          color: COLORS[id],
          hat: this.view === 'profiles' ? this.book.profiles[id].hat : p.hat,
          face: 1,
          run: 0,
          floor: true,
          vx: 0,
          vy: 0,
          size: 1.48,
          charge: 0,
          land: 0,
          dodge: 0,
          weapon: null,
        },
      };
    });
  },
  start(view = 'fight') {
    this.stack = [];
    this.target = this.players.find((p) => p.role !== 'Empty').id;
    renderer.fx.clear();
    renderer.camera = { x: 800, y: 450, z: 1 };
    this.game = new Game(this.rules, this.players, (e) => {
      if (e.type === 'map') renderer.fx.clear();
      renderer.fx.emit(e);
      if (
        e.type === 'win' &&
        this.game.fighters.some((f) => f.role === 'Human') &&
        !this.game.fighters.some((f) => f.role === 'Human' && this.game.won(f))
      )
        audio.play('defeat');
      else audio.play(e);
      if (this.lesson >= 0) this.teach(e);
    });
    if (!this.game.training) audio.play('count');
    this.show(view);
  },
  teach(e) {
    const done = [
      false,
      e.type === 'double',
      e.type === 'dash',
      e.type === 'hit' || e.type === 'critical',
      ['punch', 'kick', 'heavy'].includes(e.type) && e.charge >= 0.3,
      e.type === 'pickup',
      e.type === 'fire',
    ];
    if (done[this.lesson]) this.nextLesson();
  },
  nextLesson() {
    if (this.lesson < 0 || this.lesson >= 7) return;
    this.lesson++;
    if (this.lesson === 5) {
      const f = this.game.fighters[0];
      // Keep the tutorial pickup reachable even if the dummy has been launched.
      const floor = this.game.stage.platforms.find((p) => p.base);
      const x = Math.min(floor.x + floor.w - 50, Math.max(floor.x + 50, f.x));
      drop(this.game, WEAPONS[0], x, floor.y - 74);
    }
    audio.play('click');
    this.render();
  },
  go(action) {
    navigate(this, action);
  },
};
function mobileLayout() {
  return innerWidth < 960 || innerHeight < 540 || innerWidth < innerHeight || touchEnabled(settings);
}
function resize() {
  touch.clear();
  if (a.mobile !== undefined && a.mobile !== mobileLayout()) a.render();
  stage.style.setProperty('--scale', Math.min(innerWidth / 1600, innerHeight / 900));
  renderer.resize();
}
window.addEventListener('resize', resize);
new ResizeObserver(() => {
  if (renderer.mobile) renderer.resize();
}).observe(renderer.canvas);
document.addEventListener('fullscreenchange', () => a.render());
function pause() {
  if (a.view === 'fight' && !a.game.finished) a.show('pause');
}
window.addEventListener('blur', () => {
  input.clear();
  pause();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    pause();
    audio.ctx?.suspend();
  } else if (audio.ctx) audio.unlock();
});
window.addEventListener('pointerdown', () => audio.unlock());
window.addEventListener('pointerup', () => audio.unlock());
ui.addEventListener('pointerover', (e) => {
  const el = e.target.closest('button');
  if (el && !el.contains(e.relatedTarget)) audio.play('hover');
});
ui.addEventListener('click', (e) => {
  const button = e.target.closest('[data-go]');
  if (!button || button.disabled) return;
  audio.play('click');
  a.go(button.dataset.go);
});
ui.addEventListener('input', (e) => {
  if (e.target.type === 'range') {
    const v = e.target.nextElementSibling;
    v.textContent = e.target.value + v.dataset.unit;
    if (e.target.dataset.field.startsWith('pref.')) field(a, e.target);
  }
});
ui.addEventListener('change', (e) => {
  if (e.target.dataset.field) field(a, e.target);
});
const held = new Set();
function keyboardTest() {
  ui.querySelector('#held').innerHTML = [...held].map((k) => '<kbd>' + esc(keyName(k)) + '</kbd>').join('');
  ui.querySelectorAll('[data-test]').forEach((el) =>
    el.classList.toggle('pressed', held.has(el.dataset.test))
  );
}
function rebind(code) {
  const [id, k] = a.binding.split(':').map(Number);
  if (code !== 'Escape') {
    const old = id === -1 ? settings.admin : settings.keys[id][k];
    const who = conflict(settings, code);
    if (who && code !== old) {
      a.toast(keyName(code) + ' • ' + who + ' already uses this key');
      return;
    }
    if (id === -1) settings.admin = code;
    else settings.keys[id][k] = code;
    a.store();
  }
  a.binding = null;
  a.render();
}
let secret = '';
window.addEventListener('keydown', (e) => {
  const code = e.code;
  audio.unlock();
  if (a.binding) {
    e.preventDefault();
    if (!e.repeat) rebind(code);
    return;
  }
  if (a.view === 'tester' && code !== 'Escape') {
    e.preventDefault();
    held.add(code);
    keyboardTest();
    return;
  }
  if (e.target.matches('input,select') && code !== 'Escape') return;
  if (code === 'Escape') {
    e.preventDefault();
    if (e.repeat) return;
    if (a.view === 'fight') pause();
    else if (a.view !== 'home') a.go('back');
    return;
  }
  if (code === settings.admin && ['fight', 'pause', 'home', 'admin'].includes(a.view)) {
    e.preventDefault();
    if (!e.repeat && !a.game?.finished) a.go(a.view === 'admin' ? 'resume' : 'admin');
    return;
  }
  if (a.view === 'fight') {
    if (settings.keys.some((k) => k.includes(code)) || ['Space', 'Tab'].includes(code)) e.preventDefault();
    if (!e.repeat) input.key(code, true);
    return;
  }
  if (a.view === 'home') {
    secret = (secret + code).slice(-82);
    if (secret.endsWith('ArrowUpArrowUpArrowDownArrowDownArrowLeftArrowRightArrowLeftArrowRightKeyBKeyA')) {
      a.book.secret = true;
      save('records', a.book);
      a.toast('Secret unlocked • Top hat');
      audio.play('win');
    }
  }
  if (['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft'].includes(code)) {
    e.preventDefault();
    let buttons = [...ui.querySelectorAll('button:not(:disabled),input,select')];
    if (a.view === 'home') buttons = [...ui.querySelectorAll('.titleMenu button,.foot button,.tools button')];
    const i = buttons.indexOf(document.activeElement),
      inc = ['ArrowDown', 'ArrowRight'].includes(code) ? 1 : -1;
    buttons[i === -1 ? 0 : (i + inc + buttons.length) % buttons.length]?.focus();
    audio.play('hover');
  } else if (code === 'Enter' && !e.target.closest('button') && a.view === 'home') {
    e.preventDefault();
    a.go('play');
  }
});
window.addEventListener('keyup', (e) => {
  held.delete(e.code);
  if (a.view === 'tester') keyboardTest();
  if (a.view === 'fight') input.key(e.code, false);
});
function frame(now) {
  const dt = Math.min(0.083, (now - previous) / 1000);
  previous = now;
  frames++;
  if (now - lastFPS >= 750) {
    fps.textContent = Math.round((frames * 1000) / (now - lastFPS)) + ' FPS';
    lastFPS = now;
    frames = 0;
  }
  const g = a.game,
    t = now * 0.001;
  if (g && a.view === 'fight') {
    input.pollPads();
    accumulator += dt;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      g.step(STEP, (id) => {
        const value = input.read(id);
        if (a.lesson === 0 && value.move) a.nextLesson();
        return value;
      });
      if (g.scale && g.stop <= 0) renderer.fx.tick(STEP * g.scale);
    }
    renderer.draw(g, dt);
    a.hud?.();
    if (g.finished && !g.outro) finish(a);
  } else if (g && a.view !== 'results') {
    renderer.draw(g, 0);
  } else {
    const time = settings.reduced || !settings.animated ? 0 : t;
    renderer.scene(8, time);
    if (a.view === 'home') titleArt(renderer.c, time);
    if (a.view === 'results' && !settings.reduced) {
      for (let i = 0; i < (105 * settings.particles) / 100; i++)
        box(
          renderer.c,
          (i * 359.1 + Math.sin(t + i) * 35 + 1600) % 1600,
          (i * 227 + t * 150) % 930,
          9,
          15,
          COLORS[i % 4]
        );
    }
  }
  for (const { c, p } of a.portraits) {
    c.clearRect(0, 0, c.canvas.width, c.canvas.height);
    drawFighter(c, p, settings.reduced ? 0 : t, a.view === 'results');
  }
  audio.tick(
    a.view === 'results'
      ? 'victory'
      : a.view === 'fight'
        ? g.training
          ? 'training'
          : g.sudden || g.fighters.filter((f) => !f.out).every((f) => f.stocks === 1)
            ? 'final'
            : g.rules.map
        : a.view === 'home'
          ? 'home'
          : 'select'
  );
  requestAnimationFrame(frame);
}
let previous = performance.now(),
  lastFPS = previous,
  frames = 0;
resize();
a.sync();
a.show('home');
requestAnimationFrame(frame);
export { a as app };
