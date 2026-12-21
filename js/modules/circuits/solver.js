// DC circuit solver (modified nodal analysis with Norton-form sources). Pure, runnable under node --test.
// Input: a netlist from extractNetlist(). Node 0 is the reference (ground, or the first node).
// Models: resistor/bulb R; switch closed 1 mΩ / open (absent); meters ideal unless given an internal
// resistance R (ammeter: an exact short with its own current unknown; voltmeter: open, takes no current);
// inductor 1 mΩ (DC); capacitor open (DC); cell/battery V with 0.05 Ω internal resistance;
// diode: 0.7 V drop + 0.5 Ω when forward biased, open otherwise; AC: instantaneous V·sin(2πft).
export const R_SMALL = 1e-3, R_INTERNAL = 0.05, G_LEAK = 1e-9, DIODE_VF = 0.7, DIODE_RON = 0.5;
export const SHORT_CIRCUIT_A = 5;

function solveLinear(A, b) {
  const n = b.length;
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]]; [b[c], b[p]] = [b[p], b[c]];
    const d = A[c][c];
    if (Math.abs(d) < 1e-18) continue;
    for (let r = c + 1; r < n; r++) {
      const f = A[r][c] / d;
      if (!f) continue;
      for (let k = c; k < n; k++) A[r][k] -= f * A[c][k];
      b[r] -= f * b[c];
    }
  }
  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = b[r];
    for (let k = r + 1; k < n; k++) s -= A[r][k] * x[k];
    x[r] = Math.abs(A[r][r]) < 1e-18 ? 0 : s / A[r][r];
  }
  return x;
}

const pinsOf = (c) => Object.values(c.pins); // [a, b] in definition order (cell: +, -)

// Element stamps: conductance G between a and b, plus a current source J pushed from b into a.
function element(c, diodeOn, t) {
  const p = c.params || {};
  switch (c.kind) {
    case 'resistor': case 'bulb': return { G: 1 / Math.max(p.R || 1, R_SMALL) };
    case 'switch': return p.closed ? { G: 1 / R_SMALL } : null;
    case 'inductor': return { G: 1 / R_SMALL };
    case 'ammeter': return p.R > 0 ? { G: 1 / p.R } : { short: true };
    case 'voltmeter': return p.R > 0 ? { G: 1 / p.R } : null;
    case 'capacitor': return null;
    case 'cell': case 'battery': return { G: 1 / R_INTERNAL, J: (p.V || 0) / R_INTERNAL };
    case 'ac': return { G: 1 / R_INTERNAL, J: ((p.V || 0) * Math.sin(2 * Math.PI * (p.f || 50) * t)) / R_INTERNAL };
    case 'diode': return diodeOn.has(c.id) ? { G: 1 / DIODE_RON, J: DIODE_VF / DIODE_RON } : { G: G_LEAK };
    default: return null;
  }
}

export function solve(net, { t = 0 } = {}) {
  const n = Math.max(net.nodeCount, 1), comps = net.components;
  const diodeOn = new Set();
  let V = new Array(n).fill(0), shortI = new Map();
  for (let iter = 0; iter < 25; iter++) {
    // unknowns: node voltages 1..n-1, then one current for each ideal short (ideal ammeters)
    const shorts = comps.filter((c) => element(c, diodeOn, t)?.short);
    const m = n - 1, size = m + shorts.length;
    const A = Array.from({ length: size }, () => new Array(size).fill(0)), b = new Array(size).fill(0);
    const stampG = (i, j, g) => {
      if (i > 0) A[i - 1][i - 1] += g;
      if (j > 0) A[j - 1][j - 1] += g;
      if (i > 0 && j > 0) { A[i - 1][j - 1] -= g; A[j - 1][i - 1] -= g; }
    };
    for (let i = 1; i < n; i++) A[i - 1][i - 1] += G_LEAK; // keeps floating parts solvable
    for (const c of comps) {
      const e = element(c, diodeOn, t);
      if (!e || e.short) continue;
      const [a, bb] = pinsOf(c);
      stampG(a, bb, e.G);
      if (e.J) { if (a > 0) b[a - 1] += e.J; if (bb > 0) b[bb - 1] -= e.J; }
    }
    shorts.forEach((c, j) => {
      // current I (a -> b) leaves node a and enters node b; and V(a) - V(b) = 0
      const [a, bb] = pinsOf(c), q = m + j;
      if (a > 0) { A[a - 1][q] += 1; A[q][a - 1] += 1; }
      if (bb > 0) { A[bb - 1][q] -= 1; A[q][bb - 1] -= 1; }
    });
    const x = solveLinear(A, b);
    V = [0, ...x.slice(0, m)];
    shortI = new Map(shorts.map((c, j) => [c.id, x[m + j]]));
    let changed = false;
    for (const c of comps) if (c.kind === 'diode') {
      const [a, k] = pinsOf(c), on = diodeOn.has(c.id), fwd = V[a] - V[k];
      if (!on && fwd > DIODE_VF + 1e-6) { diodeOn.add(c.id); changed = true; }
      else if (on && fwd < DIODE_VF - 1e-6) { diodeOn.delete(c.id); changed = true; }
    }
    if (!changed) break;
  }
  const parts = {};
  let short = false;
  for (const c of comps) {
    const [a, bb] = pinsOf(c), e = element(c, diodeOn, t), dv = V[a] - V[bb];
    // current through the part from its first pin to its second (cells: + to -, so negative when supplying)
    const I = e?.short ? shortI.get(c.id) || 0 : e ? e.G * dv - (e.J || 0) : 0;
    const P = c.kind === 'cell' || c.kind === 'battery' || c.kind === 'ac' ? -I * dv : I * dv;
    if ((c.kind === 'cell' || c.kind === 'battery') && Math.abs(I) > SHORT_CIRCUIT_A) short = true;
    parts[c.id] = { I, V: dv, P, on: c.kind === 'diode' ? diodeOn.has(c.id) : undefined };
  }
  return { V, parts, short };
}

// Bulb brightness 0..1 from its power (a 1.5 V cell on a 10 Ω bulb is full brightness).
export const brightness = (P) => Math.max(0, Math.min(1, Math.sqrt(Math.max(P, 0) / 0.2)));
