// Panels that show their working one line at a time: derivations (a diagram beside the steps) and
// numericals (a problem whose numbers can be changed). Both are simulations without a clock ('still').
//   steps: [[why, LaTeX], ...]. How many are showing is never saved, like covers.
import { text, line, SOFT, BLUE, INK, GREEN, sim, check, acts } from '../sims/simkit.js';
import { loadPicture } from '../../core/pictures.js';
import { texToSvg } from '../whiteboard/equation.js';
import { wrap } from './simkit.js';

let app = null;
export const useApp = (a) => { app = a; };
const pics = new Map(); // LaTeX -> { w, h (in em), pic, done }
function picOf(tex) {
  let e = pics.get(tex);
  if (!e) {
    if (pics.size > 600) pics.delete(pics.keys().next().value);
    pics.set(tex, e = { pic: null });
    e.done = texToSvg(tex).then((r) => { Object.assign(e, { w: r.w, h: r.h, error: r.error }); e.pic = loadPicture(app, 'steps|' + tex, 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(r.svg.replaceAll('currentColor', INK))); return e.pic.done; }).catch(() => { pics.delete(tex); });
  }
  return e;
}
const loadAll = (list) => Promise.all(list.map((s) => picOf(s[1]).done));
export const texErrors = async (list) => { await loadAll(list); return list.filter((s) => picOf(s[1]).error).map((s) => s[1]); };
function equation(c, tex, x, y, maxW, size = 18, maxH = 38) {
  const e = typeof document === 'undefined' ? null : picOf(tex);
  if (!e?.pic?.ok) { text(c, '…', x, y, { color: SOFT }); return; }
  const s = Math.min(size, maxW / e.w, maxH / e.h); c.drawImage(e.pic.img, x, y - (e.h * s) / 2, e.w * s, e.h * s);
}

const ROW = 64, EQY = 40, FOOT = 46, EYE = 13;
const shown = (r, all) => (r.cover === 'open' ? all : Math.min(r.n || 0, all));
// the next line; with `ask`, first only the reason, so the class can say what comes
function forward(p, r, all) {
  if ((r.n || 0) >= all) return false;
  if (p.ask && !r.wait) r.wait = true; else { r.wait = false; r.n = (r.n || 0) + 1; }
  return true;
}
const set = (r, n) => { r.n = n; r.wait = false; r.hid = {}; };
export function button(c, [, label, x, w], y, main, off) {
  c.beginPath(); c.roundRect(x, y, w, 28, 8); c.fillStyle = off ? '#f1f3f6' : main ? BLUE : '#e4ecfb'; c.fill();
  text(c, label, x + w / 2, y + 14.5, { size: 13, bold: true, align: 'center', color: off ? '#9aa1ab' : main ? '#fff' : BLUE });
}
// rows of steps from y0, at x, w wide
function drawSteps(c, steps, r, p, live, x, y0, w) {
  const n = shown(r, steps.length);
  steps.forEach(([why, tex], i) => {
    const y = y0 + i * ROW, last = i === steps.length - 1, asking = live && r.wait && i === n;
    if (i > n || (i === n && !asking)) return;
    if (last && !asking) { c.beginPath(); c.roundRect(x - 8, y + 1, w + 12, ROW - 4, 8); c.fillStyle = '#e8f6ea'; c.fill(); } else if (i) line(c, [[x, y - 1], [x + w, y - 1]], '#eceff3', 1);
    text(c, why, x, y + 11, { size: 13, color: last && !asking ? '#1c7a2a' : SOFT, max: w - 26 });
    if (asking || (live && r.hid?.[i])) { c.beginPath(); c.roundRect(x, y + 24, w - 30, 32, 6); c.fillStyle = '#fff3cf'; c.fill(); text(c, asking ? 'What comes next?' : 'What was here?', x + 10, y + EQY, { size: 14, color: '#7a5a00' }); } else equation(c, tex, x, y + EQY, w - 30);
    if (live && !asking) { const ex = x + w - 8, ey = y + EQY; c.beginPath(); c.ellipse(ex, ey, 8, 5, 0, 0, 7); c.strokeStyle = '#8a919b'; c.lineWidth = 1.4; c.stroke(); c.beginPath(); c.arc(ex, ey, 2, 0, 7); c.fillStyle = '#8a919b'; c.fill(); if (r.hid?.[i]) line(c, [[ex - 7, ey + 6], [ex + 7, ey - 6]], '#8a919b', 1.4); }
  });
  if (!n && live && !r.wait) text(c, 'Press Next step to begin.', x, y0 + 20, { size: 14, color: SOFT });
}
const eyeAt = (steps, r, x, y0, w, px, py) => steps.findIndex((_, i) => i < (r.n || 0) && Math.abs(px - (x + w - 8)) < EYE && Math.abs(py - (y0 + i * ROW + EQY)) < EYE);
export const press = (list, y, px, py) => (py >= y - 3 && py <= y + 31 ? list.find((b) => px >= b[2] && px <= b[2] + b[3])?.[0] : null);
export function act(k, p, r, all) {
  if (k === 'next') forward(p, r, all); else if (k === 'back') { if (r.wait) r.wait = false; else set(r, Math.max(0, (r.n || 0) - 1)); } else if (k === 'all') set(r, all); else if (k === 'none') set(r, 0);
  return true;
}
const ASK = check('ask', 'Ask the class before each step');

// ---- derivations: d = { cls, ch, title, steps, draw(c), marks: [short lines under the diagram] } ----
export function derivation(d) {
  const H = 46 + d.steps.length * ROW + FOOT, X = 216, W = 334, B = [['next', 'Next step', 216, 92], ['back', 'Back', 314, 56], ['all', 'Show all', 376, 78], ['none', 'Hide all', 460, 76]];
  return sim({
    H, still: true, label: d.title, hint: `Class ${d.cls}, step by step`, params: { ask: false }, cls: d.cls, ch: d.ch, steps: d.steps, role: 'derive',
    controls: () => [ASK, acts('steps', [['do:next', 'Next step'], ['do:back', 'Back'], ['do:all', 'Show all'], ['do:none', 'Hide all']])],
    draw(c, p, t, live, r) {
      text(c, d.title, 16, 24, { size: 18, bold: true, color: BLUE }); line(c, [[204, 46], [204, H - 12]], '#e5e7eb', 1);
      c.save(); c.translate(8, 52); d.draw(c); c.restore();
      (d.marks || []).forEach((m, i) => text(c, m, 14, 268 + i * 19, { size: 13, color: SOFT, max: 184 }));
      drawSteps(c, d.steps, r, p, live, X, 46, W);
      if (live) { const n = r.n || 0; for (const b of B) button(c, b, H - 38, b[0] === 'next', b[0] === 'next' || b[0] === 'all' ? n >= d.steps.length : !n && !r.wait); text(c, `${n} / ${d.steps.length}`, 14, H - 23, { size: 13, color: SOFT }); }
    },
    next: (p, r) => forward(p, r, d.steps.length),
    tap(p, x, y, r) {
      const k = press(B, H - 38, x, y); if (k) return act(k, p, r, d.steps.length);
      const e = eyeAt(d.steps, r, X, 46, W, x, y); if (e >= 0) { (r.hid ??= {})[e] = !r.hid[e]; return true; }
      return false;
    },
    act: (r, p, k) => { act(k, p, r, d.steps.length); },
    ready: () => loadAll(d.steps),
  });
}

// ---- numericals: q = { cls, ch, title, pick(R) -> v, ask(v) -> text, work(v) -> steps, kit?, hint?,
//   own?: { placeholder, read(text) -> v, or throws an Error with words for the teacher } } ---- `own` lets a problem be typed.
// the same seed always gives the same numbers, so a saved board and its PDF agree
export function maker(seed) { let a = (seed * 2654435761) >>> 0; const r = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; return { num: (lo, hi, step = 1) => +(lo + step * Math.floor(r() * (Math.round((hi - lo) / step) + 1))).toFixed(6), one: (l) => l[Math.floor(r() * l.length)] }; }
export function numerical(q) {
  const of = (() => { let k = null, v = null; return (seed, own = '') => { const key = own ? `${seed}|${own}` : seed; if (k !== key) { k = key; let n; try { n = own && q.own ? q.own.read(own) : null; } catch { n = null; } n ||= q.pick(maker(seed)); const t = q.ask(n).replaceAll(' = ', '\u00a0=\u00a0'), big = q.kit ? wrap(t, 530, 20) : []; v = { big: big.length > 0 && big.length < 4, ask: big.length && big.length < 4 ? big : wrap(t, 530, 15.5), steps: q.work(n) }; } return v; }; })();
  const N = of(1).steps.length, TOP = 46 + 100, H = TOP + N * ROW + FOOT, X = 20, W = 526, B = [['new', 'New numbers', 16, 112], ['next', 'Next step', 134, 92], ['back', 'Back', 232, 56], ['all', 'Show all', 294, 78], ['none', 'Hide all', 378, 76]];
  const wrong = (t) => { try { if (t) q.own.read(t); return ''; } catch (e) { return e.message; } }, mine = (p) => of(p.seed, p.own?.trim());
  const fresh = (p, r) => { const k = `${p.seed}|${p.own || ''}`; if (r.key !== k) { if (r.key !== undefined) set(r, 0); r.key = k; } }, roll = (p) => { let s; do s = 1 + Math.floor(Math.random() * 99999); while (s === p.seed); return { seed: s, ...(q.own && { own: '' }) }; };
  return sim({
    ...(q.kit && { kit: q.kit }), H, still: true, label: q.title, hint: q.hint || `Class ${q.cls}, new numbers each time`, params: { seed: 1, ask: false, ...(q.own && { own: '' }) }, cls: q.cls, ch: q.ch, of, role: 'numerical',
    controls: (p) => [acts('new', [['do:new', 'New numbers']]), ...(q.own ? [{ type: 'text', k: 'own', label: 'Or type your own', placeholder: `Or type your own: ${q.own.placeholder}`, error: wrong(p.own?.trim()) }] : []), ASK, acts('steps', [['do:next', 'Next step'], ['do:back', 'Back'], ['do:all', 'Show all'], ['do:none', 'Hide all']])],
    draw(c, p, t, live, r) {
      fresh(p, r); const v = mine(p), n = r.n || 0;
      text(c, q.title, 16, 24, { size: 18, bold: true, color: BLUE }); if (!q.kit || q.rough) text(c, 'Worked out in full, shown to 3 figures', 544, 26, { size: 11.5, color: SOFT, align: 'right' });
      c.beginPath(); c.roundRect(12, 44, 536, 92, 8); c.fillStyle = '#eef4ff'; c.fill();
      v.ask.forEach((l, i) => text(c, l, 22, (v.big ? 64 : 60) + i * (v.big ? 26 : 20), { size: v.big ? 20 : 15.5, max: 516 }));
      drawSteps(c, v.steps, r, p, live, X, TOP, W);
      if (live) { for (const b of B) button(c, b, H - 38, b[0] === 'next', b[0] === 'new' ? false : b[0] === 'next' || b[0] === 'all' ? n >= N : !n && !r.wait); text(c, `${n} / ${N}`, 544, H - 23, { size: 13, color: SOFT, align: 'right' }); }
    },
    next: (p, r) => { fresh(p, r); return forward(p, r, N); },
    tap(p, x, y, r) {
      fresh(p, r); const k = press(B, H - 38, x, y); if (k === 'new') return roll(p); if (k) return act(k, p, r, N);
      const e = eyeAt(mine(p).steps, r, X, TOP, W, x, y); if (e >= 0) { (r.hid ??= {})[e] = !r.hid[e]; return true; }
      return false;
    },
    act: (r, p, k) => { fresh(p, r); if (k === 'new') return roll(p); act(k, p, r, N); },
    ready: (p) => loadAll(of(p?.seed ?? 1, p?.own?.trim()).steps),
  });
}
