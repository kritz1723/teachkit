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
