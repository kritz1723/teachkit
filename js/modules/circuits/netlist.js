// Netlist extraction: union-find over symbol terminals and junctions joined by wires. Pure.
// Crossing wires are not connected; only wire ends attached to a terminal or junction count.
// All ground symbols share node 0. Other nodes are numbered from 1 in board order.
import { DEFS } from './symbols.js';

export function extractNetlist(objects) {
  const parent = new Map();
  const find = (k) => { while (parent.get(k) !== k) { parent.set(k, parent.get(parent.get(k))); k = parent.get(k); } return k; };
  const add = (k) => { if (!parent.has(k)) parent.set(k, k); };
  const union = (a, b) => { const ra = find(a), rb = find(b); if (ra !== rb) parent.set(rb, ra); };
  const key = (ref) => `${ref.id}:${ref.port}`;

  const syms = objects.filter((o) => o.type === 'symbol' && DEFS[o.kind]);
  for (const s of syms) for (const p of DEFS[s.kind].ports) add(key({ id: s.id, port: p.name }));
  for (const j of objects) if (j.type === 'junction') add(key({ id: j.id, port: 'j' }));
  let wires = 0, dangling = 0;
  for (const w of objects) {
    if (w.type !== 'wire') continue;
    wires++;
    const a = w.from && key(w.from), b = w.to && key(w.to);
    if (a && b && parent.has(a) && parent.has(b)) union(a, b);
    else dangling++;
  }
  const grounds = syms.filter((s) => s.kind === 'ground');
  if (grounds.length) { add('GND'); grounds.forEach((g) => union('GND', key({ id: g.id, port: 'g' }))); }

  const num = new Map(), members = [];
  if (grounds.length) { num.set(find('GND'), 0); members[0] = []; }
  const nodeOf = (k) => {
    const r = find(k);
    if (!num.has(r)) { num.set(r, members.length || (grounds.length ? 1 : 0)); members[num.get(r)] = []; }
    return num.get(r);
  };
  const components = syms.filter((s) => s.kind !== 'ground').map((s) => {
    const pins = {};
    for (const p of DEFS[s.kind].ports) { const n = nodeOf(key({ id: s.id, port: p.name })); pins[p.name] = n; members[n].push(`${s.label || s.id}.${p.name}`); }
    return { id: s.id, kind: s.kind, label: s.label, params: { ...s.params }, pins };
  });
  for (const g of grounds) members[0].push('ground');
  // a terminal alone on its node is not connected to anything
  const loose = components.flatMap((c) => Object.entries(c.pins).filter(([, n]) => members[n].length === 1).map(([p]) => `${c.label || c.kind} ${p}`));
  return { components, nodeCount: members.length, ground: grounds.length > 0, nodes: members, wires, dangling, loose };
}
