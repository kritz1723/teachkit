import test from 'node:test';
import assert from 'node:assert/strict';
import { LABS11, LABS12, cubic } from '../js/modules/physics/labs.js';
import { fitLine, meanDev, MAX } from '../js/modules/physics/labkit.js';
const LABS = { ...LABS11, ...LABS12 }, near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m}: ${a} is not ${b}`);
const run = (k, seed, more = {}) => LABS[k].lab.fill({ ...LABS[k].params, seed, ...more });
const answer = (k, p) => LABS[k].lab.result(p).join(' ').replaceAll('−', '-');

test('a line through points', () => { const q = fitLine([[0, 1], [1, 3], [2, 5]]); near(q.m, 2, 1e-9, 'slope'); near(q.b, 1, 1e-9, 'start'); near(q.dm, 0, 1e-9, 'error'); assert.ok(fitLine([[0, 0], [1, 1.2], [2, 1.9]]).dm > 0); near(meanDev([1, 2, 3]), 2 / 3, 1e-9, 'mean deviation'); });
test('a cubic through points', () => { const f = cubic([30, 40, 50, 60, 70, 80].map((x) => [x, (x - 50) ** 2 / 100 + 7])); near(f(50), 7, 1e-6, 'lowest'); near(f(65), 9.25, 1e-6, 'other'); });
test('Fill table gives a full enough set, and the answer is close to the real value every time', () => {
  // the number before "off" is the difference from the real value, in per cent
  const most = { lab_vernier: 1, lab_screw: 2, lab_pend: 5, lab_spring: 4, lab_tube: 2.5, lab_ohm: 5, lab_bridge: 2, lab_lens: 2, lab_prism: 1.5, lab_fric: 6, lab_cool: 7, lab_half: 2, lab_mirror: 2 };
  for (const [k, lim] of Object.entries(most)) for (let seed = 1; seed <= 200; seed++) {
    const p = run(k, seed), n = p.rows.length; assert.ok(n >= LABS[k].lab.need && n <= MAX, `${k} ${seed}: ${n} rows`);
    const t = answer(k, p); assert.ok(!/NaN|undefined|Infinity/.test(t), t); const d = +/([\d.]+)% off/.exec(t)?.[1]; assert.ok(d <= lim, `${k} ${seed}: ${t}`);
  }
});
test('diode: knee near 0.7 V and 0.3 V, and a tiny reverse current; the four tables stay apart', () => {
  for (let seed = 1; seed <= 100; seed++) for (const [kind, V] of [['si', 0.7], ['ge', 0.3]]) { const t = answer('lab_diode', run('lab_diode', seed, { kind })); near(+/Knee voltage = ([\d.]+)/.exec(t)[1], V, 0.07, t); }
  let p = run('lab_diode', 5); p = LABS.lab_diode.lab.fill({ ...p, bias: 'rev' }); assert.equal(p.rows.length, 16); assert.equal(LABS.lab_diode.lab.rows(p).length, 8); assert.match(answer('lab_diode', p), /Reverse current about [\d.]+ µA/);
  assert.equal(typeof LABS.lab_diode.lab.take({ ...p, bias: 'fwd', rows: [], V: 0.86 }, 0), 'string');
});
test('readings are refused when the set-up is not ready, and never twice at one setting', () => {
  const T = (k, more, t = 0) => LABS[k].lab.take({ ...LABS[k].params, seed: 9, ...more }, t);
  assert.match(T('lab_pend', {}), /Press Play/); assert.equal(T('lab_pend', {}, 99).rows.length, 1);
  assert.match(T('lab_lens', { u: 12, v: 90 }), /sharp|beyond|Too close/); assert.match(T('lab_bridge', { l: 95 }), /Not balanced/);
  assert.match(T('lab_fric', { P: 0 }), /does not move/); assert.match(T('lab_fric', { P: 400 }), /runs away/); assert.match(T('lab_half', { S: 10 }), /larger/); assert.match(T('lab_half', { shunt: false }), /Close/); assert.match(T('lab_mirror', { u: 12, v: 90 }), /sharp|beyond|Too close/);
  const one = T('lab_ohm', {}); assert.match(T('lab_ohm', one), /already/);
  const b = run('lab_tube', 3); assert.ok(b.rows.every((r) => r.v[1] != null && r.v[2] != null)); assert.equal(b.rows.length, 7);
  for (const k in LABS) { const p = run(k, 4), s = JSON.stringify(p.rows); assert.deepEqual(JSON.parse(s), p.rows, k); assert.equal(JSON.stringify(run(k, 4).rows), s, k); }
});
