import test from 'node:test';
import assert from 'node:assert/strict';
import { parseNames, pickName, makeTeams, clock, Roster } from '../js/modules/classroom/roster.js';

test('names from a pasted list', () => assert.deepEqual(parseNames('1. Asha\n2) Ben,  Chen Li \n\nasha;Dev'), ['Asha', 'Ben', 'Chen Li', 'Dev']));
test('everyone has a turn before anyone has a second', () => {
  const r = { names: ['a', 'b', 'c', 'd'], away: ['d'], had: [] };
  for (let round = 0; round < 50; round++) {
    const got = []; let last = r.had.at(-1);
    for (let i = 0; i < 3; i++) { const p = pickName(r); r.had = p.had; got.push(p.name); assert.equal(p.left, 2 - i); assert.equal(p.fresh, round > 0 && i === 0); }
    assert.deepEqual(got.slice().sort(), ['a', 'b', 'c']); assert.notEqual(got[0], last);
  }
  assert.equal(pickName({ names: ['a'], away: ['a'], had: [] }), null);
  assert.equal(pickName({ names: ['a'], away: [], had: ['a'] }).name, 'a');
});
test('teams are even and use everyone once', () => {
  const t = makeTeams([...'abcdefghijk'], 4); assert.deepEqual(t.map((x) => x.length).sort(), [2, 3, 3, 3]); assert.equal(new Set(t.flat()).size, 11);
  assert.equal(makeTeams(['a', 'b'], 5).length, 2);
});
test('clock', () => { assert.equal(clock(60000), '1:00'); assert.equal(clock(59001), '1:00'); assert.equal(clock(1), '0:01'); assert.equal(clock(0), '0:00'); assert.equal(clock(999, true), '0:00'); assert.equal(clock(3661000, true), '1:01:01'); });
test('lists are kept per teacher; turns last a day', () => {
  const m = new Map(), store = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; let who = 'x', day = 'Mon';
  const r = new Roster(store, () => who, () => day);
  r.set('9A', { names: ['a', 'b'], had: ['a'], away: ['b'] }); assert.deepEqual(r.get('9A').had, ['a']);
  who = 'y'; assert.deepEqual(r.get('9A').names, []); who = 'x';
  day = 'Tue'; assert.deepEqual(r.get('9A'), { names: ['a', 'b'], away: [], had: [], teams: [] });
  r.rename('9A', '9B'); assert.deepEqual(r.get('9B').names, ['a', 'b']); assert.deepEqual(r.get('9A').names, []);
  r.remove('9B'); assert.deepEqual(r.get('9B').names, []);
});
