import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanLines, sizeFor, stack, requestBody, SCHEMA } from '../js/modules/board/handwriting.js';
import { charge, estimate, loadLedger } from '../js/core/claude.js';
test('handwriting: a reading is cleaned before it is used', () => {
  const l = cleanLines({ lines: [{ kind: 'math', text: ' $v = u + at$ ', x0: 90, x1: 10, y0: -5, y1: 900 }, { kind: 'x', text: 'hi' }, { text: '  ' }, null, { text: 5 }] }, 100, 200);
  assert.equal(l.length, 2); assert.deepEqual([l[0].kind, l[0].text, l[0].x0, l[0].x1, l[0].y0, l[0].y1], ['math', 'v = u + at', 10, 90, 0, 200]); assert.equal(l[1].kind, 'text'); assert.deepEqual(cleanLines(null, 1, 1), []);
});
test('handwriting: lines keep their place but never cover each other', () => {
  const [a, b, c] = stack([{ x0: 0, y0: 0, y1: 20, w: 100, h: 40 }, { x0: 0, y0: 22, y1: 40, w: 100, h: 40 }, { x0: 300, y0: 22, y1: 40, w: 50, h: 20 }], 5);
  assert.ok(b.y >= a.y + 45); assert.equal(c.y, 21); assert.equal(sizeFor([{ y0: 0, y1: 1000 }]), 60);
});
test('handwriting: costs are kept apart from reading circuits but share the monthly limit', () => {
  const l = loadLedger({ getItem: () => null }); charge(l, 'claude-opus-5-6', 0.01, '2026-12', 'write:');
  assert.equal(l.months['2026-12'].usd, 0.01); assert.equal(l.models['claude-opus-5-6'], undefined); assert.equal(estimate('claude-opus-5-6', 10, 10, l, { job: 'write:' }), 0.01);
  assert.equal(requestBody('m', 'x', 1, 1).output_config.format.schema, SCHEMA);
});
