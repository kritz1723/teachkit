import test from 'node:test';
import assert from 'node:assert/strict';
import { subjects, matches } from '../js/core/catalog.js';
const app = { kits: [{ id: 'physics', label: 'Physics' }, { id: 'art', label: 'Art' }], visibleInserts: [
  { id: 'a', group: 'Add', label: 'Equation' }, { id: 'b', group: 'In class', label: 'Timer' }, { id: 'c', group: 'Physics simulations', kit: 'physics', label: 'Waves', hint: 'Two waves adding up' }, { id: 'd', group: 'New group', label: 'Odd one' }] };
test('every tool is under exactly one subject; empty subjects are left out', () => {
  const s = subjects(app);
  assert.deepEqual(s.map((x) => x.id), ['class', 'physics', 'basics']);
  assert.deepEqual(s.flatMap((x) => x.items.map((y) => y.id)).sort(), ['a', 'b', 'c', 'd']);
});
test('search looks at name, subject and hint, from the start of words', () => {
  const x = app.visibleInserts[2];
  for (const q of ['wav', 'physics waves', 'adding', '', 'WAVES ']) assert.ok(matches(x, 'Physics', q), q);
  for (const q of ['aves', 'map']) assert.ok(!matches(x, 'Physics', q), q);
});
