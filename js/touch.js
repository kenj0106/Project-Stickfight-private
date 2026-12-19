import { icon } from './icons.js';

export function touchEnabled({ touch }) {
  return touch === 'Auto'
    ? navigator.maxTouchPoints > 0 || matchMedia('(any-pointer: coarse)').matches
    : touch !== 'Off';
}
// Keep touch assignments independent of slot numbers and keyboard bindings.
export function touchPlayers(settings, players) {
  if (!touchEnabled(settings)) return [];
  return players.filter((p) => p.role === 'Human').slice(0, settings.touch === 'One player' ? 1 : 2);
}

function pad(p) {
  const button = (action, name, glyph) =>
    `<button class="padButton" data-action="${action}" aria-label="P${p.id + 1} ${name}">${icon(glyph)}${name}</button>`;
  return `<div class="pad" data-player="${p.id}" style="--player:${p.color}">
    <div class="stick" data-action="move" aria-label="P${p.id + 1} move and aim">
      ${icon('padArrows')}<b>P${p.id + 1}</b>
    </div>
    <div class="padActions">${button(6, 'Item', 'item')}${button(2, 'Jump', 'jump')}${button(5, 'Dash', 'dash')}${button(4, 'Attack', 'bolt')}</div>
  </div>`;
}

export class TouchControls {
  constructor(root, input) {
    this.root = root;
    this.input = input;
    this.pointers = new Map();
    root.addEventListener('contextmenu', (e) => e.preventDefault());
    root.addEventListener('pointerdown', (e) => {
      const target = e.target.closest('[data-action]');
      if (!target || e.button !== 0) return;
      e.preventDefault();
      // A second finger on an occupied control must not release the first one.
      for (const active of this.pointers.values()) if (active.target === target) return;
      target.setPointerCapture(e.pointerId);
      const prefix = 'touch' + target.closest('.pad').dataset.player + '-';
      const action = target.dataset.action;
      this.pointers.set(e.pointerId, { target, prefix, action });
      target.classList.add('held');
      if (action === 'move') this.move(e);
      else input.key(prefix + action, true);
    });
    root.addEventListener('pointermove', (e) => this.move(e));
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
      root.addEventListener(type, (e) => this.release(e.pointerId));
  }
  move(e) {
    const active = this.pointers.get(e.pointerId);
    if (active?.action !== 'move') return;
    const { target, prefix } = active;
    const rect = target.getBoundingClientRect();
    const radius = rect.width / 2;
    const x = (e.clientX - rect.left) / radius - 1;
    const y = (e.clientY - rect.top) / radius - 1;
    const distance = Math.max(1, Math.hypot(x, y));
    target.lastElementChild.style.transform = `translate(${(x * 100) / distance}%, ${(y * 100) / distance}%)`;
    this.input.key(prefix + 0, x / distance < -0.24);
    this.input.key(prefix + 1, x / distance > 0.24);
    this.input.key(prefix + 3, y / distance > 0.52);
    // Aiming up on the stick must not spend a jump.
    this.input.key(prefix + 7, y / distance < -0.52);
  }
  release(id) {
    const active = this.pointers.get(id);
    if (!active) return;
    this.pointers.delete(id);
    const { target, prefix, action } = active;
    target.classList.remove('held');
    if (action === 'move') {
      target.lastElementChild.style.transform = '';
      for (const key of [0, 1, 3, 7]) this.input.key(prefix + key, false);
    } else this.input.key(prefix + action, false);
  }
  clear() {
    for (const id of this.pointers.keys()) this.release(id);
  }
  show(players) {
    // The tutorial replaces the HUD mid-gesture. Keep active controls mounted.
    const ids = players.map((p) => p.id).join();
    if (ids === this.ids) return;
    this.clear();
    this.ids = ids;
    this.root.classList.toggle('dual', players.length === 2);
    this.root.innerHTML = players.map(pad).join('');
  }
}
