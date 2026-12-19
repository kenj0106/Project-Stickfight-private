import { box, dot, path, glow, TAU, gradient, seed } from './art.js';

const outline = '#080921';
const paints = [
  ['#fff384', '#ffdf12', '#ffb000', '#e4680d'],
  ['#80f9ff', '#24baff', '#1876fa', '#3031ae'],
  ['#ffdd72', '#ff971f', '#ff590a', '#ba2d18'],
  ['#a6ffbd', '#20ef86', '#01bb72', '#027372'],
];
function hero(c, id, pose, mirror = false) {
  const [shine, light, main, shadow] = paints[id];
  c.save();
  c.translate(pose.x, pose.y);
  c.scale((mirror ? -1 : 1) * pose.scale, pose.scale);
  c.rotate(pose.turn || 0);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  function limb(pts, w, dark = false) {
    const g = gradient(
      c,
      Math.min(pts[1], pts.at(-1)) - w * 0.5,
      Math.abs(pts[1] - pts.at(-1)) + w,
      light,
      main
    );
    path(c, pts, outline, w + 17);
    path(c, pts, shadow, w);
    c.save();
    c.translate(-2, -5);
    path(c, pts, dark ? main : g, w - 7);
    c.translate(3, -w * 0.29);
    path(c, pts, dark ? light : shine, 4);
    c.restore();
  }
  function fist(x, y, r) {
    dot(c, x, y, r + 8, outline);
    dot(c, x, y, r, shadow);
    dot(c, x, y - 4, r - 4, light);
    c.beginPath();
    c.arc(x, y - 3, r - 9, -2, -0.64);
    c.lineWidth = 5;
    c.strokeStyle = shine;
    c.stroke();
  }
  limb(pose.farLeg, 39, true);
  limb(pose.farArm, 36, true);
  fist(...pose.farArm.slice(-2), 21);
  limb(pose.torso, 49);
  limb(pose.leg, 44);
  limb(pose.arm, 40);
  fist(...pose.arm.slice(-2), 26);
  const [x, y] = pose.head;
  c.save();
  c.translate(x, y);
  c.rotate(0.16);
  dot(c, 0, 0, 72, outline);
  dot(c, 0, 0, 63, shadow);
  dot(c, -2, -6, 57, gradient(c, -60, 111, light, main));
  c.beginPath();
  c.arc(0, -1, 56, -2.84, -0.88);
  c.lineWidth = 6;
  c.strokeStyle = shine;
  c.stroke();
  c.beginPath();
  c.arc(0, 0, 58, -0.34, 0.64);
  c.lineWidth = 4;
  c.strokeStyle = shine;
  c.stroke();
  // Two sharp, exaggerated eye slits.
  path(c, [-13, -7, 32, 9, 29, 17, 13, 19, 2, 14], outline);
  path(c, [0, 1, 26, 10, 21, 13, 12, 13], '#fff');
  path(c, [40, 8, 58, -10, 54, 10, 44, 15, 40, 14], outline);
  path(c, [45, 8, 55, -2, 50, 9, 44, 12], '#fff');
  c.restore();
  c.restore();
}
function rooftop(c, flip) {
  c.save();
  if (flip) {
    c.translate(2250, 0);
    c.scale(-1, 1);
  }
  path(c, [455, 730, 940, 793, 974, 830, 974, 940, 455, 940], '#08091f');
  path(c, [453, 725, 936, 782, 975, 821, 456, 762], '#393264');
  path(c, [455, 728, 936, 786, 974, 821], '#ea75b5', 5);
  path(c, [456, 763, 974, 823], '#9962ce', 3);
  for (let i = 0; i < 7; i++) {
    const x = 514 + i * 67,
      y = 779 + i * 7.9;
    path(c, [x, y, x + 47, y + 5, x + 47, 923, x, 923], '#16153a');
    path(c, [x + 4, y + 5, x + 31, y + 9], '#54427c', 3);
  }
  c.restore();
}
function burst(c, t) {
  c.save();
  c.translate(1121, 325);
  const r = seed(32);
  const k = 1 + 0.065 * Math.sin(t * 4);
  c.scale(k, k);
  glow(c, 0, 0, 188, '#ffb329ee');
  for (let i = 0; i < 39; i++) {
    c.rotate(r() * TAU);
    const l = 47 + r() * r() * 213;
    path(c, [-6, 2, 0, l, 12, -3], i % 3 ? '#ffb519' : '#fff289');
  }
  for (let i = 0; i < 17; i++) {
    c.rotate(r() * TAU);
    path(c, [-14, 0, 0, 33 + r() * 127, 19, 0], '#fffce2');
  }
  c.restore();
}
function speed(c, t) {
  const r = seed(425);
  for (let i = 0; i < 100; i++) {
    const x = r() * 1660,
      y = r() * 910;
    if (x < 450) continue;
    const d = x - 1121,
      h = y - 325,
      v = 0.06 + r() * 0.36;
    const offset = (t * 0.63 + i * 0.28) % 1;
    const color = i % 5 === 0 ? '#ffc557' : '#ffa6da';
    path(
      c,
      [
        x + d * offset,
        y + h * offset,
        x + d * (offset + v),
        y + h * (offset + v),
        x + d * offset + 2,
        y + h * offset + 3,
      ],
      color + (i % 6 ? '44' : 'cc')
    );
  }
}
export function titleArt(c, t) {
  const drift = Math.sin(t * 1.8),
    push = 4 * Math.sin(t * 2.9);
  speed(c, t);
  rooftop(c, false);
  rooftop(c, true);
  // Long arcs tighten the silhouette around the two airborne fighters.
  for (let side = 0; side < 2; side++) {
    c.save();
    if (side) {
      c.translate(2242, 0);
      c.scale(-1, 1);
    }
    const col = side ? '#59ddff' : '#ffdd48';
    for (let j = 0; j < 5; j++) {
      c.beginPath();
      c.moveTo(922, 310 + j * 8);
      c.quadraticCurveTo(740 - j * 43, 323 + j * 21, 562 - j * 48, 568 + j * 44);
      c.quadraticCurveTo(742 - j * 32, 349 + j * 21, 922, 341 + j * 8);
      c.fillStyle = col + (j === 0 ? 'b3' : j === 2 ? '66' : '24');
      c.fill();
    }
    c.restore();
  }
  hero(c, 0, {
    x: 902 + push,
    y: 321 + drift * 6,
    scale: 1,
    turn: drift * 0.02,
    torso: [-76, 103, -6, 8, 18, -33],
    head: [23, -67],
    farLeg: [-72, 99, -151, 174, -255, 213],
    leg: [-77, 102, 36, 101, 5, 195],
    farArm: [-8, 12, -100, 16, -152, 75],
    arm: [-1, 13, 100, 31, 194, 4 - drift * 6],
  });
  hero(
    c,
    1,
    {
      x: 1344 - push,
      y: 318 - drift * 6,
      scale: 1,
      turn: -drift * 0.026,
      torso: [-91, 96, -8, 9, 21, -29],
      head: [29, -68],
      farLeg: [-89, 98, -151, 150, -217, 169],
      leg: [-93, 95, 6, 112, -34, 187],
      farArm: [-14, 16, -102, 2, -133, -59],
      arm: [-3, 11, 94, 29, 198, 6 + drift * 6],
    },
    true
  );
  burst(c, t);
  const breath = Math.sin(t * 2.2) * 4;
  hero(c, 2, {
    x: 823,
    y: 670 + breath,
    scale: 0.69,
    turn: -0.09,
    torso: [-75, 81, -4, 5, 15, -32],
    head: [23, -62],
    farLeg: [-67, 79, -117, 111, -193, 120 - breath],
    leg: [-65, 80, 30, 75, 49, 151 - breath],
    farArm: [-4, 7, 83, 17, 124, -22],
    arm: [-4, 9, 11, 52, 64, 2],
  });
  c.save();
  c.translate(866, 674 + breath);
  c.rotate(-0.31);
  path(
    c,
    [
      -43, -12, 92, -12, 99, -5, 158, -5, 158, 5, 97, 5, 97, 12, 51, 12, 53, 31, 34, 33, 32, 12, 7, 12, 1, 27,
      -12, 26, -11, 9, -42, 16,
    ],
    outline
  );
  box(c, -36, -7, 114, 9, '#454671');
  box(c, 24, -26, 38, 15, outline, 4);
  box(c, 32, -23, 27, 5, '#41e1ff');
  box(c, 8, -6, 27, 6, '#ff7531');
  box(c, 134, -9, 22, 18, outline, 3);
  box(c, 148, -6, 4, 12, '#ffad50');
  c.restore();
  hero(
    c,
    3,
    {
      x: 1400,
      y: 659 - breath,
      scale: 0.72,
      turn: -0.08,
      torso: [-55, 101, -5, 5, 12, -30],
      head: [18, -63],
      farLeg: [-57, 98, -107, 127, -179, 143 + breath],
      leg: [-55, 98, 31, 93, 45, 168 + breath],
      farArm: [-8, 12, -80, 33, -121, 74],
      arm: [-2, 13, 48, 52, 103, 14],
    },
    true
  );
  c.save();
  c.translate(1322, 674 - breath);
  c.rotate(-2.42 + 0.024 * drift);
  path(c, [-40, 0, 40, 0], outline, 17);
  path(c, [-38, 0, 21, 0], '#1c8f84', 6);
  path(c, [17, -22, 17, 24], outline, 12);
  path(c, [22, -12, 173, -9, 214, 5, 165, 13, 22, 13], outline);
  path(c, [24, -6, 174, -4, 199, 3, 163, 8, 24, 7], '#5afacc');
  path(c, [26, -5, 175, -2, 194, 3, 26, 1], '#f4ffff');
  c.restore();
  const fade = c.createLinearGradient(0, 0, 850, 0);
  fade.addColorStop(0, '#060821fd');
  fade.addColorStop(0.43, '#090922e8');
  fade.addColorStop(0.71, '#100e32a3');
  fade.addColorStop(1, '#100e3200');
  box(c, 0, 0, 900, 900, fade);
  box(c, 0, 797, 1600, 103, gradient(c, 797, 103, '#06071e00', '#06071eab'));
}
