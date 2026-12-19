import { random, clamp, pick } from './math.js';
import { path, dot, label, TAU } from './art.js';

import { rig, integrateRig, drawRig } from './rig.js';
export class Effects {
  constructor(settings) {
    this.settings = settings;
    this.clear();
  }
  clear() {
    this.parts = [];
    this.dolls = [];
    this.flash = 0;
  }
  emit(e) {
    const s = this.settings;
    const { type, x, y, color = '#fff' } = e;
    const push = (kind, life, extra = {}) =>
      this.parts.push({ x, y, life, max: life, color, kind, vx: 0, vy: 0, ...extra });
    const big = ['critical', 'explosion', 'ko'].includes(type);
    if (type === 'ko' && !s.reduced) {
      this.dolls.push(rig(e));
      push('ko', 0.46, { x: clamp(x, 125, 1475), y: clamp(y, 110, 670) });
    }
    if (e.damage && s.numbers)
      push('text', 0.61, {
        vx: random(-45, 45),
        vy: -146,
        y: y - 45,
        text: '+' + Math.round(e.damage) + '%',
        color: big ? '#ffda35' : '#fff',
      });
    if (type === 'pickup')
      push('orbit', 0.46, { r: 42 + e.w.id * 1.3, count: 4 + (e.w.id % 7), spin: 1 + e.w.id * 0.12 });
    if (type === 'pickup') push('text', 0.73, { vy: -77, y: y - 68, text: e.w.name });
    if (big && !s.flash) this.flash = 0.09;
    if (big || ['double', 'respawn', 'pickup', 'dash', 'dodge'].includes(type))
      push('ring', 0.35, { r: e.r || (big ? 140 : 60) });
    if (type === 'critical' && !s.flash) push('star', 0.145, { r: 95, color: '#fff6ab' });
    if (type === 'fire' && e.w.kind === 'gun') {
      if (!s.flash) push('star', 0.08, { r: 28, color: e.w.color });
      if (!e.w.laser && !e.w.blast)
        push('case', 0.54, {
          x: x - e.face * 36,
          vx: -e.face * random(60, 135),
          vy: -144,
          gravity: 780,
          color: '#ffd24b',
        });
    }
    const n = big
      ? 39
      : {
          hit: 14,
          land: 9,
          jump: 5,
          shatter: 18,
          fire: 5,
          double: 8,
          respawn: 18,
          pickup: 8,
          dodge: 7,
          dash: 9,
        }[type] || 0;
    const amount =
      n *
      s.particles *
      0.01 *
      (s.reduced ? 0.25 : 1) *
      { Low: 0.32, Medium: 0.67, High: 1, Ultra: 1.5 }[s.quality];
    for (let i = 0; i < amount; i++) {
      const a = random(0, TAU),
        speed = random(85, big ? 900 : 440);
      const dust = type === 'land' || type === 'jump';
      push(dust ? 'dust' : 'spark', random(0.13, big ? 0.6 : 0.34), {
        vx: Math.cos(a) * speed,
        vy: dust ? -random(5, 97) : Math.sin(a) * speed,
        gravity: 330,
        color: dust ? '#fff' : pick([color, '#fff', e.w?.color || '#ffcf47']),
      });
    }
    if (this.parts.length > 440) this.parts.splice(0, this.parts.length - 440);
  }
  tick(dt) {
    this.flash = Math.max(0, this.flash - dt);
    for (const p of this.parts) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.gravity || 0) * dt;
    }
    this.parts = this.parts.filter((p) => p.life > 0);
    for (const d of this.dolls) {
      d.life -= dt;
      integrateRig(d, dt);
    }
    this.dolls = this.dolls.filter((d) => d.life > 0);
  }
  draw(c) {
    for (const d of this.dolls) {
      c.globalAlpha = d.life;
      drawRig(c, d);
    }
    for (const p of this.parts) {
      const a = p.life / p.max,
        { x, y, color } = p;
      c.globalAlpha = Math.min(1, a * 2);
      switch (p.kind) {
        case 'orbit':
          for (let i = 0; i < p.count; i++) {
            const angle = (i * TAU) / p.count + p.spin * (1 - a);
            dot(c, x + Math.cos(angle) * p.r * a, y + Math.sin(angle) * p.r * a, 3.2, color);
          }
          break;
        case 'dust':
          dot(c, x, y, a * 7, '#fff9');
          break;
        case 'ring':
          c.beginPath();
          c.arc(x, y, p.r * (1 - a * a), 0, TAU);
          c.strokeStyle = color;
          c.lineWidth = 8 * a;
          c.stroke();
          break;
        case 'spark':
          path(c, [x, y, x - p.vx * 0.033 * a, y - p.vy * 0.033 * a], color, a * 4);
          break;
        case 'case':
          path(c, [x, y, x + Math.cos(a * 16) * 8, y + Math.sin(a * 16) * 8], color, 4);
          break;
        case 'text':
          label(c, p.text, x, y, 25, color);
          break;
        case 'ko':
          label(c, 'K.O.!', x, y, 68 + 20 * a, color, 9);
          break;
        case 'star':
          for (let j = 0; j < 8; j++) {
            const v = (j * TAU) / 8;
            path(c, [x, y, x + p.r * a * Math.sin(v), y + p.r * a * Math.cos(v)], color, 6);
          }
          break;
      }
    }
    c.globalAlpha = 1;
  }
}
