// CBSE Physics, Class 11 and 12: a ready-made lesson for each chapter, the simulations they use, and
// links to the official books. Written to the 2026-27 syllabus.
import { SIMS, addSims, insertSims } from '../sims/index.js';
import { MOTION11 } from './motion11.js';
import { MEASURE11 } from './measure11.js';
import { NET12, SLAB12 } from './networks12.js';
import { BODIES11 } from './bodies11.js';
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
import { DERIVE11 } from './derive11.js';
import { DERIVE12 } from './derive12.js';
import { NUMBERS11, NUMBERS12 } from './numbers.js';
import { LABS11, LABS12 } from './labs.js';
import { useApp } from './steps.js';
import { KIRCH12, useCircuits } from './kirchhoff.js';
import { addCircuitAction, symbolType } from '../circuits/index.js';
import { boards } from './lessonkit.js';
import { TOPICS, VERBS } from './topics.js';
import { CHAPTERS, PARTS_OF, placeIn, fileOf, wholeOf } from './chapters.js';
const i = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, all = (list, icon) => Object.fromEntries(Object.keys(list).map((k) => [k, icon]));
const GROUPS = [
  ['Measuring, motion and forces', { ...MOTION11, ...MEASURE11 }, i('<path d="M3 20h18M5 20V9l14 11M12 5h7M16 2l3 3-3 3"/>')],
  ['Energy, rotation and gravity', { ...ENERGY11, ...SPACE11, ...BODIES11 }, i('<circle cx="12" cy="12" r="3.5"/><ellipse cx="12" cy="12" rx="10" ry="5" transform="rotate(-25 12 12)"/>')],
  ['Solids, fluids and heat', { ...MATTER11, ...HEAT11 }, i('<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>')],
  ['Gases, oscillations and waves', WAVES11, i('<path d="M2 12c2.5-8 5-8 7.5 0s5 8 7.5 0 3.5-6 5-4"/>')],
  ['Charge and current', { ...ELECTRO12, ...CURRENT12, ...KIRCH12, ...NET12 }, i('<path d="M13 2 5 14h6l-1 8 9-13h-7z"/>')],
  ['Magnets, induction and AC', { ...MAGNET12, ...INDUCT12 }, i('<path d="M6 3v9a6 6 0 0 0 12 0V3h-4v9a2 2 0 0 1-4 0V3zM6 7h4M14 7h4"/>')],
  ['Light and electromagnetic waves', { ...LIGHT12, ...SLAB12, ...WAVEOPT12 }, i('<path d="M12 4 3 19h18zM1 10l7 2M16 12l7-3M16.500 13.500 23 15"/>')],
  ['Atoms, nuclei and semiconductors', { ...MODERN12, ...SEMI12 }, i('<circle cx="12" cy="12" r="2"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>')],
];
const STEPS = i('<path d="M4 5h9M4 10h13M4 15h7"/><path d="m14 18 2.500 2.500L21 15"/>'), DICE = i('<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="8.500" cy="8.500" r="1"/><circle cx="15.500" cy="8.500" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="8.500" cy="15.500" r="1"/><circle cx="15.500" cy="15.500" r="1"/>');
const FLASK = i('<path d="M9 3h6M10 3v6L4.500 19a1.500 1.500 0 0 0 1.300 2h12.400a1.500 1.500 0 0 0 1.300-2L14 9V3M7 15h10"/>');
GROUPS.push(['Practicals, Class 11', LABS11, FLASK], ['Practicals, Class 12', LABS12, FLASK], ['Derivations, Class 11', DERIVE11, STEPS], ['Derivations, Class 12', DERIVE12, STEPS], ['Numericals that change, Class 11', NUMBERS11, DICE], ['Numericals that change, Class 12', NUMBERS12, DICE]);
export const STEPPED = { ...DERIVE11, ...DERIVE12, ...NUMBERS11, ...NUMBERS12, ...LABS11, ...LABS12 };
// every lesson also gets its chapter's practicals, derivations and numericals, just before its last page
export function withSteps(l) {
  const mine = Object.entries(STEPPED).filter(([, s]) => s.cls === l.cls && s.ch === l.ch), of = (r) => mine.filter(([, s]) => s.role === r);
  const add = () => [...of('lab').map(([k, s]) => boards('Do the practical', 'Set it, take a reading, change it, and take another', k, s)), ...of('derive').map(([k, s]) => boards('Step by step', 'Press Next step. Ask what comes next, then show it', k, s)), ...of('numerical').map(([k, s]) => boards('New numbers each time', 'Press New numbers for another one', k, s))];
  return { ...l, about: l.about.replace(/\d+ pages/, (t) => `${parseInt(t) + mine.length} pages`), build: () => { const p = l.build(); return [...p.slice(0, -1), ...add(), ...p.slice(-1)]; } };
}
export const LESSONS = [...LESSONS_11A, ...LESSONS_11B, ...LESSONS_11C, ...LESSONS_12A, ...LESSONS_12B, ...LESSONS_12C].map(withSteps);
// the sheet goes to the right of the drawn circuit, not over it
function besideCircuit(app, item) {
  const l = app.page.objects.filter((o) => o.type === 'symbol' || o.type === 'wire').map((o) => app.prep(o).bounds), o = item.make(), v = app.view.visible();
  if (!l.length) { o.w = Math.round(Math.min(560, (v.x1 - v.x0) * 0.76)); o.h = Math.round((o.w * item.make().h) / 560); app.place(o); return; }
  const b = { x0: Math.min(...l.map((q) => q.x0)), y0: Math.min(...l.map((q) => q.y0)), x1: Math.max(...l.map((q) => q.x1)), y1: Math.max(...l.map((q) => q.y1)) };
  Object.assign(o, { id: crypto.randomUUID(), x: Math.round(b.x1 + 40), y: Math.round(b.y0) });
  app.exec({ op: 'add', page: app.page.id, obj: o }); app.setTool('select'); app.select([o.id]); app.fitTo({ x0: b.x0, y0: b.y0, x1: b.x1 + 40 + o.w, y1: Math.max(b.y1, b.y0 + o.h) }, { pad: 40 });
}
export default {
  id: 'physics',
  install(app) {
    useApp(app); useCircuits(app, symbolType);
    for (const [group, list, icon] of GROUPS) { for (const k in list) if (SIMS[k]) throw new Error('two simulations named ' + k); addSims(list); insertSims(app, group, list, all(list, icon)); }
    const kirch = app.inserts.find((x) => x.id === 'sim:kirch'); kirch.run = () => besideCircuit(app, kirch);
    addCircuitAction({ act: 'kirchhoff', last: true, button: (a) => a.kitOn('physics') && { act: 'kirchhoff', label: 'Mark currents and loops, and write Kirchhoff’s equations', icon: STEPS, text: 'Kirchhoff' }, run: () => kirch.run() });
    const kit = app.kits?.find((k) => k.id === 'physics'); if (kit) Object.assign(kit, { parts: PARTS_OF, partName: 'Chapter', topics: TOPICS, verbs: VERBS });
    for (const x of app.inserts) if (x.kit === 'physics') Object.assign(x, placeIn(x.id, SIMS[x.id.replace(/^sim:/, '')]));
    const th = app.templates.findIndex((t) => t.id === 'lesson-thermo'); if (th >= 0) app.templates[th] = withSteps(app.templates[th]);
    app.templates.push(...LESSONS);
    app.bookLinks.push({ kit: 'physics', title: 'NCERT Physics', short: 'NCERT', items: CHAPTERS, fileOf, wholeOf });
  },
};
