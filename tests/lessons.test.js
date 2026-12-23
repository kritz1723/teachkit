import test from 'node:test';
import assert from 'node:assert/strict';
import { parseOptions, optionsText, answerOf, filterQuestions, pickQuestions, layQuestions, freshIds, bankFile, readBank, topicsOf } from '../js/modules/lessons/quiz.js';
import { PLANS } from '../js/modules/lessons/plans.js';
const q = (o) => ({ id: 'q' + Math.random().toString(36).slice(2), kind: 'text', topic: 'T', level: 2, text: 'Why?', options: [], right: null, answer: 'Because', used: 0, ...o });
const env = { wrap: (t) => t.split('\n'), move: (o, dx, dy) => ({ x: o.x + dx, y: o.y + dy }), cover: '#ccc' };
test('choices', () => {
  assert.deepEqual(parseOptions('Paris\n * Rome \n\nBerlin'), { options: ['Paris', 'Rome', 'Berlin'], right: 1 }); assert.deepEqual(parseOptions(''), { options: [], right: null });
  const c = q({ options: ['a', 'b'], right: 1, answer: '' }); assert.equal(optionsText(c), 'a\n*b'); assert.equal(answerOf(c), 'B. b'); assert.equal(answerOf(q({ answer: '' })), '');
});
test('finding and picking', () => {
  const l = [q({ topic: 'Heat', used: 5 }), q({ topic: 'Light', level: 3, text: 'Mirror angle' }), q({ topic: 'Heat', used: 1 })];
  assert.equal(filterQuestions(l, { topic: 'Heat' }).length, 2); assert.equal(filterQuestions(l, { level: 3 }).length, 1); assert.equal(filterQuestions(l, { find: 'angle MIRROR' }).length, 1); assert.deepEqual(topicsOf(l), ['Heat', 'Light']);
  for (let i = 0; i < 20; i++) assert.deepEqual(new Set(pickQuestions(l, 2)), new Set([l[1], l[2]])); assert.equal(pickQuestions(l, 9).length, 3);
});
test('layout: in order, answers under covers, nothing overlaps', () => {
  const board = q({ kind: 'board', answer: '', objs: [{ id: 'a', type: 'image', x: 0, y: 0 }, { id: 'w', type: 'wire', x: 1, y: 1, from: { id: 'a', port: 'n' } }], w: 100, h: 200 });
  const { objs } = layQuestions([q({ options: ['x', 'y'], right: 0 }), board, q({ answer: '' })], env), cov = objs.filter((o) => o.type === 'cover'); assert.equal(cov.length, 1);
  const ans = objs.find((o) => o.text?.startsWith('A. x\nBecause')); assert.ok(ans.y > cov[0].y && ans.y + 2 * 26 * 1.25 <= cov[0].y + cov[0].h); assert.equal(objs.indexOf(cov[0]) > objs.indexOf(ans), true);
  const nums = ['1.', '2.', '3.'].map((n) => objs.find((o) => o.text === n).y); assert.ok(nums[1] >= cov[0].y + cov[0].h && nums[2] >= nums[1] + 200);
  const w = objs.find((o) => o.type === 'wire'), im = objs.find((o) => o.type === 'image'); assert.equal(w.from.id, im.id); assert.notEqual(im.id, 'a'); assert.equal(im.y, nums[1]); assert.equal(new Set(objs.map((o) => o.id)).size, objs.length);
  assert.equal(freshIds([{ id: 'a', type: 'x' }])[0].type, 'x');
});
test('bank files', () => {
  const l = [q({}), q({ options: ['a'], right: 0 })]; const back = readBank(bankFile(l)); assert.equal(back.length, 2); assert.equal(back[1].right, 0);
  assert.throws(() => readBank('x'), /cannot be read/); assert.throws(() => readBank('{"kind":"teachkit-note"}'), /not a ChalkLab question bank/);
  const odd = readBank(JSON.stringify({ kind: 'chalklab-questions', questions: [null, {}, { text: 'ok', id: '"><b>', thumb: 'javascript:1', right: 9 }, { kind: 'board', objs: [] }] })); assert.equal(odd.length, 1); assert.equal(odd[0].id, 'b'); assert.equal(odd[0].thumb, ''); assert.equal(odd[0].right, null);
});
test('lesson plans build fresh pages', () => { for (const p of PLANS) { const a = p.build(), b = p.build(); assert.ok(a.length && a.every((x) => x.objects.length > 2)); assert.notEqual(a[0].objects[0].id, b[0].objects[0].id); } });
