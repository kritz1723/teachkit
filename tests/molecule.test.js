import test from 'node:test';
import assert from 'node:assert/strict';
import { READY, formula, fillH, stripH, over, warning, join, removeAtoms, used } from '../js/modules/chemistry/mol.js';
import { whole, fillH as fill, valence } from '../js/modules/chemistry/mol.js';
import { build, roomy } from '../js/modules/chemistry/organic.js';
import { molarMass, pretty } from '../js/modules/chemistry/formula.js';
import { pH, endPoint, fillShells, commonIon, colour } from '../js/modules/chemistry/ph.js';
import { ELEMENTS } from '../js/modules/chemistry/elements.js';
import { startParticles, moveParticles } from '../js/modules/chemistry/sims.js';
const near = (a, b, e) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);
test('ready-made molecules have the right formula and no crowding', () => {
  const want = { water: 'H2O', co2: 'CO2', ammonia: 'NH3', methane: 'CH4', ethane: 'C2H6', ethene: 'C2H4', ethyne: 'C2H2', ethanol: 'C2H6O', acid: 'C2H4O2', benzene: 'C6H6', hexane6: 'C6', pentane5: 'C5', ammonium: 'NH4^+', hydronium: 'H3O^+', hydroxide: 'OH^-', nitrate: 'NO3^-', carbonate: 'CO3^2-', sulfate: 'SO4^2-', ethanoate: 'C2H3O2^-' };
  for (const [k, [, make]] of Object.entries(READY)) { const m = make(); assert.equal(formula(m), want[k], k); assert.deepEqual(over(m), [], k); m.atoms.forEach((a, i) => m.atoms.forEach((b, j) => { if (i < j) assert.ok(Math.hypot(a[1] - b[1], a[2] - b[2]) > 30, `${k} ${i} ${j}`); })); }
});
test('hydrogens, valence, joining, removing', () => {
  const r = READY.hexane6[1](), f = fillH(r); assert.equal(formula(f), 'C6H12'); assert.deepEqual(stripH(f), r); assert.deepEqual(fillH(f), f);
  let m = { atoms: [['C', 0, 0], ['O', 46, 0]], bonds: [[0, 1, 1]] }; m = join(m, 1, 0); assert.equal(m.bonds[0][2], 2); assert.equal(warning(m), ''); m = join(m, 0, 1); assert.match(warning(m), /Oxygen usually makes 2 bonds; one here has 3/); assert.equal(used(join(m, 0, 1), 0), 1);
  assert.deepEqual(removeAtoms(READY.co2[1](), new Set([1])).bonds, []); assert.equal(formula(fillH({ atoms: [['S', 0, 0]], bonds: [] })), 'H2S');
});
test('titration pH against textbook values', () => {
  const s = { pair: 'ss', ca: 0.1, va: 25, cb: 0.1 }; near(pH(s, 0), 1, 0.001); near(pH(s, 25), 7, 0.001); near(pH(s, 24.9), 3.7, 0.01); near(pH(s, 50), 12.52, 0.01);
  const w = { ...s, pair: 'ws' }; near(pH(w, 0), 2.88, 0.01); near(pH(w, 12.5), 4.75, 0.01); near(pH(w, 25), 8.72, 0.01); near(pH({ ...s, pair: 'sw' }, 25), 5.28, 0.01); near(endPoint({ ca: 0.2, va: 25, cb: 0.1 }), 50, 1e-9);
  assert.equal(colour('phph', 7), 'rgb(240, 244, 250)');
});
test('shells and usual ions', () => { assert.deepEqual(fillShells(20), [2, 8, 8, 2]); assert.deepEqual(fillShells(10), [2, 8]); assert.deepEqual(fillShells(0), []); const ion = (z) => commonIon(ELEMENTS[z - 1]); assert.deepEqual([1, 2, 5, 6, 8, 9, 11, 12, 13, 17, 18, 20].map(ion), [1, 0, 0, 0, -2, -1, 1, 2, 3, -1, 0, 2]); });
test('particles: a solid keeps its places, a liquid mixes and stays low, a gas fills the box', () => {
  const run = (s) => { const p = startParticles(s); for (let i = 0; i < 300; i++) moveParticles(p, s); const a = p.map((q) => ({ x: q.x, y: q.y })); for (let i = 0; i < 400; i++) moveParticles(p, s); assert.ok(p.every((q) => q.x > 0 && q.x < 23 && q.y > 0 && q.y < 12.4), 'stays inside at ' + s); return { move: p.reduce((t, q, i) => t + Math.hypot(q.x - a[i].x, q.y - a[i].y), 0) / p.length, high: p.filter((q) => q.y < 6.2).length / p.length }; };
  const so = run(20), li = run(50), ga = run(85);
  assert.ok(so.move < 0.7 && so.high < 0.05); assert.ok(li.move > 1 && li.high < 0.35); assert.ok(ga.move > 4 && ga.high > 0.3 && ga.high < 0.7);
});

test('charges: how many bonds, and formulas', () => {
  assert.deepEqual([valence('N', 1), valence('O', -1), valence('O', 1), valence('C', 1), valence('B', -1), valence('Cl', -1), valence('H', 1)], [[4], [1], [3], [3], [4], [0], [0]]);
  const four = { atoms: [['N', 0, 0], ['H', 36, 0], ['H', -36, 0], ['H', 0, 36], ['H', 0, -36]], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]] };
  assert.match(warning(four), /For an ion, tap it with \+/); four.atoms[0].push(1); assert.equal(warning(four), ''); assert.equal(pretty(formula(four)), 'NH₄⁺'); assert.equal(molarMass(formula(four)).total, 18.04);
  const f = (l) => formula({ atoms: l.map((e) => [e, 0, 0]), bonds: [] }); assert.deepEqual([f(['O', 'O', 'O', 'N', 'H']), f(['H', 'Cl']), f(['S', 'H', 'H']), f(['H', 'C', 'O', 'O', 'O']), f(['O', 'O', 'O', 'O', 'S', 'H', 'H'])], ['HNO3', 'HCl', 'H2S', 'HCO3', 'H2SO4']);
});
test('structures from names', () => {
  const want = { methane: 'CH4', '2-methylpropane': 'C4H10', '3-ethyl-2-methylhexane': 'C9H20', '2-butene': 'C4H8', 'buta-1,3-diene': 'C4H6', 'pent-1-en-4-yne': 'C5H6', 'propan-1-ol': 'C3H8O', glycerol: 'C3H8O3', butanone: 'C4H8O', ethanal: 'C2H4O', 'oxalic acid': 'C2H2O4', 'ethyl ethanoate': 'C4H8O2', 'methyl benzoate': 'C8H8O2', ethylamine: 'C2H7N', ethanamide: 'C2H5NO', ethanenitrile: 'C2H3N', cyclohexene: 'C6H10', toluene: 'C7H8', 'benzoic acid': 'C7H6O2', TNT: 'C7H5N3O6', aspirin: 'C9H8O4', chloroform: 'CHCl3', alanine: 'C3H7NO2', 'diethyl ether': 'C4H10O', 'p-xylene': 'C8H10', 'cis-but-2-ene': 'C4H8', decane: 'C10H22', '2-phenylpropane': 'C9H12' };
  for (const [k, w] of Object.entries(want)) {
    const m = build(k); assert.equal(whole(m), w, k); assert.deepEqual(over(m), [], k);
    for (const [q, d] of [[m, 38], [fill(roomy(m)), 28]]) q.atoms.forEach((a, i) => q.atoms.forEach((b, j) => { if (i < j) assert.ok(Math.hypot(a[1] - b[1], a[2] - b[2]) > d, `${k} ${i} ${j}`); }));
  }
  const side = (n) => { const a = build(n).atoms, s = (p) => Math.sign((a[2][1] - a[1][1]) * (p[2] - a[1][2]) - (a[2][2] - a[1][2]) * (p[1] - a[1][1])); return s(a[0]) * s(a[3]); };
  assert.equal(side('cis-but-2-ene'), 1); assert.equal(side('trans-but-2-ene'), -1); assert.match(build('1-methylbutane').note, /longest chain/); assert.equal(build('2-methylbutane').note, '');
  for (const [n, why] of [['', /Type a name/], ['butanol', /which carbon/], ['butene', /double bond/], ['5-methylbutane', /no carbon 5/], ['2,2,2-trimethylpropane', /more than 4 bonds/], ['2,3-methylbutane', /2,3-dimethyl/], ['frog', /could not read/], ['cis-but-1-ene', /inside the chain/]]) assert.throws(() => build(n), why, n);
});
