// Diagram parts: ready-drawn pieces for physics and maths diagrams, in two subject kits.
//   'part' type { x, y, w, h, kind, color, lw, label?, params?, rot? }
// Parts are drawn from their box, so stretching one keeps its line width. Double tap to label it.
import { kitIcons } from '../../core/toolicons.js';
import { boxBounds, drawTurned, scaleBox, rotateBox, toLocal, toWorld, inBox } from '../../core/xform.js';
import { editText, FONT } from '../../core/editor.js';

import { GLASSWARE, fillLiquid, LIQUIDS } from './glassware.js';

const TAU = Math.PI * 2;
// draw(p, w, h, o): p = path for lines; return { fill: Path2D } for solid bits, dash: Path2D for dashed ones
const line = (p, ...q) => { p.moveTo(q[0], q[1]); for (let i = 2; i < q.length; i += 2) p.lineTo(q[i], q[i + 1]); };
const head = (x, y, a, L = 13) => { const f = new Path2D(); f.moveTo(x, y); f.lineTo(x - L * Math.cos(a - 0.42), y - L * Math.sin(a - 0.42)); f.lineTo(x - L * Math.cos(a + 0.42), y - L * Math.sin(a + 0.42)); f.closePath(); return f; };
const hatch = (p, x0, x1, y, d = 9) => { for (let x = x0; x <= x1 - 2; x += 11) line(p, x, y, x - 7 + 7 * (d < 0), y + d); };
const axis = (w, y) => { const d = new Path2D(); d.moveTo(0, y); d.lineTo(w, y); return d; };
// a mirror's curve with hatching behind it; bulge > 0: the middle lies to the right
function mirror(p, w, h, side) {
  const c = side * w * 0.7, x0 = side > 0 ? w * 0.1 : w * 0.8, X = (t) => x0 + 4 * c * 0.6 * t * (1 - t);
  for (let i = 0; i <= 24; i++) { const t = i / 24; i ? p.lineTo(X(t), t * h) : p.moveTo(X(t), 0); }
  const n = Math.max(6, Math.round(h / 13)); // hatching always on the back (right-hand side)
  for (let i = 0; i <= n; i++) { const t = i / n; line(p, X(t), t * h, X(t) + 9, t * h - 6); }
}
export const PARTS = {
  force: { kit: 'physics', label: 'Force arrow', size: [140, 26], text: 'F', at: 'top', color: '#d62828', draw(p, w, h) { line(p, 0, h / 2, w - 8, h / 2); return { fill: head(w, h / 2, 0) }; } },
  block: { kit: 'physics', label: 'Block', size: [110, 80], text: 'm', draw(p, w, h) { p.rect(0, 0, w, h); } },
  incline: { kit: 'physics', label: 'Slope', size: [260, 140], text: 'θ', at: [0.2, 0.89], draw(p, w, h) { line(p, 0, h, w, h, w, 0, 0, h); const a = Math.atan2(h, w), r = Math.min(w, h) * 0.32; p.moveTo(r, h); p.arc(0, h, r, 0, -a, true); } },
  spring: { kit: 'physics', label: 'Spring', size: [180, 34], text: '', at: 'top', draw(p, w, h) { const n = 10, a = 14, s = (w - 2 * a) / n; p.moveTo(0, h / 2); p.lineTo(a, h / 2); for (let i = 0; i < n; i++) p.lineTo(a + s * (i + 0.5), i % 2 ? h : 0); p.lineTo(w - a, h / 2); p.lineTo(w, h / 2); } },
  pulley: { kit: 'physics', label: 'Pulley', size: [90, 130], text: '', draw(p, w, h) { const r = w * 0.4; line(p, w * 0.1, 0, w * 0.9, 0); hatch(p, w * 0.18, w * 0.9, 0, -8); line(p, w / 2, 0, w / 2, h * 0.32 + r); p.moveTo(w / 2 + r, h * 0.32 + r); p.arc(w / 2, h * 0.32 + r, r, 0, TAU); p.moveTo(w / 2 + 3, h * 0.32 + r); p.arc(w / 2, h * 0.32 + r, 3, 0, TAU); } },
  pendulum: { kit: 'physics', label: 'Pendulum', size: [130, 180], text: 'θ', at: [0.59, 0.5], draw(p, w, h) { line(p, w * 0.2, 0, w * 0.8, 0); hatch(p, w * 0.26, w * 0.8, 0, -8); const r = Math.min(13, w * 0.12), bx = w - r, by = h - r; line(p, w / 2, 0, bx, by); const f = new Path2D(); f.arc(bx, by, r, 0, TAU); const d = new Path2D(); d.moveTo(w / 2, 0); d.lineTo(w / 2, h * 0.9); return { fill: f, dash: d }; } },
  ground: { kit: 'physics', label: 'Floor or wall', size: [260, 14], text: '', draw(p, w, h) { line(p, 0, 0, w, 0); hatch(p, 8, w, 0, h - 3); } },
  convex: { kit: 'physics', label: 'Convex lens', size: [44, 200], text: '', draw(p, w, h) { p.moveTo(w / 2, 0); p.quadraticCurveTo(w * 1.5, h / 2, w / 2, h); p.quadraticCurveTo(-w * 0.5, h / 2, w / 2, 0); } },
  concave: { kit: 'physics', label: 'Concave lens', size: [50, 200], text: '', draw(p, w, h) { p.moveTo(0, 0); p.lineTo(w, 0); p.quadraticCurveTo(w * 0.25, h / 2, w, h); p.lineTo(0, h); p.quadraticCurveTo(w * 0.75, h / 2, 0, 0); } },
  mirror: { kit: 'physics', label: 'Plane mirror', size: [12, 180], text: '', draw(p, w, h) { line(p, 0, 0, 0, h); for (let y = 8; y <= h; y += 13) line(p, 0, y, w - 2, y - 8); } },
  mirrorIn: { kit: 'physics', label: 'Concave mirror', size: [50, 200], text: '', draw(p, w, h) { mirror(p, w, h, 1); } },
  mirrorOut: { kit: 'physics', label: 'Convex mirror', size: [50, 200], text: '', draw(p, w, h) { mirror(p, w, h, -1); } },
  prism: { kit: 'physics', label: 'Prism', size: [170, 147], text: '', draw(p, w, h) { line(p, w / 2, 0, w, h, 0, h); p.closePath(); } },
  ray: { kit: 'physics', label: 'Light ray', size: [200, 20], text: '', at: 'top', color: '#f08c00', draw(p, w, h) { line(p, 0, h / 2, w, h / 2); return { fill: head(w * 0.55, h / 2, 0, 14) }; } },
  opaxis: { kit: 'physics', label: 'Principal axis (F, 2F)', size: [480, 24], text: '', draw(p, w, h) { for (const t of [0.1, 0.3, 0.7, 0.9]) line(p, w * t, h / 2 - 5, w * t, h / 2 + 5); return { dash: axis(w, h / 2), texts: [['2F', 0.1], ['F', 0.3], ['F', 0.7], ['2F', 0.9]].map(([t, x]) => [t, w * x, h / 2 + 18]) }; } },

  ...GLASSWARE,

  numline: { kit: 'maths', label: 'Number line', size: [560, 24], text: '', params: { from: -5, to: 5, step: 1 },
    draw(p, w, h, o) {
      const { from, to, step } = o.params, n = Math.min(100, Math.max(1, Math.round((to - from) / step))), m = Math.min(26, w * 0.18), gap = (w - 2 * m) / n, y = h / 2, texts = [];
      const every = Math.max(1, Math.ceil(34 / gap)); // no crowding: label every 2nd, 5th… mark
      line(p, 0, y, w, y); line(p, 10, y - 6, 0, y, 10, y + 6); line(p, w - 10, y - 6, w, y, w - 10, y + 6);
      for (let i = 0; i <= n; i++) { const x = m + gap * i; line(p, x, y - 7, x, y + 7); if (i % every === 0) texts.push([String(+(from + i * step).toFixed(6)).replace('-', '−'), x, y + 20]); }
      return { texts };
    } },
  triangle: { kit: 'maths', label: 'Triangle', size: [200, 160], text: '', corners: [['A', 0.35, 0, 0, -12], ['B', 0, 1, -8, 12], ['C', 1, 1, 8, 12]], draw(p, w, h) { line(p, w * 0.35, 0, w, h, 0, h); p.closePath(); } },
  right: { kit: 'maths', label: 'Right triangle', size: [200, 150], text: '', corners: [['A', 0, 0, 0, -12], ['B', 0, 1, -8, 12], ['C', 1, 1, 8, 12]], draw(p, w, h) { line(p, 0, 0, w, h, 0, h); p.closePath(); line(p, 0, h - 16, 16, h - 16, 16, h); } },
  parallelogram: { kit: 'maths', label: 'Parallelogram', size: [220, 120], text: '', draw(p, w, h) { line(p, w * 0.22, 0, w, 0, w * 0.78, h, 0, h); p.closePath(); } },
  trapezium: { kit: 'maths', label: 'Trapezium', size: [220, 120], text: '', draw(p, w, h) { line(p, w * 0.2, 0, w * 0.75, 0, w, h, 0, h); p.closePath(); } },
  hexagon: { kit: 'maths', label: 'Hexagon', size: [160, 139], text: '', draw(p, w, h) { line(p, w / 4, 0, w * 0.75, 0, w, h / 2, w * 0.75, h, w / 4, h, 0, h / 2); p.closePath(); } },
  angle: { kit: 'maths', label: 'Angle', size: [170, 120], text: 'θ', at: [0.36, 0.8], draw(p, w, h) { line(p, w * 0.85, 0, 0, h, w, h); const r = Math.min(w, h) * 0.35; p.moveTo(r, h); p.arc(0, h, r, 0, -Math.atan2(h, w * 0.85), true); } },
  radius: { kit: 'maths', label: 'Circle and radius', size: [170, 170], text: 'r', at: [0.74, 0.43], draw(p, w, h) { p.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, TAU); line(p, w / 2, h / 2, w, h / 2); const f = new Path2D(); f.arc(w / 2, h / 2, 3.5, 0, TAU); return { fill: f }; } },
  cube: { kit: 'maths', label: 'Cuboid', size: [180, 140], text: '', draw(p, w, h) { const a = Math.min(w, h) * 0.3; p.rect(0, a, w - a, h - a); line(p, 0, a, a, 0, w, 0, w - a, a); line(p, w, 0, w, h - a, w - a, h); const d = new Path2D(); line(d, a, 0, a, h - a, w, h - a); line(d, a, h - a, 0, h); return { dash: d }; } },
  cylinder: { kit: 'maths', label: 'Cylinder', size: [120, 170], text: '', draw(p, w, h) { const e = Math.min(w * 0.17, h / 3); p.ellipse(w / 2, e, w / 2, e, 0, 0, TAU); line(p, 0, e, 0, h - e); line(p, w, e, w, h - e); p.moveTo(w, h - e); p.ellipse(w / 2, h - e, w / 2, e, 0, 0, Math.PI); const d = new Path2D(); d.ellipse(w / 2, h - e, w / 2, e, 0, Math.PI, TAU); return { dash: d }; } },
  cone: { kit: 'maths', label: 'Cone', size: [130, 170], text: '', draw(p, w, h) { const e = Math.min(w * 0.17, h / 3); line(p, 0, h - e, w / 2, 0, w, h - e); p.ellipse(w / 2, h - e, w / 2, e, 0, 0, Math.PI); const d = new Path2D(); d.ellipse(w / 2, h - e, w / 2, e, 0, Math.PI, TAU); return { dash: d }; } },
  sphere: { kit: 'maths', label: 'Sphere', size: [150, 150], text: '', draw(p, w, h) { p.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, TAU); p.moveTo(w, h / 2); p.ellipse(w / 2, h / 2, w / 2, h * 0.14, 0, 0, Math.PI); const d = new Path2D(); d.ellipse(w / 2, h / 2, w / 2, h * 0.14, 0, Math.PI, TAU); return { dash: d }; } },
};

const LS = 20; // label size
// where the label goes, in the part's own box
function labelAt(o) {
  const at = PARTS[o.kind].at;
  return at === 'top' ? [o.x + o.w / 2, o.y - 10 - Math.abs(Math.sin(o.rot || 0)) * (o.label || '').length * LS * 0.25] : // turned: room for the upright word
    Array.isArray(at) ? [o.x + o.w * at[0], o.y + o.h * at[1]] : [o.x + o.w / 2, o.y + o.h / 2];
}
let probe;
export const partType = {
  tapPick: true,
  cuttable: true,
  weight: () => ({ k: 'lw', list: [1.5, 2.5, 4, 6, 9] }),
  prepare(o) {
    const d = PARTS[o.kind], b = boxBounds(o, 3);
    if (!d) return { bounds: b };
    const path = new Path2D(), more = d.draw(path, o.w, o.h, o) || {}, names = o.kind === 'numline' || o.kind === 'opaxis' || d.corners;
    const pad = names ? 26 : d.at === 'top' && o.label ? 24 : 0;
    return { path, ...more, bounds: { x0: b.x0 - (d.corners ? 20 : 0), y0: b.y0 - (d.kit === 'physics' && /pulley|pendulum/.test(o.kind) ? 10 : 0) - (o.rot || !names || d.corners ? pad : 0), x1: b.x1 + (d.corners ? 20 : 0), y1: b.y1 + (names || o.rot ? pad : 0) } };
  },
  render(ctx, o, c) {
    const d = PARTS[o.kind];
    if (!c.path) return;
    ctx.save();
    ctx.strokeStyle = ctx.fillStyle = o.color; ctx.lineWidth = o.lw || 2.5; ctx.lineCap = ctx.lineJoin = 'round';
    drawTurned(ctx, o, () => {
      ctx.save(); ctx.translate(o.x, o.y);
      fillLiquid(ctx, o, c);
      ctx.stroke(c.path);
      if (c.fill) ctx.fill(c.fill);
      if (c.dash) { ctx.lineWidth = Math.max(1.2, (o.lw || 2.5) * 0.7); ctx.setLineDash([7, 6]); ctx.stroke(c.dash); }
      ctx.restore();
    });
    // words stay upright however the part is turned
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `italic ${LS}px "Times New Roman", serif`;
    if (o.label) ctx.fillText(o.label, ...toWorld(o, ...labelAt(o)));
    for (const [t, x, y] of c.texts || []) { ctx.font = `15px ${FONT}`; ctx.fillText(t, ...toWorld(o, o.x + x, o.y + y)); }
    for (const [t, u, v, dx, dy] of d.corners || []) { ctx.font = `italic ${LS}px "Times New Roman", serif`; ctx.fillText(t, ...toWorld(o, o.x + u * o.w + dx, o.y + v * o.h + dy)); }
    ctx.restore();
  },
  hitTest(o, x, y, r, app, mode) {
    if (mode === 'select') return inBox(o, x, y, r);
    const c = app.prep(o), [lx, ly] = toLocal(o, x, y);
    if (!c.path) return false;
    probe ||= document.createElement('canvas').getContext('2d');
    probe.lineWidth = 2 * r + (o.lw || 2.5);
    return probe.isPointInStroke(c.path, lx - o.x, ly - o.y);
  },
  translate: (o, dx, dy) => ({ x: o.x + dx, y: o.y + dy }),
  scale: scaleBox, freeScale: (o) => !o.rot, rotate: rotateBox,
  ports: () => [],
  edit(o, app) {
    if (o.kind === 'numline') { editNumberLine(o, app); return; }
    const [x, y] = toWorld(o, ...labelAt(o));
    editText(app, { x: x - 10, y: y - LS * 0.65, text: o.label || '', size: LS, color: o.color, onCommit: (t) => { t = t.trim().slice(0, 60); if (app.byId(o.id) && t !== (o.label || '')) app.updateObjects([{ id: o.id, patch: { label: t } }]); } });
  },
  // glassware: how full, and with what
  controls(o) {
    const p = o.params;
    return p?.level === undefined ? null : { title: PARTS[o.kind].label, rows: [{ type: 'range', k: 'level', label: 'How full', value: Math.round(p.level * 100), min: 0, max: 100, step: 1, unit: '%' }, { type: 'select', k: 'col', label: p.low ? 'Top layer' : 'Liquid', value: p.col, options: LIQUIDS }, ...(p.low ? [{ type: 'range', k: 'low', label: 'Bottom layer', value: Math.round(p.low * 100), min: 1, max: 100, step: 1, unit: '%' }, { type: 'select', k: 'colLow', label: 'Bottom liquid', value: p.colLow, options: LIQUIDS }] : [])] };
  },
  control: (o, k, v) => ({ params: { ...o.params, [k]: k === 'level' || k === 'low' ? Math.min(1, Math.max(0, v / 100)) : v } }),
  migrate: (o) => (PARTS[o.kind]?.params ? { ...o, params: { ...PARTS[o.kind].params, ...(o.params || {}) } } : o),
};

function editNumberLine(o, app) {
  const el = document.createElement('div');
  el.className = 'fb-back';
  el.innerHTML = `<form class="fb" role="dialog" aria-modal="true" aria-labelledby="nl-h" style="width:min(340px,100%)"><h2 id="nl-h">Number line</h2><div>
    ${[['from', 'From'], ['to', 'To'], ['step', 'Mark every']].map(([k, l]) => `<label class="row"><span>${l}</span><input type="text" inputmode="text" name="${k}" value="${o.params[k]}" style="width:110px"></label>`).join('')}</div>
    <p class="err" role="alert"></p><div class="fb-row"><button type="button" class="act" data-x>Cancel</button><button class="act primary">OK</button></div></form>`;
  document.body.appendChild(el);
  const f = el.querySelector('form'), err = el.querySelector('.err');
  el.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') el.remove(); });
  el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('[data-x]')) el.remove(); });
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const [from, to, step] = ['from', 'to', 'step'].map((k) => { const v = f.elements[k].value.trim(); return v ? Number(v.replace('−', '-')) : NaN; });
    if (![from, to, step].every(Number.isFinite)) err.textContent = 'Please use numbers.';
    else if (to <= from || step <= 0) err.textContent = '"To" must be larger than "From", and the marks above 0.';
    else if ((to - from) / step > 100) err.textContent = 'That is more than 100 marks. Use a larger step.';
    else { el.remove(); app.updateObjects([{ id: o.id, patch: { params: { from, to, step } } }]); }
  });
  f.elements.from.focus(); f.elements.from.select();
}

// Insert-panel picture: the part itself, drawn small
function thumb(kind) {
  const d = PARTS[kind], cv = document.createElement('canvas'), S = 2, W = 52, H = 34;
  cv.width = W * S; cv.height = H * S;
  const ctx = cv.getContext('2d'), k = Math.min((W - 6) / d.size[0], (H - 6) / d.size[1], 0.5), w = d.size[0] * k, h = d.size[1] * k;
  const long = kind === 'numline' || kind === 'opaxis', o = { x: (W - w) / 2, y: (H - h) / 2, w, h, kind, color: d.color || '#1d1d1f', lw: 1.6, params: long ? { from: 0, to: 4, step: 1 } : d.params };
  if (long) { o.x = 3; o.w = W - 6; o.h = 12; o.y = (H - 12) / 2; }
  ctx.scale(S, S);
  if (d.kit === 'chemistry') { ctx.translate(o.x, o.y); ctx.scale(k, k); Object.assign(o, { x: 0, y: 0, w: d.size[0], h: d.size[1], lw: 1.4 / k }); } // drawn full size, then shrunk
  const p = new Path2D(), m = d.draw(p, o.w, o.h, o) || {};
  ctx.translate(o.x, o.y); ctx.strokeStyle = ctx.fillStyle = o.color; ctx.lineWidth = o.lw; ctx.lineCap = ctx.lineJoin = 'round';
  fillLiquid(ctx, o, m); ctx.stroke(p); if (m.fill) ctx.fill(m.fill); if (m.dash) { ctx.lineWidth = 1; ctx.setLineDash([3, 3]); ctx.stroke(m.dash); }
  return `<img src="${cv.toDataURL()}" width="${W}" height="${H}" alt="">`;
}

export default {
  id: 'diagrams',
  install(app) {
    app.registerType('part', partType);
    app.registerKit({ id: 'physics', label: 'Physics', icon: kitIcons.physics, about: 'Diagram parts and simulations: forces, lenses, projectile, pendulum, waves' });
    app.registerKit({ id: 'maths', label: 'Maths', icon: kitIcons.maths, about: 'Graphs of equations, number line, triangles, angles, solids' });
    app.registerKit({ id: 'chemistry', label: 'Chemistry', icon: kitIcons.chemistry, about: 'Periodic table, balancing, molar mass, apparatus set-ups, organic structures, bonding, 3D molecules, numericals, simulations' });
    const groups = { chemistry: 'Lab equipment', physics: 'Physics diagrams', maths: 'Maths diagrams' };
    for (const [kind, d] of Object.entries(PARTS)) {
      let pic;
      app.inserts.push({
        id: 'part:' + kind, group: groups[d.kit], kit: d.kit, label: d.label,
        get icon() { return pic ||= thumb(kind); },
        run() { app.place(this.make()); },
        make: () => ({ type: 'part', kind, x: 0, y: 0, w: d.size[0], h: d.size[1], color: d.color || '#1d1d1f', lw: 2.5, ...(d.text ? { label: d.text } : {}), ...(d.params ? { params: { ...d.params } } : {}) }),
      });
    }
  },
};
