// Laser pointer: a red dot with a fading trail. Draws nothing on the board and saves nothing.
const FADE = 700;

export class LaserTool {
  constructor(app, def) { Object.assign(this, def); this.app = app; this.trail = []; this.cursor = 'none'; this.showCursorWhileActive = true; }
  begin(pt) { this.push(pt); }
  add(list) { list.forEach((q) => this.push(q)); }
  hoverMove() { this.app.invalidate('overlay'); }
  end() {}
  cancel() {}
  push(q) {
    this.trail.push({ x: q.sx, y: q.sy, t: performance.now() });
    if (!this.raf) this.tick();
  }
  tick() {
    const now = performance.now();
    this.trail = this.trail.filter((p) => now - p.t < FADE);
    this.app.invalidate('overlay');
    this.raf = this.trail.length ? requestAnimationFrame(() => this.tick()) : 0;
  }
  drawOverlay(ctx) {
    const now = performance.now(), tr = this.trail;
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let i = 1; i < tr.length; i++) {
      const a = 1 - (now - tr[i].t) / FADE;
      ctx.strokeStyle = `rgba(255,40,40,${(a * 0.8).toFixed(3)})`;
      ctx.lineWidth = 2 + 4 * a;
      ctx.beginPath(); ctx.moveTo(tr[i - 1].x, tr[i - 1].y); ctx.lineTo(tr[i].x, tr[i].y); ctx.stroke();
    }
    const h = this.app.hover;
    if (h) {
      const g = ctx.createRadialGradient(h.sx, h.sy, 0, h.sx, h.sy, 14);
      g.addColorStop(0, 'rgba(255,60,60,1)'); g.addColorStop(0.35, 'rgba(255,40,40,.85)'); g.addColorStop(1, 'rgba(255,40,40,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(h.sx, h.sy, 14, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  deactivate() { this.trail = []; }
}
