// Kirchhoff's rules on a circuit drawn on the board. The sheet keeps its own copy of the circuit, marks
// the junctions, currents and loops on it, and writes one equation at a time.
import { text, line, arrow, dot, INK, SOFT, BLUE, RED, GREEN, ORANGE, PURPLE, n, sim, check, acts } from '../sims/simkit.js';
import { button, press, act } from '../sims/steps.js';
import { extractNetlist } from '../circuits/netlist.js';
import { wireCurrents, flowSegments } from '../circuits/wirecurrent.js';
import { symbolPorts } from '../circuits/symbols.js';
import { formatValue } from '../circuits/units.js';
import { SAMPLES } from '../circuits/samples.js';

const SUBS = '₀₁₂₃₄₅₆₇₈₉', low = (s) => String(s).replace(/\d/g, (d) => SUBS[d]), MOST = 8;
const USED = new Set(['cell', 'battery', 'resistor', 'bulb', 'switch', 'ammeter']), WHY = { diode: 'a diode', ac: 'an AC supply', capacitor: 'a capacitor', inductor: 'an inductor' };

// a row of numbers for each equation, the last one the right-hand side; null when there is no single answer
export function gauss(rows) {
  const A = rows.map((r) => [...r]), m = A.length, big = Math.max(1e-12, ...A.flat().map(Math.abs));
  for (let i = 0; i < m; i++) {
    let p = i; for (let j = i + 1; j < m; j++) if (Math.abs(A[j][i]) > Math.abs(A[p][i])) p = j;
    if (Math.abs(A[p][i]) < 1e-12 * big) return null; [A[i], A[p]] = [A[p], A[i]];
    for (let j = 0; j < m; j++) if (j !== i) { const f = A[j][i] / A[i][i]; for (let k = i; k <= m; k++) A[j][k] -= f * A[i][k]; }
  }
  return A.map((r, i) => r[m] / r[i]);
}

// { error } or { branches, junctions, loops, I, marks }. `turned`: first part ids of branches whose arrow the teacher turned round.
export function kirchhoff(objects, turned = []) {
  const net = extractNetlist(objects), syms = new Map(objects.filter((o) => o.type === 'symbol').map((o) => [o.id, o])), odd = net.components.find((c) => WHY[c.kind]);
  if (!net.components.length) return { error: 'Draw a circuit first, with parts and wires.' };
  if (odd) return { error: `This works with batteries and resistances, not with ${WHY[odd.kind]}.` };
  let edges = net.components.filter((c) => USED.has(c.kind) && (c.kind !== 'switch' || c.params.closed)).map((c) => { const [a, b] = Object.values(c.pins), src = c.kind === 'cell' || c.kind === 'battery'; return { id: c.id, kind: c.kind, label: c.label, a, b, V: src ? c.params.V : 0, R: c.kind === 'resistor' || c.kind === 'bulb' || c.kind === 'ammeter' ? c.params.R || 0 : 0 }; }).filter((e) => e.a !== e.b);
  const deg = (l) => { const d = new Map(); for (const e of l) for (const k of [e.a, e.b]) d.set(k, (d.get(k) || 0) + 1); return d; };
  for (;;) { const d = deg(edges), keep = edges.filter((e) => d.get(e.a) > 1 && d.get(e.b) > 1); if (keep.length === edges.length) break; edges = keep; } // dead ends carry nothing
  if (!edges.length) return { error: 'No complete loop. Join the parts all the way round, and close the switches.' };
  // only the part of the drawing joined to a battery
  const start = edges.find((e) => e.V); if (!start) return { error: 'There is no battery in the loop, so no current flows.' };
  const near = new Set([start.a]); for (let k = -1; k !== near.size;) { k = near.size; for (const e of edges) if (near.has(e.a) || near.has(e.b)) near.add(e.a).add(e.b); }
  edges = edges.filter((e) => near.has(e.a));
  const d = deg(edges), nodes = [...d.keys()].filter((k) => d.get(k) > 2), used = new Set(), branches = [];
  const walk = (from, e) => { const parts = []; let at = from; for (;;) { used.add(e); const dir = e.a === at ? 1 : -1; parts.push({ e, dir }); at = dir > 0 ? e.b : e.a; if (at === from && !nodes.length) break; if (nodes.includes(at)) break; e = edges.find((q) => !used.has(q) && (q.a === at || q.b === at)); } branches.push({ from, to: at, parts, key: parts.map((q) => q.e.id).sort()[0] }); };
  if (nodes.length) for (const k of nodes) for (const e of edges) { if (!used.has(e) && (e.a === k || e.b === k)) walk(k, e); } else walk(edges[0].a, edges[0]);
  if (branches.length > MOST) return { error: `This circuit has ${branches.length} different currents. Try one with ${MOST} or fewer.` };
  for (const b of branches) { b.E = b.parts.reduce((s, q) => s - q.dir * q.e.V, 0); b.R = b.parts.reduce((s, q) => s + q.e.R, 0); }

  // every way round, shortest first; keep those that are not made of the ones already kept
  const port = (q, end) => { const p = symbolPorts(syms.get(q.e.id)); return p[(q.dir > 0) === (end === 'in') ? 0 : 1]; };
  const path = (c) => c.flatMap(({ b, dir }) => (dir > 0 ? branches[b].parts : [...branches[b].parts].reverse().map((q) => ({ e: q.e, dir: -q.dir }))));
  const outline = (c) => path(c).flatMap((q) => [port(q, 'in'), port(q, 'out')]), round = (c) => { const p = outline(c); return p.reduce((s, q, i) => { const r = p[(i + 1) % p.length]; return s + q.x * r.y - r.x * q.y; }, 0) / 2; };
  const long = (c) => { const p = outline(c); return p.reduce((s, q, i) => { const r = p[(i + 1) % p.length]; return s + Math.abs(q.x - r.x) + Math.abs(q.y - r.y); }, 0); };
  const rounds = [], seek = (first, at, c, seen) => { branches.forEach((b, i) => { if (i < c[0].b || c.some((q) => q.b === i)) return; for (const [f, t, dir] of [[b.from, b.to, 1], [b.to, b.from, -1]]) if (f === at) { if (t === first) rounds.push([...c, { b: i, dir }]); else if (!seen.has(t)) seek(first, t, [...c, { b: i, dir }], new Set([...seen, t])); } }); };
  branches.forEach((b, i) => { if (b.from === b.to) rounds.push([{ b: i, dir: 1 }]); else seek(b.from, b.to, [{ b: i, dir: 1 }], new Set([b.from, b.to])); });
  rounds.sort((a, b) => a.length - b.length || long(a) - long(b));
  const want = branches.length - Math.max(nodes.length, 1) + 1, base = [], loops = [];
  for (const c of rounds) { let m = c.reduce((s, q) => s ^ (1 << q.b), 0); for (const [top, v] of base) if (m & top) m ^= v; if (!m) continue; base.push([1 << (31 - Math.clz32(m)), m]); base.sort((a, b) => b[0] - a[0]); loops.push(c); if (loops.length === want) break; }
  for (let i = 0; i < loops.length; i++) if (round(loops[i]) < 0) loops[i] = [...loops[i]].reverse().map((q) => ({ b: q.b, dir: -q.dir })); // clockwise on the board
  const middle = (c) => { const p = outline(c); return { x: p.reduce((s, q) => s + q.x, 0) / p.length, y: p.reduce((s, q) => s + q.y, 0) / p.length }; };
  loops.sort((a, b) => middle(a).x - middle(b).x || middle(a).y - middle(b).y);

  const B = branches.length, rows = [];
  for (const k of nodes.slice(0, -1)) { const r = Array(B + 1).fill(0); branches.forEach((b, i) => { if (b.to === k) r[i]++; if (b.from === k) r[i]--; }); rows.push(r); }
  for (const c of loops) { const r = Array(B + 1).fill(0); for (const q of c) { r[q.b] += q.dir * branches[q.b].R; r[B] += q.dir * branches[q.b].E; } rows.push(r); }
  const raw = rows.length === B ? gauss(rows) : null;
  if (!raw) return { error: 'A battery or a wire is shorted here, so the currents have no single answer.' };
  // an arrow starts out the way the current really flows; a turned one gives a minus sign
  const way = branches.map((b, i) => (raw[i] < -1e-12 ? -1 : 1) * (turned.includes(b.key) ? -1 : 1)), I = raw.map((v, i) => v * way[i]);

  // where to draw: different made-up currents in every loop show which wire belongs to which branch
  const wires = objects.filter((o) => o.type === 'wire'), flow = (w) => { const parts = Object.fromEntries(net.components.map((c) => [c.id, { I: 0 }])), cur = Array(B).fill(0); loops.forEach((c, l) => c.forEach((q) => { cur[q.b] += q.dir * w[l]; })); branches.forEach((b, i) => b.parts.forEach((q) => { parts[q.e.id].I = q.dir * cur[i]; })); const wi = wireCurrents(objects, parts); return { cur, segs: [...flowSegments(wires.map((o) => ({ id: o.id, pts: o.pts, I: wi.get(o.id) || 0 }))).values()].flat() }; };
  const all = flow(loops.map((_, l) => Math.sqrt([2, 3, 5, 7, 11, 13, 17, 19][l]))), size = (s) => Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
  const arrows = branches.map((b, i) => {
    const s = Math.abs(all.cur[i]) > 1e-9 && all.segs.filter((q) => Math.abs(Math.abs(q.I) - Math.abs(all.cur[i])) < 1e-6 && size(q) >= 18).sort((p, q) => size(q) - size(p))[0];
    if (!s) { const q = b.parts[0], f = port(q, 'in'), t = port(q, 'out'), g = way[i]; return { x: (f.x + t.x) / 2, y: (f.y + t.y) / 2, ux: (g * (t.x - f.x)) / 80, uy: (g * (t.y - f.y)) / 80, by: true }; }
    const g = Math.sign(s.I) * Math.sign(all.cur[i]) * way[i], L = size(s); return { x: (s.a[0] + s.b[0]) / 2, y: (s.a[1] + s.b[1]) / 2, ux: (g * (s.b[0] - s.a[0])) / L, uy: (g * (s.b[1] - s.a[1])) / L };
  });
  const where = new Map(); for (const c of net.components) for (const p of symbolPorts(syms.get(c.id))) where.set(c.id + ':' + p.name, [c.pins[p.name], p.x, p.y]);
  const spot = new Map(objects.filter((o) => o.type === 'junction').map((o) => [o.id + ':j', o]));
  for (let more = true; more;) { more = false; for (const w of wires) if (w.from && w.to) { const a = w.from.id + ':' + w.from.port, b = w.to.id + ':' + w.to.port; for (const [p, q] of [[a, b], [b, a]]) if (where.has(p) && !where.has(q) && spot.has(q)) { where.set(q, [where.get(p)[0], spot.get(q).x, spot.get(q).y]); more = true; } } }
  const joins = (key) => wires.filter((w) => [w.from, w.to].some((r) => r && r.id + ':' + r.port === key)).length;
  const junctions = nodes.map((k) => { const at = [...where].filter(([, v]) => v[0] === k).sort((p, q) => joins(q[0]) - joins(p[0]))[0][1]; return { node: k, x: at[1], y: at[2] }; }).sort((a, b) => a.y - b.y || a.x - b.x);
  const byNode = new Map(junctions.map((j, i) => [j.node, 'ABCDEFGHIJ'[i]]));
  const paths = loops.map((_, l) => flow(loops.map((__, m) => +(l === m))).segs.filter((s) => Math.abs(s.I) > 0.5).map((s) => [s.a, s.b]).concat(path(loops[l]).map((q) => [port(q, 'in'), port(q, 'out')].map((p) => [p.x, p.y]))));
  return { branches, way, I, arrows, loops, paths, middles: loops.map(middle), path, junctions: junctions.map((j) => ({ ...j, name: byNode.get(j.node) })), byNode };
}

// the lines the sheet shows: [why, equation, loop number or -1]
export function working(k, letters = false) {
  const name = (i) => (k.branches.length > 1 ? 'I' + low(i + 1) : 'I'), sumOf = (l) => l.join(' + ') || '0', out = [];
  out.push([k.junctions.length ? 'Name the junctions and currents' : 'One path, so one current', k.branches.map((_, i) => name(i)).join(', '), -1]);
  for (const j of k.junctions.slice(0, -1)) { const into = [], from = []; k.branches.forEach((b, i) => { const [f, t] = k.way[i] > 0 ? [b.from, b.to] : [b.to, b.from]; if (t === j.node) into.push(name(i)); if (f === j.node) from.push(name(i)); }); out.push([`Junction ${j.name}: in = out`, `${sumOf(into)} = ${sumOf(from)}`, -1]); }
  k.loops.forEach((c, l) => {
    const terms = [], put = (plus, s) => terms.push(`${plus ? (terms.length ? ' + ' : '') : terms.length ? ' − ' : '−'}${s}`);
    for (const q of c) { const b = k.branches[q.b], along = q.dir * k.way[q.b] > 0, ps = q.dir > 0 ? b.parts : [...b.parts].reverse().map((r) => ({ e: r.e, dir: -r.dir })); for (const r of ps) { if (r.e.V) put(r.dir < 0, letters ? (/^[EV]/.test(r.e.label) ? low(r.e.label) : `V(${low(r.e.label || 'battery')})`) : n(r.e.V)); else if (r.e.R) put(!along, letters ? name(q.b) + (/^R/.test(r.e.label) ? low(r.e.label) : `R(${low(r.e.label || 'part')})`) : (r.e.R === 1 ? '' : n(r.e.R)) + name(q.b)); } }
    out.push([`Loop ${l + 1}, clockwise`, `${terms.join('') || '0'} = 0`, l]);
  });
  const amps = (v) => (v < 0 ? '−' : '') + (Math.abs(v) < 1e-9 ? '0 A' : formatValue(Math.abs(v), 'A'));
  out.push([k.branches.length > 1 ? 'Solve them together' : 'So the current is', k.I.map((v, i) => `${name(i)} = ${amps(v)}`).join(',   '), -1]);
  return out;
}

// ---- the sheet ----
let app = null, symbol = null;
export const useCircuits = (a, type) => { app = a; symbol = type; };
const example = () => pack(SAMPLES.find((s) => s.id === 'two-batteries').build());
const pack = (l, pts = (o) => o.pts) => l.filter((o) => ['symbol', 'wire', 'junction'].includes(o.type)).map((o) => (o.type === 'symbol' ? { id: o.id, type: o.type, kind: o.kind, label: o.label, x: o.x, y: o.y, rot: o.rot || 0, flip: !!o.flip, params: { ...o.params } } : o.type === 'wire' ? { id: o.id, type: o.type, from: o.from || null, to: o.to || null, pts: pts(o).map((q) => [...q]) } : { id: o.id, type: o.type, x: o.x, y: o.y }));
// the circuit on this page: the selected parts if some are selected, or all of it
export function takeCircuit() {
  const page = app?.page?.objects || [], sel = (app?.selectedObjects?.() || []).filter((o) => o.type === 'symbol'), l = page.filter((o) => o.type !== 'symbol' || sel.length < 2 || sel.includes(o));
  return l.some((o) => o.type === 'symbol') ? pack(l, (o) => app.prep(o)?.pts || o.pts) : null;
}
const memo = new Map(), solved = (p) => { const key = JSON.stringify([p.c, p.turned]); if (!memo.has(key)) { if (memo.size > 30) memo.delete(memo.keys().next().value); memo.set(key, kirchhoff(p.c, p.turned)); } return memo.get(key); };
const H = 690, TOP = 316, FEET = H - 40, BTN = [['next', 'Next step', 16, 92], ['back', 'Back', 114, 56], ['all', 'Show all', 176, 78], ['none', 'Hide all', 260, 76], ['again', 'Use the circuit on this page', 348, 196]], LC = [BLUE, ORANGE, GREEN, PURPLE, '#0b7a8f', '#8a5a00', '#c2187a', SOFT], PALE = ['#c9d8f7', '#fadfbd', '#cbe9cf', '#dfd3f2', '#c4e3e9', '#e8dabd', '#f3c9e0', '#dde0e5'];
function fit(c) { // the drawing in the top part of the sheet
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const add = (x, y) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); };
  for (const o of c) if (o.type === 'wire') o.pts.forEach((q) => add(...q)); else if (o.type === 'symbol') { const v = o.rot % 180; add(o.x - (v ? 20 : 40), o.y - (v ? 40 : 34)); add(o.x + (v ? 74 : 40), o.y + (v ? 40 : 16)); } else add(o.x, o.y);
  const s = Math.min(1.2, 532 / Math.max(1, x1 - x0 + 24), (TOP - 12) / Math.max(1, y1 - y0 + 24)); return { s, dx: 280 - (s * (x0 + x1)) / 2, dy: TOP / 2 - (s * (y0 + y1)) / 2, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
}
const kirch = sim({
  H, still: true, label: 'Kirchhoff’s rules on your circuit', hint: 'Marks the currents and loops on the circuit you drew, and writes each equation',
  params: { c: example(), turned: [], letters: false }, fresh: () => ({ c: takeCircuit() || example() }),
  controls: () => [check('letters', 'Letters instead of numbers'), acts('steps', [['do:next', 'Next step'], ['do:back', 'Back'], ['do:all', 'Show all'], ['do:none', 'Hide all']]), acts('src', [['do:again', 'Use the circuit on this page']])],
  draw(c, p, t, live, r) {
    const k = solved(p), f = fit(p.c), list = k.error ? [] : working(k, p.letters), all = list.length, at = r.cover === 'open' ? all : Math.min(r.n || 0, all), P = (x, y) => [f.dx + x * f.s, f.dy + y * f.s], now = at && at < all ? list[at - 1][2] : -1;
    if (now >= 0) for (const seg of k.paths[now]) line(c, seg.map((q) => P(...q)), PALE[now], 14);
    c.save(); c.translate(f.dx, f.dy); c.scale(f.s, f.s);
    for (const o of p.c) if (o.type === 'wire') line(c, o.pts, INK, 2);
    for (const o of p.c) if (o.type === 'symbol' && symbol) symbol.render(c, o, symbol.prepare(o), { sim: null });
    for (const o of p.c) if (o.type === 'junction' && p.c.filter((w) => w.type === 'wire' && [w.from, w.to].some((q) => q?.id === o.id)).length > 2) dot(c, o.x, o.y, 4.5);
    c.restore(); line(c, [[0, TOP], [560, TOP]], '#e5e7eb', 1);
    if (k.error) { text(c, k.error, 16, TOP + 34, { bold: true, max: 528 }); text(c, 'Draw it with circuit parts and wires, then press Use the circuit on this page.', 16, TOP + 60, { size: 13, color: SOFT, max: 528 }); if (live) button(c, BTN[4], FEET, true); return; }
    if (at) {
      const busy = p.c.filter((o) => o.type === 'symbol').flatMap((o) => (o.rot % 180 ? [P(o.x + 26, o.y - 8), P(o.x + 26, o.y + 8), P(o.x, o.y)] : [P(o.x - 16, o.y - 26), P(o.x + 16, o.y - 26), P(o.x, o.y)]));
      k.arrows.forEach((a, i) => { const [x, y] = P(a.x, a.y), side = a.by ? 22 : 0, ox = -a.uy * side, oy = Math.abs(a.ux) * side; arrow(c, x + ox - a.ux * 13, y + oy - a.uy * 13, x + ox + a.ux * 13, y + oy + a.uy * 13, RED, 3.4, 11); const up = Math.abs(a.ux) > 0.5, at2 = [x + ox + (up ? 0 : a.x > f.cx ? -17 : 17), y + oy + (up ? (a.y > f.cy ? -17 : 17) : 0)]; busy.push(at2, [x, y]); text(c, k.branches.length > 1 ? 'I' + low(i + 1) : 'I', ...at2, { bold: true, color: RED, halo: true, align: 'center' }); });
      for (const j of k.junctions) { const [x, y] = P(j.x, j.y), room = (q) => Math.min(...busy.map((b) => Math.hypot(b[0] - q[0], b[1] - q[1]))), best = [[11, 14], [-11, 14], [11, -14], [-11, -14]].map(([a, b]) => [x + a, y + b]).filter((q) => q[1] > 8 && q[1] < TOP - 8).sort((a, b) => room(b) - room(a))[0]; dot(c, x, y, 5, RED); text(c, j.name, ...best, { bold: true, color: RED, halo: true, align: 'center' }); }
    }
    if (now >= 0) { const [x, y] = P(k.middles[now].x, k.middles[now].y), col = LC[now]; c.beginPath(); c.arc(x, y, 17, -2.4, 2.2); c.strokeStyle = col; c.lineWidth = 2.6; c.stroke(); const e = 2.2; arrow(c, x + 17 * Math.cos(e - 0.3), y + 17 * Math.sin(e - 0.3), x + 17 * Math.cos(e + 0.25), y + 17 * Math.sin(e + 0.25), col, 2.6, 9); text(c, String(now + 1), x, y, { bold: true, color: col, align: 'center' }); }
    const two = k.branches.length > 3, row = Math.min(46, (FEET - 40 - TOP) / (all + (two ? 0.6 : 0)));
    list.slice(0, at).forEach(([why, eq, l], i) => { const y = TOP + 8 + row * (i + 0.5), end = i === all - 1, tall = end && two ? row * 0.6 : 0; if (i === at - 1) { c.beginPath(); c.roundRect(8, y - row / 2 + 2, 544, row - 4 + tall, 8); c.fillStyle = end ? '#e8f6ea' : '#f3f6fc'; c.fill(); } text(c, why, 16, y, { size: 13, color: l >= 0 ? LC[l] : end ? '#1c7a2a' : SOFT, bold: l >= 0, max: 196 }); const half = tall ? eq.split(',   ') : null; if (half) { const m = Math.ceil(half.length / 2); text(c, half.slice(0, m).join(',   '), 220, y - 1, { size: 15, bold: true, max: 326 }); text(c, half.slice(m).join(',   '), 220, y - 1 + 22, { size: 15, bold: true, max: 326 }); } else text(c, eq, 220, y, { size: 17, bold: end, max: 326 }); });
    if (!at) text(c, 'Press Next step to begin. Ask the class what comes first.', 16, TOP + 30, { size: 14, color: SOFT });
    const y = FEET - 18, minus = k.I.some((v) => v < -1e-9); text(c, at === all && minus ? 'A minus sign: that current flows against its arrow.' : at && live ? 'Tap a current’s arrow to turn it round. Batteries are taken as ideal.' : 'Going round a loop: a battery from − to + adds, a resistor along the current takes away.', 16, y, { size: 13, color: at === all && minus ? RED : SOFT, max: 528 });
    if (live) for (const b of BTN) button(c, b, FEET, b[0] === 'next', b[0] === 'again' ? false : b[0] === 'next' || b[0] === 'all' ? at >= all : !at);
  },
  steps: (p) => { const k = solved(p); return k.error ? 0 : working(k).length; },
  tap(p, x, y, r) {
    const b = press(BTN, FEET, x, y); if (b) return this.act(r, p, b) || true;
    const k = solved(p); if (k.error || !r.n) return false; const f = fit(p.c), i = k.arrows.findIndex((a) => Math.hypot(f.dx + a.x * f.s - x, f.dy + a.y * f.s - y) < 24); if (i < 0) return false;
    const key = k.branches[i].key; return { turned: p.turned.includes(key) ? p.turned.filter((q) => q !== key) : [...p.turned, key] };
  },
  next(p, r) { const all = kirch.steps(p); if ((r.n || 0) >= all) return false; r.n = (r.n || 0) + 1; return true; },
  act(r, p, k) { if (k === 'again') { const c = takeCircuit(); if (!c) { app.toast('There is no circuit on this page yet. Draw one with circuit parts and wires.'); return null; } r.n = 0; return { c, turned: [] }; } act(k, {}, r, kirch.steps(p)); return null; },
});
export const KIRCH12 = { kirch };
