import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse, serialise, migrate, fileName, FormatError } from '../js/core/format.js';
import { FORMAT_VERSION } from '../js/core/scene.js';

const fixture = readFileSync(new URL('./fixtures/v1-basic.json', import.meta.url), 'utf8');

test('v1 fixture loads with every page and object intact', () => {
  const n = parse(fixture);
  assert.equal(n.v, FORMAT_VERSION);
  assert.equal(n.title, "Ohm's law");
  assert.equal(n.pages.length, 2);
  assert.deepEqual(n.pages[0].view, { x: -40, y: -20, zoom: 1.25 });
  assert.deepEqual(n.pages[0].objects.map((o) => o.kind), ['pen', 'hl']);
  assert.equal(n.pages[1].bg, 'lined');
});

test('save then load gives the same note', () => {
  const a = parse(fixture);
  const b = parse(serialise(a));
  assert.deepEqual(b, a);
});

test('missing fields are filled in', () => {
  const n = migrate({ pages: [{ objects: [{ type: 'stroke', pts: [0, 0, 0.5] }] }] });
  assert.equal(n.v, FORMAT_VERSION);
  assert.ok(n.id && n.pages[0].id && n.pages[0].objects[0].id);
  assert.deepEqual(n.pages[0].view, { x: 0, y: 0, zoom: 1 });
  assert.equal(n.pages[0].bg, 'grid');
});

test('empty page list gets one page', () => {
  assert.equal(migrate({ pages: [] }).pages.length, 1);
});

test('newer format is refused with a clear message', () => {
  assert.throws(() => migrate({ v: FORMAT_VERSION + 1, pages: [] }), FormatError);
});

test('non-boards are refused', () => {
  assert.throws(() => parse('not json'), FormatError);
  assert.throws(() => parse('{"kind":"something-else","pages":[]}'), FormatError);
  assert.throws(() => parse('{"hello":1}'), FormatError);
});

test('per-type migrate hooks run', () => {
  const hooks = new Map([['stroke', { migrate: (o) => ({ ...o, touched: true }) }]]);
  const n = parse(fixture, hooks);
  assert.ok(n.pages[0].objects.every((o) => o.touched));
});

test('file name is safe', () => {
  assert.equal(fileName({ title: "Ohm's law: V = IR" }), 'ohms-law-v-ir.teachkit.json');
  assert.equal(fileName({ title: '' }), 'board.teachkit.json');
});
