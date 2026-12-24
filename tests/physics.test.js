import test from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS } from '../js/modules/physics/index.js';
import { THERMO_LESSON } from '../js/modules/sims/thermolesson.js';
import { SIMS } from '../js/modules/sims/index.js';
import physics from '../js/modules/physics/index.js';
import { EQ } from '../js/modules/physics/eqsizes.js';
import { CHAPTERS } from '../js/modules/physics/chapters.js';
import { vernierRead, screwRead, line1, slope, bend } from '../js/modules/physics/motion11.js';
import { cartPath, track, loopPath, rollA, spinOf, orbitOf, orbitPath, gAt } from '../js/modules/physics/energy11.js';
import { wireAt, pipeFlow, stokes, rise, heatAt, heatTotal, coolT, planck } from '../js/modules/physics/matter11.js';
physics.install({ inserts: [], templates: [], bookLinks: [] });
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e * Math.max(1, Math.abs(b)), `${a} is not ${b}`);

test('every lesson builds: known simulations and settings, measured equations, chapter names as in the book', () => {
  for (const l of [...LESSONS, THERMO_LESSON]) {
    const c = CHAPTERS.find((x) => x.cls === l.cls && x.ch === l.ch);
    assert.equal(l.title, `${c.title}, Class ${c.cls}`);
    const pages = l.build(); assert.ok(pages.length >= 7, l.title);
    assert.match(l.about, new RegExp(`${pages.length} pages`));
    for (const o of pages.flatMap((p) => p.objects)) {
      if (o.type === 'equation') { assert.ok(o.w > 0 && Number.isFinite(o.h)); if (l !== THERMO_LESSON) assert.ok(EQ[o.tex], 'not measured: ' + o.tex); }
      if (o.type === 'text') assert.ok(!/undefined|NaN/.test(o.text));
      if (o.type === 'sim') { assert.ok(SIMS[o.kind], o.kind); for (const k in o.params) assert.ok(k in SIMS[o.kind].params, `${o.kind}.${k}`); }
    }
  }
  assert.equal(new Set(LESSONS.map((l) => l.id)).size, LESSONS.length);
});
test('book links: 14 chapters in each class', () => { for (const c of [11, 12]) assert.equal(CHAPTERS.filter((x) => x.cls === c).length, 14); assert.match(CHAPTERS[10].links[0][1], /keph204\.pdf$/); });
test('scales read what the jaws measure', () => {
  for (let i = 0; i <= 270; i++) { const r = vernierRead(i / 10); near(r.main + r.div / 10, i / 10); }
  for (let i = 0; i < 1000; i++) { const r = screwRead(i / 100); near(r.main + r.div / 100, i / 100); }
});
test('straight line: v2 = u2 + 2a(x - x0)', () => { const p = { x0: 3, u: 7, a: -2 }; for (const t of [0, 2, 9]) { const q = line1(p, t); near(q.v ** 2, 49 - 4 * (q.x - 3)); } });
test('friction holds up to tan = mu, then slides', () => {
  const p = { m: 2, mus: 0.5, muk: 0.35, F: 0 };
  assert.ok(slope({ ...p, angle: 26 }).still); assert.ok(!slope({ ...p, angle: 27 }).still);
  near(slope({ ...p, angle: 30 }).a, -9.8 * (Math.sin(Math.PI / 6) - 0.35 * Math.cos(Math.PI / 6)));
});
test('bends: the greatest safe speed is where friction runs out', () => {
  near(bend({ v: 1, r: 40, mu: 0.4, bank: 0 }).max, Math.sqrt(0.4 * 40 * 9.8));
  for (const bank of [0, 10, 25]) { const q = { r: 50, mu: 0.3, bank }, m = bend({ ...q, v: 1 }).max; assert.ok(bend({ ...q, v: m - 0.01 }).ok); assert.ok(!bend({ ...q, v: m + 0.01 }).ok); }
});
test('cart: energy is kept without friction, never gained with it, and it turns back at a higher hill', () => {
  const p = { h: 5, h2: 3, mu: 0 }; for (const [x, v] of cartPath(p).pts) near(9.8 * track.y(x, p) + v * v / 2, 49, 2e-3);
  let E = 49.01; const q = { h: 5, h2: 3, mu: 0.1 }; for (const [x, v] of cartPath(q).pts) { const e = 9.8 * track.y(x, q) + v * v / 2; assert.ok(e <= E + 1e-3); E = e; }
  assert.ok(Math.max(...cartPath({ h: 4, h2: 5, mu: 0 }).pts.map((z) => z[0])) < 7);
});
test('vertical circle: tight above root 5gL, slack below it', () => { assert.ok(loopPath({ u: 7.01, L: 1 }).pts.every((z) => z[4])); assert.ok(loopPath({ u: 6.9, L: 1 }).pts.some((z) => !z[4])); assert.ok(loopPath({ u: 4, L: 1 }).pts.every((z) => z[4])); });
test('rolling and spinning', () => { near(rollA(30, 0.4), 3.5); const p = { m: 3, w0: 2, r: 0.9 }; near(spinOf(p).w, 2); near(spinOf({ ...p, r: 0.3 }).L, spinOf(p).L); });
test('orbits close, keep energy and match Kepler', () => {
  for (const k of [0.9, 1, 1.2]) { const p = { r0: 20, k }, o = orbitOf(p), q = orbitPath(p), z = q.pts.at(-1); near(Math.hypot(z[0] - o.r, z[1]) / o.r, 0, 0.02); for (const [x, y, v] of q.pts) near(v * v / 2 - 398600 / Math.hypot(x, y), -398600 / 2 / o.a, 1e-4); }
  near(orbitOf({ r0: 7, k: 1 }).v, 7.546, 1e-3); assert.ok(orbitPath({ r0: 10, k: 0.75 }).hit); near(gAt(2), 2.45); near(gAt(0.5), 4.9);
});
test('matter: steel wire, pipe, oil, capillary', () => {
  const w = wireAt({ mat: 'steel', L: 2, d: 1 }, 0.1); near(w.stress / w.strain, 200000); near(wireAt({ mat: 'steel', L: 2, d: 1 }, 0.25).set, 0);
  const f = pipeFlow({ Q: 4, a1: 20, a2: 10, dh: 0.5 }); near(f.v1 * 20, f.v2 * 10); near(f.P1 + f.v1 ** 2 / 2, f.P2 + f.v2 ** 2 / 2 + 4.9);
  const s = stokes({ ball: 'steel', liq: 'glycerine', r: 2 }); near(s.W, s.B + s.k * s.vt); near(rise('water', 0.5), 29.39, 1e-3); assert.ok(rise('mercury', 0.5) < 0);
});
test('heat: stages, cooling and Wien', () => {
  const p = { m: 0.1, P: 500 }; near(heatAt(p, 42 * 0.1 / 0.5 + 10).T, 0); near(heatAt(p, heatTotal(p)).T, 120); near(coolT({ T0: 90, Ts: 25, k: 0.06 }, 0), 90);
  for (const T of [2000, 5800]) { let b = 0, m = 0; for (let l = 100; l < 3000; l += 1) if (planck(l, T) > m) { m = planck(l, T); b = l; } near(b * T, 2.898e6, 2e-3); }
});
