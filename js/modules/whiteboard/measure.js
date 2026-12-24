// Ruler, protractor and compass: helpers that lie on the board while you work. They are not part of
// the note (never saved, printed or exported). They zoom with the board; 1 cm = 2 grid squares.
//   - drag the body to move, the round handle to turn, x to put away
//   - ink started beside a ruler or protractor edge follows it
//   - the compass: drag the pencil round to draw, the hinge to open or close it, the pin to move
import { turn } from '../../core/xform.js';
import { uuid } from '../../core/scene.js';
import { round2, clamp } from '../../core/geom.js';
import { buildPath, render } from './stroke.js';
import { FONT } from '../../core/editor.js';

export const CM = 40;
const H = 70, len = (o) => o.cm * CM + 40; // ruler height and length
const deg = (a) => ((Math.round((a * 180) / Math.PI) % 360) + 360) % 360;
const steady = (a) => { const q = Math.PI / 12, n = Math.round(a / q) * q; return Math.abs(a - n) < 0.03 ? n : a; }; // catches every 15 degrees

export class Measure {
  constructor(app) {
    this.app = app; this.items = new Map(); this.cursor = 'grab';
    app.overlays.push((ctx) => this.draw(ctx));
    app.grabs.push((pt) => this.take(pt));
    app.guide = (pt) => this.edge(pt);
  }
  toggle(kind) {
    if (this.items.has(kind)) this.items.delete(kind);
    else {
      const v = this.app.view.visible(), x = (v.x0 + v.x1) / 2, y = (v.y0 + v.y1) / 2;
      this.items.set(kind, kind === 'compass' ? { kind, x, y, r: 3 * CM, a: 0 } : { kind, x, y, rot: 0, cm: clamp(Math.floor((v.x1 - v.x0 - 130) / CM), 4, 15), R: clamp((v.x1 - v.x0) / 2 - 40, 120, 220) }); // small screens get shorter ones
      const tip = { ruler: 'Drag it to move, the round handle to turn. Draw beside its edge for a straight line.', protractor: 'Drag it to move, the round handle to turn. Read the angle from the centre mark.', compass: 'Drag the pencil round to draw. The top handle sets the radius, the pin moves it.' };
      this.app.toast(tip[kind], 6000);
    }
    this.app.invalidate('overlay');
  }
  // handles in world coordinates
  spots(o) {
    const z = this.app.view.v.zoom, at = (x, y) => turn(o.x + x, o.y + y, o.x, o.y, o.rot || 0);
    if (o.kind === 'ruler') return { turn: at(len(o) / 2 + 22 / z, 0), close: at(-len(o) / 2 - 20 / z, 0) };
    if (o.kind === 'protractor') return { turn: at(0, -o.R - 22 / z), close: at(-o.R - 20 / z, -10) };
    const pen = [o.x + o.r * Math.cos(o.a), o.y + o.r * Math.sin(o.a)], m = [(o.x + pen[0]) / 2, (o.y + pen[1]) / 2], up = Math.max(60 / z, o.r * 0.9);
    const n = [Math.sin(o.a), -Math.cos(o.a)], s = n[1] > 0 ? -1 : 1; // the hinge stays above the legs
    return { pencil: pen, hinge: [m[0] + s * n[0] * up, m[1] + s * n[1] * up], pin: [o.x, o.y], close: [o.x - (pen[0] > o.x ? 26 : -26) / z, o.y] };
  }
  inside(o, x, y, inset) {
    if (o.kind === 'compass') return false;
    const [lx, ly] = turn(x, y, o.x, o.y, -o.rot), dx = lx - o.x, dy = ly - o.y;
    if (o.kind === 'ruler') return Math.abs(dx) <= len(o) / 2 && Math.abs(dy) <= H / 2 - inset;
    return dy <= 20 - inset && dy >= -o.R && (Math.hypot(dx, dy) <= o.R - inset || (dy > 0 && Math.abs(dx) <= o.R));
  }
  // does this press belong to an instrument? Returns a tool that handles the drag.
  take(pt) {
    const z = this.app.view.v.zoom, near = (p) => p && Math.hypot(p[0] - pt.x, p[1] - pt.y) <= 15 / z;
    for (const o of [...this.items.values()].reverse()) {
      const s = this.spots(o), k = Object.keys(s).find((q) => near(s[q]));
      if (k === 'close') { this.items.delete(o.kind); this.app.invalidate('overlay'); return NOTHING; }
      if (k || this.inside(o, pt.x, pt.y, 7 / z)) { this.o = o; this.k = k || 'body'; return this; }
    }
    return null;
  }
  begin(pt) {
    this.last = pt; this.sweep = 0;
    if (this.k === 'pencil') { this.from = this.o.a; this.app.setLive((ctx) => { const st = this.app.style.pen; render(ctx, { kind: 'pen', color: st.color }, buildPath(this.arc(), st.w, 'pen')); }); }
  }
  add(list) {
    const o = this.o;
    for (const q of list) {
      if (this.k === 'body' || this.k === 'pin') { o.x += q.x - this.last.x; o.y += q.y - this.last.y; }
      else if (this.k === 'turn') { const a = Math.atan2(q.y - o.y, q.x - o.x) + (o.kind === 'protractor' ? Math.PI / 2 : 0); o.rot = steady(a); }
      else if (this.k === 'hinge') o.r = clamp(o.r + (q.x - this.last.x) * (Math.cos(o.a) >= 0 ? 1 : -1), 10, 40 * CM);
      else if (this.k === 'pencil') {
        const a = Math.atan2(q.y - o.y, q.x - o.x);
        let d = a - o.a; d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2;
        this.sweep = clamp(this.sweep + d, -Math.PI * 2, Math.PI * 2); o.a = a;
      }
      this.last = q;
    }
    this.app.invalidate('overlay', 'live');
  }
  arc() {
    const o = this.o, n = Math.max(2, Math.ceil(Math.abs(this.sweep) * 14)), pts = [];
    for (let i = 0; i <= n; i++) { const a = this.from + (this.sweep * i) / n; pts.push(round2(o.x + o.r * Math.cos(a)), round2(o.y + o.r * Math.sin(a)), 0.5); }
    return pts;
  }
  end() {
    if (this.k === 'pencil') {
      this.app.setLive(null);
      const st = this.app.style.pen;
      if (Math.abs(this.sweep) > 0.03) this.app.exec({ op: 'add', page: this.app.page.id, obj: { id: uuid(), type: 'stroke', kind: 'pen', color: st.color, w: st.w, pts: this.arc() } });
    }
    this.k = null; this.app.invalidate('overlay');
  }
  cancel() { if (this.k === 'pencil') this.app.setLive(null); this.k = null; }

  // ink starting close to a straight edge runs along it: returns point -> point on the edge
  edge(pt) {
    const r = 14 / this.app.view.v.zoom;
    for (const o of this.items.values()) {
      if (o.kind === 'compass') continue;
      const [lx, ly] = turn(pt.x, pt.y, o.x, o.y, -o.rot), half = o.kind === 'ruler' ? len(o) / 2 : o.R;
      if (Math.abs(lx - o.x) > half + r) continue;
      for (const e of o.kind === 'ruler' ? [-H / 2, H / 2] : [20]) {
        if (Math.abs(ly - o.y - e) > r) continue;
        const gap = Math.sign(e) * 2; // just outside, so the line is seen
        return (q) => { const [x] = turn(q.x, q.y, o.x, o.y, -o.rot), [wx, wy] = turn(clamp(x, o.x - half, o.x + half), o.y + e + gap, o.x, o.y, o.rot); return { ...q, x: wx, y: wy }; };
      }
    }
    return null;
  }

  draw(ctx) {
    if (!this.items.size) return;
    const v = this.app.view, z = v.v.zoom;
    for (const o of this.items.values()) {
      const c = v.toScreen(o.x, o.y), s = this.spots(o), line = (x1, y1, x2, y2) => { ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); };
      ctx.save();
      ctx.translate(c.sx, c.sy); ctx.scale(z, z);
      ctx.strokeStyle = '#33506b'; ctx.fillStyle = '#22384d'; ctx.lineWidth = 1 / z; ctx.textAlign = 'center';
      if (o.kind === 'compass') this.drawCompass(ctx, o, s, z);
      else {
        ctx.rotate(o.rot);
        ctx.beginPath();
        if (o.kind === 'ruler') ctx.rect(-len(o) / 2, -H / 2, len(o), H);
        else { ctx.arc(0, 0, o.R, Math.PI, 0); ctx.lineTo(o.R, 20); ctx.lineTo(-o.R, 20); ctx.closePath(); }
        ctx.save(); ctx.fillStyle = 'rgba(214, 232, 247, .72)'; ctx.fill(); ctx.restore(); ctx.stroke();
        ctx.beginPath();
        if (o.kind === 'ruler') {
          const x0 = (-o.cm / 2) * CM, top = -H / 2;
          for (let i = 0; i <= o.cm * 10; i++) line(x0 + (i * CM) / 10, top, x0 + (i * CM) / 10, top + (i % 10 === 0 ? 18 : i % 5 === 0 ? 13 : 8));
          ctx.stroke();
          ctx.font = `13px ${FONT}`; ctx.textBaseline = 'top';
          for (let i = 0; i <= o.cm; i++) ctx.fillText(i, x0 + i * CM, top + 20);
          ctx.textAlign = 'right'; ctx.fillText('cm', len(o) / 2 - 6, 14);
          ctx.textAlign = 'left'; ctx.fillText(deg(-o.rot) + '°', -len(o) / 2 + 8, 14);
        } else {
          for (let d = 0; d <= 180; d++) { const a = (d * Math.PI) / 180, l = d % 10 === 0 ? 16 : d % 5 === 0 ? 11 : 6; line(-Math.cos(a) * o.R, -Math.sin(a) * o.R, -Math.cos(a) * (o.R - l), -Math.sin(a) * (o.R - l)); }
          line(-o.R, 0, o.R, 0); line(0, 6, 0, -14); ctx.stroke();
          ctx.textBaseline = 'middle';
          for (let d = 0; d <= 180; d += 10) {
            const a = (d * Math.PI) / 180;
            for (const [r, t, f] of [[o.R - 28, d, 12], [o.R - 48, 180 - d, 10]]) {
              ctx.save(); ctx.translate(-Math.cos(a) * r, -Math.sin(a) * r); ctx.rotate(a - Math.PI / 2); ctx.font = `${f}px ${FONT}`; ctx.globalAlpha = f === 12 ? 1 : 0.65; ctx.fillText(t, 0, 0); ctx.restore();
            }
          }
        }
      }
      ctx.restore();
      ctx.save(); ctx.lineWidth = 2; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const k of ['turn', 'hinge', 'close']) {
        if (!s[k]) continue;
        const p = v.toScreen(...s[k]);
        ctx.beginPath(); ctx.arc(p.sx, p.sy, 10, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = k === 'close' ? '#7a818c' : '#1f5bd8'; ctx.stroke();
        ctx.beginPath();
        if (k === 'close') { line(p.sx - 3.5, p.sy - 3.5, p.sx + 3.5, p.sy + 3.5); line(p.sx + 3.5, p.sy - 3.5, p.sx - 3.5, p.sy + 3.5); }
        else if (k === 'turn') ctx.arc(p.sx, p.sy, 4.5, 0.6, 5.4);
        else { line(p.sx - 5, p.sy, p.sx + 5, p.sy); }
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  drawCompass(ctx, o, s, z) {
    const h = [s.hinge[0] - o.x, s.hinge[1] - o.y], p = [s.pencil[0] - o.x, s.pencil[1] - o.y];
    ctx.setLineDash([4 / z, 4 / z]); ctx.beginPath(); ctx.arc(0, 0, o.r, 0, Math.PI * 2); ctx.globalAlpha = 0.45; ctx.stroke(); ctx.globalAlpha = 1; ctx.setLineDash([]);
    ctx.lineCap = 'round'; ctx.lineWidth = 5 / z;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(...h); ctx.lineTo(...p); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 4 / z, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = this.app.style.pen.color; ctx.beginPath(); ctx.arc(...p, 8 / z, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2 / z; ctx.stroke();
    ctx.fillStyle = '#22384d'; ctx.font = `600 ${13 / z}px ${FONT}`; ctx.textBaseline = 'bottom';
    const cm = (o.r / CM).toFixed(1).replace(/\.0$/, ''), turned = this.k === 'pencil' && this.o === o ? ` · ${Math.round((Math.abs(this.sweep) * 180) / Math.PI)}°` : '';
    ctx.fillText(`r = ${cm} cm${turned}`, h[0], h[1] - 16 / z);
  }
}
const NOTHING = { begin() {}, add() {}, end() {}, cancel() {} };

const ic = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const MEASURES = [
  ['ruler', 'Ruler', ic('<rect x="2" y="8" width="20" height="8" rx="1"/><path d="M6 8v3M10 8v4M14 8v3M18 8v4"/>'), 'Draw straight lines along it'],
  ['protractor', 'Protractor', ic('<path d="M2 17a10 10 0 0 1 20 0z"/><path d="M12 17v-3M12 7v2M5 10l1.5 1.5M19 10l-1.5 1.5"/>'), 'Measure and draw angles'],
  ['compass', 'Compass', ic('<circle cx="12" cy="4" r="1.8"/><path d="M11 5.6L5 21M13 5.6L19 21M7.6 14.5c3 1.6 5.800 1.6 8.8 0"/>'), 'Draw circles and arcs'],
];
