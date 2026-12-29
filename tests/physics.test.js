import test from 'node:test';
import { combine, tidy, figures, roundTo, balanced, dimText, FORMULAS } from '../js/modules/physics/measure11.js';
import { reduce, slabOf } from '../js/modules/physics/networks12.js';
import { kirchhoff, working } from '../js/modules/physics/kirchhoff.js';
import { SAMPLES } from '../js/modules/circuits/samples.js';
import { build } from '../js/modules/circuits/graph.js';
import { solve } from '../js/modules/circuits/solver.js';
import { extractNetlist } from '../js/modules/circuits/netlist.js';
import { bodyForces, centre, inertiaOf } from '../js/modules/physics/bodies11.js';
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
import { speeds, maxwell, shm, modeOf, pulseAt } from '../js/modules/physics/waves11.js';
import { coulombNet, dipoleAt, gaussE, potAt, capOf, driftOf, viAt, cellOf, bridge } from '../js/modules/physics/electro12.js';
import { loopB, wiresF, motorT, meterOf, lineUp, magPhi, magEmf, railOf, lcrOf, transOf } from '../js/modules/physics/magnet12.js';
import { snell, critical, prismOf, minDev, scopeOf, BANDS } from '../js/modules/physics/light12.js';
import { fringe, slitI, photo, alphaOf, bohrE, bohrL, NUC, carriers, diodeI, rectOf } from '../js/modules/physics/modern12.js';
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
test('gas: speeds, and the curve holds all the molecules', () => { near(speeds(300, 32).rms, 483.6, 1e-3); let a = 0, e = 0; for (let v = 1; v < 4000; v++) { a += maxwell(v, 300, 28); e += v * v * maxwell(v, 300, 28); } near(a, 1, 1e-3); near(Math.sqrt(e), speeds(300, 28).rms, 1e-3); });
test('SHM and standing waves', () => { const p = { A: 5, T: 4, phi: 30 }; for (const t of [0, 1.3]) { const q = shm(p, t); near(q.acc, -(q.w ** 2) * q.x); near(q.v ** 2, q.w ** 2 * (25 - q.x ** 2)); } near(modeOf({ kind: 'closed', n: 2, L: 0.5, v: 340 }).f, 510); near(modeOf({ kind: 'open', n: 2, L: 0.5, v: 340 }).f, 680); for (const t of [1, 4, 5]) near(pulseAt({ mode: 'fixed', v: 2 }, 10, t), 0); });
test('Coulomb: Newton’s third law, and the zero point 40 cm from 4 µC', () => { const p = { q1: 4, q2: 1, q3: 2, d: 0.6, x3: 0.4, med: 'air' }, r = coulombNet(p); near(r.net[2], 0, 1e-9); near(r.net[0] + r.net[1] + r.net[2], 0, 1e-9); near(coulombNet({ ...p, q3: 0 }).net[1], 0.09989, 1e-3); });
test('dipole, Gauss, potential, capacitor', () => {
  near(dipoleAt({ p: 4, E: 5 }, 90).tau, 20); near(dipoleAt({ p: 4, E: 5 }, 0).U, -20); assert.equal(gaussE('shell', 0.5), 0); near(gaussE('solid', 1), gaussE('shell', 1)); near(potAt({ qa: 5, qb: -5 }, 0, 0.3), 0);
  const p = { A: 200, d: 2, K: 1, V: 12, on: false }, a = capOf(p), b = capOf({ ...p, K: 4 }); near(b.Q, a.Q); near(b.V, 3); near(b.U, a.U / 4); near(capOf({ ...p, on: true, K: 4 }).U, a.U * 4);
});
test('current: drift, cell, bridge', () => { near(driftOf({ I: 1.5, d: 1, rho: 1.7, L: 2 }).vd, 1.4e-4, 2e-2); assert.ok(viAt('diode', -1) === 0 && viAt('ohm', 4, 5) === 0.8); const e = { E: 12, r: 2 }; assert.ok(cellOf({ ...e, R: 2 }).P > cellOf({ ...e, R: 1.9 }).P && cellOf({ ...e, R: 2 }).P > cellOf({ ...e, R: 2.1 }).P); near(bridge({ P: 10, Q: 20, R: 15, S: 30 }).Ig, 0); const w = bridge({ P: 10, Q: 20, R: 15, S: 40 }); near(w.I1, w.VB / 20 + w.Ig); near(w.I2 + w.Ig, w.VD / 40); });
test('magnetism: loop, wires, meters, motor', () => {
  near(loopB({ N: 100, I: 0.4, R: 8 }, 0), 3.1416e-4, 1e-3); near(wiresF({ i1: 8, i2: 5, d: 4 }), 2e-4, 1e-3); assert.ok(wiresF({ i1: 8, i2: -5, d: 4 }) < 0);
  near(meterOf({ kind: 'v', G: 12, Ig: 3, Vv: 18 }).part, 5988, 1e-6); near(meterOf({ kind: 'a', G: 15, Ig: 4, Ia: 6 }).part, 0.010007, 1e-3); near(motorT({ N: 20, I: 12, A: 100, B: 0.8 }, Math.PI / 6), 0.96, 1e-6);
  assert.ok(lineUp({ kind: 'para', B: 1, T: 100 }) > lineUp({ kind: 'para', B: 1, T: 300 }) && lineUp({ kind: 'dia', B: 2, T: 300 }) === 0);
});
test('induction: EMF is the slope of the flux; work becomes heat', () => { for (const x of [-1.5, -0.4, 0.8]) near(magEmf(x, 1), -(magPhi(x + 1e-5) - magPhi(x - 1e-5)) / 2e-5, 1e-4); const p = { B: 0.5, l: 40, v: 4, R: 0.5 }, q = railOf(p); near(q.F * p.v, q.I ** 2 * p.R, 1e-9); });
test('AC: NCERT LCR example, resonance, transformer', () => {
  const p = { kind: 'lcr', V: 200, R: 3, L: 25.48, C: 796, f: 50 }, q = lcrOf(p); near(q.Z, 5, 5e-3); near(q.phi * 180 / Math.PI, 53.1, 1e-2); const r = lcrOf(p, q.f0); near(r.Z, 3, 1e-6); near(lcrOf({ ...p, kind: 'c' }).phi, -Math.PI / 2);
  const t = transOf({ V: 2300, Np: 4000, Ns: 400, RL: 10, eff: 100 }); near(t.Vs, 230); near(t.Ip * 2300, t.Po);
});
test('light: Snell, critical angle, prism, telescope, bands join up', () => { near(snell(1, 1.5, 30), 19.47, 1e-3); assert.equal(snell(1.33, 1, 60), null); near(critical(2.42, 1), 24.4, 1e-2); near(minDev(60, 1.532).d, 40, 1e-2); const m = minDev(60, 1.5); near(prismOf(60, 1.5, m.i).d, m.d, 1e-6); assert.ok(prismOf(60, 1.5, m.i + 5).d > m.d); near(scopeOf({ kind: 'tel', fo: 144, fe: 6 }).m, 24); for (let i = 1; i < BANDS.length; i++) assert.equal(BANDS[i][1], BANDS[i - 1][2]); });
test('waves of light: fringes, one slit', () => { const p = { kind: 'two', lam: 600, d: 0.5, D: 1 }; near(fringe(p), 1.2); near(slitI(p, 1.2), 1); near(slitI(p, 0.6), 0, 1e-9); near(slitI({ ...p, kind: 'one' }, 1.2), 0, 1e-9); });
test('photoelectric, alpha, Bohr, nuclei', () => {
  const q = photo({ metal: 'na', lam: 350, I: 60 }), dim = photo({ metal: 'na', lam: 350, I: 30 }); near(q.V0, 0.792, 1e-2); assert.equal(q.V0, dim.V0); near(q.sat, 2 * dim.sat); assert.equal(q.i(-q.V0), 0); assert.equal(photo({ metal: 'zn', lam: 500, I: 100 }).sat, 0);
  near(alphaOf({ Z: 79, E: 7.7, b: 0 }).d, 29.5, 1e-2); assert.equal(alphaOf({ Z: 79, E: 5.5, b: 0 }).th, 180); near(bohrE(1), -13.6, 1e-3); near(bohrL(3, 2), 656, 2e-3); near(bohrL(2, 1), 121.5, 2e-3);
  assert.equal(NUC.reduce((a, b) => (b[3] > a[3] ? b : a))[0], '⁵⁶Fe'); for (const x of NUC) assert.ok(x[1] < x[2]);
});
test('semiconductors: hotter means more carriers; a diode blocks one way', () => { near(carriers({ kind: 'si', T: 300 }), 1.5e16, 1e-3); assert.ok(carriers({ kind: 'si', T: 400 }) > 100 * carriers({ kind: 'si', T: 300 })); const d = { kind: 'si', Vbr: 6 }; near(diodeI(d, 0.7), 10, 1e-3); assert.ok(Math.abs(diodeI(d, -4)) < 0.01 && diodeI(d, -7) < -10); assert.equal(rectOf({ kind: 'half', V0: 10 }, -1), 0); near(rectOf({ kind: 'full', V0: 10 }, -Math.PI / 2), 9.3); });
test('lesson equations use only commands that are known to typeset', () => {
  const ok = new Set('Delta Phi alpha approx beta cdot chi cos delta eta frac gamma ge hat int lambda ldots le left lim ln mu nu oint omega overline phi pi pm propto qquad quad rho right sigma sin sqrt sum tan tau text tfrac theta times to varepsilon vec'.split(' ')); // checked by eye; an unknown one shows in red on the board
  for (const t of Object.keys(EQ)) for (const [, m] of t.matchAll(/\\([A-Za-z]+)/g)) assert.ok(ok.has(m), `\\${m} in ${t}`);
});
test('free-body diagrams: forces add up to m a in every situation', () => {
  const p = { m: 5, angle: 30, mu: 0.4, F: 30, acc: 2, count: 3, own: [[30, 0], [-20, 25], [0, -35]] }, of = (q) => bodyForces({ ...p, ...q });
  near(of({ kind: 'slope' }).a, 9.8 * (0.5 - 0.4 * Math.cos(Math.PI / 6)), 1e-6); near(of({ kind: 'slope', mu: 0.8 }).a, 0, 1e-9);
  near(of({ kind: 'hang' }).a, 0, 1e-9); near(Math.hypot(...of({ kind: 'hang' }).l[1].slice(2)), 49, 1e-6);
  near(of({ kind: 'lift' }).a, 2, 1e-9); near(of({ kind: 'lift', acc: -9.8 }).l[1][3], 0, 1e-9);
  near(of({ kind: 'wall' }).a, 9.8 - (0.4 * 30) / 5, 1e-9); near(of({ kind: 'wall', F: 200 }).a, 0, 1e-9);
  near(of({ kind: 'rope', angle: 0 }).a, (30 - 0.4 * 49) / 5, 1e-9); near(of({ kind: 'rope', F: 10, angle: 0 }).a, 0, 1e-9);
  const r = of({ kind: 'rope' }), N = 49 - 15; near(r.a, (30 * Math.cos(Math.PI / 6) - 0.4 * N) / 5, 1e-9); assert.deepEqual(of({ kind: 'own' }).net, [10, -10]);
});
test('centre of mass and moment of inertia', () => {
  const q = centre({ count: 2, pts: [[-3, 1, 2], [3, 1, 4], [9, 9, 9]] }); near(q.x, 1); near(q.y, 1);
  near(inertiaOf({ kind: 'rod', M: 3, R: 2, d: 1 }).I, 4, 1e-9); near(inertiaOf({ kind: 'disc', axis: 'centre', M: 2, R: 0.5, d: 0.5 }).I, 0.75, 1e-9); near(inertiaOf({ kind: 'ring', axis: 'diam', M: 2, R: 1, d: 0 }).I, 1, 1e-9); near(inertiaOf({ kind: 'ball', axis: 'diam', M: 5, R: 1, d: 0 }).I, 2, 1e-9);
});
test('Kirchhoff: two batteries, one loop, parallel, and drawings it cannot use', () => {
  const S = (id) => SAMPLES.find((s) => s.id === id).build(), k = kirchhoff(S('two-batteries')), w = working(k);
  assert.equal(k.branches.length, 3); assert.equal(k.loops.length, 2); assert.equal(k.junctions.length, 2); assert.deepEqual(k.I.map((v) => +v.toFixed(6)).sort(), [1, 2, 3]);
  const eqs = w.map((r) => r[1]); assert.equal(w.length, 5); assert.ok(eqs[2].includes('15') && eqs[2].endsWith('= 0') && eqs[3].includes('11'), eqs.join(' | '));
  for (const [i, c] of k.loops.entries()) near(c.reduce((s, q) => { const b = k.branches[q.b]; return s + q.dir * (b.E - k.way[q.b] * k.I[q.b] * b.R); }, 0), 0, 1e-9, i);
  const objs = S('two-batteries'), a = kirchhoff(objs), b = kirchhoff(objs, [a.branches[0].key]); near(b.I[0], -a.I[0], 1e-9); assert.ok(b.I[1] > 0);
  const one = S('series').map((o) => (o.kind === 'switch' ? { ...o, params: { closed: true } } : o)), q = kirchhoff(one); assert.equal(q.loops.length, 1); near(q.I[0], 0.15, 1e-9); assert.equal(working(q)[1][1].match(/I/g).length, 2);
  const par = kirchhoff(S('parallel').map((o) => (o.kind === 'switch' ? { ...o, params: { closed: true } } : o))); assert.equal(par.branches.length, 3); near(Math.max(...par.I), 0.6, 1e-9);
  assert.match(kirchhoff(S('series')).error, /complete loop/); assert.match(kirchhoff([]).error, /Draw/); assert.ok(kirchhoff(S('two-batteries').filter((o) => o.type !== 'wire')).error);
  // every arrow lies on a wire of its own branch, and points along the real current of the solver
  assert.ok(k.arrows.every((x) => !x.by && Math.abs(Math.hypot(x.ux, x.uy) - 1) < 1e-9));
  // a bridge, unbalanced: three loops, and the same currents as Simulate gives
  const g = build({ parts: [['P', 'resistor', 100, 100, 250, 20, 10], ['Q', 'resistor', 300, 20, 450, 100, 20], ['R', 'resistor', 100, 140, 250, 240, 30], ['S', 'resistor', 300, 240, 450, 140, 40], ['G', 'resistor', 275, 60, 275, 200, 5], ['B', 'battery', 200, 400, 350, 400, 9]].map(([id, kind, ax, ay, bx, by, value]) => ({ id, kind, ax, ay, bx, by, value: String(value) })), nets: [['P.a', 'R.a', 'B.a'], ['P.b', 'Q.a', 'G.a'], ['R.b', 'S.a', 'G.b'], ['Q.b', 'S.b', 'B.b']] }).objects;
  const z = kirchhoff(g), sol = solve(extractNetlist(g)); assert.equal(z.branches.length, 6); assert.equal(z.loops.length, 3); assert.equal(working(z).length, 8);
  z.branches.forEach((x, i) => near(Math.abs(sol.parts[x.parts[0].e.id].I), Math.abs(z.I[i]), 2e-2));
});
test('errors: the rule against the worst cases, and sensible rounding', () => {
  const p = { A: 10, dA: 0.2, B: 5, dB: 0.1, k: 2 }; near(combine({ ...p, op: 'sum' }).dZ, 0.3); near(combine({ ...p, op: 'diff' }).hi, 5.3); near(combine({ ...p, op: 'prod' }).dZ, 2); near(combine({ ...p, op: 'pow' }).dZ, 4);
  for (const op of ['prod', 'ratio', 'pow']) { const q = combine({ ...p, op }); near(q.dZ, (q.hi - q.lo) / 2, 1e-3 * Math.abs(q.Z)); }
  assert.deepEqual(tidy(50, 2), ['50', '2']); assert.deepEqual(tidy(12.3456, 0.0312), ['12.35', '0.03']); assert.deepEqual(tidy(1234, 96), ['1200', '100']); assert.deepEqual(tidy(3, 0), ['3', '0']);
});
test('significant figures and rounding', () => {
  for (const [t, c] of [['2.308', 4], ['0.00230', 3], ['4500', 2], ['60.00', 4], ['1.60 × 10⁻¹⁹', 3], ['237.8', 4]]) assert.equal(figures(t).count, c, t);
  assert.equal(roundTo('237.8', 2), '2.4 × 10²'); assert.equal(roundTo('237.8', 3), '238'); assert.equal(roundTo('0.00236', 2), '0.0024'); assert.equal(roundTo('1.67 × 10⁻⁷', 2), '1.7 × 10⁻⁷'); assert.equal(roundTo('2.308', 1), '2');
  for (let seed = 1; seed < 300; seed++) for (const t of SIMS.sigfig.list({ seed })) { const f = figures(t); assert.ok(f.count >= 2 && f.count <= 5, t); assert.ok(!/NaN|undefined/.test(roundTo(t, 2) + f.why)); }
});
test('dimensions: the wrong formulas, and only those, do not balance', () => { for (const k of FORMULAS) assert.equal(balanced(k), !k.startsWith('bad'), k); assert.equal(dimText({ M: 1, L: -1, T: -2 }), 'M L⁻¹ T⁻²'); assert.equal(dimText({}), 'no dimensions'); });
test('resistors and capacitors: joined in steps, and what each part gets', () => {
  const p = { kind: 'R', net: 'mix', v1: 2, v2: 6, v3: 1, v4: 2, V: 12 }, q = reduce(p); near(q.total, 4); assert.equal(q.lines.length, 5); near(q.each[1][1], 3); near(q.each[1][0] + q.each[2][0], 12); near(q.each[2][1] + q.each[3][1], 3);
  const c = reduce({ ...p, kind: 'C', net: 's3', v1: 2, v2: 3, v3: 6 }); near(c.total, 1); near(c.each[1][1], 12); near(c.each[1][0] + c.each[2][0] + c.each[3][0], 12); near(reduce({ ...p, kind: 'C', net: 'p3', v1: 2, v2: 3, v3: 6 }).total, 11); near(reduce({ ...p, net: 'ps', v1: 2, v2: 4, v3: 3 }).total, 2);
});
test('glass slab and apparent depth', () => { near(slabOf({ i: 0, t: 5, m: 'glass' }).d, 0); near(slabOf({ i: 60, t: 10, m: 'glass' }).d, 5.126, 1e-2); near(slabOf({ i: 0, t: 12, m: 'water' }).seen, 9.02, 1e-2); });
