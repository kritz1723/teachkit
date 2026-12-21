// Select tool: tap to select (Shift adds), drag a box to select several, drag to move,
// double tap to edit, Delete to remove, colour swatch to recolour.
import { icons } from '../../core/icons.js';
import { isLine, midOf, bendThrough } from './shapes.js';

export class SelectTool {
  constructor(app, def) { Object.assign(this, def); this.app = app; this.mode = null; this.cursor = 'default'; }

  options() {
    const a = this.app, objs = a.selectedObjects();
    if (!objs.length) return { hint: 'Tap something to select it, or drag a box round several things.' };
    const actions = a.selectionActions.filter((x) => !x.when || x.when(objs))
      .map((x) => ({ act: x.act, label: x.label, icon: x.icon }));
    actions.push({ act: 'delete', label: 'Delete (Del)', icon: icons.trash });
    const colored = objs.filter((o) => 'color' in o);
    const pal = this.palette(colored);
    return {
      colors: colored.length ? pal : null,
      color: colored.length && colored.every((o) => o.color === colored[0].color) ? colored[0].color : null,
      actions,
    };
  }

  // Types may bring their own palette (e.g. sticky notes); mixed selections use the pen colours.
  paletteOf(o) { return this.app.types.get(o.type)?.colors || this.colors; }
  palette(objs) { const ps = objs.map((o) => this.paletteOf(o)); return ps.every((p) => p === ps[0]) && ps[0] ? ps[0] : this.colors; }

  onColor(c) {
    this.app.updateObjects(this.app.selectedObjects()
      .filter((o) => 'color' in o && o.color !== c && this.paletteOf(o).includes(c))
      .map((o) => ({ id: o.id, patch: { color: c } })));
  }

  onAction(act) {
    const a = this.app;
    if (act === 'delete') { a.deleteObjects(a.selection); return; }
    a.selectionActions.find((x) => x.act === act)?.run(a.selectedObjects(), a);
  }

  // One line or arrow selected: handles on its ends (drag to move an end) and in the middle
  // (drag to bend it; drag back onto the straight line to straighten it).
  handles() {
    const objs = this.app.selectedObjects();
    if (objs.length !== 1 || !isLine(objs[0])) return null;
    const o = objs[0], m = midOf(o);
    return { o, list: [{ k: 'p1', x: o.x1, y: o.y1 }, { k: 'p2', x: o.x2, y: o.y2 }, { k: 'bend', x: m[0], y: m[1] }] };
  }
  handleAt(pt) {
    const h = this.handles(), r = 12 / this.app.view.v.zoom;
    const q = h?.list.find((q) => Math.hypot(q.x - pt.x, q.y - pt.y) <= r);
    return q ? { o: h.o, k: q.k } : null;
  }
  dragHandle(pt) {
    const a = this.app, { o, k } = this.handle;
    if (k === 'bend') a.editLive(bendThrough(o, pt, 4 / a.view.v.zoom));
    else {
      // keep the same bend while an end moves
      const m = midOf(o), was = Number.isFinite(o.cx);
      a.editLive(k === 'p1' ? { x1: pt.x, y1: pt.y } : { x2: pt.x, y2: pt.y });
      if (was) a.editLive(bendThrough(o, { x: m[0], y: m[1] }, 0));
    }
  }

  begin(pt, info) {
    const a = this.app;
    this.start = pt; this.mode = null; this.rect = null;
    const h = !info.shift && this.handleAt(pt);
    if (h) { this.mode = 'handle'; this.handle = h; a.beginEdit(h.o.id, ['x1', 'y1', 'x2', 'y2', 'cx', 'cy']); return; }
    const hit = a.objectAt(pt.x, pt.y, 8 / a.view.v.zoom, 'select');
    if (hit) {
      const now = performance.now();
      if (this.lastTap?.id === hit.id && now - this.lastTap.t < 450) {
        this.lastTap = null;
        a.select([hit.id]);
        a.types.get(hit.type).edit?.(hit, a);
        return;
      }
      this.lastTap = { id: hit.id, t: now };
      if (info.shift) {
        const s = new Set(a.selection);
        s.has(hit.id) ? s.delete(hit.id) : s.add(hit.id);
        a.select(s);
        return;
      }
      if (!a.selection.has(hit.id)) a.select([hit.id]);
      this.mode = 'move';
      a.beginMove([...a.selection]);
      // keep grid-snapping objects (circuit parts) on the grid while moving
      const anchorObj = a.selectedObjects().find((o) => a.types.get(o.type)?.snap);
      this.anchor = anchorObj ? a.types.get(anchorObj.type).snap(anchorObj) : null;
    } else {
      if (!info.shift) a.select([]);
      this.base = new Set(a.selection);
      this.mode = 'marquee';
    }
  }

  add(list) {
    const a = this.app, q = list[list.length - 1];
    if (!q) return;
    let dx = q.x - this.start.x, dy = q.y - this.start.y;
    if (this.mode === 'handle') { this.dragHandle(q); return; }
    if (this.mode === 'move') {
      if (this.anchor) {
        const g = a.page.grid || 20;
        dx = Math.round((this.anchor.x + dx) / g) * g - this.anchor.x;
        dy = Math.round((this.anchor.y + dy) / g) * g - this.anchor.y;
      }
      a.moveBy(dx, dy);
    } else if (this.mode === 'marquee') {
      const s = this.start;
      this.rect = { x0: Math.min(s.x, q.x), y0: Math.min(s.y, q.y), x1: Math.max(s.x, q.x), y1: Math.max(s.y, q.y) };
      const ids = new Set(this.base);
      for (const o of a.page.objects) {
        const b = a.prep(o)?.bounds;
        if (b && b.x0 >= this.rect.x0 && b.x1 <= this.rect.x1 && b.y0 >= this.rect.y0 && b.y1 <= this.rect.y1) ids.add(o.id);
      }
      a.selection = ids;
      a.invalidate('overlay');
    }
  }

  end() {
    if (this.mode === 'handle') this.app.endEdit();
    if (this.mode === 'move') this.app.endMove();
    if (this.mode === 'marquee') this.app.bus.emit('ui');
    this.mode = null; this.rect = null;
    this.app.invalidate('overlay');
  }

  cancel() {
    if (this.mode === 'handle') this.app.cancelEdit();
    if (this.mode === 'move') { this.app.moveBy(0, 0); this.app.endMove(); }
    this.mode = null; this.rect = null;
    this.app.invalidate('overlay');
  }

  drawOverlay(ctx) {
    const h = this.mode !== 'move' && this.handles();
    if (h) {
      const v = this.app.view;
      ctx.save(); ctx.lineWidth = 2; ctx.strokeStyle = '#1f5bd8';
      for (const q of h.list) {
        const s = v.toScreen(q.x, q.y);
        ctx.beginPath(); ctx.arc(s.sx, s.sy, q.k === 'bend' ? 7 : 6, 0, Math.PI * 2);
        ctx.fillStyle = q.k === 'bend' ? '#1f5bd8' : '#fff'; ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    }
    if (!this.rect) return;
    const v = this.app.view, a = v.toScreen(this.rect.x0, this.rect.y0), b = v.toScreen(this.rect.x1, this.rect.y1);
    ctx.save();
    ctx.fillStyle = 'rgba(31,91,216,.07)'; ctx.strokeStyle = '#1f5bd8'; ctx.setLineDash([4, 3]); ctx.lineWidth = 1;
    ctx.fillRect(a.sx, a.sy, b.sx - a.sx, b.sy - a.sy); ctx.strokeRect(a.sx, a.sy, b.sx - a.sx, b.sy - a.sy);
    ctx.restore();
  }
}
