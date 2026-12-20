import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newNote, newPage } from '../js/core/scene.js';
import { History, applyCmd, removeCmd, touchedIds, pageOfCmd } from '../js/core/history.js';

const stroke = (id) => ({ id, type: 'stroke', kind: 'pen', color: '#000', w: 3, pts: [0, 0, 0.5, 10, 10, 0.5] });
const snap = (n) => JSON.stringify(n.pages);

test('add, undo, redo', () => {
  const note = newNote(), h = new History(note), pid = note.pages[0].id;
  h.do({ op: 'add', page: pid, obj: stroke('a') });
  assert.equal(note.pages[0].objects.length, 1);
  h.undo();
  assert.equal(note.pages[0].objects.length, 0);
  h.redo();
  assert.deepEqual(note.pages[0].objects.map((o) => o.id), ['a']);
});

test('removing several objects and undoing restores exact order', () => {
  const note = newNote(), h = new History(note), pid = note.pages[0].id;
  for (const id of 'abcde') h.do({ op: 'add', page: pid, obj: stroke(id) });
  const before = snap(note);
  h.do(removeCmd(note, pid, new Set(['b', 'd', 'e'])));
  assert.deepEqual(note.pages[0].objects.map((o) => o.id), ['a', 'c']);
  h.undo();
  assert.equal(snap(note), before);
});

test('update and pageProps invert exactly', () => {
  const note = newNote(), h = new History(note), pid = note.pages[0].id;
  h.do({ op: 'add', page: pid, obj: stroke('a') });
  h.do({ op: 'update', page: pid, id: 'a', before: { color: '#000' }, after: { color: '#f00' } });
  h.do({ op: 'pageProps', page: pid, before: { bg: 'grid' }, after: { bg: 'lined' } });
  assert.equal(note.pages[0].objects[0].color, '#f00');
  assert.equal(note.pages[0].bg, 'lined');
  h.undo(); h.undo();
  assert.equal(note.pages[0].objects[0].color, '#000');
  assert.equal(note.pages[0].bg, 'grid');
});

test('addPage undo/redo', () => {
  const note = newNote(), h = new History(note);
  const pageObj = newPage('plain');
  h.do({ op: 'addPage', pageObj, index: 1 });
  assert.equal(note.pages.length, 2);
  h.undo();
  assert.equal(note.pages.length, 1);
  h.redo();
  assert.equal(note.pages[1].id, pageObj.id);
});

test('new command clears redo', () => {
  const note = newNote(), h = new History(note), pid = note.pages[0].id;
  h.do({ op: 'add', page: pid, obj: stroke('a') });
  h.undo();
  assert.ok(h.canRedo);
  h.do({ op: 'add', page: pid, obj: stroke('b') });
  assert.ok(!h.canRedo);
});

test('commands survive a JSON round trip (serialisable)', () => {
  const a = newNote(), pid = a.pages[0].id;
  const b = JSON.parse(JSON.stringify(a));
  const cmds = [{ op: 'add', page: pid, obj: stroke('x') }, { op: 'add', page: pid, obj: stroke('y') }];
  cmds.forEach((c) => applyCmd(a, c));
  cmds.forEach((c) => applyCmd(b, JSON.parse(JSON.stringify(c))));
  assert.equal(snap(a), snap(b));
});

test('touchedIds and pageOfCmd', () => {
  const c = { op: 'batch', cmds: [{ op: 'remove', page: 'p1', obj: stroke('a'), index: 0 }, { op: 'update', page: 'p1', id: 'b', before: {}, after: {} }] };
  assert.deepEqual([...touchedIds(c)], ['a', 'b']);
  assert.equal(pageOfCmd(c), 'p1');
});

test('record pushes an already-applied command that undoes exactly', () => {
  const note = newNote(), h = new History(note), pid = note.pages[0].id;
  h.do({ op: 'add', page: pid, obj: stroke('a') });
  const o = note.pages[0].objects[0];
  o.pts = [5, 5, 0.5, 15, 15, 0.5]; // moved live
  h.record({ op: 'update', page: pid, id: 'a', before: { pts: [0, 0, 0.5, 10, 10, 0.5] }, after: { pts: [5, 5, 0.5, 15, 15, 0.5] } });
  h.undo();
  assert.deepEqual(note.pages[0].objects[0].pts, [0, 0, 0.5, 10, 10, 0.5]);
  h.redo();
  assert.deepEqual(note.pages[0].objects[0].pts, [5, 5, 0.5, 15, 15, 0.5]);
});
