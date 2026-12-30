// Tool wheel: the tools round the pen tip. Right mouse button, the pen's side button (Settings), or Q.
// Press, slide to a tool and let go; or let go in the middle and tap one.
import { icons } from '../../core/icons.js';
import { MAGIC_ICON } from '../whiteboard/laser.js';

const R = 74, FAV = 124, HOLE = 26;
// n places round a circle from the top, clockwise -> [[x, y]]
export const ring = (n, r, from = -90, span = 360) => Array.from({ length: n }, (_, i) => { const a = ((from + (span * i) / (span === 360 ? n : Math.max(1, n - 1))) * Math.PI) / 180; return [Math.round(r * Math.cos(a)), Math.round(r * Math.sin(a))]; });
// which place a pointer at (x, y) from the centre means: the nearest one, none in the middle
export function aim(places, x, y) {
  if (Math.hypot(x, y) < HOLE) return -1;
  let best = -1, d = 44;
  places.forEach(([px, py], i) => { const q = Math.hypot(px - x, py - y); if (q < d) { d = q; best = i; } });
  return best;
}
const ITEMS = [['pen', 'Pen'], ['highlighter', 'Highlighter'], ['eraser', 'Eraser'], ['text', 'Text'], ['select', 'Select'], ['laser', 'Laser'], ['magic', 'Magic ink'], ['undo', 'Undo']];

export function installWheel(app) {
  let el = null, off = null, shut = -1e9;
  const close = () => { if (el) shut = performance.now(); off?.(); el?.remove(); el = off = null; };
  // Windows opens the browser's menu when the button is let go: by then the wheel, or whatever was
  // behind it, is under the pointer. Keep it away there and on the board's own bars; typing boxes keep it.
  addEventListener('contextmenu', (e) => {
    const t = e.target;
    if (el || performance.now() - shut < 600 || (t.closest?.('#wheel, #rail, #opts, #pager') && !t.closest('input, textarea'))) e.preventDefault();
  }, true);
  const run = (k) => {
    close();
    if (k === 'undo') app.undo();
    else if (k.startsWith('fav')) app.pens.use(+k.slice(3));
    else if (k === 'laser' || k === 'magic') { app.style.laser.kind = k === 'magic' ? 'magic' : 'dot'; app.setTool('laser'); } else app.setTool(k);
  };
  const now = () => (app.toolId === 'laser' && app.style.laser.kind === 'magic' ? 'magic' : app.toolId);
  // held: the button that opened it is still down, so letting go over a tool picks it
  app.openWheel = (x, y, held = false) => {
    close();
    const favs = app.pens.list, m = (favs.length ? FAV : R) + 28;
    x = Math.max(m, Math.min(innerWidth - m, x)); y = Math.max(m, Math.min(innerHeight - m, y));
    const inner = ring(ITEMS.length, R), outer = favs.length > 1 ? ring(favs.length, FAV, -90 - 17 * (favs.length - 1), 34 * (favs.length - 1)) : favs.length ? [[0, -FAV]] : [], places = [...inner, ...outer];
    const keys = [...ITEMS.map((i) => i[0]), ...favs.map((_, i) => 'fav' + i)], at = ([a, b]) => `left:${a}px;top:${b}px`;
    el = Object.assign(document.createElement('div'), { id: 'wheel' }); el.setAttribute('role', 'menu'); el.setAttribute('aria-label', 'Tool wheel'); el.style.left = x + 'px'; el.style.top = y + 'px';
    el.innerHTML = `<div class="wh-d"></div>${ITEMS.map(([k, l], i) => `<button role="menuitem" class="btn${now() === k ? ' on' : ''}" data-w="${k}" style="${at(inner[i])}" title="${l}" aria-label="${l}">${k === 'magic' ? MAGIC_ICON : icons[k]}</button>`).join('')}${favs.map((p, i) => `<span class="wh-f" style="${at(outer[i])}">${app.pens.chip(p, i, `role="menuitem" data-w="fav${i}"`)}</span>`).join('')}<output></output>`;
    app.root.appendChild(el);
    const btn = [...el.querySelectorAll('[data-w]')], name = el.querySelector('output'); let hot = -1, far = false;
    const move = (e) => {
      const dx = e.clientX - x, dy = e.clientY - y; if (Math.hypot(dx, dy) > HOLE) far = true;
      const i = aim(places, dx, dy); if (i === hot) return;
      hot = i; btn.forEach((b, j) => b.classList.toggle('hot', j === i)); name.textContent = i < 0 ? '' : btn[i].getAttribute('aria-label');
    };
    const up = (e) => { if (!held) return; held = false; e.stopPropagation(); if (hot >= 0) run(keys[hot]); else if (far) close(); };
    const down = (e) => { if (held) return; e.preventDefault(); e.stopPropagation(); move(e); if (hot >= 0) run(keys[hot]); else close(); };
    const key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    const L = [['pointermove', move], ['pointerup', up], ['pointercancel', close], ['pointerdown', down], ['keydown', key]];
    for (const [n, f] of L) addEventListener(n, f, true); addEventListener('blur', close);
    off = () => { for (const [n, f] of L) removeEventListener(n, f, true); removeEventListener('blur', close); };
  };
  app.keys.set('q', () => { const h = app.hover, r = app.layers.rect; app.openWheel(h ? h.sx + r.left : innerWidth / 2, h ? h.sy + r.top : innerHeight / 2); });
}
