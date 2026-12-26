import test from 'node:test';
import assert from 'node:assert/strict';
import { subjects, sections, matches } from '../js/core/catalog.js';
import { SIMS } from '../js/modules/sims/index.js';
import physics from '../js/modules/physics/index.js';
import { PARTS_OF, placeIn } from '../js/modules/physics/chapters.js';
physics.install({ inserts: [], templates: [], bookLinks: [] });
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
test('a subject with parts is listed by them; a tool can be in two; loose tools come last', () => {
  const it = (id, parts, order) => ({ id, parts, order, group: 'x' }), s = { parts: [{ id: '1', group: 'A', label: 'One' }, { id: '2', group: 'A', label: 'Two' }, { id: '3', group: 'A', label: 'Empty' }], items: [it('num', ['1'], 4), it('sim', ['1', '2'], 1), it('odd')] };
  assert.deepEqual(sections(s).map((p) => [p.id, p.items.map((x) => x.id)]), [['1', ['sim', 'num']], ['2', ['sim']], ['other', ['odd']]]);
  assert.deepEqual(sections({ items: [{ id: 'a', group: 'G' }, { id: 'b', group: 'H' }] }).map((p) => p.label), ['G', 'H']);
});
test('every physics tool has a chapter, and every chapter has tools', () => {
  const PHYS = Object.entries(SIMS).filter(([, s]) => s.kit === 'physics').map(([k, s]) => placeIn('sim:' + k, s)); assert.ok(PHYS.length > 120);
  const ids = new Set(PARTS_OF.map((p) => p.id)), used = new Set(PHYS.flatMap((p) => p.parts));
  for (const [k, s] of Object.entries(SIMS)) if (s.kit === 'physics') { const p = placeIn('sim:' + k, s); assert.ok(p.parts.length && p.parts.every((x) => ids.has(x)), k); }
  assert.deepEqual([...ids].filter((x) => !used.has(x)), []); assert.equal(ids.size, 28);
});
