// Closed shapes whose edge is worked out as points: (w, h) -> [[x, y], …] from the top left corner.
// Also where the words go in each closed shape, and how large they can be.
const PI = Math.PI, arc = (cx, cy, rx, ry, a, b, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const t = a + ((b - a) * i) / n; return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)]; });
const CLOUD = (() => { // round bumps between points on an oval, then stretched to fill the box
  const n = 9, at = (i) => { const t = -PI / 2 + ((i + 0.5) * 2 * PI) / n; return [Math.cos(t), Math.sin(t)]; }, p = [];
  for (let i = 0; i < n; i++) { const [a, b] = at(i), [c, d] = at(i + 1); for (let k = 0; k < 10; k++) { const f = k / 10, u = 0.3 * Math.sin(PI * f) ** 0.8, x = a + (c - a) * f, y = b + (d - b) * f, l = Math.hypot(a + c, b + d) || 1; p.push([x + ((a + c) / l) * u, y + ((b + d) / l) * u]); } }
  const X = p.map((q) => q[0]), Y = p.map((q) => q[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y);
  return p.map(([x, y]) => [(x - x0) / (x1 - x0), (y - y0) / (y1 - y0)]);
})();
const box = (l) => (w, h) => l.map(([x, y]) => [x * w, y * h]);
const tubeEnd = (w, h) => Math.min(h * 0.2, w * 0.3);
export const OUTLINES = {
  round(w, h) { const r = Math.min(w, h) * 0.2; return [...arc(r, r, r, r, PI, 1.5 * PI), ...arc(w - r, r, r, r, 1.5 * PI, 2 * PI), ...arc(w - r, h - r, r, r, 0, PI / 2), ...arc(r, h - r, r, r, PI / 2, PI)]; },
  hexagon: box([[0.25, 0], [0.75, 0], [1, 0.5], [0.75, 1], [0.25, 1], [0, 0.5]]),
  document: box([[0, 0], [1, 0], ...Array.from({ length: 25 }, (_, i) => { const t = 1 - i / 24; return [t, 0.92 - 0.08 * Math.sin(t * 2 * PI)]; })]),
  cloud: box(CLOUD),
  person: box([[0, 1], ...arc(0.5, 1, 0.5, 0.5, PI, 1.38 * PI, 10), ...arc(0.5, 0.25, 0.27, 0.25, 0.68 * PI, 2.32 * PI, 26), ...arc(0.5, 1, 0.5, 0.5, 1.62 * PI, 2 * PI, 10), [1, 1]]),
  tube(w, h) { const e = tubeEnd(w, h); return [...arc(w - e, h / 2, e, h / 2, -PI / 2, PI / 2, 20), ...arc(e, h / 2, e, h / 2, PI / 2, 1.5 * PI, 20)]; },
};
// lines drawn inside the edge
export const INNER = { tube(w, h) { const e = tubeEnd(w, h); return [arc(w - e, h / 2, e, h / 2, PI / 2, 1.5 * PI, 20)]; } };

// the space for words, as fractions of the box: x, y, w, h
const SPACE = { rect: [0, 0, 1, 1], round: [0.04, 0.04, 0.92, 0.92], ellipse: [0.15, 0.15, 0.7, 0.7], triangle: [0.25, 0.48, 0.5, 0.5], diamond: [0.22, 0.24, 0.56, 0.52], parallelogram: [0.22, 0, 0.56, 1], star: [0.28, 0.36, 0.44, 0.34], hexagon: [0.14, 0.04, 0.72, 0.92], document: [0, 0, 1, 0.84], cloud: [0.1, 0.14, 0.8, 0.72], person: [0.12, 0.54, 0.76, 0.46], tube: [0.12, 0.02, 0.6, 0.96], cuboid: [0, 0.28, 0.76, 0.7], cylinder: [0.04, 0.28, 0.92, 0.6], cone: [0.28, 0.45, 0.44, 0.4], sphere: [0.15, 0.15, 0.7, 0.7], hemisphere: [0.18, 0.25, 0.64, 0.5] };
export function wordBox(o) { const [x, y, w, h] = SPACE[o.kind] || [0.25, 0.4, 0.5, 0.4], p = 6; return { x: o.x + x * o.w + p, y: o.y + y * o.h + p, w: Math.max(10, w * o.w - 2 * p), h: Math.max(10, h * o.h - 2 * p) }; }
// the largest size that fits; wrap and measure are passed in so this can be tested without a page
export function fitWords(text, b, wrap, measure, lh = 1.25) {
  let size = Math.max(14, Math.min(36, b.h * 0.42));
  for (;; size -= 1) { const lines = wrap(text, size, b.w); if (size <= 8 || (lines.length * size * lh <= b.h && lines.every((l) => measure(l, size) <= b.w + 0.5))) return { size, lines, lh }; }
}
