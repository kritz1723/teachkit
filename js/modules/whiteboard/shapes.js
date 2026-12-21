// 'shape' type: line / arrow { x1,y1,x2,y2 } and rect / ellipse { x,y,w,h,rot }. Shift constrains.
import { distToSeg } from '../../core/geom.js';
import { icons } from '../../core/icons.js';
import { uuid } from '../../core/scene.js';

const headLen = (w) => Math.max(10, w * 4);
const isBox = (o) => o.kind === 'rect' || o.kind === 'ellipse';
// Boxes use w/h for size, so their line width is `sw`; lines and arrows use `w`.
const lw = (o) => (isBox(o) ? o.sw ?? 2 : o.w);
// Optional looks (missing = the original look, so older boards draw as before):
//   heads: 'end' | 'start' | 'both'   (arrows; default 'end')
//   head:  'fill' | 'open' | 'mid'    (filled triangle, open V, or arrowheads part-way along)
//   dash:  'solid' | 'dash' | 'dot'   (any shape)
//   cx, cy: control point of a curved line or arrow (quadratic curve)
const curved = (o) => !isBox(o) && Number.isFinite(o.cx) && Number.isFinite(o.cy);
const at = (o, t) => {
  if (!curved(o)) return [o.x1 + (o.x2 - o.x1) * t, o.y1 + (o.y2 - o.y1) * t];
  const u = 1 - t;
  return [u * u * o.x1 + 2 * u * t * o.cx + t * t * o.x2, u * u * o.y1 + 2 * u * t * o.cy + t * t * o.y2];
};
// direction of travel at t (from start towards end)
const dirAt = (o, t) => {
  if (!curved(o)) return Math.atan2(o.y2 - o.y1, o.x2 - o.x1);
  const dx = 2 * (1 - t) * (o.cx - o.x1) + 2 * t * (o.x2 - o.cx), dy = 2 * (1 - t) * (o.cy - o.y1) + 2 * t * (o.y2 - o.cy);
  return Math.atan2(dy, dx);
};
const polyline = (o, n = 24) => (curved(o) ? Array.from({ length: n + 1 }, (_, i) => at(o, i / n)) : [[o.x1, o.y1], [o.x2, o.y2]]);

// arrowhead with its tip at (x, y) pointing along ang
function headAt(head, x, y, ang, L, open) {
  head.moveTo(x - L * Math.cos(ang - 0.42), y - L * Math.sin(ang - 0.42));
  head.lineTo(x, y);
  head.lineTo(x - L * Math.cos(ang + 0.42), y - L * Math.sin(ang + 0.42));
  if (!open) head.closePath();
}

function build(o) {
  const path = new Path2D(), head = new Path2D();
  if (isBox(o)) {
    if (o.kind === 'rect') path.rect(o.x, o.y, o.w, o.h);
    else path.ellipse(o.x + o.w / 2, o.y + o.h / 2, o.w / 2, o.h / 2, 0, 0, Math.PI * 2);
    return { path, head, open: false };
  }
  const arrow = o.kind === 'arrow', style = o.head || 'fill', heads = o.heads || 'end', L = headLen(lw(o));
  const atEnd = arrow && style !== 'mid' && heads !== 'start', atStart = arrow && style !== 'mid' && heads !== 'end';
  // pull the line back under filled heads so its round end does not poke through the tip
  const len = Math.hypot(o.x2 - o.x1, o.y2 - o.y1) || 1, cut = style === 'fill' ? Math.min(0.45, (L * 0.8) / len) : 0;
  const t0 = atStart ? cut : 0, t1 = atEnd ? 1 - cut : 1;
  const [sx, sy] = curved(o) ? at(o, t0) : [o.x1 + (o.x2 - o.x1) * t0, o.y1 + (o.y2 - o.y1) * t0];
  path.moveTo(sx, sy);
  if (curved(o)) {
    // the part of the curve from t0 to t1, as its own quadratic
    const [ex, ey] = at(o, t1), mt = (t0 + t1) / 2, [mx, my] = at(o, mt);
    path.quadraticCurveTo(2 * mx - (sx + ex) / 2, 2 * my - (sy + ey) / 2, ex, ey);
  } else path.lineTo(o.x1 + (o.x2 - o.x1) * t1, o.y1 + (o.y2 - o.y1) * t1);
  if (arrow) {
    const open = style === 'open';
    if (atEnd) headAt(head, o.x2, o.y2, dirAt(o, 1), L, open);
    if (atStart) headAt(head, o.x1, o.y1, dirAt(o, 0) + Math.PI, L, open);
    if (style === 'mid') {
      // heads part-way along: one in the middle, or two pointing outwards for a double arrow
      const ml = L * 0.85, spots = heads === 'both' ? [[0.3, true], [0.7, false]] : [[0.5, heads === 'start']];
      for (const [t, back] of spots) {
        const a = dirAt(o, t) + (back ? Math.PI : 0), [x, y] = at(o, t);
        headAt(head, x + Math.cos(a) * ml * 0.45, y + Math.sin(a) * ml * 0.45, a, ml, false);
      }
    }
    return { path, head, open };
  }
  return { path, head, open: false };
}

function bounds(o) {
  const pad = lw(o) / 2 + (o.kind === 'arrow' ? headLen(lw(o)) : 0) + 1;
  if (isBox(o)) return { x0: o.x - pad, y0: o.y - pad, x1: o.x + o.w + pad, y1: o.y + o.h + pad };
  const pts = polyline(o), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return { x0: Math.min(...xs) - pad, y0: Math.min(...ys) - pad, x1: Math.max(...xs) + pad, y1: Math.max(...ys) + pad };
}

export function renderShape(ctx, o, c) {
  ctx.save();
  const w = lw(o);
  ctx.strokeStyle = o.color; ctx.fillStyle = o.color; ctx.lineWidth = w;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (o.fill && isBox(o)) { ctx.globalAlpha = 0.18; ctx.fill(c.path); ctx.globalAlpha = 1; }
  if (o.dash === 'dash') ctx.setLineDash([w * 3 + 4, w * 2 + 5]);
  else if (o.dash === 'dot') ctx.setLineDash([0.01, w * 2 + 4]);
  ctx.stroke(c.path);
  ctx.setLineDash([]);
  if (o.kind === 'arrow') { if (c.open) ctx.stroke(c.head); else { ctx.fill(c.head); ctx.lineWidth = Math.min(w, 2); ctx.stroke(c.head); } }
  ctx.restore();
}

export const shapeType = {
  prepare(o) { return { ...build(o), bounds: bounds(o) }; },
  render(ctx, o, c) { renderShape(ctx, o, c); },
  hitTest(o, x, y, r, app, mode) {
    const tol = r + lw(o) / 2 + 2;
    if (!isBox(o)) {
      const pts = polyline(o);
      for (let i = 0; i < pts.length - 1; i++) if (distToSeg(x, y, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]) <= tol) return true;
      return false;
    }
    if (o.kind === 'rect') {
      const inside = x >= o.x && x <= o.x + o.w && y >= o.y && y <= o.y + o.h;
      if (mode === 'select' && inside) return true;
      const d = Math.min(
        distToSeg(x, y, o.x, o.y, o.x + o.w, o.y), distToSeg(x, y, o.x + o.w, o.y, o.x + o.w, o.y + o.h),
        distToSeg(x, y, o.x + o.w, o.y + o.h, o.x, o.y + o.h), distToSeg(x, y, o.x, o.y + o.h, o.x, o.y));
      return d <= tol;
    }
    const rx = o.w / 2, ry = o.h / 2, cx = o.x + rx, cy = o.y + ry;
    const k = Math.hypot((x - cx) / Math.max(rx, 1), (y - cy) / Math.max(ry, 1));
    if (mode === 'select' && k <= 1) return true;
    return Math.abs(k - 1) * Math.min(rx, ry) <= tol;
  },
  translate(o, dx, dy) {
    if (isBox(o)) return { x: o.x + dx, y: o.y + dy };
    const m = { x1: o.x1 + dx, y1: o.y1 + dy, x2: o.x2 + dx, y2: o.y2 + dy };
    if (curved(o)) { m.cx = o.cx + dx; m.cy = o.cy + dy; }
    return m;
  },
  ports(o) {
    if (!isBox(o)) return [];
    const cx = o.x + o.w / 2, cy = o.y + o.h / 2;
    return [
      { name: 'n', x: cx, y: o.y, kind: 'side' }, { name: 'e', x: o.x + o.w, y: cy, kind: 'side' },
      { name: 's', x: cx, y: o.y + o.h, kind: 'side' }, { name: 'w', x: o.x, y: cy, kind: 'side' },
    ];
  },
  migrate: (o) => o,
};

export const SHAPE_KINDS = [
  { id: 'line', label: 'Line', icon: icons.line }, { id: 'arrow', label: 'Arrow', icon: icons.arrow },
  { id: 'rect', label: 'Rectangle', icon: icons.rect }, { id: 'ellipse', label: 'Ellipse', icon: icons.ellipse },
];

const ic = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const OPTION_ICONS = {
  'heads:end': ic('<path d="M4 12h15M14 7l5 5-5 5"/>'),
  'heads:start': ic('<path d="M5 12h15M10 7l-5 5 5 5"/>'),
  'heads:both': ic('<path d="M5 12h14M9 8l-4 4 4 4M15 8l4 4-4 4"/>'),
  'head:fill': ic('<path d="M4 12h9"/><path d="M13 7l7 5-7 5z" fill="currentColor"/>'),
  'head:open': ic('<path d="M4 12h15M13 6l6 6-6 6"/>'),
  'head:mid': ic('<path d="M3 12h18"/><path d="M10 8l5 4-5 4z" fill="currentColor"/>'),
  'dash:solid': ic('<path d="M3 12h18"/>'),
  'dash:dash': ic('<path d="M3 12h4M10 12h4M17 12h4"/>'),
  'dash:dot': ic('<path d="M4 12h.01M8 12h.01M12 12h.01M16 12h.01M20 12h.01" stroke-width="3"/>'),
  'bend:straight': ic('<path d="M4 18L20 6"/>'),
  'bend:curved': ic('<path d="M4 18C6 8 14 4 20 6"/>'),
};
const OPTION_LABELS = {
  'heads:end': 'Head at the end', 'heads:start': 'Head at the start', 'heads:both': 'Heads at both ends',
  'head:fill': 'Filled head', 'head:open': 'Open head', 'head:mid': 'Head in the middle (current, rays)',
  'dash:solid': 'Solid line', 'dash:dash': 'Dashed line', 'dash:dot': 'Dotted line',
  'bend:straight': 'Straight', 'bend:curved': 'Curved: the line follows the bend you draw',
};
export const SHAPE_DEFAULTS = { heads: 'end', head: 'fill', dash: 'solid', bend: 'straight' };

export class ShapeTool {
  constructor(app, def) { Object.assign(this, def); this.app = app; this.cursor = 'crosshair'; this.kinds = SHAPE_KINDS; }
  get st() { return this.app.style[this.id]; }
  options() {
    const st = this.st, kind = st.kind, line = kind === 'line' || kind === 'arrow';
    const groups = [...(kind === 'arrow' ? ['heads', 'head'] : []), 'dash', ...(line ? ['bend'] : [])];
    const values = { heads: ['end', 'start', 'both'], head: ['fill', 'open', 'mid'], dash: ['solid', 'dash', 'dot'], bend: ['straight', 'curved'] };
    const actions = groups.flatMap((g) => values[g].map((v) => ({ act: g + ':' + v, label: OPTION_LABELS[g + ':' + v], icon: OPTION_ICONS[g + ':' + v], on: (st[g] || SHAPE_DEFAULTS[g]) === v })));
    return { kinds: this.kinds, colors: this.colors, widths: this.widths, actions };
  }
  onAction(act) { const [g, v] = act.split(':'); this.st[g] = v; }
  begin(pt, info) {
    this.a = pt; this.b = pt; this.shift = info.shift; this.far = null;
    this.app.setLive((ctx) => { const o = this.obj(); if (o) renderShape(ctx, o, build(o)); });
  }
  obj() {
    if (!this.a) return null;
    const st = this.st, kind = st.kind, a = this.a, b = this.b;
    if (kind === 'line' || kind === 'arrow') {
      let x2 = b.x, y2 = b.y;
      if (this.shift) {
        const ang = Math.round(Math.atan2(y2 - a.y, x2 - a.x) / (Math.PI / 4)) * (Math.PI / 4), len = Math.hypot(x2 - a.x, y2 - a.y);
        x2 = a.x + Math.cos(ang) * len; y2 = a.y + Math.sin(ang) * len;
      }
      const o = { type: 'shape', kind, x1: a.x, y1: a.y, x2, y2, color: st.color, w: st.w };
      if (kind === 'arrow') {
        if ((st.heads || 'end') !== 'end') o.heads = st.heads;
        if ((st.head || 'fill') !== 'fill') o.head = st.head;
      }
      if (st.dash && st.dash !== 'solid') o.dash = st.dash;
      // curved: the curve passes through the point of the drag farthest from the straight line
      if (st.bend === 'curved' && this.far && !this.shift) {
        const len = Math.hypot(x2 - a.x, y2 - a.y) || 1, f = this.far;
        const d = Math.abs((x2 - a.x) * (a.y - f.y) - (a.x - f.x) * (y2 - a.y)) / len;
        if (d > 6 / this.app.view.v.zoom) { o.cx = 2 * f.x - (a.x + x2) / 2; o.cy = 2 * f.y - (a.y + y2) / 2; }
      }
      return o;
    }
    let dw = b.x - a.x, dh = b.y - a.y;
    if (this.shift) { const m = Math.max(Math.abs(dw), Math.abs(dh)); dw = Math.sign(dw || 1) * m; dh = Math.sign(dh || 1) * m; }
    // boxes keep the stroke width in `sw` (w/h are the size)
    return { type: 'shape', kind, x: Math.min(a.x, a.x + dw), y: Math.min(a.y, a.y + dh), w: Math.abs(dw), h: Math.abs(dh), rot: 0, color: st.color, sw: st.w };
  }
  add(list) {
    const q = list[list.length - 1];
    if (!q) return;
    this.b = q; this.shift = !!q.shift;
    // remember the point of the drag farthest from the line start -> here (for curved lines)
    const a = this.a, len = Math.hypot(q.x - a.x, q.y - a.y) || 1, dist = (p) => Math.abs((q.x - a.x) * (a.y - p.y) - (a.x - p.x) * (q.y - a.y)) / len;
    this.trail ||= [];
    for (const p of list) this.trail.push({ x: p.x, y: p.y });
    this.far = null; let best = -1;
    for (const p of this.trail) { const d = dist(p); if (d > best) { best = d; this.far = p; } }
    this.app.invalidate('live');
  }
  end() {
    const o = this.obj(), z = this.app.view.v.zoom;
    this.a = null; this.trail = null; this.app.setLive(null);
    if (!o) return;
    const size = o.x1 !== undefined ? Math.hypot(o.x2 - o.x1, o.y2 - o.y1) : Math.max(o.w, o.h);
    if (size * z < 4) return;
    o.id = uuid();
    this.app.exec({ op: 'add', page: this.app.page.id, obj: o });
  }
  cancel() { this.a = null; this.trail = null; this.app.setLive(null); }
}
