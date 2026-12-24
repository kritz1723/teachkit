import test from 'node:test';
import assert from 'node:assert/strict';
import { addLink, bookOf, bestSection, headingOf, pagesOf, goodTitle } from '../js/modules/material/lessonlinks.js';
import { parse, serialise } from '../js/core/format.js';
import { newNote } from '../js/core/scene.js';

const book = { id: 'b1', name: 'ch11.pdf', size: 900, title: 'Chapter 11' };
test('links: added once, found again by file, page words', () => {
  let l = addLink(undefined, book); l = addLink(l, book); l = addLink(l, book, { from: 3, to: 5 });
  assert.equal(l.length, 2);
  assert.deepEqual(l.map(pagesOf), ['whole book', 'pp. 3–5']);
  assert.equal(bookOf(l[0], [{ id: 'other', name: 'ch11.pdf', size: 900 }]).id, 'other');
  assert.equal(bookOf(l[0], [{ id: 'x', name: 'ch11.pdf', size: 1 }]), null);
});
test('the section that fits the page is picked', () => {
  const o = ['Thermodynamics', 'Isothermal process', 'Adiabatic process', 'Carnot engine'].map((title) => ({ title }));
  assert.equal(bestSection(o, '4. Adiabatic process', 'Thermodynamics, Class 11'), 2);
  assert.equal(bestSection(o, '', 'Thermodynamics, Class 11'), 0);
  assert.equal(bestSection(o, 'Fractions', 'Maths'), -1);
  assert.equal(headingOf({ objects: [{ type: 'text', text: 'small', size: 20 }, { type: 'text', text: 'Big\nx', size: 40 }] }), 'Big');
});
test('a saved board keeps its material; a board without any is unchanged', () => {
  const n = newNote(); assert.equal('material' in parse(serialise(n)), false);
  n.material = addLink([], book, { from: 2, to: 2 });
  assert.deepEqual(parse(serialise(n)).material, n.material);
});
test('junk titles inside a PDF are not used as the book name', () => {
  for (const t of ['E:\\Textbook\\4 Chapter-11\\ch-12.pmd', 'ch-12.pmd', 'Microsoft Word - notes', '/home/a/b', 'untitled', 'x.docx', '', undefined]) assert.equal(goodTitle(t), false, String(t));
  for (const t of ['Concepts of Physics', 'Maths: Class 11', 'Physics Part II']) assert.equal(goodTitle(t), true, t);
});
