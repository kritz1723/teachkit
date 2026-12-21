import { test } from 'node:test';
import assert from 'node:assert/strict';
import { flowSegments } from '../js/modules/circuits/wirecurrent.js';

const sum = (segs) => segs.map((g) => ({ a: g.a, b: g.b, I: Math.round(g.I * 1e6) / 1e6 }));

test('out-and-back overlap carries no current; the rest keeps one direction', () => {
  // w1: (0,0) -> (100,0) overshoots, w2 comes back (100,0) -> (60,0) -> (60,50)
  const m = flowSegments([
    { id: 'w1', pts: [[0, 0], [100, 0]], I: 0.2 },
    { id: 'w2', pts: [[100, 0], [60, 0], [60, 50]], I: 0.2 },
  ]);
  assert.deepEqual(sum(m.get('w1')), [{ a: [0, 0], b: [60, 0], I: 0.2 }, { a: [60, 0], b: [100, 0], I: 0 }]);
  assert.deepEqual(sum(m.get('w2')), [{ a: [60, 0], b: [60, 50], I: 0.2 }]);
});

test('same-direction overlap adds up and is drawn once', () => {
  const m = flowSegments([
    { id: 'a', pts: [[0, 10], [50, 10]], I: 0.1 },
    { id: 'b', pts: [[20, 10], [80, 10]], I: 0.3 },
  ]);
  assert.deepEqual(sum(m.get('a')), [{ a: [0, 10], b: [20, 10], I: 0.1 }, { a: [20, 10], b: [50, 10], I: 0.4 }]);
  assert.deepEqual(sum(m.get('b')), [{ a: [50, 10], b: [80, 10], I: 0.3 }]);
});

test('direction is kept for wires drawn right to left and upwards', () => {
  const m = flowSegments([{ id: 'w', pts: [[100, 0], [0, 0], [0, -40]], I: 0.5 }]);
  // +x is rightwards: flowing leftwards is negative; upwards (−y) is negative
  assert.deepEqual(sum(m.get('w')), [{ a: [0, 0], b: [100, 0], I: -0.5 }, { a: [0, -40], b: [0, 0], I: -0.5 }]);
});

test('wires on different lines do not interact; slanted segments pass through', () => {
  const m = flowSegments([
    { id: 'h1', pts: [[0, 0], [10, 0]], I: 1 },
    { id: 'h2', pts: [[0, 5], [10, 5]], I: -1 },
    { id: 's', pts: [[0, 0], [10, 10]], I: 2 },
  ]);
  assert.equal(m.get('h1')[0].I, 1);
  assert.equal(m.get('h2')[0].I, -1);
  assert.deepEqual(m.get('s'), [{ a: [0, 0], b: [10, 10], I: 2, axis: null }]);
});
