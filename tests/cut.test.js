import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inCut, rubNear, rubOf, splitLine, splitStroke, withCuts } from '../js/core/cut.js';

const ink = { type: 'stroke', kind: 'pen', w: 2, pts: [0, 0, 0.5, 100, 0, 0.5] };
test('rubbing across the middle of ink leaves two pieces', () => {
  const l = splitStroke(ink, [[10, 50, -20, 50, 20]]);
  assert.equal(l.length, 2);
  assert.ok(Math.abs(l[0].at(-3) - 39.4) < 2 && Math.abs(l[1][0] - 60.6) < 2);
  assert.deepEqual([l[0][0], l[1].at(-3)], [0, 100]);
});
test('a rub that misses changes nothing; one over everything leaves nothing', () => {
  assert.equal(splitStroke(ink, [[10, 50, 40]]), null);
  assert.deepEqual(splitStroke(ink, [[10, 0, 0, 100, 0]]), []);
  assert.deepEqual(splitStroke({ ...ink, pts: [5, 5, 0.5] }, [[10, 0, 0]]), []);
});
test('an arrow keeps its head on the end piece only', () => {
  const [a, b] = splitLine({ type: 'shape', kind: 'arrow', x1: 0, y1: 0, x2: 100, y2: 0, w: 2 }, [[10, 50, 0]]);
  assert.equal(a.kind, 'line'); assert.equal(b.heads, 'end'); assert.equal(b.x2, 100);
});
test('pieces of a bent line stay on the curve', () => {
  const o = { kind: 'line', x1: 0, y1: 0, cx: 50, cy: 100, x2: 100, y2: 0, w: 2 }, [a] = splitLine(o, [[10, 50, 50]]);
  const t = 0.5, q = (p) => (1 - t) ** 2 * p[0] + 2 * t * (1 - t) * p[1] + t * t * p[2];
  const x = q([a.x1, a.cx, a.x2]), y = q([a.y1, a.cy, a.y2]), u = x / 100;
  assert.ok(Math.abs(y - 200 * u * (1 - u)) < 0.1);
});
test('rubs move, grow and turn with what they were made on', () => {
  const box = { translate: (o, dx) => ({ x: o.x + dx }), scale: () => ({}), rotate: () => ({}), hitTest: () => true, render() {} }, t = withCuts(box), o = { x: 0, cut: [[5, 10, 0]] };
  assert.deepEqual(t.translate(o, 3, 4), { x: 3, cut: [[5, 13, 4]] });
  assert.deepEqual(t.scale(o, 2, 2, 0, 0).cut, [[10, 20, 0]]);
  assert.deepEqual(t.rotate(o, Math.PI / 2, 0, 0).cut, [[5, 0, 10]]);
  assert.equal(t.hitTest(o, 11, 0), false); assert.equal(t.hitTest(o, 30, 0), true);
  assert.equal('cut' in t.translate({ x: 0 }, 1, 1), false);
});
test('only the near part of a rub is kept', () => {
  const r = rubOf(5, [[0, 0], [0, 100], [200, 100], [200, 0]]);
  assert.deepEqual(rubNear(r, { x0: 190, y0: 20, x1: 210, y1: 40 }), [[5, 200, 100, 200, 0]]);
  assert.ok(inCut([r], 3, 50) && !inCut([r], 50, 50));
});
