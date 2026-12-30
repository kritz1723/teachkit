import test from 'node:test';
import assert from 'node:assert/strict';
import { LETTERS, chart, greekType } from '../js/modules/whiteboard/greek.js';
test('Greek letters: all 24 in order, small matches capital, real Greek characters', () => {
  const small = 'αβγδεζηθικλμνξοπρστυφχψω'; assert.equal(LETTERS.map((l) => l[0]).join(''), small);
  for (const l of LETTERS) { assert.equal(l[0].toUpperCase(), l[1], l[2]); assert.ok(/^\p{Script=Greek}$/u.test(l[0]) && /^\p{Script=Greek}$/u.test(l[1]), l[2]); assert.ok(l[3] && l[4].length === 2 && l[7].length, l[2]); assert.equal(typeof l[6], 'function'); }
});
test('Greek chart: one group, plain data, a cover on each card for the quiz', () => {
  const a = chart(), q = chart({ cover: true }); assert.equal(a.length, 24); assert.equal(q.length, 48); assert.equal(new Set(q.map((o) => o.group)).size, 1); assert.deepEqual(JSON.parse(JSON.stringify(q)), q);
  const b = greekType.prepare(a[0]).bounds; assert.ok(b.x1 - b.x0 >= 250);
});
