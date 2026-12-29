// Biology kit: labelled cell, heart and plant pictures, and Punnett squares.
import { kitIcons } from '../../core/toolicons.js';
import { addSims, insertSims } from '../sims/index.js';
import { labelled, isOpen, flip, openNext, inside, box, HIDDEN, revealRow } from '../sims/labels.js';
import { INK, SOFT, line, text } from '../sims/draw.js';
import { animalCell, plantCell, heart, flower, plant } from './pictures.js';
import { cross, looks } from './genes.js';

const kit = 'biology';
const SHADES = { 11: '#dcd0f5', 10: '#cfe3fb', '01': '#fbe6b5', '00': '#f4f5f7', 1: '#dcd0f5', 0: '#f4f5f7' };
function grid(p) { const g = cross(p.one, p.two), n = g.cells?.length || 2, s = n === 2 ? 92 : 58, x = n === 2 ? 92 : 78, y = n === 2 ? 92 : 54; return { g, n, s, x, y, cell: (r, q) => [x + q * s, y + r * s, s, s] }; }
const words = (p) => (code) => [...code].map((v, i) => (i ? (v === '1' ? p.dom2 : p.rec2) : v === '1' ? p.dom : p.rec) || (v === '1' ? 'dominant' : 'recessive')).join(', ');
const punnett = {
  kit, label: 'Punnett square', hint: 'Cross one or two genes and see the ratios', H: 372, still: true, params: { one: 'Bb', two: 'Bb', dom: 'purple', rec: 'white', dom2: '', rec2: '', quiz: false },
  controls(p) {
    const g = cross(p.one, p.two), two = !g.error && g.rows[0].length === 2;
    return [{ type: 'text', k: 'one', label: 'Parent 1', placeholder: 'Parent 1, like Bb', error: g.error }, { type: 'text', k: 'two', label: 'Parent 2', placeholder: 'Parent 2, like Bb' }, { type: 'text', k: 'dom', label: 'Capital letter shows as', placeholder: 'Capital letter shows as' }, { type: 'text', k: 'rec', label: 'Small letters show as', placeholder: 'Small letters show as' }, ...(two ? [{ type: 'text', k: 'dom2', label: 'Second gene, capital', placeholder: 'Second gene: capital shows as' }, { type: 'text', k: 'rec2', label: 'Second gene, small', placeholder: 'Second gene: small shows as' }] : []),
      { type: 'check', k: 'quiz', label: 'Hide the offspring until tapped' }, ...(p.quiz ? [revealRow] : []), { type: 'acts', k: 'ex', list: [['do:mono', 'Bb × Bb'], ['do:test', 'Bb × bb'], ['do:di', 'Two genes']] }];
  },
  tap(p, x, y, rt) { if (!p.quiz) return false; const { n, cell } = grid(p); for (let r = 0; r < n; r++) for (let q = 0; q < n; q++) if (inside(cell(r, q), x, y)) { flip(rt, r * n + q); return true; } return false; },
  next: (p, rt) => p.quiz && openNext(rt, Array.from({ length: grid(p).n ** 2 }, (_, i) => i)),
  act(rt, p, a) { if (a === 'next') { this.next(p, rt); return null; } rt.open?.clear(); return { mono: { one: 'Bb', two: 'Bb', dom: 'purple', rec: 'white' }, test: { one: 'Bb', two: 'bb', dom: 'purple', rec: 'white' }, di: { one: 'RrYy', two: 'RrYy', dom: 'round', rec: 'wrinkled', dom2: 'yellow', rec2: 'green' } }[a]; },
  draw(c, p, t, live, rt) {
    const { g, n, s, x, y, cell } = grid(p); if (g.error) { text(c, g.error, 280, 160, { align: 'center', color: SOFT, size: 15, max: 520 }); return; }
    const say = words(p), all = !p.quiz || g.cells.flat().every((_, i) => isOpen(rt, i)), big = n === 2 ? 26 : 16;
    text(c, `Parent 2: ${p.two}`, x + (n * s) / 2, n === 2 ? 30 : 14, { size: 14, align: 'center', color: SOFT }); c.save(); c.translate(n === 2 ? 26 : 16, y + (n * s) / 2); c.rotate(-Math.PI / 2); text(c, `Parent 1: ${p.one}`, 0, 0, { size: 14, align: 'center', color: SOFT }); c.restore();
    g.cols.forEach((q, i) => text(c, q, x + (i + 0.5) * s, y - 19, { size: big, bold: true, align: 'center' })); g.rows.forEach((q, i) => text(c, q, x - 22, y + (i + 0.5) * s, { size: big, bold: true, align: 'center' }));
    g.cells.forEach((row, r) => row.forEach((k, q) => { const b = cell(r, q), hid = p.quiz && !isOpen(rt, r * n + q), code = looks(k).map(Number).join(''); c.fillStyle = hid ? HIDDEN.fill : SHADES[code]; c.fillRect(...b); c.strokeStyle = INK; c.lineWidth = 1.6; c.strokeRect(...b); text(c, hid ? '?' : k, b[0] + s / 2, b[1] + s / 2 - (n === 2 && !hid ? 9 : 0), { size: big, bold: true, align: 'center' }); if (n === 2 && !hid) text(c, say(code), b[0] + s / 2, b[1] + s / 2 + 18, { size: 13, color: SOFT, align: 'center', max: s - 8 }); }));
    const X = 336; text(c, 'What they look like', X, 60, { size: 14, color: SOFT });
    if (all) { g.shows.forEach(([k, v], i) => { const Y = 88 + i * 30; c.fillStyle = SHADES[k]; c.strokeStyle = '#8a919b'; c.lineWidth = 1; c.fillRect(X, Y - 9, 18, 18); c.strokeRect(X, Y - 9, 18, 18); text(c, `${v} in ${g.total}`, X + 26, Y, { bold: true, size: 15 }); text(c, say(k), X + 90, Y, { size: 14, max: 128 }); }); if (n === 2) { text(c, 'Gene pairs', X, 172, { size: 14, color: SOFT }); g.types.forEach(([k, v], i) => { text(c, k, X, 198 + i * 26, { bold: true, size: 15 }); text(c, `${v} in 4  (${v * 25}%)`, X + 50, 198 + i * 26, { size: 14 }); }); } } else text(c, 'Tap the boxes to fill the square.', X, 90, { size: 14, max: 210 });
    line(c, [[0, 314], [560, 314]], '#e5e7eb', 1); const r = g.shows.map((q) => q[1]), d = r.reduce((a, b) => { while (b) [a, b] = [b, a % b]; return a; });
    text(c, all ? (r.length > 1 ? `Ratio ${r.map((v) => v / d).join(' : ')}` : `All of them: ${say(g.shows[0][0])}`) : 'Each parent gives one letter of each pair.', 16, 334, { bold: true }); text(c, 'These are chances for each child, not a promise for a family.', 16, 355, { size: 13, color: SOFT });
  },
};

export const BIOLOGY = {
  animal: labelled({ kit, label: 'Animal cell', about: 'No cell wall, no chloroplasts, and only small vacuoles.', picture: animalCell, parts: [
    ['Cell membrane', 184, 232, 'l', 'Controls what goes in and out of the cell.'], ['Mitochondrion', 206, 84, 'l', 'Releases energy from food by respiration.'], ['Nucleus', 236, 138, 'l', 'Holds the DNA and controls the cell.'], ['Golgi body', 205, 232, 'l', 'Packs proteins and sends them where they are needed.'], ['Lysosome', 285, 260, 'l', 'Breaks down waste and worn-out parts.'],
    ['Vacuole', 335, 64, 'r', 'A small store for water, food or waste.'], ['Endoplasmic reticulum', 356, 128, 'r', 'Makes proteins and fats and moves them through the cell.'], ['Ribosomes', 372, 200, 'r', 'Build proteins.'], ['Cytoplasm', 366, 224, 'r', 'The jelly where most of the chemical reactions happen.']] }),
  plantcell: labelled({ kit, label: 'Plant cell', about: 'A plant cell has a cell wall, chloroplasts and one large vacuole.', picture: plantCell, parts: [
    ['Chloroplast', 212, 56, 'l', 'Makes food from light by photosynthesis.'], ['Cytoplasm', 184, 146, 'l', 'The jelly where most of the chemical reactions happen.'], ['Mitochondrion', 211, 178, 'l', 'Releases energy from food by respiration.'], ['Nucleus', 200, 232, 'l', 'Holds the DNA and controls the cell.'],
    ['Cell wall', 393.5, 74, 'r', 'Made of cellulose. It keeps the cell in shape.'], ['Cell membrane', 389, 134, 'r', 'Controls what goes in and out of the cell.'], ['Vacuole', 330, 168, 'r', 'Full of cell sap. It keeps the cell firm.'], ['Ribosomes', 374, 220, 'r', 'Build proteins.']] }),
  heart: labelled({ kit, label: 'The heart', about: 'Seen from the front: its left side is on your right. Red blood is rich in oxygen.', picture: heart, parts: [
    ['Upper vena cava', 205, 36, 'l', 'Brings blood low in oxygen from the head and arms.'], ['Pulmonary artery', 232, 62, 'l', 'Takes blood to the lungs. Unlike other arteries, its blood is low in oxygen.'], ['Right atrium', 218, 142, 'l', 'Receives blood from the body.'], ['Valve', 228, 183, 'l', 'Opens one way only, so blood cannot flow back.'], ['Right ventricle', 256, 246, 'l', 'Pumps blood to the lungs.'], ['Lower vena cava', 196, 284, 'l', 'Brings blood low in oxygen from the lower body.'],
    ['Aorta', 344, 45, 'r', 'The largest artery. Takes blood to the whole body.'], ['Pulmonary veins', 372, 122, 'r', 'Bring blood rich in oxygen from the lungs.'], ['Left atrium', 340, 144, 'r', 'Receives blood from the lungs.'], ['Left ventricle', 344, 212, 'r', 'Pumps blood round the body, so its wall is the thickest.'], ['Septum', 298, 240, 'r', 'The wall that keeps the two sides apart.']] }),
  flower: labelled({ kit, label: 'Parts of a flower', about: 'Stamens are the male parts. The stigma, style and ovary together are the female part.', picture: flower, parts: [
    ['Petal', 200, 110, 'l', 'Bright colours and scent bring insects.'], ['Anther', 227, 121, 'l', 'Makes pollen.'], ['Filament', 238, 176, 'l', 'Holds the anther up.'], ['Sepal', 212, 228, 'l', 'Protects the flower while it is a bud.'], ['Stalk', 280, 288, 'l', 'Holds the flower and carries water and food.'],
    ['Stigma', 288, 97, 'r', 'Sticky, to catch pollen.'], ['Style', 281, 140, 'r', 'Joins the stigma to the ovary.'], ['Ovary', 300, 192, 'r', 'Becomes the fruit.'], ['Ovule', 286, 203, 'r', 'Becomes a seed after fertilisation.'], ['Receptacle', 300, 246, 'r', 'The base that all the parts grow from.']] }),
  plant: labelled({ kit, label: 'Parts of a plant', about: 'The shoot is above the ground and the roots are below it.', picture: plant, parts: [
    ['Bud', 226, 66, 'l', 'Grows into a flower or a new shoot.'], ['Leaf', 210, 122, 'l', 'Makes food from light, water and carbon dioxide.'], ['Stem', 280, 196, 'l', 'Holds the plant up and carries water and food.'], ['Root hairs', 224, 250, 'l', 'Take in water and minerals from the soil.'],
    ['Flower', 292, 34, 'r', 'Makes seeds.'], ['Fruit', 332, 138, 'r', 'Protects the seeds and helps to spread them.'], ['Main root', 279, 240, 'r', 'Holds the plant in the soil.'], ['Side root', 338, 252, 'r', 'Spreads out to reach more water.']] }),
  punnett,
};
const i = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export default {
  id: 'biology',
  install(app) {
    app.registerKit({ id: kit, label: 'Biology', icon: kitIcons.biology, about: 'Cells, heart and plants with labels to hide, Punnett squares' });
    addSims(BIOLOGY);
    insertSims(app, 'Biology', BIOLOGY, {
      animal: i('<path d="M12 3c6 0 9 4 9 9s-4 9-9 9-9-4-9-9 3-9 9-9z"/><circle cx="11" cy="11" r="3.200"/><path d="M15.500 16.500h.01M17 8.500h.01M7 16.500h.01"/>'), plantcell: i('<rect x="3" y="3" width="18" height="18" rx="3"/><rect x="10" y="7" width="8" height="10" rx="3"/><circle cx="6.500" cy="16" r="1.800"/><path d="M6 7h.01"/>'),
      heart: i('<path d="M12 20.500S3.500 15 3.500 9A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 8.500 2c0 6-8.500 11.500-8.500 11.500z"/><path d="M12 7v13"/>'), flower: i('<circle cx="12" cy="8" r="2"/><path d="M12 6a3 3 0 1 1 2 3 3 3 0 1 1-4 0 3 3 0 1 1 2-3zM12 12v9M12 18c2 0 4-1 5-3"/>'), plant: i('<path d="M12 21V8M12 13C8 13 5 11 5 7c4 0 7 2 7 6zM12 10c0-4 3-6 7-6 0 4-3 6-7 6zM8 21h8"/>'), punnett: i('<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M12 4v16M4 12h16"/><path d="M7 8h2M15 8h2M7 16h2M15 16h2"/>'),
    });
  },
};
