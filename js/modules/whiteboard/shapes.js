// 'shape' type: line / arrow { x1,y1,x2,y2 } and rect / ellipse { x,y,w,h,rot }. Shift constrains.
import { distToSeg } from '../../core/geom.js';
import { icons } from '../../core/icons.js';
import { uuid } from '../../core/scene.js';

const headLen = (w) => Math.max(10, w * 4);
const isBox = (o) => o.kind === 'rect' || o.kind === 'ellipse';
// Boxes use w/h for size, so their line width is `sw`; lines and arrows use `w`.
const lw = (o) => (isBox(o) ? o.sw ?? 2 : o.w);

function build(o) {
  const path = new Path2D(), head = new Path2D();
  if (isBox(o)) {
    if (o.kind === 'rect') path.rect(o.x, o.y, o.w, o.h);
    else path.ellipse(o.x + o.w / 2, o.y + o.h / 2, o.w / 2, o.h / 2, 0, 0, Math.PI * 2);
  } else {
    path.moveTo(o.x1, o.y1);
    const ang = Math.atan2(o.y2 - o.y1, o.x2 - o.x1), L = headLen(lw(o));
    if (o.kind === 'arrow') {
      const bx = o.x2 - Math.cos(ang) * L * 0.8, by = o.y2 - Math.sin(ang) * L * 0.8;
      path.lineTo(bx, by);
      head.moveTo(o.x2, o.y2);
      head.lineTo(o.x2 - L * Math.cos(ang - 0.42), o.y2 - L * Math.sin(ang - 0.42));
      head.lineTo(o.x2 - L * Math.cos(ang + 0.42), o.y2 - L * Math.sin(ang + 0.42));
      head.closePath();
    } else path.lineTo(o.x2, o.y2);
  }
  return { path, head };
}

function bounds(o) {
  const pad = lw(o) / 2 + (o.kind === 'arrow' ? headLen(lw(o)) : 0) + 1;
  if (isBox(o)) return { x0: o.x - pad, y0: o.y - pad, x1: o.x + o.w + pad, y1: o.y + o.h + pad };
  return { x0: Math.min(o.x1, o.x2) - pad, y0: Math.min(o.y1, o.y2) - pad, x1: Math.max(o.x1, o.x2) + pad, y1: Math.max(o.y1, o.y2) + pad };
}

export function renderShape(ctx, o, c) {
  ctx.save();
  ctx.strokeStyle = o.color; ctx.fillStyle = o.color; ctx.lineWidth = lw(o);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (o.fill && isBox(o)) { ctx.globalAlpha = 0.18; ctx.fill(c.path); ctx.globalAlpha = 1; }
  ctx.stroke(c.path);
  if (o.kind === 'arrow') ctx.fill(c.head);
  ctx.restore();
}

export const shapeType = {
  prepare(o) { return { ...build(o), bounds: bounds(o) }; },
  render(ctx, o, c) { renderShape(ctx, o, c); },
  hitTest(o, x, y, r, app, mode) {
    const tol = r + lw(o) / 2 + 2;
    if (!isBox(o)) return distToSeg(x, y, o.x1, o.y1, o.x2, o.y2) <= tol;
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
    return isBox(o) ? { x: o.x + dx, y: o.y + dy } : { x1: o.x1 + dx, y1: o.y1 + dy, x2: o.x2 + dx, y2: o.y2 + dy };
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

export class ShapeTool {
  constructor(app, def) { Object.assign(this, def); this.app = app; this.cursor = 'crosshair'; this.kinds = SHAPE_KINDS; }
  get st() { return this.app.style[this.id]; }
  begin(pt, info) {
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
      return { type: 'shape', kind, x1: a.x, y1: a.y, x2, y2, color: st.color, w: st.w };
    }
    let dw = b.x - a.x, dh = b.y - a.y;
    if (this.shift) { const m = Math.max(Math.abs(dw), Math.abs(dh)); dw = Math.sign(dw || 1) * m; dh = Math.sign(dh || 1) * m; }
    // boxes keep the stroke width in `sw` (w/h are the size)
    return { type: 'shape', kind, x: Math.min(a.x, a.x + dw), y: Math.min(a.y, a.y + dh), w: Math.abs(dw), h: Math.abs(dh), rot: 0, color: st.color, sw: st.w };
  }
  add(list) { const q = list[list.length - 1]; if (q) { this.b = q; this.shift = !!q.shift; this.app.invalidate('live'); } }
  end() {
    const o = this.obj(), z = this.app.view.v.zoom;
    this.a = null; this.app.setLive(null);
    if (!o) return;
    const size = o.x1 !== undefined ? Math.hypot(o.x2 - o.x1, o.y2 - o.y1) : Math.max(o.w, o.h);
    if (size * z < 4) return;
    o.id = uuid();
    this.app.exec({ op: 'add', page: this.app.page.id, obj: o });
  }
  cancel() { this.a = null; this.app.setLive(null); }
}
