// Pen, highlighter and eraser tools.
import { rdp, roundPts } from '../../core/geom.js';
import { uuid } from '../../core/scene.js';
import { buildPath, render, thick } from './stroke.js';
import { shapeType, renderShape, isLine } from './shapes.js';
import { rubOf, rubNear, drawCut, splitStroke, splitLine } from '../../core/cut.js';
import { tidy } from './tidy.js';

const HOLD = 550; // ms held still that turns rough ink into a clean shape

export class StrokeTool {
  tapPicks = true; // a tap on a picture or simulation picks it up
  constructor(app, def) { Object.assign(this, def); this.app = app; this.pts = null; }
  get st() { return this.app.style[this.id]; }
  get zoom() { return this.app.view.v.zoom; }
  cursorRadius() { return thick(this.kind, this.st.w, 0.5) / 2 * this.zoom; }
  cursorColor() { return this.st.color; }

  begin(pt, info) {
    this.follow = this.app.guide?.(pt) || null; // beside the ruler: stay on its edge
    if (this.follow) pt = this.follow(pt);
    this.shape = null; this.rest = pt; this.wait();
    this.info = info;
    this.needP = info.type === 'pen' && pt.p === 0; // first pen event can report 0
    this.sm = { x: pt.x, y: pt.y }; this.last = pt;
    this.pts = [pt.x, pt.y, pt.p]; this.pred = []; this.ps = new Set([pt.p]);
    this.app.setLive((ctx) => this.drawLive(ctx));
  }

  add(list) {
    if (!this.pts) return;
    if (this.follow) list = list.map(this.follow);
    const z = list[list.length - 1];
    if (z && Math.hypot(z.x - this.rest.x, z.y - this.rest.y) * this.zoom > (this.shape ? 14 : 4)) { this.rest = z; this.shape = null; this.wait(); }
    if (this.shape) return;
    const a = 1 - Math.min(0.9, this.app.settings.get().smoothing * 0.85); // EMA factor
    const minD = 0.3 / this.zoom;
    for (const q of list) {
      let p = q.p;
      if (this.needP && p > 0) { this.pts[2] = p; this.needP = false; }
      this.ps.add(p);
      this.sm.x += (q.x - this.sm.x) * a; this.sm.y += (q.y - this.sm.y) * a;
      this.last = q;
      const n = this.pts.length;
      if (Math.hypot(this.sm.x - this.pts[n - 3], this.sm.y - this.pts[n - 2]) < minD) { this.pts[n - 1] = p; continue; }
      this.pts.push(this.sm.x, this.sm.y, p);
    }
    this.pred = [];
    this.app.invalidate('live');
  }

  // Hold the pen still at the end of a rough line, circle or box: it becomes a clean one.
  get tidyMode() { return this.kind === 'pen' && !this.follow ? this.app.settings.get().tidy || 'hold' : 'off'; }
  wait() {
    clearTimeout(this.timer);
    if (this.tidyMode === 'hold') this.timer = setTimeout(() => { if (this.pts && (this.shape = this.tidied())) this.app.invalidate('live'); }, HOLD);
  }
  tidied() {
    const t = tidy(this.pts.concat(this.last.x, this.last.y, 0.5)), { color, w } = this.st;
    if (!t) return null;
    for (const k of Object.keys(t)) if (typeof t[k] === 'number') t[k] = Math.round(t[k] * 10) / 10;
    return t.kind === 'line' ? { type: 'shape', ...t, color, w } : { type: 'shape', ...t, rot: 0, color, sw: w };
  }

  predict(list) {
    if (this.follow || this.shape) return; // predicted points are drawn on the live layer only, never saved
    const lp = this.pts?.[this.pts.length - 1] ?? 0.5;
    this.pred = list.flatMap((q) => [q.x, q.y, q.p || lp]);
    this.app.invalidate('live');
  }

  drawLive(ctx) {
    if (!this.pts) return;
    if (this.shape) { renderShape(ctx, this.shape, shapeType.prepare(this.shape)); return; }
    const pts = this.pred.length ? this.pts.concat(this.pred) : this.pts;
    render(ctx, { kind: this.kind, color: this.st.color, w: this.st.w }, buildPath(pts, this.st.w, this.kind));
  }

  end() {
    clearTimeout(this.timer);
    if (!this.pts) return;
    const clean = this.shape || (this.tidyMode === 'always' && this.tidied());
    if (clean) {
      this.pts = null; this.pred = []; this.shape = null; this.app.setLive(null);
      this.app.exec({ op: 'add', page: this.app.page.id, obj: { id: uuid(), ...clean } });
      return;
    }
    let pts = this.pts;
    const n = pts.length, L = this.last;
    if (Math.hypot(L.x - pts[n - 3], L.y - pts[n - 2]) > 0.3 / this.zoom) pts.push(L.x, L.y, pts[n - 1]); // catch up smoothing lag
    if (pts.every((v, i) => i % 3 !== 2 || v === 0)) for (let i = 2; i < pts.length; i += 3) pts[i] = 0.5;
    pts = roundPts(rdp(pts, 0.35 / this.zoom, this.kind === 'pen' || this.kind === 'brush' ? this.st.w * 1.4 : 0));
    const obj = { id: uuid(), type: 'stroke', kind: this.kind, color: this.st.color, w: this.st.w, pts };
    const noPressure = this.info.type === 'pen' && this.app.settings.get().pressure && this.ps.size <= 1 && this.pts.length > 30;
    this.pts = null; this.pred = [];
    this.app.setLive(null);
    this.app.exec({ op: 'add', page: this.app.page.id, obj });
    if (noPressure) this.app.noPressureHint();
  }

  cancel() { clearTimeout(this.timer); this.shape = null; this.pts = null; this.pred = []; this.app.setLive(null); }
}

// Eraser. "Part": takes only what it passes over; "whole": takes everything it touches. The choice is
// kept in settings (erase). One undo step per drag.
const MODES = [
  { id: 'part', label: 'Rub out only what you pass over', text: 'Rub out part', icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17c3-7 5-9 7-9M15 11c1.500 3 3.500 4 6 3"/><circle cx="12.500" cy="8.500" r="3.500" stroke-dasharray="2 2"/></svg>' },
  { id: 'whole', label: 'Take the whole thing you touch', text: 'Whole stroke', icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17c4-9 6-9 9-5s5 4 9 1" stroke-dasharray="2 3"/><path d="M15 4l5 5M20 4l-5 5"/></svg>' },
];
export class EraserTool {
  constructor(app, def) { Object.assign(this, def); this.app = app; this.ids = null; this.showCursorWhileActive = true; }
  get st() { return this.app.style[this.id]; }
  get part() { return this.app.settings.get().erase !== 'whole'; }
  options() { return { kinds: MODES, kind: this.part ? 'part' : 'whole', widths: this.widths, }; }
  onKind(k) { this.app.settings.set('erase', k); }
  cursorRadius() { return this.st.w / 2; }
  cursorColor() { return '#666'; }
  r() { return this.st.w / 2 / this.app.view.v.zoom; }

  // Paint (a fill, or a filled shape) goes only when the eraser touched nothing else or crossed its
  // edge, so rubbing out ink drawn over it keeps the paint.
  begin(pt) { this.byPart = this.part; this.ids = new Set(); this.under = new Set(); this.prev = pt; this.trail = [[pt.x, pt.y]]; this.hit(pt.x, pt.y); this.preview(); }
  add(list) {
    if (!this.ids) return;
    const r = this.r();
    for (const q of list) {
      const p = this.prev, steps = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) / (r * 0.5)));
      for (let i = 1; i <= steps; i++) this.hit(p.x + (q.x - p.x) * i / steps, p.y + (q.y - p.y) * i / steps);
      if (q.x !== p.x || q.y !== p.y) this.trail.push([q.x, q.y]);
      this.prev = q;
      if (this.byPart) this.app.invalidateArea({ x0: Math.min(p.x, q.x) - r, y0: Math.min(p.y, q.y) - r, x1: Math.max(p.x, q.x) + r, y1: Math.max(p.y, q.y) + r });
    }
    this.preview();
  }
  typeOf(o) { return this.app.types.get(o.type); }
  divides(o) { return this.byPart && (o.type === 'stroke' || !!this.typeOf(o).cuttable); }
  hit(x, y) {
    const app = this.app, r = this.r();
    for (const o of app.page.objects) {
      if (o.locked || this.ids.has(o.id)) continue;
      const c = app.prep(o);
      if (!c) continue;
      if (this.byPart && this.under.has(o.id) && !this.typeOf(o).inArea(o, x, y)) { this.under.delete(o.id); this.ids.add(o.id); continue; }
      const b = c.bounds;
      if (x + r < b.x0 || x - r > b.x1 || y + r < b.y0 || y - r > b.y1) continue;
      const t = this.typeOf(o);
      if (t.erasable === false) continue;
      const paint = this.byPart && !this.under.has(o.id) && t.inArea?.(o, x, y);
      if (!t.eraseLast && t.hitTest?.(o, x, y, r, app, 'erase')) {
        this.ids.add(o.id); this.under.delete(o.id);
        if (!this.divides(o)) app.hidden.add(o.id);
        app.invalidateArea(b);
      } else if (paint) (t.inArea(o, ...this.trail[0]) ? this.under : this.ids).add(o.id);
      else if (!this.byPart && t.eraseLast && t.hitTest(o, x, y, r, app, 'erase')) this.under.add(o.id);
    }
  }
  taken() { return this.ids.size ? this.ids : this.under; }
  rub() { return rubOf(this.r(), this.trail); }
  preview() { // what is touched is drawn without the eraser's path until the pen is lifted
    if (!this.byPart) return;
    const app = this.app, rub = this.rub();
    app.partly.clear();
    for (const id of this.taken()) {
      const o = app.byId(id), c = o && this.divides(o) && app.prep(o); if (!c) continue;
      const near = rubNear(rub, c.bounds);
      if (near.length) app.partly.set(id, (ctx) => drawCut(ctx, near, () => this.typeOf(o).render(ctx, o, c, app)));
    }
    if (this.had !== this.taken()) { this.had = this.taken(); app.invalidate('objects'); }
  }
  end() {
    const ids = this.taken(), app = this.app;
    if (this.byPart && ids.size) this.commit(ids);
    this.clear();
    if (!this.byPart && ids.size) app.deleteObjects(ids); else app.invalidate('objects');
  }
  commit(ids) {
    const app = this.app, page = app.page.id, rub = this.rub(), gone = new Set(), pieces = new Map(), ups = [];
    for (const id of ids) {
      const o = app.byId(id); if (!o) continue;
      if (!this.divides(o)) { gone.add(id); continue; }
      const near = rubNear(rub, app.prep(o).bounds); if (!near.length) continue;
      if (o.type === 'stroke' || isLine(o)) {
        const left = o.type === 'stroke' ? splitStroke(o, near)?.map((pts) => ({ pts })) : splitLine(o, near);
        if (!left) continue;
        gone.add(id); if (left.length) pieces.set(id, left.map((q) => ({ ...structuredClone(o), ...q, id: uuid() })));
      } else {
        const cut = [...(o.cut || []), ...near];
        if (this.blank({ ...o, cut })) gone.add(id); else ups.push({ op: 'update', page, id, before: { cut: o.cut }, after: { cut } });
      }
    }
    const cmds = app.deleteCmds(gone); let at = 0;
    for (const o of app.page.objects) { // the pieces take the place of what they came from
      if (!gone.has(o.id)) { at++; continue; }
      for (const obj of pieces.get(o.id) || []) cmds.push({ op: 'add', page, obj, index: at++ });
    }
    cmds.push(...ups);
    if (cmds.length) app.exec({ op: 'batch', cmds });
  }
  blank(o) { // is anything of it still to be seen?
    const app = this.app, t = this.typeOf(o), c = t.prepare(o, app), b = c.bounds, s = Math.min(1, 240 / Math.max(b.x1 - b.x0, b.y1 - b.y0, 1));
    const cv = document.createElement('canvas'); cv.width = Math.ceil((b.x1 - b.x0) * s) + 2; cv.height = Math.ceil((b.y1 - b.y0) * s) + 2;
    const ctx = cv.getContext('2d', { willReadFrequently: true }); ctx.setTransform(s, 0, 0, s, 1 - b.x0 * s, 1 - b.y0 * s);
    t.render(ctx, o, c, app);
    const px = ctx.getImageData(0, 0, cv.width, cv.height).data; let n = 0;
    for (let i = 3; i < px.length; i += 4) if (px[i] > 20 && ++n > 3) return false;
    return true;
  }
  clear() { this.ids = this.under = this.had = null; this.app.hidden.clear(); this.app.partly.clear(); }
  cancel() { this.clear(); this.app.invalidate('objects'); }
}
