// Labelled pictures, and things to hide and reveal on a sheet.
//   labelled({ kit, label, about, parts: [[name, x, y, 'l' | 'r', fact]], picture(ctx, p, rt) })
// Which boxes are open is kept in rt.open (never saved), like covers.
import { INK, SOFT, BLUE, line, text, dot } from './draw.js';
export const MODES = [['show', 'Show'], ['quiz', 'Hide until tapped'], ['number', 'Numbers only'], ['none', 'None']];
export const isOpen = (rt, k) => (rt.cover ? rt.cover === 'open' : !!rt.open?.has(k)); // rt.cover: an export asked for all open or all closed
export const flip = (rt, k) => { rt.open ||= new Set(); if (!rt.open.delete(k)) rt.open.add(k); };
export const openNext = (rt, keys) => { const k = keys.find((q) => !rt.open?.has(q)); if (k === undefined) return false; flip(rt, k); return true; };
export const inside = ([x, y, w, h], px, py) => px >= x && px <= x + w && py >= y && py <= y + h;
export const revealRow = { type: 'acts', k: 'rv', list: [['do:next', 'Reveal next'], ['do:hide', 'Hide all again']] };
export function box(c, [x, y, w, h], { fill = '#f3f6fb', stroke = '#c9d3e4', r = 7 } = {}) { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill(); c.strokeStyle = stroke; c.lineWidth = 1.3; c.stroke(); }
export const HIDDEN = { fill: '#ffe08a', stroke: '#d9b23c' };

const BW = 136, BH = 27;
// Label boxes in two columns, in the order of what they point at, so no two lines cross.
export function layout(parts, top = 12, bottom = 306) {
  const out = [];
  for (const side of 'lr') {
    const l = parts.map((q, i) => ({ i, ty: q[2] })).filter((q) => parts[q.i][3] === side).sort((a, b) => a.ty - b.ty), gap = Math.min(40, (bottom - top - BH) / Math.max(1, l.length - 1));
    let y = -1e9; for (const q of l) q.y = y = Math.max(y + gap, q.ty - BH / 2, top);
    let max = bottom - BH; for (const q of [...l].reverse()) { q.y = Math.min(q.y, max); max = q.y - gap; }
    for (const q of l) out[q.i] = [side === 'l' ? 10 : 560 - 10 - BW, q.y, BW, BH];
  }
  return out;
}
export function labelled({ kit, label, parts, picture, about, params = {}, rows = [] }) {
  const boxes = layout(parts), keys = parts.map((_, i) => i), order = [...keys].sort((a, b) => boxes[a][0] - boxes[b][0] || boxes[a][1] - boxes[b][1]), num = order.reduce((m, k, i) => { m[k] = i + 1; return m; }, {});
  return {
    kit, label, hint: 'Tap a part to read about it, or hide the names for a quiz', H: 372, still: true, params: { mode: 'show', ...params }, parts, boxes,
    controls: (p) => [{ type: 'select', k: 'mode', label: 'Labels', options: MODES }, ...(p.mode === 'quiz' ? [revealRow] : []), ...rows, { type: 'html', k: 'tip', html: p.mode === 'none' ? 'Write your own labels with the pen.' : p.mode === 'number' ? 'Ask the class to name each number. Choose Show to check.' : p.mode === 'quiz' ? 'Tap a yellow box to show its name. The full stop key shows the next one.' : 'Tap a label to read about that part.' }],
    tap(p, x, y, rt) {
      if (p.mode === 'none' || p.mode === 'number') return false;
      let k = boxes.findIndex((b) => inside(b, x, y)); if (k < 0) k = parts.findIndex((q) => Math.hypot(q[1] - x, q[2] - y) < 13);
      if (k < 0) return false;
      if (p.mode === 'quiz') { flip(rt, k); rt.pick = rt.open.has(k) ? k : null; } else rt.pick = rt.pick === k ? null : k; return true;
    },
    next: (p, rt) => { if (p.mode !== 'quiz') return false; const k = order.find((q) => !rt.open?.has(q)); if (k === undefined) return false; flip(rt, k); rt.pick = k; return true; },
    act(rt, p, a) { if (a === 'next') this.next(p, rt); else { rt.open?.clear(); rt.pick = null; } },
    draw(c, p, t, live, rt) {
      c.save(); c.beginPath(); c.rect(0, 0, 560, 314); c.clip(); picture(c, p, rt); c.restore();
      if (p.mode !== 'none') parts.forEach(([name, x, y, side], k) => {
        const b = boxes[k], hid = p.mode === 'quiz' && !isOpen(rt, k), on = rt.pick === k && !hid, ex = side === 'l' ? b[0] + BW : b[0], ey = b[1] + BH / 2, col = on ? BLUE : INK;
        line(c, [[ex, ey], [x, y]], '#fff', on ? 5 : 3.6); line(c, [[ex, ey], [x, y]], col, on ? 2.2 : 1.3); dot(c, x, y, 3.4, col, '#fff', 1.2);
        box(c, b, hid ? HIDDEN : on ? { fill: '#e4edff', stroke: BLUE } : undefined);
        if (p.mode === 'number' || hid) { text(c, p.mode === 'number' ? num[k] : '?', p.mode === 'number' ? b[0] + 10 : b[0] + BW / 2, ey + 0.5, { size: 14, bold: true, align: p.mode === 'number' ? 'left' : 'center', color: SOFT }); if (p.mode === 'number') line(c, [[b[0] + 28, b[1] + 20], [b[0] + BW - 10, b[1] + 20]], '#b9c0ca', 1); } else text(c, name, b[0] + BW / 2, ey + 0.5, { size: 14, bold: on, align: 'center', max: BW - 12 });
      });
      line(c, [[0, 314], [560, 314]], '#e5e7eb', 1); const q = p.mode !== 'none' && p.mode !== 'number' && parts[rt.pick], left = p.mode === 'quiz' ? keys.filter((k) => !isOpen(rt, k)).length : 0;
      text(c, q ? q[0] : label, 16, 334, { bold: true, size: 15 }); text(c, q ? q[4] : left ? `${parts.length - left} of ${parts.length} showing` : about, 16, 355, { size: 13, color: SOFT, max: 530 });
    },
  };
}
