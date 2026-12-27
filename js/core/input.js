// Stylus-first input policy (docs/ARCHITECTURE.md "Input policy").
// Pen: draws; eraser end (buttons & 32) or side button (buttons & 2, if enabled) erases.
// Mouse: left draws, middle or Space+drag pans, Ctrl+wheel zooms, wheel pans.
// Touch: draws only until a pen is seen (setting); two fingers pan and zoom; palms ignored.
const PALM = 40; // CSS px contact size treated as a palm

export class Input {
  constructor(app, el) {
    this.app = app; this.el = el;
    this.penSeen = false; this.touches = new Map(); this.pinch = null;
    this.active = null; this.pan = null; this.space = false;
    el.addEventListener('pointerdown', (e) => this.down(e));
    el.addEventListener('pointermove', (e) => this.move(e));
    el.addEventListener('pointerup', (e) => this.up(e));
    el.addEventListener('pointercancel', (e) => this.up(e)); // commit what was drawn
    el.addEventListener('pointerleave', () => { if (!this.active) app.setHover(null); });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('wheel', (e) => this.wheel(e), { passive: false });
  }

  pos(e) { const r = this.app.layers.rect; return { sx: e.clientX - r.left, sy: e.clientY - r.top }; }

  point(e) {
    const { sx, sy } = this.pos(e), w = this.app.view.toWorld(sx, sy);
    const usePressure = e.pointerType === 'pen' && this.app.settings.get().pressure;
    return { x: w.x, y: w.y, p: usePressure ? e.pressure : 0.5, sx, sy, shift: e.shiftKey };
  }

  touchMayDraw() {
    const t = this.app.settings.get().touchDraw;
    return t === 'always' || (t === 'auto' && !this.penSeen);
  }

  down(e) {
    const app = this.app;
    if (e.pointerType === 'touch') {
      if (e.width > PALM || e.height > PALM) return;
      this.touches.set(e.pointerId, this.pos(e));
      try { this.el.setPointerCapture(e.pointerId); } catch {}
      if (this.touches.size === 2) {
        if (this.active?.type === 'touch') { this.active.tool.cancel(); this.active = null; }
        this.startPinch();
      } else if (this.touches.size === 1 && !this.active && app.interceptTap?.(this.point(e))) {
        this.touches.delete(e.pointerId);
      } else if (this.touches.size === 1 && !this.active && this.touchMayDraw()) {
        this.start(e, app.grab?.(this.point(e)) || app.tool);
      }
      return;
    }
    if (e.pointerType === 'pen') {
      this.penSeen = true;
      this.pinch = null; this.touches.clear();
      if (this.active?.type === 'touch') { this.active.tool.cancel(); this.active = null; }
    }
    if (this.active || this.pan) return;
    // the right button brings up the tool wheel; so does the pen's side button, if chosen in Settings
    if (app.openWheel && (e.pointerType === 'mouse' ? e.button === 2 : app.settings.get().barrel === 'wheel' && (e.button === 2 || e.buttons & 2))) { app.openWheel(e.clientX, e.clientY, true); return; }
    if (e.button === 1 || (this.space && e.button === 0)) {
      e.preventDefault();
      this.pan = { id: e.pointerId, ...this.pos(e) };
      try { this.el.setPointerCapture(e.pointerId); } catch {}
      app.setCursor('grabbing');
      return;
    }
    if (e.button === 0 && app.interceptTap?.(this.point(e))) return;
    let tool = (e.button === 0 && app.grab?.(this.point(e))) || app.tool;
    if (e.pointerType === 'pen') {
      const barrel = app.settings.get().barrel === 'erase' && (e.buttons & 2);
      if ((e.buttons & 32) || e.button === 5 || barrel) tool = app.tools.get('eraser');
    } else if (e.button !== 0) return;
    this.start(e, tool);
  }

  start(e, tool) {
    try { this.el.setPointerCapture(e.pointerId); } catch {}
    this.active = { id: e.pointerId, tool, type: e.pointerType, from: this.point(e), t: performance.now() };
    this.app.activeTool = tool;
    this.app.noteInput(e);
    tool.begin(this.point(e), { type: e.pointerType, shift: e.shiftKey });
    this.hover(e);
  }

  hover(e) { const { sx, sy } = this.pos(e); this.app.setHover({ sx, sy }); }

  move(e) {
    if (e.pointerType === 'touch' && this.touches.has(e.pointerId)) {
      this.touches.set(e.pointerId, this.pos(e));
      if (this.pinch) { this.updatePinch(); return; }
    }
    if (this.pan?.id === e.pointerId) {
      const p = this.pos(e);
      this.app.view.panBy(p.sx - this.pan.sx, p.sy - this.pan.sy);
      this.pan.sx = p.sx; this.pan.sy = p.sy;
      return;
    }
    if (this.active?.id === e.pointerId) {
      const co = e.getCoalescedEvents?.() || [];
      const tool = this.active.tool, at = this.pos(e);
      if (Math.hypot(at.sx - this.active.from.sx, at.sy - this.active.from.sy) > 5) this.active.moved = true;
      tool.add((co.length ? co : [e]).map((x) => this.point(x)));
      if (tool.predict && e.getPredictedEvents) tool.predict(e.getPredictedEvents().map((x) => this.point(x)));
      this.app.noteInput(e);
      this.hover(e);
      return;
    }
    if (!this.active && e.pointerType !== 'touch') { this.app.noteInput(e); this.hover(e); this.app.tool?.hoverMove?.(this.point(e)); }
  }

  up(e) {
    if (e.pointerType === 'touch') {
      this.touches.delete(e.pointerId);
      if (this.pinch && this.touches.size < 2) this.pinch = null;
    }
    if (this.pan?.id === e.pointerId) { this.pan = null; this.app.setCursor(null); return; }
    if (this.active?.id === e.pointerId) {
      const t = this.active.tool, a = this.active, now = performance.now();
      this.active = null; this.app.activeTool = null;
      if (t.tapPicks && !a.moved && now - a.t < 400 && now - (this.wrote || 0) > 1200) {
        const o = this.app.tapPick(a.from, t.picksType);
        if (o) { t.cancel(); this.app.pickUp(o); if (e.pointerType === 'touch') this.app.setHover(null); return; }
      }
      if (t.tapPicks) this.wrote = now;
      t.end(); // pointerup carries pressure 0 for pens, so its point is not added
      if (e.pointerType === 'touch') this.app.setHover(null);
    }
  }

  startPinch() {
    const [a, b] = [...this.touches.values()];
    this.pinch = { mx: (a.sx + b.sx) / 2, my: (a.sy + b.sy) / 2, d: Math.hypot(a.sx - b.sx, a.sy - b.sy) };
  }
  updatePinch() {
    const [a, b] = [...this.touches.values()], p = this.pinch;
    const mx = (a.sx + b.sx) / 2, my = (a.sy + b.sy) / 2, d = Math.hypot(a.sx - b.sx, a.sy - b.sy);
    this.app.view.panBy(mx - p.mx, my - p.my);
    if (p.d > 0 && d > 0) this.app.view.zoomAt(mx, my, d / p.d);
    Object.assign(p, { mx, my, d });
  }

  wheel(e) {
    e.preventDefault();
    const { sx, sy } = this.pos(e), k = e.deltaMode === 1 ? 16 : 1;
    if (e.ctrlKey || e.metaKey) this.app.view.zoomAt(sx, sy, Math.exp(-e.deltaY * k * 0.0025));
    else this.app.view.panBy(-e.deltaX * k, -e.deltaY * k);
  }
}
