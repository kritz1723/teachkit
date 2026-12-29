import test from 'node:test';
import assert from 'node:assert/strict';
import { parseEquation } from '../js/modules/graphs/expr.js';
import { readPoints, togglePoint, tableXs, MOST } from '../js/modules/graphs/points.js';
import { sample, zeros, contour, niceStep, show } from '../js/modules/graphs/curves.js';
const at = (s, x, p = {}) => parseEquation(s).f({ x, ...p }), near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-9, `${m}: ${a} not ${b}`);

test('reads maths the way people type it', () => {
  for (const [s, x, want, p] of [
    ['y = x² − 3', 4, 13], ['y=-x^2', 3, -9], ['2x(x+1)', 3, 24], ['f(x) = 1/2x', 4, 2], ['1/(2x)', 4, 0.125], ['2^-x', 2, 0.25], ['2^3^2', 0, 512],
    ['y = a sin(bx)', 1, 2 * Math.sin(3), { a: 2, b: 3 }], ['sin 2x', 1, Math.sin(2)], ['sin x cos x', 1, Math.sin(1) * Math.cos(1)], ['sin²x', 1, Math.sin(1) ** 2], ['sin^2(x) + cos^2(x)', 0.7, 1], ['sin^-1(x)', 0.5, Math.PI / 6], ['arctan x', 1, Math.PI / 4],
    ['|x - 2| + 1', -1, 4], ['2|x|', -3, 6], ['|x||x|', -3, 9], ['√x', 9, 3], ['√(x+7)', 9, 4], ['e^x', 1, Math.E], ['2πx', 1, 2 * Math.PI], ['ln x', Math.E, 1], ['log(100)x', 1, 2], ['x^(1/3)', -8, -2], ['x^(2/3)', -8, 4], ['3 × 4 ÷ 2 x', 1, 6], ['-3^2', 0, -9], ['x - -1', 1, 2], ['mx + c', 2, 7, { m: 3, c: 1 }], ['5', 1, 5], ['sin -x', 1, -Math.sin(1)],
  ]) near(at(s, x, p), want, s);
  assert.deepEqual(parseEquation('y = a e^(-bx) + c').params, ['a', 'b', 'c']);
  near(parseEquation('sin(x)').f({ x: 30, deg: true }), 0.5, 'degrees'); near(parseEquation('asin(x)').f({ x: 0.5, deg: true }), 30, 'degrees back');
});
test('kinds and messages', () => {
  assert.equal(parseEquation('x = 2').kind, 'x'); assert.equal(parseEquation('x² + y² = 25').kind, 'both'); assert.equal(parseEquation('x = y²').kind, 'both'); assert.equal(parseEquation('2 = y').kind, 'both'); assert.equal(parseEquation('y = 2y + x').kind, 'both');
  for (const s of ['y = ', 'y = (x', 'y = x)', 'y = 2 +', 'sin', 'y < x', 'a = 2', 'x + y', 'y = x = 2', 'y = x $ 2', '* x', '|x']) assert.throws(() => parseEquation(s), (e) => e.message.length > 5, s);
  assert.throws(() => parseEquation('alert(1);'), /not understood/);
});
test('no line across a jump, but steep curves stay whole', () => {
  assert.equal(sample((x) => 1 / x, -5, 5, 401, 10).length, 2);
  assert.equal(sample((x) => 1 / x, -5, 5, 400, 10).length, 2);
  assert.equal(sample(Math.tan, -5, 5, 400, 10).length, 5);
  assert.equal(sample(Math.floor, -2.5, 2.5, 400, 2).length, 6);
  assert.equal(sample((x) => x ** 3, -10, 10, 400, 10).length, 1); assert.equal(sample((x) => Math.exp(5 * x), -10, 10, 400, 10).length, 1);
  const r = sample(Math.sqrt, -5, 5, 333, 10); assert.equal(r.length, 1); near(r[0][0][0], 0, 'starts at the edge');
});
test('roots and touching points', () => {
  const z = (f, a = -10, b = 10) => zeros(f, a, b).map((v) => +v.toFixed(6));
  assert.deepEqual(z((x) => x * x - 3), [-1.732051, 1.732051]); assert.deepEqual(z((x) => (x - 1.234) ** 2), [1.234]); assert.deepEqual(z((x) => x * x), [0]); assert.deepEqual(z((x) => x), [0]);
  assert.deepEqual(z((x) => 1 / x), []); assert.deepEqual(z((x) => x * x + 0.01), []); assert.deepEqual(z(() => 0), []); assert.deepEqual(z(Math.tan, -4, 4), [-3.141593, 0, 3.141593]); assert.deepEqual(z((x) => Math.abs(x - 2)), [2]); assert.deepEqual(z(Math.sqrt), [0]);
});
test('a circle is a closed ring at the right distance', () => {
  const s = contour((x, y) => x * x + y * y - 25, { x0: -10, x1: 10, y0: -10, y1: 10 }, 80, 80); assert.ok(s.length > 60);
  for (const q of s.flat()) assert.ok(Math.abs(Math.hypot(...q) - 5) < 0.01);
  const ends = new Map(); for (const q of s.flat()) { const k = q.map((v) => v.toFixed(6)).join(); ends.set(k, (ends.get(k) || 0) + 1); } assert.ok([...ends.values()].every((n) => n === 2));
});
test('ticks and labels', () => { assert.equal(niceStep(20, 10), 2); assert.equal(niceStep(1, 10), 0.1); assert.equal(show(-1.73205), '−1.732'); assert.equal(show(1e-17), '0'); });
test('points as people type them', () => {
  const p = (s) => readPoints(s).pts; assert.deepEqual(p('2, 5\n(−1, 3)\nA (0.5, 1/2)\n3 4'), [[2, 5, ''], [-1, 3, ''], [0.5, 0.5, 'A'], [3, 4, '']]);
  assert.deepEqual(p('A(1,2), B(3,4) and C(5,-6)'), [[1, 2, 'A'], [3, 4, 'B'], [5, -6, 'C']]); assert.deepEqual(p('A = (1, 2); 3,4'), [[1, 2, 'A'], [3, 4, '']]);
  assert.equal(readPoints('1, 2\nhello\n3, 4').bad, 'hello'); assert.equal(p('1, 2\nhello\n3, 4').length, 2); assert.equal(readPoints('1,').bad, '1,'); assert.equal(readPoints('1, 1/0').pts.length, 0); assert.deepEqual(readPoints(null), { pts: [], bad: '' });
  assert.equal(p(Array(500).fill('1, 2').join('\n')).length, MOST);
});
test('tapping adds a point and takes it away; the table never grows too wide', () => {
  const at = (x, y) => (q) => q[0] === x && q[1] === y, a = togglePoint('A (1, 2)', 3, -4, at(3, -4)); assert.equal(a, 'A (1, 2)\n3, -4'); assert.equal(togglePoint(a, 3, -4, at(3, -4)), 'A (1, 2)');
  assert.deepEqual(tableXs({ from: -1, to: 1, step: 0.5 }), [-1, -0.5, 0, 0.5, 1]); assert.equal(tableXs({ from: 0, to: 900, step: 1 }).length, 13); assert.deepEqual(tableXs({ from: 2, to: 2, step: 0 }), [2]);
});
