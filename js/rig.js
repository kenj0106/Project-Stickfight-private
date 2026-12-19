import { clamp, random } from './math.js';
import { path, dot, ink } from './art.js';

// The pose is separate from the collision capsule. Launches pin the shoulder to
// the moving fighter, while knockout bodies can tumble freely.
const joints = [
  [0, -79],
  [0, -58],
  [0, -33],
  [-19, -44],
  [-29, -23],
  [17, -44],
  [37, -51],
  [-17, -18],
  [-23, -4],
  [17, -19],
  [23, -4],
];
const links = [
  [0, 1],
  [1, 2],
  [1, 3],
  [3, 4],
  [1, 5],
  [5, 6],
  [2, 7],
  [7, 8],
  [2, 9],
  [9, 10],
];
const lengths = links.map(([a, b]) => Math.hypot(joints[a][0] - joints[b][0], joints[a][1] - joints[b][1]));
export function rig(e, pinned = false) {
  const x = pinned ? 0 : clamp(e.x, 90, 1510),
    y = pinned ? 0 : clamp(e.y, 185, 725);
  const pts = joints.map(([dx, dy], i) => ({
    x: x + dx,
    y: y + dy,
    vx: pinned ? -clamp(e.vx * 0.18, -380, 380) * (i % 2 ? 0.55 : 1) : random(-245, 245) + (800 - x) * 0.35,
    vy: pinned ? -e.vy * 0.1 + dx * 4 : random(-670, -300),
  }));
  return { pts, pinned, color: e.color, life: 1 };
}
export function integrateRig(d, dt) {
  for (const p of d.pts) {
    p.px = p.x;
    p.py = p.y;
    p.vy += dt * (d.pinned ? 515 : 1380);
    p.x += dt * p.vx;
    p.y += dt * p.vy;
  }
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < links.length; j++) {
      const [a, b] = links[j];
      const p = d.pts[a],
        q = d.pts[b],
        dx = q.x - p.x,
        dy = q.y - p.y;
      const factor = 0.5 * (1 - lengths[j] / (Math.hypot(dx, dy) || 1));
      p.x += dx * factor;
      p.y += dy * factor;
      q.x -= dx * factor;
      q.y -= dy * factor;
    }
    if (d.pinned) {
      d.pts[1].x = 0;
      d.pts[1].y = -58;
    }
  }
  const damp = d.pinned ? Math.exp(-dt * 3) : 1;
  for (const p of d.pts) {
    p.vx = ((p.x - p.px) / dt) * damp;
    p.vy = ((p.y - p.py) / dt) * damp;
  }
}
export function drawRig(c, d) {
  for (const col of [ink, d.color]) {
    for (const [a, b] of links) {
      const p = d.pts[a],
        q = d.pts[b];
      path(c, [p.x, p.y, q.x, q.y], col, col === ink ? 20 : 12);
    }
    dot(c, d.pts[0].x, d.pts[0].y, col === ink ? 22 : 18);
  }
}
