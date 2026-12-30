// Select tool: tap to select (Shift adds), drag a box to select several, drag to move,
// double tap to edit, Delete to remove, colour swatch to recolour.
import { icons } from '../../core/icons.js';
import { dragScale } from '../../core/xform.js';
import { inLoop } from '../../core/clip.js';
import { isLine, midOf, bendThrough } from './shapes.js';

const PICKS = [
  { id: 'box', label: 'Pick with a box', icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="14" stroke-dasharray="3.500 2.500"/></svg>' },
  { id: 'loop', label: 'Pick with a loop: draw round it', icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4c5 0 9 2.500 9 6s-4 6-9 6-9-2.500-9-6 4-6 9-6z" stroke-dasharray="3.500 2.500"/><path d="M8 16c-1.500 1.500-1.500 3.500.500 4.500"/></svg>' },
];

export class SelectTool {
  constructor(app, def) { Object.assign(this, def); this.app = app; this.mode = null; this.cursor = 'default'; }

  options() {
    const a = this.app, objs = a.selectedObjects();
    const own = a.selectActions?.(objs) || [];
    if (!objs.length) return { kinds: PICKS, kind: this.loop ? 'loop' : 'box', actions: own, hint: this.loop ? 'Draw a loop round what you want.' : 'Tap something, or drag a box round several things.' };
    if (objs.some((o) => o.locked)) return { actions: own, hint: 'Locked in place.' };
    const actions = a.selectionActions.filter((x) => !x.when || x.when(objs))
      .map((x) => ({ act: x.act, label: x.label, icon: x.icon }));
    actions.push(...own, { act: 'delete', label: 'Delete (Del)', icon: icons.trash });
    const colored = objs.filter((o) => 'color' in o);
    const pal = this.palette(colored);
    return {
      colors: colored.length ? pal : null,
      color: colored.length && colored.every((o) => o.color === colored[0].color) ? colored[0].color : null,
      ...this.weights(objs),
      actions,
    };
  }

  // Thickness of what is picked, in five steps; each type has its own sizes.
  weights(objs) {
    const l = objs.map((o) => [o, this.app.types.get(o.type)?.weight?.(o)]).filter(([, w]) => w);
    if (!l.length) return {};
    const at = l.map(([o, { k, list }]) => list.indexOf(o[k]));
    return { widths: [0, 1, 2, 3, 4], width: at.every((i) => i === at[0]) ? at[0] : -1 };
  }
  onWidth(i) {
    this.app.updateObjects(this.app.selectedObjects().map((o) => [o, this.app.types.get(o.type)?.weight?.(o)])
      .filter(([o, w]) => w && o[w.k] !== w.list[i]).map(([o, w]) => ({ id: o.id, patch: { [w.k]: w.list[i] } })));
  }

  get loop() { return this.app.settings.get().pick === 'loop'; }
  onKind(k) { this.app.settings.set('pick', k); }

  // Types may bring their own palette (e.g. sticky notes); mixed selections use the pen colours.
  paletteOf(o) { return this.app.types.get(o.type)?.colors || this.colors; }
  palette(objs) { const ps = objs.map((o) => this.paletteOf(o)); return ps.every((p) => p === ps[0]) && ps[0] ? ps[0] : this.colors; }

  onColor(c) {
    this.app.updateObjects(this.app.selectedObjects()
      .filter((o) => 'color' in o && o.color !== c && (this.paletteOf(o).includes(c) || this.paletteOf(o) === this.colors))
      .map((o) => ({ id: o.id, patch: { color: c, ...(typeof o.fill === 'string' && o.fill === o.color ? { fill: c } : {}) } })));
  }

  onAction(act) {
    const a = this.app;
    if (act === 'delete') { a.deleteSelection(); return; }
    const x = a.selectionActions.find((x) => x.act === act);
    if (x) x.run(a.selectedObjects(), a); else a.selectAct?.(act);
  }

  // One line or arrow selected: handles on its ends (drag to move an end) and in the middle
  // (drag to bend it; drag back onto the straight line to straighten it).
  handles() {
    const objs = this.app.selectedObjects();
    if (objs.length !== 1 || objs[0].locked || !isLine(objs[0])) return null;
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

  // Anything else that can be resized: corner handles (and sides for boxes), and a round handle
  // above to turn it. Several things resize and turn together. Attached arrows just follow.
  frame() {
    const a = this.app;
    if (this.handles()) return null;
    const objs = a.selectedObjects().filter((o) => o.type !== 'connector');
    if (!objs.length || objs.some((o) => o.locked || a.inUse(o))) return null;
    const types = objs.map((o) => a.types.get(o.type));
    if (!types.every((t) => t?.scale)) return null;
    const bs = objs.map((o) => a.prep(o).bounds);
    const b = { x0: Math.min(...bs.map((q) => q.x0)), y0: Math.min(...bs.map((q) => q.y0)), x1: Math.max(...bs.map((q) => q.x1)), y1: Math.max(...bs.map((q) => q.y1)) };
    const free = objs.length === 1 && !!types[0].freeScale?.(objs[0]), p = 5 / a.view.v.zoom, mx = (b.x0 + b.x1) / 2, my = (b.y0 + b.y1) / 2;
    const list = [['nw', b.x0 - p, b.y0 - p], ['ne', b.x1 + p, b.y0 - p], ['se', b.x1 + p, b.y1 + p], ['sw', b.x0 - p, b.y1 + p]];
    if (free) list.push(['n', mx, b.y0 - p], ['e', b.x1 + p, my], ['s', mx, b.y1 + p], ['w', b.x0 - p, my]);
    if (types.every((t) => t.rotate)) list.push(['turn', mx, b.y0 - 30 / a.view.v.zoom]);
    return { ids: objs.map((o) => o.id), b, free, list };
  }
  frameAt(pt) {
    const f = this.frame(), r = 11 / this.app.view.v.zoom;
    const q = f?.list.find((q) => Math.hypot(q[1] - pt.x, q[2] - pt.y) <= r);
    return q ? { ...f, k: q[0] } : null;
  }
  dragFrame(pt) {
    const { b, k, free } = this.fr;
    if (k === 'turn') {
      const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
      let ang = Math.atan2(pt.y - cy, pt.x - cx) + Math.PI / 2;
      const step = pt.shift ? Math.PI / 12 : Math.PI / 4, near = Math.round(ang / step) * step; // catches on 45° steps; Shift: every 15°
      if (pt.shift || Math.abs(ang - near) < 0.05) ang = near;
      this.app.transformLive((o, t) => t.rotate(o, ang, cx, cy));
      return;
    }
    const s = dragScale(b, k, pt.x, pt.y, !free || pt.shift);
    this.app.transformLive((o, t) => t.scale(o, s.fx, s.fy, s.ax, s.ay));
  }
  hoverMove(pt) {
    const f = this.frameAt(pt), k = f?.k;
    const s = !k && this.app.selection.size === 1 && this.app.selectedObjects()[0];
    this.app.setCursor(!k ? (s && this.app.types.get(s.type)?.cursorAt?.(s, pt, this.app)) || null : k === 'turn' ? 'grab' : { n: 'ns-resize', s: 'ns-resize', e: 'ew-resize', w: 'ew-resize', nw: 'nwse-resize', se: 'nwse-resize' }[k] || 'nesw-resize');
  }

  begin(pt, info) {
    const a = this.app;
    this.start = pt; this.mode = null; this.rect = null;
    const f = !info.shift && this.frameAt(pt);
    if (f) { this.mode = 'frame'; this.fr = f; a.beginTransform(f.ids); return; }
    const h = !info.shift && this.handleAt(pt);
    if (h) { this.mode = 'handle'; this.handle = h; a.beginEdit(h.o.id, ['x1', 'y1', 'x2', 'y2', 'cx', 'cy']); return; }
    const hit = a.objectAt(pt.x, pt.y, 8 / a.view.v.zoom, 'select');
    // locked things are picked by a tap; a drag that starts on one draws a box or a loop as on an empty board.
    // With the loop, so does a drag that starts on something not yet picked.
    if (hit && (hit.locked || (this.loop && !a.selection.has(hit.id)))) { this.tapped = hit; this.base = new Set(info.shift ? a.selection : []); this.mode = 'marquee'; this.path = [[pt.x, pt.y]]; return; }
    this.tapped = null;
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
        const all = a.withGroups([hit.id]), had = s.has(hit.id);
        for (const id of all) had ? s.delete(id) : s.add(id);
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
      this.mode = 'marquee'; this.path = [[pt.x, pt.y]];
    }
  }

  add(list) {
    const a = this.app, q = list[list.length - 1];
    if (!q) return;
    let dx = q.x - this.start.x, dy = q.y - this.start.y;
    if (this.mode === 'handle') { this.dragHandle(q); return; }
    if (this.mode === 'frame') { this.dragFrame(q); return; }
    if (this.mode === 'move') {
      if (this.anchor) {
        const g = a.page.grid || 20;
        dx = Math.round((this.anchor.x + dx) / g) * g - this.anchor.x;
        dy = Math.round((this.anchor.y + dy) / g) * g - this.anchor.y;
      }
      a.moveBy(dx, dy);
    } else if (this.mode === 'marquee') {
      const s = this.start;
      if (this.tapped && Math.hypot(dx, dy) * a.view.v.zoom < 6) return; // still a tap
      if (this.tapped) { this.tapped = null; a.selection = new Set(this.base); }
      if (this.loop) {
        for (const p of list) this.path.push([p.x, p.y]);
        a.selection = a.withGroups([...this.base, ...a.page.objects.filter((o) => { const b = !o.locked && !a.hidden.has(o.id) && a.prep(o)?.bounds; return b && inLoop(this.path, o, b); }).map((o) => o.id)]);
        a.invalidate('overlay'); return;
      }
      this.rect = { x0: Math.min(s.x, q.x), y0: Math.min(s.y, q.y), x1: Math.max(s.x, q.x), y1: Math.max(s.y, q.y) };
      const ids = new Set(this.base);
      for (const o of a.page.objects) {
        const b = !o.locked && a.prep(o)?.bounds;
        if (b && b.x0 >= this.rect.x0 && b.x1 <= this.rect.x1 && b.y0 >= this.rect.y0 && b.y1 <= this.rect.y1) ids.add(o.id);
      }
      a.selection = a.withGroups(ids);
      a.invalidate('overlay');
    }
  }

  end() {
    if (this.mode === 'handle') this.app.endEdit();
    if (this.mode === 'frame') this.app.endTransform();
    if (this.mode === 'move') this.app.endMove();
    if (this.mode === 'marquee' && this.tapped) this.app.select(this.tapped.locked ? [this.tapped.id] : [...this.base, this.tapped.id]);
    if (this.mode === 'marquee') this.app.bus.emit('ui');
    if (this.mode === 'marquee' && this.tapped && !this.tapped.locked) { const now = performance.now(), t = this.lastTap; if (t?.id === this.tapped.id && now - t.t < 450) this.app.types.get(this.tapped.type).edit?.(this.tapped, this.app); this.lastTap = { id: this.tapped.id, t: now }; }
    this.mode = null; this.rect = null; this.path = null; this.tapped = null;
    this.app.invalidate('overlay');
  }

  cancel() {
    if (this.mode === 'handle') this.app.cancelEdit();
    if (this.mode === 'frame') this.app.endTransform(false);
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
    const f = (!this.mode || this.mode === 'frame') && !h && this.frame();
    if (f) {
      const v = this.app.view;
      ctx.save(); ctx.lineWidth = 2; ctx.strokeStyle = '#1f5bd8'; ctx.fillStyle = '#fff';
      for (const [k, x, y] of f.list) {
        const s = v.toScreen(x, y);
        ctx.beginPath();
        if (k === 'turn') {
          const top = v.toScreen(x, f.b.y0);
          ctx.moveTo(top.sx, top.sy - 5); ctx.lineTo(s.sx, s.sy); ctx.stroke();
          ctx.beginPath(); ctx.arc(s.sx, s.sy, 7, 0, Math.PI * 2);
        } else ctx.rect(s.sx - 5, s.sy - 5, 10, 10);
        ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    }
    if (this.path?.length > 2 && this.loop) {
      const v = this.app.view;
      ctx.save(); ctx.beginPath(); this.path.forEach(([x, y], i) => { const q = v.toScreen(x, y); i ? ctx.lineTo(q.sx, q.sy) : ctx.moveTo(q.sx, q.sy); });
      ctx.fillStyle = 'rgba(31,91,216,.07)'; ctx.fill(); ctx.setLineDash([5, 4]); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.stroke(); ctx.lineWidth = 1.8; ctx.strokeStyle = '#1f5bd8'; ctx.stroke(); ctx.restore();
    }
    if (!this.rect) return;
    const v = this.app.view, a = v.toScreen(this.rect.x0, this.rect.y0), b = v.toScreen(this.rect.x1, this.rect.y1);
    ctx.save();
    ctx.fillStyle = 'rgba(31,91,216,.07)'; ctx.strokeStyle = '#1f5bd8'; ctx.setLineDash([4, 3]); ctx.lineWidth = 1;
    ctx.fillRect(a.sx, a.sy, b.sx - a.sx, b.sy - a.sy); ctx.strokeRect(a.sx, a.sy, b.sx - a.sx, b.sy - a.sy);
    ctx.restore();
  }
}
