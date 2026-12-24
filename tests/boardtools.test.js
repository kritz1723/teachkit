import test from 'node:test';
import assert from 'node:assert/strict';
import { darkInk, readColor, isDark } from '../js/core/ink.js';
import { freshIds, clipText, readClip, inLoop, lineUp } from '../js/core/clip.js';
import { History } from '../js/core/history.js';
import { newNote, newPage } from '../js/core/scene.js';
import { migrate } from '../js/core/format.js';

const light = (c) => +/([\d.]+)%\s*(?:\/|\))/.exec(darkInk(c))[1];
test('ink on a dark board: dark goes light, pale goes deep, odd values stay', () => {
  assert.ok(light('#1d1d1f') > 85); assert.ok(light('#fff') < 20); assert.ok(light('#eef4ff') < 30);
  for (const c of ['#1f5bd8', '#d62828', '#2a9d3a', '#7b3fe4']) assert.ok(light(c) >= 65, c);
  assert.match(darkInk('rgba(0,0,0,.5)'), /\/ 0\.5\)/); const g = {}; assert.equal(darkInk(g), g); assert.equal(darkInk('none'), 'none');
  assert.deepEqual(readColor('#abc'), [170, 187, 204, 1]); assert.ok(isDark({ paper: 'green' })); assert.ok(!isDark({ paper: 'toString' })); assert.ok(!isDark({}));
});
test('copies get their own ids, links and groups', () => {
  const [a, b, w] = freshIds([{ id: 'a', group: 'g' }, { id: 'b', group: 'g' }, { id: 'w', from: { id: 'a' }, to: { id: 'b' } }]);
  assert.notEqual(a.id, 'a'); assert.equal(w.from.id, a.id); assert.equal(w.to.id, b.id); assert.equal(a.group, b.group); assert.notEqual(a.group, 'g');
});
test('clipboard text: round trip, anything else refused', () => {
  const c = readClip(clipText({ key: 'k', objs: [{ id: 'a', type: 'text' }, null, { id: 'x' }], assets: { p: { data: 'data:image/png;base64,AA' }, q: { data: 'https://x' } } }));
  assert.equal(c.objs.length, 1); assert.deepEqual(Object.keys(c.assets), ['p']); assert.equal(readClip('hello'), null); assert.equal(readClip('{"kind":"chalklab-clip"'), null);
});
test('loop picks what is mostly inside', () => {
  const loop = [[0, 0], [100, 0], [100, 100], [0, 100]];
  assert.ok(inLoop(loop, { type: 'stroke', pts: [10, 10, 1, 90, 90, 1, 50, 50, 1] })); assert.ok(!inLoop(loop, { type: 'text' }, { x0: 90, x1: 190, y0: 10, y1: 30 })); assert.ok(inLoop(loop, { type: 'text' }, { x0: 10, x1: 80, y0: 10, y1: 30 }));
});
test('line up and spread', () => {
  const u = (id, x0, x1) => ({ ids: [id], b: { x0, x1, y0: 0, y1: 10 } }), l = [u('a', 0, 10), u('b', 15, 25), u('c', 90, 100)];
  assert.deepEqual([...lineUp(l, 'left')], [['b', [-15, 0]], ['c', [-90, 0]]]); assert.deepEqual([...lineUp(l, 'spreadx')], [['b', [30, 0]]]); assert.deepEqual(lineUp(l, 'right').get('a'), [90, 0]);
});
test('move a page and change the order of objects: undo is exact', () => {
  const n = newNote(); n.pages.push(newPage(), newPage()); n.pages[0].objects = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  const was = JSON.stringify(n), h = new History(n), first = n.pages[0].id;
  h.do({ op: 'movePage', page: first, from: 0, to: 2 }); assert.equal(n.pages[2].id, first);
  h.do({ op: 'reorder', page: first, before: ['a', 'b', 'c'], after: ['c', 'a', 'b'] }); assert.equal(n.pages[2].objects.map((o) => o.id).join(''), 'cab');
  const now = JSON.stringify(n); h.undo(); h.undo(); assert.equal(JSON.stringify(n), was); h.redo(); h.redo(); assert.equal(JSON.stringify(n), now);
});
test('board colour, notes, locks and groups are kept; older boards load as before', () => {
  const n = newNote(); Object.assign(n.pages[0], { paper: 'green', notes: 'ask Riya', objects: [{ id: 'a', type: 't', locked: true, group: 'g', z: 0 }] });
  const m = migrate(JSON.parse(JSON.stringify(n))); assert.equal(m.pages[0].paper, 'green'); assert.equal(m.pages[0].notes, 'ask Riya'); assert.deepEqual(m.pages[0].objects, n.pages[0].objects);
  const o = newNote(); o.pages[0].paper = 'url(x)'; assert.ok(!('paper' in migrate(o).pages[0]));
});
