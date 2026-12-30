import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rdp, distToSeg, widthAt, resample, boundsOf, roundPts, steady } from '../js/core/geom.js';

test('rdp collapses a straight line to its ends', () => {
  const pts = [];
  for (let i = 0; i <= 100; i++) pts.push(i, 2 * i, 0.5);
  assert.deepEqual(rdp(pts, 0.5), [0, 0, 0.5, 100, 200, 0.5]);
});

test('rdp keeps a corner', () => {
  const pts = [0, 0, .5, 5, 0, .5, 10, 0, .5, 10, 5, .5, 10, 10, .5];
  assert.deepEqual(rdp(pts, 0.5), [0, 0, .5, 10, 0, .5, 10, 10, .5]);
});

test('rdp keeps pressure changes when pScale > 0', () => {
  const pts = [0, 0, 0.1, 50, 0, 0.9, 100, 0, 0.1];
  assert.equal(rdp(pts, 0.5, 0).length, 6);
  assert.equal(rdp(pts, 0.5, 4).length, 9);
});

test('distToSeg', () => {
  assert.equal(distToSeg(5, 5, 0, 0, 10, 0), 5);
  assert.equal(distToSeg(-3, 4, 0, 0, 10, 0), 5);
  assert.equal(distToSeg(1, 1, 0, 0, 0, 0), Math.SQRT2);
});

test('widthAt: half pressure gives the nominal width', () => {
  assert.equal(widthAt(4, 0.5), 4);
  assert.ok(widthAt(4, 1) > widthAt(4, 0.2));
});

test('resample keeps both ends', () => {
  const r = resample([0, 0, 0.2, 10, 0, 0.4, 20, 5, 0.6], 1);
  assert.deepEqual(r[0], [0, 0, 0.2]);
  assert.deepEqual(r.at(-1), [20, 5, 0.6]);
  assert.ok(r.length > 20);
});

test('boundsOf and roundPts', () => {
  assert.deepEqual(boundsOf([1, 2, 0, 5, -3, 0], 1), { x0: 0, y0: -4, x1: 6, y1: 3 });
  assert.deepEqual(roundPts([1.23456, 2.005]), [1.23, 2.01]);
});

test('steady: whole-pixel steps from a tablet become a smooth curve, ends stay put', () => {
  const pts = []; for (let i = 0; i <= 500; i++) { const a = (i / 500) * Math.PI * 2, x = Math.round(100 + 30 * Math.cos(a)), y = Math.round(100 + 30 * Math.sin(a)), n = pts.length; if (!n || pts[n - 3] !== x || pts[n - 2] !== y) pts.push(x, y, 0.5); }
  const turning = (p) => { let s = 0; for (let i = 3; i + 5 < p.length; i += 3) { let d = Math.abs(Math.atan2(p[i + 4] - p[i + 1], p[i + 3] - p[i]) - Math.atan2(p[i + 1] - p[i - 2], p[i] - p[i - 3])); if (d > Math.PI) d = 2 * Math.PI - d; s += d; } return s / (2 * Math.PI); };
  const out = steady(pts, 2.5, 1);
  assert.ok(turning(pts) > 4 && turning(out) < 1.4, `${turning(pts)} ${turning(out)}`);
  assert.deepEqual([out[0], out[1], ...out.slice(-3, -1)], [130, 100, 130, 100]);
  for (let i = 0; i < out.length; i += 3) assert.ok(Math.abs(Math.hypot(out[i] - 100, out[i + 1] - 100) - 30) < 1);
});
