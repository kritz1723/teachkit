// Resize and rotate helpers. Pure, runnable under node --test.
// Object types opt in with two hooks (each returns a patch, computed from the untouched original):
//   scale(o, fx, fy, ax, ay)   grow by fx, fy about the fixed point (ax, ay)
//   rotate(o, ang, cx, cy)     turn by ang (radians, clockwise on screen) about (cx, cy)
// `freeScale(o)` true = width and height may change separately (boxes); otherwise fx === fy.
import { round2 } from './geom.js';

export function turn(x, y, cx, cy, ang) {
  const c = Math.cos(ang), s = Math.sin(ang), dx = x - cx, dy = y - cy;
  return [cx + dx * c - dy * s, cy + dx * s + dy * c];
}
export const normAng = (a) => { a = (a % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2); return a < 1e-6 || a > Math.PI * 2 - 1e-6 ? 0 : a; };

// ---- boxes { x, y, w, h, rot? } turned about their centre ----
export const centre = (o) => [o.x + o.w / 2, o.y + o.h / 2];
export const toLocal = (o, x, y) => (o.rot ? turn(x, y, ...centre(o), -o.rot) : [x, y]);
export const toWorld = (o, x, y) => (o.rot ? turn(x, y, ...centre(o), o.rot) : [x, y]);
export function boxBounds(o, pad = 0) {
  const c = [[o.x, o.y], [o.x + o.w, o.y], [o.x + o.w, o.y + o.h], [o.x, o.y + o.h]].map(([x, y]) => toWorld(o, x, y));
  const xs = c.map((p) => p[0]), ys = c.map((p) => p[1]);
  return { x0: Math.min(...xs) - pad, y0: Math.min(...ys) - pad, x1: Math.max(...xs) + pad, y1: Math.max(...ys) + pad };
}
export function inBox(o, x, y, r = 0) {
  const [lx, ly] = toLocal(o, x, y);
  return lx >= o.x - r && lx <= o.x + o.w + r && ly >= o.y - r && ly <= o.y + o.h + r;
}
// run draw() with the canvas turned with the box
export function drawTurned(ctx, o, draw) {
  if (!o.rot) { draw(); return; }
  const [cx, cy] = centre(o);
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(o.rot); ctx.translate(-cx, -cy); draw(); ctx.restore();
}
export const scaleBox = (o, fx, fy, ax, ay) => {
  const [cx, cy] = centre(o), w = o.w * fx, h = o.h * fy, nx = ax + (cx - ax) * fx, ny = ay + (cy - ay) * fy;
  return { x: round2(nx - w / 2), y: round2(ny - h / 2), w: round2(w), h: round2(h) };
};
export const rotateBox = (o, ang, cx, cy) => {
  const [mx, my] = turn(...centre(o), cx, cy, ang);
  return { x: round2(mx - o.w / 2), y: round2(my - o.h / 2), rot: normAng((o.rot || 0) + ang) };
};

// ---- flat point lists: [x, y, ...] with `step` numbers per point ----
export const scaleList = (a, step, fx, fy, ax, ay) => a.map((v, i) => (i % step === 0 ? round2(ax + (v - ax) * fx) : i % step === 1 ? round2(ay + (v - ay) * fy) : v));
export function rotateList(a, step, ang, cx, cy) {
  const out = a.slice();
  for (let i = 0; i < a.length; i += step) { const [x, y] = turn(a[i], a[i + 1], cx, cy, ang); out[i] = round2(x); out[i + 1] = round2(y); }
  return out;
}

// The growth for a drag of handle `k` ('nw','n','ne','e','se','s','sw','w') of box b to (x, y).
export function dragScale(b, k, x, y, uniform) {
  const w = Math.max(b.x1 - b.x0, 0.01), h = Math.max(b.y1 - b.y0, 0.01);
  const ax = k.includes('w') ? b.x1 : k.includes('e') ? b.x0 : (b.x0 + b.x1) / 2;
  const ay = k.includes('n') ? b.y1 : k.includes('s') ? b.y0 : (b.y0 + b.y1) / 2;
  let fx = k.includes('w') ? (b.x1 - x) / w : k.includes('e') ? (x - b.x0) / w : 1;
  let fy = k.includes('n') ? (b.y1 - y) / h : k.includes('s') ? (y - b.y0) / h : 1;
  if (uniform) fx = fy = k.length === 1 ? (k === 'e' || k === 'w' ? fx : fy) : (fx * w * w + fy * h * h) / (w * w + h * h);
  const min = (size) => Math.min(1, 8 / size); // nothing shrinks to a dot or flips over
  if (uniform) fx = fy = Math.max(fx, min(Math.max(w, h)));
  else { fx = Math.max(fx, min(w)); fy = Math.max(fy, min(h)); }
  return { fx, fy, ax, ay };
}
