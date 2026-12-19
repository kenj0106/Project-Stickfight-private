const paths = {
  jump: '<path stroke-width="3" d="m4 12 8-8 8 8M12 5v15"/>',
  dash: '<path stroke-width="3" d="m4 5 7 7-7 7m9-14 7 7-7 7"/>',
  item: '<path d="m3 7 9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10"/>',
  padArrows:
    '<path stroke-width="0.6" d="m10 3 2-1.5L14 3m7 7 1.5 2-1.5 2M10 21l2 1.5 2-1.5M3 10l-1.5 2L3 14"/>',
  play: '<path fill="currentColor" stroke-width="1.5" d="M5 3 21 12 5 21Z"/>',
  users:
    '<circle cx="8" cy="7" r="3.6"/><path d="M1 21v-2a6 5 0 0 1 6-5h2a6 5 0 0 1 6 5v2m1-17a3.6 3.6 0 0 1 0 7m2 3q5 1 5 7"/>',
  target:
    '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/><path d="M12 1v5m0 12v5M1 12h5m12 0h5"/>',
  gear: '<circle cx="12" cy="12" r="3.4"/><path d="m10 2 4 0 .8 2.6 2.4 1.3 2.7-.5 2 3.6-2 2v2l2 2-2 3.6-2.7-.5-2.4 1.3L14 22h-4l-.8-2.6-2.4-1.3-2.7.5-2-3.6 2-2v-2l-2-2 2-3.6 2.7.5 2.4-1.3Z"/>',
  keys: '<rect x="1" y="5" width="22" height="14" rx="2"/><path d="M5 9h.2M9.5 9h.2M14 9h.2M18.5 9h.2M5 12.5h.2M9.5 12.5h.2M14 12.5h.2M18.5 12.5h.2M8 16h8"/>',
  admin: '<path d="m12 2 9 4v5q0 6-9 11-9-5-9-11V6zM13 7l-4 5h6l-4 5"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 11v6m0-10v.4"/>',
  expand: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
  shrink: '<path d="M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3"/>',
  sound: '<path d="M2 9h4l6-5v16l-6-5H2zm14-1q4 4 0 8m3-11q7 7 0 14"/>',
  mute: '<path d="M2 9h4l6-5v16l-6-5H2zm14 0 6 6m0-6-6 6"/>',
  next: '<path d="m9 4 8 8-8 8"/>',
  back: '<path d="M21 12H3m8-8-8 8 8 8"/>',
  trophy: '<path d="M6 3h12v6a6 6 0 0 1-12 0zM6 5H2q0 7 6 7m10-7h4q0 7-6 7m-4 3v5m-5 1h10"/>',
  profile: '<circle cx="12" cy="8" r="5"/><path d="M3 22a9 7 0 0 1 18 0"/>',
  pause: '<path stroke-width="5" d="M7 5v14M17 5v14"/>',
  bolt: '<path d="m14 1-11 13h8l-1 9 11-14h-8z"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M8 9a4 4 0 1 1 6 3q-2 1-2 2m0 3v.2"/>',
  refresh: '<path d="M4 11a8 8 0 1 1 1 5M4 4v7h7"/>',
  random: '<path d="M3 6h3c5 0 7 12 12 12h3m-4-4 4 4-4 4M3 18h3c5 0 7-12 12-12h3m-4-4 4 4-4 4"/>',
  check: '<path d="m3 12 6 6 12-12"/>',
  close: '<path d="m5 5 14 14m0-14L5 19"/>',
};
export const icon = (name) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">' +
  paths[name] +
  '</svg>';
