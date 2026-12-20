// 'connector' type { from:{id,port}, to:{id,port}, color }: an arrow that stays attached
// to the side ports (n/e/s/w) of stickies and boxes when they move.
import { distToSeg } from '../../core/geom.js';
import { uuid } from '../../core/scene.js';

const W = 2, HEAD = 11;

// port 'auto' = whichever pair of sides face each other best, re-chosen as things move.
function ends(o, app) {
  const A = app.byId(o.from.id), B = app.byId(o.to.id);
  if (!A || !B) return null;
  const side = (x, ref) => app.portsOf(x).filter((p) => p.kind === 'side' && (ref.port === 'auto' || p.name === ref.port));
  let best = null, bd = Infinity;
  for (const a of side(A, o.from)) for (const b of side(B, o.to)) {
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (d < bd) { bd = d; best = { a, b }; }
  }
  return best;
}

export function drawArrow(ctx, a, b, color) {
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  ctx.save();
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = W; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x - Math.cos(ang) * HEAD * 0.7, b.y - Math.sin(ang) * HEAD * 0.7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(b.x, b.y);
  ctx.lineTo(b.x - HEAD * Math.cos(ang - 0.45), b.y - HEAD * Math.sin(ang - 0.45));
  ctx.lineTo(b.x - HEAD * Math.cos(ang + 0.45), b.y - HEAD * Math.sin(ang + 0.45));
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

export const connectorType = {
  volatile: true, // geometry comes from the objects it is attached to
  lowHit: true,
  prepare(o, app) {
    const e = ends(o, app);
    if (!e) return { bounds: { x0: 0, y0: 0, x1: -1, y1: -1 } };
    return { ...e, bounds: { x0: Math.min(e.a.x, e.b.x) - HEAD, y0: Math.min(e.a.y, e.b.y) - HEAD, x1: Math.max(e.a.x, e.b.x) + HEAD, y1: Math.max(e.a.y, e.b.y) + HEAD } };
  },
  render(ctx, o, c) { if (c.a) drawArrow(ctx, c.a, c.b, o.color); },
  hitTest(o, x, y, r, app) { const e = ends(o, app); return !!e && distToSeg(x, y, e.a.x, e.a.y, e.b.x, e.b.y) <= r + W + 2; },
  onDeleted: (o, ids) => (ids.has(o.from.id) || ids.has(o.to.id) ? 'remove' : null),
  erasable: false,
  migrate: (o) => o,
};

// Drag from one sticky/box to another. Ends snap to the nearest side port of the object under the pointer.
export class ConnectorTool {
  constructor(app, def) { Object.assign(this, def); this.app = app; this.cursor = 'crosshair'; }
  get st() { return this.app.style[this.id]; }
  target(pt, skipId) {
    const a = this.app;
    const o = a.objectAt(pt.x, pt.y, 10 / a.view.v.zoom, 'select', (x) => x.id !== skipId && a.portsOf(x).some((p) => p.kind === 'side'));
    if (!o) return null;
    let best = null, bd = Infinity;
    for (const p of a.portsOf(o)) if (p.kind === 'side') { const d = Math.hypot(p.x - pt.x, p.y - pt.y); if (d < bd) { bd = d; best = { id: o.id, port: p.name, x: p.x, y: p.y }; } }
    return best;
  }
  begin(pt) {
    this.from = this.target(pt);
    if (!this.from) { this.app.toast('Start a connector on a sticky note or a box.'); return; }
    this.cur = pt; this.to = null;
    this.app.setLive((ctx) => {
      const a = this.app.portPos(this.from), b = this.to || this.cur;  // preview from the side nearest the start
      if (a && b) drawArrow(ctx, a, b, this.st.color);
    });
  }
  add(list) {
    if (!this.from) return;
    this.cur = list[list.length - 1] || this.cur;
    this.to = this.target(this.cur, this.from.id);
    this.app.invalidate('live');
  }
  hoverMove(pt) { this.hover = this.target(pt); this.app.invalidate('overlay'); }
  drawOverlay(ctx) { // show the attachment points of the object under the pointer
    const a = this.app, t = this.to || (!this.from && this.hover);
    if (!t) return;
    for (const p of a.portsOf(a.byId(t.id))) {
      if (p.kind !== 'side') continue;
      const s = a.view.toScreen(p.x, p.y), on = p.name === t.port;
      ctx.beginPath(); ctx.arc(s.sx, s.sy, on ? 6 : 4, 0, Math.PI * 2);
      ctx.fillStyle = on ? '#1f5bd8' : '#fff'; ctx.strokeStyle = '#1f5bd8'; ctx.lineWidth = 1.5; ctx.fill(); ctx.stroke();
    }
  }
  end() {
    const a = this.app, from = this.from, to = this.to;
    this.from = this.to = null;
    a.setLive(null); a.invalidate('overlay');
    if (!from) return;
    if (!to) { a.toast('End the connector on another sticky note or box.'); return; }
    a.exec({ op: 'add', page: a.page.id, obj: { id: uuid(), type: 'connector', from: { id: from.id, port: 'auto' }, to: { id: to.id, port: 'auto' }, color: this.st.color } });
  }
  cancel() { this.from = this.to = null; this.app.setLive(null); }
}
