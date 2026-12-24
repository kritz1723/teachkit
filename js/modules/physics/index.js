// CBSE Physics, Class 11 and 12: a ready-made lesson for each chapter, the simulations they use, and
// links to the official books. Written to the 2026-27 syllabus.
import { addSims, insertSims } from '../sims/index.js';
import { MOTION11 } from './motion11.js';
import { ENERGY11, SPACE11 } from './energy11.js';
import { MATTER11, HEAT11 } from './matter11.js';
import { LESSONS_11A } from './lessons11a.js';
import { LESSONS_11B } from './lessons11b.js';
import { CHAPTERS } from './chapters.js';
const i = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, all = (list, icon) => Object.fromEntries(Object.keys(list).map((k) => [k, icon]));
const GROUPS = [
  ['Measuring, motion and forces', MOTION11, i('<path d="M3 20h18M5 20V9l14 11M12 5h7M16 2l3 3-3 3"/>')],
  ['Energy, rotation and gravity', { ...ENERGY11, ...SPACE11 }, i('<circle cx="12" cy="12" r="3.5"/><ellipse cx="12" cy="12" rx="10" ry="5" transform="rotate(-25 12 12)"/>')],
  ['Solids, fluids and heat', { ...MATTER11, ...HEAT11 }, i('<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>')],
];
export const LESSONS = [...LESSONS_11A, ...LESSONS_11B];
export default {
  id: 'physics',
  install(app) {
    for (const [group, list, icon] of GROUPS) { addSims(list); insertSims(app, group, list, all(list, icon)); }
    app.templates.push(...LESSONS);
    app.bookLinks.push({ kit: 'physics', title: 'NCERT Physics', items: CHAPTERS });
  },
};
