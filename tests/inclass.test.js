import test from 'node:test';
import assert from 'node:assert/strict';
import { planOf, partOf, inkLength, startedAt, speedFor, mmss } from '../js/modules/classroom/replayplan.js';
import { pointsOf, summaryText, texPlain } from '../js/modules/classroom/points.js';
import { inDark } from '../js/modules/classroom/spotlight.js';
import { EQ } from '../js/modules/physics/eqsizes.js';

const ink = (id, ...pts) => ({ id, type: 'stroke', kind: 'pen', pts }), T = (text, size = 20, x = 0, y = 0) => ({ id: text, type: 'text', text, size, x, y });
test('replay goes in the order things were added, ink timed by its length', () => {
  const { steps, total } = planOf([ink('a', 0, 0, 0.5, 700, 0, 0.5), { id: 'b', type: 'shape' }, ink('c', 5, 5, 0.5)]);
  assert.deepEqual(steps.map((s) => s.id), ['a', 'b', 'c']); assert.equal(steps[0].d, 1); assert.ok(steps[1].at > 1 && total > steps[2].at);
  assert.equal(startedAt(steps, 0), 1); assert.equal(startedAt(steps, total), 3); assert.equal(speedFor(30), 1); assert.equal(speedFor(200), 4); assert.equal(speedFor(9999), 8); assert.equal(mmss(65.9), '1:05');
});
test('part of a stroke ends at that part of its length', () => {
  const p = [0, 0, 0.2, 10, 0, 0.4, 10, 30, 0.8];
  assert.deepEqual(partOf(p, 0.25), [0, 0, 0.2, 10, 0, 0.4]); assert.equal(inkLength(partOf(p, 0.5)), 20); assert.equal(partOf(p, 1), p); assert.equal(partOf(p, 0).length, 6); assert.deepEqual(partOf([1, 2, 0.5], 0), [1, 2, 0.5]);
});
test('spotlight: round and box', () => { const l = { x: 0, y: 0, rx: 10, ry: 5 }; assert.ok(!inDark(l, 9, 0)); assert.ok(inDark(l, 9, 4)); assert.ok(!inDark({ ...l, box: true }, 9, 4)); assert.ok(inDark({ ...l, box: true }, 9, 6)); });
test('summary: recap pages win, covered answers and old summaries stay out', () => {
  const pages = [
    { objects: [T('Heat and work', 34), T('Heat flows from hot\nto cold by itself'), T('Answer is 40 J', 20, 500, 100), { id: 'k', type: 'cover', x: 490, y: 90, w: 200, h: 50 }, ink('s', 0, 0, 1)] },
    { objects: [T('What to remember', 34), { id: 'e', type: 'equation', tex: '\\Delta U = Q - W', x: 0, y: 0, w: 1, h: 1, size: 20 }] }, { objects: [] }, { objects: [T('Lesson summary', 32), T('old')] }];
  const p = pointsOf(pages);
  assert.equal(p.length, 2); assert.equal(p[0].ink, true); assert.deepEqual(p[0].points.map((q) => [q.text, q.on]), [['Heat flows from hot to cold by itself', false]]); assert.deepEqual(p[1].points.map((q) => [q.text, q.on]), [['ΔU = Q - W', true]]);
  assert.ok(pointsOf(pages.slice(0, 1))[0].points[0].on);
  assert.equal(summaryText({ title: 'Heat', sub: '11A', pages: p, extra: '- Mind the sign', homework: 'Q 1 to 4', next: '' }), 'Heat\n11A\n\nWhat we covered\n• Heat and work\n\nKey points\n• ΔU = Q - W\n• Mind the sign\n\nHomework\n• Q 1 to 4');
});
test('equations read well as plain text', () => {
  for (const [a, b] of [['v^2 = u^2 + 2as', 'v² = u² + 2as'], ['\\frac{1}{2}mv^2', '½mv²'], ['\\eta = 1 - \\frac{T_2}{T_1}', 'η = 1 - T₂/T₁'], ['F = \\frac{q_1 q_2}{4\\pi\\varepsilon_0 r^2}', 'F = (q₁ q₂)/(4πε₀ r²)'], ['T = 2\\pi\\sqrt{\\frac{l}{g}}', 'T = 2π√(l/g)'], ['\\phi = E A\\cos\\theta \\qquad L = \\frac{n h}{2\\pi}', 'φ = E A cos θ; L = (n h)/(2π)'], ['PV^{\\gamma} = \\text{constant}', 'PV^γ = constant']]) assert.equal(texPlain(a), b);
  const odd = Object.keys(EQ).filter((t) => /[\\{}]|undefined|NaN/.test(texPlain(t))); assert.deepEqual(odd, []);
});
