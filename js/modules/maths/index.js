// Maths tools on the simulation sheet (see sims.js); graphs of equations are in ../graphs.
import { MATHS } from './sims.js';
import { TRIG } from './trig.js';
import { FRACTIONS } from './fractions.js';
import { WORKED } from './worked.js';
import { addSims, insertSims } from '../sims/index.js';
const i = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export default {
  id: 'maths',
  install(app) {
    addSims({ ...MATHS, ...TRIG, ...FRACTIONS, ...WORKED });
    insertSims(app, 'Maths tools', MATHS, {
      triangle: i('<path d="M3 20h18L9 4z"/><path d="M6.500 20c.2-1.500-.2-3-1.500-4"/>'), construct: i('<path d="M12 3v3M12 6L6 21M12 6l6 15M8.200 15.500c2.500 1.500 5.100 1.500 7.600 0"/>'), circles: i('<circle cx="12" cy="12" r="9"/><path d="M5 17.700L12 3l7 14.700M5 17.700L12 12l7 5.700"/>'),
      chart: i('<path d="M3 21h18"/><rect x="5" y="11" width="3.500" height="10"/><rect x="10.500" y="5" width="3.500" height="16"/><rect x="16" y="14" width="3.500" height="7"/>'), chance: i('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.500 8.500v.01M15.500 8.500v.01M12 12v.01M8.500 15.500v.01M15.500 15.500v.01"/>'),
    });
    insertSims(app, 'Number', FRACTIONS, { bars: i('<rect x="2.500" y="4" width="19" height="6" rx="1"/><rect x="2.500" y="14" width="19" height="6" rx="1"/><path d="M8.800 4v6M15.200 4v6M7.200 14v6M12 14v6M16.800 14v6"/>') });
    const steps = i('<path d="M4 5h9M4 10h13M4 15h7"/><path d="m14 18 2.500 2.500L21 15"/>'); insertSims(app, 'Worked steps', WORKED, Object.fromEntries(Object.keys(WORKED).map((k) => [k, steps])));
    insertSims(app, 'Trigonometry', TRIG, { unit: i('<circle cx="11" cy="13" r="8"/><path d="M1 13h21M11 3v20M11 13l5.600-5.700M16.600 7.300V13"/>'), heights: i('<path d="M2 21h20M16 21V5h5v16M2.500 21 16 5"/><path d="M7 21c0-1.700-.6-3-1.500-4"/>') });
  },
};
