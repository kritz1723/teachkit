// Current in each wire, from the solved part currents. Pure.
// Wires inside one node form a small graph between part terminals and junctions. Current that
// leaves a part through a terminal enters the wires there; peeling leaves off the graph gives
// each wire's share. Wires that form a loop among themselves carry nothing here (they are at one
// voltage, so the split is not defined by the circuit).
// Returns Map wireId -> signed current in amperes, positive when conventional current flows from
// the wire's `from` end to its `to` end.
import { DEFS } from './symbols.js';

export function wireCurrents(objects, parts) {
  const syms = new Map(objects.filter((o) => o.type === 'symbol' && DEFS[o.kind]).map((s) => [s.id, s]));
  const key = (r) => `${r.id}:${r.port}`;
  const inject = new Map(); // point -> current entering the wire graph there
  for (const s of syms.values()) {
    const p = parts[s.id];
    if (!p || !Number.isFinite(p.I)) continue;
    const ports = DEFS[s.kind].ports;
    if (ports.length !== 2) continue;
    // the solver's current flows into the first terminal and out of the second
    inject.set(key({ id: s.id, port: ports[0].name }), -p.I);
    inject.set(key({ id: s.id, port: ports[1].name }), p.I);
  }
  const adj = new Map(), edges = [];
  const link = (k, e) => { if (!adj.has(k)) adj.set(k, new Set()); adj.get(k).add(e); };
  for (const w of objects) {
    if (w.type !== 'wire' || !w.from || !w.to) continue;
    const a = key(w.from), b = key(w.to);
    if (a === b) continue;
    const e = { id: w.id, a, b, I: 0, done: false };
    edges.push(e); link(a, e); link(b, e);
  }
  const out = new Map(edges.map((e) => [e.id, 0]));
  const q = [...adj.keys()].filter((k) => adj.get(k).size === 1);
  while (q.length) {
    const k = q.pop(), set = adj.get(k);
    if (!set || set.size !== 1) continue;
    const e = [...set][0];
    const other = e.a === k ? e.b : e.a, I = inject.get(k) || 0;
    // I enters at k and leaves along e towards `other`
    out.set(e.id, e.a === k ? I : -I);
    inject.set(other, (inject.get(other) || 0) + I);
    inject.set(k, 0);
    set.delete(e); adj.get(other).delete(e);
    if (adj.get(other).size === 1) q.push(other);
  }
  return out;
}

// Net current along each piece of conductor, for drawing arrows. Pure.
// Wires can overlap: an L-route that overshoots and the next wire coming back along the same line
// are one piece of metal there, so their currents add (out and back cancel). Each straight
// horizontal or vertical stretch is split where any overlapping wire starts or ends, the signed
// currents on each piece are summed, and the piece is given to the first wire that covers it, so
// it is drawn once. Input: [{ id, pts: [[x,y],...], I }] with I > 0 flowing along pts.
// Returns Map wireId -> [{ a: [x,y], b: [x,y], I, axis }], I > 0 flowing from a to b; axis is
// 'h' or 'v' (a is then the lower x or y) or null for a slanted segment.
export function flowSegments(wires) {
  const out = new Map(wires.map((w) => [w.id, []]));
  const lines = new Map();
  const r = (v) => Math.round(v * 2) / 2;
  for (const w of wires) {
    if (!w.I) continue;
    for (let i = 0; i < w.pts.length - 1; i++) {
      const [x1, y1] = w.pts[i], [x2, y2] = w.pts[i + 1];
      let axis = null;
      if (Math.abs(y1 - y2) < 0.5 && Math.abs(x1 - x2) >= 0.5) axis = 'h';
      else if (Math.abs(x1 - x2) < 0.5 && Math.abs(y1 - y2) >= 0.5) axis = 'v';
      if (!axis) {
        if (Math.hypot(x2 - x1, y2 - y1) >= 0.5) out.get(w.id).push({ a: [x1, y1], b: [x2, y2], I: w.I, axis: null });
        continue;
      }
      const at = axis === 'h' ? r(y1) : r(x1), p = axis === 'h' ? x1 : y1, q = axis === 'h' ? x2 : y2;
      const k = axis + ':' + at;
      if (!lines.has(k)) lines.set(k, { axis, at, segs: [] });
      lines.get(k).segs.push({ lo: Math.min(p, q), hi: Math.max(p, q), s: q > p ? w.I : -w.I, id: w.id });
    }
  }
  for (const { axis, at, segs } of lines.values()) {
    const cuts = [...new Set(segs.flatMap((s) => [s.lo, s.hi]))].sort((m, n) => m - n);
    let run = null;
    const flush = () => { if (run) out.get(run.id).push(run.seg); run = null; };
    for (let i = 0; i < cuts.length - 1; i++) {
      const lo = cuts[i], hi = cuts[i + 1], mid = (lo + hi) / 2;
      const on = segs.filter((s) => s.lo < mid && s.hi > mid);
      if (!on.length) { flush(); continue; }
      const I = on.reduce((t, s) => t + s.s, 0), id = on[0].id;
      if (run && run.id === id && Math.abs(run.seg.I - I) < 1e-12) {
        run.seg.b = axis === 'h' ? [hi, at] : [at, hi];
        continue;
      }
      flush();
      run = { id, seg: { a: axis === 'h' ? [lo, at] : [at, lo], b: axis === 'h' ? [hi, at] : [at, hi], I, axis } };
    }
    flush();
  }
  return out;
}
