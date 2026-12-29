// Shared by the simulations of every subject: control rows, graphs, a footer line, and paths worked out once.
import { SOFT, BLUE, INK, n, line, text } from './draw.js';
import { niceStep } from '../graphs/curves.js';
export * from './draw.js';
export { niceStep };
export const RAD = Math.PI / 180, G = 9.8, PURPLE = '#7a4fc9';
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), snap = (v, s) => +(Math.round(v / s) * s).toFixed(4);
export const range = (k, label, min, max, step, unit) => ({ type: 'range', k, label, min, max, step, unit });
export const check = (k, label) => ({ type: 'check', k, label });
export const select = (k, label, map) => ({ type: 'select', k, label, options: Object.entries(map) });
export const acts = (k, list) => ({ type: 'acts', k, list });
export const sim = (d) => ({ kit: 'physics', H: 372, ...d });
// two lines at the bottom: the main result, then the detail. x = 104 beside the play button, 16 without one.
export function foot(c, H, main, more = '', x = 104) { line(c, [[0, H - 54], [560, H - 54]], '#e5e7eb', 1); text(c, main, x, H - 36, { bold: true, max: 550 - x }); if (more) text(c, more, x, H - 16, { size: 13, color: SOFT, max: 550 - x }); }
export const tex10 = (v) => { if (!v) return '0'; const e = Math.floor(Math.log10(Math.abs(v))); return Math.abs(e) < 4 ? n(v, Math.max(0, 2 - e)) : `${n(v / 10 ** e, 2)} × 10${String(e).replace(/./g, (d) => (d === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]))}`; };
// a graph: { x, y, w, h } on the sheet, x from a to b, y from lo to hi. Returns X, Y and plot().
export function graph(c, b, [a, z], [lo, hi], { xl = '', yl = '', nx = 5, ny = 4, ticks = true } = {}) {
  const X = (v) => b.x + ((v - a) / (z - a)) * b.w, Y = (v) => b.y + b.h - ((v - lo) / (hi - lo)) * b.h;
  c.fillStyle = '#fafbfc'; c.fillRect(b.x, b.y, b.w, b.h);
  const sx = niceStep(z - a, nx), sy = niceStep(hi - lo, ny), dg = (s) => Math.max(0, -Math.floor(Math.log10(s) + 1e-9));
  for (let i = Math.ceil(a / sx - 1e-9); i * sx <= z + 1e-9 * Math.abs(z); i++) { line(c, [[X(i * sx), b.y], [X(i * sx), b.y + b.h]], '#eceff3', 1); if (ticks) text(c, n(i * sx, dg(sx)), X(i * sx), b.y + b.h + 10, { size: 11, color: SOFT, align: 'center' }); }
  for (let i = Math.ceil(lo / sy - 1e-9); i * sy <= hi + 1e-9 * Math.abs(hi); i++) { line(c, [[b.x, Y(i * sy)], [b.x + b.w, Y(i * sy)]], '#eceff3', 1); if (ticks) text(c, n(i * sy, dg(sy)), b.x - 5, Y(i * sy), { size: 11, color: SOFT, align: 'right' }); }
  const y0 = lo <= 0 && hi >= 0 ? Y(0) : b.y + b.h, x0 = a <= 0 && z >= 0 ? X(0) : b.x;
  line(c, [[b.x, y0], [b.x + b.w, y0]], '#8a919b', 1.4); line(c, [[x0, b.y], [x0, b.y + b.h]], '#8a919b', 1.4);
  if (yl) text(c, yl, b.x + 6, b.y + 9, { size: 12, color: SOFT, halo: true }); if (xl) text(c, xl, b.x + b.w - 4, b.y + b.h - 9, { size: 12, color: SOFT, align: 'right', halo: true });
  const pts = (f, u = a, v = z, m = 160) => Array.from({ length: m + 1 }, (_, i) => { const q = u + ((v - u) * i) / m; return [X(q), Y(f(q))]; });
  return { X, Y, pts, plot(f, { from = a, to = z, color = BLUE, w = 2.4, dash } = {}) { if (to <= from) return; c.save(); c.beginPath(); c.rect(b.x - 1, b.y - 1, b.w + 2, b.h + 2); c.clip(); line(c, pts(f, from, to), color, w, dash); c.restore(); },
    fill(f, from, to, color) { if (to <= from) return; const p = pts(f, from, to); c.beginPath(); c.moveTo(p[0][0], y0); for (const q of p) c.lineTo(...q); c.lineTo(p[p.length - 1][0], y0); c.closePath(); c.fillStyle = color; c.fill(); } };
}
export function bar(c, x, y, w, h, part, color, label) { c.fillStyle = '#eef1f5'; c.fillRect(x, y, w, h); const q = clamp(part, 0, 1) * h; c.fillStyle = color; c.fillRect(x, y + h - q, w, q); text(c, label, x + w / 2, y + h + 11, { size: 12, color: SOFT, align: 'center' }); }
export function poly(c, pts, fill, stroke = INK, w = 2) { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = w; c.lineJoin = 'round'; c.stroke(); } }
export function ground(c, x0, x1, y) { line(c, [[x0, y], [x1, y]], INK, 2); for (let x = x0 + 8; x <= x1; x += 13) line(c, [[x, y], [x - 7, y + 7]], '#8a919b', 1.2); }
export const turned = (c, x, y, a, fn) => { c.save(); c.translate(x, y); c.rotate(a); fn(); c.restore(); };
// the same numbers give the same path, so it is worked out once for each set of values
const memo = new Map();
export function once(name, p, make) { const k = name + JSON.stringify(p); if (!memo.has(k)) { if (memo.size > 40) memo.delete(memo.keys().next().value); memo.set(k, make(p)); } return memo.get(k); }
export function coil(c, x0, x1, y, r = 9, turns = 9, color = INK) { const pts = [[x0, y]], m = turns * 2, d = (x1 - x0) / (m + 1); for (let i = 1; i <= m; i++) pts.push([x0 + d * (i + 0), y + (i % 2 ? -r : r)]); pts.push([x1, y]); line(c, pts, color, 2); }
export function wrap(t, w, size) { // near enough: letters are about half as wide as they are tall
  const max = w / (size * 0.51), out = [];
  for (const part of t.replace(/(\d) (?=[A-Za-zµΩ°])/g, '$1\u00a0').replace(/ × 10(?=[⁻⁰¹²³⁴⁵⁶⁷⁸⁹])/g, '\u00a0×\u00a010').split('\n')) { // a number stays with its unit
    let l = ''; for (const q of part.split(' ')) { if (l && (l + ' ' + q).length > max) { out.push(l); l = q; } else l = l ? l + ' ' + q : q; } out.push(l); }
  return out;
}
// a line of text in which {3/4} is a fraction with a bar; shrunk to fit max
export function rich(c, s, x, y, { size = 16, max = 340, ...o } = {}) {
  const parts = String(s).split(/(\{[^{}/]+\/[^{}/]+\})/).filter(Boolean).map((q) => (q[0] === '{' ? q.slice(1, -1).split('/') : q)), f = size * 0.86;
  const wide = (t, z) => { text(c, '', 0, 0, { ...o, size: z }); return c.measureText(t).width; }, w = parts.map((q) => (Array.isArray(q) ? Math.max(wide(q[0], f), wide(q[1], f)) + 6 : wide(q, size))), k = Math.min(1, max / (w.reduce((a, b) => a + b, 0) || 1));
  c.save(); c.translate(x, y); c.scale(k, k); let at = 0;
  parts.forEach((q, i) => { if (Array.isArray(q)) { const m = at + w[i] / 2; text(c, q[0], m, -f * 0.62, { ...o, size: f, align: 'center' }); text(c, q[1], m, f * 0.68, { ...o, size: f, align: 'center' }); line(c, [[at + 1.5, 0], [at + w[i] - 1.5, 0]], o.color || INK, 1.5); } else text(c, q, at, 0, { ...o, size }); at += w[i]; }); c.restore();
}
