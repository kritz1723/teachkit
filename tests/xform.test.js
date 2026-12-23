import { test } from 'node:test';
import assert from 'node:assert/strict';
import { turn, dragScale, scaleBox, rotateBox, boxBounds, inBox, scaleList, rotateList, normAng } from '../js/core/xform.js';

const near = (a, b, e = 0.02) => assert.ok(Math.abs(a - b) < e, `${a} vs ${b}`);
const B = { x0: 0, y0: 0, x1: 100, y1: 50 };

test('a quarter turn is clockwise on screen', () => { const [x, y] = turn(10, 0, 0, 0, Math.PI / 2); near(x, 0); near(y, 10); });

test('dragging a corner keeps the opposite corner fixed', () => {
  const s = dragScale(B, 'se', 200, 100, false);
  assert.deepEqual(s, { fx: 2, fy: 2, ax: 0, ay: 0 });
  const p = scaleBox({ x: 0, y: 0, w: 100, h: 50 }, 2, 2, 0, 0);
  assert.deepEqual(p, { x: 0, y: 0, w: 200, h: 100 });
  const q = dragScale(B, 'nw', 50, 25, false);
  assert.deepEqual(q, { fx: 0.5, fy: 0.5, ax: 100, ay: 50 });
});

test('sides stretch one way; uniform keeps the shape; nothing flips or vanishes', () => {
  assert.deepEqual(dragScale(B, 'e', 150, 999, false), { fx: 1.5, fy: 1, ax: 0, ay: 25 });
  const u = dragScale(B, 'se', 200, 50, true);
  assert.equal(u.fx, u.fy);
  const m = dragScale(B, 'se', -500, -500, false);
  assert.ok(m.fx > 0 && m.fy > 0);
});

test('turned boxes: bounds, hit test and full circle', () => {
  const o = { x: 0, y: 0, w: 100, h: 20, rot: Math.PI / 2 }, b = boxBounds(o);
  near(b.x0, 40); near(b.x1, 60); near(b.y0, -40); near(b.y1, 60);
  assert.ok(inBox(o, 50, 55)); assert.ok(!inBox(o, 95, 10));
  let r = { x: 0, y: 0, w: 100, h: 20 };
  for (let i = 0; i < 4; i++) r = { ...r, ...rotateBox(r, Math.PI / 2, 200, 200) };
  near(r.x, 0); near(r.y, 0); near(normAng(r.rot), 0);
});

test('point lists scale and turn, other numbers stay', () => {
  assert.deepEqual(scaleList([10, 10, 0.5, 20, 10, 0.7], 3, 2, 2, 10, 10), [10, 10, 0.5, 30, 10, 0.7]);
  assert.deepEqual(rotateList([10, 0, 0.5], 3, Math.PI, 0, 0).map((v) => v + 0), [-10, 0, 0.5]);
});
