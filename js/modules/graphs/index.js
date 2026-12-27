// Graphs: type an equation, see it on axes, move sliders for its letters.
//   'plot' type { x, y, w, h, eqs: [{ s, color }], p: { a: 1 }, v: { x0, x1, y0, y1 }, deg, marks, pt: { i, x } }
// pt is the point that can be dragged along curve i.
import { FONT } from '../../core/editor.js';
import { scaleBox, inBox } from '../../core/xform.js';
import { clamp } from '../../core/geom.js';
import { parseEquation } from './expr.js';
import { sample, zeros, contour, niceStep, degStep, show } from './curves.js';

const COLORS = ['#1f5bd8', '#d62828', '#2a9d3a', '#7b3fe4', '#c26a00', '#0f7c86'];
const VIEW = { x0: -10, x1: 10, y0: -7.5, y1: 7.5 };
const parsed = new Map();
function read(s) {
  if (!parsed.has(s)) { if (parsed.size > 500) parsed.clear(); let r; try { r = parseEquation(s); } catch (e) { r = { error: e.message }; } parsed.set(s, r); }
  return parsed.get(s);
}
const letters = (o) => [...new Set(o.eqs.flatMap((e) => read(e.s).params || []))].sort();
const env = (o) => { const e = { deg: !!o.deg, x: 0, y: 0 }; for (const k of letters(o)) e[k] = o.p?.[k] ?? 1; return e; };
const fnOf = (o, i, e = env(o)) => { const q = read(o.eqs[i]?.s || ''); return q.kind === 'y' ? (x) => { e.x = x; return q.f(e); } : null; };
const sx = (o, x) => o.x + ((x - o.v.x0) / (o.v.x1 - o.v.x0)) * o.w, sy = (o, y) => o.y + ((o.v.y1 - y) / (o.v.y1 - o.v.y0)) * o.h;
const ux = (o, px) => o.v.x0 + ((px - o.x) / o.w) * (o.v.x1 - o.v.x0);
const tidy = (v) => +v.toPrecision(10);

export const plotType = {
  tapPick: true,
  prepare(o) {
    const v = o.v, e = env(o), tall = v.y1 - v.y0, wide = v.x1 - v.x0, curves = [], spots = [], fs = [], vert = [];
    o.eqs.forEach((q, i) => {
      const r = read(q.s), path = new Path2D(), at = (x, y) => [sx(o, x) - o.x, clamp(sy(o, y) - o.y, -4 * o.h, 5 * o.h)];
      if (r.kind === 'y') {
        const f = fnOf(o, i, { ...e }); fs.push({ i, f });
        for (const run of sample(f, v.x0, v.x1, Math.min(1200, Math.round(o.w)), tall)) run.forEach(([x, y], k) => (k ? path.lineTo(...at(x, y)) : path.moveTo(...at(x, y))));
      } else if (r.kind === 'x') {
        const xs = zeros((x) => r.f({ ...e, x }), v.x0, v.x1); vert.push(...xs);
        for (const x of xs) { path.moveTo(...at(x, v.y0)); path.lineTo(...at(x, v.y1)); }
      } else if (r.kind === 'both') {
        const g = { ...e };
        for (const [a, b] of contour((x, y) => { g.x = x; g.y = y; return r.f(g); }, v, Math.min(160, Math.round(o.w / 4)), Math.min(120, Math.round(o.h / 4)))) { path.moveTo(...at(...a)); path.lineTo(...at(...b)); }
      }
      if (!r.error) curves.push({ path, color: q.color, label: q.s });
    });
    if (o.marks) {
      const add = (x, y) => { if (Number.isFinite(y) && y >= v.y0 && y <= v.y1 && x >= v.x0 && x <= v.x1 && spots.length < 40 && !spots.some((q) => Math.abs(q[0] - x) < wide / 1e4 && Math.abs(q[1] - y) < tall / 1e4)) spots.push([x, y]); };
      for (const { f } of fs) { for (const x of zeros(f, v.x0, v.x1)) add(x, 0); for (const x of vert) add(x, f(x)); }
      for (let a = 0; a < fs.length; a++) for (let b = a + 1; b < fs.length; b++) for (const x of zeros((q) => fs[a].f(q) - fs[b].f(q), v.x0, v.x1)) add(x, fs[a].f(x));
    }
    return { curves, spots, bounds: { x0: o.x - 2, y0: o.y - 2, x1: o.x + o.w + 2, y1: o.y + o.h + 2 } };
  },
  render(ctx, o, c) {
    const v = o.v, X = (x) => sx(o, x), Y = (y) => sy(o, y), trig = o.deg;
    const dx = (trig ? degStep : niceStep)(v.x1 - v.x0, o.w / 55), dy = niceStep(v.y1 - v.y0, o.h / 42);
    ctx.save();
    ctx.fillStyle = '#fff'; ctx.fillRect(o.x, o.y, o.w, o.h);
    ctx.beginPath(); ctx.rect(o.x, o.y, o.w, o.h); ctx.save(); ctx.clip();
    const grid = (sub, color) => {
      ctx.beginPath(); ctx.strokeStyle = color; ctx.lineWidth = 1;
      for (let i = Math.ceil(v.x0 / (dx / sub)); i * (dx / sub) <= v.x1; i++) { const p = X(i * (dx / sub)); ctx.moveTo(p, o.y); ctx.lineTo(p, o.y + o.h); }
      for (let i = Math.ceil(v.y0 / (dy / sub)); i * (dy / sub) <= v.y1; i++) { const p = Y(i * (dy / sub)); ctx.moveTo(o.x, p); ctx.lineTo(o.x + o.w, p); }
      ctx.stroke();
    };
    grid(2, '#f0f2f5'); grid(1, '#dfe3e9');
    const ax = clamp(X(0), o.x + 0.5, o.x + o.w - 0.5), ay = clamp(Y(0), o.y + 0.5, o.y + o.h - 0.5);
    ctx.strokeStyle = '#3a3f47'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(o.x, ay); ctx.lineTo(o.x + o.w, ay); ctx.moveTo(ax, o.y); ctx.lineTo(ax, o.y + o.h); ctx.stroke();
    ctx.lineWidth = 2.6; ctx.lineJoin = ctx.lineCap = 'round';
    ctx.translate(o.x, o.y); for (const q of c.curves) { ctx.strokeStyle = q.color; ctx.stroke(q.path); } ctx.translate(-o.x, -o.y);
    // numbers, on a little white so curves do not cross them out
    ctx.font = `13px ${FONT}`; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.fillStyle = '#4b525c';
    const word = (t, x, y) => { ctx.strokeText(t, x, y); ctx.fillText(t, x, y); };
    const low = ay > o.y + o.h - 20, right = ax < o.x + 34, dg = (s) => Math.max(0, Math.min(8, -Math.floor(Math.log10(s) + 1e-9) + 1));
    ctx.textAlign = 'center'; ctx.textBaseline = low ? 'bottom' : 'top';
    for (let i = Math.ceil(v.x0 / dx); i * dx <= v.x1; i++) { const p = X(i * dx); if (i && p > o.x + 14 && p < o.x + o.w - 14) word(show(i * dx, dg(dx)) + (trig ? '°' : ''), p, ay + (low ? -4 : 5)); }
    ctx.textAlign = right ? 'left' : 'right'; ctx.textBaseline = 'middle';
    for (let i = Math.ceil(v.y0 / dy); i * dy <= v.y1; i++) { const p = Y(i * dy); if (i && p > o.y + 10 && p < o.y + o.h - 10) word(show(i * dy, dg(dy)), ax + (right ? 6 : -6), p); }
    // roots and crossings
    const dot = (x, y, r, fill, line) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = line; ctx.lineWidth = 2; ctx.stroke(); };
    const tags = [], tag = (x, y, t, color) => {
      ctx.font = `600 13px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      const w = ctx.measureText(t).width + 12, box = (dx, dy) => [clamp(x + dx, o.x + 2, Math.max(o.x + 2, o.x + o.w - w - 2)), clamp(y + dy, o.y + 2, o.y + o.h - 22)];
      const free = [[8, -24], [-w - 8, -24], [8, 6], [-w - 8, 6], [8, -46], [-w - 8, -46]].map((q) => box(...q)).find(([p, q]) => !tags.some((g) => p < g[0] + g[2] && p + w > g[0] && q < g[1] + 21 && q + 21 > g[1]));
      if (!free) return; // no room: the dot alone
      const [bx, by] = free; tags.push([bx, by, w]);
      ctx.globalAlpha = 0.92; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(bx, by, w, 20, 6); ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.stroke(); ctx.fillStyle = color; ctx.fillText(t, bx + 6, by + 10.5);
    };
    const pair = (x, y) => `(${show(x, 2)}, ${show(y, 2)})`;
    for (const [x, y] of c.spots) dot(X(x), Y(y), 4, '#fff', '#1d1d1f');
    if (c.spots.length <= 8) for (const [x, y] of c.spots) tag(X(x), Y(y), pair(x, y), '#1d1d1f');
    const f = o.pt && fnOf(o, o.pt.i), y = f?.(o.pt.x);
    if (f && Number.isFinite(y)) {
      const col = o.eqs[o.pt.i].color, px = X(o.pt.x), py = clamp(Y(y), o.y, o.y + o.h);
      ctx.setLineDash([4, 4]); ctx.strokeStyle = col; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(px, ay); ctx.lineTo(px, py); ctx.lineTo(ax, py); ctx.stroke(); ctx.setLineDash([]);
      dot(px, py, 7, col, '#fff'); tag(px + 3, py - 3, pair(o.pt.x, y), col);
    }
    // what each curve is
    ctx.font = `600 14px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const e = env(o), vals = letters(o).map((k) => `${k} = ${show(e[k], 2)}`).join('   ');
    [...c.curves.map((q) => [q.label, q.color]), ...(vals ? [[vals, '#4b525c']] : [])].slice(0, 9).forEach(([t, col], i) => {
      const w = Math.min(ctx.measureText(t).width + 14, o.w - 16), by = o.y + 8 + i * 25;
      if (by + 22 > o.y + o.h) return;
      ctx.globalAlpha = 0.9; ctx.fillStyle = '#fff'; ctx.fillRect(o.x + 8, by, w, 22); ctx.globalAlpha = 1; ctx.fillStyle = col; ctx.fillText(t, o.x + 15, by + 11.5, o.w - 30);
    });
    ctx.restore();
    ctx.strokeStyle = '#b9c0ca'; ctx.lineWidth = 1; ctx.strokeRect(o.x, o.y, o.w, o.h);
    ctx.restore();
  },
  hitTest: (o, x, y, r) => inBox(o, x, y, r),
  zIndex: () => 0, // ink over a graph always shows
  erasable: false,
  translate: (o, dx, dy) => ({ x: o.x + dx, y: o.y + dy }),
  // wider shows more of the graph, not a stretched one
  scale(o, fx, fy, ax, ay) {
    const b = scaleBox(o, fx, fy, ax, ay), v = o.v, cx = (v.x0 + v.x1) / 2, cy = (v.y0 + v.y1) / 2, kx = b.w / o.w / Math.sqrt(fx * fy), ky = b.h / o.h / Math.sqrt(fx * fy);
    return Math.abs(fx - fy) < 1e-6 ? b : { ...b, v: { x0: tidy(cx + (v.x0 - cx) * kx), x1: tidy(cx + (v.x1 - cx) * kx), y0: tidy(cy + (v.y0 - cy) * ky), y1: tidy(cy + (v.y1 - cy) * ky) } };
  },
  freeScale: () => true,
  controls(o) {
    const e = env(o), v = o.v, trig = o.eqs.some((q) => read(q.s).trig);
    return { title: 'Graph', rows: [
      ...o.eqs.map((q, i) => ({ type: 'text', k: 'eq' + i, label: `Equation ${i + 1}`, value: q.s, color: q.color, placeholder: 'y = 2x + 1', error: read(q.s).error, remove: o.eqs.length > 1 ? 'del' + i : '' })),
      ...(o.eqs.length < COLORS.length ? [{ type: 'acts', k: 'a1', list: [['add', '+ Another equation']] }] : []),
      ...letters(o).map((k) => ({ type: 'range', k: 'p:' + k, label: k, value: e[k], min: Math.min(-5, Math.floor(e[k])), max: Math.max(5, Math.ceil(e[k])), step: 0.1 })),
      { type: 'check', k: 'marks', label: 'Mark roots and crossings', value: o.marks },
      { type: 'check', k: 'pt', label: 'Point to drag along a curve', value: !!o.pt },
      ...(trig || o.deg ? [{ type: 'check', k: 'deg', label: 'Angles in degrees', value: o.deg }] : []),
      { type: 'pair', k: 'vx', label: 'x from', value: [v.x0, v.x1] }, { type: 'pair', k: 'vy', label: 'y from', value: [v.y0, v.y1] },
      { type: 'acts', k: 'a2', list: [['in', 'Zoom in'], ['out', 'Zoom out'], ['fit', 'Same scale']] },
      { type: 'html', k: 'tip', html: 'Letters such as a, b, m, c become sliders. Powers: x^2. Also √, sin, ln, |x|, x² + y² = 25.' },
    ] };
  },
  control(o, k, val) {
    if (k.startsWith('eq')) { const i = +k.slice(2); return o.eqs[i] ? { eqs: o.eqs.map((q, j) => (j === i ? { ...q, s: String(val).slice(0, 200) } : q)) } : null; }
    if (k.startsWith('p:')) return { p: { ...o.p, [k.slice(2)]: clamp(val, -1e6, 1e6) } };
    if (k === 'marks') return { marks: val };
    if (k === 'pt') { const i = o.eqs.findIndex((q) => read(q.s).kind === 'y'); return { pt: val && i >= 0 ? startPoint(o, i) : null }; }
    if (k === 'deg') { const small = o.v.x1 - o.v.x0 < 60; return { deg: val, pt: null, v: val && small ? { ...o.v, x0: -360, x1: 360, y0: -3, y1: 3 } : !val && !small ? { ...VIEW } : o.v }; }
    if (k === 'vx' || k === 'vy') { const [a, b] = val, ax = k[1]; return b - a > 1e-9 && Math.abs(a) < 1e9 && Math.abs(b) < 1e9 ? { v: { ...o.v, [ax + 0]: a, [ax + 1]: b } } : null; }
    return null;
  },
  action(o, act, app) {
    const v = o.v, set = (patch) => app.updateObjects([{ id: o.id, patch }]);
    if (act === 'add') {
      set({ eqs: [...o.eqs, { s: '', color: COLORS.find((c) => !o.eqs.some((q) => q.color === c)) }] });
      setTimeout(() => app.inspector.el.querySelector(`[data-k=eq${o.eqs.length - 1}]`)?.focus(), 20);
    }
    if (act.startsWith('del')) { const i = +act.slice(3); set({ eqs: o.eqs.filter((_, j) => j !== i), pt: null }); }
    if (act === 'in' || act === 'out') { const f = act === 'in' ? 0.5 : 2, cx = (v.x0 + v.x1) / 2, cy = (v.y0 + v.y1) / 2, q = (c, a) => tidy(c + (a - c) * f); set({ v: { x0: q(cx, v.x0), x1: q(cx, v.x1), y0: q(cy, v.y0), y1: q(cy, v.y1) } }); }
    if (act === 'fit') { const cy = (v.y0 + v.y1) / 2, half = ((v.x1 - v.x0) * o.h) / o.w / 2; set({ v: { ...v, y0: tidy(cy - half), y1: tidy(cy + half) } }); }
  },
  edit(o, app) { app.inspector.el.querySelector('[data-k=eq0]')?.focus(); },
};
function startPoint(o, i) {
  const f = fnOf(o, i);
  for (const t of [0.6, 0.5, 0.7, 0.4, 0.8, 0.3, 0.9, 0.2, 0.1]) { const x = +(o.v.x0 + (o.v.x1 - o.v.x0) * t).toPrecision(3), y = f(x); if (y >= o.v.y0 && y <= o.v.y1) return { i, x }; }
  return { i, x: +((o.v.x0 + o.v.x1) / 2).toPrecision(3) };
}

// Dragging the point works with any tool. It catches on round numbers.
class PointDrag {
  constructor(app) { this.app = app; this.cursor = 'grabbing'; app.grabs.push((pt) => this.take(pt)); }
  take(pt) {
    if (['eraser', 'cover'].includes(this.app.toolId)) return null;
    for (const o of [...this.app.page.objects].reverse()) {
      if (o.type !== 'plot' || !o.pt) continue;
      const f = fnOf(o, o.pt.i), y = f?.(o.pt.x);
      if (Number.isFinite(y) && Math.hypot(sx(o, o.pt.x) - pt.x, clamp(sy(o, y), o.y, o.y + o.h) - pt.y) <= 16 / this.app.view.v.zoom) { this.id = o.id; return this; }
    }
    return null;
  }
  begin() { this.app.beginEdit(this.id, ['pt']); }
  add(l) {
    const o = this.app.byId(this.id), q = l[l.length - 1];
    if (!o || !q) return;
    const span = o.v.x1 - o.v.x0, px = span / o.w, step = niceStep(span, o.w / 55) / 10;
    let x = clamp(ux(o, q.x), o.v.x0, o.v.x1); const r = Math.round(x / (step * 5)) * step * 5;
    x = Math.abs(x - r) < px * 4 ? r : Math.round(x / px) * px;
    this.app.editLive({ pt: { i: o.pt.i, x: +x.toPrecision(6) } });
  }
  end() { this.app.endEdit(); }
  cancel() { this.app.cancelEdit(); }
}

const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3v17h17"/><path d="M7 5c1.500 14 8.500 14 11 0"/></svg>';
export default {
  id: 'graphs',
  install(app) {
    app.registerType('plot', plotType);
    new PointDrag(app);
    const plot = (w, h) => ({ type: 'plot', x: 0, y: 0, w, h, eqs: [{ s: 'y = x² − 3', color: COLORS[0] }], p: {}, v: { ...VIEW }, marks: true, pt: null, deg: false });
    app.inserts.push({ id: 'plot', group: 'Maths diagrams', kit: 'maths', label: 'Graph of an equation', hint: 'Type y = ax + b and move the sliders', icon: ICON, make: () => plot(560, 420), run: () => {
      const w = Math.min(560, Math.round((app.view.visible().x1 - app.view.visible().x0) * 0.72)), h = Math.round(w * 0.75);
      app.place(plot(w, h));
      if (matchMedia('(hover: hover)').matches) setTimeout(() => { const i = app.inspector.el.querySelector('[data-k=eq0]'); i?.focus(); i?.select(); }, 30);
    } });
  },
};
