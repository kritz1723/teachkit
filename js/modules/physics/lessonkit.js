// Ready-made lessons written as short lists. Text wraps and pages lay themselves out.
//   note lines: '# heading'   '$ equation'   '- small grey text'   anything else is a paragraph
import { uuid } from '../../core/scene.js';
import { SIMS } from '../sims/index.js';
import { EQ } from './eqsizes.js';
const INK = '#1d1d1f', SOFT = '#6b7480', BLUE = '#1f5bd8', LINE = '#9aa4b2', LH = 1.25;
const text = (t, x, y, size = 20, color = INK) => ({ id: uuid(), type: 'text', x, y, text: t, size, color });
const box = (x, y, w, h, fill) => ({ id: uuid(), type: 'shape', kind: 'rect', x, y, w, h, rot: 0, color: LINE, sw: 2, fill });
const cover = (x, y, w, h) => ({ id: uuid(), type: 'cover', x, y, w, h, color: '#d9dee6' });
export function wrap(t, w, size) { // near enough: letters are about half as wide as they are tall
  const max = w / (size * 0.51), out = [];
  for (const part of t.replace(/(\d) (?=[A-Za-zµΩ°])/g, '$1\u00a0').replace(/ × 10(?=[⁻⁰¹²³⁴⁵⁶⁷⁸⁹])/g, '\u00a0×\u00a010').split('\n')) { // a number stays with its unit
    let l = ''; for (const q of part.split(' ')) { if (l && (l + ' ' + q).length > max) { out.push(l); l = q; } else l = l ? l + ' ' + q : q; } out.push(l); }
  return out;
}
export const seen = new Set(); // equations used, for measuring them (tools/eqsizes)
function eq(tex, x, y, w, size) { seen.add(tex); const [ew, eh] = EQ[tex] || [10, 1.6], s = Math.min(size, w / ew); return { id: uuid(), type: 'equation', x, y, w: +(ew * s).toFixed(2), h: +(eh * s).toFixed(2), tex, size: s, color: INK }; }
export function flow(list, x, y, w) {
  const out = [];
  for (const l of list) {
    if (l.startsWith('$ ')) { const o = eq(l.slice(2), x, y + 2, w, 29); out.push(o); y += o.h + 16; continue; }
    const [size, color, t] = l.startsWith('# ') ? [23, BLUE, l.slice(2)] : l.startsWith('- ') ? [17, SOFT, l.slice(2).replaceAll('\n- ', '\n')] : [20, INK, l], ls = wrap(t, w, size);
    out.push(text(ls.join('\n'), x, y, size, color)); y += ls.length * size * LH + (l.startsWith('# ') ? 8 : 12);
  }
  return { out, y };
}
// question on the left, answer under a cover on the right
function row([q, a], y, fill = '#fff8e1') {
  const isEq = a.startsWith('$ '), ql = wrap(q, 510, 20), e = isEq && eq(a.slice(2), 556, y + 14, 355, 27), al = isEq ? [] : wrap(a, 385, 20), h = Math.max(ql.length * 25, isEq ? e.h : al.length * 25) + 28;
  return { h, out: [box(0, y, 960, h, fill), text(ql.join('\n'), 16, y + 14), isEq ? { ...e, color: '#1c7a2a' } : text(al.join('\n'), 556, y + 14, 20, '#1c7a2a'), cover(544, y + 6, 410, h - 12)] };
}
const rows = (list, y) => { const out = []; for (const r of list) { const q = row(r, y); out.push(...q.out); y += q.h + 12; } return out; };
const page = (title, tip, objects) => ({ bg: 'plain', objects: [text(title, 0, 0, 40, BLUE), text(tip, 0, 54, 20, SOFT), ...objects] });

// first page: what we will learn, words to know, a warm-up
export const start = (title, tip, goals, words, ask) => () => {
  const a = flow(goals.map((g, i) => `${i + 1}.  ${g}`), 16, 152, 440), b = flow(words, 508, 152, 440), h = Math.max(a.y, b.y) - 100 + 6;
  return page(title, tip, [box(0, 100, 468, h, '#eef4ff'), text('Today', 16, 112, 22, SOFT), ...a.out, box(492, 100, 468, h, '#e8f6ea'), text('Words and symbols', 508, 112, 22, SOFT), ...b.out, ...rows([ask], 100 + h + 24)]);
};
// a simulation with notes beside it and a question under it
export const show = (title, tip, kind, params, notes, ...asks) => () => {
  const H = SIMS[kind]?.H || 372, f = flow(notes, 590, 102, 370), y = Math.max(100 + H, f.y - 8) + 22;
  return page(title, tip, [{ id: uuid(), type: 'sim', kind, x: 0, y: 100, w: 560, h: H, params }, ...f.out, ...rows(asks, y)]);
};
// one derivation or numerical, larger, on a page of its own
export const boards = (title, tip, kind, s) => page(title, tip, [{ id: uuid(), type: 'sim', kind, x: 0, y: 96, w: 840, h: Math.round((840 * s.H) / 560), params: { ...s.params, ...s.fresh?.() } }]);
// two columns of notes, then questions
export const read = (title, tip, left, right, ...asks) => () => { const a = flow(left, 0, 104, 450), b = flow(right, 500, 104, 450); return page(title, tip, [...a.out, ...b.out, ...rows(asks, Math.max(a.y, b.y) + 12)]); };
// a problem with one covered step after another
export const worked = (title, problem, steps) => () => { const f = flow([problem], 16, 116, 920), h = f.y - 100 + 4; return page(title, 'Uncover one step at a time', [box(0, 100, 960, h, '#eef4ff'), ...f.out, ...rows(steps, 100 + h + 16)]); };
export const practise = (list, title = 'Your turn') => () => page(title, 'Try each one on paper first, then uncover', rows(list, 100));
export const recap = (left, right) => () => page('What to remember', 'Cover a formula and ask the class for it', [...flow(left, 0, 104, 450).out, ...flow(right, 500, 104, 450).out]);

export const lesson = (cls, ch, title, pages) => ({ id: `lesson-${cls}-${ch}`, kit: 'physics', plan: true, ready: true, cls, ch, title: `${title}, Class ${cls}`, short: title, about: `Chapter ${ch} · ${pages.length} pages`, build: () => pages.map((p) => p()) });
