import test from 'node:test';
import assert from 'node:assert/strict';
import { subjects, sections, matches, topicsOf, search, offKits } from '../js/core/catalog.js';
import { SIMS } from '../js/modules/sims/index.js';
import { TOPICS } from '../js/modules/physics/topics.js';
import { PARTS } from '../js/modules/diagrams/index.js';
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
test('every physics tool is on exactly one topic card, and every card has tools that exist', () => {
  const ids = [...Object.entries(SIMS).filter(([, s]) => s.kit === 'physics').map(([k]) => 'sim:' + k), ...Object.entries(PARTS).filter(([, d]) => d.kit === 'physics').map(([k]) => 'part:' + k)];
  assert.deepEqual(TOPICS.flatMap((t) => t.tools).sort(), ids.sort());
});
test('a card groups its tools by what they are for; loose tools get a card of their own', () => {
  const it = (id, tag, order) => ({ id, label: id, tag, order }), s = { items: [it('a', 'Simulation', 1), it('b', 'Numerical', 4), it('c', '', 0)], topics: [{ label: 'T', tools: ['a', 'b'] }], verbs: { Simulation: 'See it', Numerical: 'Solve one' } };
  assert.deepEqual(topicsOf(s, [s.items[1], s.items[2], s.items[0]]).map((t) => [t.label, t.ways.map((w) => [w.verb, w.items.length])]), [['T', [['See it', 1], ['Solve one', 1]]], ['c', [['Use it', 1]]]]);
});
test('search finds a chapter by name after the tools that match, and tools of kits that are off', () => {
  const s = { label: 'Physics', parts: [{ id: '1', label: '14. Waves' }], items: [{ id: 'beats', label: 'Beats', group: 'x', parts: ['1'], order: 1 }, { id: 'w', label: 'Waves', group: 'x', parts: ['1'], order: 2 }, { id: 'z', label: 'Lens', group: 'x', parts: [] }] };
  assert.deepEqual(search(s, 'waves').map((x) => x.id), ['w', 'beats']);
  const a = { kits: [{ id: 'p', label: 'P' }, { id: 'q', label: 'Q' }], kitOn: (id) => id === 'p', inserts: [{ id: '1', kit: 'p', label: 'a' }, { id: '2', kit: 'q', label: 'Titration', group: 'g' }], visibleInserts: [] };
  assert.deepEqual(offKits(a).map((k) => [k.id, search(k, 'titr').length]), [['q', 1]]);
});
