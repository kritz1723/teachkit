import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseValue, formatValue } from '../js/modules/circuits/units.js';
import { toWorld, toLocal, symbolPorts, defaultParams } from '../js/modules/circuits/symbols.js';
import { extractNetlist } from '../js/modules/circuits/netlist.js';

test('parseValue understands SI prefixes, units and 4k7 notation', () => {
  const cases = { '4.7k': 4700, '4k7': 4700, '4R7': 4.7, '10': 10, '220nF': 2.2e-7, '1.5 V': 1.5, '2M': 2e6, '3m': 0.003,
    '10 ohm': 10, '100Ω': 100, '50Hz': 50, '1e3': 1000, '0.5': 0.5, '.5': 0.5, '-2': -2, '10 µF': 1e-5, '10uF': 1e-5 };
  for (const [s, v] of Object.entries(cases)) assert.equal(parseValue(s), v, s);
  for (const s of ['', 'abc', '4.7x', 'k']) assert.ok(Number.isNaN(parseValue(s)), s);
});

test('formatValue picks a readable prefix', () => {
  assert.equal(formatValue(4700, 'Ω'), '4.7 kΩ');
  assert.equal(formatValue(1000, 'Ω'), '1 kΩ');
  assert.equal(formatValue(1e-6, 'F'), '1 µF');
  assert.equal(formatValue(2.2e-7, 'F'), '220 nF');
  assert.equal(formatValue(1.5, 'V'), '1.5 V');
  assert.equal(formatValue(0.0123, 'A'), '12.3 mA');
  assert.equal(formatValue(0, 'V'), '0 V');
});

test('rotation and flip round-trip and move terminals', () => {
  for (const rot of [0, 90, 180, 270]) for (const flip of [false, true]) {
    const o = { x: 100, y: 200, rot, flip };
    const w = toWorld(o, 40, 7), l = toLocal(o, w.x, w.y);
    assert.deepEqual([l.x, l.y], [40, 7], `rot ${rot} flip ${flip}`);
  }
  const p = symbolPorts({ kind: 'resistor', x: 0, y: 0, rot: 90 });
  assert.deepEqual(p.map((q) => [q.name, q.x, q.y]), [['a', 0, -40], ['b', 0, 40]]);
});

// battery + switch + bulb in a loop
const sym = (id, kind, label, x) => ({ id, type: 'symbol', kind, label, x, y: 0, rot: 0, flip: false, params: defaultParams(kind) });
const wire = (id, a, ap, b, bp) => ({ id, type: 'wire', pts: [[0, 0], [0, 0]], from: { id: a, port: ap }, to: { id: b, port: bp }, hv: 'h' });
const loop = () => [
  sym('B', 'battery', 'B1', 0), sym('S', 'switch', 'S1', 200), sym('L', 'bulb', 'L1', 400),
  wire('w1', 'B', '+', 'S', 'a'), wire('w2', 'S', 'b', 'L', 'a'), wire('w3', 'L', 'b', 'B', '-'),
];

test('netlist of a simple loop has three nodes and nothing loose', () => {
  const n = extractNetlist(loop());
  assert.equal(n.nodeCount, 3);
  const pins = Object.fromEntries(n.components.map((c) => [c.label, c.pins]));
  assert.equal(pins.B1['+'], pins.S1.a);
  assert.equal(pins.S1.b, pins.L1.a);
  assert.equal(pins.L1.b, pins.B1['-']);
  assert.deepEqual(n.loose, []);
});

test('junctions join three wires; crossing wires without a junction do not', () => {
  const objs = [sym('R1', 'resistor', 'R1', 0), sym('R2', 'resistor', 'R2', 0), sym('R3', 'resistor', 'R3', 0),
    { id: 'J', type: 'junction', x: 0, y: 0 },
    wire('a', 'R1', 'b', 'J', 'j'), wire('b', 'R2', 'b', 'J', 'j'), wire('c', 'R3', 'a', 'J', 'j')];
  const n = extractNetlist(objs);
  const p = Object.fromEntries(n.components.map((c) => [c.label, c.pins]));
  assert.equal(p.R1.b, p.R2.b); assert.equal(p.R2.b, p.R3.a);
  assert.deepEqual(n.loose.sort(), ['R1 a', 'R2 a', 'R3 b']);
  // two wires that merely cross share no terminal: separate nodes
  const x = extractNetlist([sym('A', 'resistor', 'A', 0), sym('B', 'resistor', 'B', 0), wire('w', 'A', 'a', 'A', 'b')]);
  assert.notEqual(x.components[1].pins.a, x.components[0].pins.a);
});

test('ground symbols share node 0 and dangling wires are counted', () => {
  const objs = [...loop(), sym('G', 'ground', '', 0), wire('w4', 'B', '-', 'G', 'g'),
    { id: 'w5', type: 'wire', pts: [[0, 0], [20, 0]], from: { id: 'L', port: 'a' }, to: null, hv: 'h' }];
  const n = extractNetlist(objs);
  assert.ok(n.ground);
  assert.equal(n.components.find((c) => c.label === 'B1').pins['-'], 0);
  assert.equal(n.dangling, 1);
  assert.ok(!n.components.some((c) => c.kind === 'ground'));
});
