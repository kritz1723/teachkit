import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build, cleanGraph, compareCircuits, KINDS } from '../js/modules/circuits/graph.js';
import { extractNetlist } from '../js/modules/circuits/netlist.js';
import { symbolPorts, boxOf, toLocal } from '../js/modules/circuits/symbols.js';
import { SAMPLES } from '../js/modules/circuits/samples.js';

const P = (id, kind, ax, ay, bx, by, more = {}) => ({ id, kind, ax, ay, bx, by, value: '', label: '', closed: false, ...more });
// nets the builder really made, as sets of "part.end"
function netsOf(graph, objects) {
  const syms = objects.filter((o) => o.type === 'symbol'), n = extractNetlist(objects), out = new Map();
  graph.parts.forEach((p, i) => { const c = n.components.find((x) => x.id === syms[i].id); if (c) Object.values(c.pins).forEach((v, e) => out.set(v, [...(out.get(v) || []), `${p.id}.${e ? 'b' : 'a'}`])); });
  return [...out.values()].filter((x) => x.length > 1).map((x) => x.sort().join(' ')).sort();
}
const want = (g) => g.nets.map((x) => [...x].sort().join(' ')).sort();
function tidyCheck(objects) { // wires join where they say, none is laid twice, and none runs through a part
  const pairs = objects.filter((o) => o.type === 'wire').map((w) => [w.from.id + w.from.port, w.to.id + w.to.port].sort().join() + w.pts.length);
  assert.equal(new Set(pairs).size, pairs.length, 'no wire twice');
  const at = (r) => { const o = objects.find((x) => x.id === r.id); return o.type === 'junction' ? o : symbolPorts(o).find((p) => p.name === r.port); };
  for (const w of objects.filter((o) => o.type === 'wire')) {
    const a = at(w.from), b = at(w.to), e = w.pts[w.pts.length - 1], z = (v) => v || 0; // -0 is 0
    assert.deepEqual([w.pts[0], e], [[z(a.x), z(a.y)], [z(b.x), z(b.y)]]);
    for (let i = 1; i < w.pts.length; i++) {
      const [x1, y1] = w.pts[i - 1], [x2, y2] = w.pts[i];
      assert.ok(x1 === x2 || y1 === y2, 'wires are level or upright');
      for (const s of objects.filter((o) => o.type === 'symbol')) for (let t = 0.02; t < 1; t += 0.02) {
        const l = toLocal(s, x1 + (x2 - x1) * t, y1 + (y2 - y1) * t), [bx0, by0, bx1, by1] = boxOf(s.kind);
        assert.ok(!(l.x > bx0 + 2 && l.x < bx1 - 2 && l.y > by0 + 2 && l.y < by1 - 2), `wire through ${s.kind}`);
      }
    }
  }
}

const LOOP = { parts: [P('P1', 'cell', 60, 200, 140, 203, { value: '3 V' }), P('P2', 'switch', 5, 60, 3, 140), P('P3', 'bulb', 70, 4, 150, 0, { value: '5 ohm', label: 'Lamp' })], nets: [['P1.a', 'P2.b'], ['P2.a', 'P3.a'], ['P3.b', 'P1.b']] };
const PARALLEL = { parts: [P('P1', 'battery', 0, 80, 0, 160), P('P2', 'resistor', 150, 80, 150, 160), P('P3', 'resistor', 260, 80, 260, 160), P('P4', 'ammeter', 40, 10, 100, 10), P('P5', 'voltmeter', 360, 80, 360, 160), P('P6', 'ground', 60, 240, 60, 240)],
  nets: [['P1.a', 'P4.a'], ['P4.b', 'P2.a', 'P3.a', 'P5.a'], ['P2.b', 'P3.b', 'P5.b', 'P1.b', 'P6.a']] };

test('a simple loop: connections, values, labels, orientation', () => {
  const { objects, warnings } = build(LOOP), s = objects.filter((o) => o.type === 'symbol');
  assert.deepEqual(netsOf(LOOP, objects), want(LOOP)); assert.deepEqual(warnings, []);
  assert.equal(s[0].params.V, 3); assert.equal(s[2].params.R, 5); assert.equal(s[2].label, 'Lamp'); assert.equal(s[1].rot, 90);
  assert.ok(s.every((o) => o.x % 20 === 0 && o.y % 20 === 0));
  tidyCheck(objects);
});

test('parallel branches with a ground', () => {
  const { objects } = build(PARALLEL);
  assert.deepEqual(netsOf(PARALLEL, objects), want({ nets: PARALLEL.nets.map((n) => n.filter((t) => t !== 'P6.a')) }));
  assert.equal(extractNetlist(objects).loose.length, 0);
  tidyCheck(objects);
  const ends = objects.filter((o) => o.type === 'wire').flatMap((w) => [w.from, w.to]).filter((r) => r.port !== 'j').map((r) => r.id + r.port);
  assert.equal(new Set(ends).size, ends.length, 'wires branch at a dot, never at the end of a part');
});

test('200 random circuits always come out joined as asked', () => {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let untidy = 0;
  for (let k = 0; k < 200; k++) {
    const n = 2 + Math.floor(rnd() * 8), kinds = KINDS.filter((x) => x !== 'ground'), parts = [], nets = Array.from({ length: 2 + Math.floor(rnd() * n) }, () => []);
    for (let i = 0; i < n; i++) {
      const x = rnd() * 600, y = rnd() * 400, a = Math.floor(rnd() * 4) * Math.PI / 2 + (rnd() - 0.5) * 0.5;
      parts.push(P('P' + i, kinds[Math.floor(rnd() * kinds.length)], x, y, x + 60 * Math.cos(a), y + 60 * Math.sin(a)));
      const s = Math.floor(rnd() * nets.length); nets[s].push(`P${i}.a`); nets[(s + 1 + Math.floor(rnd() * (nets.length - 1))) % nets.length].push(`P${i}.b`);
    }
    const g = { parts, nets: nets.filter((x) => x.length > 1) }, { objects, warnings } = build(g);
    assert.deepEqual(netsOf(g, objects), want(g), 'circuit ' + k);
    if (warnings.some((w) => /neatly/.test(w))) untidy++; else tidyCheck(objects);
  }
  assert.ok(untidy < 10, `${untidy} needed a wire drawn straight across`);
});

test('nonsense from a reader is dropped, overlapping nets are joined', () => {
  const g = cleanGraph({ parts: [P('P1', 'cell', 0, 0, 50, 0), P('P1', 'bulb', 0, 0, 1, 1), P('P9', 'transistor', 0, 0, 1, 1), P('P2', 'bulb', 0, 100, 50, 100)], nets: [['P1.a', 'P2.a'], ['P2.a', 'P7.b', 'P1.c'], ['P1.b', 'P2.b'], ['P2.b', 'P1.b']] });
  assert.equal(g.parts.length, 2); assert.equal(g.nets.length, 2); assert.ok(g.warnings.length);
  assert.deepEqual(build({ parts: [], nets: [] }).objects, []);
  assert.equal(build({}).objects.length, 0);
});

test('comparing circuits ignores ids and places, notices wrong joins and polarity', () => {
  const net = (g) => extractNetlist(build(g).objects), a = net(LOOP);
  assert.deepEqual(compareCircuits(a, net({ parts: [...LOOP.parts].reverse(), nets: LOOP.nets })), { parts: 1, same: true });
  assert.equal(compareCircuits(net(PARALLEL), net({ parts: PARALLEL.parts, nets: [['P1.a', 'P4.a', 'P5.a'], ['P4.b', 'P2.a', 'P3.a'], PARALLEL.nets[2]] })).same, false);
  const diode = (x, y) => ({ parts: [P('P1', 'cell', 0, 100, 80, 100), P('P2', 'diode', 0, 0, 80, 0)], nets: [['P1.a', x], ['P1.b', y]] });
  assert.equal(compareCircuits(net(diode('P2.a', 'P2.b')), net(diode('P2.b', 'P2.a'))).same, false);
  assert.ok(compareCircuits(a, net({ parts: LOOP.parts.slice(0, 2), nets: [['P1.a', 'P2.b']] })).parts < 1);
  for (const s of SAMPLES) assert.equal(compareCircuits(extractNetlist(s.build()), extractNetlist(s.build())).same, true);
});
