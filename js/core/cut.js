// Rubbing out part of something. A rub is [r, x, y, x, y, ...]: a round eraser of radius r along a path,
// in board units.
//   - ink and lines are really divided: splitStroke / splitLine give the pieces that are left
//   - anything else (boxes, fills, text, stamps, diagram parts) keeps its rubs in `cut` and is drawn
//     without them. A type opts in with `cuttable: true`; the rubs then move, grow and turn with it.
// Missing `cut` = whole, so older boards are unchanged.
import { distToSeg, rdp, round2, widthAt } from './geom.js';
import { turn } from './xform.js';

export function rubDist(rub, x, y) {
  let d = rub.length < 5 ? Math.hypot(x - rub[1], y - rub[2]) : Infinity;
  for (let i = 1; i + 3 < rub.length; i += 2) d = Math.min(d, distToSeg(x, y, rub[i], rub[i + 1], rub[i + 2], rub[i + 3]));
  return d;
}
export const inCut = (cut, x, y) => cut.some((q) => rubDist(q, x, y) <= q[0]);
export function rubOf(r, trail) { // trail: [[x, y], ...]
  const p = rdp(trail.flatMap(([x, y]) => [x, y, 0]), r * 0.12), out = [round2(r)];
  for (let i = 0; i < p.length; i += 3) out.push(round2(p[i]), round2(p[i + 1]));
  return out;
}
// The part of a rub that comes near a box { x0, y0, x1, y1 }; [] when none does.
export function rubNear(rub, b) {
  const r = rub[0], out = []; let now = null;
  const near = (x0, y0, x1, y1) => Math.max(x0, x1) + r >= b.x0 && Math.min(x0, x1) - r <= b.x1 && Math.max(y0, y1) + r >= b.y0 && Math.min(y0, y1) - r <= b.y1;
  if (rub.length < 5) return near(rub[1], rub[2], rub[1], rub[2]) ? [rub] : [];
  for (let i = 1; i + 3 < rub.length; i += 2) {
    if (!near(rub[i], rub[i + 1], rub[i + 2], rub[i + 3])) { now = null; continue; }
    if (!now) out.push(now = [r, rub[i], rub[i + 1]]);
    now.push(rub[i + 2], rub[i + 3]);
  }
  return out;
}
const mapCut = (cut, f, k = 1) => cut.map((q) => { const out = [round2(q[0] * k)]; for (let i = 1; i < q.length; i += 2) { const [x, y] = f(q[i], q[i + 1]); out.push(round2(x), round2(y)); } return out; });

// ---- drawing ----
const BIG = 1e6;
export function drawCut(ctx, cut, draw) {
  ctx.save();
  for (const q of cut) for (let i = 1; i === 1 || i + 3 < q.length; i += 2) {
    const r = q[0], x = q[i], y = q[i + 1], X = q[i + 2] ?? x, Y = q[i + 3] ?? y, a = Math.atan2(Y - y, X - x), p = new Path2D();
    p.rect(-BIG, -BIG, 2 * BIG, 2 * BIG); // everything but this stretch of the eraser's path
    p.moveTo(x + r * Math.cos(a + Math.PI / 2), y + r * Math.sin(a + Math.PI / 2));
    p.arc(x, y, r, a + Math.PI / 2, a + Math.PI * 1.5); p.arc(X, Y, r, a - Math.PI / 2, a + Math.PI / 2); p.closePath();
    ctx.clip(p, 'evenodd');
  }
  draw(); ctx.restore();
}
export function withCuts(t) {
  const w = { ...t };
  w.render = (ctx, o, c, app) => (o.cut?.length ? drawCut(ctx, o.cut, () => t.render(ctx, o, c, app)) : t.render(ctx, o, c, app));
  if (t.hitTest) w.hitTest = (o, x, y, ...more) => !(o.cut && inCut(o.cut, x, y)) && t.hitTest(o, x, y, ...more);
  const also = (k, f, g) => { if (t[k]) w[k] = (o, ...a) => { const p = t[k](o, ...a); return p && o.cut ? { ...p, cut: mapCut(o.cut, f(...a), g?.(...a)) } : p; }; };
  also('translate', (dx, dy) => (x, y) => [x + dx, y + dy]);
  also('scale', (fx, fy, ax, ay) => (x, y) => [ax + (x - ax) * fx, ay + (y - ay) * fy], (fx, fy) => Math.sqrt(Math.abs(fx * fy)));
  also('rotate', (ang, cx, cy) => (x, y) => turn(x, y, cx, cy, ang));
  return w;
}

// ---- ink: what is left, as lists of points. null = the rub took nothing ----
export function splitStroke(o, rubs) {
  const p = o.pts, half = (q) => (o.kind === 'hl' || o.kind === 'marker' ? o.w : widthAt(o.w, q)) / 2, reach = (q) => rubs[0][0] + half(q) * 0.6;
  const gone = (x, y, q) => rubs.some((r) => rubDist(r, x, y) <= reach(q));
  if (p.length === 3) return gone(...p) ? [] : null;
  const step = Math.max(0.25, Math.min(1.5, rubs[0][0] / 4)), out = []; let now = null, took = false;
  const put = (x, y, q, real) => {
    if (gone(x, y, q)) { took = true; now = null; return; }
    if (!now) { out.push(now = { pts: [x, y, q], end: null }); return; }
    if (real) { now.pts.push(x, y, q); now.end = null; } else now.end = [x, y, q];
  };
  const close = (s) => { if (s?.end) { s.pts.push(...s.end); s.end = null; } };
  for (let i = 0; i + 3 < p.length; i += 3) {
    const n = Math.max(1, Math.ceil(Math.hypot(p[i + 3] - p[i], p[i + 4] - p[i + 1]) / step));
    for (let k = i ? 1 : 0; k <= n; k++) { const f = k / n, was = now; put(p[i] + (p[i + 3] - p[i]) * f, p[i + 1] + (p[i + 4] - p[i + 1]) * f, p[i + 2] + (p[i + 5] - p[i + 2]) * f, k === 0 || k === n); if (was && was !== now) close(was); }
  }
  close(now);
  if (!took) return null;
  const long = (q) => { let s = 0; for (let i = 3; i < q.length; i += 3) s += Math.hypot(q[i] - q[i - 3], q[i + 1] - q[i - 2]); return s; };
  return out.map((s) => s.pts.map(round2)).filter((q) => long(q) > 1);
}

// ---- straight and curved lines and arrows: patches for what is left ----
export function splitLine(o, rubs) {
  const bent = Number.isFinite(o.cx), P = [[o.x1, o.y1], bent ? [o.cx, o.cy] : [(o.x1 + o.x2) / 2, (o.y1 + o.y2) / 2], [o.x2, o.y2]];
  const mix = (a, b) => [0, 1].map((k) => (1 - a) * (1 - b) * P[0][k] + ((1 - a) * b + a * (1 - b)) * P[1][k] + a * b * P[2][k]); // the curve's own corner points
  const n = Math.max(20, Math.ceil(Math.hypot(o.x2 - o.x1, o.y2 - o.y1))), reach = rubs[0][0] + o.w * 0.3, runs = []; let from = null, took = false;
  for (let i = 0; i <= n; i++) {
    const [x, y] = mix(i / n, i / n), off = rubs.some((r) => rubDist(r, x, y) <= reach);
    if (off) { took = true; if (from != null && i - 1 > from) runs.push([from / n, (i - 1) / n]); from = null; } else from ??= i;
  }
  if (from != null && from < n) runs.push([from / n, 1]);
  if (!took) return null;
  const heads = o.heads || 'end', longest = Math.max(...runs.map(([a, b]) => b - a));
  return runs.filter(([a, b]) => { const [x, y] = mix(a, a), [X, Y] = mix(b, b); return Math.hypot(X - x, Y - y) > 1; }).map(([a, b]) => {
    const [x1, y1] = mix(a, a).map(round2), [x2, y2] = mix(b, b).map(round2), q = { x1, y1, x2, y2 };
    if (bent) [q.cx, q.cy] = mix(a, b).map(round2);
    if (o.kind !== 'arrow') return q;
    if (o.head === 'mid') return b - a === longest ? q : { ...q, kind: 'line' };
    const start = heads !== 'end' && a === 0, end = heads !== 'start' && b === 1;
    return start || end ? { ...q, heads: start && end ? 'both' : start ? 'start' : 'end' } : { ...q, kind: 'line' };
  });
}
