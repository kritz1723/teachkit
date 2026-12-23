import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tidy } from '../js/modules/whiteboard/tidy.js';

// a repeatable wobble, like a hand
const wob = (i, a) => a * (Math.sin(i * 1.7) + Math.sin(i * 0.6 + 1)) / 2;
const ink = (n, f, a = 3) => Array.from({ length: n + 1 }, (_, i) => { const [x, y] = f(i / n); return [x + wob(i, a), y + wob(i + 9, a), 0.5]; }).flat();
const along = (P) => (t) => { const s = Math.min(P.length - 2, Math.floor(t * (P.length - 1))), u = t * (P.length - 1) - s; return [P[s][0] + (P[s + 1][0] - P[s][0]) * u, P[s][1] + (P[s + 1][1] - P[s][1]) * u]; };

test('rough line; nearly level becomes level', () => {
  const o = tidy(ink(40, (t) => [t * 300, t * 8]));
  assert.equal(o.kind, 'line'); assert.equal(o.y1, o.y2);
  assert.equal(tidy(ink(40, (t) => [t * 200, t * 150])).kind, 'line');
});
test('rough circle and oval', () => {
  const c = tidy(ink(60, (t) => [100 * Math.cos(t * 6.4), 95 * Math.sin(t * 6.4)]));
  assert.equal(c.kind, 'ellipse'); assert.equal(c.w, c.h);
  const e = tidy(ink(60, (t) => [200 * Math.cos(t * 6.1 + 2), 80 * Math.sin(t * 6.1 + 2)]));
  assert.equal(e.kind, 'ellipse'); assert.ok(e.w > e.h * 2);
});
test('rough box', () => {
  const o = tidy(ink(80, along([[0, 0], [260, 4], [256, 120], [3, 124], [2, 6]])));
  assert.equal(o.kind, 'rect'); assert.ok(Math.abs(o.w - 260) < 12);
});
test('writing, waves, triangles, open curves and dots stay ink', () => {
  assert.equal(tidy(ink(60, (t) => [t * 300, 40 * Math.sin(t * 12)])), null);
  assert.equal(tidy(ink(60, (t) => [100 * Math.cos(t * 3.1), 100 * Math.sin(t * 3.1)])), null);
  assert.equal(tidy(ink(60, along([[0, 100], [60, 0], [120, 100], [0, 100]]))), null);
  assert.equal(tidy(ink(80, (t) => [60 * Math.cos(t * 13), 60 * Math.sin(t * 13)])), null);
  assert.equal(tidy([0, 0, 0.5, 1, 1, 0.5, 2, 1, 0.5]), null);
});
