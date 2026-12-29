// Paint fill (bucket): tap inside a closed area and it fills with colour, under the ink.
//   - inside a rectangle or ellipse: the box itself gets the fill (moves with it)
//   - on an existing fill: recolours it
//   - anywhere else: the area round the tap is found from what is drawn on screen (pen lines,
//     shapes, text…), small gaps in hand-drawn lines are bridged, and the area is stored as a
//     'fill' object: outlines in board units, drawn even-odd so holes (islands) stay empty.
import { scaleList, rotateList } from '../../core/xform.js';
import { DARK_COLORS } from '../../core/ink.js';
import { uuid } from '../../core/scene.js';

import { isClosed } from './shapes.js';
export const FILL_COLORS = ['#ffe066', '#74c0fc', '#8ce99a', '#ffa8a8', '#b197fc', '#ffc078', '#dee2e6', '#1d1d1f', ...DARK_COLORS];

// ---------- pure raster helpers (tested in tests/fill.test.js) ----------

// Grows the set pixels of a w x h mask by r pixels (square), returns a new mask.
export function dilate(m, w, h, r) {
  if (r <= 0) return m.slice();
  const t = new Uint8Array(w * h), out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    let run = -1e9; // last set x seen
    const row = y * w;
    for (let x = 0; x < w + r; x++) {
      if (x < w && m[row + x]) run = x;
      const tx = x - r;
      if (tx >= 0 && tx < w && x - run <= 2 * r) t[row + tx] = 1;
    }
  }
  for (let x = 0; x < w; x++) {
    let run = -1e9;
    for (let y = 0; y < h + r; y++) {
      if (y < h && t[y * w + x]) run = y;
      const ty = y - r;
      if (ty >= 0 && ty < h && y - run <= 2 * r) out[ty * w + x] = 1;
    }
  }
  return out;
}

// Flood fill of the open (0) pixels connected to (sx, sy). Returns { region, open } where open
// means the area reaches the edge of the picture (not closed).
export function flood(barrier, w, h, sx, sy) {
  const region = new Uint8Array(w * h);
  if (sx < 0 || sy < 0 || sx >= w || sy >= h || barrier[sy * w + sx]) return { region, open: false, empty: true };
  let open = false;
  const stack = [sx, sy];
  while (stack.length) {
    const y = stack.pop(), x0 = stack.pop();
    let x = x0;
    const row = y * w;
    if (region[row + x] || barrier[row + x]) continue;
    while (x > 0 && !barrier[row + x - 1] && !region[row + x - 1]) x--;
    let upOn = false, downOn = false;
    for (; x < w && !barrier[row + x] && !region[row + x]; x++) {
      region[row + x] = 1;
      if (x === 0 || x === w - 1 || y === 0 || y === h - 1) open = true;
      if (y > 0) {
        const free = !barrier[row - w + x] && !region[row - w + x];
        if (free && !upOn) { stack.push(x, y - 1); upOn = true; } else if (!free) upOn = false;
      }
      if (y < h - 1) {
        const free = !barrier[row + w + x] && !region[row + w + x];
        if (free && !downOn) { stack.push(x, y + 1); downOn = true; } else if (!free) downOn = false;
      }
    }
  }
  return { region, open, empty: false };
}

// Outlines of the set pixels as closed loops of corner points [x0,y0,x1,y1,…] (pixel units),
// only where the direction changes. Outer edges run clockwise, holes the other way.
export function traceContours(m, w, h) {
  const W = w + 1, n1 = new Int32Array(W * (h + 1)).fill(-1), n2 = new Int32Array(W * (h + 1)).fill(-1);
  const edge = (a, b) => { if (n1[a] < 0) n1[a] = b; else n2[a] = b; };
  const set = (x, y) => x >= 0 && y >= 0 && x < w && y < h && m[y * w + x];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!m[y * w + x]) continue;
    if (!set(x, y - 1)) edge(y * W + x, y * W + x + 1);
    if (!set(x + 1, y)) edge(y * W + x + 1, (y + 1) * W + x + 1);
    if (!set(x, y + 1)) edge((y + 1) * W + x + 1, (y + 1) * W + x);
    if (!set(x - 1, y)) edge((y + 1) * W + x, y * W + x);
  }
  const take = (a) => { let b = n1[a]; if (b >= 0) { n1[a] = n2[a]; n2[a] = -1; } return b; };
  const loops = [];
  for (let s = 0; s < n1.length; s++) {
    while (n1[s] >= 0) {
      const pts = []; let a = s, pdx = 0, pdy = 0;
      for (let guard = 0; guard < 4 * w * h + 8; guard++) {
        const b = take(a);
        if (b < 0) break;
        const dx = (b % W) - (a % W), dy = Math.floor(b / W) - Math.floor(a / W);
        if (dx !== pdx || dy !== pdy) { pts.push(a % W, Math.floor(a / W)); pdx = dx; pdy = dy; }
        a = b;
        if (a === s) break;
      }
      if (pts.length >= 6) loops.push(pts);
    }
  }
  return loops;
}

// Douglas–Peucker on a closed loop [x,y,…]: drops points within eps of the outline.
export function simplifyLoop(p, eps) {
  const n = p.length / 2;
  if (n <= 4) return p;
  // split at the point farthest from the first
  let far = 0, best = -1;
  for (let i = 1; i < n; i++) { const d = (p[2 * i] - p[0]) ** 2 + (p[2 * i + 1] - p[1]) ** 2; if (d > best) { best = d; far = i; } }
  const keep = new Uint8Array(n); keep[0] = keep[far] = 1;
  const seg = (i, j) => { // indices along the ring, j > i (mod n handled by caller)
    const stack = [[i, j]];
    while (stack.length) {
      const [s, e] = stack.pop();
      const ax = p[2 * (s % n)], ay = p[2 * (s % n) + 1], bx = p[2 * (e % n)], by = p[2 * (e % n) + 1];
      const L = Math.hypot(bx - ax, by - ay) || 1;
      let idx = -1, dmax = eps;
      for (let k = s + 1; k < e; k++) {
        const x = p[2 * (k % n)], y = p[2 * (k % n) + 1];
        const d = Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / L;
        if (d > dmax) { dmax = d; idx = k; }
      }
      if (idx >= 0) { keep[idx % n] = 1; stack.push([s, idx], [idx, e]); }
    }
  };
  seg(0, far); seg(far, n);
  const out = [];
  for (let i = 0; i < n; i++) if (keep[i]) out.push(p[2 * i], p[2 * i + 1]);
  return out;
}

// ---------- the 'fill' object ----------
function pathOf(o) {
  const path = new Path2D();
  for (const q of o.paths) {
    path.moveTo(q[0], q[1]);
    for (let i = 2; i < q.length; i += 2) path.lineTo(q[i], q[i + 1]);
    path.closePath();
  }
  return path;
}
function boundsOf(o) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const q of o.paths) for (let i = 0; i < q.length; i += 2) {
    x0 = Math.min(x0, q[i]); x1 = Math.max(x1, q[i]); y0 = Math.min(y0, q[i + 1]); y1 = Math.max(y1, q[i + 1]);
  }
  return { x0, y0, x1, y1 };
}
// even-odd point-in-outline test
function inside(o, x, y) {
  let c = false;
  for (const q of o.paths) {
    for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) {
      const xi = q[i], yi = q[i + 1], xj = q[j], yj = q[j + 1];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
    }
  }
  return c;
}

export const fillType = {
  zIndex: () => 0, // under ink and shapes
  cuttable: true, inArea: (o, x, y) => inside(o, x, y),
  colors: FILL_COLORS,
  prepare(o) { return { path: pathOf(o), bounds: boundsOf(o) }; },
  render(ctx, o, c) { ctx.fillStyle = o.color; ctx.fill(c.path, 'evenodd'); },
  hitTest(o, x, y) { return inside(o, x, y); },
  lowHit: true,    // lines drawn over a fill are picked first
  eraseLast: true, // the eraser removes a fill only when it touched nothing else
  translate(o, dx, dy) { return { paths: o.paths.map((q) => q.map((v, i) => +(v + (i % 2 ? dy : dx)).toFixed(1))) }; },
  scale: (o, fx, fy, ax, ay) => ({ paths: o.paths.map((q) => scaleList(q, 2, fx, fy, ax, ay)) }),
  rotate: (o, ang, cx, cy) => ({ paths: o.paths.map((q) => rotateList(q, 2, ang, cx, cy)) }),
  migrate: (o) => o,
};

// ---------- the tool ----------
const MAX_PX = 2.4e6; // picture size used to find the area

export class FillTool {
  constructor(app, def) { Object.assign(this, def); this.app = app; this.cursor = 'crosshair'; }
  get st() { return this.app.style[this.id]; }
  options() { return { colors: this.colors, hint: 'Tap inside a closed shape or drawing to fill it.' }; }
  begin(pt) { this.pt = pt; }
  add() {}
  cancel() { this.pt = null; }
  end() {
    const pt = this.pt; this.pt = null;
    if (pt) this.fillAt(pt.x, pt.y, this.st.color);
  }

  fillAt(x, y, color) {
    const app = this.app, pid = app.page.id;
    // an existing fill under the tap: recolour it
    const prev = app.objectAt(x, y, 0, 'select', (o) => o.type === 'fill');
    if (prev) { if (prev.color !== color) app.updateObjects([{ id: prev.id, patch: { color } }]); return true; }
    // a rectangle or ellipse round the tap: fill the box itself
    const box = app.objectAt(x, y, 0, 'select', (o) => o.type === 'shape' && isClosed(o));
    if (box && !this.inkInside(box, x, y)) { app.updateObjects([{ id: box.id, patch: { fill: color } }]); return true; }
    const paths = this.region(x, y);
    if (!paths) return false;
    app.exec({ op: 'add', page: pid, obj: { id: uuid(), type: 'fill', color, paths } });
    return true;
  }

  // Is there other drawing inside the box between the tap and the box edge? Then fill the area
  // the tap is in (e.g. one half of a divided box), not the whole box.
  inkInside(box, x, y) {
    const app = this.app;
    return app.page.objects.some((o) => {
      if (o.id === box.id || o.type === 'fill' || o.type === 'clip') return false;
      const b = app.prep(o)?.bounds;
      return b && b.x0 >= box.x - 2 && b.x1 <= box.x + box.w + 2 && b.y0 >= box.y - 2 && b.y1 <= box.y + box.h + 2;
    });
  }

  // Finds the closed area round (x, y) in what is on screen; returns outlines in board units or null.
  region(x, y) {
    const app = this.app, r = app.view.visible(), ww = r.x1 - r.x0, wh = r.y1 - r.y0;
    const s = Math.min(app.view.v.zoom, Math.sqrt(MAX_PX / (ww * wh)));
    const w = Math.max(1, Math.round(ww * s)), h = Math.max(1, Math.round(wh * s));
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.setTransform(s, 0, 0, s, -r.x0 * s, -r.y0 * s);
    for (const o of app.page.objects) {
      if (o.type === 'fill' || o.type === 'clip' || app.hidden.has(o.id)) continue;
      const t = app.types.get(o.type), c = t && app.prep(o);
      if (!c) continue;
      // boxes count by their outline only, so a filled box does not block the area inside it
      if (o.type === 'shape' && o.fill) t.render(ctx, { ...o, fill: undefined }, c, app); else t.render(ctx, o, c, app);
    }
    const px = ctx.getImageData(0, 0, w, h).data, bar = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) bar[i] = px[i * 4 + 3] > 60 ? 1 : 0;
    const gap = Math.max(1, Math.round((4 * s) / app.view.v.zoom)); // bridges gaps up to about 8 screen pixels
    const closed = dilate(bar, w, h, gap);
    const sx = Math.floor((x - r.x0) * s), sy = Math.floor((y - r.y0) * s);
    const f = flood(closed, w, h, sx, sy);
    if (f.empty) { app.toast('Tap inside an empty area to fill it.'); return null; }
    if (f.open) { app.toast('That area is not closed (or goes off the screen). Close the gap, or zoom out, then fill.', 5000); return null; }
    const grown = dilate(f.region, w, h, gap + 1); // tuck the fill under the lines round it
    const loops = traceContours(grown, w, h).map((q) => simplifyLoop(q, 0.8))
      .filter((q) => q.length >= 6)
      .map((q) => q.map((v, i) => +((i % 2 ? r.y0 : r.x0) + v / s).toFixed(1)));
    return loops.length ? loops : null;
  }
}
