import test from 'node:test';
import assert from 'node:assert/strict';
import { flatten, lengthOf, firstPart, timing } from '../js/modules/classroom/sketch.js';
const near = (a, b, e = 0.01) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);

test('paths become plain lines of the right length', () => {
  near(lengthOf(flatten([['moveTo', [0, 0]], ['lineTo', [3, 4]], ['lineTo', [3, 0]], ['closePath', []]])), 12);
  near(lengthOf(flatten([['rect', [1, 1, 10, 5]]])), 30);
  near(lengthOf(flatten([['arc', [0, 0, 10, 0, Math.PI * 2]]])), Math.PI * 20, 0.2);
  near(lengthOf(flatten([['arc', [0, 0, 10, 0, Math.PI / 2, true]]])), Math.PI * 15, 0.2);
  near(lengthOf(flatten([['ellipse', [0, 0, 10, 10, 1, 0, Math.PI]]])), Math.PI * 10, 0.2);
  near(lengthOf(flatten([['moveTo', [0, 0]], ['quadraticCurveTo', [5, 0, 10, 0]], ['bezierCurveTo', [12, 0, 18, 0, 20, 0]]])), 20);
  assert.equal(flatten([['moveTo', [0, 0]], ['lineTo', [1, 0]], ['moveTo', [5, 5]], ['lineTo', [6, 5]]]).length, 2);
});
test('the first part of a path stops at that part of its length', () => {
  const p = [[0, 0, 10, 0], [0, 5, 30, 5]];
  assert.deepEqual(firstPart(p, 0.125), [[0, 0, 5, 0]]); assert.deepEqual(firstPart(p, 0.5), [[0, 0, 10, 0], [0, 5, 10, 5]]); near(lengthOf(firstPart(p, 1)), 40);
});
test('steps: outline before colour, long drawings kept to half a minute, the last step is the end', () => {
  const on = {}, op = (k, len, look = 'a', at = [0, 0], more = {}) => ({ k, len, chars: 0, look, at, on: null, ...more });
  const a = timing([op('fill', 100, 'a', [0, 0], { on }), op('stroke', 420, 'a', [0, 0], { on }), op('stroke', 420, 'b')]);
  assert.ok(a.pairs.has(0)); assert.equal(a.ends[0], 0); assert.deepEqual(a.stops, [1, 2]); assert.equal(a.d, 2);
  const b = timing(Array.from({ length: 500 }, (_, i) => op('stroke', 400, i % 9 ? 'a' : 'b'))); near(b.d, 32); near(b.stops.at(-1), b.d); assert.ok(b.stops.every((s, i) => !i || s > b.stops[i - 1]));
  assert.ok(timing([op('stroke', 420, '#e5e7eb')]).d < 0.3); assert.ok(timing([]).d > 0);
});
