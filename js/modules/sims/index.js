// Simulations on the board. 'sim' type { x, y, w, h, kind, params }. Time and play or pause are never
// saved: a board opens with every simulation at its start.
//   SIMS[kind] = { kit, label, H, params, rows | controls(p), draw(ctx, p, t, live, rt), still?, end?(p), rate?(p),
//                  grips?(p, t) -> [[name, x, y]], drag?(p, name, x, y) -> params, hold?(p, x, y) -> [name, x, y] to drag from anywhere, step?(rt, p, dt), act?(rt, p, name) -> nothing or params to change,
//                  tap?(p, x, y, rt) -> true, or params to change, if handled; ready?() -> promise, next?(p, rt) -> showed one more hidden thing (full stop key) }
import { scaleBox, inBox } from '../../core/xform.js';
import { FONT } from '../../core/editor.js';
import { PHYSICS } from './motion.js';
import { FIELDS } from './fields.js';
import { THERMO } from './thermo.js';
import { useApp } from './steps.js';
import { THERMO_LESSON } from './thermolesson.js';

export const SIMS = { ...PHYSICS, ...FIELDS, ...THERMO };
export const addSims = (more) => Object.assign(SIMS, more);
const W = 560, paramsOf = (o) => ({ ...SIMS[o.kind]?.params, ...o.params });
const BTN = [['play', 34], ['reset', 74]], BR = 16, btnY = (s) => s.H - 27;

export class Sims {
  constructor(app) {
    this.app = app; this.state = new Map(); this.cursor = 'grabbing';
    // any tap on a simulation picks it up. One on its own buttons is using it: no frame or options, and its
    // settings fold if they are in the way. A tap beside the buttons brings them back.
    app.taps.push((pt) => {
      const used = this.tap(pt), o = used && this.at(pt);
      if (o) { this.using = o.id; app.pickUp(o); app.bus.emit('ui'); app.bus.emit('used', o); }
      else if (this.using) { this.using = null; app.bus.emit('ui'); app.bus.emit('used', null); }
      return !!o;
    });
    app.bus.on('ui', () => { if (this.using && !app.selection.has(this.using)) this.using = null; });
    app.grabs.push((pt) => this.take(pt));
    app.reveals.push(() => { const sel = app.selectedObjects(), l = sel.some((o) => o.type === 'sim') ? sel : app.page.objects, o = l.find((q) => q.type === 'sim' && SIMS[q.kind]?.next?.(paramsOf(q), this.rt(q))); if (o) app.invalidate('objects'); return !!o; });
    app.bus.on('note', () => { this.state.clear(); });
    app.bus.on('ui', () => { this.wake(); app.invalidate('overlay'); });
    app.bus.on('escape', () => { for (const r of this.state.values()) r.on = false; app.invalidate('objects'); });
  }
  rt(o) { let r = this.state.get(o.id); if (!r) this.state.set(o.id, r = { t: 0, on: false }); return r; }
  local(o, pt) { const k = W / o.w; return [(pt.x - o.x) * k, (pt.y - o.y) * k, k]; }
  at(pt) { return [...this.app.page.objects].reverse().find((o) => o.type === 'sim' && SIMS[o.kind] && inBox(o, pt.x, pt.y, 0) && !this.app.hidden.has(o.id) && !this.app.partly.has(o.id)); }
  busy() { return ['eraser', 'cover'].includes(this.app.toolId); }

  play(o, on) {
    const s = SIMS[o.kind], r = this.rt(o);
    if (on && s.end && r.t >= s.end(paramsOf(o)) - 1e-6) r.t = 0; // finished: from the start again
    r.on = on; this.wake(); this.app.invalidate('objects'); this.app.bus.emit('ui');
  }
  start(o) { const s = SIMS[o.kind]; if (s && !s.still && !this.rt(o).on) this.play(o, true); }
  reset(o) { this.state.set(o.id, { t: 0, on: false }); this.app.invalidate('objects'); this.app.bus.emit('ui'); }
  tap(pt) {
    const o = !this.busy() && this.at(pt), s = o && SIMS[o.kind];
    if (!s) return false;
    const [x, y, k] = this.local(o, pt);
    const hit = s.tap?.(paramsOf(o), x, y, this.rt(o));
    if (hit) { if (typeof hit === 'object') this.app.updateObjects([{ id: o.id, patch: { params: { ...paramsOf(o), ...hit } } }]); this.app.invalidate('objects'); this.app.bus.emit('ui'); return true; }
    if (s.still) return false;
    const r = Math.max(BR + 3, (18 / this.app.view.v.zoom) * k); // at least finger size
    const b = BTN.find(([, bx]) => Math.abs(x - bx) <= Math.min(20, r) && Math.abs(y - btnY(s)) <= r);
    if (!b) return false;
    if (b[0] === 'play') this.play(o, !this.rt(o).on); else this.reset(o);
    return true;
  }
  // dragging something inside a simulation: works with any tool
  take(pt) {
    const o = !this.busy() && this.at(pt), s = o && SIMS[o.kind];
    if (!s?.grips && !s?.hold) return null;
    const [x, y, k] = this.local(o, pt), g = s.hold?.(paramsOf(o), x, y) || s.grips?.(paramsOf(o), this.rt(o).t).find((q) => Math.hypot(q[1] - x, q[2] - y) <= Math.max(15, (15 / this.app.view.v.zoom) * k));
    if (!g) return null;
    this.g = { id: o.id, k: g[0], dx: g[1] - x, dy: g[2] - y };
    return this;
  }
  begin() { this.app.beginTransform([this.g.id]); }
  add(l) {
    const o = this.app.byId(this.g.id), q = l[l.length - 1];
    if (!o || !q) return;
    const [x, y] = this.local(o, q);
    this.app.transformLive((orig) => ({ params: { ...paramsOf(orig), ...SIMS[o.kind].drag(paramsOf(orig), this.g.k, x + this.g.dx, y + this.g.dy) } }));
    this.app.inspector?.refresh();
  }
  end() { this.app.endTransform(); this.app.bus.emit('ui'); }
  cancel() { this.app.endTransform(false); }

  wake() { if (!this.raf && this.running().length) { this.last = performance.now(); this.raf = requestAnimationFrame((t) => this.loop(t)); } }
  running() { return this.app.page.objects.filter((o) => o.type === 'sim' && this.state.get(o.id)?.on && SIMS[o.kind]); }
  loop(now) {
    this.raf = 0;
    const list = this.running(), dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000)); this.last = now;
    if (!list.length) return;
    if (!this.app.suspended) for (const o of list) {
      const s = SIMS[o.kind], r = this.rt(o), p = paramsOf(o);
      r.t += dt * (s.rate?.(p) || 1); s.step?.(r, p, dt);
      if (!r.on) this.app.bus.emit('ui'); // it stopped itself, for example at the end of a stage
      if (s.end && r.t >= s.end(p)) { r.t = s.end(p); r.on = false; this.app.bus.emit('ui'); }
    }
    this.app.invalidate('objects');
    this.raf = requestAnimationFrame((t) => this.loop(t));
  }
}

export const simType = {
  tapPick: true,
  inUse: (o, app) => !!app.sims.state.get(o.id)?.on || app.sims.using === o.id,
  prepare: (o) => ({ bounds: { x0: o.x - 2, y0: o.y - 2, x1: o.x + o.w + 2, y1: o.y + o.h + 2 } }),
  render(ctx, o, c, app) {
    const s = SIMS[o.kind];
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.w / W, o.w / W);
    const H = s?.H || 300;
    ctx.beginPath(); ctx.roundRect(0, 0, W, H, 10); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = '#b9c0ca'; ctx.lineWidth = 1.2; ctx.stroke(); ctx.clip();
    if (!s) { ctx.fillStyle = '#5b626c'; ctx.font = `15px ${FONT}`; ctx.fillText('This simulation needs a newer ChalkLab. Press Update.', 20, 40); ctx.restore(); return; }
    const r = app.sims.rt(o); r.cover = app.covers?.mode;
    s.draw(ctx, paramsOf(o), r.t, !app.printing, r);
    if (!s.still && !app.printing) for (const [k, x] of BTN) {
      const y = btnY(s); ctx.beginPath(); ctx.arc(x, y, BR, 0, Math.PI * 2); ctx.fillStyle = k === 'play' ? '#1f5bd8' : '#eef1f5'; ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath();
      if (k === 'reset') { ctx.strokeStyle = '#1d1d1f'; ctx.lineWidth = 2; ctx.arc(x, y, 6.5, -0.6, 4.4); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + 9.5, y - 8); ctx.lineTo(x + 9, y - 0.5); ctx.lineTo(x + 2.5, y - 3.5); ctx.closePath(); ctx.fillStyle = '#1d1d1f'; ctx.fill(); } else if (r.on) { ctx.fillRect(x - 5.5, y - 6.5, 4, 13); ctx.fillRect(x + 1.5, y - 6.5, 4, 13); } else { ctx.moveTo(x - 4.5, y - 7.5); ctx.lineTo(x + 8, y); ctx.lineTo(x - 4.5, y + 7.5); ctx.fill(); }
    }
    ctx.restore();
  },
  hitTest: (o, x, y, r) => inBox(o, x, y, r),
  ready: (o) => SIMS[o.kind]?.ready?.(),
  ownPaper: true,
  zIndex: () => 0, erasable: false,
  translate: (o, dx, dy) => ({ x: o.x + dx, y: o.y + dy }),
  scale: scaleBox,
  controls(o, app) {
    const s = SIMS[o.kind], p = paramsOf(o);
    if (!s) return { title: 'Simulation', rows: [] };
    const rows = (s.controls ? s.controls(p, app.sims.rt(o)) : s.rows).map((r) => (r.k in p && r.value === undefined ? { ...r, value: p[r.k] } : r));
    return { title: s.label, rows: [...(app.replay ? [{ type: 'acts', k: 'draw', list: [['draw', 'Draw it step by step']] }] : []), ...(s.still ? [] : [{ type: 'acts', k: 'run', list: [['play', app.sims.rt(o).on ? 'Pause' : 'Play'], ['reset', 'Reset']] }]), ...rows] };
  },
  control(o, k, v) {
    const s = SIMS[o.kind], p = paramsOf(o), r = (s.controls ? s.controls(p, {}) : s.rows).find((q) => q.k === k);
    if (!r) return null;
    const val = r.type === 'range' ? Math.min(r.max, Math.max(r.min, v)) : v;
    return { params: { ...p, [k]: val, ...s.fix?.({ ...p, [k]: val }, k) } };
  },
  action(o, act, app) {
    if (act === 'play') app.sims.play(o, !app.sims.rt(o).on);
    if (act === 'reset') app.sims.reset(o);
    if (act === 'draw') app.replay.draw([o.id]);
    if (act.startsWith('do:')) { const more = SIMS[o.kind].act(app.sims.rt(o), paramsOf(o), act.slice(3)); if (more && typeof more === 'object') app.updateObjects([{ id: o.id, patch: { params: { ...paramsOf(o), ...more } } }]); app.invalidate('objects'); app.sims.wake(); app.bus.emit('ui'); }
    if (act.startsWith('set:')) { // "set:g=9.8" or "set:A2=A" (another control's value)
      const p = paramsOf(o), n = { ...p };
      for (const q of act.slice(4).split(',')) { const [k, v] = q.split('='); n[k] = v in p ? p[v] : typeof p[k] === 'boolean' ? v === '1' : +v; }
      app.updateObjects([{ id: o.id, patch: { params: n } }]);
    }
  },
};

export function insertSims(app, group, list, icons) {
  for (const [kind, s] of Object.entries(list)) app.inserts.push({
    id: 'sim:' + kind, group, kit: s.kit, label: s.label, hint: s.hint, icon: icons[kind],
    make: () => ({ type: 'sim', kind, x: 0, y: 0, w: W, h: s.H, params: { ...s.params, ...s.fresh?.() } }),
    run: () => { const v = app.view.visible(), w = Math.round(Math.min(W, (v.x1 - v.x0) * 0.76)); app.place({ type: 'sim', kind, x: 0, y: 0, w, h: Math.round((w * s.H) / W), params: { ...s.params, ...s.fresh?.() } }); },
  });
}
const i = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export default {
  id: 'sims',
  install(app) {
    app.sims = new Sims(app); useApp(app);
    app.registerType('sim', simType);
    insertSims(app, 'Physics simulations', { ...PHYSICS, ...FIELDS }, {
      collision: i('<rect x="2" y="8" width="7" height="7" rx="1"/><rect x="15" y="8" width="7" height="7" rx="1"/><path d="M2 19h20M10.500 6l1.500 2 1.500-2M12 3v2"/>'), circle: i('<circle cx="12" cy="12" r="8.500"/><path d="M12 12l6-6"/><circle cx="18" cy="6" r="2"/>'), efield: i('<circle cx="6" cy="12" r="2.500"/><circle cx="18" cy="12" r="2.500"/><path d="M8.500 12h7M7.500 10c2-5 7-5 9 0M7.500 14c2 5 7 5 9 0"/>'),
      bfield: i('<path d="M5 4v8a7 7 0 0 0 14 0V4h-4v8a3 3 0 0 1-6 0V4zM5 8h4M15 8h4"/>'), bforce: i('<path d="M2 18h6c7 0 10-4 10-12M15 8.500l3-3 3 3M4 5l3 3M7 5L4 8M10 5l3 3M13 5l-3 3"/>'),
      projectile: i('<path d="M3 20h18M4 18C7 6 14 4 19 15"/><circle cx="19.500" cy="16.500" r="1.600"/>'), optics: i('<path d="M12 3c3.500 5 3.500 13 0 18-3.500-5-3.500-13 0-18zM2 8h10l9 8M2 8l19 8"/>'),
      pendulum: i('<path d="M5 3h14M12 3l5.500 13"/><circle cx="18.300" cy="18" r="2.600"/>'), spring: i('<path d="M2 5v14M2 12h2l1.500-4 2 8 2-8 2 8 1.500-4h2"/><rect x="15" y="8" width="7" height="8" rx="1"/>'), waves: i('<path d="M2 12c2.500-9 5-9 7.500 0s5 9 7.500 0c1.300-4.500 2.700-7 5-6"/>'),
    });
    app.templates.push(THERMO_LESSON);
    insertSims(app, 'Heat and engines', THERMO, {
      uenergy: i('<path d="M5 3v18h14V3M5 10h14"/><circle cx="9" cy="14" r="1.300"/><circle cx="14.500" cy="13.500" r="1.300"/><circle cx="11.500" cy="18" r="1.300"/>'), pvwork: i('<path d="M4 3v17h17M7 6c1 6 5 9 12 10M7 20V7M19 20v-4"/>'),
      isoadia: i('<path d="M4 3v17h17M7 5c2 5 6 7 13 8M7 5c1 8 5 11 13 13"/>'), carnot: i('<path d="M7 4c2 3 5 4.500 9 5.500 1 3 2.500 5.500 4 8C14 16.500 9 13 7 4z"/><path d="M3 3v18h18"/>'),
    });
  },
};
