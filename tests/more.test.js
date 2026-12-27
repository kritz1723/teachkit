import { test } from 'node:test';
import assert from 'node:assert/strict';
import { movePin, railItems, togglePin } from '../js/core/more.js';
const tools = [{ id: 'select' }, { id: 'pen' }, { id: 'laser' }, { id: 'circuit', kit: 'c' }, { id: 'wire', kit: 'c' }], ins = [{ id: 'timer' }];
test('pin on, off, and move past the neighbour that shows', () => {
  assert.deepEqual(togglePin(['a'], 'b'), ['a', 'b']); assert.deepEqual(togglePin(['a', 'b'], 'a'), ['b']);
  assert.deepEqual(movePin(['a', 'gone', 'b'], 'b', -1, ['a', 'b']), ['b', 'gone', 'a']);
  assert.deepEqual(movePin(['a', 'b'], 'a', -1), ['a', 'b']);
});
test('the toolbar: select first, only things that exist, and the tool in use', () => {
  assert.deepEqual(railItems(['pen', 'ins:timer', 'ins:none'], tools, ins, 'pen'), { items: ['select', 'pen', 'ins:timer'], extra: [] });
  assert.deepEqual(railItems(['pen'], tools, ins, 'wire').extra, ['circuit', 'wire']);
  assert.deepEqual(railItems(['pen'], tools, ins, 'laser').extra, ['laser']);
});
