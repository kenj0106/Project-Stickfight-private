import { backdrop, platforms, ambient, drawHazard } from './scenery.js';
import { box, dot, glow, path, label, ink } from './art.js';
import { clamp, lerp, random, clock } from './math.js';
import { weaponArt, drawFighter, head } from './actors.js';
import { Effects } from './effects.js';
import { makeStage } from './maps.js';

export function preview(id) {
  const image = backdrop(id, 480),
    c = image.getContext('2d');
  platforms(c, makeStage(id));
  return image.toDataURL();
}
export class Renderer {
  constructor(canvas, settings) {
    this.canvas = canvas;
    this.c = canvas.getContext('2d', { alpha: false });
    this.settings = settings;
    this.fx = new Effects(settings);
    this.camera = { x: 800, y: 450, z: 1 };
    this.resize();
  }
  resize() {
    const ratio = Math.min(
      devicePixelRatio,
      { Low: 0.66, Medium: 1, High: 1.45, Ultra: 2 }[this.settings.quality]
    );
    // The title illustration covers a cropped viewport on phones.
    const width = this.canvas.matches('.mobile[data-view="home"] #arena')
      ? Math.max(this.canvas.clientWidth, (this.canvas.clientHeight * 16) / 9)
      : Math.min(innerWidth, (innerHeight * 16) / 9);
    const w = this.mobile ? this.canvas.clientWidth : width;
    const h = this.mobile ? this.canvas.clientHeight : (width * 9) / 16;
    if (!w || !h) return;
    this.pixelScale = Math.min(w / 1600, h / 900);
    // Leave room for both thumbs when the single pad overlays the bottom corners.
    const overlay = this.singlePad && matchMedia('(orientation: landscape)').matches;
    this.playWidth = this.mobile ? Math.min(2000, (w * (overlay ? 0.61 : 0.94)) / this.pixelScale) : 1510;
    if (this.canvas.width === Math.round(w * ratio) && this.canvas.height === Math.round(h * ratio)) return;
    this.canvas.width = Math.round(w * ratio);
    this.canvas.height = Math.round(h * ratio);
    this.bg = null;
  }
  scene(id, t) {
    const c = this.c;
    if (!this.bg || this.bgId !== id) {
      this.bg = backdrop(id, Math.min(2560, Math.max(960, this.canvas.width)));
      this.bgId = id;
    }
    const { width, height } = this.canvas;
    const scale = Math.max(width / 1600, height / 900);
    // Fill the background, then fit the entire play area without stretching fighters.
    c.setTransform(scale, 0, 0, scale, width / 2 - scale * 800, height / 2 - scale * 450);
    c.drawImage(this.bg, 0, 0, 1600, 900);
    c.lineCap = c.lineJoin = 'round';
    if (this.settings.animated && !this.settings.reduced) ambient(c, id, t);
  }
  track(g, dt) {
    const cam = this.camera,
      s = this.settings;
    let x1 = 1690,
      x2 = -90,
      y1 = 1030,
      y2 = -230;
    for (const f of g.living) {
      x1 = Math.min(x1, f.x - 100 * f.size);
      x2 = Math.max(x2, f.x + 100 * f.size);
      y1 = Math.min(y1, f.y - 147 * f.size);
      y2 = Math.max(y2, f.y + 30);
    }
    if (x1 > x2 || g.finished) return;
    const limit = this.mobile ? 1.8 : 1.32;
    const z = Math.min(
      g.countdown ? 1 : limit,
      this.playWidth / (x2 - x1),
      (this.mobile ? 720 : 682) / (y2 - y1)
    );
    const blend = s.reduced ? 1 : 1 - Math.exp(-(3 + s.camera * 0.09) * dt);
    cam.z = lerp(cam.z, s.reduced ? Math.min(z, 1) : z, z < cam.z ? Math.max(0.18, blend) : blend);
    const tx = clamp((x1 + x2) * 0.5, 800 - 475, 800 + 475);
    const ty = (y1 + y2) * 0.5 + 52 / cam.z;
    const half = (this.playWidth + 90) / (2 * cam.z);
    cam.x = clamp(lerp(cam.x, tx, blend), x2 - half, Math.max(x2 - half, x1 + half));
    cam.y = clamp(
      lerp(cam.y, lerp(446, ty, 0.68), blend),
      y2 - 305 / cam.z,
      Math.max(y2 - 305 / cam.z, y1 + 404 / cam.z)
    );
  }
  draw(g, dt) {
    const c = this.c,
      s = this.settings,
      t = g.time;
    this.scene(g.stage.id, t);
    if (this.mobile) {
      const { width, height } = this.canvas;
      const scale = Math.min(width / 1600, height / 900);
      c.setTransform(scale, 0, 0, scale, width / 2 - 800 * scale, height / 2 - 450 * scale);
    }
    this.track(g, dt);
    const { x, y, z } = this.camera;
    const shake = s.reduced || !dt || !g.scale ? 0 : g.shake * 0.01 * s.shake * (g.finished ? g.outro : 1);
    c.save();
    c.translate(800 + random(-shake, shake), 450 + random(-shake, shake));
    c.scale(z, z);
    c.translate(-x, -y);
    platforms(c, g.stage, s.contrast);
    drawHazard(c, g.stage, t);
    for (const item of g.items) {
      c.save();
      c.translate(item.x, item.y + Math.sin(item.age * 4) * 4);
      if (item.age > 13) c.globalAlpha = 0.6;
      const color = item.w.color;
      dot(c, 0, 0, 26, ink);
      dot(c, 0, 0, 24, color);
      dot(c, 0, 0, 21, '#252241');
      c.rotate(-0.35);
      c.scale(item.w.kind === 'melee' ? 0.43 : 0.57, item.w.kind === 'melee' ? 0.43 : 0.57);
      if (item.w.kind !== 'throw') c.translate(-20, 0);
      weaponArt(c, item.w);
      c.restore();
    }
    for (const shot of g.shots) {
      const { x, y, w, vx, vy } = shot;
      if (shot.thrown || shot.meteor || w.kind === 'throw') {
        c.save();
        c.translate(x, y);
        c.rotate(shot.age * 12);
        if (shot.meteor) {
          glow(c, 0, 0, 66, '#ff4628ff');
          dot(c, 0, 0, 24, '#ffcb40');
        } else weaponArt(c, w);
        c.restore();
      } else {
        path(c, [x, y, x - vx * 0.045, y - vy * 0.045], w.color + '88', w.radius * 1.4);
        path(c, [x, y, x - vx * 0.026, y - vy * 0.026], w.color, w.radius * 0.88);
        dot(c, x, y, w.radius * 0.64, '#fff');
      }
    }
    for (const f of g.living) {
      if (g.effect('invisible')) continue;
      if (s.trails && !s.reduced && (Math.abs(f.vx) > 520 || f.dodge || f.stun)) {
        for (let i = -1; i <= 1; i++) {
          const py = f.y - 48 + i * 18;
          path(c, [f.x, py, f.x - f.vx * 0.08, py - f.vy * 0.08], f.color + '99', 6 - Math.abs(i) * 3);
        }
      }
      if (f.inv) {
        dot(c, f.x, f.y - 47, 62 * f.size, f.color + '4d');
        c.strokeStyle = f.color;
        c.lineWidth = 3;
        c.stroke();
      }
      drawFighter(c, f, t, g.won(f));
      const top = f.y - 122 * f.size;
      if (s.labels) {
        const tag =
          (f.role === 'Bot' ? 'CPU ' : 'P') +
          (f.id + 1) +
          (g.rules.mode === 'Teams' ? (f.team ? ' · B' : ' · A') : '');
        const font = this.mobile ? clamp(10 / (z * this.pixelScale), 21, 44) : 21;
        label(c, tag, f.x, top - font / 2, font, f.color, 5);
        path(c, [f.x - 7, top + 2, f.x + 7, top + 2, f.x, top + 10], f.color);
      }
      if (f.combo >= 2) label(c, f.combo + ' HIT', f.x, top - 40, 21, '#fff', 4);
      if (f.charge > 0.13) {
        box(c, f.x - 37, top - 28, 74, 7, ink, 3);
        box(c, f.x - 35, top - 26, 70 * Math.min(f.charge, 1), 3, f.color);
      }
      if (g.hitboxes) {
        c.strokeStyle = '#65ffac';
        c.lineWidth = 2;
        c.strokeRect(f.x - 19 * f.size, f.y - 91 * f.size, 38 * f.size, 91 * f.size);
      }
    }
    if (g.hitboxes) {
      for (const s of g.shots) {
        c.beginPath();
        c.arc(s.x, s.y, s.thrown ? 16 : s.w.radius, 0, Math.PI * 2);
        c.strokeStyle = '#ff365b';
        c.lineWidth = 3;
        c.stroke();
      }
    }
    if (g.hitboxes && g.box?.until > t) {
      const b = g.box;
      path(c, [b.x, b.y, b.endX, b.endY], '#ff244c99', b.r * 2);
    }
    this.fx.draw(c);
    c.restore();
    if (this.fx.flash && !s.flash) {
      c.save();
      c.resetTransform();
      box(c, 0, 0, this.canvas.width, this.canvas.height, '#fff2');
      c.restore();
    }
    if (!this.mobile) this.hud(g);
    g.notices.forEach((n, i) =>
      label(
        c,
        n.text,
        800,
        (this.mobile ? 55 : 106) + i * (this.mobile ? 47 : 32),
        this.mobile ? 39 : 25,
        n.color
      )
    );
    if (g.countdown || (!g.training && g.time < 0.58) || g.finished || !g.scale) {
      label(
        c,
        g.finished ? 'K.O.!' : !g.scale ? 'TIME FROZEN' : g.countdown ? Math.ceil(g.countdown) : 'FIGHT!',
        800,
        381,
        119,
        '#ffdc21',
        13
      );
    }
  }
  hud(g) {
    const c = this.c,
      s = this.settings;
    const width = s.large ? 359 : 310,
      gap = 18;
    const start = 800 - (g.fighters.length * (width + gap) - gap) / 2;
    g.fighters.forEach((f, index) => {
      const x = start + index * (width + gap),
        y = s.large ? 759 : 777;
      c.save();
      c.translate(x, y);
      if (s.large) c.scale(1.157, 1.157);
      if (f.out) c.globalAlpha = 0.58;
      box(c, 0, 0, 310, 104, '#090921ed', 12);
      box(c, 13, 0, 284, 4, f.color, 2);
      c.save();
      c.translate(40, 49);
      c.scale(1.22, 1.22);
      head(c, 0, 0, f.color, f.hat);
      c.restore();
      const team = g.rules.mode === 'Teams' ? '  /  ' + (f.team ? 'B' : 'A') : '';
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      c.fillStyle = f.color;
      c.font = '800 19px Barlow';
      c.fillText(f.name + team, 79, 25, 113);
      const d = Math.round(f.damage);
      const col = 'rgb(255 ' + Math.max(55, 255 - d * 1.5) + ' ' + Math.max(48, 255 - d * 2.7) + ')';
      label(c, f.out ? 'OUT' : f.respawn ? Math.ceil(f.respawn) + 's' : d + '%', 245, 49, 43, col, 0);
      label(c, f.weapon ? f.weapon.name : 'Unarmed', 133, 55, 18, '#eeeaff', 0);
      if (f.weapon)
        label(
          c,
          f.mods.ammo || g.effect('infinite') ? '∞' : String(f.ammo) + ' left',
          134,
          81,
          17,
          f.weapon.color,
          0
        );
      if (g.training || f.mods.lives) label(c, '∞', 41, 84, 26, f.color, 0);
      else for (let j = 0; j < f.stocks; j++) dot(c, 15 + j * 7.5, 84, 3.2, f.color);
      box(c, 198, 82, 95, 5, '#4b4763', 3);
      box(c, 198, 82, 95 * clamp(1 - f.dodgeCool / 0.84, 0, 1), 5, f.color, 3);
      c.restore();
    });
    box(c, 715, 18, 170, 60, '#090923e8', 13);
    label(
      c,
      g.sudden ? 'SUDDEN DEATH' : clock(g.rules.duration ? Math.ceil(g.rules.duration - g.time) : g.time),
      800,
      48,
      g.sudden ? 23 : 38,
      '#fff',
      0
    );
  }
}
