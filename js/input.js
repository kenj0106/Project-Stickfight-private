export function keyName(code) {
  const symbol = {
    ArrowLeft: '←',
    ArrowRight: '→',
    ArrowUp: '↑',
    ArrowDown: '↓',
    Comma: ',',
    Period: '.',
    Slash: '/',
    Semicolon: ';',
    Quote: "'",
    BracketLeft: '[',
    BracketRight: ']',
    Backslash: '\\',
    Backquote: '`',
    Equal: '=',
    Minus: '-',
  };
  return (
    symbol[code] ||
    code
      .replace(/^Key|^Digit/, '')
      .replace('Numpad', 'Num ')
      .replace('Left', ' L')
      .replace('Right', ' R')
  );
}
export function conflict(settings, code) {
  if (['Escape', 'Tab', 'F5', 'F11', 'F12', 'MetaLeft', 'MetaRight', 'Unidentified', ''].includes(code))
    return 'Reserved key';
  if (code === settings.admin) return 'Admin shortcut';
  for (let i = 0; i < 4; i++) {
    const idx = settings.keys[i].indexOf(code);
    if (idx !== -1) return 'Player ' + (i + 1);
  }
}
// Sandboxed frames may disallow controller enumeration while keyboard play is available.
export function pads() {
  try {
    return navigator.getGamepads?.() || [];
  } catch {
    return [];
  }
}
export class Input {
  constructor(settings) {
    this.settings = settings;
    this.down = new Set();
    this.pressed = new Set();
    this.released = new Set();
  }
  key(code, down) {
    if (down) {
      if (!this.down.has(code)) this.pressed.add(code);
      this.down.add(code);
    } else {
      if (this.down.has(code)) this.released.add(code);
      this.down.delete(code);
    }
  }
  clear() {
    this.down.clear();
    this.released.clear();
    this.pressed.clear();
  }
  pollPads() {
    const connected = pads();
    this.settings.pads.forEach((n, id) => {
      const pad = connected[n];
      const held = (i) => pad?.buttons[i]?.pressed;
      const values = [
        held(14) || pad?.axes[0] < -0.42,
        held(15) || pad?.axes[0] > 0.42,
        held(0) || held(12) || pad?.axes[1] < -0.56,
        held(13) || pad?.axes[1] > 0.56,
        held(2) || held(7),
        held(1) || held(5),
        held(3) || held(4),
      ];
      values.forEach((v, i) => {
        const key = 'pad' + id + '-' + i;
        if (v || this.down.has(key)) this.key(key, !!v);
      });
    });
  }
  read(id) {
    const codes = this.settings.keys[id];
    const pad = 'pad' + id + '-',
      touch = 'touch' + id + '-';
    const test = (set, i) => set.has(codes[i]) || set.has(pad + i) || set.has(touch + i);
    const held = (i) => test(this.down, i),
      tap = (i) => test(this.pressed, i);
    const value = {
      move: Number(held(1) || tap(1)) - Number(held(0) || tap(0)),
      up: held(2) || this.down.has(touch + 7),
      down: held(3),
      jump: tap(2),
      fall: tap(3),
      press: tap(4),
      attack: held(4),
      release: test(this.released, 4),
      dodge: tap(5),
      pick: tap(6),
    };
    for (const edges of [this.pressed, this.released]) {
      if (!edges.size) continue;
      for (let i = 0; i < codes.length; i++) {
        edges.delete(codes[i]);
        edges.delete(pad + i);
        edges.delete(touch + i);
      }
      edges.delete(touch + 7);
    }
    return value;
  }
}
