import test from 'node:test';
import assert from 'node:assert/strict';
import { boardKits, usualKits } from '../js/core/kits.js';
import { migrate } from '../js/core/format.js';
import { newNote } from '../js/core/scene.js';
const all = ['physics', 'maths', 'art'];
test('a board without its own kits uses the usual set; with its own, only those that exist', () => {
  assert.deepEqual(usualKits(all, undefined), all); assert.deepEqual(boardKits(all, ['maths']), ['physics', 'art']);
  assert.deepEqual(boardKits(all, ['maths'], ['maths', 'gone']), ['maths']); assert.deepEqual(boardKits(all, [], []), []);
});
test('the kits of a board are kept when it is opened again; older boards get none', () => {
  assert.deepEqual(migrate({ ...newNote(), kits: ['maths'] }).kits, ['maths']); assert.ok(!('kits' in migrate(newNote())));
});
