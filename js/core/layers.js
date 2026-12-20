// Stacked canvases: bg, objects, [module layers], live (desynchronized), overlay.
export class Layers {
  constructor(el) {
    this.el = el; this.list = []; this.dpr = 1; this.w = 0; this.h = 0; this.rect = { left: 0, top: 0 };
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(el);
  }
  add(name, { desynchronized = false, before } = {}) {
    const c = document.createElement('canvas');
    c.className = 'layer'; c.dataset.layer = name;
    const ref = before && this[before]?.canvas;
    ref ? this.el.insertBefore(c, ref) : this.el.appendChild(c);
    let ctx = null;
    try { ctx = c.getContext('2d', { desynchronized }); } catch { /* unsupported option */ }
    const L = { name, canvas: c, ctx: ctx || c.getContext('2d') };
    this.list.push(L); this[name] = L; this.size(L);
    return L;
  }
  size(L) {
    L.canvas.width = Math.max(1, Math.round(this.w * this.dpr));
    L.canvas.height = Math.max(1, Math.round(this.h * this.dpr));
  }
  resize() {
    const r = this.el.getBoundingClientRect();
    this.rect = r; this.w = r.width; this.h = r.height;
    this.dpr = Math.min(globalThis.devicePixelRatio || 1, 2); // backing store capped at 2x
    this.list.forEach((L) => this.size(L));
    this.onResize?.();
  }
  clear(L) { L.ctx.setTransform(1, 0, 0, 1, 0, 0); L.ctx.clearRect(0, 0, L.canvas.width, L.canvas.height); }
  world(L, v) { const d = this.dpr * v.zoom; L.ctx.setTransform(d, 0, 0, d, -v.x * d, -v.y * d); }
  screen(L) { L.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); }
}
