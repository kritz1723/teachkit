import test from 'node:test';
import assert from 'node:assert/strict';
import { barItems, DRAW, TRAY } from '../js/core/look.js';
import { thick } from '../js/modules/whiteboard/stroke.js';
import { cleanPens } from '../js/modules/board/pens.js';
test('bottom bar: one Draw button in place of the drawing tools, pins keep their order', () => {
  assert.deepEqual(barItems(['select', 'pen', 'highlighter', 'eraser', 'shapes', 'text']), ['select', 'hand', 'draw', 'shapes', 'text']);
  assert.deepEqual(barItems(['select', 'text', 'ins:timer']), ['select', 'hand', 'draw', 'text', 'ins:timer']);
  assert.deepEqual(Object.keys(TRAY).sort(), [...DRAW].sort());
});
test('marker keeps its width; a brush follows the pressure', () => {
  assert.equal(thick('marker', 10, 0.1), thick('marker', 10, 0.9));
  assert.ok(thick('brush', 10, 0.9) > 3 * thick('brush', 10, 0.1));
  assert.equal(thick('pen', 3, 0.5), 3);
});
test('marker and brush can be favourites', () => assert.equal(cleanPens([{ tool: 'brush', color: '#1f5bd8', w: 14 }, { tool: 'nope', color: '#000', w: 1 }]).length, 1));
