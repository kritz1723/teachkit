import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dilate, flood, traceContours, simplifyLoop } from '../js/modules/whiteboard/fill.js';

// a w x h mask from rows of '#' (set) and '.'
const grid = (rows) => { const h = rows.length, w = rows[0].length, m = new Uint8Array(w * h); rows.forEach((r, y) => [...r].forEach((c, x) => { m[y * w + x] = c === '#' ? 1 : 0; })); return { m, w, h }; };
const count = (m) => m.reduce((a, b) => a + b, 0);

test('flood fills a closed box and stops at its walls', () => {
  const { m, w, h } = grid(['........', '.######.', '.#....#.', '.#....#.', '.######.', '........']);
  const f = flood(m, w, h, 3, 2);
  assert.equal(f.open, false); assert.equal(count(f.region), 8);
  assert.equal(flood(m, w, h, 0, 0).open, true);   // outside reaches the edge
  assert.equal(flood(m, w, h, 1, 1).empty, true);  // on a wall
});

test('dilate closes a one pixel gap', () => {
  const { m, w, h } = grid(['.........', '.###.###.', '.#.....#.', '.#.....#.', '.#######.', '.........']);
  assert.equal(flood(m, w, h, 4, 3).open, true);
  assert.equal(flood(dilate(m, w, h, 1), w, h, 4, 3).open, false);
});

test('traceContours gives the outer square and the hole', () => {
  const { m, w, h } = grid(['#####', '#...#', '#...#', '#...#', '#####']);
  const loops = traceContours(m, w, h);
  assert.equal(loops.length, 2);
  const corners = loops.map((q) => q.length / 2).sort();
  assert.deepEqual(corners, [4, 4]);
});

test('simplifyLoop turns a staircase into a few points', () => {
  const p = [0, 0];
  for (let i = 0; i < 20; i++) p.push(i + 1, i, i + 1, i + 1);
  p.push(0, 20);
  const s = simplifyLoop(p, 0.8);
  assert.ok(s.length / 2 <= 4, `got ${s.length / 2} points`);
});
