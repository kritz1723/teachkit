// Zoom to an area: drag a box and it fills the screen; the same button (or Esc) goes back.
class AreaTool {
  constructor(app, z) { this.app = app; this.z = z; this.id = 'zoomarea'; this.inToolbar = false; this.cursor = 'zoom-in'; this.label = 'Zoom to an area'; }
  options() { return { hint: 'Drag a box round the part you want to show large.' }; }
  begin(pt) { this.a = this.b = pt; }
  add(l) { this.b = l.at(-1) || this.b; this.app.invalidate('overlay'); }
  end() {
    const { a, b } = this, W = Math.abs(a.sx - b.sx), H = Math.abs(a.sy - b.sy); this.a = null; this.app.invalidate('overlay');
    if (W < 24 || H < 24) return; // a slip of the pen, not a box
    this.z.go({ x0: Math.min(a.x, b.x), y0: Math.min(a.y, b.y), x1: Math.max(a.x, b.x), y1: Math.max(a.y, b.y) });
  }
  cancel() { this.a = null; this.app.invalidate('overlay'); }
  drawOverlay(ctx) {
    if (!this.a) return;
    const { a, b } = this, x = Math.min(a.sx, b.sx), y = Math.min(a.sy, b.sy), w = Math.abs(a.sx - b.sx), h = Math.abs(a.sy - b.sy);
    ctx.save(); ctx.fillStyle = 'rgba(31,91,216,.10)'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.strokeRect(x, y, w, h); ctx.strokeStyle = '#1f5bd8'; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h); ctx.restore();
  }
}
export function installZoomArea(app) {
  const z = app.zoomArea = {
    back: null, from: 'pen',
    start() { if (app.toolId !== 'zoomarea') z.from = app.toolId; app.setTool('zoomarea'); },
    go(box) { const v = app.page.view; z.back = { page: app.page.id, view: { x: v.x, y: v.y, zoom: v.zoom } }; app.fitTo(box, { pad: 4, max: 8 }); app.setTool(z.from); },
    leave() {
      const b = z.back, i = b ? app.note.pages.findIndex((p) => p.id === b.page) : -1; z.back = null;
      if (i >= 0) { Object.assign(app.note.pages[i].view, b.view); app.bus.emit('view'); }
      app.bus.emit('ui');
    },
    press() { if (z.back) z.leave(); else if (app.toolId === 'zoomarea') app.setTool(z.from); else z.start(); },
  };
  app.registerTool(new AreaTool(app, z));
  app.keys.set('z', () => z.press());
  app.bus.on('escape', () => { if (app.toolId === 'zoomarea') app.setTool(z.from); else if (z.back) z.leave(); });
  app.bus.on('note', () => { z.back = null; if (app.toolId === 'zoomarea') app.setTool(z.from); });
}
