// 'stroke' object type: { pts:[x,y,p,...], color, w, kind:'pen'|'hl' }
import { widthAt, resample, distToSeg, boundsOf } from '../../core/geom.js';
import { scaleList, rotateList } from '../../core/xform.js';

export const HL_ALPHA = 0.35;
const even = (kind) => kind === 'hl' || kind === 'marker'; // the same width all along
// how wide the line is at pressure p; a brush gives more
export const thick = (kind, w, p) => (even(kind) ? w : kind === 'brush' ? w * (0.15 + 1.5 * Math.min(1, Math.max(0, p))) : widthAt(w, p));

const area = (q) => {
  let a = 0;
  for (let i = 0; i < q.length; i++) { const p = q[i], n = q[(i + 1) % q.length]; a += p[0] * n[1] - n[0] * p[1]; }
  return a;
};
function quad(path, q) {
  if (area(q) < 0) q.reverse(); // same winding as arcs, so nonzero fill unions everything
  path.moveTo(q[0][0], q[0][1]);
  for (let i = 1; i < 4; i++) path.lineTo(q[i][0], q[i][1]);
  path.closePath();
}
function circle(path, x, y, r) { path.moveTo(x + r, y); path.arc(x, y, r, 0, Math.PI * 2); }

// Pen: variable-width outline made of quads + round joints/caps, filled once.
// Highlighter: constant-width centre line, stroked once (no self-overlap darkening).
export function buildPath(pts, w, kind) {
  const t = resample(pts, 1.5), n = t.length, path = new Path2D();
  if (!n) return path;
  if (even(kind)) {
    path.moveTo(t[0][0], t[0][1]);
    if (n === 1) path.lineTo(t[0][0] + 0.01, t[0][1]);
    for (let i = 1; i < n; i++) path.lineTo(t[i][0], t[i][1]);
    return path;
  }
  const r = t.map((p) => thick(kind, w, p[2]) / 2);
  if (kind === 'brush' && n > 2) { // the ends run out to a point
    const d = [0]; for (let i = 1; i < n; i++) d.push(d[i - 1] + Math.hypot(t[i][0] - t[i - 1][0], t[i][1] - t[i - 1][1]));
    const len = Math.min(w * 2, d[n - 1] / 2) || 1;
    for (let i = 0; i < n; i++) r[i] *= Math.min(1, 0.12 + 0.88 * Math.sqrt(Math.min(d[i], d[n - 1] - d[i]) / len));
  }
  if (n === 1) { circle(path, t[0][0], t[0][1], r[0]); return path; }
  const L = [], R = [];
  let nx = 0, ny = 1;
  for (let i = 0; i < n; i++) {
    const a = t[Math.max(0, i - 1)], b = t[Math.min(n - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    if (len > 1e-6) { nx = -dy / len; ny = dx / len; }
    L.push([t[i][0] + nx * r[i], t[i][1] + ny * r[i]]);
    R.push([t[i][0] - nx * r[i], t[i][1] - ny * r[i]]);
  }
  for (let i = 0; i < n - 1; i++) quad(path, [L[i], L[i + 1], R[i + 1], R[i]]);
  circle(path, t[0][0], t[0][1], r[0]);
  circle(path, t[n - 1][0], t[n - 1][1], r[n - 1]);
  for (let i = 1; i < n - 1; i++) { // round joints where the line turns sharply
    const ax = t[i][0] - t[i - 1][0], ay = t[i][1] - t[i - 1][1], bx = t[i + 1][0] - t[i][0], by = t[i + 1][1] - t[i][1];
    const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
    if (la && lb && (ax * bx + ay * by) / (la * lb) < 0.9) circle(path, t[i][0], t[i][1], r[i]);
  }
  return path;
}

const halfWidth = (o, p) => thick(o.kind, o.w, p) / 2;

export function render(ctx, o, path) {
  if (even(o.kind)) {
    ctx.save();
    if (o.kind === 'hl') ctx.globalAlpha = HL_ALPHA; ctx.strokeStyle = o.color; ctx.lineWidth = o.w;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.stroke(path);
    ctx.restore();
  } else {
    ctx.fillStyle = o.color; ctx.fill(path);
  }
}

export const strokeType = {
  weight: (o) => ({ k: 'w', list: o.kind === 'hl' ? [8, 12, 22, 36, 50] : o.kind === 'marker' ? [6, 10, 16, 24, 36] : o.kind === 'brush' ? [8, 14, 24, 36, 50] : [1.5, 3, 4.5, 6, 10] }),
  prepare(o) {
    let maxP = 0;
    for (let i = 2; i < o.pts.length; i += 3) maxP = Math.max(maxP, o.pts[i]);
    return { path: buildPath(o.pts, o.w, o.kind), bounds: boundsOf(o.pts, halfWidth(o, maxP) + 1) };
  },
  render(ctx, o, c) { render(ctx, o, c.path); },
  zIndex: (o) => (o.kind === 'hl' ? 0 : 1), // highlighter sits under ink
  hitTest(o, x, y, r) {
    const p = o.pts, n = p.length / 3;
    if (n === 1) return Math.hypot(x - p[0], y - p[1]) <= r + halfWidth(o, p[2]);
    for (let i = 0; i < n - 1; i++) {
      const j = 3 * i;
      const d = distToSeg(x, y, p[j], p[j + 1], p[j + 3], p[j + 4]);
      if (d <= r + halfWidth(o, Math.max(p[j + 2], p[j + 5]))) return true;
    }
    return false;
  },
  translate(o, dx, dy) { return { pts: o.pts.map((v, i) => (i % 3 === 0 ? v + dx : i % 3 === 1 ? v + dy : v)) }; },
  scale: (o, fx, fy, ax, ay) => ({ pts: scaleList(o.pts, 3, fx, fy, ax, ay), w: +(o.w * fx).toFixed(2) }), // ink thickens as it grows
  rotate: (o, ang, cx, cy) => ({ pts: rotateList(o.pts, 3, ang, cx, cy) }),
  migrate: (o) => o,
};
