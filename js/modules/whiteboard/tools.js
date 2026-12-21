// Pen, highlighter and eraser tools.
import { rdp, roundPts, widthAt } from '../../core/geom.js';
import { uuid } from '../../core/scene.js';
import { buildPath, render } from './stroke.js';

export class StrokeTool {
  constructor(app, def) { Object.assign(this, def); this.app = app; this.pts = null; }
  get st() { return this.app.style[this.id]; }
  get zoom() { return this.app.view.v.zoom; }
  cursorRadius() { return (this.kind === 'hl' ? this.st.w : widthAt(this.st.w, 0.5)) / 2 * this.zoom; }
  cursorColor() { return this.st.color; }

  begin(pt, info) {
    this.info = info;
    this.needP = info.type === 'pen' && pt.p === 0; // first pen event can report 0
    this.sm = { x: pt.x, y: pt.y }; this.last = pt;
    this.pts = [pt.x, pt.y, pt.p]; this.pred = []; this.ps = new Set([pt.p]);
    this.app.setLive((ctx) => this.drawLive(ctx));
  }

  add(list) {
    if (!this.pts) return;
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

  predict(list) { // predicted points are drawn on the live layer only, never saved
    const lp = this.pts?.[this.pts.length - 1] ?? 0.5;
    this.pred = list.flatMap((q) => [q.x, q.y, q.p || lp]);
    this.app.invalidate('live');
  }

  drawLive(ctx) {
    if (!this.pts) return;
    const pts = this.pred.length ? this.pts.concat(this.pred) : this.pts;
    render(ctx, { kind: this.kind, color: this.st.color }, buildPath(pts, this.st.w, this.kind));
  }

  end() {
    if (!this.pts) return;
    let pts = this.pts;
    const n = pts.length, L = this.last;
    if (Math.hypot(L.x - pts[n - 3], L.y - pts[n - 2]) > 0.3 / this.zoom) pts.push(L.x, L.y, pts[n - 1]); // catch up smoothing lag
    if (pts.every((v, i) => i % 3 !== 2 || v === 0)) for (let i = 2; i < pts.length; i += 3) pts[i] = 0.5;
    pts = roundPts(rdp(pts, 0.35 / this.zoom, this.kind === 'pen' ? this.st.w * 1.4 : 0));
    const obj = { id: uuid(), type: 'stroke', kind: this.kind, color: this.st.color, w: this.st.w, pts };
    const noPressure = this.info.type === 'pen' && this.app.settings.get().pressure && this.ps.size <= 1 && this.pts.length > 30;
    this.pts = null; this.pred = [];
    this.app.setLive(null);
    this.app.exec({ op: 'add', page: this.app.page.id, obj });
    if (noPressure) this.app.noPressureHint();
  }

  cancel() { this.pts = null; this.pred = []; this.app.setLive(null); }
}

// Object eraser: removes whole strokes it touches; one undo step per drag.
export class EraserTool {
  constructor(app, def) { Object.assign(this, def); this.app = app; this.ids = null; this.showCursorWhileActive = true; }
  get st() { return this.app.style[this.id]; }
  cursorRadius() { return this.st.w / 2; }
  cursorColor() { return '#666'; }
  r() { return this.st.w / 2 / this.app.view.v.zoom; }

  // Paint fills (type.eraseLast) go only when the eraser touched nothing else, so rubbing out
  // ink drawn over a fill keeps the fill.
  begin(pt) { this.ids = new Set(); this.under = new Set(); this.prev = pt; this.hit(pt.x, pt.y); }
  add(list) {
    if (!this.ids) return;
    const r = this.r();
    for (const q of list) {
      const p = this.prev, steps = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) / (r * 0.5)));
      for (let i = 1; i <= steps; i++) this.hit(p.x + (q.x - p.x) * i / steps, p.y + (q.y - p.y) * i / steps);
      this.prev = q;
    }
  }
  hit(x, y) {
    const app = this.app, r = this.r();
    for (const o of app.page.objects) {
      if (this.ids.has(o.id)) continue;
      const c = app.prep(o);
      if (!c) continue;
      const b = c.bounds;
      if (x + r < b.x0 || x - r > b.x1 || y + r < b.y0 || y - r > b.y1) continue;
      const t = app.types.get(o.type);
      if (t.erasable !== false && t.hitTest?.(o, x, y, r, app, 'erase')) {
        if (t.eraseLast) { this.under.add(o.id); continue; }
        this.ids.add(o.id); app.hidden.add(o.id); app.invalidate('objects');
      }
    }
  }
  end() {
    const ids = this.ids?.size ? this.ids : this.under;
    this.ids = null; this.under = null; this.app.hidden.clear();
    if (ids?.size) this.app.deleteObjects(ids);
    else this.app.invalidate('objects');
  }
  cancel() { this.ids = null; this.app.hidden.clear(); this.app.invalidate('objects'); }
}
