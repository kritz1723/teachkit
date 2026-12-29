// Fraction bars: the same value, compare, add, take away, multiply and divide, one line at a time.
import { text, line, INK, SOFT, BLUE, ORANGE, GREEN, range, select, rich } from '../sims/simkit.js';
import { stepSheet } from '../sims/stepsheet.js';
export const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a)), lcm = (a, b) => (a * b) / gcd(a, b);
export const f = (a, b) => `{${a}/${b}}`;
export function simple(a, b) { const g = gcd(a, b) || 1, p = a / g, q = b / g; return q === 1 ? `${p}` : p > q ? `${Math.floor(p / q)}\u2009${f(p % q, q)}` : f(p, q); } // as people write it: 1{5/12}
const OPS = { compare: 'Compare', same: 'Same value', add: 'Add', sub: 'Take away', mul: 'Multiply', div: 'Divide' };
// the two fractions as they are used: taking away is always the bigger one first
export function pair(p) { const A = [p.a, p.b], B = [p.c, p.d]; return p.op === 'sub' && p.a * p.d < p.c * p.b ? [B, A] : [A, B]; }
export function answer(p) { const [[a, b], [c, d]] = pair(p), L = lcm(b, d), x = (a * L) / b, y = (c * L) / d; return { L, x, y, r: { add: [x + y, L], sub: [x - y, L], mul: [a * c, b * d], div: [x, y], same: [p.a * p.k, p.b * p.k], compare: [x, y] }[p.op] }; }
const last = ([a, b]) => { const s = simple(a, b), done = s === f(a, b); return [done ? 'Already in simplest form' : 'Simplest form', done ? s : `${f(a, b)} = ${s}`]; };
function lines(p) {
  const [[a, b], [c, d]] = pair(p), { L, x, y, r } = answer(p), A = f(a, b), B = f(c, d);
  if (p.op === 'same') return [['Cut every piece into ' + p.k, `${p.b} × ${p.k} = ${p.b * p.k} pieces in one whole`], ['The coloured ones too', `${p.a} × ${p.k} = ${p.a * p.k} coloured`], ['Same value, smaller pieces', `${f(p.a, p.b)} = ${f(`${p.a} × ${p.k}`, `${p.b} × ${p.k}`)} = ${f(...r)}`]];
  if (p.op === 'mul') return [['Colour the first', `${A}:  ${a} of ${b} columns`], ['Take part of that', `${B} of it:  ${c} of ${d} rows`], ['Count the small pieces', `${b} × ${d} = ${b * d} in one whole,  ${a} × ${c} = ${a * c} in both`], ['Multiply', `${A} × ${B} = ${f(...r)}`], last(r)];
  const start = [b === d ? ['The pieces are the same size', `both are cut into ${b}`] : ['Cut both into equal pieces', `${L} is the LCM of ${b} and ${d}`], ['Write both with it', `${A} = ${f(x, L)}   and   ${B} = ${f(y, L)}`]];
  if (p.op === 'compare') return [...start, ['Compare the pieces', x === y ? `${x} and ${y}: the same` : `${Math.max(x, y)} is more than ${Math.min(x, y)}`], ['So', `${A} ${x === y ? '=' : x > y ? '>' : '<'} ${B}`]];
  if (p.op === 'div') return [...start, ['How many times does it fit?', `${x} pieces ÷ ${y} pieces = ${f(x, y)}`], ['The quick way', `${A} ÷ ${B} = ${A} × ${f(d, c)} = ${f(a * d, b * c)}`], last([a * d, b * c])];
  return [...start, p.op === 'add' ? ['Add the pieces', `${f(x, L)} + ${f(y, L)} = ${f(x + y, L)}`] : ['Take the pieces away', `${f(x, L)} − ${f(y, L)} = ${f(x - y, L)}`], last(r)];
}
const X0 = 84, FULL = 452, BLUES = '#8fb4f5', ORANGES = '#f6bd7d', GREENS = '#9fd8a8';
const unitOf = (p) => { const [[a, b], [c, d]] = pair(p), m = p.op === 'same' ? p.a / p.b : p.op === 'add' ? a / b + c / d : Math.max(a / b, c / d); return FULL / Math.max(1, Math.ceil(m - 1e-9)); };
// `list`: [[how many pieces, colour], ...] of 1/den each; wholes are outlined heavily
function bar(c, y, h, den, unit, list, wholes) {
  let i = 0; const w = unit / den; for (const [k, col] of list) { c.fillStyle = col; c.fillRect(X0 + i * w, y, k * w, h); i += k; }
  for (let q = 0; q <= den * wholes; q++) line(c, [[X0 + q * w, y], [X0 + q * w, y + h]], '#5b626c', 1); for (let q = 0; q < wholes; q++) { c.strokeStyle = INK; c.lineWidth = 2.4; c.strokeRect(X0 + q * unit, y, unit, h); }
}
const label = (c, t, y, color = INK) => rich(c, t, 24, y, { size: 21, bold: true, color, max: 54 });
const bars = stepSheet({
  kit: 'maths', label: 'Fraction bars', hint: 'Compare, add, take away, multiply and divide fractions with pieces you can see', H: 484, TOP: 254, params: { op: 'add', a: 2, b: 3, c: 1, d: 4, k: 2 }, tip: 'Are the pieces the same size? Press Next step.',
  controls: (p) => [select('op', 'What to do', OPS), range('a', 'First: top', 1, 12, 1, ''), range('b', 'First: bottom', 1, 12, 1, ''), ...(p.op === 'same' ? [range('k', 'Cut each piece into', 2, 6, 1, '')] : [range('c', 'Second: top', 1, 12, 1, ''), range('d', 'Second: bottom', 1, 12, 1, '')])],
  fix: (p) => { const m = p.op === 'mul' ? 1 : 2; return { a: Math.min(p.a, m * p.b), c: Math.min(p.c, m * p.d) }; }, // no more than two wholes; no more than one when multiplying
  lines,
  top(c, p, live, at, all) {
    const [[a, b], [e, d]] = pair(p), { L, x, y } = answer(p), done = at >= all - (p.op === 'same' || p.op === 'compare' ? 0 : 1), sign = { add: '+', sub: '−', mul: '×', div: '÷' }[p.op], q = done ? { compare: x === y ? '=' : x > y ? '>' : '<' }[p.op] : { compare: '?' }[p.op];
    if (p.op === 'same') { const U = unitOf(p), w = Math.ceil(p.a / p.b), cut = at >= 1; text(c, 'Same value', 16, 24, { size: 17, bold: true, color: BLUE }); label(c, f(p.a, p.b), 82); bar(c, 56, 52, p.b, U, [[p.a, BLUES]], w); if (cut) { label(c, at >= 2 ? f(p.a * p.k, p.b * p.k) : '?', 172, GREEN); bar(c, 146, 52, p.b * p.k, U, [[p.a * p.k, GREENS]], w); const e2 = X0 + (p.a / p.b) * U; line(c, [[e2, 46], [e2, 208]], GREEN, 2, [5, 4]); } return; }
    rich(c, `${f(a, b)} ${sign || q} ${f(e, d)}${sign ? ` = ${done ? simple(...answer(p).r) : '?'}` : ''}`, 16, 27, { size: 22, bold: true, color: BLUE, max: 300 });
    if (p.op === 'mul') {
      const s = 184, ox = 188, oy = 58; if (at >= 1) { c.fillStyle = BLUES; c.fillRect(ox, oy, (s * a) / b, s); } if (at >= 2) { c.save(); c.globalAlpha = 0.6; c.fillStyle = ORANGES; c.fillRect(ox, oy, s, (s * e) / d); c.restore(); c.fillStyle = GREENS; c.fillRect(ox, oy, (s * a) / b, (s * e) / d); }
      for (let i = 1; i < b; i++) line(c, [[ox + (s * i) / b, oy], [ox + (s * i) / b, oy + s]], '#5b626c', 1); if (at >= 2) for (let i = 1; i < d; i++) line(c, [[ox, oy + (s * i) / d], [ox + s, oy + (s * i) / d]], '#5b626c', 1); c.strokeStyle = INK; c.lineWidth = 2.4; c.strokeRect(ox, oy, s, s);
      text(c, 'one whole', ox - 12, oy + s / 2, { size: 13, color: SOFT, align: 'right' }); if (at >= 1) text(c, `${a} of ${b} columns`, ox + s + 14, oy + s - 14, { size: 14, color: BLUE, bold: true }); if (at >= 2) text(c, `${e} of ${d} rows`, ox + s + 14, oy + 16, { size: 14, color: ORANGE, bold: true }); if (at >= 3) text(c, `both: ${a * e} of ${b * d}`, ox + s + 14, oy + 42, { size: 14, color: '#1c7a2a', bold: true }); return;
    }
    const cut = at >= 1, U = unitOf(p), W = Math.round(FULL / U), fr = (m, n, k) => f(at >= 2 ? k : m, at >= 2 ? L : n);
    label(c, fr(a, b, x), 78, BLUE); bar(c, 58, 42, cut ? L : b, U, [[cut ? x : a, BLUES]], W); label(c, fr(e, d, y), 138, ORANGE); bar(c, 118, 42, cut ? L : d, U, [[cut ? y : e, ORANGES]], W);
    if (at < 3 || p.op === 'compare') { if (p.op !== 'compare') text(c, '?', 34, 200, { size: 22, bold: true, color: SOFT }); else if (at >= 3) for (const v of [x, y]) line(c, [[X0 + (v * U) / L, 50], [X0 + (v * U) / L, 172]], v === x ? BLUE : ORANGE, 2, [5, 4]); return; }
    if (p.op === 'add') { label(c, f(x + y, L), 200, GREEN); bar(c, 180, 42, L, U, [[x, BLUES], [y, ORANGES]], W); } else if (p.op === 'sub') { label(c, f(x - y, L), 200, GREEN); bar(c, 180, 42, L, U, [[x - y, GREENS], [y, '#f1f3f6']], W); for (let i = x - y; i < x; i++) { const u = U / L, l = X0 + i * u; line(c, [[l + 3, 184], [l + u - 3, 218]], '#c0392b', 1.6); line(c, [[l + u - 3, 184], [l + 3, 218]], '#c0392b', 1.6); } } else {
      label(c, simple(x, y), 200, GREEN); const u = U / L, n = Math.ceil(x / y); bar(c, 180, 42, L, U, Array.from({ length: n }, (_, i) => [Math.min(y, x - i * y), i % 2 ? GREENS : ORANGES]), W); for (let i = 0; i < n; i++) { const k = Math.min(y, x - i * y); if (k * u > 13) rich(c, k === y ? `${i + 1}` : f(k, y), X0 + (i * y + k / 2) * u - 5, 201, { size: 14, bold: true, halo: true }); }
    }
  },
  tap(p, x, y) { // tap a piece to colour up to it, tap the last one to take it away
    if (p.op === 'mul') return false; const row = y >= 56 && y <= 108 ? 0 : p.op !== 'same' && y >= 116 && y <= 162 ? 1 : -1, u = (x - X0) / unitOf(p); if (row < 0 || u <= 0 || x > X0 + FULL) return false;
    const swap = p.op === 'sub' && p.a * p.d < p.c * p.b, [t, b] = (row === 0) !== swap ? ['a', 'b'] : ['c', 'd'], k = Math.ceil(u * p[b]); return { [t]: Math.min(2 * p[b], Math.max(1, k === p[t] ? k - 1 : k)) };
  },
});
export const FRACTIONS = { bars };
