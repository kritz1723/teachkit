import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makePdf, planSheets, MAX_SCALE } from '../js/core/pdfout.js';
import { findBoards, parseTags, wordsOf } from '../js/shell/library.js';

const area = (land) => (land ? [780, 540] : [540, 780]);

test('pdf: every xref offset points at its object, lengths match', () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 1, 2, 3, 0xff, 0xd9]);
  const out = makePdf([{ w: 595, h: 842, jpeg, iw: 1, ih: 1 }, { w: 842, h: 595, jpeg, iw: 1, ih: 1 }], { title: 'Ohm Ω' });
  const s = Buffer.from(out).toString('latin1'), start = +s.match(/startxref\n(\d+)/)[1];
  assert.equal(s.slice(start, start + 4), 'xref');
  const rows = [...s.slice(start).matchAll(/^(\d{10}) 00000 n /gm)].map((m) => +m[1]);
  assert.equal(rows.length, 9);
  rows.forEach((at, i) => assert.ok(s.slice(at).startsWith(`${i + 1} 0 obj`)));
  assert.ok(s.includes('/Count 2') && s.includes('<FEFF004f0068006d002003a9>'));
});

test('a normal page goes on one sheet; small writing is not blown up', () => {
  const p = planSheets({ x0: 0, y0: 0, x1: 100, y1: 50 }, [], area);
  assert.equal(p.length, 1); assert.equal(p[0].scale, MAX_SCALE); assert.ok(p[0].landscape);
});

test('a tall page runs over sheets, covers everything, and does not cut through objects', () => {
  const boxes = Array.from({ length: 30 }, (_, i) => ({ x0: 0, x1: 600, y0: i * 130, y1: i * 130 + 100 }));
  const p = planSheets({ x0: 0, y0: 0, x1: 600, y1: 3900 }, boxes, area);
  assert.ok(p.length > 3);
  for (let i = 1; i < p.length; i++) assert.equal(p[i].rect.y0, p[i - 1].rect.y1);
  for (const s of p.slice(0, -1)) assert.ok(!boxes.some((q) => q.y0 < s.rect.y1 - 1 && q.y1 > s.rect.y1 + 1));
  for (const s of p) assert.ok((s.rect.y1 - s.rect.y0) * s.scale <= 780.01);
});

test('finding boards: all words, any field, accents ignored, title first', () => {
  const list = [
    { id: 1, title: 'Lesson 3', subject: 'Physics', tags: ['revision'], cls: '10A', words: 'refraction of light', updated: 5 },
    { id: 2, title: 'Refraction', subject: 'Physics', tags: [], cls: '', words: '', updated: 1 },
    { id: 3, title: 'Café français', subject: 'French', tags: [], cls: '', words: '', updated: 9 },
  ];
  assert.deepEqual(findBoards(list, 'refraction').map((n) => n.id), [2, 1]);
  assert.deepEqual(findBoards(list, 'physics revision').map((n) => n.id), [1]);
  assert.deepEqual(findBoards(list, 'francais cafe').map((n) => n.id), [3]);
  assert.equal(findBoards(list, '  ').length, 3);
  assert.deepEqual(parseTags('a, b ,a;  chapter  4,'), ['a', 'b', 'chapter 4']);
  assert.equal(wordsOf({ pages: [{ objects: [{ text: 'hi' }, { tex: 'x^2' }, {}] }] }), 'hi x^2');
});
