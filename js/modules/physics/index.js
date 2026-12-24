// CBSE Physics, Class 11 and 12: a ready-made lesson for each chapter, the simulations they use, and
// links to the official books. Written to the 2026-27 syllabus.
import { SIMS, addSims, insertSims } from '../sims/index.js';
import { MOTION11 } from './motion11.js';
import { ENERGY11, SPACE11 } from './energy11.js';
import { MATTER11, HEAT11 } from './matter11.js';
import { WAVES11 } from './waves11.js';
import { ELECTRO12, CURRENT12 } from './electro12.js';
import { MAGNET12, INDUCT12 } from './magnet12.js';
import { LIGHT12 } from './light12.js';
import { WAVEOPT12, MODERN12, SEMI12 } from './modern12.js';
import { LESSONS_11A } from './lessons11a.js';
import { LESSONS_11B } from './lessons11b.js';
import { LESSONS_11C } from './lessons11c.js';
import { LESSONS_12A } from './lessons12a.js';
import { LESSONS_12B } from './lessons12b.js';
import { LESSONS_12C } from './lessons12c.js';
import { CHAPTERS, fileOf, wholeOf } from './chapters.js';
const i = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, all = (list, icon) => Object.fromEntries(Object.keys(list).map((k) => [k, icon]));
const GROUPS = [
  ['Measuring, motion and forces', MOTION11, i('<path d="M3 20h18M5 20V9l14 11M12 5h7M16 2l3 3-3 3"/>')],
  ['Energy, rotation and gravity', { ...ENERGY11, ...SPACE11 }, i('<circle cx="12" cy="12" r="3.5"/><ellipse cx="12" cy="12" rx="10" ry="5" transform="rotate(-25 12 12)"/>')],
  ['Solids, fluids and heat', { ...MATTER11, ...HEAT11 }, i('<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>')],
  ['Gases, oscillations and waves', WAVES11, i('<path d="M2 12c2.5-8 5-8 7.5 0s5 8 7.5 0 3.5-6 5-4"/>')],
  ['Charge and current', { ...ELECTRO12, ...CURRENT12 }, i('<path d="M13 2 5 14h6l-1 8 9-13h-7z"/>')],
  ['Magnets, induction and AC', { ...MAGNET12, ...INDUCT12 }, i('<path d="M6 3v9a6 6 0 0 0 12 0V3h-4v9a2 2 0 0 1-4 0V3zM6 7h4M14 7h4"/>')],
  ['Light and electromagnetic waves', { ...LIGHT12, ...WAVEOPT12 }, i('<path d="M12 4 3 19h18zM1 10l7 2M16 12l7-3M16.500 13.500 23 15"/>')],
  ['Atoms, nuclei and semiconductors', { ...MODERN12, ...SEMI12 }, i('<circle cx="12" cy="12" r="2"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>')],
];
export const LESSONS = [...LESSONS_11A, ...LESSONS_11B, ...LESSONS_11C, ...LESSONS_12A, ...LESSONS_12B, ...LESSONS_12C];
export default {
  id: 'physics',
  install(app) {
    for (const [group, list, icon] of GROUPS) { for (const k in list) if (SIMS[k]) throw new Error('two simulations named ' + k); addSims(list); insertSims(app, group, list, all(list, icon)); }
    app.templates.push(...LESSONS);
    app.bookLinks.push({ kit: 'physics', title: 'NCERT Physics', short: 'NCERT', items: CHAPTERS, fileOf, wholeOf });
  },
};
