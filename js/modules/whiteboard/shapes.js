// 'shape' type: line / arrow { x1,y1,x2,y2 } and rect / ellipse { x,y,w,h,rot }. Shift constrains.
import { distToSeg } from '../../core/geom.js';
import { turn, toLocal, toWorld, boxBounds, drawTurned, scaleBox, rotateBox } from '../../core/xform.js';
import { icons } from '../../core/icons.js';
import { uuid } from '../../core/scene.js';
import { isSolid, solid, SOLID_KINDS } from './solids.js';
import { OUTLINES, INNER, wordBox, fitWords } from './outlines.js';
import { editText, wrap, measure, FONT } from '../../core/editor.js';
import { inkOn } from '../../core/ink.js';

const headLen = (w) => Math.max(10, w * 4);
// corners as fractions of the box
const STAR = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.4 : 1; return [r * Math.cos(a), r * Math.sin(a)]; }).map(([x, y]) => [(x / 0.95106 + 1) / 2, (y + 1) / 1.80902]);
const CORNERS = { rect: [[0, 0], [1, 0], [1, 1], [0, 1]], triangle: [[0.5, 0], [1, 1], [0, 1]], diamond: [[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]], parallelogram: [[0.25, 0], [1, 0], [0.75, 1], [0, 1]], star: STAR };
const hasPoints = (o) => Object.hasOwn(CORNERS, o.kind) || Object.hasOwn(OUTLINES, o.kind);
const cornersOf = (o) => (OUTLINES[o.kind] ? OUTLINES[o.kind](o.w, o.h).map(([x, y]) => [o.x + x, o.y + y]) : CORNERS[o.kind].map(([x, y]) => [o.x + x * o.w, o.y + y * o.h]));
const innerOf = (o) => (INNER[o.kind]?.(o.w, o.h) || []).map((l) => l.map(([x, y]) => [o.x + x, o.y + y]));
export const isClosed = (o) => hasPoints(o) || o.kind === 'ellipse' || isSolid(o); // can be filled
const isBox = (o) => isClosed(o) || o.kind === 'axes';
// graph axes: an L (origin bottom left) or a cross (origin in the middle), arrowheads, x and y labels
const isAxes = (o) => o.kind === 'axes';
const axesOrigin = (o) => (o.axes === 'cross' ? [o.x + o.w / 2, o.y + o.h / 2] : [o.x, o.y + o.h]);
// Boxes use w/h for size, so their line width is `sw`; lines and arrows use `w`.
const lw = (o) => (isBox(o) ? o.sw ?? 2 : o.w);
// Optional looks (missing = the original look, so older boards draw as before):
//   heads: 'end' | 'start' | 'both'   (arrows; default 'end')
//   head:  'fill' | 'open' | 'mid'    (filled triangle, open V, or arrowheads part-way along)
//   dash:  'solid' | 'dash' | 'dot'   (any shape)
//   back:  'dash' | 'none'           (3D shapes: edges behind; missing = an early cylinder, plain and unshaded)
//   text: words inside a closed shape, as large as fits
//   cx, cy: control point of a curved line or arrow (quadratic curve)
const curved = (o) => !isBox(o) && Number.isFinite(o.cx) && Number.isFinite(o.cy);
const at = (o, t) => {
  if (!curved(o)) return [o.x1 + (o.x2 - o.x1) * t, o.y1 + (o.y2 - o.y1) * t];
  const u = 1 - t;
  return [u * u * o.x1 + 2 * u * t * o.cx + t * t * o.x2, u * u * o.y1 + 2 * u * t * o.cy + t * t * o.y2];
};
// direction of travel at t (from start towards end)
const dirAt = (o, t) => {
  if (!curved(o)) return Math.atan2(o.y2 - o.y1, o.x2 - o.x1);
  const dx = 2 * (1 - t) * (o.cx - o.x1) + 2 * t * (o.x2 - o.cx), dy = 2 * (1 - t) * (o.cy - o.y1) + 2 * t * (o.y2 - o.cy);
  return Math.atan2(dy, dx);
};
export const isLine = (o) => o?.type === 'shape' && (o.kind === 'line' || o.kind === 'arrow');
export const midOf = (o) => at(o, 0.5);
// The bend that makes the line pass through P half-way along (Paint style). Close to the straight
// line it stays straight.
export function bendThrough(o, P, tol = 4) {
  const len = Math.hypot(o.x2 - o.x1, o.y2 - o.y1) || 1;
  const d = Math.abs((o.x2 - o.x1) * (o.y1 - P.y) - (o.x1 - P.x) * (o.y2 - o.y1)) / len;
  if (d <= tol) return { cx: undefined, cy: undefined };
  return { cx: 2 * P.x - (o.x1 + o.x2) / 2, cy: 2 * P.y - (o.y1 + o.y2) / 2 };
}
const polyline = (o, n = 24) => (curved(o) ? Array.from({ length: n + 1 }, (_, i) => at(o, i / n)) : [[o.x1, o.y1], [o.x2, o.y2]]);

// arrowhead with its tip at (x, y) pointing along ang
function headAt(head, x, y, ang, L, open) {
  head.moveTo(x - L * Math.cos(ang - 0.42), y - L * Math.sin(ang - 0.42));
  head.lineTo(x, y);
  head.lineTo(x - L * Math.cos(ang + 0.42), y - L * Math.sin(ang + 0.42));
  if (!open) head.closePath();
}

function build(o) {
  const path = new Path2D(), head = new Path2D();
  if (isAxes(o)) {
    const [ox, oy] = axesOrigin(o), L = headLen(lw(o)) * 0.8, cross = o.axes === 'cross';
    path.moveTo(cross ? o.x : ox, oy); path.lineTo(o.x + o.w, oy);
    path.moveTo(ox, cross ? o.y + o.h : oy); path.lineTo(ox, o.y);
    headAt(head, o.x + o.w, oy, 0, L, true); headAt(head, ox, o.y, -Math.PI / 2, L, true);
    return { path, head, open: true };
  }
  if (isBox(o)) {
    if (o.kind === 'rect') path.rect(o.x, o.y, o.w, o.h);
    else if (hasPoints(o)) { cornersOf(o).forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y))); path.closePath(); innerOf(o).forEach((l) => l.forEach(([x, y], i) => (i ? head.lineTo(x, y) : head.moveTo(x, y)))); }
    else if (isSolid(o)) {
      const s = solid(o), add = (p, l) => l.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))), back = new Path2D();
      add(path, s.edge); path.closePath(); s.lines.forEach((l) => add(head, l)); s.back.forEach((l) => add(back, l));
      return { path, head, back, round: s.round, faces: s.faces.map(([l, shade]) => { const p = new Path2D(); add(p, l); p.closePath(); return [p, shade]; }), open: false };
    } else path.ellipse(o.x + o.w / 2, o.y + o.h / 2, o.w / 2, o.h / 2, 0, 0, Math.PI * 2);
    return { path, head, open: false };
  }
  const arrow = o.kind === 'arrow', style = o.head || 'fill', heads = o.heads || 'end', L = headLen(lw(o));
  const atEnd = arrow && style !== 'mid' && heads !== 'start', atStart = arrow && style !== 'mid' && heads !== 'end';
  // pull the line back under filled heads so its round end does not poke through the tip
  const len = Math.hypot(o.x2 - o.x1, o.y2 - o.y1) || 1, cut = style === 'fill' ? Math.min(0.45, (L * 0.8) / len) : 0;
  const t0 = atStart ? cut : 0, t1 = atEnd ? 1 - cut : 1;
  const [sx, sy] = curved(o) ? at(o, t0) : [o.x1 + (o.x2 - o.x1) * t0, o.y1 + (o.y2 - o.y1) * t0];
  path.moveTo(sx, sy);
  if (curved(o)) {
    // the part of the curve from t0 to t1, as its own quadratic
    const [ex, ey] = at(o, t1), mt = (t0 + t1) / 2, [mx, my] = at(o, mt);
    path.quadraticCurveTo(2 * mx - (sx + ex) / 2, 2 * my - (sy + ey) / 2, ex, ey);
  } else path.lineTo(o.x1 + (o.x2 - o.x1) * t1, o.y1 + (o.y2 - o.y1) * t1);
  if (arrow) {
    const open = style === 'open';
    if (atEnd) headAt(head, o.x2, o.y2, dirAt(o, 1), L, open);
    if (atStart) headAt(head, o.x1, o.y1, dirAt(o, 0) + Math.PI, L, open);
    if (style === 'mid') {
      // heads part-way along: one in the middle, or two pointing outwards for a double arrow
      const ml = L * 0.85, spots = heads === 'both' ? [[0.3, true], [0.7, false]] : [[0.5, heads === 'start']];
      for (const [t, back] of spots) {
        const a = dirAt(o, t) + (back ? Math.PI : 0), [x, y] = at(o, t);
        headAt(head, x + Math.cos(a) * ml * 0.45, y + Math.sin(a) * ml * 0.45, a, ml, false);
      }
    }
    return { path, head, open };
  }
  return { path, head, open: false };
}

function bounds(o) {
  const pad = lw(o) / 2 + (o.kind === 'arrow' ? headLen(lw(o)) : 0) + 1;
  if (isAxes(o)) return boxBounds(o, pad + headLen(lw(o)) + 22);
  if (isBox(o)) return boxBounds(o, pad);
  const pts = polyline(o), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return { x0: Math.min(...xs) - pad, y0: Math.min(...ys) - pad, x1: Math.max(...xs) + pad, y1: Math.max(...ys) + pad };
}

// Light from the upper left on a filled 3D shape. Drawn as it is on dark boards too (ctx.dark off).
function shade(ctx, o, c) {
  const dark = ctx.dark, k = o.fill === true ? 0.6 : 1, tone = (v) => (v > 0 ? `rgba(0,0,0,${v * k})` : `rgba(255,255,255,${-v * k})`);
  ctx.save(); ctx.dark = false;
  if (c.round) {
    const g = ctx.createLinearGradient(o.x, o.y, o.x + o.w, o.y + (o.kind === 'sphere' ? o.h : 0));
    for (const [t, v] of [[0, 0.06], [0.3, -0.35], [0.6, 0.02], [1, 0.26]]) g.addColorStop(t, tone(v));
    ctx.fillStyle = g; ctx.fill(c.path);
  }
  for (const [p, v] of c.faces) { ctx.fillStyle = tone(v); ctx.fill(p); }
  ctx.restore(); ctx.dark = dark;
}

export function renderShape(ctx, o, c) {
  ctx.save();
  const w = lw(o);
  ctx.strokeStyle = o.color; ctx.fillStyle = o.color; ctx.lineWidth = w;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (o.fill && isBox(o)) {
    if (typeof o.fill === 'string') { ctx.fillStyle = o.fill; ctx.fill(c.path); ctx.fillStyle = o.color; } // paint fill
    else { ctx.globalAlpha = 0.18; ctx.fill(c.path); ctx.globalAlpha = 1; }
    if (isSolid(o) && o.back) shade(ctx, o, c);
  }
  if (c.back && o.back === 'dash') { // edges behind: thinner and dashed
    ctx.save(); ctx.lineWidth = Math.max(1, w * 0.6); ctx.globalAlpha = 0.65; ctx.setLineDash([w + 3, w + 4]); ctx.stroke(c.back); ctx.restore();
  }
  if (o.dash === 'dash') ctx.setLineDash([w * 3 + 4, w * 2 + 5]);
  else if (o.dash === 'dot') ctx.setLineDash([0.01, w * 2 + 4]);
  ctx.stroke(c.path);
  if (isSolid(o) || INNER[o.kind]) ctx.stroke(c.head);
  ctx.setLineDash([]);
  if (c.words) {
    const { b, size, lines, lh } = c.words, cy = b.y + b.h / 2;
    ctx.fillStyle = typeof o.fill === 'string' ? inkOn(o.fill) : o.color; ctx.font = `${size}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    lines.forEach((l, i) => ctx.fillText(l, b.x + b.w / 2, cy + (i - (lines.length - 1) / 2) * size * lh));
  }
  if (isAxes(o)) {
    ctx.stroke(c.head);
    const [ox, oy] = axesOrigin(o), fs = Math.max(14, w * 6);
    ctx.font = `italic ${fs}px "Times New Roman", serif`; ctx.textBaseline = 'middle';
    ctx.textAlign = 'left'; ctx.fillText('x', o.x + o.w + 8, oy);
    ctx.textAlign = 'center'; ctx.fillText('y', ox, o.y - fs * 0.9);
    ctx.textAlign = 'right'; ctx.textBaseline = 'top'; ctx.font = `${fs * 0.85}px "Times New Roman", serif`; ctx.fillText('O', ox - 5, oy + 4);
  }
  if (o.kind === 'arrow') { if (c.open) ctx.stroke(c.head); else { ctx.fill(c.head); ctx.lineWidth = Math.min(w, 2); ctx.stroke(c.head); } }
  ctx.restore();
}

// a closed shape's edge as short straight pieces [x1, y1, x2, y2] (not turned)
const ring = (p) => p.map((q, i) => [...q, ...p[(i + 1) % p.length]]);
const arcOf = (cx, cy, rx, ry, a, b, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const t = a + ((b - a) * i) / n; return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)]; });
function edgeOf(o) {
  if (hasPoints(o)) return cornersOf(o);
  return isSolid(o) ? solid(o).edge : arcOf(o.x + o.w / 2, o.y + o.h / 2, o.w / 2, o.h / 2, 0, Math.PI * 2, 48);
}
function outline(o) {
  const l = ring(edgeOf(o));
  for (const p of isSolid(o) ? solid(o).lines : innerOf(o)) p.slice(1).forEach((q, i) => l.push([...p[i], ...q]));
  return l;
}
function insideShape(o, x, y) {
  let c = false;
  for (const [a, b, d, e] of ring(edgeOf(o))) if ((b > y) !== (e > y) && x < ((d - a) * (y - b)) / (e - b) + a) c = !c;
  return c;
}

export const shapeType = {
  cuttable: true,
  below: (o) => (isClosed(o) ? 20 : 0), // room for the arrow dot (arrows.js)
  cursorAt: (o, pt, app) => (app.joinDot?.(pt) ? 'pointer' : null),
  edit(o, app) { // words inside
    if (!isClosed(o)) return;
    const b = wordBox(o), { size } = fitWords(o.text || 'Ag', b, wrap, measure);
    editText(app, { ...b, text: o.text || '', size, center: true, color: typeof o.fill === 'string' ? inkOn(o.fill) : o.color, bg: typeof o.fill === 'string' ? o.fill : '#ffffff',
      onCommit: (t) => { const now = app.byId(o.id); t = t.trim(); if (now && t !== (now.text || '')) app.updateObjects([{ id: o.id, patch: { text: t || undefined } }]); } });
  },
  weight: (o) => ({ k: isLine(o) ? 'w' : 'sw', list: [1.5, 3, 4.5, 6, 10] }),
  inArea(o, x, y) { return !!o.fill && isClosed(o) && insideShape(o, ...toLocal(o, x, y)); }, // on its paint
  prepare(o) { const b = o.text && isClosed(o) && wordBox(o); return { ...build(o), bounds: bounds(o), words: b ? { b, ...fitWords(o.text, b, wrap, measure) } : null }; },
  render(ctx, o, c) { if (isBox(o)) drawTurned(ctx, o, () => renderShape(ctx, o, c)); else renderShape(ctx, o, c); },
  zIndex: (o) => (isBox(o) && typeof o.fill === 'string' ? 0 : 1), // a paint-filled box sits under the ink
  hitTest(o, x, y, r, app, mode) {
    const tol = r + lw(o) / 2 + 2;
    if (isBox(o)) [x, y] = toLocal(o, x, y);
    if (!isBox(o)) {
      const pts = polyline(o);
      for (let i = 0; i < pts.length - 1; i++) if (distToSeg(x, y, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]) <= tol) return true;
      return false;
    }
    if (isAxes(o)) {
      const [ox, oy] = axesOrigin(o), cross = o.axes === 'cross';
      if (mode === 'select' && x >= o.x && x <= o.x + o.w && y >= o.y && y <= o.y + o.h && !cross) return distToSeg(x, y, ox, oy, o.x + o.w, oy) <= tol * 3 || distToSeg(x, y, ox, oy, ox, o.y) <= tol * 3;
      return Math.min(distToSeg(x, y, cross ? o.x : ox, oy, o.x + o.w, oy), distToSeg(x, y, ox, cross ? o.y + o.h : oy, ox, o.y)) <= tol;
    }
    if (mode === 'select' && insideShape(o, x, y)) return true;
    if (mode === 'erase' && o.text && app) { const { b, size, lines, lh } = app.prep(o).words, m = b.x + b.w / 2, hw = Math.max(...lines.map((l) => measure(l, size))) / 2, hh = (lines.length * size * lh) / 2; if (Math.abs(x - m) <= hw + r && Math.abs(y - b.y - b.h / 2) <= hh + r) return true; }
    return outline(o).some(([a, b, c, d]) => distToSeg(x, y, a, b, c, d) <= tol);
  },
  translate(o, dx, dy) {
    if (isBox(o)) return { x: o.x + dx, y: o.y + dy };
    const m = { x1: o.x1 + dx, y1: o.y1 + dy, x2: o.x2 + dx, y2: o.y2 + dy };
    if (curved(o)) { m.cx = o.cx + dx; m.cy = o.cy + dy; }
    return m;
  },
  freeScale: (o) => isBox(o) && !o.rot,
  scale(o, fx, fy, ax, ay) {
    if (isBox(o)) return scaleBox(o, fx, fy, ax, ay);
    const X = (x) => ax + (x - ax) * fx, Y = (y) => ay + (y - ay) * fy;
    const m = { x1: X(o.x1), y1: Y(o.y1), x2: X(o.x2), y2: Y(o.y2) };
    if (curved(o)) { m.cx = X(o.cx); m.cy = Y(o.cy); }
    return m;
  },
  rotate(o, ang, cx, cy) {
    if (isBox(o)) return rotateBox(o, ang, cx, cy);
    const [x1, y1] = turn(o.x1, o.y1, cx, cy, ang), [x2, y2] = turn(o.x2, o.y2, cx, cy, ang), m = { x1, y1, x2, y2 };
    if (curved(o)) [m.cx, m.cy] = turn(o.cx, o.cy, cx, cy, ang);
    return m;
  },
  ports(o) {
    if (!isBox(o) || isAxes(o)) return [];
    const cx = o.x + o.w / 2, cy = o.y + o.h / 2;
    return [
      { name: 'n', x: cx, y: o.y, kind: 'side' }, { name: 'e', x: o.x + o.w, y: cy, kind: 'side' },
      { name: 's', x: cx, y: o.y + o.h, kind: 'side' }, { name: 'w', x: o.x, y: cy, kind: 'side' },
    ].map((p) => { const [x, y] = toWorld(o, p.x, p.y); return { ...p, x, y }; });
  },
  migrate: (o) => o,
};

export const SHAPE_KINDS = [
  { id: 'line', label: 'Line', icon: icons.line }, { id: 'arrow', label: 'Arrow', icon: icons.arrow },
  { id: 'rect', label: 'Rectangle', icon: icons.rect }, { id: 'round', label: 'Rounded box', icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.500" y="6" width="17" height="12" rx="4"/></svg>' }, { id: 'ellipse', label: 'Circle or ellipse', icon: icons.ellipse },
  ...[['triangle', 'Triangle', '<path d="M12 4.500l8.500 15h-17z"/>'], ['diamond', 'Diamond', '<path d="M12 3.500l8.500 8.500-8.500 8.500L3.500 12z"/>'],
    ['parallelogram', 'Parallelogram', '<path d="M7.500 6h13.500l-4.500 12H3z"/>'], ['star', 'Star', '<path d="M12 3.500l2.600 5.500 6 .8-4.400 4.200 1.100 6L12 17.100 6.700 20l1.100-6-4.400-4.200 6-.8z"/>'],
    ['hexagon', 'Hexagon', '<path d="M7.700 4.500h8.600l4.200 7.500-4.200 7.500H7.700L3.500 12z"/>'], ['tube', 'Cylinder lying down', '<path d="M6.500 6.500h11c1.700 0 3 2.500 3 5.500s-1.300 5.500-3 5.500h-11c-1.700 0-3-2.500-3-5.500s1.300-5.500 3-5.500z"/><path d="M17.500 6.500c-1.700 0-3 2.500-3 5.500s1.300 5.500 3 5.500"/>'],
    ['document', 'Document', '<path d="M4 5h16v12.500c-3-2-5-2-8 0s-5 2-8 0z"/>'], ['cloud', 'Cloud', '<path d="M7 18.500a4 4 0 0 1-.6-7.900 5.500 5.500 0 0 1 10.600-1.200 4.600 4.600 0 0 1 .2 9.100z"/>'],
    ['person', 'Person', '<circle cx="12" cy="8" r="4"/><path d="M4.500 20c0-4.500 3.300-7 7.500-7s7.500 2.500 7.500 7z"/>']]
    .map(([id, label, d]) => ({ id, label, icon: `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>` })),
  { id: 'table', label: 'Table', icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.500" y="4.500" width="17" height="15" rx="1.500"/><path d="M3.500 9.500h17M3.500 14.500h17M9.200 4.500v15M14.800 4.500v15"/></svg>' },
  { id: 'axes', label: 'Graph axes (x and y)', icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3v16h16M3 5l2-2 2 2M19 17l2 2-2 2"/></svg>' },
  ...SOLID_KINDS,
];

const ic = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const OPTION_ICONS = {
  'back:dash': ic('<path d="M4 9h11v11H4zM4 9l5-5h11v11l-5 5M15 9l5-5"/><path d="M9 4v11h11M9 15l-5 5" stroke-width="1.300" stroke-dasharray="1.500 2.500"/>'),
  'back:none': ic('<path d="M4 9h11v11H4zM4 9l5-5h11v11l-5 5M15 9l5-5"/>'),
  'fill:none': ic('<rect x="5" y="5" width="14" height="14" rx="2"/>'),
  'fill:light': ic('<rect x="5" y="5" width="14" height="14" rx="2" style="fill:currentColor;fill-opacity:.25"/>'),
  'fill:solid': ic('<rect x="5" y="5" width="14" height="14" rx="2" style="fill:currentColor"/>'),
  'heads:end': ic('<path d="M4 12h15M14 7l5 5-5 5"/>'),
  'heads:start': ic('<path d="M5 12h15M10 7l-5 5 5 5"/>'),
  'heads:both': ic('<path d="M5 12h14M9 8l-4 4 4 4M15 8l4 4-4 4"/>'),
  'head:fill': ic('<path d="M4 12h9"/><path d="M13 7l7 5-7 5z" fill="currentColor"/>'),
  'head:open': ic('<path d="M4 12h15M13 6l6 6-6 6"/>'),
  'head:mid': ic('<path d="M3 12h18"/><path d="M10 8l5 4-5 4z" fill="currentColor"/>'),
  'dash:solid': ic('<path d="M3 12h18"/>'),
  'dash:dash': ic('<path d="M3 12h4M10 12h4M17 12h4"/>'),
  'dash:dot': ic('<path d="M4 12h.01M8 12h.01M12 12h.01M16 12h.01M20 12h.01" stroke-width="3"/>'),
  'axes:l': ic('<path d="M5 3v16h16"/>'),
  'axes:cross': ic('<path d="M12 3v18M3 12h18"/>'),
  'bend:straight': ic('<path d="M4 18L20 6"/>'),
  'bend:curved': ic('<path d="M4 18C6 8 14 4 20 6"/>'),
};
const OPTION_LABELS = {
  'back:dash': 'Show the edges behind, dashed', 'back:none': 'Hide the edges behind',
  'fill:none': 'Outline only', 'fill:light': 'Light fill', 'fill:solid': 'Solid fill',
  'heads:end': 'Head at the end', 'heads:start': 'Head at the start', 'heads:both': 'Heads at both ends',
  'head:fill': 'Filled head', 'head:open': 'Open head', 'head:mid': 'Head in the middle (current, rays)',
  'dash:solid': 'Solid line', 'dash:dash': 'Dashed line', 'dash:dot': 'Dotted line',
  'axes:l': 'Axes as an L (origin bottom left)', 'axes:cross': 'Axes crossing (four quadrants)',
  'bend:straight': 'Straight', 'bend:curved': 'Curved: draw the line, then click or drag where it should bend',
};
export const SHAPE_DEFAULTS = { heads: 'end', head: 'fill', dash: 'solid', bend: 'straight', axes: 'l', fill: 'none', back: 'dash' };
const GROUP_LABELS = { back: 'Edges behind', fill: 'Fill', heads: 'Arrowhead', head: 'Style of head', dash: 'Line', bend: 'Bend', axes: 'Axes' };

export class ShapeTool {
  tapPicks = true; picksType = 'shape'; // a tap on a shape picks it, to change it
  constructor(app, def) { Object.assign(this, def); this.app = app; this.cursor = 'crosshair'; this.kinds = SHAPE_KINDS; }
  get st() { return this.app.style[this.id]; }
  options() {
    const st = this.st, kind = st.kind, line = kind === 'line' || kind === 'arrow';
    const groups = kind === 'axes' ? ['axes'] : [...(isClosed(st) ? ['fill'] : []), ...(isSolid(st) ? ['back'] : []), ...(kind === 'arrow' ? ['heads', 'head'] : []), 'dash', ...(line ? ['bend'] : [])];
    const values = { back: ['dash', 'none'], fill: ['none', 'light', 'solid'], heads: ['end', 'start', 'both'], head: ['fill', 'open', 'mid'], dash: ['solid', 'dash', 'dot'], bend: ['straight', 'curved'], axes: ['l', 'cross'] };
    const sets = groups.map((g) => ({ label: GROUP_LABELS[g], actions: values[g].map((v) => ({ act: g + ':' + v, label: OPTION_LABELS[g + ':' + v], icon: OPTION_ICONS[g + ':' + v], on: (st[g] || SHAPE_DEFAULTS[g]) === v })) }));
    return { kinds: this.kinds, colors: this.colors, widths: this.widths, sets };
  }
  onAction(act) { const [g, v] = act.split(':'); this.st[g] = v; this.bendId = null; this.app.invalidate('overlay'); }
  onKind(k) { if (k === 'table') this.app.useInsert('table'); else this.st.kind = k; }
  deactivate() { this.bendId = null; }
  // Curved (Paint style): draw a straight line, then the next click or drag bends it; the line
  // passes through the pointer. After that, a drag draws a new line.
  get bendTarget() { const o = this.bendId && this.app.byId(this.bendId); return isLine(o) ? o : null; }
  begin(pt, info) {
    const t = this.bendTarget;
    if (t) {
      this.bending = t; this.app.beginEdit(t.id, ['cx', 'cy']);
      this.app.editLive(bendThrough(t, pt, 4 / this.app.view.v.zoom));
      return;
    }
    this.bendId = null;
    this.a = pt; this.b = pt; this.shift = info.shift;
    this.app.setLive((ctx) => { const o = this.obj(); if (o) renderShape(ctx, o, build(o)); });
  }
  obj() {
    if (!this.a) return null;
    const st = this.st, kind = st.kind, a = this.a, b = this.b;
    if (kind === 'line' || kind === 'arrow') {
      let x2 = b.x, y2 = b.y;
      if (this.shift) {
        const ang = Math.round(Math.atan2(y2 - a.y, x2 - a.x) / (Math.PI / 4)) * (Math.PI / 4), len = Math.hypot(x2 - a.x, y2 - a.y);
        x2 = a.x + Math.cos(ang) * len; y2 = a.y + Math.sin(ang) * len;
      }
      const o = { type: 'shape', kind, x1: a.x, y1: a.y, x2, y2, color: st.color, w: st.w };
      if (kind === 'arrow') {
        if ((st.heads || 'end') !== 'end') o.heads = st.heads;
        if ((st.head || 'fill') !== 'fill') o.head = st.head;
      }
      if (st.dash && st.dash !== 'solid') o.dash = st.dash;
      return o;
    }
    let dw = b.x - a.x, dh = b.y - a.y;
    if (this.shift) { const m = Math.max(Math.abs(dw), Math.abs(dh)); dw = Math.sign(dw || 1) * m; dh = Math.sign(dh || 1) * m; }
    // boxes keep the stroke width in `sw` (w/h are the size)
    const box = { type: 'shape', kind, x: Math.min(a.x, a.x + dw), y: Math.min(a.y, a.y + dh), w: Math.abs(dw), h: Math.abs(dh), rot: 0, color: st.color, sw: st.w };
    if (kind === 'axes') { if (st.axes === 'cross') box.axes = 'cross'; return box; }
    if (st.dash && st.dash !== 'solid') box.dash = st.dash;
    if (isSolid(st)) box.back = st.back || 'dash';
    if (st.fill === 'light') box.fill = true; else if (st.fill === 'solid') box.fill = st.color;
    return box;
  }
  add(list) {
    const q = list[list.length - 1];
    if (!q) return;
    if (this.bending) { this.app.editLive(bendThrough(this.bending, q, 4 / this.app.view.v.zoom)); return; }
    this.b = q; this.shift = !!q.shift;
    this.app.invalidate('live');
  }
  end() {
    if (this.bending) { this.bending = null; this.bendId = null; this.app.endEdit(); this.app.invalidate('overlay'); return; }
    const o = this.obj(), z = this.app.view.v.zoom;
    this.a = null; this.app.setLive(null);
    if (!o) return;
    const size = o.x1 !== undefined ? Math.hypot(o.x2 - o.x1, o.y2 - o.y1) : Math.max(o.w, o.h);
    if (size * z < 4) return;
    o.id = uuid();
    this.app.exec({ op: 'add', page: this.app.page.id, obj: o });
    if (isLine(o) && this.st.bend === 'curved') {
      this.bendId = o.id;
      if (!this.app._bendHinted) { this.app._bendHinted = true; this.app.toast('Now click or drag where the line should bend.', 4000); }
      this.app.invalidate('overlay');
    }
  }
  cancel() {
    if (this.bending) { this.bending = null; this.app.cancelEdit(); return; }
    this.a = null; this.app.setLive(null);
  }
  // while a line waits for its bend: its ends are marked and a dashed guide shows the middle
  drawOverlay(ctx) {
    const o = this.bending ? null : this.bendTarget;
    if (!o) return;
    const v = this.app.view, p = [v.toScreen(o.x1, o.y1), v.toScreen(o.x2, o.y2)], m = midOf(o), ms = v.toScreen(m[0], m[1]);
    ctx.save();
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1f5bd8'; ctx.lineWidth = 2;
    for (const q of p) { ctx.beginPath(); ctx.arc(q.sx, q.sy, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(ms.sx, ms.sy, 9, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
}
