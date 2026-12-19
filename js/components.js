import { icon } from './icons.js';
export const esc = (v) =>
  String(v)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
export const btn = (go, title, cls = '', symbol = '') =>
  `<button data-go="${go}" class="${cls}">${symbol ? icon(symbol) : ''}${title}</button>`;
export const tool = (go, name, symbol) =>
  `<button class="icon" title="${name}" aria-label="${name}" data-go="${go}">${icon(symbol)}</button>`;
export const tabs = (go, options, current) =>
  `<div class="tabs">${options.map((o, i) => btn(go + ':' + i, o, 'tab ' + (i === current ? 'active' : ''))).join('')}</div>`;
export const header = (title, tag, extra = '') =>
  `<header class="bar"><div class="flex">${tool('back', 'Back', 'back')}<div class="headerTitle"><div class="eyebrow">${tag}</div><h1>${title}</h1></div></div>${extra}</header>`;
export const screen = (content, cls = '') => `<section class="screen ${cls}">${content}</section>`;
export const select = (key, choices, value, aria = 'Choose') =>
  `<select aria-label="${aria}" data-field="${key}">${choices
    .map((item) => {
      const [v, label] = Array.isArray(item) ? item : [item, item];
      return `<option value="${esc(v)}" ${v === value ? 'selected' : ''}>${esc(label)}</option>`;
    })
    .join('')}</select>`;
export const row = (name, control) => `<label class="row">${name}${control}</label>`;
export const toggle = (key, on) => `<input data-field="${key}" type="checkbox" ${on ? 'checked' : ''}>`;
export const range = (key, v, min = 0, max = 100, step = 1, unit = '%') =>
  `<span class="flex"><input type="range" min="${min}" max="${max}" step="${step}" value="${v}" data-field="${key}"><span class="value" data-unit="${unit}">${v}${unit}</span></span>`;
export const times = [
  [0, 'Unlimited'],
  [60, '1 minute'],
  [120, '2 minutes'],
  [180, '3 minutes'],
  [300, '5 minutes'],
  [600, '10 minutes'],
];
export const intervals = [
  [0, 'Off'],
  [2, 'Every 2s'],
  [5, 'Every 5s'],
  [8, 'Every 8s'],
  [12, 'Every 12s'],
  [20, 'Every 20s'],
];
export const units = [1, 2, 3, 4, 5, 6, 7, 8, 9];
