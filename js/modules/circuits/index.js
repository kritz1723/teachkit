// Circuits module: symbol, wire and junction types; place-symbol and wire tools; value editor;
// rotate/flip; "Check circuit" (netlist). Wires attach to terminals and stay attached when parts move.
import { kitIcons } from '../../core/toolicons.js';
import { icons } from '../../core/icons.js';
import { uuid } from '../../core/scene.js';
import { distToSeg } from '../../core/geom.js';
import { FONT } from '../../core/editor.js';
import { DEFS, boxOf, defaultParams, toWorld, toLocal, symbolPorts, iconSVG } from './symbols.js';
import { parseValue, formatValue } from './units.js';
import { extractNetlist } from './netlist.js';
import { Simulator } from './sim.js';
import { setResistorStyle } from './symbols.js';
import { SAMPLES } from './samples.js';
import { openReader } from './recognise.js';

const INK = '#1d1d1f';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const pathCache = new Map();
const path2d = (d) => { let p = pathCache.get(d); if (!p) { p = new Path2D(d); pathCache.set(d, p); } return p; };

export function valueText(o) {
  const d = DEFS[o.kind];
  return Object.entries(d.params).filter(([, p]) => p.unit).map(([k, p]) => formatValue(o.params?.[k], p.unit)).join(', ');
}

// ---------- symbol ----------
export const symbolType = {
  prepare(o) {
    const [x0, y0, x1, y1] = boxOf(o.kind);
    const cs = [toWorld(o, x0, y0), toWorld(o, x1, y1)];
    const b = { x0: Math.min(cs[0].x, cs[1].x), y0: Math.min(cs[0].y, cs[1].y), x1: Math.max(cs[0].x, cs[1].x), y1: Math.max(cs[0].y, cs[1].y) };
    const vertical = (o.rot || 0) % 180 !== 0;
    const lab = vertical ? { x: b.x1 + 8, y: o.y, align: 'left' } : { x: o.x, y: b.y0 - 6, align: 'center' };
    return { bounds: { x0: b.x0 - 2, y0: b.y0 - (vertical ? 2 : 34), x1: b.x1 + (vertical ? 80 : 2), y1: b.y1 + 2 }, lab, vertical };
  },
  render(ctx, o, c, app) {
    const d = DEFS[o.kind];
    if (!d) return;
    app.sim?.decorateBefore?.(ctx, o);
    ctx.save();
    ctx.translate(o.x, o.y); ctx.rotate(((o.rot || 0) * Math.PI) / 180); if (o.flip) ctx.scale(-1, 1);
    ctx.strokeStyle = INK; ctx.fillStyle = INK; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const p of d.paths(o.params || {})) {
      if (p.fill) ctx.fill(path2d(p.d));
      else { ctx.lineWidth = p.w || 2; ctx.stroke(path2d(p.d)); }
    }
    ctx.restore();
    ctx.fillStyle = INK;
    if (d.letter) { ctx.font = `600 17px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(d.letter, o.x, o.y + 1); }
    if (o.kind !== 'ground') {
      const v = valueText(o), l = c.lab;
      ctx.font = `14px ${FONT}`; ctx.textAlign = l.align; ctx.fillStyle = '#41464d';
      if (c.vertical) { ctx.textBaseline = 'bottom'; ctx.fillText(o.label || '', l.x, l.y - 1); ctx.textBaseline = 'top'; if (v) ctx.fillText(v, l.x, l.y + 1); }
      else { ctx.textBaseline = 'bottom'; ctx.fillText([o.label, v].filter(Boolean).join('  '), l.x, l.y); }
    }
    ctx.textAlign = 'start';
    app.sim?.decorateAfter?.(ctx, o);
  },
  hitTest(o, x, y, r) {
    const [x0, y0, x1, y1] = boxOf(o.kind), l = toLocal(o, x, y);
    return l.x >= x0 - r && l.x <= x1 + r && l.y >= y0 - r && l.y <= y1 + r;
  },
  translate: (o, dx, dy) => ({ x: o.x + dx, y: o.y + dy }),
  snap: (o) => ({ x: o.x, y: o.y }),
  ports: (o) => symbolPorts(o),
  edit: (o, app) => openEditor(o, app),
  erasable: false,
  migrate: (o) => ({ rot: 0, flip: false, label: '', ...o, params: { ...defaultParams(o.kind), ...(o.params || {}) } }),
};

// ---------- wire: { pts:[[x,y]...], from?, to?, hv } routed as an L between its ends ----------
export function route(a, b, hv) {
  if (Math.abs(a.x - b.x) < 0.01 || Math.abs(a.y - b.y) < 0.01) return [[a.x, a.y], [b.x, b.y]];
  const c = hv === 'v' ? [a.x, b.y] : [b.x, a.y];
  return [[a.x, a.y], c, [b.x, b.y]];
}
export function wireEnds(o, app) {
  const p = o.pts, f = app.portPos(o.from), t = app.portPos(o.to);
  return { a: f || { x: p[0][0], y: p[0][1] }, b: t || { x: p[p.length - 1][0], y: p[p.length - 1][1] }, fa: !!f, fb: !!t };
}
const segDist = (pts, x, y) => {
  let d = Infinity;
  for (let i = 0; i < pts.length - 1; i++) d = Math.min(d, distToSeg(x, y, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]));
  return d;
};
export const wireType = {
  volatile: true,
  lowHit: true,
  prepare(o, app) {
    const e = wireEnds(o, app), pts = route(e.a, e.b, o.hv);
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    return { pts, ...e, bounds: { x0: Math.min(...xs) - 4, y0: Math.min(...ys) - 4, x1: Math.max(...xs) + 4, y1: Math.max(...ys) + 4 } };
  },
  render(ctx, o, c, app) {
    ctx.save();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath(); c.pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.lineWidth = 1.5; // loose ends: small open circles
    for (const [p, on] of [[c.a, c.fa], [c.b, c.fb]]) if (!on) { ctx.beginPath(); ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    ctx.restore();
    app.sim?.decorateWire?.(ctx, o, c);
  },
  hitTest(o, x, y, r, app) { return segDist(wireType.prepare(o, app).pts, x, y) <= r + 3; },
  translate: (o, dx, dy) => ({ pts: o.pts.map(([x, y]) => [x + dx, y + dy]) }),
  // a part this wire is attached to was deleted: keep the wire, let go of that end
  onDeleted(o, ids, app) {
    const lf = o.from && ids.has(o.from.id), lt = o.to && ids.has(o.to.id);
    if (!lf && !lt) return null;
    const e = wireEnds(o, app);
    return { from: lf ? null : o.from, to: lt ? null : o.to, pts: route(e.a, e.b, o.hv) };
  },
  erasable: false,
  migrate: (o) => ({ hv: 'h', from: null, to: null, ...o }),
};

// ---------- junction ----------
export const junctionType = {
  prepare: (o) => ({ bounds: { x0: o.x - 6, y0: o.y - 6, x1: o.x + 6, y1: o.y + 6 } }),
  // Drawn as a dot only where three or more wires meet; a plain bend shows nothing.
  render(ctx, o, c, app) {
    const n = app.page.objects.reduce((k, w) => k + (w.type === 'wire' && (w.from?.id === o.id) + (w.to?.id === o.id)), 0);
    if (n < 3) return;
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(o.x, o.y, 4.5, 0, Math.PI * 2); ctx.fill();
  },
  hitTest: (o, x, y, r) => Math.hypot(x - o.x, y - o.y) <= r + 6,
  translate: (o, dx, dy) => ({ x: o.x + dx, y: o.y + dy }),
  snap: (o) => ({ x: o.x, y: o.y }),
  ports: (o) => [{ name: 'j', x: o.x, y: o.y, kind: 'terminal' }],
  erasable: false,
  migrate: (o) => o,
};

// Split wire w at point p (on its path): w -> w1 + junction + w2, same shape.
function splitWire(app, w, p) {
  const e = wireEnds(w, app), J = { id: uuid(), type: 'junction', x: p.x, y: p.y }, jr = { id: J.id, port: 'j' };
  const w1 = { id: uuid(), type: 'wire', hv: w.hv, from: w.from || null, to: jr, pts: route(e.a, p, w.hv) };
  const w2 = { id: uuid(), type: 'wire', hv: w.hv, from: jr, to: w.to || null, pts: route(p, e.b, w.hv) };
  const pid = app.page.id;
  return { ref: jr, cmds: [{ op: 'remove', page: pid, obj: w, index: app.page.objects.indexOf(w) },
    { op: 'add', page: pid, obj: J }, { op: 'add', page: pid, obj: w1 }, { op: 'add', page: pid, obj: w2 }] };
}

function nextLabel(app, kind) {
  const pre = DEFS[kind].prefix;
  if (!pre) return '';
  const used = new Set(app.page.objects.filter((o) => o.type === 'symbol').map((o) => o.label));
  let i = 1;
  while (used.has(pre + i)) i++;
  return pre + i;
}

const SYMBOL_ORDER = ['cell', 'battery', 'switch', 'bulb', 'resistor', 'capacitor', 'inductor', 'diode', 'ammeter', 'voltmeter', 'ac', 'ground'];

// ---------- tools ----------
class SymbolTool {
  constructor(app, def) {
    Object.assign(this, def); this.app = app; this.cursor = 'none';
    this.kinds = SYMBOL_ORDER.map((k) => ({ id: k, label: DEFS[k].name, icon: iconSVG(k) }));
  }
  get st() { return this.app.style[this.id]; }
  options() { return { kinds: this.kinds, kind: this.st.kind, actions: circuitActions(this.app) }; }
  onAction(act) { runCircuitAction(this.app, act); }
  ghost(pt) { const g = this.app.page.grid || 20; return { type: 'symbol', kind: this.st.kind, x: Math.round(pt.x / g) * g, y: Math.round(pt.y / g) * g, rot: this.st.rot, flip: false, label: '', params: defaultParams(this.st.kind) }; }
  begin(pt) { this.pt = pt; }
  add(list) { this.pt = list[list.length - 1] || this.pt; }
  end() {
    const a = this.app, o = this.ghost(this.pt);
    o.id = uuid(); o.label = nextLabel(a, o.kind);
    a.exec({ op: 'add', page: a.page.id, obj: o });
  }
  cancel() {}
  hoverMove() { this.app.invalidate('overlay'); }
  drawOverlay(ctx, app) { // translucent preview of the part under the pointer
    const h = app.hover;
    if (!h) return;
    const v = app.page.view, o = this.ghost(app.view.toWorld(h.sx, h.sy));
    ctx.save(); ctx.globalAlpha = 0.45;
    ctx.transform(v.zoom, 0, 0, v.zoom, -v.x * v.zoom, -v.y * v.zoom);
    symbolType.render(ctx, o, symbolType.prepare(o), { ...app, sim: null });
    ctx.restore();
  }
}

class WireTool {
  constructor(app, def) { Object.assign(this, def); this.app = app; this.cursor = 'crosshair'; }
  options() { return { actions: circuitActions(this.app), hint: this.app.page.objects.some((o) => o.type === 'symbol') ? null : 'Place parts first, then drag wires between their ends.' }; }
  onAction(act) { runCircuitAction(this.app, act); }
  // Where a wire end lands: a terminal or junction, the middle of another wire, or a grid point.
  pick(pt) {
    const a = this.app, z = a.view.v.zoom, g = a.page.grid || 20;
    const port = a.findPort(pt.x, pt.y, 14 / z, 'terminal');
    if (port) return { x: port.x, y: port.y, ref: { id: port.id, port: port.port } };
    const w = a.objectAt(pt.x, pt.y, 8 / z, 'select', (o) => o.type === 'wire');
    if (w) {
      const e = wireEnds(w, a), tol = 12 / z;
      // a loose end of a wire: join there instead of splitting
      if (!e.fa && Math.hypot(e.a.x - pt.x, e.a.y - pt.y) <= tol) return { x: e.a.x, y: e.a.y, wireEnd: { wire: w, end: 'from' } };
      if (!e.fb && Math.hypot(e.b.x - pt.x, e.b.y - pt.y) <= tol) return { x: e.b.x, y: e.b.y, wireEnd: { wire: w, end: 'to' } };
      const pts = wireType.prepare(w, a).pts;
      let best = null, bd = Infinity;
      for (let i = 0; i < pts.length - 1; i++) { // nearest point on the wire, on the grid where possible
        const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
        const horiz = Math.abs(y1 - y2) < 0.01;
        const q = horiz ? { x: Math.min(Math.max(Math.round(pt.x / g) * g, Math.min(x1, x2)), Math.max(x1, x2)), y: y1 }
          : { x: x1, y: Math.min(Math.max(Math.round(pt.y / g) * g, Math.min(y1, y2)), Math.max(y1, y2)) };
        const d = Math.hypot(q.x - pt.x, q.y - pt.y);
        if (d < bd) { bd = d; best = q; }
      }
      if (best) return { ...best, wire: w };
    }
    return { x: Math.round(pt.x / g) * g, y: Math.round(pt.y / g) * g };
  }
  begin(pt) {
    this.a = this.pick(pt); this.b = this.a; this.hv = null;
    this.app.setLive((ctx) => {
      ctx.save(); ctx.strokeStyle = '#1f5bd8'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round';
      const r = route(this.a, this.b, this.hv || 'h');
      ctx.beginPath(); r.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke(); ctx.restore();
    });
  }
  add(list) {
    if (!this.a) return;
    const q = list[list.length - 1];
    if (!q) return;
    this.b = this.pick(q);
    if (!this.hv && Math.hypot(q.x - this.a.x, q.y - this.a.y) > 8 / this.app.view.v.zoom) this.hv = Math.abs(q.x - this.a.x) >= Math.abs(q.y - this.a.y) ? 'h' : 'v';
    this.app.invalidate('live', 'overlay');
  }
  hoverMove(pt) { this.hoverPt = this.pick(pt); this.app.invalidate('overlay'); }
  drawOverlay(ctx, app) {
    const t = this.a ? this.b : this.hoverPt;
    if (!t) return;
    const s = app.view.toScreen(t.x, t.y);
    const snap = t.ref || t.wire || t.wireEnd;
    ctx.beginPath(); ctx.arc(s.sx, s.sy, snap ? 7 : 3.5, 0, Math.PI * 2);
    ctx.strokeStyle = '#1f5bd8'; ctx.lineWidth = 2; ctx.fillStyle = snap ? 'rgba(31,91,216,.15)' : '#1f5bd8';
    ctx.fill(); ctx.stroke();
  }
  end() {
    const app = this.app, A = this.a, B = this.b;
    this.a = null; app.setLive(null);
    if (!A || Math.hypot(A.x - B.x, A.y - B.y) < 1) return;
    const cmds = [];
    const attach = (P, other) => {
      if (P.ref) return P.ref;
      if (P.wireEnd) {
        if (P.wireEnd.ref) return P.wireEnd.ref; // both ends on the same loose end
        const J = { id: uuid(), type: 'junction', x: P.x, y: P.y }, jr = { id: J.id, port: 'j' }, w = P.wireEnd.wire, k = P.wireEnd.end;
        cmds.push({ op: 'add', page: app.page.id, obj: J }, { op: 'update', page: app.page.id, id: w.id, before: { [k]: w[k] ?? null }, after: { [k]: jr } });
        P.wireEnd.ref = jr;
        return jr;
      }
      if (P.wire && P.wire !== other?.split) { const s = splitWire(app, P.wire, P); cmds.push(...s.cmds); P.split = P.wire; return s.ref; }
      return null;
    };
    const from = attach(A), to = attach(B, A);
    const hv = this.hv || 'h';
    cmds.push({ op: 'add', page: app.page.id, obj: { id: uuid(), type: 'wire', hv, from, to, pts: route(A, B, hv) } });
    app.exec(cmds.length === 1 ? cmds[0] : { op: 'batch', cmds });
  }
  cancel() { this.a = null; this.app.setLive(null); }
}

// ---------- actions shared by the circuit tools ----------
const actionHooks = []; // the simulator adds its button here
export function addCircuitAction(a) { actionHooks.push(a); }
function circuitActions(app) {
  return [{ act: 'check', label: 'Check circuit', icon: icons.check, text: 'Check' }, ...[...actionHooks].sort((a, b) => !!a.last - !!b.last).map((h) => h.button(app)).filter(Boolean)];
}
function runCircuitAction(app, act) {
  if (act === 'check') return checkCircuit(app);
  actionHooks.find((h) => h.act === act)?.run(app);
}

export function checkCircuit(app) {
  const objs = app.page.objects, n = extractNetlist(objs);
  if (!n.components.length) { app.toast('No circuit parts on this page yet. Pick a part from the circuit tool (Q).'); return n; }
  const parts = [`${n.components.length} part${n.components.length > 1 ? 's' : ''}`, `${n.nodeCount} connection point${n.nodeCount === 1 ? '' : 's'}`];
  let msg = parts.join(', ') + '. ';
  msg += n.loose.length ? `Not connected: ${n.loose.slice(0, 4).join(', ')}${n.loose.length > 4 ? '…' : ''}.` : 'Every terminal is connected.';
  if (objs.some((o) => o.type === 'stroke')) msg += ' Hand-drawn lines are not part of the circuit: use wires (W).';
  app.toast(msg, 7000);
  return n;
}

// ---------- value editor ----------
function openEditor(o, app) {
  const d = DEFS[o.kind], panel = app.root.querySelector('#editor');
  if (!d || !panel) return;
  const fields = Object.entries(d.params).map(([k, p]) => p.type === 'bool'
    ? `<label class="row"><span>${esc(p.label)}</span><input type="checkbox" data-k="${k}"${o.params?.[k] ? ' checked' : ''}></label>`
    : p.ideal
      ? `<label class="row col"><span>${esc(p.label)} <small>leave empty for ideal, or e.g. 10M, 0.5</small></span><input type="text" data-k="${k}" value="${o.params?.[k] > 0 ? esc(formatValue(o.params[k], '').trim()) : ''}" placeholder="${esc(p.ideal)}" inputmode="decimal" autocomplete="off"></label>`
      : `<label class="row col"><span>${esc(p.label)} <small>e.g. 4.7k, 220n, 1.5</small></span><input type="text" data-k="${k}" value="${esc(formatValue(o.params?.[k], '').trim())}" inputmode="decimal" autocomplete="off"></label>`).join('');
  panel.innerHTML = `<h2>${esc(d.name)}</h2>
    ${d.prefix ? `<label class="row col"><span>Label</span><input type="text" data-k="__label" value="${esc(o.label || '')}" autocomplete="off"></label>` : ''}
    ${fields || '<p class="tip">This part has no values to set.</p>'}
    <p class="err" role="alert"></p>
    <button class="close" data-do="save">Done</button>`;
  panel.hidden = false;
  const err = panel.querySelector('.err');
  const save = () => {
    const params = { ...o.params }; let label = o.label;
    for (const inp of panel.querySelectorAll('[data-k]')) {
      const k = inp.dataset.k;
      if (k === '__label') { label = inp.value.trim(); continue; }
      if (d.params[k].type === 'bool') { params[k] = inp.checked; continue; }
      if (d.params[k].ideal && !inp.value.trim()) { params[k] = 0; continue; }
      const v = parseValue(inp.value);
      if (!Number.isFinite(v) || v <= 0) { err.textContent = `${d.params[k].label}: "${inp.value}" is not a value I can read. Try 4.7k or 220n.`; inp.focus(); return; }
      params[k] = v;
    }
    panel.hidden = true; panel.innerHTML = '';
    if (app.byId(o.id)) app.updateObjects([{ id: o.id, patch: { label, params } }]);
  };
  panel.onclick = (e) => { if (e.target.closest('[data-do=save]')) save(); };
  panel.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') save(); if (e.key === 'Escape') { panel.hidden = true; } };
  setTimeout(() => panel.querySelector('input[type=text]')?.select(), 0);
}

// ---------- module ----------
export default {
  id: 'circuits',
  install(app) {
    app.registerKit({ id: 'circuits', label: 'Circuits', icon: kitIcons.circuits, about: 'Circuit parts, wires and Simulate (physics, electronics).' });
    app.sim = new Simulator(app);
    app.bus.on('kits', () => { if (!app.kitOn('circuits')) app.sim.stop(); });
    addCircuitAction({
      act: 'simulate',
      button: (a) => (a.sim.active ? { act: 'simulate', label: 'Stop simulation', icon: icons.stop, text: 'Stop', on: true } : { act: 'simulate', label: 'Simulate this circuit', icon: icons.play, text: 'Simulate' }),
      run: (a) => (a.sim.active ? a.sim.stop() : a.sim.start()),
    });
    const READ = '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><path d="M7 12h3l1-3 2 6 1-3h3"/>', drawn = (o) => o.some((x) => ['stroke', 'image', 'clip'].includes(x.type));
    const READ_ICON = icons.check.replace(/>.*<\/svg>/s, '>' + READ + '</svg>');
    addCircuitAction({ act: 'read', button: () => ({ act: 'read', label: 'Turn a drawn circuit into parts and wires', icon: READ_ICON, text: 'Read drawing' }), run: openReader });
    app.inserts.push({ kit: 'circuits', id: 'draw-circuit', group: 'Circuits', label: 'Circuit parts', hint: 'Place cells, bulbs and switches, join them with wires, press Simulate', icon: icons.circuit, run: () => app.setTool('circuit') });
    app.inserts.push({ kit: 'circuits', id: 'read-circuit', group: 'Circuits', label: 'Read drawing', hint: 'Turn a circuit you drew by hand into real parts', icon: READ_ICON, run: openReader });
    app.selectionActions.push({ act: 'read-circuit', label: 'Read as a circuit', icon: READ_ICON, when: (o) => app.kitOn('circuits') && drawn(o), run: () => openReader(app) });
    app.taps.push((pt) => app.sim.onTap(pt));
    app.bus.on('escape', () => app.sim.stop());
    app.bus.on('view', () => { if (app.sim.active && app._simPage !== app.page) app.sim.stop(); app._simPage = app.page; });
    // resistor drawing style (UK/IEC box or US zigzag), chosen in Settings
    const applyStyle = () => { setResistorStyle(app.settings.get().resistorStyle || 'box'); app.cache.clear(); app.invalidate('objects'); app.bus.emit('ui'); };
    app.extraSettings.push({ kit: 'circuits', key: 'flow', label: 'Simulation arrows show', options: [['conventional', 'Current (+ to −)'], ['electron', 'Electrons (− to +)']], onChange: () => { if (app.sim.active) app.sim.status(); app.invalidate('objects'); } });
    app.extraSettings.push({ kit: 'circuits', key: 'resistorStyle', label: 'Resistor symbol', options: [['box', 'Box (UK)'], ['zigzag', 'Zigzag (US)']], onChange: applyStyle });
    applyStyle();
    app.registerType('symbol', symbolType);
    app.registerType('wire', wireType);
    app.registerType('junction', junctionType);
    app.templates.push(...SAMPLES.map((t) => ({ ...t, kit: 'circuits' })));
    app.style.circuit = { kind: 'bulb', rot: 0 };
    app.registerTool(new SymbolTool(app, { kit: 'circuits', id: 'circuit', name: 'Circuit parts', about: 'Cell, bulb, switch, resistor: draw a circuit and run it', pinned: false, label: 'Circuit parts (R rotates)', key: 'q', icon: icons.circuit }));
    app.registerTool(new WireTool(app, { kit: 'circuits', id: 'wire', name: 'Wire', about: 'Join the ends of circuit parts', pinned: false, label: 'Wire (drag between part ends)', key: 'w', icon: icons.wire }));

    const syms = (objs) => objs.filter((o) => o.type === 'symbol');
    const rotate = (objs) => app.updateObjects(syms(objs).filter((o) => !o.locked).map((o) => ({ id: o.id, patch: { rot: ((o.rot || 0) + 90) % 360 } })));
    const flip = (objs) => app.updateObjects(syms(objs).filter((o) => !o.locked).map((o) => ({ id: o.id, patch: { flip: !o.flip } })));
    app.selectionActions.push(
      { act: 'rotate', label: 'Rotate (R)', icon: icons.rotate, when: (o) => syms(o).length > 0, run: rotate },
      { act: 'flip', label: 'Flip (F)', icon: icons.flip, when: (o) => syms(o).length > 0, run: flip },
      { act: 'edit', label: 'Edit values', icon: icons.edit, when: (o) => o.length === 1 && o[0].type === 'symbol', run: (o) => openEditor(o[0], app) },
    );
    app.keys.set('r', () => {
      if (app.toolId === 'circuit') { app.style.circuit.rot = (app.style.circuit.rot + 90) % 360; app.invalidate('overlay'); return; }
      if (!syms(app.selectedObjects()).length) return false;
      rotate(app.selectedObjects());
    });
    app.keys.set('f', () => { if (!syms(app.selectedObjects()).length) return false; flip(app.selectedObjects()); });
  },
};
