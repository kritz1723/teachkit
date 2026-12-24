import test from 'node:test';
import assert from 'node:assert/strict';
import { togglePen, cleanPens, MAX_PENS } from '../js/modules/board/pens.js';
import { ring, aim } from '../js/modules/board/wheel.js';
import { magicAlpha } from '../js/modules/whiteboard/laser.js';
import { fitIn } from '../js/modules/classroom/studentview.js';
import { studentHtml } from '../js/modules/classroom/studentcopy.js';

test('favourite pens: keep, let go, no more than four, bad settings dropped', () => {
  const p = (w) => ({ tool: 'pen', color: '#111111', w }); let l = [];
  for (let i = 1; i <= MAX_PENS; i++) l = togglePen(l, p(i));
  assert.equal(l.length, 4); assert.equal(togglePen(l, p(9)), null); assert.equal(togglePen(l, p(2)).length, 3);
  assert.equal(cleanPens(undefined).length, 3); assert.deepEqual(cleanPens([]), []); assert.deepEqual(cleanPens([{ tool: 'x' }, { tool: 'pen', color: 'red;}', w: 3 }, p(3)]), [p(3)]);
});
test('tool wheel: aims at the nearest tool, none in the middle or far away', () => {
  const r = ring(8, 74); assert.deepEqual(r[0], [0, -74]); assert.equal(aim(r, 70, 5), 2); assert.equal(aim(r, 5, 5), -1); assert.equal(aim(r, 400, 0), -1);
});
test('magic ink stays, then fades to nothing', () => { assert.equal(magicAlpha(2000), 1); assert.ok(magicAlpha(3000) < 1 && magicAlpha(3000) > 0); assert.equal(magicAlpha(9000), 0); });
test('student window: the whole board fits, in the middle', () => { assert.deepEqual(fitIn(1000, 500, 1000, 1000), { k: 1, x: 0, y: 250 }); });
test('copy for students: names are escaped, no scripts, answers only where given', () => {
  const h = studentHtml({ title: '<img src=x onerror=alert(1)>', sub: 'A & B', pages: [{ title: 'One "x"', shut: 'data:a', open: 'data:b' }, { title: '', shut: 'data:c', open: null }] });
  assert.ok(!/<script|<img src=x/i.test(h)); assert.equal(h.match(/<details>/g).length, 1); assert.match(h, /default-src 'none'/);
});
