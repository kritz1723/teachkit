// Pan/zoom. 1 world unit = 1 CSS px at zoom 1. Each page keeps its own view {x,y,zoom}.
import { clamp } from './geom.js';
export const MIN_ZOOM = 0.1, MAX_ZOOM = 8;

export class Viewport {
  constructor(app) { this.app = app; }
  get v() { return this.app.page.view; }
  toWorld(sx, sy) { const v = this.v; return { x: sx / v.zoom + v.x, y: sy / v.zoom + v.y }; }
  toScreen(x, y) { const v = this.v; return { sx: (x - v.x) * v.zoom, sy: (y - v.y) * v.zoom }; }
  panBy(dx, dy) { const v = this.v; v.x -= dx / v.zoom; v.y -= dy / v.zoom; this.app.bus.emit('view'); }
  zoomAt(sx, sy, factor) {
    const w = this.toWorld(sx, sy), v = this.v;
    v.zoom = clamp(v.zoom * factor, MIN_ZOOM, MAX_ZOOM);
    v.x = w.x - sx / v.zoom; v.y = w.y - sy / v.zoom;
    this.app.bus.emit('view');
  }
  visible() {
    const { w, h } = this.app.layers, a = this.toWorld(0, 0), b = this.toWorld(w, h);
    return { x0: a.x, y0: a.y, x1: b.x, y1: b.y };
  }
}
