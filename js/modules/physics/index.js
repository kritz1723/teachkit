// CBSE Physics, Class 11 and 12: a ready-made lesson for each chapter, the simulations they use, and
// links to the official books. Written to the 2026-27 syllabus.
import { addSims, insertSims } from '../sims/index.js';
import { MOTION11 } from './motion11.js';
import { LESSONS_11A } from './lessons11a.js';
import { CHAPTERS } from './chapters.js';
const i = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, all = (list, icon) => Object.fromEntries(Object.keys(list).map((k) => [k, icon]));
const GROUPS = [
  ['Measuring, motion and forces', MOTION11, i('<path d="M3 20h18M5 20V9l14 11M12 5h7M16 2l3 3-3 3"/>')],
];
export const LESSONS = [...LESSONS_11A];
export default {
  id: 'physics',
  install(app) {
    for (const [group, list, icon] of GROUPS) { addSims(list); insertSims(app, group, list, all(list, icon)); }
    app.templates.push(...LESSONS);
    app.bookLinks.push({ kit: 'physics', title: 'NCERT Physics', items: CHAPTERS });
  },
};
