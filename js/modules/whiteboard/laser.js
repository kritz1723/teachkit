// Laser pointer (a red dot with a fading trail) and magic ink (writing that fades away by itself).
// Neither is ever part of the board: nothing to rub out, nothing saved.
import { icons } from '../../core/icons.js';
const FADE = 700, STAY = 2500, GO = 900; // ms: laser trail; magic ink after the last stroke, then its fading
const s = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const MAGIC_ICON = s('<path d="M4 20l9-9M11 9l4 4"/><path d="M17 3v4M15 5h4M20 11v3M18.500 12.500h3M8 3v3M6.500 4.500h3"/>');
export const magicAlpha = (since) => (since < STAY ? 1 : Math.max(0, 1 - (since - STAY) / GO));

export class LaserTool {
  constructor(app, def) {
    Object.assign(this, def); this.app = app; this.trail = []; this.ink = []; this.now = null; this.showCursorWhileActive = true;
    app.overlays.push((ctx) => this.drawInk(ctx)); // stays while it fades, whatever tool comes next
    const wipe = () => { this.ink = []; this.now = null; };
    app.bus.on('note', wipe); app.bus.on('escape', () => { wipe(); app.invalidate('overlay'); });
    app.bus.on('ui', () => { if (this.ink.length && this.page !== app.page.id) wipe(); });
  }
  get st() { return this.app.style.laser; }
  get magic() { return this.st.kind === 'magic'; }
  get cursor() { return this.magic ? 'crosshair' : 'none'; }
  options() {
    const kinds = [{ id: 'dot', label: 'Laser dot', icon: icons.laser }, { id: 'magic', label: 'Magic ink: fades away by itself', icon: MAGIC_ICON }];
    return this.magic ? { kinds, colors: this.colors, hint: 'Fades a few seconds after you stop. Never saved.' } : { kinds, hint: 'Point with the pen. Nothing is drawn.' };
  }
  onKind(k) { this.st.kind = k; this.app.setCursor(null); }
  begin(pt) {
    if (!this.magic) return this.push(pt);
    this.now = { color: this.st.color, pts: [[pt.x, pt.y]] }; this.ink.push(this.now); this.page = this.app.page.id; this.app.invalidate('overlay');
  }
  add(list) {
    if (!this.now) { if (!this.magic) list.forEach((q) => this.push(q)); return; }
    for (const q of list) this.now.pts.push([q.x, q.y]);
    this.app.invalidate('overlay');
  }
  hoverMove() { this.app.invalidate('overlay'); }
  end() {
    if (!this.now) return;
    this.now = null; this.last = performance.now(); clearTimeout(this.wait);
    this.wait = setTimeout(() => this.fade(), STAY);
  }
  cancel() { if (this.now) { this.ink.pop(); this.now = null; this.app.invalidate('overlay'); } }
  fade() {
    if (this.now || !this.ink.length) return; // writing again keeps all of it
    if (!magicAlpha(performance.now() - this.last)) this.ink = []; else requestAnimationFrame(() => this.fade());
    this.app.invalidate('overlay');
  }
  drawInk(ctx) {
    if (!this.ink.length || this.page !== this.app.page.id) return;
    ctx.save(); ctx.lineCap = ctx.lineJoin = 'round'; ctx.lineWidth = 4;
    ctx.globalAlpha = this.now ? 1 : magicAlpha(performance.now() - this.last);
    for (const l of this.ink) {
      ctx.strokeStyle = this.app.ink(l.color); ctx.beginPath();
      const p = l.pts.map(([x, y]) => this.app.view.toScreen(x, y)); ctx.moveTo(p[0].sx, p[0].sy); if (p.length === 1) ctx.lineTo(p[0].sx + 0.1, p[0].sy);
      for (let i = 1; i < p.length; i++) { const n = p[i + 1]; if (n) ctx.quadraticCurveTo(p[i].sx, p[i].sy, (p[i].sx + n.sx) / 2, (p[i].sy + n.sy) / 2); else ctx.lineTo(p[i].sx, p[i].sy); }
      ctx.stroke();
    }
    ctx.restore();
  }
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
    if (this.magic) return;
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
