// Line icons, drawn inline so nothing is loaded from elsewhere. They are
// decoration: the text next to them carries the meaning (aria-hidden).

import { raw } from './html.mjs';

const PATHS = {
  instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><circle cx="12" cy="12" r="4"/><circle cx="17" cy="7" r="0.7" fill="currentColor"/>',
  mail: '<rect x="3" y="5.5" width="18" height="13"/><path d="M3.5 6.5l8.5 7 8.5-7"/>',
  external: '<path d="M9 6h9v9"/><path d="M18 6L6 18"/>',
  calendar: '<rect x="3.5" y="5.5" width="17" height="15"/><path d="M3.5 10.5h17M8 3v5M16 3v5"/>',
  file: '<path d="M6.5 3.5h7.5l4 4v13h-11.5z"/><path d="M14 3.5v4h4"/>',
  up: '<path d="M12 20V5M6 11l6-6 6 6"/>',
  share: '<path d="M12 15V4M8 8l4-4 4 4"/><path d="M5 12v8h14v-8"/>',
  expand: '<path d="M4 9V4h5M20 15v5h-5M4.5 4.5l5.5 5.5M19.5 19.5l-5.5-5.5"/>',
};

export const icon = (name, cls = '') => {
  if (!PATHS[name]) throw new Error(`Unbekanntes Symbol: ${name}`);
  return raw(`<svg class="icon${cls ? ` ${cls}` : ''}" aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${PATHS[name]}</svg>`);
};
