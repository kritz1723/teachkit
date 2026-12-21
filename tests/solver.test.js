import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractNetlist } from '../js/modules/circuits/netlist.js';
import { defaultParams } from '../js/modules/circuits/symbols.js';
import { solve, brightness, R_INTERNAL } from '../js/modules/circuits/solver.js';

let k = 0;
const sym = (id, kind, params = {}) => ({ id, type: 'symbol', kind, label: id, x: 0, y: 0, rot: 0, flip: false, params: { ...defaultParams(kind), ...params } });
const w = (a, ap, b, bp) => ({ id: 'w' + k++, type: 'wire', pts: [[0, 0], [0, 0]], hv: 'h', from: { id: a, port: ap }, to: { id: b, port: bp } });
const near = (a, b, tol = 1e-3) => assert.ok(Math.abs(a - b) <= tol, `${a} ≉ ${b}`);
const run = (objs) => solve(extractNetlist(objs));

// the owner's circuit: cell, switch, bulb in a loop
const loop = (closed) => [sym('B', 'cell', { V: 1.5 }), sym('S', 'switch', { closed }), sym('L', 'bulb', { R: 10 }),
  w('B', '+', 'S', 'a'), w('S', 'b', 'L', 'a'), w('L', 'b', 'B', '-')];

test('closed switch: the bulb carries I = V / (R + r) and glows', () => {
  const r = run(loop(true)), I = r.parts.L.I;
  near(I, 1.5 / (10 + R_INTERNAL + 1e-3), 1e-4);
  near(r.parts.B.I, -I, 1e-6); // the cell supplies it (current leaves the + pin)
  assert.ok(brightness(r.parts.L.P) > 0.9);
  assert.ok(!r.short);
});

test('open switch: no current, bulb dark', () => {
  const r = run(loop(false));
  near(r.parts.L.I, 0, 1e-6);
  assert.ok(brightness(r.parts.L.P) < 0.01);
});

test('two bulbs in series share the voltage and are dimmer', () => {
  const objs = [sym('B', 'cell', { V: 1.5 }), sym('L1', 'bulb'), sym('L2', 'bulb'),
    w('B', '+', 'L1', 'a'), w('L1', 'b', 'L2', 'a'), w('L2', 'b', 'B', '-')];
  const r = run(objs);
  near(r.parts.L1.I, 1.5 / (20 + R_INTERNAL), 1e-4);
  assert.ok(brightness(r.parts.L1.P) < 0.6);
});

test('parallel resistors through junctions; meters read current and voltage', () => {
  const objs = [sym('B', 'battery', { V: 9 }), sym('A', 'ammeter'), sym('R1', 'resistor', { R: 100 }), sym('R2', 'resistor', { R: 100 }), sym('V', 'voltmeter'),
    { id: 'J1', type: 'junction' }, { id: 'J2', type: 'junction' },
    w('B', '+', 'A', 'a'), w('A', 'b', 'J1', 'j'), w('J1', 'j', 'R1', 'a'), w('J1', 'j', 'R2', 'a'),
    w('R1', 'b', 'J2', 'j'), w('R2', 'b', 'J2', 'j'), w('J2', 'j', 'B', '-'), w('V', 'a', 'J1', 'j'), w('V', 'b', 'J2', 'j')];
  const r = run(objs);
  near(r.parts.A.I, 9 / (50 + R_INTERNAL), 1e-9);       // ideal ammeter: exactly the total current
  near(r.parts.A.V, 0, 1e-9);                           // and no voltage across it
  near(r.parts.R1.I, r.parts.A.I / 2, 1e-9);
  near(r.parts.V.V, 50 * r.parts.A.I, 1e-9);            // ideal voltmeter: across the pair
  near(r.parts.V.I, 0, 1e-12);                          // and takes no current
});

// divider: 9 V battery, two 10 kΩ resistors in series, voltmeter across the lower one
const divider = (Rv) => [sym('B', 'battery', { V: 9 }), sym('R1', 'resistor', { R: 10e3 }), sym('R2', 'resistor', { R: 10e3 }), sym('V', 'voltmeter', Rv ? { R: Rv } : {}),
  w('B', '+', 'R1', 'a'), w('R1', 'b', 'R2', 'a'), w('R2', 'b', 'B', '-'), w('V', 'a', 'R2', 'a'), w('V', 'b', 'R2', 'b')];

test('meters are ideal by default', () => {
  assert.equal(defaultParams('ammeter').R, 0);
  assert.equal(defaultParams('voltmeter').R, 0);
  near(run(divider()).parts.V.V, 4.5, 1e-4); // no loading: half the voltage
});

test('a voltmeter given an internal resistance loads the circuit', () => {
  // 10 kΩ meter in parallel with 10 kΩ = 5 kΩ: reads 9 × 5 / 15 = 3 V instead of 4.5 V
  near(run(divider(10e3)).parts.V.V, 3, 1e-3);
});

test('an ammeter given an internal resistance drops some voltage', () => {
  const objs = [sym('B', 'cell', { V: 1.5 }), sym('A', 'ammeter', { R: 5 }), sym('L', 'bulb', { R: 10 }),
    w('B', '+', 'A', 'a'), w('A', 'b', 'L', 'a'), w('L', 'b', 'B', '-')];
  const r = run(objs);
  near(r.parts.A.I, 1.5 / (15 + R_INTERNAL), 1e-6);
  near(r.parts.A.V, 5 * r.parts.A.I, 1e-6);
});

test('two ideal ammeters in series read the same current', () => {
  const objs = [sym('B', 'cell', { V: 1.5 }), sym('A1', 'ammeter'), sym('A2', 'ammeter'), sym('L', 'bulb', { R: 10 }),
    w('B', '+', 'A1', 'a'), w('A1', 'b', 'A2', 'a'), w('A2', 'b', 'L', 'a'), w('L', 'b', 'B', '-')];
  const r = run(objs);
  near(r.parts.A1.I, 1.5 / (10 + R_INTERNAL), 1e-9);
  near(r.parts.A2.I, r.parts.A1.I, 1e-9);
});

test('diode conducts forwards only', () => {
  const fwd = run([sym('B', 'cell', { V: 1.5 }), sym('D', 'diode'), sym('R', 'resistor', { R: 100 }),
    w('B', '+', 'D', 'anode'), w('D', 'cathode', 'R', 'a'), w('R', 'b', 'B', '-')]);
  assert.ok(fwd.parts.D.on);
  near(fwd.parts.R.I, (1.5 - 0.7) / (100 + 0.5 + R_INTERNAL), 1e-4);
  const rev = run([sym('B', 'cell', { V: 1.5 }), sym('D', 'diode'), sym('R', 'resistor', { R: 100 }),
    w('B', '+', 'D', 'cathode'), w('D', 'anode', 'R', 'a'), w('R', 'b', 'B', '-')]);
  assert.ok(!rev.parts.D.on);
  near(rev.parts.R.I, 0, 1e-6);
});

test('a wire straight across the cell is flagged as a short circuit', () => {
  const r = run([sym('B', 'cell'), sym('S', 'switch', { closed: true }), w('B', '+', 'S', 'a'), w('S', 'b', 'B', '-')]);
  assert.ok(r.short);
});

test('parts not in a loop and floating nodes do not break the solver', () => {
  const r = run([sym('B', 'cell'), sym('R', 'resistor'), w('B', '+', 'R', 'a')]);
  near(r.parts.R.I, 0, 1e-6);
  assert.ok(Object.values(r.parts).every((p) => Number.isFinite(p.I)));
});

// ---- wire currents (direction arrows) ----
import { wireCurrents } from '../js/modules/circuits/wirecurrent.js';

test('wire currents: conventional current leaves the cell + and returns to −', () => {
  const objs = loop(true), r = run(objs), wi = wireCurrents(objs, r.parts);
  const I = r.parts.L.I, [w1, w2, w3] = objs.slice(3);
  near(wi.get(w1.id), I, 1e-6); // B+ -> S.a: from -> to
  near(wi.get(w2.id), I, 1e-6); // S.b -> L.a
  near(wi.get(w3.id), I, 1e-6); // L.b -> B-
  const flipped = { ...w1, from: w1.to, to: w1.from }; // same wire drawn the other way
  near(wireCurrents([...objs.slice(0, 3), flipped, w2, w3], r.parts).get(w1.id), -I, 1e-6);
});

test('wire currents: open switch carries nothing', () => {
  const objs = loop(false), wi = wireCurrents(objs, run(objs).parts);
  for (const v of wi.values()) near(v, 0, 1e-6);
});

test('wire currents split and rejoin through junctions', () => {
  const J1 = { id: 'J1', type: 'junction', x: 0, y: 0 }, J2 = { id: 'J2', type: 'junction', x: 0, y: 0 };
  const objs = [sym('B', 'cell', { V: 1.5 }), sym('L1', 'bulb', { R: 10 }), sym('L2', 'bulb', { R: 10 }), J1, J2,
    w('B', '+', 'J1', 'j'), w('J1', 'j', 'L1', 'a'), w('J1', 'j', 'L2', 'a'),
    w('L1', 'b', 'J2', 'j'), w('L2', 'b', 'J2', 'j'), w('J2', 'j', 'B', '-')];
  const r = run(objs), wi = wireCurrents(objs, r.parts), ws = objs.filter((o) => o.type === 'wire');
  const half = r.parts.L1.I;
  assert.ok(half > 0.05);
  near(wi.get(ws[0].id), 2 * half, 1e-6); // trunk into the junction
  near(wi.get(ws[1].id), half, 1e-6);
  near(wi.get(ws[2].id), half, 1e-6);
  near(wi.get(ws[5].id), 2 * half, 1e-6); // trunk back to −
});

// ---- sample circuits ----
import { SAMPLES } from '../js/modules/circuits/samples.js';

test('sample circuits are complete, light up when switched on, and carry current the right way', () => {
  for (const s of SAMPLES) {
    const objs = s.build(), net = extractNetlist(objs);
    assert.deepEqual(net.loose, [], `${s.id}: loose ends`);
    assert.equal(net.dangling, 0, `${s.id}: dangling wires`);
    // every wire is drawn along grid lines (no diagonals)
    for (const w of objs.filter((o) => o.type === 'wire')) for (let i = 1; i < w.pts.length; i++)
      assert.ok(w.pts[i][0] === w.pts[i - 1][0] || w.pts[i][1] === w.pts[i - 1][1], `${s.id}: diagonal wire`);
    const off = solve(net), bulbs = net.components.filter((c) => c.kind === 'bulb');
    for (const b of bulbs) assert.ok(brightness(off.parts[b.id].P) < 0.01, `${s.id}: lit while off`);
    for (const o of objs) if (o.kind === 'switch') o.params.closed = true;
    const on = solve(extractNetlist(objs));
    for (const b of bulbs) assert.ok(brightness(on.parts[b.id].P) > 0.2, `${s.id}: ${b.label} not lit`);
    assert.ok(!on.short, `${s.id}: short`);
    // with the switch on, every wire except the voltmeter's carries current (arrows everywhere)
    const wi = wireCurrents(objs, on.parts), meter = new Set(objs.filter((o) => o.kind === 'voltmeter').map((o) => o.id));
    for (const w of objs.filter((o) => o.type === 'wire')) {
      const toMeter = [w.from.id, w.to.id].some((id) => meter.has(id));
      if (!toMeter) assert.ok(Math.abs(wi.get(w.id)) > 1e-3, `${s.id}: a wire shows no current`);
    }
  }
});

test('parallel sample: the ammeter reads the sum of the two bulb currents', () => {
  const objs = SAMPLES.find((s) => s.id === 'parallel').build();
  for (const o of objs) if (o.kind === 'switch') o.params.closed = true;
  const net = extractNetlist(objs), r = solve(net), by = (l) => r.parts[net.components.find((c) => c.label === l).id];
  near(Math.abs(by('A1').I), Math.abs(by('L1').I) + Math.abs(by('L2').I), 1e-4);
  near(Math.abs(by('V1').V), Math.abs(by('L2').V), 1e-3);
});
