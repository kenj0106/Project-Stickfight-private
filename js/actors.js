import { drawRig } from './rig.js';
import { dot, path, box, ink, TAU } from './art.js';
import { clamp } from './math.js';

export function weaponArt(c, w) {
  const a = w.color;
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  if (w.kind === 'gun') {
    const len = [33, 31, 56, 49, 76, 40, 61, 57, 51, 58][w.id];
    const h = [13, 13, 15, 14, 10, 18, 24, 16, 22, 21][w.id];
    if (w.dual) {
      box(c, -1, -17, 31, 10, ink, 3);
      box(c, 4, -15, 21, 4, a, 1);
    }
    box(c, -7, -4, 12, 22, ink, 2);
    if (len > 40) {
      path(c, [-20, -h / 2, 2, -7, 2, 5, -21, 12], ink);
      box(c, -18, -3, 16, 6, '#454261');
      if ([2, 5, 9].includes(w.id)) path(c, [8, 3, 15, 18, 25, 18, 23, 2], ink);
    }
    box(c, -9, -h * 0.5, len, h, ink, 3);
    box(c, -5, -h * 0.5 + 3, len - 11, h * 0.4, '#696d8f', 2);
    box(c, len - 12, -h * 0.5 - 2, 7, h + 4, ink, 2);
    box(c, len - 10, -h * 0.5, 4, h, a);
    box(c, 2, -h * 0.5 + 2, len * 0.37, 3, a);
    if (w.id === 4 || w.id === 7) {
      box(c, 1, -17, 27, 11, ink, 3);
      box(c, 5, -14, 19, 4, a);
    }
    if (w.id === 9) for (let i = 0; i < 3; i++) box(c, 12, -8 + i * 6, 33, 3, '#9d9aa6');
    if (w.id === 6) path(c, [45, -7, 69, 0, 45, 7], a);
    if (w.id === 8) {
      dot(c, 14, 5, 14, ink);
      dot(c, 14, 5, 8, '#666882');
    }
    if (w.id === 3) box(c, 10, 1, 19, 7, '#bb6848', 2);
  } else if (w.kind === 'melee') {
    path(c, [-10, 0, 39, 0], ink, 10);
    path(c, [-8, 0, 38, 0], '#997563', 5);
    if (w.id === 10) {
      path(c, [15, 0, 63, 0], ink, 17);
      path(c, [15, 0, 63, 0], a, 11);
    }
    if (w.id === 11 || w.id === 15) {
      path(c, [10, -8, 70, -7, 83, 0, 68, 8, 10, 8], ink);
      path(c, [11, -5, 69, -4, 79, 0, 67, 5, 11, 5], a);
      box(c, 7, -14, 7, 28, '#d6993e', 2);
      box(c, 15, -3, 51, 3, '#fff');
    }
    if (w.id === 12) {
      box(c, 35, -29, 32, 58, ink, 5);
      box(c, 39, -24, 24, 48, '#696d8a', 3);
      box(c, 39, -6, 24, 12, a);
    }
    if (w.id === 13) {
      path(c, [-32, 0, 99, 0], ink, 9);
      path(c, [-31, 0, 97, 0], '#dfa870', 4);
      path(c, [86, -11, 122, 0, 86, 11], ink);
      path(c, [89, -7, 115, 0, 89, 7], a);
    }
    if (w.id === 14) {
      dot(c, 10, 0, 21, ink);
      dot(c, 10, 0, 17, a);
      box(c, -13, -9, 11, 18, '#fff', 3);
    }
  } else {
    if (w.id === 16) {
      dot(c, 0, 1, 15, ink);
      dot(c, 0, 1, 11, '#517847');
      box(c, -6, -16, 14, 7, ink, 2);
      box(c, -6, -5, 4, 7, a);
    }
    if (w.id === 17) {
      box(c, -15, -10, 30, 20, ink, 5);
      box(c, -13, -8, 26, 16, a, 3);
      box(c, -4, -8, 8, 16, '#ffdb7d');
      path(c, [13, 0, 18, -4, 20, -13], ink, 4);
      dot(c, 20, -13, 4, '#ffce40');
    }
    if (w.id === 18) {
      box(c, -17, -22, 34, 44, ink, 5);
      box(c, -14, -20, 28, 40, '#e64435', 3);
      box(c, -15, -13, 30, 5, ink);
      box(c, -15, 9, 30, 5, ink);
      dot(c, 0, 0, 7, a);
    }
  }
  c.restore();
}
export function head(c, x, y, color, hat = 'None', eyes = true) {
  dot(c, x, y, 22, ink);
  dot(c, x, y, 18.6, color);
  if (eyes) {
    path(c, [x + 1, y - 3, x + 9, y, x + 3, y + 2], ink);
    path(c, [x + 12, y, x + 17, y - 4, x + 15, y + 2], ink);
  }
  if (hat === 'Bandana') {
    box(c, x - 20, y - 11, 39, 7, '#ef3443');
    path(c, [x - 17, y - 6, x - 33, y - 18, x - 47, y - 16], '#ef3443', 6);
  }
  if (hat === 'Crown') {
    path(
      c,
      [
        x - 14,
        y - 15,
        x - 21,
        y - 34,
        x - 7,
        y - 25,
        x,
        y - 40,
        x + 8,
        y - 25,
        x + 20,
        y - 34,
        x + 15,
        y - 15,
      ],
      ink
    );
    path(
      c,
      [
        x - 12,
        y - 17,
        x - 17,
        y - 29,
        x - 7,
        y - 22,
        x,
        y - 35,
        x + 8,
        y - 22,
        x + 17,
        y - 29,
        x + 13,
        y - 17,
      ],
      '#ffda33'
    );
  }
  if (hat === 'Visor') {
    box(c, x - 9, y - 7, 30, 12, ink, 4);
    box(c, x, y - 5, 19, 4, '#70f7ff');
  }
  if (hat === 'Horns')
    for (const dir of [-1, 1])
      path(c, [x + dir * 7, y - 14, x + dir * 21, y - 34, x + dir * 17, y - 10], '#ff5349');
  if (hat === 'Halo') {
    c.beginPath();
    c.ellipse(x, y - 30, 19, 5, 0, 0, TAU);
    c.strokeStyle = '#ffed69';
    c.lineWidth = 4;
    c.stroke();
  }
  if (hat === 'Top hat') {
    box(c, x - 24, y - 19, 48, 6, ink, 2);
    box(c, x - 15, y - 40, 30, 25, ink, 3);
    box(c, x - 15, y - 26, 30, 5, '#a651ff');
  }
}

// Angles and endpoints are expressed in local coordinates around the feet.
// Phase follows distance travelled, so running stays in sync with actual motion.
export function drawFighter(c, f, t, victory = false) {
  c.save();
  c.translate(f.x, f.y);
  c.scale(f.face * f.size, f.size);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const color = f.color;
  if (f.rig && f.stun && !victory) {
    c.translate(0, -45);
    c.rotate(f.spin * f.face * 0.68);
    c.translate(0, 45);
    drawRig(c, f.rig);
    if (f.weapon) {
      const hand = f.rig.pts[6];
      c.translate(hand.x, hand.y);
      c.rotate(0.9);
      weaponArt(c, f.weapon);
    }
    c.restore();
    return;
  }
  const run = f.floor ? Math.min(1, Math.abs(f.vx) / 330) : 0;
  const wave = Math.sin(f.run),
    cycle = Math.cos(f.run);
  const crouch = (f.land / 0.135) * 9 + f.charge * 8;
  const bob = crouch + (run ? Math.abs(cycle) * -5 : Math.sin(t * 3 + f.id) * 2);
  let hips = [0, -36 + bob],
    shoulder = [6 * run + 2, -60 + bob],
    neck = [11 * run + 4, -80 + bob];
  let leg1 = [
    -14 - 10 * run * wave,
    -23 + bob * 0.6,
    -19 - 20 * run * wave,
    -7 - 17 * run * Math.max(cycle, 0),
  ];
  let leg2 = [
    15 + 14 * run * wave,
    -22 + bob * 0.6,
    18 + 21 * run * wave,
    -7 - 17 * run * Math.max(-cycle, 0),
  ];
  if (run) {
    leg1 = [1 - 21 * wave, -21 + bob - 7 * cycle, -6 - 32 * wave, -8 - 17 * Math.max(cycle, 0)];
    leg2 = [1 + 21 * wave, -21 + bob + 7 * cycle, -6 + 32 * wave, -8 - 17 * Math.max(-cycle, 0)];
  }
  let arm1 = [-17 - 15 * run * wave, -47 + bob, -9 - 22 * run * wave, -36 + bob];
  let arm2 = [18 + 13 * run * wave, -45 + bob, 30 + 14 * run * wave, -58 + bob];
  let angle = f.weapon?.kind === 'melee' ? -0.91 : 0;
  if (!f.floor) {
    leg1 = [-14, -29, -28, -16];
    leg2 = [19, -33, 21, -14];
    arm1 = [-16, -55, -28, f.vy > 90 ? -74 : -47];
    arm2 = [17, -49, 29, f.vy > 90 ? -72 : -61];
    if (f.flipped && f.jumpFx > 0 && !f.swing) {
      c.translate(0, -47);
      c.rotate(TAU * (1 - f.jumpFx / 0.24));
      c.translate(0, 47);
    }
  }
  if (f.charging && f.charge > 0.12) {
    shoulder = [-11, -49];
    neck = [-13, -70];
    arm1 = [-28, -50, -35, -61];
    arm2 = [-24, -56, -16, -76];
    angle = -2.19;
  }
  if (f.swing > 0) {
    const u = clamp(f.poseTime / f.swingTime, 0, 1);
    const extend = Math.sin(Math.min(1, u * 1.72) * Math.PI * 0.8);
    const ax = Math.cos(f.aim),
      ay = Math.sin(f.aim);
    if (f.pose === 'kick') {
      leg2 = [28, -38 + ay * 20, 43 + 31 * extend * ax, -39 + ay * 66 * extend];
      shoulder = [-15, -55];
      neck = [-22, -73];
      arm1 = [-30, -46, -43, -32];
    } else if (f.pose === 'shoot') {
      arm2 = [14, -52, 29 * ax, -50 + ay * 29];
      arm1 = [9, -39, 35 * ax, -47 + ay * 35];
      angle = f.aim - f.flash * 1.9;
    } else if (f.pose === 'slash') {
      angle = -1.64 + u * 2.27 + f.aim * 0.41;
      const w = f.weapon || f.lastWeapon;
      if (w && u < 0.87) {
        c.beginPath();
        c.arc(8, -52, w.reach * 0.78, angle - 0.84, angle + 0.14);
        c.strokeStyle = w.color + 'b0';
        c.lineWidth = 8;
        c.stroke();
      }
      arm2 = [19, -56, 27 + 17 * extend, -50 + Math.sin(angle) * 25];
    } else {
      arm2 = [29, -55 + ay * 21, 33 + 35 * extend * ax, -53 + ay * 57 * extend];
      shoulder = [12, -57];
      neck = [16, -76];
    }
  }
  if (f.stun) {
    c.translate(0, -43);
    c.rotate(f.spin * f.face);
    c.translate(0, 43);
    const drag = clamp(f.vx * f.face * 0.023, -27, 27),
      sway = Math.sin(t * 26) * 9;
    arm1 = [-14 - drag, -57, -26 - drag, -69 + sway];
    arm2 = [14 - drag, -43, 25 - drag, -27 - sway];
    leg1 = [-17 - drag * 0.5, -24, -28 - drag, -14 + sway];
    leg2 = [14 - drag * 0.55, -30, 22 - drag, -18 - sway];
    neck = [-drag * 0.55, -76];
  } else if (f.dodge) {
    c.translate(0, -29);
    c.scale(1, 0.71);
    c.rotate((1 - f.dodge / 0.16) * TAU);
    c.translate(0, 40);
  }
  if (victory) {
    arm1 = [-17, -74, -28, -98 + Math.sin(t * 12) * 6];
    arm2 = [19, -75, 34, -97 + Math.cos(t * 12) * 7];
  }
  for (const [col, width] of [
    [ink, 20],
    [color, 12],
  ]) {
    for (const pts of [
      [...hips, ...leg1],
      [...hips, ...leg2],
      [...shoulder, ...arm1],
      [...hips, ...shoulder, ...neck],
      [...shoulder, ...arm2],
    ])
      path(c, pts, col, width);
  }
  head(c, ...neck, color, f.hat);
  if (f.weapon && !victory) {
    c.save();
    c.translate(arm2[2], arm2[3]);
    c.rotate(angle);
    if (f.pickup) {
      c.rotate((f.pickup / 0.46) * TAU);
      const scale = 1 + Math.sin((f.pickup / 0.46) * Math.PI) * (0.22 + 0.015 * f.weapon.id);
      c.scale(scale, scale);
    }
    weaponArt(c, f.weapon);
    c.restore();
  }
  c.restore();
}
