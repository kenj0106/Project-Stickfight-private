export const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi));
export const lerp = (a, b, t) => a + (b - a) * t;
export const approach = (a, b, step) => a + clamp(b - a, -step, step);
export const random = (min, max) => lerp(min, max, Math.random());
export const pick = (list) => list[Math.floor(Math.random() * list.length)];
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const clock = (time) => {
  const s = Math.max(0, Math.floor(time));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
};

// Squared distance to a swept segment. Even the fastest shots cannot skip a fighter.
export function segmentDistance(x, y, x0, y0, x1, y1) {
  const dx = x1 - x0,
    dy = y1 - y0;
  const t = clamp(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return (x - x0 - t * dx) ** 2 + (y - y0 - t * dy) ** 2;
}
