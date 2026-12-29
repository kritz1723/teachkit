// Molecules in three dimensions: drag to turn them. Shapes by electron pairs, and some carbon compounds.
//   a model is { atoms: [[symbol, [x, y, z]]], bonds: [[i, j, order]], lone: [[atom, direction]], angle: [i, centre, j] }
import { INK, SOFT, BLUE, GREEN, PURPLE, line, text, sim, select, check, acts, clamp, range } from '../sims/simkit.js';
import { button, press } from '../sims/steps.js';
import { pretty } from './formula.js';

const D = Math.PI / 180, dir = (th, ph) => [Math.sin(th * D) * Math.cos(ph * D), Math.cos(th * D), Math.sin(th * D) * Math.sin(ph * D)]; // th from straight up
const cone = (angle) => Math.acos(-Math.sqrt((Math.cos(angle * D) + 0.5) / 1.5)) / D; // three bonds `angle` apart, below a lone pair
const flat = (...l) => l.map((a) => dir(90, a));
const V = {
  tetra: [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map((v) => v.map((q) => q / Math.sqrt(3))), pyramid: [0, 120, 240].map((a) => dir(cone(107), a)), water: [dir(180 - 52.25, 0), dir(180 - 52.25, 180)], up2: [dir(57, 90), dir(57, 270)],
};
// centre, others, bond directions, lone pair directions, bond order, shape, angle in words, why
const ONE = {
  BeCl2: ['Beryllium chloride (gas)', 'Be', 'Cl', flat(0, 180), [], 1, 'Linear', '180°', 'Two pairs go to opposite sides.'],
  CO2: ['Carbon dioxide', 'C', 'O', flat(0, 180), [], 2, 'Linear', '180°', 'A double bond counts as one group of electrons.'],
  BF3: ['Boron trifluoride', 'B', 'F', flat(0, 120, 240), [], 1, 'Trigonal planar', '120°', 'Three pairs lie flat, as far apart as they can.'],
  SO2: ['Sulfur dioxide', 'S', 'O', [dir(180 - 59.5, 0), dir(180 - 59.5, 180)], [dir(0, 0)], 2, 'Bent', 'about 119°', 'The lone pair pushes the bonds a little closer.'],
  CH4: ['Methane', 'C', 'H', V.tetra, [], 1, 'Tetrahedral', '109.5°', 'Four pairs point to the corners of a tetrahedron.'],
  'NH4^+': ['Ammonium ion', 'N', 'H', V.tetra, [], 1, 'Tetrahedral', '109.5°', 'The lone pair of ammonia is now a bond.'],
  NH3: ['Ammonia', 'N', 'H', V.pyramid, [dir(0, 0)], 1, 'Trigonal pyramidal', '107°', 'A lone pair pushes harder than a bond pair.'],
  H2O: ['Water', 'O', 'H', V.water, V.up2, 1, 'Bent', '104.5°', 'Two lone pairs push the bonds closer still.'],
  PCl5: ['Phosphorus pentachloride', 'P', 'Cl', [...flat(0, 120, 240), dir(0, 0), dir(180, 0)], [], 1, 'Trigonal bipyramidal', '120° and 90°', 'Three round the middle, one above, one below.'],
  SF4: ['Sulfur tetrafluoride', 'S', 'F', [dir(90, 51), dir(90, -51), dir(3.5, 0), dir(176.5, 0)], [dir(90, 180)], 1, 'See-saw', 'about 102° and 87°', 'The lone pair takes a place round the middle.'],
  ClF3: ['Chlorine trifluoride', 'Cl', 'F', [dir(2.5, 0), dir(90, 0), dir(177.5, 0)], [dir(90, 125), dir(90, 235)], 1, 'T-shaped', '87.5°', 'Both lone pairs take places round the middle.'],
  XeF2: ['Xenon difluoride', 'Xe', 'F', [dir(0, 0), dir(180, 0)], flat(0, 120, 240), 1, 'Linear', '180°', 'Three lone pairs round the middle, so the bonds stay straight.'],
  SF6: ['Sulfur hexafluoride', 'S', 'F', [...flat(0, 90, 180, 270), dir(0, 0), dir(180, 0)], [], 1, 'Octahedral', '90°', 'Six pairs, each at right angles to the next.'],
  BrF5: ['Bromine pentafluoride', 'Br', 'F', [dir(0, 0), ...[0, 90, 180, 270].map((a) => dir(85, a))], [dir(180, 0)], 1, 'Square pyramidal', 'about 85°', 'The lone pair pushes the four bonds up a little.'],
  XeF4: ['Xenon tetrafluoride', 'Xe', 'F', flat(0, 90, 180, 270), [dir(0, 0), dir(180, 0)], 1, 'Square planar', '90°', 'Two lone pairs sit on opposite sides.'],
};
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), CH = 0.8, h = (c, d) => ['H', add(c, d, CH)];
const MORE = {
  C2H6: (() => { const a = [-0.68, 0, 0], b = [0.68, 0, 0], t = 70.5, w = (s, o) => [0, 120, 240].map((r) => [s * Math.cos(t * D), Math.sin(t * D) * Math.cos((r + o) * D), Math.sin(t * D) * Math.sin((r + o) * D)]); return ['Ethane', { atoms: [['C', a], ['C', b], ...w(-1, 0).map((d) => h(a, d)), ...w(1, 60).map((d) => h(b, d))], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1], [1, 5, 1], [1, 6, 1], [1, 7, 1]], lone: [], angle: [2, 0, 1] }, 'Tetrahedral at each carbon', '109.5°', 'The single bond can turn freely.']; })(),
  C2H4: (() => { const a = [-0.6, 0, 0], b = [0.6, 0, 0], w = (s) => [58.5, -58.5].map((r) => [s * Math.cos(r * D), Math.sin(r * D), 0]); return ['Ethene', { atoms: [['C', a], ['C', b], ...w(-1).map((d) => h(a, d)), ...w(1).map((d) => h(b, d))], bonds: [[0, 1, 2], [0, 2, 1], [0, 3, 1], [1, 4, 1], [1, 5, 1]], lone: [], angle: [2, 0, 1] }, 'Trigonal planar, all flat', 'about 120°', 'The double bond cannot turn, so cis and trans differ.']; })(),
  C2H2: ['Ethyne', { atoms: [['C', [-0.55, 0, 0]], ['C', [0.55, 0, 0]], ['H', [-1.3, 0, 0]], ['H', [1.3, 0, 0]]], bonds: [[0, 1, 3], [0, 2, 1], [1, 3, 1]], lone: [], angle: [2, 0, 1] }, 'Linear', '180°', 'A triple bond and one single bond at each carbon.'],
  C6H6: (() => { const p = (r, i) => [r * Math.cos(i * 60 * D), 0, r * Math.sin(i * 60 * D)]; return ['Benzene', { atoms: [...[0, 1, 2, 3, 4, 5].map((i) => ['C', p(0.92, i)]), ...[0, 1, 2, 3, 4, 5].map((i) => ['H', p(1.55, i)])], bonds: [0, 1, 2, 3, 4, 5].flatMap((i) => [[i, (i + 1) % 6, i % 2 ? 1 : 2], [i, i + 6, 1]]), lone: [], angle: [0, 1, 2] }, 'Flat ring', '120°', 'All six carbon bonds are really the same length.']; })(),
};
export const MODELS = {
  ...Object.fromEntries(Object.entries(ONE).map(([k, [name, e, x, b, lp, o, shape, angle, why]]) => [k, { name, shape, angle, why, bp: b.length, lp: lp.length, m: { atoms: [[e, [0, 0, 0]], ...b.map((v) => [x, v])], bonds: b.map((_, i) => [0, i + 1, o]), lone: lp.map((v) => [0, v]), angle: [1, 0, 2] } }])),
  ...Object.fromEntries(Object.entries(MORE).map(([k, [name, m, shape, angle, why]]) => [k, { name, shape, angle, why, m }])),
};
export const degrees = (m, [i, c, j] = m.angle) => { const v = [i, j].map((q) => add(m.atoms[q][1], m.atoms[c][1], -1)), d = v[0].reduce((t, a, k) => t + a * v[1][k], 0), l = v.map((a) => Math.hypot(...a)); return Math.acos(clamp(d / (l[0] * l[1]), -1, 1)) / D; };

const COL = { H: ['#ffffff', '#c3c9d2'], C: ['#7c828c', '#33373d'], N: ['#7fa2f5', '#2a55c0'], O: ['#f58a8d', '#c2252a'], F: ['#b7efa0', '#5aa93c'], Cl: ['#86dd90', '#268a35'], Br: ['#d48a74', '#7c2c18'], S: ['#fbe58a', '#c79d0a'], P: ['#fbc28d', '#c9661a'], B: ['#f7c3b2', '#c47b62'], Be: ['#d9f2a8', '#86a83a'], Xe: ['#9fd8e6', '#3b8ea3'] };
const RAD = { H: 15, C: 21, B: 21, Be: 21, N: 21, O: 21, F: 19 }, CX = 176, CY = 168, SIZE = 104;
const B = [['say', 'Show the shape', 344, 128]];
export const shapes3d = sim({
  kit: 'chemistry', label: 'Molecules in 3D', hint: 'Turn a molecule by dragging; shapes, angles and lone pairs', H: 392, params: { m: 'CH4', rx: 0.35, ry: 0.5, look: 'balls', lp: true, arc: true, ask: false },
  controls: () => [select('m', 'Molecule', Object.fromEntries(Object.entries(MODELS).map(([k, v]) => [k, `${pretty(k)}  ${v.name}`]))), select('look', 'Shown as', { balls: 'Balls and sticks', wedge: 'Wedges and dashes' }), check('lp', 'Lone pairs'), check('arc', 'Mark the angle'), check('ask', 'Ask the class before the answer'),
    acts('v', [['set:rx=0,ry=0', 'From the front'], ['set:rx=1.5708,ry=0', 'From above'], ['set:rx=0.35,ry=0.5', 'Tilted']])],
  // a drag anywhere on the model turns it: the two angles are read as a place, 100 units to a radian
  hold: (p, x, y) => (Math.hypot(x - CX, y - CY) < 158 && y < 326 ? ['turn', p.ry * 100, -p.rx * 100] : null), drag: (p, k, x, y) => ({ ry: +(x / 100).toFixed(3), rx: +clamp(-y / 100, -1.571, 1.571).toFixed(3) }),
  rate: () => 0.35,
  draw(c, p, t, live, r) {
    const q = MODELS[p.m] || MODELS.CH4, { m } = q, ry = p.ry + t, turn = ([x, y, z]) => { const a = x * Math.cos(ry) + z * Math.sin(ry), b = -x * Math.sin(ry) + z * Math.cos(ry); return [a, y * Math.cos(p.rx) + b * Math.sin(p.rx) * -1, y * Math.sin(p.rx) + b * Math.cos(p.rx)]; };
    const far = Math.max(1, ...m.atoms.map((a) => Math.hypot(...a[1]))), k = far > 1.05 ? (SIZE * 1.22) / far : SIZE, at = (v) => { const [x, y, z] = turn(v), f = 1 + z * 0.1; return [CX + x * k * f, CY - y * k * f, z, f]; }, A = m.atoms.map((a) => at(a[1])), wedge = p.look === 'wedge', items = [];
    m.bonds.forEach(([i, j, o]) => items.push([(A[i][2] + A[j][2]) / 2, () => bond(c, A[i], A[j], o, wedge, ...[i, j].map((q) => (0.9 * (RAD[m.atoms[q][0]] || 25)) / (k * Math.hypot(...add(m.atoms[i][1], m.atoms[j][1], -1)))))]));
    m.atoms.forEach(([e], i) => items.push([A[i][2] + 0.01, () => (wedge ? letter(c, e, A[i]) : ball(c, e, A[i]))]));
    if (p.lp) m.lone.forEach(([i, v]) => { const e = at(add(m.atoms[i][1], v, 0.62)); items.push([e[2], () => lobe(c, A[i], e)]); });
    c.fillStyle = '#f7f9fb'; c.fillRect(0, 0, 346, 338);
    items.sort((a, b) => a[0] - b[0]).forEach((f) => f[1]());
    const [i, o, j] = m.angle, open = !p.ask || r.say || r.cover === 'open';
    if (p.arc) { const u = add(m.atoms[i][1], m.atoms[o][1], -1), v = add(m.atoms[j][1], m.atoms[o][1], -1), lu = Math.hypot(...u), lv = Math.hypot(...v), g = degrees(m) * D, pts = []; let w = add(v.map((a) => a / lv), u.map((a) => a / lu), -Math.cos(g)); const lw = Math.hypot(...w); if (lw < 1e-3) w = Math.abs(u[1] / lu) > 0.9 ? [1, 0, 0] : [0, 1, 0]; else w = w.map((a) => a / lw); for (let s = 0; s <= 24; s++) { const z = (g * s) / 24; pts.push(at(m.atoms[o][1].map((a, n) => a + 0.44 * ((u[n] / lu) * Math.cos(z) + w[n] * Math.sin(z)))).slice(0, 2)); } line(c, pts, GREEN, 2.4); if (open) { const mid = at(m.atoms[o][1].map((a, n) => a + 0.66 * ((u[n] / lu) * Math.cos(g / 2) + w[n] * Math.sin(g / 2)))); const d = degrees(m); text(c, `${Math.abs(d - Math.round(d)) < 0.2 ? Math.round(d) : d.toFixed(1)}°`, mid[0], mid[1], { size: 15, bold: true, color: GREEN, align: 'center', halo: true }); } }
    line(c, [[346, 0], [346, 338]], '#e5e7eb', 1); line(c, [[0, 338], [560, 338]], '#e5e7eb', 1); const x = 362, row = (y, l, v, col = INK) => { text(c, l, x, y, { size: 13, color: SOFT }); text(c, v, x, y + 20, { size: 17, bold: true, color: col, max: 188 }); };
    text(c, pretty(p.m in MODELS ? p.m : 'CH4'), x, 34, { size: 28, bold: true }); text(c, q.name, x, 62, { size: 15, color: SOFT, max: 188 });
    if (q.bp) { text(c, 'Round the middle atom', x, 98, { size: 13, color: SOFT }); text(c, `${q.bp} ${m.bonds[0][2] > 1 ? 'bonds' : 'bond pairs'}`, x, 119, { size: 16, bold: true }); text(c, `${q.lp || 'no'} lone pair${q.lp === 1 ? '' : 's'}`, x, 140, { size: 16, bold: true, color: q.lp ? PURPLE : INK }); }
    if (open) { row(q.bp ? 176 : 104, 'Shape', q.shape, BLUE); row(q.bp ? 226 : 154, 'Angle', q.angle, GREEN); const y0 = q.bp ? 278 : 214; words(c, q.why, x, y0, 168); } else if (live) button(c, B[0], 232, true, false);
    text(c, live ? 'Drag the molecule to turn it.' : '', 104, 366, { size: 14, color: SOFT });
  },
  tap(p, x, y, r) { if (p.ask && !r.say && press(B, 232, x, y)) { r.say = p.m; return true; } return false; },
  next(p, r) { if (!p.ask || r.say) return false; r.say = p.m; return true; },
});
const draw = shapes3d.draw; shapes3d.draw = (c, p, t, live, r) => { if (r.say && r.say !== p.m) r.say = null; draw(c, p, t, live, r); }; // another molecule asks again
function words(c, t, x, y, w) { let l = ''; c.save(); c.font = '13px sans-serif'; for (const q of t.split(' ')) { if (l && c.measureText(`${l} ${q}`).width > w) { text(c, l, x, y, { size: 13, color: SOFT }); y += 18; l = q; } else l = l ? `${l} ${q}` : q; } text(c, l, x, y, { size: 13, color: SOFT }); c.restore(); }
function ball(c, e, [x, y, , f]) { const r = (RAD[e] || 25) * f, [a, b] = COL[e] || ['#dfe3e9', '#7b828d'], g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); g.addColorStop(0, a); g.addColorStop(1, b); c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1; c.stroke(); text(c, e, x, y, { size: r * 0.8, bold: true, align: 'center', color: ['C', 'N', 'O', 'Br', 'Cl', 'Xe'].includes(e) ? '#fff' : INK }); }
function letter(c, e, [x, y]) { c.beginPath(); c.arc(x, y, 13, 0, 7); c.fillStyle = '#f7f9fb'; c.fill(); text(c, e, x, y, { size: 22, bold: true, align: 'center' }); }
function lobe(c, a, b) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), th = Math.atan2(b[1] - a[1], b[0] - a[0]); c.save(); c.translate(b[0], b[1]); c.rotate(th); c.beginPath(); c.ellipse(-L * 0.12, 0, Math.max(17, L * 0.5), 19, 0, 0, 7); c.fillStyle = 'rgba(122,79,201,.22)'; c.fill(); c.strokeStyle = 'rgba(122,79,201,.7)'; c.lineWidth = 1.4; c.stroke(); for (const d of [-6, 6]) { c.beginPath(); c.arc(4, d, 3.6, 0, 7); c.fillStyle = PURPLE; c.fill(); } c.restore(); }
function bond(c, a, b, order, wedge, ta, tb) { // ta, tb: how much of the bond is inside each ball
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 3) return; const A = a, u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], w = [-u[1], u[0]], dz = b[2] - a[2];
  if (wedge) {
    const s = 13, e = L - 13; if (e <= s) return; const P = (d, k) => [a[0] + u[0] * d + w[0] * k, a[1] + u[1] * d + w[1] * k];
    if (order === 1 && dz > 0.3) { c.beginPath(); c.moveTo(...P(s, 0)); c.lineTo(...P(e, 6.5)); c.lineTo(...P(e, -6.5)); c.closePath(); c.fillStyle = INK; c.fill(); } else if (order === 1 && dz < -0.3) for (let i = 0; i < 7; i++) { const d = s + ((e - s) * (i + 0.5)) / 7, k = (6.5 * (i + 0.6)) / 7; line(c, [P(d, k), P(d, -k)], INK, 2); } else for (let i = 0; i < order; i++) { const k = (i - (order - 1) / 2) * 6; line(c, [P(s, k), P(e, k)], INK, 2.4); }
    return;
  }
  a = [A[0] + (b[0] - A[0]) * ta, A[1] + (b[1] - A[1]) * ta]; b = [b[0] - (b[0] - A[0]) * tb, b[1] - (b[1] - A[1]) * tb];
  for (let i = 0; i < order; i++) { const k = (i - (order - 1) / 2) * 10, W = order > 1 ? 5.5 : 9; line(c, [[a[0] + w[0] * k, a[1] + w[1] * k], [b[0] + w[0] * k, b[1] + w[1] * k]], '#6d747e', W); line(c, [[a[0] + w[0] * k - 1, a[1] + w[1] * k - 1.5], [b[0] + w[0] * k - 1, b[1] + w[1] * k - 1.5]], '#c3c9d2', W * 0.45); }
}
export const SHAPES = { shapes3d };
