// Rough ink -> clean shape. Pure, runnable under node --test.
// tidy([x,y,p,...]) -> { kind:'line', x1,y1,x2,y2 } | { kind:'rect'|'ellipse', x,y,w,h } | null
import { distToSeg, boundsOf } from '../../core/geom.js';

const CLOSE = 0.035; // average distance from the clean shape, as a share of its diagonal

export function tidy(pts) {
  const n = pts.length / 3;
  if (n < 3) return null;
  const b = boundsOf(pts), w = b.x1 - b.x0, h = b.y1 - b.y0, diag = Math.hypot(w, h);
  if (diag < 12) return null;
  // evenly spaced points, so slow corners do not count more
  let len = 0;
  const even = [[pts[0], pts[1]]], step = diag / 60;
  for (let i = 1, carry = 0; i < n; i++) {
    const ax = pts[3 * i - 3], ay = pts[3 * i - 2], dx = pts[3 * i] - ax, dy = pts[3 * i + 1] - ay, d = Math.hypot(dx, dy);
    if (!d) continue;
    for (let s = step - carry; s <= d; s += step) even.push([ax + (dx * s) / d, ay + (dy * s) / d]);
    carry = (carry + d) % step; len += d;
  }
  const mean = (f) => even.reduce((t, p) => t + f(p[0], p[1]), 0) / even.length;
  let [x1, y1] = pts, x2 = pts[3 * n - 3], y2 = pts[3 * n - 2];
  const chord = Math.hypot(x2 - x1, y2 - y1);
  if (chord > 0.85 * len && Math.max(...even.map(([x, y]) => distToSeg(x, y, x1, y1, x2, y2))) < 0.07 * chord) {
    const a = Math.abs(Math.atan2(y2 - y1, x2 - x1)), off = 0.06; // nearly level or upright: make it exactly so
    if (a < off || a > Math.PI - off) y1 = y2 = (y1 + y2) / 2;
    else if (Math.abs(a - Math.PI / 2) < off) x1 = x2 = (x1 + x2) / 2;
    return { kind: 'line', x1, y1, x2, y2 };
  }
  if (chord > 0.2 * len || Math.min(w, h) < 0.12 * diag || len > 4.2 * diag) return null; // open, too thin, or scribbled over
  const cx = b.x0 + w / 2, cy = b.y0 + h / 2, rx = w / 2, ry = h / 2;
  const eEll = mean((x, y) => Math.abs(Math.hypot((x - cx) / rx, (y - cy) / ry) - 1) * Math.min(rx, ry)) / diag;
  const eRect = mean((x, y) => Math.min(x - b.x0, b.x1 - x, y - b.y0, b.y1 - y)) / diag;
  if (Math.min(eEll, eRect) > CLOSE) return null;
  const o = { kind: eEll < eRect ? 'ellipse' : 'rect', x: b.x0, y: b.y0, w, h };
  if (Math.abs(w - h) < 0.14 * Math.max(w, h)) { const s = (w + h) / 2; o.x = cx - s / 2; o.y = cy - s / 2; o.w = o.h = s; } // circle, square
  return o;
}
