// Circuit symbol definitions. Drawn in local coordinates with terminals at x = ±40 (4 grid cells)
// as SVG path data, so the same data draws on the canvas (Path2D) and in toolbar icons. Pure.
const C = (cx, cy, r) => `M${cx + r} ${cy}A${r} ${r} 0 1 0 ${cx - r} ${cy}A${r} ${r} 0 1 0 ${cx + r} ${cy}`;
const LEADS = (i) => `M-40 0H${-i}M${i} 0H40`;
const AB = [{ name: 'a', x: -40, y: 0 }, { name: 'b', x: 40, y: 0 }];
let resistorStyle = 'box';
export const setResistorStyle = (s) => { resistorStyle = s === 'zigzag' ? 'zigzag' : 'box'; };

export const DEFS = {
  cell: {
    name: 'Cell', prefix: 'B', params: { V: { label: 'Voltage', unit: 'V', def: 1.5 } },
    ports: [{ name: '+', x: -40, y: 0 }, { name: '-', x: 40, y: 0 }],
    paths: () => [{ d: LEADS(4) + 'M-4 -16V16' }, { d: 'M4 -8V8', w: 5 }, { d: 'M-17 -13h7M-13.5 -16.5v7', w: 1.5 }],
  },
  battery: {
    name: 'Battery', prefix: 'B', params: { V: { label: 'Voltage', unit: 'V', def: 9 } },
    ports: [{ name: '+', x: -40, y: 0 }, { name: '-', x: 40, y: 0 }],
    paths: () => [{ d: LEADS(12) + 'M-12 -16V16M4 -16V16' }, { d: 'M-4 -8V8M12 -8V8', w: 5 }, { d: 'M-25 -13h7M-21.5 -16.5v7', w: 1.5 }],
  },
  switch: {
    name: 'Switch', prefix: 'S', params: { closed: { label: 'Closed', type: 'bool', def: false } }, ports: AB,
    paths: (p) => [{ d: LEADS(16) + (p.closed ? 'M-16 0H16' : 'M-16 0L13 -15') }, { d: C(-16, 0, 2.8) + C(16, 0, 2.8), fill: true }],
  },
  bulb: {
    name: 'Bulb', prefix: 'L', params: { R: { label: 'Resistance', unit: 'Ω', def: 10 } }, ports: AB,
    // filament lamp: circle with a coiled filament between the leads
    paths: () => [{ d: LEADS(14) + C(0, 0, 14) + 'M-14 0H-10.5A3.5 3.5 0 1 1 -3.5 0A3.5 3.5 0 1 1 3.5 0A3.5 3.5 0 1 1 10.5 0H14', w: 2 }],
  },
  resistor: {
    name: 'Resistor', prefix: 'R', params: { R: { label: 'Resistance', unit: 'Ω', def: 1000 } }, ports: AB,
    paths: () => [{ d: resistorStyle === 'zigzag' ? 'M-40 0H-24L-20 -9L-12 9L-4 -9L4 9L12 -9L20 9L24 0H40' : LEADS(24) + 'M-24 -8H24V8H-24Z' }],
  },
  capacitor: {
    name: 'Capacitor', prefix: 'C', params: { C: { label: 'Capacitance', unit: 'F', def: 1e-6 } }, ports: AB,
    paths: () => [{ d: LEADS(5) + 'M-5 -14V14M5 -14V14' }],
  },
  inductor: {
    name: 'Inductor', prefix: 'L', params: { L: { label: 'Inductance', unit: 'H', def: 1e-3 } }, ports: AB,
    paths: () => [{ d: LEADS(24) + 'M-24 0A6 6 0 0 1 -12 0A6 6 0 0 1 0 0A6 6 0 0 1 12 0A6 6 0 0 1 24 0' }],
  },
  diode: {
    name: 'Diode', prefix: 'D', params: {},
    ports: [{ name: 'anode', x: -40, y: 0 }, { name: 'cathode', x: 40, y: 0 }],
    paths: () => [{ d: LEADS(10) + 'M10 -10V10' }, { d: 'M-10 -10L10 0L-10 10Z', fill: true }],
  },
  ammeter: {
    name: 'Ammeter', prefix: 'A', params: { R: { label: 'Internal resistance', unit: 'Ω', def: 0, ideal: 'Ideal ammeter (no resistance)' } }, ports: AB, letter: 'A',
    paths: () => [{ d: LEADS(14) + C(0, 0, 14) }],
  },
  voltmeter: {
    name: 'Voltmeter', prefix: 'V', params: { R: { label: 'Internal resistance', unit: 'Ω', def: 0, ideal: 'Ideal voltmeter (takes no current)' } }, ports: AB, letter: 'V',
    paths: () => [{ d: LEADS(14) + C(0, 0, 14) }],
  },
  ac: {
    name: 'AC supply', prefix: 'AC', params: { V: { label: 'Voltage (peak)', unit: 'V', def: 5 }, f: { label: 'Frequency', unit: 'Hz', def: 50 } }, ports: AB,
    paths: () => [{ d: LEADS(14) + C(0, 0, 14) + 'M-8 0C-6 -9 -2 -9 0 0S6 9 8 0' }],
  },
  ground: {
    name: 'Ground', prefix: '', params: {}, ports: [{ name: 'g', x: 0, y: -20 }], box: [-16, -22, 16, 16],
    paths: () => [{ d: 'M0 -20V0M-14 0H14M-9 6H9M-4 12H4' }],
  },
};

export const BOX = [-40, -16, 40, 16];
export const boxOf = (kind) => DEFS[kind]?.box || BOX;
export const defaultParams = (kind) => Object.fromEntries(Object.entries(DEFS[kind].params).map(([k, p]) => [k, p.def]));

// local -> world: flip (mirror x), then rotate by rot degrees, then move to (x, y).
export function toWorld(o, lx, ly) {
  if (o.flip) lx = -lx;
  switch (((o.rot || 0) % 360 + 360) % 360) {
    case 90: return { x: o.x - ly, y: o.y + lx };
    case 180: return { x: o.x - lx, y: o.y - ly };
    case 270: return { x: o.x + ly, y: o.y - lx };
    default: return { x: o.x + lx, y: o.y + ly };
  }
}
export function toLocal(o, x, y) {
  let dx = x - o.x, dy = y - o.y, lx, ly;
  switch (((o.rot || 0) % 360 + 360) % 360) {
    case 90: lx = dy; ly = -dx; break;
    case 180: lx = -dx; ly = -dy; break;
    case 270: lx = -dy; ly = dx; break;
    default: lx = dx; ly = dy;
  }
  return { x: o.flip ? -lx : lx, y: ly };
}

export function symbolPorts(o) {
  return (DEFS[o.kind]?.ports || []).map((p) => ({ name: p.name, ...toWorld(o, p.x, p.y), kind: 'terminal' }));
}

export function iconSVG(kind) {
  const d = DEFS[kind], [x0, y0, x1, y1] = boxOf(kind);
  const body = d.paths(defaultParams(kind)).map((p) =>
    `<path d="${p.d}" ${p.fill ? 'fill="currentColor" stroke="none"' : `fill="none" stroke="currentColor" stroke-width="${(p.w || 2) * 1.4}"`}/>`).join('');
  const letter = d.letter ? `<text x="0" y="7" text-anchor="middle" font-size="20" font-weight="600" fill="currentColor" stroke="none" font-family="system-ui,sans-serif">${d.letter}</text>` : '';
  return `<svg viewBox="${x0 - 4} ${y0 - 4} ${x1 - x0 + 8} ${y1 - y0 + 8}" aria-hidden="true" style="width:34px;height:22px">${body}${letter}</svg>`;
}
