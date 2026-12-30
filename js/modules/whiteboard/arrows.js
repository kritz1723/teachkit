// Dots beside a picked shape or sticky note. Drag one onto another thing: an arrow joins them and
// stays attached. Drop it on empty board, or just tap it: a copy appears there, joined by an arrow.
import { uuid } from '../../core/scene.js';
import { isClosed } from './shapes.js';
import { drawArrow } from './connector.js';

const OUT = 24, GAP = 70, DIRS = { e: [1, 0], s: [0, 1], w: [-1, 0] };
export const canJoin = (o) => !!o && !o.locked && (o.type === 'sticky' || (o.type === 'shape' && isClosed(o)));
// a copy with the same look and no words, its middle at (x, y)
export function copyAt(o, x, y) {
  const { text, cut, group, ...q } = structuredClone(o);
  return { ...q, id: uuid(), x: Math.round(x - o.w / 2), y: Math.round(y - o.h / 2), ...(o.type === 'sticky' ? { text: '' } : {}) };
}
export function installArrows(app) {
  const one = () => { const s = app.toolId === 'select' && app.selection.size === 1 ? app.selectedObjects()[0] : null; return canJoin(s) && !app.hidden.has(s.id) ? s : null; };
  const dots = (o) => { const b = app.prep(o).bounds, d = OUT / app.view.v.zoom, cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2; return [['e', b.x1 + d, cy], ['s', cx, b.y1 + d], ['w', b.x0 - d, cy]]; };
  const at = (pt) => { const o = one(), r = 13 / app.view.v.zoom, q = o && dots(o).find(([, x, y]) => Math.hypot(x - pt.x, y - pt.y) <= r); return q ? { o, k: q[0], x: q[1], y: q[2] } : null; };
  const colorOf = (o) => (o.type === 'sticky' ? '#4b5563' : o.color);
  const target = (pt, id) => app.objectAt(pt.x, pt.y, 8 / app.view.v.zoom, 'select', (x) => x.id !== id && x.type !== 'connector' && app.portsOf(x).some((p) => p.kind === 'side'));
  app.joinDot = at;
  const pull = {
    begin(pt) {
      this.h = at(pt); this.from = this.cur = pt; this.far = false;
      app.setLive((ctx) => { if (!this.far) return; const b = this.to ? app.prep(this.to).bounds : null; if (b) { ctx.save(); ctx.strokeStyle = '#1f5bd8'; ctx.lineWidth = 2 / app.view.v.zoom; ctx.strokeRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); ctx.restore(); } drawArrow(ctx, this.h, this.cur, colorOf(this.h.o)); });
    },
    add(list) { const q = list.at(-1); if (!q) return; this.cur = q; if (Math.hypot(q.sx - this.from.sx, q.sy - this.from.sy) > 8) this.far = true; this.to = this.far ? target(q, this.h.o.id) : null; app.invalidate('live'); },
    end() {
      const { h, to, far, cur } = this, o = h.o, page = app.page.id; this.to = null; app.setLive(null);
      const join = (id) => ({ op: 'add', page, obj: { id: uuid(), type: 'connector', from: { id: o.id, port: 'auto' }, to: { id, port: 'auto' }, color: colorOf(o) } });
      if (to) { app.exec(join(to.id)); return; }
      const [dx, dy] = DIRS[h.k], q = far ? copyAt(o, cur.x, cur.y) : copyAt(o, o.x + o.w / 2 + dx * (o.w + GAP), o.y + o.h / 2 + dy * (o.h + GAP));
      app.exec({ op: 'batch', cmds: [{ op: 'add', page, obj: q }, join(q.id)] }); app.select([q.id]);
    },
    cancel() { this.to = null; app.setLive(null); },
  };
  app.grabs.push((pt) => (!document.querySelector('.ted') && !app.tools.get('select').frameAt(pt) && at(pt) ? pull : null));
  app.overlays.push((ctx) => {
    const o = one(); if (!o || app.moving || app.xf) return;
    ctx.save(); ctx.fillStyle = '#1f5bd8'; ctx.strokeStyle = '#fff';
    for (const [k, x, y] of dots(o)) { const { sx, sy } = app.view.toScreen(x, y), [dx, dy] = DIRS[k]; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx, sy, 8, 0, 7); ctx.fill(); ctx.stroke(); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(sx - dy * 3 - dx * 1.5, sy - dx * 3 - dy * 1.5); ctx.lineTo(sx + dx * 2.5, sy + dy * 2.5); ctx.lineTo(sx + dy * 3 - dx * 1.5, sy + dx * 3 - dy * 1.5); ctx.stroke(); }
    ctx.restore();
  });
}
