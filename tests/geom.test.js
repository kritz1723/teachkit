import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rdp, distToSeg, widthAt, resample, boundsOf, roundPts } from '../js/core/geom.js';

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
