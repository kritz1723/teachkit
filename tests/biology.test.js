import test from 'node:test';
import assert from 'node:assert/strict';
import { cross, readGenes, looks } from '../js/modules/biology/genes.js';
test('Punnett squares', () => {
  const m = cross('Bb', 'bB'); assert.deepEqual(m.cells, [['BB', 'Bb'], ['Bb', 'bb']]); assert.deepEqual(m.types, [['BB', 1], ['Bb', 2], ['bb', 1]]); assert.deepEqual(m.shows, [['1', 3], ['0', 1]]);
  assert.deepEqual(cross('Bb', 'bb').shows, [['1', 2], ['0', 2]]); assert.deepEqual(cross('BB', 'bb').shows, [['1', 4]]);
  const d = cross('RrYy', 'RrYy'); assert.deepEqual(d.shows, [['11', 9], ['10', 3], ['01', 3], ['00', 1]]); assert.equal(d.types.length, 9); assert.equal(d.types.reduce((a, q) => a + q[1], 0), 16);
  for (const [a, b] of [['Bb', 'Rr'], ['Bb', 'RrYy'], ['B', 'Bb'], ['Bc', 'Bb'], ['', 'Bb'], ['BbBb', 'BbBb'], ['B1', 'Bb']]) assert.ok(cross(a, b).error, a + b); assert.deepEqual(readGenes(' b B '), [['B', 'b']]); assert.deepEqual(looks('Rryy'), [true, false]);
});
