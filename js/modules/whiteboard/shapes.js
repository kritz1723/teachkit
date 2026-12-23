// 'shape' type: line / arrow { x1,y1,x2,y2 } and rect / ellipse { x,y,w,h,rot }. Shift constrains.
import { distToSeg } from '../../core/geom.js';
import { turn, toLocal, toWorld, boxBounds, drawTurned, scaleBox, rotateBox } from '../../core/xform.js';
import { icons } from '../../core/icons.js';
import { uuid } from '../../core/scene.js';

const headLen = (w) => Math.max(10, w * 4);
const isBox = (o) => o.kind === 'rect' || o.kind === 'ellipse' || o.kind === 'axes';
// graph axes: an L (origin bottom left) or a cross (origin in the middle), arrowheads, x and y labels
const isAxes = (o) => o.kind === 'axes';
const axesOrigin = (o) => (o.axes === 'cross' ? [o.x + o.w / 2, o.y + o.h / 2] : [o.x, o.y + o.h]);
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
export const isLine = (o) => o?.type === 'shape' && (o.kind === 'line' || o.kind === 'arrow');
export const midOf = (o) => at(o, 0.5);
// The bend that makes the line pass through P half-way along (Paint style). Close to the straight
// line it stays straight.
export function bendThrough(o, P, tol = 4) {
  const len = Math.hypot(o.x2 - o.x1, o.y2 - o.y1) || 1;
  const d = Math.abs((o.x2 - o.x1) * (o.y1 - P.y) - (o.x1 - P.x) * (o.y2 - o.y1)) / len;
  if (d <= tol) return { cx: undefined, cy: undefined };
  return { cx: 2 * P.x - (o.x1 + o.x2) / 2, cy: 2 * P.y - (o.y1 + o.y2) / 2 };
}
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
  if (isAxes(o)) {
    const [ox, oy] = axesOrigin(o), L = headLen(lw(o)) * 0.8, cross = o.axes === 'cross';
    path.moveTo(cross ? o.x : ox, oy); path.lineTo(o.x + o.w, oy);
    path.moveTo(ox, cross ? o.y + o.h : oy); path.lineTo(ox, o.y);
    headAt(head, o.x + o.w, oy, 0, L, true); headAt(head, ox, o.y, -Math.PI / 2, L, true);
    return { path, head, open: true };
  }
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
  if (isAxes(o)) return boxBounds(o, pad + headLen(lw(o)) + 22);
  if (isBox(o)) return boxBounds(o, pad);
  const pts = polyline(o), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return { x0: Math.min(...xs) - pad, y0: Math.min(...ys) - pad, x1: Math.max(...xs) + pad, y1: Math.max(...ys) + pad };
}

export function renderShape(ctx, o, c) {
  ctx.save();
  const w = lw(o);
  ctx.strokeStyle = o.color; ctx.fillStyle = o.color; ctx.lineWidth = w;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (o.fill && isBox(o)) {
    if (typeof o.fill === 'string') { ctx.fillStyle = o.fill; ctx.fill(c.path); ctx.fillStyle = o.color; } // paint fill
    else { ctx.globalAlpha = 0.18; ctx.fill(c.path); ctx.globalAlpha = 1; }
  }
  if (o.dash === 'dash') ctx.setLineDash([w * 3 + 4, w * 2 + 5]);
  else if (o.dash === 'dot') ctx.setLineDash([0.01, w * 2 + 4]);
  ctx.stroke(c.path);
  ctx.setLineDash([]);
  if (isAxes(o)) {
    ctx.stroke(c.head);
    const [ox, oy] = axesOrigin(o), fs = Math.max(14, w * 6);
    ctx.font = `italic ${fs}px "Times New Roman", serif`; ctx.textBaseline = 'middle';
    ctx.textAlign = 'left'; ctx.fillText('x', o.x + o.w + 8, oy);
    ctx.textAlign = 'center'; ctx.fillText('y', ox, o.y - fs * 0.9);
    ctx.textAlign = 'right'; ctx.textBaseline = 'top'; ctx.font = `${fs * 0.85}px "Times New Roman", serif`; ctx.fillText('O', ox - 5, oy + 4);
  }
  if (o.kind === 'arrow') { if (c.open) ctx.stroke(c.head); else { ctx.fill(c.head); ctx.lineWidth = Math.min(w, 2); ctx.stroke(c.head); } }
  ctx.restore();
}

export const shapeType = {
  prepare(o) { return { ...build(o), bounds: bounds(o) }; },
  render(ctx, o, c) { if (isBox(o)) drawTurned(ctx, o, () => renderShape(ctx, o, c)); else renderShape(ctx, o, c); },
  zIndex: (o) => (isBox(o) && typeof o.fill === 'string' ? 0 : 1), // a paint-filled box sits under the ink
  hitTest(o, x, y, r, app, mode) {
    const tol = r + lw(o) / 2 + 2;
    if (isBox(o)) [x, y] = toLocal(o, x, y);
    if (!isBox(o)) {
      const pts = polyline(o);
      for (let i = 0; i < pts.length - 1; i++) if (distToSeg(x, y, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]) <= tol) return true;
      return false;
    }
    if (isAxes(o)) {
      const [ox, oy] = axesOrigin(o), cross = o.axes === 'cross';
      if (mode === 'select' && x >= o.x && x <= o.x + o.w && y >= o.y && y <= o.y + o.h && !cross) return distToSeg(x, y, ox, oy, o.x + o.w, oy) <= tol * 3 || distToSeg(x, y, ox, oy, ox, o.y) <= tol * 3;
      return Math.min(distToSeg(x, y, cross ? o.x : ox, oy, o.x + o.w, oy), distToSeg(x, y, ox, cross ? o.y + o.h : oy, ox, o.y)) <= tol;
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
  freeScale: (o) => isBox(o) && !o.rot,
  scale(o, fx, fy, ax, ay) {
    if (isBox(o)) return scaleBox(o, fx, fy, ax, ay);
    const X = (x) => ax + (x - ax) * fx, Y = (y) => ay + (y - ay) * fy;
    const m = { x1: X(o.x1), y1: Y(o.y1), x2: X(o.x2), y2: Y(o.y2) };
    if (curved(o)) { m.cx = X(o.cx); m.cy = Y(o.cy); }
    return m;
  },
  rotate(o, ang, cx, cy) {
    if (isBox(o)) return rotateBox(o, ang, cx, cy);
    const [x1, y1] = turn(o.x1, o.y1, cx, cy, ang), [x2, y2] = turn(o.x2, o.y2, cx, cy, ang), m = { x1, y1, x2, y2 };
    if (curved(o)) [m.cx, m.cy] = turn(o.cx, o.cy, cx, cy, ang);
    return m;
  },
  ports(o) {
    if (!isBox(o) || isAxes(o)) return [];
    const cx = o.x + o.w / 2, cy = o.y + o.h / 2;
    return [
      { name: 'n', x: cx, y: o.y, kind: 'side' }, { name: 'e', x: o.x + o.w, y: cy, kind: 'side' },
      { name: 's', x: cx, y: o.y + o.h, kind: 'side' }, { name: 'w', x: o.x, y: cy, kind: 'side' },
    ].map((p) => { const [x, y] = toWorld(o, p.x, p.y); return { ...p, x, y }; });
  },
  migrate: (o) => o,
};

export const SHAPE_KINDS = [
  { id: 'line', label: 'Line', icon: icons.line }, { id: 'arrow', label: 'Arrow', icon: icons.arrow },
  { id: 'rect', label: 'Rectangle', icon: icons.rect }, { id: 'ellipse', label: 'Ellipse', icon: icons.ellipse },
  { id: 'axes', label: 'Graph axes (x and y)', icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3v16h16M3 5l2-2 2 2M19 17l2 2-2 2"/></svg>' },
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
  'axes:l': ic('<path d="M5 3v16h16"/>'),
  'axes:cross': ic('<path d="M12 3v18M3 12h18"/>'),
  'bend:straight': ic('<path d="M4 18L20 6"/>'),
  'bend:curved': ic('<path d="M4 18C6 8 14 4 20 6"/>'),
};
const OPTION_LABELS = {
  'heads:end': 'Head at the end', 'heads:start': 'Head at the start', 'heads:both': 'Heads at both ends',
  'head:fill': 'Filled head', 'head:open': 'Open head', 'head:mid': 'Head in the middle (current, rays)',
  'dash:solid': 'Solid line', 'dash:dash': 'Dashed line', 'dash:dot': 'Dotted line',
  'axes:l': 'Axes as an L (origin bottom left)', 'axes:cross': 'Axes crossing (four quadrants)',
  'bend:straight': 'Straight', 'bend:curved': 'Curved: draw the line, then click or drag where it should bend',
};
export const SHAPE_DEFAULTS = { heads: 'end', head: 'fill', dash: 'solid', bend: 'straight', axes: 'l' };

export class ShapeTool {
  constructor(app, def) { Object.assign(this, def); this.app = app; this.cursor = 'crosshair'; this.kinds = SHAPE_KINDS; }
  get st() { return this.app.style[this.id]; }
  options() {
    const st = this.st, kind = st.kind, line = kind === 'line' || kind === 'arrow';
    const groups = kind === 'axes' ? ['axes'] : [...(kind === 'arrow' ? ['heads', 'head'] : []), 'dash', ...(line ? ['bend'] : [])];
    const values = { heads: ['end', 'start', 'both'], head: ['fill', 'open', 'mid'], dash: ['solid', 'dash', 'dot'], bend: ['straight', 'curved'], axes: ['l', 'cross'] };
    const actions = groups.flatMap((g) => values[g].map((v) => ({ act: g + ':' + v, label: OPTION_LABELS[g + ':' + v], icon: OPTION_ICONS[g + ':' + v], on: (st[g] || SHAPE_DEFAULTS[g]) === v })));
    return { kinds: this.kinds, colors: this.colors, widths: this.widths, actions };
  }
  onAction(act) { const [g, v] = act.split(':'); this.st[g] = v; this.bendId = null; this.app.invalidate('overlay'); }
  deactivate() { this.bendId = null; }
  // Curved (Paint style): draw a straight line, then the next click or drag bends it; the line
  // passes through the pointer. After that, a drag draws a new line.
  get bendTarget() { const o = this.bendId && this.app.byId(this.bendId); return isLine(o) ? o : null; }
  begin(pt, info) {
    const t = this.bendTarget;
    if (t) {
      this.bending = t; this.app.beginEdit(t.id, ['cx', 'cy']);
      this.app.editLive(bendThrough(t, pt, 4 / this.app.view.v.zoom));
      return;
    }
    this.bendId = null;
    this.a = pt; this.b = pt; this.shift = info.shift;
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
      return o;
    }
    let dw = b.x - a.x, dh = b.y - a.y;
    if (this.shift) { const m = Math.max(Math.abs(dw), Math.abs(dh)); dw = Math.sign(dw || 1) * m; dh = Math.sign(dh || 1) * m; }
    // boxes keep the stroke width in `sw` (w/h are the size)
    const box = { type: 'shape', kind, x: Math.min(a.x, a.x + dw), y: Math.min(a.y, a.y + dh), w: Math.abs(dw), h: Math.abs(dh), rot: 0, color: st.color, sw: st.w };
    if (kind === 'axes') { if (st.axes === 'cross') box.axes = 'cross'; return box; }
    if (st.dash && st.dash !== 'solid') box.dash = st.dash;
    return box;
  }
  add(list) {
    const q = list[list.length - 1];
    if (!q) return;
    if (this.bending) { this.app.editLive(bendThrough(this.bending, q, 4 / this.app.view.v.zoom)); return; }
    this.b = q; this.shift = !!q.shift;
    this.app.invalidate('live');
  }
  end() {
    if (this.bending) { this.bending = null; this.bendId = null; this.app.endEdit(); this.app.invalidate('overlay'); return; }
    const o = this.obj(), z = this.app.view.v.zoom;
    this.a = null; this.app.setLive(null);
    if (!o) return;
    const size = o.x1 !== undefined ? Math.hypot(o.x2 - o.x1, o.y2 - o.y1) : Math.max(o.w, o.h);
    if (size * z < 4) return;
    o.id = uuid();
    this.app.exec({ op: 'add', page: this.app.page.id, obj: o });
    if (isLine(o) && this.st.bend === 'curved') {
      this.bendId = o.id;
      if (!this.app._bendHinted) { this.app._bendHinted = true; this.app.toast('Now click or drag where the line should bend.', 4000); }
      this.app.invalidate('overlay');
    }
  }
  cancel() {
    if (this.bending) { this.bending = null; this.app.cancelEdit(); return; }
    this.a = null; this.app.setLive(null);
  }
  // while a line waits for its bend: its ends are marked and a dashed guide shows the middle
  drawOverlay(ctx) {
    const o = this.bending ? null : this.bendTarget;
    if (!o) return;
    const v = this.app.view, p = [v.toScreen(o.x1, o.y1), v.toScreen(o.x2, o.y2)], m = midOf(o), ms = v.toScreen(m[0], m[1]);
    ctx.save();
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1f5bd8'; ctx.lineWidth = 2;
    for (const q of p) { ctx.beginPath(); ctx.arc(q.sx, q.sy, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(ms.sx, ms.sy, 9, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
}
