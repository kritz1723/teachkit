import { FRACTIONS, answer, simple, pair } from '../js/modules/maths/fractions.js';
import { WORKED, readSides, sum, surd, frac } from '../js/modules/maths/worked.js';
import { exact, radians, solve, TRIG } from '../js/modules/maths/trig.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { triangle, triangleName, wholeAngles, circles, dist, angleAt, foot, BUILDS } from '../js/modules/maths/geo.js';
import { readData, summary, bins, bestFit, CHANCE, roll } from '../js/modules/maths/stats.js';
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);
test('triangle facts', () => {
  const t = triangle([0, 0], [4, 0], [0, 3]); near(t.area, 6); near(t.r, 1); near(t.R, 2.5); near(dist(t.H, [0, 0]), 0); near(dist(t.O, [2, 1.5]), 0); near(dist(t.I, [1, 1]), 0); assert.match(triangleName(t), /Scalene, right/);
  const A = [13, 200], B = [300, 170], C = [90, 40], u = triangle(A, B, C); for (const q of [A, B, C]) near(dist(u.O, q), u.R, 1e-6); for (const [p, q] of [[A, B], [B, C], [A, C]]) near(dist(u.I, foot(u.I, p, q)), u.r, 1e-6); near(dist(u.G, [(u.H[0] + 2 * u.O[0]) / 3, (u.H[1] + 2 * u.O[1]) / 3]), 0, 1e-6); // Euler line
  assert.equal(triangle([0, 0], [1, 0], [2, 0]).flat, true); assert.equal(wholeAngles([59.5, 60.4, 60.1]).reduce((a, b) => a + b), 180); assert.deepEqual(wholeAngles([33.34, 33.33, 33.33]), [34, 33, 33]);
});
test('every construction is true, wherever the points are', () => {
  for (const P of [[[180, 160], [380, 160], [270, 60]], [[120, 250], [300, 90], [420, 260]], [[400, 100], [150, 200], [200, 40]]]) {
    const [A, B, C] = P, last = (k) => BUILDS[k][2](P).steps, dots = (k) => Object.fromEntries(last(k).flatMap((s) => s.dots || []).map(([p, n]) => [n, p]));
    let d = dots('perp'); near(dist(d.P, A), dist(d.P, B)); near(angleAt(d.M, A, d.P), 90, 1e-4); d = dots('half'); near(angleAt(A, B, d.F), angleAt(A, C, d.F), 1e-4); near(angleAt(A, B, d.F) * 2, angleAt(A, B, C), 1e-4);
    d = dots('drop'); near(angleAt(d.M, A, C), 90, 1e-4); near(dist(foot(d.F, C, d.M), d.F), 0, 1e-4); d = dots('sixty'); near(dist(d.C, A), dist(A, B)); near(dist(d.C, B), dist(A, B)); d = dots('para'); near((d.D[0] - C[0]) * (B[1] - A[1]) - (d.D[1] - C[1]) * (B[0] - A[0]), 0, 1e-6); near(dist(C, d.D), dist(A, B)); near(dist(B, d.D), dist(A, C));
  }
  assert.equal(circles([0, 0], 1, [5, 0], 1), null);
});
test('reading data', () => {
  assert.deepEqual(readData('Football 12, Ice hockey: 5'), { kind: 'named', named: [['Football', 12], ['Ice hockey', 5]] }); assert.deepEqual(readData('3, 5\n−2').values, [3, 5, -2]); assert.deepEqual(readData('3 5 8').values, [3, 5, 8]); assert.deepEqual(readData('(1, 2)').values, [1, 2]); assert.deepEqual(readData('1 2, 2 4.5').pairs, [[1, 2], [2, 4.5]]);
  for (const s of ['', 'Football', 'Football 12, 5']) assert.ok(readData(s).error, s);
});
test('averages', () => {
  const s = summary([3, 5, 5, 6, 7, 7, 7, 8, 9, 12]); near(s.mean, 6.9); near(s.median, 7); assert.deepEqual(s.mode, [7]); near(s.q1, 5); near(s.q3, 8); near(s.sd, 2.3431, 1e-3); assert.deepEqual(summary([1, 2, 3]).mode, []); assert.deepEqual(summary([1, 1, 2, 2, 3]).mode, [1, 2]); near(summary([1, 2, 3, 4, 5]).q1, 1.5); near(summary([4]).median, 4);
  assert.deepEqual(bins([1, 2, 2, 5, 10], 5), { lo: 0, out: [3, 1, 1] }); const f = bestFit([[1, 3], [2, 5], [3, 7]]); near(f.m, 2); near(f.c, 1); near(f.r, 1); assert.equal(bestFit([[1, 1], [1, 2]]), null);
});
test('chance adds up and matches', () => {
  const p = { a: 1, b: 2, c: 0, d: 1 }; for (const [, f] of Object.values(CHANCE)) { const l = f(p); near(l.reduce((a, q) => a + q[1], 0), 1); let i = 0; const c = l.map(() => 0); for (; i < 20000; i++) c[roll(l, () => (i + 0.5) / 20000)]++; l.forEach((q, k) => near(c[k] / 20000, q[1], 1e-3)); }
});
test('unit circle: exact values agree with the real ones', () => {
  const num = (s) => { const g = s.replace('−', '-').replace(/√(\d)/g, (_, d) => Math.sqrt(+d)), [a, b] = g.split('/'); return +a / (b ? +b : 1); };
  for (let d = 0; d <= 360; d++) for (const f of ['sin', 'cos', 'tan']) { const e = exact(f, d); if (e === null) continue; if (e === '') { assert.ok(f === 'tan' && d % 180 === 90); continue; } assert.ok(Math.abs(num(e) - Math[f]((d * Math.PI) / 180)) < 1e-9, `${f} ${d} ${e}`); }
  assert.equal(exact('sin', 20), null); assert.equal(radians(120), '2π/3'); assert.equal(radians(180), 'π'); assert.equal(radians(360), '2π'); assert.equal(radians(1), 'π/180');
});
test('heights and distances', () => {
  const near = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} not ${b}`), r = Math.sqrt(3);
  near(solve({ kind: 'up', d: 28.5, a: 45, e: 1.5 }).h, 30); near(solve({ kind: 'down', h: 75, a: 30 }).d, 75 * r); near(solve({ kind: 'two', w: 20, a: 30, b: 60 }).h, 10 * r); near(solve({ kind: 'two', w: 20, a: 30, b: 60 }).d, 10); near(solve({ kind: 'flag', f: 5, a: 30, b: 60 }).h, 2.5); near(solve({ kind: 'sun', h: 10 * r, s: 10 }).a, 60);
  const p0 = TRIG.heights.params; for (const kind of ['up', 'down', 'two', 'flag', 'sun']) for (let a = 10; a <= 65; a += 5) for (const b of [15, 40, 75]) { const p = { ...p0, kind, a, b }; Object.assign(p, TRIG.heights.fix(p, 'a')); if (kind === 'two' || kind === 'flag') assert.ok(p.b >= p.a + 5); for (const [w, e] of TRIG.heights.lines(p)) assert.ok(!/NaN|undefined|Infinity|--/.test(w + e), w + e); }
});
test('fraction bars: every answer is right, in whole pieces', () => {
  for (const op of ['compare', 'same', 'add', 'sub', 'mul', 'div']) for (let b = 1; b <= 12; b++) for (let d = 1; d <= 12; d++) for (const [a0, c0] of [[1, 1], [b, 1], [12, 12], [5, 3]]) {
    const p = { op, a: a0, b, c: c0, d, k: 3 }; Object.assign(p, FRACTIONS.bars.fix(p)); const { L, x, y, r } = answer(p), [[a, B], [c, D]] = pair(p); assert.ok([L, x, y].every(Number.isInteger));
    const want = { add: a / B + c / D, sub: a / B - c / D, mul: (a * c) / (B * D), div: a / B / (c / D), same: a / B }[op]; if (want !== undefined) assert.ok(Math.abs((op === 'same' ? p.a / p.b : want) - r[0] / r[1]) < 1e-9 && r[0] >= 0, JSON.stringify(p));
    for (const l of FRACTIONS.bars.lines(p)) assert.ok(!/NaN|undefined/.test(l.join()), l.join());
  }
  assert.equal(simple(17, 12), '1\u2009{5/12}'); assert.equal(simple(8, 4), '2'); assert.equal(simple(6, 8), '{3/4}'); assert.equal(simple(0, 5), '0');
});
test('worked steps: many sets of numbers, the same number of lines, nothing broken', () => {
  for (const [k, q] of Object.entries(WORKED)) { const n = q.of(1).steps.length, seen = new Set(); for (let seed = 1; seed <= 400; seed++) { const v = q.of(seed), all = v.ask.join(' ') + v.steps.flat().join(' '); seen.add(v.ask.join()); assert.equal(v.steps.length, n, k); assert.ok(v.ask.length <= 4, k); assert.ok(!/NaN|undefined|Infinity|\+ -|- -|--/.test(all), `${k} ${seed}: ${all}`); } assert.ok(seen.size > 25, `${k} ${seen.size}`); }
});
const close = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-6, `${m}: ${a} not ${b}`);
test('worked steps: answers put back into the question', () => {
  const eq = (t) => { const [l, r] = readSides(t); return (x) => l[0] + l[1] * x + l[2] * x * x - r[0] - r[1] * x - r[2] * x * x; }, tail = (k, s, own) => WORKED[k].of(s, own).steps.at(-1)[1], nums = (t) => (t.match(/-?\d+(\.\d+)?/g) || []).map(Number);
  for (let s = 1; s <= 200; s++) {
    const ask = (k) => WORKED[k].of(s).ask.join(' ').replaceAll('\u00a0', ' '), q = (k) => ask(k).match(/Solve (.*? = \S+(?: ?[x+−] ?\S+)*?)( with| by|\.)/)[1];
    close(eq(ask('wk_linear').match(/Solve (.*)\.$/)[1])(nums(tail('wk_linear', s))[0]), 0, 'linear ' + s);
    for (const x of nums(tail('wk_factor', s))) close(eq(q('wk_factor'))(x), 0, 'factor ' + s);
    for (const x of nums(tail('wk_formula', s)).slice(-2)) assert.ok(Math.abs(eq(q('wk_formula'))(x)) < 0.05, 'formula ' + s);
    const [x, y] = nums(tail('wk_pair', s)), g = [...ask('wk_pair').replaceAll('−', '-').matchAll(/(-?\d*)x ([+-]) (\d*)y = (-?\d+)/g)]; assert.equal(g.length, 2); for (const m of g) close((m[1] === '' ? 1 : m[1] === '-' ? -1 : +m[1]) * x + (m[2] === '-' ? -1 : 1) * (+m[3] || 1) * y, +m[4], 'pair ' + s);
  }
  assert.match(tail('wk_linear', 1, '3x = 1'), /frac\{1\}\{3\}/); assert.match(tail('wk_linear', 1, '2(x − 3) = x/2 + 6'), /x = 8$/); assert.match(tail('wk_formula', 1, 'x² + x + 1 = 0'), /no real roots/); assert.match(tail('wk_formula', 1, '2x² − 3x = 5'), /2\.5.*-1$/); assert.match(tail('wk_formula', 1, 'x^2 = 4x - 4'), /x = 2$/);
  for (const [k, t] of [['wk_linear', 'x + 1'], ['wk_linear', 'x² = 4'], ['wk_linear', '2x = 2x + 1'], ['wk_linear', 'a x = 3'], ['wk_formula', '2x = 3'], ['wk_formula', 'x³ = 1'], ['wk_linear', '=']]) { const row = WORKED[k].controls({ seed: 1, own: t }).find((r) => r.k === 'own'); assert.ok(row.error.length > 8, t); assert.deepEqual(WORKED[k].of(1, t).steps, WORKED[k].of(1).steps); }
  assert.equal(sum([[1, 'x'], [-1, 'y'], [0, 'z'], [3, '']]), 'x - y + 3'); assert.equal(surd(72), '6\\sqrt{2}'); assert.equal(surd(49), '7'); assert.equal(frac(-6, 4), '-\\frac{3}{2}');
});
