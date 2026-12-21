// Live simulation overlay: press Simulate, tap switches to flip them, watch bulbs glow,
// current flow along wires (conventional current, + to -) and meters read.
import { icons } from '../../core/icons.js';
import { FONT } from '../../core/editor.js';
import { extractNetlist } from './netlist.js';
import { solve, brightness } from './solver.js';
import { formatValue } from './units.js';
import { toWorld } from './symbols.js';
import { wireCurrents, flowSegments } from './wirecurrent.js';

const SPACING = 26; // px between current arrows
const FLOW = {
  conventional: { label: 'Current flows + to −', short: '+ to −', title: 'Arrows show conventional current, from + to −. (Settings can switch them to electron flow.)', color: '#ff8a00', sign: 1 },
  electron: { label: 'Electrons flow − to +', short: 'e⁻ − to +', title: 'Arrows show electron flow, from − to +. (Settings can switch them to conventional current.)', color: '#1f6fe0', sign: -1 },
};

export class Simulator {
  constructor(app) {
    this.app = app; this.active = false; this.result = null; this.t0 = 0;
    this.bar = document.createElement('div');
    this.bar.id = 'simbar'; this.bar.className = 'pill'; this.bar.hidden = true; this.bar.setAttribute('role', 'status');
    app.root.appendChild(this.bar);
    this.bar.addEventListener('click', (e) => {
      if (e.target.closest('[data-sim=stop]')) this.stop();
    });
    app.bus.on('change', () => this.active && this.solve());
    app.bus.on('note', () => this.stop());
    app.bus.on('ui', () => this.active && this.solve());
  }

  start() {
    const objs = this.app.page.objects;
    if (!objs.some((o) => o.type === 'symbol')) {
      this.app.toast(objs.some((o) => o.type === 'stroke')
        ? 'Simulate works on circuits built from parts (Q) and wires (W). Hand-drawn lines can\'t be simulated.'
        : 'Build a circuit first: parts from the circuit tool (Q), joined with wires (W).', 7000);
      return;
    }
    this.active = true; this.t0 = performance.now();
    this.solve();
    this.loop();
    this.app.bus.emit('ui');
  }

  stop() {
    if (!this.active) return;
    this.active = false; this.result = null;
    cancelAnimationFrame(this.raf); this.raf = 0;
    this.bar.hidden = true;
    this.app.invalidate('objects');
    this.app.bus.emit('ui');
  }

  get flow() { return this.app.settings.get().flow === 'electron' ? 'electron' : 'conventional'; }

  get t() { return (performance.now() - this.t0) / 1000; }

  solve() {
    const app = this.app, objs = app.page.objects;
    this.net = extractNetlist(objs);
    this.hasAC = this.net.components.some((c) => c.kind === 'ac');
    // AC runs in slow motion so it can be watched (1/50 of real time)
    this.result = solve(this.net, { t: this.hasAC ? this.t / 50 : 0 });
    this.wireI = wireCurrents(objs, this.result.parts);
    // overlapping wires are one conductor: draw the net current once per stretch
    this.flowSeg = flowSegments(objs.filter((o) => o.type === 'wire' && app.prep(o)?.pts)
      .map((o) => ({ id: o.id, pts: app.prep(o).pts, I: this.wireI.get(o.id) || 0 })));
    this.status();
    app.invalidate('objects');
  }

  status() {
    const n = this.net, r = this.result, sw = n.components.filter((c) => c.kind === 'switch');
    const sources = n.components.some((c) => ['cell', 'battery', 'ac'].includes(c.kind));
    let msg;
    if (!sources) msg = 'No cell or battery in this circuit.';
    else if (r.short) msg = '⚠ Short circuit: a wire connects the cell straight across. Real wires would get hot.';
    else if (n.loose.length) msg = `Not a complete circuit: ${n.loose.slice(0, 3).join(', ')} not connected.`;
    else if (sw.length) msg = `Simulating. Tap ${sw.length > 1 ? 'a switch' : 'the switch'} to turn it ${sw.every((s) => s.params.closed) ? 'off' : 'on'}.`;
    else msg = 'Simulating.';
    const f = FLOW[this.flow];
    this.bar.innerHTML = `<span class="dot"></span><span class="msg"></span><span class="flow" title="${f.title}"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 12h13M12 6l6 6-6 6" style="stroke:${f.color};stroke-width:2.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="long">${f.label}</span><span class="short">${f.short}</span></span><button class="btn txt" data-sim="stop" title="Stop simulation (Esc)">${icons.stop}<span>Stop</span></button>`;
    this.bar.querySelector('.msg').textContent = msg;
    this.bar.hidden = false;
  }

  loop() {
    if (!this.active) return;
    if (this.hasAC) this.solve(); else this.app.invalidate('objects');
    this.raf = requestAnimationFrame(() => this.loop());
  }

  // A tap on a switch while simulating flips it (undoable, saved).
  onTap(pt) {
    if (!this.active) return false;
    const app = this.app, o = app.objectAt(pt.x, pt.y, 8 / app.view.v.zoom, 'select', (x) => x.type === 'symbol' && x.kind === 'switch');
    if (!o) return false;
    app.updateObjects([{ id: o.id, patch: { params: { ...o.params, closed: !o.params.closed } } }]);
    return true;
  }

  part(id) { return this.result?.parts[id]; }

  decorateBefore(ctx, o) {
    if (!this.active || o.kind !== 'bulb') return;
    const p = this.part(o.id), b = p ? brightness(p.P) : 0;
    if (b < 0.02) return;
    const r = 14 + 34 * b;
    const g = ctx.createRadialGradient(o.x, o.y, 4, o.x, o.y, r);
    g.addColorStop(0, `rgba(255,236,140,${0.95 * b})`); g.addColorStop(0.45, `rgba(255,200,40,${0.55 * b})`); g.addColorStop(1, 'rgba(255,190,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(o.x, o.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(255,232,120,${b})`; ctx.beginPath(); ctx.arc(o.x, o.y, 13, 0, Math.PI * 2); ctx.fill();
  }

  decorateAfter(ctx, o) {
    if (!this.active) return;
    const p = this.part(o.id);
    if (!p) return;
    let text = null;
    if (o.kind === 'ammeter') text = formatValue(Math.abs(p.I) < 1e-6 ? 0 : Math.abs(p.I), 'A');
    else if (o.kind === 'voltmeter') text = formatValue(Math.abs(p.V) < 1e-6 ? 0 : Math.abs(p.V), 'V');
    else if (o.kind === 'bulb') text = Math.abs(p.I) < 1e-5 ? 'off' : formatValue(Math.abs(p.I), 'A');
    if (!text) return;
    const at = toWorld(o, 0, (o.rot || 0) % 180 ? 0 : 30), vertical = (o.rot || 0) % 180 !== 0;
    ctx.font = `600 14px ${FONT}`; ctx.textBaseline = 'middle';
    ctx.textAlign = vertical ? 'right' : 'center';
    const x = vertical ? o.x - 26 : at.x, y = vertical ? o.y : at.y;
    const w = ctx.measureText(text).width + 12;
    ctx.fillStyle = o.kind === 'bulb' ? '#7a5a00' : '#0b5394';
    ctx.globalAlpha = 0.12; ctx.fillRect(vertical ? x - w + 6 : x - w / 2, y - 11, w, 22); ctx.globalAlpha = 1;
    ctx.fillText(text, x, y + 1);
    ctx.textAlign = 'start';
  }

  // Moving arrows on a wire show which way current flows (or electrons, if chosen) and how much.
  // Arrows on one straight line share a phase, so they march on evenly across pieces.
  decorateWire(ctx, w) {
    if (!this.active) return;
    const f = FLOW[this.flow], segs = this.flowSeg?.get(w.id);
    if (!segs?.length) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    ctx.save();
    ctx.strokeStyle = f.color; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const g of segs) {
      const I = Math.abs(g.I);
      if (I < 1e-4) continue;
      const len = Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1]);
      if (len < 8) continue;
      const dir = (g.I > 0 ? 1 : -1) * f.sign; // +1: along a -> b
      const speed = still ? 0 : 25 + 70 * Math.min(1, Math.log10(I / 1e-4) / 3.5); // px per second, faster for more current
      // distance along the piece from a; for axis pieces measured from the line's origin so phases match
      const base = g.axis === 'h' ? g.a[0] : g.axis === 'v' ? g.a[1] : 0;
      const phase = ((this.t * speed * dir + SPACING / 2 - base) % SPACING + SPACING) % SPACING;
      const ux = ((g.b[0] - g.a[0]) / len) * dir, uy = ((g.b[1] - g.a[1]) / len) * dir;
      for (let d = phase; d < len - 3; d += SPACING) {
        if (d < 3) continue;
        const x = g.a[0] + ((g.b[0] - g.a[0]) * d) / len, y = g.a[1] + ((g.b[1] - g.a[1]) * d) / len;
        // chevron pointing along the flow
        ctx.beginPath();
        ctx.moveTo(x - ux * 5 - uy * 5, y - uy * 5 + ux * 5);
        ctx.lineTo(x + ux * 2, y + uy * 2);
        ctx.lineTo(x - ux * 5 + uy * 5, y - uy * 5 - ux * 5);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}
