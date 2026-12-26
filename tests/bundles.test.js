import test from 'node:test';
import assert from 'node:assert/strict';
import { blank, item, whenText, inOrder, move, about, pagesOf, layOut } from '../js/modules/bundles/model.js';
const obj = (type, w, h) => ({ type, x: 0, y: 0, w, h }), io = {
  bounds: (o) => ({ x0: o.x - 2, y0: o.y - 2, x1: o.x + o.w + 2, y1: o.y + o.h + 2 }), shift: (o, dx, dy) => ({ x: o.x + dx, y: o.y + dy }),
  make: (r) => ({ sim: obj('sim', 560, 372), part: obj('part', 110, 80), timer: null })[r],
  lesson: (r) => (r === 'L' ? ['One', 'Two'].map((t) => ({ bg: 'plain', objects: [{ type: 'text', text: t }] })) : null), own: (x) => ({ bg: 'grid', objects: x.page.objects, assets: x.assets }) };
const T = (ref, more) => item({ kind: 'tool', ref, title: ref, ...more }), pages = (...items) => pagesOf(blank({ items }), io);

test('days read well, and the next class comes first', () => {
  assert.equal(whenText('2026-12-26', '2026-12-26'), 'Today'); assert.equal(whenText('2027-01-01', '2026-12-31'), 'Tomorrow'); assert.equal(whenText('', '2026-12-31'), ''); assert.equal(whenText('soon'), ''); assert.match(whenText('2026-12-28', '2026-12-26'), /28/);
  const l = [['past', '2026-12-01'], ['none', ''], ['late', '2027-02-01'], ['next', '2026-12-27'], ['older', '2026-11-01']].map(([id, date], i) => ({ id, date, updated: i }));
  assert.deepEqual(inOrder(l, '2026-12-26').map((b) => b.id), ['next', 'late', 'none', 'past', 'older']);
  assert.equal(about(blank({ cls: '11B', items: [T('sim', { min: 10 }), T('part', { min: 5 })] })), '11B · 2 items · 15 min');
});
test('moving stops at the ends', () => { assert.deepEqual(move([1, 2, 3], 0, 1), [2, 1, 3]); assert.deepEqual(move([1, 2, 3], 0, -1), [1, 2, 3]); assert.deepEqual(move([1, 2, 3], 2, 5), [1, 2, 3]); });
test('each drawing tool gets a page; joined ones share; tools that open something go in the notes', () => {
  const { pages: p, lost } = pages(T('timer', { min: 2 }), T('sim', { min: 10, note: 'Ask why' }), T('part', { join: true }), T('timer', { title: 'Timer' }), T('sim'), T('gone'));
  assert.equal(p.length, 2); assert.deepEqual(lost, ['gone']); assert.equal(p[0].notes, 'Open: timer\n2 min\n\n10 min\nAsk why\n\nOpen: Timer'); assert.ok(!('notes' in p[1]));
  assert.deepEqual(p[0].objects.map((o) => [o.type, o.w]), [['text', undefined], ['sim', 470], ['part', 110]]); assert.equal(p[1].objects[1].w, 840); assert.equal(p[0].objects[1].h, 312);
});
test('joining needs a tool page just before it; only tools that open still give one page to use them on', () => { assert.equal(pages(item({ kind: 'page', title: 'A' }), T('sim', { join: true })).pages.length, 2); const p = pages(T('timer')).pages; assert.equal(p.length, 1); assert.match(p[0].notes, /Open: timer/); });
test('lesson pages are found by heading if they moved; own pages carry their pictures', () => {
  const L = (page, head) => item({ kind: 'lesson', ref: 'L', page, head, title: head });
  assert.deepEqual(pages(L(1, 'Two'), L(1, 'One'), L(0, 'Renamed')).pages.map((p) => p.objects[0].text), ['Two', 'One', 'One']); assert.deepEqual(pages(item({ kind: 'lesson', ref: 'X', page: 0, title: 'Q' })).lost, ['Q']);
  assert.deepEqual(pages(item({ kind: 'own', title: 'Mine', page: { objects: [] }, assets: { a: 1 } })).pages[0].assets, { a: 1 });
});
test('things on one page never lie over each other', () => {
  const o = layOut('T', [obj('sim', 560, 372), obj('sim', 560, 600), obj('part', 260, 140), obj('plot', 560, 420), obj('part', 480, 24)], io).slice(1).map(io.bounds);
  o.forEach((a, i) => { assert.ok(a.x1 <= 970 && a.y0 >= 78); o.slice(i + 1).forEach((b) => assert.ok(a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0)); });
});
