// A read drawing -> real circuit parts and wires. Pure, runnable under node --test.
//   graph = { parts: [{ id, kind, ax, ay, bx, by, value, label, closed }], nets: [['P1.a','P2.b'], ...] }
// Points are board units. End `a` is the + end of a cell or battery and the anode of a diode; a
// ground has only `a`. build(graph) lays the parts on the grid roughly where they were drawn and
// routes the wires round them; the electrical connections always follow `nets`.
import { uuid } from '../../core/scene.js';
import { DEFS, defaultParams, symbolPorts, toWorld, boxOf } from './symbols.js';
import { parseValue } from './units.js';

export const G = 20;
export const KINDS = Object.keys(DEFS);
const snap = (v) => Math.round(v / G) * G;
const portName = (kind, end) => DEFS[kind].ports[end === 'b' ? 1 : 0]?.name;

// Drop anything that does not make sense, and say what was dropped.
export function cleanGraph(g) {
  const warnings = [], seen = new Set(), parts = [], used = new Set(), nets = [];
  for (const p of g?.parts || []) {
    if (!DEFS[p.kind] || seen.has(p.id) || ![p.ax, p.ay].every(Number.isFinite)) { warnings.push(`Left out a part I could not use (${p.kind || 'unknown'}).`); continue; }
    const q = { ...p, bx: Number.isFinite(p.bx) ? p.bx : p.ax, by: Number.isFinite(p.by) ? p.by : p.ay };
    seen.add(p.id); parts.push(q);
  }
  const ok = (t) => { const [id, end] = String(t).split('.'), p = parts.find((x) => x.id === id); return !!p && !!portName(p.kind, end) && (end === 'a' || end === 'b'); };
  for (const n of g?.nets || []) {
    // an end listed in two groups joins those groups
    const ends = [...new Set(n.filter(ok))], hit = nets.filter((m) => m.some((t) => ends.includes(t)));
    if (!ends.length) continue;
    const all = [...new Set([...hit.flat(), ...ends])];
    for (const m of hit) nets.splice(nets.indexOf(m), 1);
    nets.push(all); all.forEach((t) => used.add(t));
  }
  const kept = nets.filter((n) => n.length > 1);
  for (const p of parts) for (const end of p.kind === 'ground' ? ['a'] : ['a', 'b']) if (!kept.some((n) => n.includes(`${p.id}.${end}`))) warnings.push(`${p.label || DEFS[p.kind].name}: one end is not connected.`);
  return { parts, nets: kept, warnings: [...new Set(warnings)] };
}

function paramsOf(p) {
  const out = defaultParams(p.kind), first = Object.entries(DEFS[p.kind].params).find(([, d]) => d.unit);
  if (first && p.value) { const v = parseValue(p.value); if (Number.isFinite(v) && v > 0) out[first[0]] = v; }
  if (p.kind === 'switch') out.closed = !!p.closed;
  return out;
}

function layout(parts) {
  const syms = parts.map((p) => {
    const ground = p.kind === 'ground', ang = ground ? 0 : Math.round(Math.atan2(p.by - p.ay, p.bx - p.ax) / (Math.PI / 2)) * 90;
    return { p, x: ground ? p.ax : (p.ax + p.bx) / 2, y: ground ? p.ay + 20 : (p.ay + p.by) / 2, rot: (ang + 360) % 360 };
  });
  // room between parts: spread (or shrink, for a big photo) the drawing so the closest pair just fits
  let near = Infinity;
  for (let i = 0; i < syms.length; i++) for (let j = 0; j < i; j++) near = Math.min(near, Math.max(Math.abs(syms[i].x - syms[j].x), Math.abs(syms[i].y - syms[j].y)));
  const s = Math.min(4, Math.max(0.25, 130 / Math.max(near, 1)));
  const cx = syms.reduce((t, q) => t + q.x, 0) / (syms.length || 1), cy = syms.reduce((t, q) => t + q.y, 0) / (syms.length || 1);
  for (const q of syms) { q.x = cx + (q.x - cx) * s; q.y = cy + (q.y - cy) * s; }
  // nearly in line -> in line
  for (const k of ['x', 'y']) {
    const by = [...syms].sort((a, b) => a[k] - b[k]);
    for (let i = 0; i < by.length;) {
      let j = i + 1;
      while (j < by.length && by[j][k] - by[i][k] < 45) j++;
      const m = snap(by.slice(i, j).reduce((t, q) => t + q[k], 0) / (j - i));
      for (; i < j; i++) by[i][k] = m;
    }
  }
  const half = (q) => { if (q.p.kind === 'ground') return [30, 30]; return q.rot % 180 ? [35, 60] : [60, 35]; };
  for (let pass = 0; pass < 40; pass++) {
    let moved = false;
    for (let i = 0; i < syms.length; i++) for (let j = 0; j < i; j++) {
      const a = syms[j], b = syms[i], [aw, ah] = half(a), [bw, bh] = half(b), dx = b.x - a.x, dy = b.y - a.y;
      if (Math.abs(dx) >= aw + bw || Math.abs(dy) >= ah + bh) continue;
      if (aw + bw - Math.abs(dx) < ah + bh - Math.abs(dy)) b.x += dx < 0 ? -G : G; else b.y += dy < 0 ? -G : G;
      moved = true;
    }
    if (!moved) break;
  }
  return syms;
}

export function build(graph) {
  const { parts, nets, warnings } = cleanGraph(graph);
  const labels = new Set(), count = {};
  const objects = [], byPart = new Map();
  for (const q of layout(parts)) {
    const d = DEFS[q.p.kind];
    let label = d.prefix ? String(q.p.label || '').trim().slice(0, 12) : '';
    if (d.prefix && (!label || labels.has(label))) do label = d.prefix + (count[d.prefix] = (count[d.prefix] || 0) + 1); while (labels.has(label));
    labels.add(label);
    const o = { id: uuid(), type: 'symbol', kind: q.p.kind, label, x: q.x, y: q.y, rot: q.rot, flip: false, params: paramsOf(q.p) };
    objects.push(o); byPart.set(q.p.id, o);
  }
  if (nets.length) wireUp(objects, nets.map((n) => n.map((t) => { const [id, end] = t.split('.'), o = byPart.get(id), name = portName(o.kind, end); return { id: o.id, port: name, ...pick(symbolPorts(o).find((p) => p.name === name)) }; })), warnings);
  return { objects, warnings };
}
const pick = (p) => ({ x: p.x, y: p.y });

// ---------- wires ----------
// Grid search (Dijkstra) for each connection: round the parts, few corners, and never along
// another net's wire. Crossing one at right angles is fine: crossings do not connect.
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
function wireUp(objects, nets, warnings) {
  const syms = objects.slice();
  const xs = syms.map((o) => o.x / G), ys = syms.map((o) => o.y / G), M = 8;
  const X0 = Math.min(...xs) - M, X1 = Math.max(...xs) + M, Y0 = Math.min(...ys) - M, Y1 = Math.max(...ys) + M;
  // grid points as whole numbers (with a spare column each side), which keeps the search quick
  const W = X1 - X0 + 3, K = (x, y) => (y - Y0 + 1) * W + (x - X0 + 1), X = (k) => (k % W) + X0 - 1, Y = (k) => Math.floor(k / W) + Y0 - 1;
  const SIZE = W * (Y1 - Y0 + 3) * 5; // five states a point: just started, or arrived from one of four sides
  const body = new Set(), ends = new Map(), soft = new Set();
  for (const o of syms) {
    const [x0, y0, x1, y1] = boxOf(o.kind);
    for (let lx = -40; lx <= 40; lx += G) for (let ly = -20; ly <= 20; ly += G) {
      const w = toWorld(o, lx, ly), k = K(Math.round(w.x / G), Math.round(w.y / G));
      if (lx > x0 && lx < x1 && ly > y0 && ly < y1) body.add(k); else soft.add(k); // soft: beside a part, where labels go
    }
    for (const p of symbolPorts(o)) ends.set(K(p.x / G, p.y / G), o.id + ':' + p.name);
  }
  for (const k of ends.keys()) body.delete(k);
  const wiredH = new Set(), wiredV = new Set(), knots = new Set(); // grid steps and corners taken by finished nets

  for (const net of [...nets].sort((a, b) => a.length - b.length)) {
    const mine = new Set(net.map((t) => K(t.x / G, t.y / G))), tree = new Map(); // node -> Set of neighbour nodes
    const first = net[0]; tree.set(K(first.x / G, first.y / G), new Set());
    const todo = net.slice(1);
    while (todo.length) {
      const goals = new Set(todo.map((t) => K(t.x / G, t.y / G)));
      for (const k of goals) if (tree.has(k)) goals.delete(k);
      const path = goals.size ? search(tree, goals) : null;
      if (goals.size && !path) { warnings.push('Some wires could not be drawn neatly; please check them.'); straight(net[0], todo[0]); todo.shift(); continue; }
      if (path) for (let i = 0; i < path.length; i++) { const k = path[i]; if (!tree.has(k)) tree.set(k, new Set()); if (i) { tree.get(k).add(path[i - 1]); tree.get(path[i - 1]).add(k); } }
      for (let i = todo.length - 1; i >= 0; i--) if (tree.has(K(todo[i].x / G, todo[i].y / G))) todo.splice(i, 1);
    }
    emit(net, tree);

    function search(from, goals) {
      const best = new Float64Array(SIZE).fill(Infinity), prev = new Int32Array(SIZE).fill(-1), heap = [];
      const push = (c, s) => { heap.push([c, s]); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
      const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[i], heap[c]] = [heap[c], heap[i]]; i = c; } } return t; };
      for (const [k, ns] of from) { if (mine.has(k) && ns.size) continue; /* branch off the wire, where a dot shows, not at a part's end */ best[k * 5] = 0; push(0, k * 5); }
      while (heap.length) {
        const [c, s] = pop();
        if (c > best[s]) continue;
        const k = Math.floor(s / 5), d = (s % 5) - 1, x = X(k), y = Y(k);
        if (goals.has(k)) { const out = [k]; for (let q = prev[s]; q >= 0; q = prev[q]) out.push(Math.floor(q / 5)); return out.reverse(); }
        for (let e = 0; e < 4; e++) {
          if (d >= 0 && e === (d + 2) % 4) continue;
          const nx = x + DIRS[e][0], ny = y + DIRS[e][1], n = K(nx, ny);
          if (nx < X0 || nx > X1 || ny < Y0 || ny > Y1 || body.has(n) || knots.has(n) || (ends.has(n) && !goals.has(n))) continue;
          const seg = K(Math.min(x, nx), Math.min(y, ny));
          if ((e % 2 ? wiredV : wiredH).has(seg)) continue;
          const turned = d >= 0 && d !== e;
          if (turned && (wiredH.has(k) || wiredH.has(K(x - 1, y)) || wiredV.has(k) || wiredV.has(K(x, y - 1)))) continue; // no corner on another net's wire
          const cross = (e % 2 ? wiredH.has(n) || wiredH.has(K(nx - 1, ny)) : wiredV.has(n) || wiredV.has(K(nx, ny - 1))) ? 4 : 0;
          if (cross && (goals.has(n) || from.has(n))) continue;
          const cost = c + 1 + (turned ? 3 : 0) + cross + (soft.has(n) && !goals.has(n) ? 1.5 : 0), t = n * 5 + e + 1;
          if (cost < best[t]) { best[t] = cost; prev[t] = s; push(cost, t); }
        }
      }
      return null;
    }
  }

  // Turn one net's tree of grid steps into wires; a wire bends at most once, so longer runs and
  // places where three meet get junctions.
  function emit(net, tree) {
    const at = new Map(net.map((t) => [K(t.x / G, t.y / G), { id: t.id, port: t.port }])), dirs = (k) => [...tree.get(k)].map((n) => (X(n) !== X(k) ? 'h' : 'v'));
    const keys = new Set([...tree.keys()].filter((k) => at.has(k) || tree.get(k).size !== 2)), isKey = (k) => keys.has(k), isBend = (k) => { const d = dirs(k); return d.length === 2 && d[0] !== d[1]; };
    const ref = (k) => { if (!at.has(k)) { const j = { id: uuid(), type: 'junction', x: X(k) * G, y: Y(k) * G }; objects.push(j); at.set(k, { id: j.id, port: 'j' }); } return at.get(k); };
    const done = new Set(), P = (k) => [X(k) * G, Y(k) * G];
    for (const k of tree.keys()) {
      if (!isKey(k)) continue;
      for (let n of tree.get(k)) {
        if (done.has(k + '|' + n)) continue;
        const stops = [k], start = n; let prev = k;
        while (!isKey(n)) { if (isBend(n)) stops.push(n); const m = [...tree.get(n)].find((q) => q !== prev); prev = n; n = m; }
        stops.push(n); done.add(k + '|' + start); done.add(n + '|' + prev);
        for (let i = 0; i < stops.length - 1;) {
          const j = Math.min(i + 2, stops.length - 1), a = stops[i], b = stops[j], pa = P(a), pb = P(b), mid = j - i === 2 ? P(stops[i + 1]) : null;
          const hv = (mid || pb)[1] === pa[1] ? 'h' : 'v';
          objects.push({ id: uuid(), type: 'wire', hv, from: ref(a), to: ref(b), pts: mid ? [pa, mid, pb] : [pa, pb] });
          i = j;
        }
      }
    }
    for (const [k, ns] of tree) {
      for (const n of ns) (X(n) !== X(k) ? wiredH : wiredV).add(Math.min(k, n));
      if (isKey(k) || isBend(k)) knots.add(k);
    }
  }
  function straight(a, b) { objects.push({ id: uuid(), type: 'wire', hv: 'h', from: { id: a.id, port: a.port }, to: { id: b.id, port: b.port }, pts: a.x === b.x || a.y === b.y ? [[a.x, a.y], [b.x, b.y]] : [[a.x, a.y], [b.x, a.y], [b.x, b.y]] }); }
}

// ---------- comparing two circuits ----------
// Same parts joined the same way? Works on netlists (extractNetlist), whatever the ids, places and
// numbering. Returns { parts: 0..1 right, same: true|false }.
const POLAR = new Set(['cell', 'battery', 'diode']);
export function compareCircuits(want, got) {
  const tally = (n) => n.components.reduce((m, c) => m.set(c.kind, (m.get(c.kind) || 0) + 1), new Map());
  const a = tally(want), b = tally(got);
  let hit = 0;
  for (const [k, n] of a) hit += Math.min(n, b.get(k) || 0);
  const parts = hit / Math.max(want.components.length, got.components.length, 1);
  if (parts < 1 || want.components.length !== got.components.length || want.ground !== got.ground) return { parts, same: false };
  const A = [...want.components].sort((p, q) => a.get(p.kind) - a.get(q.kind)), map = new Map(), back = new Map(), used = new Set();
  if (want.ground) { map.set(0, 0); back.set(0, 0); }
  let tries = 0;
  const bind = (x, y, log) => { if (map.has(x) || back.has(y)) return map.get(x) === y && back.get(y) === x; map.set(x, y); back.set(y, x); log.push([x, y]); return true; };
  const go = (i) => {
    if (i === A.length) return true;
    if (++tries > 200000) return false;
    const [p, q] = Object.values(A[i].pins);
    for (const c of got.components) {
      if (used.has(c.id) || c.kind !== A[i].kind) continue;
      const [r, s] = Object.values(c.pins);
      for (const [u, v] of POLAR.has(c.kind) ? [[r, s]] : [[r, s], [s, r]]) {
        const log = [];
        if (bind(p, u, log) && bind(q, v, log)) { used.add(c.id); if (go(i + 1)) return true; used.delete(c.id); }
        for (const [x, y] of log) { map.delete(x); back.delete(y); }
      }
    }
    return false;
  };
  return { parts, same: go(0) };
}
