import test from 'node:test';
import assert from 'node:assert/strict';
import { R, along, heatThenWork, carnot, gammaOf, energy, cvOf } from '../js/modules/sims/thermomath.js';
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e * Math.max(1, Math.abs(b)), `${a} is not ${b}`);
const area = (kind, q) => { let s = 0, m = 20000; for (let i = 0; i < m; i++) { const a = along(kind, q, i / m), b = along(kind, q, (i + 1) / m); s += ((a.p + b.p) / 2) * (b.V - a.V); } return s; };
test('every process: work is the area under the curve, and dU = Q - W', () => {
  for (const gas of ['mono', 'di']) for (const kind of ['pressure', 'volume', 'isothermal', 'adiabatic']) for (const V2 of [5, 25]) {
    const q = { T1: 300, V1: 10, V2, T2: 450, gas }, e = along(kind, q, 1);
    near(e.W, area(kind, q), 1e-5); near(e.dU, e.Q - e.W); near(e.dU, energy(e.T, gas) - energy(300, gas)); near(e.p * e.V, R * e.T);
  }
  near(along('isothermal', { T1: 300, V1: 10, V2: 20, gas: 'mono' }, 1).W, 1728.8, 1e-4);
  const a = along('adiabatic', { T1: 300, V1: 10, V2: 20, gas: 'di' }, 1), g = gammaOf('di'); near(g, 1.4); near(a.p * 20 ** g, along('adiabatic', { T1: 300, V1: 10, V2: 20, gas: 'di' }, 0).p * 10 ** g); assert.equal(a.Q, 0);
});
test('heat, then work', () => {
  const e = heatThenWork({ T1: 300, V1: 10, Q: 1500, W: 800, gas: 'mono' }, 2); near(e.U - energy(300, 'mono'), 700); assert.ok(e.V > 10);
  near(heatThenWork({ T1: 300, V1: 10, Q: 1500, W: 800, gas: 'mono' }, 1).V, 10);
  for (const gas of ['mono', 'di']) assert.ok(heatThenWork({ T1: 300, V1: 10, Q: -1500, W: 1500, gas }, 2).T > 0); // the furthest the sliders go
  near(cvOf('mono'), 12.471);
});
test("Carnot's engine", () => {
  for (const q of [{ Th: 500, Tc: 300, r: 2 }, { Th: 700, Tc: 250, r: 3 }, { Th: 400, Tc: 380, r: 1.5 }]) {
    const e = carnot(q), end = e.at(4); near(end.V, 10); near(end.T, q.Th); near(end.dU, 0); near(end.W, e.net); near(e.net / e.Qh, 1 - q.Tc / q.Th); near(e.Qh / q.Th, e.Qc / q.Tc);
    near(e.V[1] / e.V[0], e.V[2] / e.V[3]); for (const k of [1, 2, 3]) { near(e.at(k - 1e-9).V, e.at(k).V, 1e-5); near(e.at(k - 1e-9).T, e.at(k).T, 1e-5); near(e.at(k - 1e-9).W, e.at(k).W, 1e-5); }
    for (const u of [0.3, 1.4, 2, 2.7, 4]) { const f = e.at(u), b = e.at(4 - u, true); near(f.V, b.V); near(f.T, b.T); near(f.dU, f.hot - f.cold - f.W); near(b.dU, b.hot - b.cold - b.W); }
    const b = e.at(4, true); near(b.W, -e.net); near(b.hot, -e.Qh); near(b.cold, -e.Qc); assert.equal(e.at(0, true).i, 3); assert.equal(e.at(4, true).i, 0);
  }
});
