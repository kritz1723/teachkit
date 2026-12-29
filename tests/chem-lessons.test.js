import test from 'node:test';
import assert from 'node:assert/strict';
import { DOTS, count, steps } from '../js/modules/chemistry/dotcross.js';
import { MODELS, degrees } from '../js/modules/chemistry/shapes3d.js';
import { CHEM_NUMS, RAM, sig } from '../js/modules/chemistry/numericals.js';
import { parseFormula } from '../js/modules/chemistry/formula.js';
import { ELEMENTS } from '../js/modules/chemistry/elements.js';
const close = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m}: ${a} is not ${b}`);
test('dot and cross: every shell ends full, atoms and charges match the formula', () => {
  for (const [k, d] of Object.entries(DOTS)) {
    const f = parseFormula(k), n = {}; assert.equal(steps(k).length, 5, k);
    if (d.ions) { const [m, a, x, b] = d.ions; n[m] = a; n[x] = b; const lose = { Li: 1, Na: 1, K: 1, Mg: 2, Ca: 2 }[m], gain = { F: 1, Cl: 1, O: 2, S: 2 }[x]; assert.equal(a * lose, b * gain, k); } else {
      const c = count(d); for (const q of c) { n[q.e] = (n[q.e] || 0) + 1; assert.equal(q.total, q.e === 'H' ? 2 : 8, `${k} ${q.e}`); assert.ok(Number.isInteger(q.lone) && q.lone >= 0, k); }
      assert.equal(c.reduce((t, q) => t + q.own, 0), d.at.slice(1).reduce((t, b) => t + 2 * b[3], 0) + 2 * c.reduce((t, q) => t + q.lone, 0), k + ' electrons');
    }
    assert.deepEqual(Object.fromEntries(f.counts), n, k);
  }
});
test('3D shapes: the drawn angle is the one written, and atoms match the formula', () => {
  for (const [k, v] of Object.entries(MODELS)) {
    const said = [...v.angle.matchAll(/[\d.]+/g)].map((m) => +m[0]); assert.ok(said.some((a) => Math.abs(a - degrees(v.m)) < 1.6), `${k}: ${degrees(v.m)} but ${v.angle}`);
    const n = {}; for (const [e] of v.m.atoms) n[e] = (n[e] || 0) + 1; assert.deepEqual(n, Object.fromEntries(parseFormula(k).counts), k);
    v.m.atoms.forEach((a, i) => v.m.atoms.forEach((b, j) => { if (i < j) assert.ok(Math.hypot(...a[1].map((q, z) => q - b[1][z])) > 0.6, `${k} ${i} ${j}`); }));
    if (v.bp > 2) for (let i = 1; i <= v.bp; i++) for (let j = i + 1; j <= v.bp; j++) assert.ok(degrees(v.m, [i, 0, j]) > 80, `${k} bonds ${i} ${j}`);
  }
});
test('chemistry numericals: always whole, and answers worked another way', () => {
  for (const [k, t] of Object.entries(CHEM_NUMS)) { const n = t.of(1).steps.length; for (let s = 1; s < 400; s++) { const v = t.of(s), x = JSON.stringify(v); assert.equal(v.steps.length, n, `${k} ${s}`); assert.ok(!/NaN|undefined|Infinity|\[object/.test(x), `${k} ${s} ${x}`); assert.ok(v.ask.length < 5, k); } }
  for (const [e, m] of Object.entries(RAM)) close(m, ELEMENTS.find((q) => q.sym === e).mass, 0.5, e);
  const ask = (k, s) => CHEM_NUMS[k].of(s).ask.join(' ').replaceAll('\u00a0', ' '), end = (k, s, b = 1) => { const t = CHEM_NUMS[k].of(s).steps.at(-b)[1].replace(/([\d.]+)\\times 10\^\{(-?\d+)\}/g, (_, m, e) => String(m * 10 ** e)); return [...t.matchAll(/-?\d+(?:\.\d+)?(?:e-?\d+)?/g)].map((q) => +q[0]); }, nums = (t) => [...t.matchAll(/\d+(?:\.\d+)?/g)].map((q) => +q[0]);
  for (let s = 1; s < 60; s++) {
    let q = nums(ask('cn_titrate', s).replace('H₂SO₄', 'two')); const two = /H₂SO₄/.test(ask('cn_titrate', s)); close(end('cn_titrate', s).at(-1), (q[1] * q[2]) / q[0] / (two ? 2 : 1), q[2] * 0.02, 'titration');
    q = nums(ask('cn_gas', s).replace(/CaCO₃|CO₂/g, '')); close(end('cn_gas', s).at(-1), ((q[0] / 100) * 0.0831 * (q[1] + 273)) / q[2], 0.06, 'gas');
    q = nums(ask('cn_first', s)); close(end('cn_first', s)[0], q[1] * Math.exp((-Math.LN2 * q[2]) / q[0]), q[1] * 0.005, 'first order');
    q = nums(ask('cn_arrhenius', s)); close(end('cn_arrhenius', s).at(-1), (8.314 * Math.log(q[0]) * q[1] * q[2]) / (q[1] - q[2]) / 1000, 1, 'activation');
    q = nums(ask('cn_dilute', s)); close(end('cn_dilute', s, 3).at(-1), (q[1] * q[2]) / q[0], 0.6, 'dilution');
    close(end('cn_colligative', s, 2).at(-1), end('cn_colligative', s).at(-1), 4, 'molar mass');
  }
  assert.deepEqual([sig(0.00288), sig(118000), sig(999.7), sig(6.022e23 / 2), sig(9.999e-5), sig(12.5)], ['0.00288', '1.18\\times 10^{5}', '1000', '3.01\\times 10^{23}', '1.00\\times 10^{-4}', '12.5']);
});
