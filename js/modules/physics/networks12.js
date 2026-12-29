// Combining resistors or capacitors a step at a time (Class 12, chapters 2 and 3), and a glass slab (chapter 9).
import { text, line, arrow, dot, grip, INK, SOFT, BLUE, RED, GREEN, ORANGE, PURPLE, n, sim, range, select, foot, clamp, RAD } from '../sims/simkit.js';
import { stepSheet } from '../sims/stepsheet.js';

const LOW = '₀₁₂₃₄₅₆₇₈₉', low = (s) => String(s).replace(/\d/g, (d) => LOW[d]);
const NETS = { s3: ['In series', ['s', 1, 2, 3]], p3: ['In parallel', ['p', 1, 2, 3]], sp: ['One, then two side by side', ['s', 1, ['p', 2, 3]]], ps: ['Two in a row, beside a third', ['p', ['s', 1, 2], 3]], mix: ['Four, mixed', ['s', 1, ['p', 2, ['s', 3, 4]]]] };
const tree = (q, p) => (Array.isArray(q) ? { k: q[0], l: q.slice(1).map((x) => tree(x, p)) } : { id: String(q), v: p['v' + q] });
const adds = (kind, k) => (kind === 'R') === (k === 's'); // resistors add in series, capacitors side by side
export const worth = (q, kind) => (q.l ? (adds(kind, q.k) ? q.l.reduce((s, x) => s + worth(x, kind), 0) : 1 / q.l.reduce((s, x) => s + 1 / worth(x, kind), 0)) : q.v);
const deep = (q) => (q.l ? 1 + Math.max(...q.l.map(deep)) : 0), ids = (q) => (q.l ? q.l.map(ids).join('') : q.id);
// each reduction: the deepest group becomes one part. Returns the drawings and the lines of working.
export function reduce(p) {
  const kind = p.kind, u = kind === 'R' ? 'Ω' : 'µF', nets = [tree(NETS[p.net][1], p)], out = [], name = (q) => kind + low(q.id);
  while (nets.at(-1).l) {
    const now = nets.at(-1); let g = now; while (g.l.some((x) => x.l)) g = g.l.reduce((a, b) => (deep(b) > deep(a) ? b : a));
    const one = { id: ids(g), v: worth(g, kind), fresh: true }, swap = (q) => (q === g ? one : q.l ? { k: q.k, l: q.l.map(swap) } : { ...q, fresh: false }), all = one.id;
    out.push([`${g.k === 's' ? 'In series' : 'In parallel'}: ${g.l.map(name).join(', ')}`, adds(kind, g.k) ? `${kind}${low(all)} = ${g.l.map((x) => n(x.v)).join(' + ')} = ${n(one.v)} ${u}` : `1/${kind}${low(all)} = ${g.l.map((x) => '1/' + n(x.v)).join(' + ')},  so ${kind}${low(all)} = ${n(one.v)} ${u}`]); nets.push(swap(now));
  }
  const total = nets.at(-1).v; out.push(kind === 'R' ? ['Current from the battery', `I = V/R = ${n(p.V)}/${n(total)} = ${n(p.V / total, 3)} A`] : ['Charge from the battery', `Q = CV = ${n(total)} × ${n(p.V)} = ${n(total * p.V)} µC`]);
  out.push(['Work back to each part', kind === 'R' ? 'Same current in series, same voltage in parallel' : 'Same charge in series, same voltage in parallel']);
  // what each part gets: volts, and amperes or microcoulombs
  const each = {}, give = (q, V) => { const f = kind === 'R' ? V / worth(q, kind) : V * worth(q, kind); if (!q.l) { each[q.id] = [V, f]; return; } for (const x of q.l) give(x, q.k === 'p' ? V : kind === 'R' ? f * worth(x, kind) : f / worth(x, kind)); }; give(nets[0], p.V);
  return { nets, lines: out, each, total };
}
const size = (q) => { if (!q.l) return [1, 1]; const s = q.l.map(size); return q.k === 's' ? [s.reduce((a, b) => a + b[0], 0), Math.max(...s.map((b) => b[1]))] : [Math.max(...s.map((b) => b[0])) + 0.3, s.reduce((a, b) => a + b[1], 0)]; };
function drawNet(c, q, x, y, w, p, R, last) { // from x to x + w, centred on y
  if (!q.l) {
    const m = x + w / 2, col = q.fresh ? BLUE : INK, name = p.kind + low(q.id);
    if (p.kind === 'R') { line(c, [[x, y], [m - 24, y]], INK, 2); line(c, [[m + 24, y], [x + w, y]], INK, 2); c.fillStyle = q.fresh ? '#dfe9ff' : '#fff'; c.fillRect(m - 24, y - 8, 48, 16); c.strokeStyle = col; c.lineWidth = 2; c.strokeRect(m - 24, y - 8, 48, 16); }
    else { line(c, [[x, y], [m - 5, y]], INK, 2); line(c, [[m + 5, y], [x + w, y]], INK, 2); for (const s of [-5, 5]) line(c, [[m + s, y - 13], [m + s, y + 13]], col, 3); }
    text(c, `${name} = ${n(q.v)} ${p.kind === 'R' ? 'Ω' : 'µF'}`, m, y - 22, { size: 13, bold: true, color: col, align: 'center', halo: true, max: w });
    if (last && R.each[q.id]) text(c, `${n(R.each[q.id][0])} V,  ${n(R.each[q.id][1], 2)} ${p.kind === 'R' ? 'A' : 'µC'}`, m, y + 21, { size: 12.5, bold: true, color: '#1c7a2a', align: 'center', halo: true, max: w });
    return;
  }
  const s = q.l.map(size);
  if (q.k === 's') { const sum = s.reduce((a, b) => a + b[0], 0); let at = x; q.l.forEach((g, i) => { const k = (w * s[i][0]) / sum; drawNet(c, g, at, y, k, p, R, last); at += k; }); return; }
  const U = R.U, total = s.reduce((a, b) => a + b[1], 0), pad = 12; let at = y - (total * U) / 2; const ys = s.map((b) => { const m = at + (b[1] * U) / 2; at += b[1] * U; return m; });
  line(c, [[x, y], [x + pad, y]], INK, 2); line(c, [[x + w - pad, y], [x + w, y]], INK, 2); for (const e of [x + pad, x + w - pad]) { line(c, [[e, ys[0]], [e, ys.at(-1)]], INK, 2); dot(c, e, y, 3.5); }
  q.l.forEach((g, i) => drawNet(c, g, x + pad, ys[i], w - 2 * pad, p, R, last));
}
const groups = stepSheet({
  label: 'Combine resistors or capacitors', hint: 'Series and parallel, joined into one, a step at a time', H: 500, TOP: 262, params: { kind: 'R', net: 'mix', v1: 2, v2: 6, v3: 1, v4: 2, V: 12 }, tip: 'Which ones can be joined first? Press Next step to join them.',
  controls: (p) => [select('kind', 'Parts', { R: 'Resistors', C: 'Capacitors' }), select('net', 'Joined', Object.fromEntries(Object.entries(NETS).map(([k, v]) => [k, v[0]]))), ...[1, 2, 3, 4].slice(0, p.net === 'mix' ? 4 : 3).map((i) => range('v' + i, `${p.kind}${low(i)}`, 1, 20, 1, p.kind === 'R' ? 'Ω' : 'µF')), range('V', 'Battery', 1, 24, 1, 'V')],
  lines: (p) => reduce(p).lines,
  top(c, p, live, at, all) {
    const R = reduce(p), last = at === all, net = R.nets[last ? 0 : Math.min(at, R.nets.length - 1)], y = 96, h = size(net)[1]; R.U = Math.min(62, 176 / h);
    line(c, [[60, y], [40, y], [40, 232], [262, 232]], INK, 2); line(c, [[298, 232], [520, 232], [520, y], [500, y]], INK, 2); line(c, [[262, 232], [276, 232]], INK, 2); line(c, [[284, 232], [298, 232]], INK, 2); line(c, [[276, 216], [276, 248]], INK, 2); line(c, [[284, 224], [284, 240]], INK, 5); text(c, `${n(p.V)} V`, 306, 218, { bold: true });
    if (at > R.nets.length - 1 && p.kind === 'R') { arrow(c, 150, 232, 120, 232, RED, 3.4, 11); text(c, `I = ${n(p.V / R.total, 2)} A`, 135, 216, { bold: true, color: RED, align: 'center' }); }
    if (at > R.nets.length - 1 && p.kind === 'C') text(c, `Q = ${n(p.V * R.total)} µC`, 135, 216, { bold: true, color: RED, align: 'center' });
    drawNet(c, last ? { ...net } : net, 60, y, 440, p, R, last);
  },
});

// ---- a glass slab, and how deep a coin looks ----
const MATS = { water: ['Water', 1.33, '#d6ecfb'], glass: ['Glass', 1.5, '#dff0ec'], diamond: ['Diamond', 2.42, '#e9e4f7'] };
export function slabOf({ i, t, m }) { const nn = MATS[m][1], r = Math.asin(Math.sin(i * RAD) / nn) / RAD; return { nn, r, d: (t * Math.sin((i - r) * RAD)) / Math.cos(r * RAD), seen: t / nn }; }
const PX = 17, SY = 104, SX = 150;
const slab = sim({
  label: 'Glass slab and apparent depth', hint: 'A ray comes out shifted but parallel; a coin under water looks raised', H: 392, still: true, params: { view: 'slab', m: 'glass', i: 50, t: 8 },
  controls: (p) => [select('view', 'Show', { slab: 'Ray through a slab', coin: 'A coin at the bottom' }), select('m', 'Made of', Object.fromEntries(Object.entries(MATS).map(([k, v]) => [k, v[0]]))), ...(p.view === 'slab' ? [range('i', 'Angle of incidence', 0, 85, 1, '°')] : []), range('t', p.view === 'slab' ? 'Thickness' : 'Real depth', 2, 12, 0.5, 'cm')],
  draw(c, p, t, live) {
    const q = slabOf(p), h = p.t * PX, [name, , col] = MATS[p.m], X = 392; line(c, [[X - 14, 14], [X - 14, 326]], '#e5e7eb', 1);
    if (p.view === 'coin') {
      const y0 = 90, h2 = p.t * 18, cx = 180, by = y0 + h2, s = y0 + h2 / q.nn, e = 13; c.fillStyle = col; c.fillRect(20, y0, 340, h2); line(c, [[20, y0 - 18], [20, by], [360, by], [360, y0 - 18]], INK, 2.4); line(c, [[20, y0], [360, y0]], BLUE, 1.6);
      for (const k of [-1, 1]) { const x = cx + k * e, k2 = (k * e) / (h2 / q.nn); line(c, [[cx, by], [x, y0]], ORANGE, 2.2); arrow(c, x, y0, x + k2 * 64, y0 - 64, ORANGE, 2.2, 9); line(c, [[x, y0], [cx, s]], ORANGE, 1.3, [4, 4]); }
      c.beginPath(); c.ellipse(cx, by - 3, 20, 5, 0, 0, 7); c.fillStyle = '#b8862b'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.2; c.stroke(); c.setLineDash([3, 3]); c.beginPath(); c.ellipse(cx, s - 3, 20, 5, 0, 0, 7); c.fillStyle = 'rgba(214,40,40,.18)'; c.fill(); c.strokeStyle = RED; c.lineWidth = 1.6; c.stroke(); c.setLineDash([]);
      c.beginPath(); c.ellipse(cx, 16, 20, 9, 0, 0, 7); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); dot(c, cx, 18, 5, INK);
      line(c, [[300, y0], [300, by]], BLUE, 1.6); text(c, `${n(p.t, 1)} cm`, 308, (y0 + by) / 2, { size: 13, bold: true, color: BLUE, halo: true }); line(c, [[70, y0], [70, s]], RED, 1.6); text(c, `${n(q.seen, 1)} cm`, 62, (y0 + s) / 2, { size: 13, bold: true, color: RED, align: 'right', halo: true, max: 40 });
      text(c, name, X, 30, { bold: true, size: 16 }); text(c, `n = ${n(q.nn)}`, X, 52, { size: 14 }); text(c, 'Real depth', X, 92, { size: 13, color: SOFT }); text(c, `${n(p.t, 1)} cm`, X, 112, { bold: true, color: BLUE }); text(c, 'Looks to be at', X, 146, { size: 13, color: SOFT }); text(c, `${n(p.t, 1)} / ${n(q.nn)} = ${n(q.seen, 1)} cm`, X, 166, { bold: true, color: RED, max: 160 }); text(c, 'Raised by', X, 200, { size: 13, color: SOFT }); text(c, `t (1 − 1/n) = ${n(p.t - q.seen, 1)} cm`, X, 220, { bold: true, max: 160 });
      foot(c, 392, 'n = real depth ÷ apparent depth, looking straight down', 'Light bends away from the normal as it leaves, so it seems to come from higher up.', 16); return;
    }
    const a = p.i * RAD, b = q.r * RAD, S = [SX, SY], E = [SX + h * Math.tan(b), SY + h], L = 96, U = [Math.sin(a), Math.cos(a)], src = [S[0] - L * U[0], S[1] - L * U[1]], end = 78;
    c.save(); c.beginPath(); c.rect(0, 0, X - 16, 336); c.clip(); c.fillStyle = col; c.fillRect(20, SY, 344, h); line(c, [[20, SY], [364, SY]], INK, 2); line(c, [[20, SY + h], [364, SY + h]], INK, 2); text(c, `${name}, n = ${n(q.nn)}`, 30, SY + h - 14, { size: 13 });
    for (const P of [S, E]) line(c, [[P[0], P[1] - 42], [P[0], P[1] + 42]], '#8a919b', 1.2, [5, 4]);
    const far = (h + end) / U[1]; line(c, [S, [S[0] + far * U[0], S[1] + far * U[1]]], '#e8a35a', 1.6, [6, 5]);
    line(c, [src, S], ORANGE, 3); arrow(c, ...src, (src[0] + S[0]) / 2, (src[1] + S[1]) / 2, ORANGE, 3, 11); line(c, [S, E], ORANGE, 3); arrow(c, ...E, E[0] + end * U[0], E[1] + end * U[1], ORANGE, 3, 12);
    if (q.d * PX > 5) { const k = 44, A = [E[0] + k * U[0], E[1] + k * U[1]], w = q.d * PX, Bq = [A[0] + w * U[1], A[1] - w * U[0]]; line(c, [A, Bq], RED, 3); text(c, 'd', (A[0] + Bq[0]) / 2 + 4, (A[1] + Bq[1]) / 2 + 13, { bold: true, color: RED, halo: true }); }
    if (p.i > 8) { text(c, 'i', S[0] - 30 * Math.sin(a / 2), S[1] - 34 * Math.cos(a / 2), { bold: true, align: 'center', halo: true }); text(c, 'r', S[0] + 34 * Math.sin(b / 2), S[1] + 34 * Math.cos(b / 2), { bold: true, align: 'center', halo: true, color: PURPLE }); }
    c.restore(); if (live) grip(c, ...src);
    text(c, `i = ${p.i}°`, X, 30, { bold: true }); text(c, `sin r = sin i / n`, X, 58, { size: 13, color: SOFT }); text(c, `r = ${n(q.r, 1)}°`, X, 78, { bold: true, color: PURPLE }); text(c, 'Comes out at', X, 112, { size: 13, color: SOFT }); text(c, `e = i = ${p.i}°`, X, 132, { bold: true, color: GREEN }); text(c, 'Side shift', X, 166, { size: 13, color: SOFT }); text(c, 'd = t sin(i − r) / cos r', X, 186, { size: 13, max: 160 }); text(c, `d = ${n(q.d)} cm`, X, 208, { bold: true, size: 17, color: RED });
    foot(c, 392, p.i ? 'It comes out parallel to the way it went in, but moved aside' : 'Straight in: it goes straight through, with no shift', 'The two surfaces are parallel, so the second bend undoes the first.', 16);
  },
  grips: (p) => (p.view === 'slab' ? [['i', SX - 96 * Math.sin(p.i * RAD), SY - 96 * Math.cos(p.i * RAD)]] : []),
  drag: (p, k, x, y) => ({ i: clamp(Math.round(Math.atan2(SX - x, Math.max(1, SY - y)) / RAD), 0, 85) }),
});
export const NET12 = { groups }, SLAB12 = { slab };
