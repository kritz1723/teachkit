// Drawing helpers for simulations. Everything is drawn on a fixed sheet (560 wide) and scaled to size.
import { FONT } from '../../core/editor.js';
export const INK = '#1d1d1f', SOFT = '#5b626c', BLUE = '#1f5bd8', RED = '#d62828', GREEN = '#2a9d3a', ORANGE = '#e07b00', PALE = '#dfe3e9';
export const n = (v, d = 2) => { const r = +v.toFixed(d); return String(r === 0 ? 0 : r).replace('-', '−'); };
export function line(c, pts, color = INK, w = 2, dash) { c.save(); c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.strokeStyle = color; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; if (dash) c.setLineDash(dash); c.stroke(); c.restore(); }
export function arrow(c, x0, y0, x1, y1, color = INK, w = 2.4, size = 10) {
  const a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0);
  if (L < 3) return;
  size = Math.min(size, L * 0.7);
  line(c, [[x0, y0], [x1 - Math.cos(a) * size * 0.8, y1 - Math.sin(a) * size * 0.8]], color, w);
  c.beginPath(); c.moveTo(x1, y1); for (const s of [-0.42, 0.42]) c.lineTo(x1 - size * Math.cos(a + s), y1 - size * Math.sin(a + s)); c.closePath(); c.fillStyle = color; c.fill();
}
export function text(c, t, x, y, { size = 14, color = INK, align = 'left', base = 'middle', bold, italic, halo, max } = {}) {
  c.font = `${italic ? 'italic ' : ''}${bold ? '600 ' : ''}${size}px ${FONT}`; c.textAlign = align; c.textBaseline = base;
  if (halo) { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 4; c.lineJoin = 'round'; c.strokeText(t, x, y, max); }
  c.fillStyle = color; c.fillText(t, x, y, max);
}
export function dot(c, x, y, r, fill = INK, stroke, w = 2) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = fill; c.fill(); if (stroke) { c.strokeStyle = stroke; c.lineWidth = w; c.stroke(); } }
export function grip(c, x, y) { dot(c, x, y, 9, 'rgba(31,91,216,.16)', BLUE, 1.5); } // something you can drag
// a graph of f(t) that scrolls along with time
export function trace(c, b, f, t, span, top, { color = BLUE, y = '', x = 'time (s)' } = {}) {
  const t0 = Math.max(0, t - span * 0.8), X = (q) => b.x + ((q - t0) / span) * b.w, my = b.y + b.h / 2, Y = (v) => my - (v / top) * (b.h / 2 - 8);
  c.fillStyle = '#fafbfc'; c.fillRect(b.x, b.y, b.w, b.h);
  const step = span > 12 ? 5 : span > 5 ? 2 : span > 2 ? 1 : 0.5;
  for (let q = Math.ceil(t0 / step) * step; q <= t0 + span; q += step) { line(c, [[X(q), b.y], [X(q), b.y + b.h]], '#eceff3', 1); text(c, n(q, 1), X(q), b.y + b.h + 10, { size: 12, color: SOFT, align: 'center' }); }
  line(c, [[b.x, my], [b.x + b.w, my]], '#9aa1ab', 1.2); line(c, [[b.x, b.y], [b.x, b.y + b.h]], '#9aa1ab', 1.2);
  const pts = [], m = 240; for (let i = 0; i <= m; i++) { const q = t0 + ((t - t0) * i) / m; pts.push([X(q), Y(f(q))]); }
  line(c, pts, color, 2.4); dot(c, X(t), Y(f(t)), 5, color);
  text(c, y, b.x + 6, b.y + 9, { size: 12, color: SOFT, halo: true }); text(c, x, b.x + b.w - 4, b.y + b.h - 9, { size: 12, color: SOFT, align: 'right', halo: true });
}
