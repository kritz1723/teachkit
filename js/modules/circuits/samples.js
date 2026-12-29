// Ready-made circuits for trying things out (Board menu > Sample circuits, or ?sample=<id>). Pure.
// Each build() returns fresh page objects: symbols, wires and junctions. A junction with only two
// wires is drawn without a dot, so it doubles as a corner that keeps the wires neat.
import { uuid } from '../../core/scene.js';
import { defaultParams, symbolPorts } from './symbols.js';

const sym = (kind, label, x, y, rot = 0, params = {}) => ({ id: uuid(), type: 'symbol', kind, label, x, y, rot, flip: false, params: { ...defaultParams(kind), ...params } });
const junction = (x, y) => ({ id: uuid(), type: 'junction', x, y });

function routed(a, b, hv) {
  if (Math.abs(a.x - b.x) < 0.01 || Math.abs(a.y - b.y) < 0.01) return [[a.x, a.y], [b.x, b.y]];
  return [[a.x, a.y], hv === 'v' ? [a.x, b.y] : [b.x, a.y], [b.x, b.y]];
}

// wire between two ends: [object, port name] (port omitted for a junction)
function wire([oa, pa], [ob, pb], hv = 'h') {
  const at = (o, p) => (o.type === 'junction' ? { x: o.x, y: o.y } : symbolPorts(o).find((q) => q.name === p));
  const ref = (o, p) => ({ id: o.id, port: o.type === 'junction' ? 'j' : p });
  return { id: uuid(), type: 'wire', hv, from: ref(oa, pa), to: ref(ob, pb), pts: routed(at(oa, pa), at(ob, pb), hv) };
}

// tool: opened with the wire tool so Check and Simulate are on screen
export const SAMPLES = [
  {
    id: 'bulb',
    title: 'Cell, switch and bulb',
    tool: 'wire',
    hint: 'Press Simulate, then tap the switch.',
    build() {
      // the owner's first drawing: cell at the bottom, switch on the left, bulb on top
      const B = sym('cell', 'B1', 300, 400, 0, { V: 1.5 }), S = sym('switch', 'S1', 140, 250, 90), L = sym('bulb', 'L1', 300, 100);
      const J = junction(460, 400);
      return [B, S, L, J,
        wire([B, '+'], [S, 'b']), wire([S, 'a'], [L, 'a'], 'v'), wire([L, 'b'], [J]), wire([J], [B, '-'])];
    },
  },
  {
    id: 'battery',
    title: 'Battery with the switch on top',
    tool: 'wire',
    hint: 'Press Simulate, then tap the switch.',
    build() {
      // the owner's second drawing: battery upright (+ on top), switch on the top wire, bulb on the right
      const B = sym('battery', 'B1', 120, 250, 90, { V: 3 }), S = sym('switch', 'S1', 300, 100), L = sym('bulb', 'Light bulb', 480, 250, 90);
      const J = junction(480, 400);
      return [B, S, L, J,
        wire([B, '+'], [S, 'a'], 'v'), wire([S, 'b'], [L, 'a']), wire([L, 'b'], [J]), wire([J], [B, '-'])];
    },
  },
  {
    id: 'series',
    title: 'Two bulbs in series',
    tool: 'wire',
    hint: 'Press Simulate, then tap the switch: both bulbs share the voltage, so each is dimmer.',
    build() {
      const B = sym('cell', 'B1', 300, 400, 0, { V: 3 }), S = sym('switch', 'S1', 300, 100);
      const L1 = sym('bulb', 'L1', 140, 250, 90), L2 = sym('bulb', 'L2', 460, 250, 90);
      return [B, S, L1, L2,
        wire([B, '+'], [L1, 'b']), wire([L1, 'a'], [S, 'a'], 'v'), wire([S, 'b'], [L2, 'a']), wire([L2, 'b'], [B, '-'], 'v')];
    },
  },
  {
    id: 'parallel',
    title: 'Two bulbs in parallel, with meters',
    tool: 'wire',
    hint: 'Press Simulate, then tap the switch: the current splits between the bulbs; the ammeter reads the total.',
    build() {
      const B = sym('battery', 'B1', 240, 460, 0, { V: 3 }), S = sym('switch', 'S1', 220, 100);
      const A = sym('ammeter', 'A1', 80, 280, 90), L1 = sym('bulb', 'L1', 360, 280, 90), L2 = sym('bulb', 'L2', 520, 280, 90);
      const V = sym('voltmeter', 'V1', 660, 280, 90);
      const J1 = junction(360, 100), J2 = junction(360, 460), J3 = junction(520, 100), J4 = junction(520, 460);
      return [B, S, A, L1, L2, V, J1, J2, J3, J4,
        wire([B, '+'], [A, 'b']), wire([A, 'a'], [S, 'a'], 'v'), wire([S, 'b'], [J1]),
        wire([J1], [L1, 'a']), wire([J1], [J3]), wire([J3], [L2, 'a']),
        wire([L1, 'b'], [J2]), wire([L2, 'b'], [J4]), wire([J4], [J2]), wire([J2], [B, '-']),
        wire([J3], [V, 'a']), wire([J4], [V, 'b'])];
    },
  },
  {
    id: 'two-batteries',
    title: 'Two batteries, three resistors',
    tool: 'wire',
    hint: 'Made for Kirchhoff’s rules: press Kirchhoff to mark the currents and write the equations.',
    build() {
      const E1 = sym('battery', 'E1', 100, 260, 90, { V: 15 }), E2 = sym('battery', 'E2', 540, 260, 90, { V: 11 }), R1 = sym('resistor', 'R1', 200, 100, 0, { R: 3 }), R2 = sym('resistor', 'R2', 440, 100, 0, { R: 2 }), R3 = sym('resistor', 'R3', 320, 260, 90, { R: 3 });
      const T = junction(320, 100), D = junction(320, 420);
      return [E1, E2, R1, R2, R3, T, D,
        wire([E1, '+'], [R1, 'a'], 'v'), wire([R1, 'b'], [T]), wire([T], [R2, 'a']), wire([R2, 'b'], [E2, '+']), wire([T], [R3, 'a']), wire([R3, 'b'], [D]), wire([E1, '-'], [D], 'v'), wire([E2, '-'], [D], 'v')];
    },
  },
];
