import { TAU, box, dot, path, gradient, glow, seed, surface } from './art.js';

const skies = [
  ['#191643', '#503589', '#fa6184', '#ffad68', '#513980'],
  ['#231638', '#612047', '#b83b3d', '#ff8045', '#39152c'],
  ['#070d36', '#19155b', '#5422a6', '#d234af', '#292068'],
  ['#132853', '#285496', '#53bddd', '#b3f2f9', '#5a7bc0'],
  ['#211831', '#45324e', '#aa5154', '#ffb15b', '#5d273c'],
  ['#040924', '#121547', '#262472', '#42246e', '#0c143b'],
  ['#062939', '#106269', '#3c9b82', '#b4df88', '#285449'],
  ['#090c22', '#151839', '#2b2862', '#473883', '#151438'],
  ['#070928', '#21134d', '#613397', '#fb548a', '#ff9759'],
];
function sun(c, x, y, r, striped, colors) {
  glow(c, x, y, r * 2.25, '#ff794779');
  c.save();
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.clip();
  const g = gradient(c, y - r, r * 2, ...colors);
  if (!striped) box(c, x - r, y - r, r * 2, r * 2, g);
  else {
    box(c, x - r, y - r, 2 * r, 0.97 * r, g);
    for (let i = 0; i < 11; i++) box(c, x - r, y + r * (-0.02 + i * 0.106), r * 2, (0.1 - i * 0.007) * r, g);
  }
  c.restore();
}
function clouds(c, rand, color, n) {
  for (let i = 0; i < n; i++) {
    const x = rand() * 1740 - 100,
      y = rand() * 420 + 90,
      w = 90 + rand() * 450,
      h = 3 + rand() * 27;
    path(
      c,
      [
        x,
        y,
        x + w * 0.35,
        y - h * 0.65,
        x + w * 0.42,
        y - h * 0.52,
        x + w * 0.62,
        y - h,
        x + w * 0.78,
        y - h * 0.36,
        x + w,
        y - h * 0.47,
        x + w * 0.72,
        y,
        x + w * 0.35,
        y + h * 0.31,
      ],
      color
    );
    box(c, x + w * 0.15, y + h * 0.61, w * 0.39, 2, color);
  }
}
function city(c, r, menu, neon) {
  const colors = neon
    ? ['#6c349d', '#432180', '#201959', '#0c1036']
    : ['#a84a8c', '#653581', '#342064', '#100f35'];
  const horizon = menu ? 771 : 610;
  for (let layer = 0; layer < 4; layer++) {
    const col = colors[layer];
    for (let x = -120; x < 1600;) {
      const w = Math.round((28 + layer * 20) * (1 + r() * 1.35)),
        y = Math.floor(horizon - 190 + r() * 188 + layer * 48 - (r() < 0.2 ? 120 : 0));
      const windows = neon ? ['#ff35d8', '#3adfff', '#9878ff'] : ['#ffb985', '#ef5498', '#836fff'];
      const light = windows[Math.floor(r() * 3)];
      box(c, x, y, w, 900 - y, col);
      if (r() < 0.69) box(c, x + w * 0.14, y - 17, w * 0.51, 21, col);
      if (r() < 0.52) {
        const ax = x + w * 0.47,
          ay = y - 32 - r() * 100;
        box(c, ax, ay, 3, y - ay, col);
        box(c, ax - 4, ay + 21, 11, y - ay - 15, col);
        dot(c, ax, ay, 2, '#ff6689');
      }
      box(c, x, y, 3, 900 - y, layer === 3 ? '#673999' : '#e673a858');
      if (layer > 0) {
        const step = 6 + layer * 3;
        for (let j = x + 7; j < x + w - step * 0.6; j += step)
          for (let k = y + 10; k < 900; k += step * 1.23)
            if (r() > 0.64) box(c, j, k, step * 0.48, step * 0.4, light + (r() < 0.16 ? 'cf' : '55'));
        if (r() < 0.37) box(c, x + 4, y + 4, w - 8, 3, light);
      }
      if (layer === 3 && r() < 0.38) {
        const t = neon ? '#3cd5ff' : '#ff4295';
        for (let z = 0; z < 6; z++) box(c, x + w - 17, y + 20 + z * 13, 12, 6, t);
        glow(c, x + w - 10, y + 48, 65, t + '50');
      }
      x += w + Math.floor(r() * 12);
    }
  }
}
function peaks(c, r, ice) {
  for (let layer = 0; layer < 3; layer++) {
    for (let x = -300; x < 1650; x += 180 + r() * 240) {
      const y = 230 + r() * 194 + layer * 132,
        w = 270 + r() * 235;
      const col = (ice ? ['#7099cf', '#3f65a3', '#283f7d'] : ['#84283a', '#4d1b35', '#321433'])[layer];
      path(
        c,
        [x - w, 840, x - w * 0.43, y + 143, x - w * 0.32, y + 149, x, y, x + w * 0.52, y + 159, x + w, 850],
        col
      );
      path(
        c,
        [x, y, x + w * 0.52, y + 159, x + w, 850, x + w * 0.11, 723, x + w * 0.25, y + 196],
        ice ? '#c8ffff55' : '#ff6d4336'
      );
      if (ice)
        path(
          c,
          [
            x - w * 0.32,
            y + 149,
            x,
            y,
            x + w * 0.32,
            y + 98,
            x + w * 0.11,
            y + 71,
            x + w * 0.2,
            y + 138,
            x - w * 0.02,
            y + 76,
            x - w * 0.2,
            y + 156,
            x - w * 0.14,
            y + 108,
          ],
          '#daffffb3'
        );
      else
        path(c, [x, y + 4, x - w * 0.07, y + 49, x + w * 0.01, y + 66, x - w * 0.22, y + 163], '#ff6945', 3);
    }
  }
}
function trees(c, r) {
  for (let layer = 0; layer < 3; layer++) {
    const col = ['#3d8d79', '#22665d', '#0c3a44'][layer];
    for (let x = -40; x < 1700; x += 80 + r() * 145) {
      const y = 150 + layer * 135 + r() * 160;
      path(
        c,
        [
          x - 30,
          910,
          x - 9,
          y + 63,
          x - 85,
          y - 32,
          x + 14,
          y + 33,
          x + 61,
          y - 72,
          x + 21,
          y + 82,
          x + 41,
          910,
        ],
        col
      );
      for (let j = 0; j < 13; j++) dot(c, x - 94 + r() * 200, y - r() * 73, 24 + r() * 61, col);
      path(c, [x + 19, y, x + 25, y + 245, x + 34, y], col);
    }
    for (let x = 50; x < 1500; x += 385) {
      const y = 420 + r() * 185;
      box(c, x, y, 65, 900 - y, col);
      box(c, x - 16, y, 97, 32, col);
      box(c, x, y + 59, 76, 12, col);
      box(c, x + 51, y + 36, 8, 355, '#ffffff12');
    }
  }
}
function mill(c, r) {
  for (let i = 0; i < 9; i++) {
    const x = i * 192,
      y = 170 + r() * 260,
      h = 39 + r() * 60;
    const col = i % 2 ? '#622b40' : '#412039';
    box(c, x, y, h, 900 - y, col);
    for (let k = 0; k < 5; k++) box(c, x - 6, y + 10 + k * 37, h + 12, 9, '#2b2139');
    for (let k = 0; k < 4; k++) dot(c, x + 25, y - 25 - k * 30, 28 + k * 10, '#ffd9aa12');
    dot(c, x, y, 3, '#ffcb70');
    path(c, [x, y + 190, x + 170, y + 190, x + 170, y + 570], col, 28);
  }
  for (let x = 0; x < 1650; x += 138) path(c, [x, 540, x + 69, 640, x + 138, 540], '#24182e', 15);
  box(c, 0, 535, 1600, 22, '#28192f');
  box(c, 0, 638, 1600, 20, '#28192f');
}
function space(c, r) {
  glow(c, 1100, 360, 400, '#8a6bfb77');
  dot(c, 1100, 360, 235, gradient(c, 125, 435, '#e1aaff', '#7b53eb', '#242074', '#15184e'));
  c.save();
  c.translate(1100, 360);
  c.rotate(-0.34);
  for (let i = 0; i < 6; i++) {
    c.beginPath();
    c.ellipse(0, 0, 370 + i * 12, 52 + i * 6, 0, -0.98, 4.11);
    c.strokeStyle = i === 2 ? '#eac0ffbb' : '#daaeff50';
    c.lineWidth = i === 3 ? 23 : 5;
    c.stroke();
  }
  c.restore();
  for (let i = 0; i < 65; i++) {
    const x = r() * 1600,
      y = 430 + r() * 480,
      w = 3 + r() * 28;
    path(
      c,
      [x, y, x + w, y - w * 0.4, x + w * 1.4, y + w * 0.52, x + w * 0.7, y + w, x, y + w * 0.75],
      '#161642'
    );
  }
}
export function backdrop(id, width = 1600) {
  const canvas = surface(width, Math.round((width * 9) / 16)),
    c = canvas.getContext('2d');
  c.scale(width / 1600, width / 1600);
  const r = seed(id * 31 + 199),
    menu = id === 8;
  box(c, 0, 0, 1600, 900, gradient(c, 0, menu ? 806 : 800, ...skies[id]));
  for (let i = 0; i < (id === 5 ? 950 : 330); i++) {
    const x = r() * 1600,
      y = r() * (id === 5 ? 900 : 466),
      size = r() * 1.7;
    dot(c, x, y, size, '#fff7ec77');
    if (r() > 0.94) {
      box(c, x - 4, y, 9, 1, '#ffffffa0');
      box(c, x, y - 4, 1, 9, '#ffffffa0');
    }
  }
  if (menu || id === 0 || id === 2) {
    sun(
      c,
      menu ? 1110 : 1060,
      menu ? 483 : 350,
      menu ? 291 : 192,
      true,
      id === 2 ? ['#ff82d1', '#fa398f', '#7023a3'] : ['#fff5af', '#ff9760', '#ff427e']
    );
    clouds(c, r, '#ff9dad33', menu ? 12 : 23);
    city(c, r, menu, id === 2);
  }
  if (id === 1 || id === 3) {
    sun(c, 520, 327, 119, false, id === 3 ? ['#f2ffff', '#c6faff'] : ['#ffc66a', '#ff4833']);
    clouds(c, r, '#ffd2ce28', 12);
    peaks(c, r, id === 3);
    if (id === 1) box(c, 0, 771, 1600, 140, gradient(c, 771, 110, '#ffed75', '#ff5421', '#4f1333'));
  }
  if (id === 4) mill(c, r);
  if (id === 5) space(c, r);
  if (id === 6) {
    sun(c, 752, 233, 141, false, ['#f7ffc9', '#fff698']);
    trees(c, r);
  }
  if (id === 7) {
    glow(c, 800, 527, 547, '#805df579');
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.arc(800, 465, 110 + i * 85, 0, TAU);
      c.lineWidth = i === 3 ? 8 : 2;
      c.strokeStyle = '#9ba1ff3b';
      c.stroke();
    }
    for (let i = -12; i <= 12; i++) path(c, [800 + i * 58, 589, 800 + i * 219, 900], '#867def65', 2);
    for (let i = 0; i < 10; i++) box(c, 0, 589 + i * i * 4, 1600, 2, '#867def65');
  }
  box(c, 0, 0, 1600, 900, gradient(c, 0, 900, '#07082140', '#15103c00', '#0a0a2400', '#06071cbb'));
  return canvas;
}

export function ambient(c, id, t) {
  const count = id === 3 ? 100 : 42;
  for (let i = 0; i < count; i++) {
    const x = (i * 327.47 + Math.sin(i + t) * 20 + 1600) % 1600;
    const y = (i * 251.4 + (id === 3 ? 1 : -1) * (t % 90) * (15 + (i % 9) * 6) + 9000) % 900;
    const color = id === 1 ? '#ff9554' : id === 6 ? '#cdff6d' : id === 8 ? '#ffcf87' : '#ffffff';
    if (id === 8) path(c, [x, y, x + 3, y - 6 - (i % 12), x + 4, y - 3], color + 'aa');
    else dot(c, x, y, (i % 3) + 0.72, color + '88');
  }
  if (id === 1)
    for (let i = 0; i < 80; i++) box(c, i * 20, 770 + 4 * Math.sin(t * 4 + i * 0.57), 22, 6, '#ffda47');
  if ([0, 2, 8].includes(id)) {
    const x = ((t * 51) % 1850) - 140;
    path(c, [x, 140, x - 90, 154, x - 2, 143], '#ffd2ff63');
    dot(c, x, 141, 2.2, '#fff');
  }
}
const trims = ['#ffa16f', '#ff6925', '#10f5ff', '#94faff', '#ffba34', '#b890ff', '#9ede6d', '#ad95ff'];
export function platforms(c, stage, contrast = false) {
  const id = stage.id;
  for (const p of stage.platforms) {
    if (p.broken) continue;
    const { x, y, w, h } = p,
      trim = contrast ? '#fff' : trims[id];
    const cut = Math.min(18, w / 4);
    c.save();
    c.translate(x, y);
    path(c, [0, 0, w, 0, w, h * 0.55, w - cut, h, cut, h, 0, h * 0.55], '#090b24');
    box(c, 3, 2, w - 6, h * 0.47, id === 6 ? '#32463d' : '#28264b');
    box(c, 0, 0, w, 7, trim);
    box(c, 0, 7, w, 4, trim + '66');
    for (let j = 20; j < w - 20; j += 64) {
      if (id === 4) path(c, [j, 11, j + 15, 11, j + 5, 23, j - 10, 23], trim + 'ac');
      else box(c, j, 13, Math.min(w - j, 36), 2, trim + '77');
      if (p.base && j < w - 47) {
        path(c, [j, 35, j + 7, 47, j + 32, 47, j + 41, 35], '#282449', 3);
        box(c, j + 12, 39, 16, 3, trim + '99');
      }
      if (id === 3) path(c, [j, h * 0.8, j + 8, h + 12 + (j % 17), j + 19, h * 0.8], '#93cbea');
      if (id === 6) {
        path(c, [j, h - 4, j + 3, h + 22 + (j % 35), j + 7, h - 5], '#396d41');
        path(c, [j + 2, h + 10, j - 11, h + 8, j, h + 23], '#589d44');
      }
    }
    if (p.fragile)
      for (let i = 1; i < 5 - p.hp; i++) {
        const xx = (w * i) / 4;
        path(c, [xx, 0, xx + 7, 7, xx - 2, 11, xx + 9, h], '#090b24', 4);
      }
    c.restore();
  }
}
export function drawHazard(c, stage, t) {
  const z = stage.warning;
  if (!z) return;
  if (stage.id === 0) {
    for (let i = 0; i < 26; i++) {
      const x = (i * 83 + t * 600 * z.sign + 1600000) % 1600,
        y = 127 + i * 19;
      path(c, [x, y, x + z.sign * 96, y, x + z.sign * 86, y - 6], '#ffedc0aa', 2);
    }
    return;
  }
  if (!z.active) {
    box(c, z.x - 65, 194, 130, 620, '#ff3d453d');
    box(c, z.x - 65, 194, 3, 620, '#ff736f');
    box(c, z.x + 62, 194, 3, 620, '#ff736f');
    dot(c, z.x, 187, 23, '#ed3351');
    box(c, z.x - 3, 171, 6, 18, '#fff');
    dot(c, z.x, 196, 3.5, '#fff');
  } else if (stage.id === 4) {
    box(c, z.x - 49, -100, 98, 770, '#241929');
    for (let i = 0; i < 5; i++) box(c, z.x - 63, 485 + i * 34, 126, 16, '#ff9a24');
  } else if (stage.id !== 5) {
    box(c, z.x - 67, 238, 134, 662, '#ff432670');
    box(c, z.x - 36, 238, 72, 662, gradient(c, 238, 640, '#fff382', '#ff692c', '#ff3848'));
    box(c, z.x - 12, 238, 24, 662, '#fff6b8');
  }
}
