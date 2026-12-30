// Geometry helpers. Pure, runnable under node --test.
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// Stroke width for pressure p (0..1). p = 0.5 (mouse, or pressure off) gives exactly w.
export const widthAt = (w, p) => w * (0.3 + 1.4 * clamp(p, 0, 1));

export function distToSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
  const t = l ? clamp(((px - ax) * dx + (py - ay) * dy) / l, 0, 1) : 0;
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}

// Ramer-Douglas-Peucker on flat [x,y,p,...]. Pressure counts as a 3rd axis scaled by pScale,
// so a change in pressure (= width) is kept even on a straight line.
export function rdp(pts, eps, pScale = 0) {
  const n = pts.length / 3;
  if (n <= 2) return pts.slice();
  const keep = new Uint8Array(n);
  keep[0] = keep[n - 1] = 1;
  const stack = [[0, n - 1]];
  while (stack.length) {
    const [s, e] = stack.pop();
    let md = 0, mi = -1;
    const ax = pts[3 * s], ay = pts[3 * s + 1], az = pts[3 * s + 2] * pScale;
    const dx = pts[3 * e] - ax, dy = pts[3 * e + 1] - ay, dz = pts[3 * e + 2] * pScale - az;
    const l = dx * dx + dy * dy + dz * dz;
    for (let i = s + 1; i < e; i++) {
      const px = pts[3 * i] - ax, py = pts[3 * i + 1] - ay, pz = pts[3 * i + 2] * pScale - az;
      const t = l ? clamp((px * dx + py * dy + pz * dz) / l, 0, 1) : 0;
      const d = Math.hypot(px - t * dx, py - t * dy, pz - t * dz);
      if (d > md) { md = d; mi = i; }
    }
    if (md > eps) { keep[mi] = 1; stack.push([s, mi], [mi, e]); }
  }
  const out = [];
  for (let i = 0; i < n; i++) if (keep[i]) out.push(pts[3 * i], pts[3 * i + 1], pts[3 * i + 2]);
  return out;
}

export const round2 = (v) => Math.round(v * 100) / 100;
export const roundPts = (a) => a.map(round2);

// Catmull-Rom resample of flat [x,y,p,...] into [[x,y,p],...] about `step` apart.
export function resample(pts, step = 1.5) {
  const n = pts.length / 3;
  const P = (i) => { i = clamp(i, 0, n - 1); return [pts[3 * i], pts[3 * i + 1], pts[3 * i + 2]]; };
  if (n < 3) { const o = []; for (let i = 0; i < n; i++) o.push(P(i)); return o; }
  const out = [];
  for (let i = 0; i < n - 1; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    const segs = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let s = 0; s < segs; s++) {
      const t = s / segs, t2 = t * t, t3 = t2 * t;
      const cr = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([cr(p0[0], p1[0], p2[0], p3[0]), cr(p0[1], p1[1], p2[1], p3[1]), p1[2] + (p2[2] - p1[2]) * t]);
    }
  }
  out.push(P(n - 1));
  return out;
}

// Steady hand-drawn ink: flat [x,y,p,...] in, evenly spaced points out. Tablets report whole-pixel
// steps and small shakes; each point becomes a weighted average of its neighbours along the line, over
// about `r` board units either way. The two ends stay exactly where the pen was, and the line does not
// trail behind it. `step` = spacing of the points.
export function steady(pts, r, step) {
  if (!(r > 0) || pts.length < 9) return pts.slice();
  const t = [[pts[0], pts[1], pts[2]]]; let left = step; // equal steps along the line
  for (let i = 3; i < pts.length; i += 3) {
    let [x, y, p] = [pts[i - 3], pts[i - 2], pts[i - 1]]; const X = pts[i], Y = pts[i + 1], P = pts[i + 2];
    let d = Math.hypot(X - x, Y - y);
    while (d >= left) { const f = left / d; x += (X - x) * f; y += (Y - y) * f; p += (P - p) * f; t.push([x, y, p]); d -= left; left = step; }
    left -= d;
  }
  const L = pts.length, end = [pts[L - 3], pts[L - 2], pts[L - 1]], z = t.at(-1);
  if (t.length > 1 && Math.hypot(end[0] - z[0], end[1] - z[1]) < step * 0.5) t.pop();
  t.push(end);
  const n = t.length, m = Math.max(1, Math.round((r * 2) / step)), w = Array.from({ length: m + 1 }, (_, i) => Math.exp(-((i * step) ** 2) / (2 * r * r))), out = [];
  for (let i = 0; i < n; i++) {
    const k = Math.min(m, i, n - 1 - i); let sx = 0, sy = 0, sp = 0, s = 0; // fewer neighbours near an end
    for (let j = -k; j <= k; j++) { const q = t[i + j], v = w[Math.abs(j)]; sx += q[0] * v; sy += q[1] * v; sp += q[2] * v; s += v; }
    out.push(sx / s, sy / s, sp / s);
  }
  return out;
}

export function boundsOf(pts, pad = 0) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < pts.length; i += 3) {
    const x = pts[i], y = pts[i + 1];
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return { x0: x0 - pad, y0: y0 - pad, x1: x1 + pad, y1: y1 + pad };
}

export const intersects = (a, b) => a.x0 <= b.x1 && a.x1 >= b.x0 && a.y0 <= b.y1 && a.y1 >= b.y0;
