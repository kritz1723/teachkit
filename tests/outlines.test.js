import test from 'node:test';
import assert from 'node:assert/strict';
import { OUTLINES, wordBox, fitWords } from '../js/modules/whiteboard/outlines.js';
import { SHAPE_KINDS, isClosed } from '../js/modules/whiteboard/shapes.js';
import { copyAt } from '../js/modules/whiteboard/arrows.js';
test('new shapes fill their box and never leave it', () => {
  for (const [k, f] of Object.entries(OUTLINES)) for (const [w, h] of [[200, 100], [40, 160]]) {
    const p = f(w, h), X = p.map((q) => q[0]), Y = p.map((q) => q[1]), near = (a, b, m) => assert.ok(Math.abs(a - b) < 1, `${k} ${m} ${a}`);
    near(Math.min(...X), 0, 'left'); near(Math.max(...X), w, 'right'); near(Math.min(...Y), 0, 'top'); near(Math.max(...Y), h, 'bottom');
    assert.ok(SHAPE_KINDS.some((q) => q.id === k) && isClosed({ kind: k }));
  }
});
test('words shrink until they fit', () => {
  const m = (t, s) => t.length * s * 0.5, wrap = (t, s, W) => { const out = ['']; for (const w of t.split(' ')) { const n = (out.at(-1) + ' ' + w).trim(); if (out.at(-1) && m(n, s) > W) out.push(w); else out[out.length - 1] = n; } return out; };
  const b = wordBox({ kind: 'diamond', x: 0, y: 0, w: 200, h: 120 }), a = fitWords('Yes', b, wrap, m), c = fitWords('Is the net force on the body zero', b, wrap, m);
  assert.ok(c.size < a.size && c.lines.length * c.size * c.lh <= b.h);
});
test('a copy keeps the look, not the words', () => { const o = { id: 'a', type: 'shape', kind: 'round', x: 0, y: 0, w: 100, h: 60, text: 'Start', color: '#000', group: 'g' }, q = copyAt(o, 300, 30); assert.deepEqual([q.x, q.y, q.w, q.text, q.group, q.id !== 'a'], [250, 0, 100, undefined, undefined, true]); });
