// A small panel of buttons near the button that opened it. One at a time; a press elsewhere, Esc, or
// opening it again closes it.
export function pop(app, id, { title, html, onClick, onInput, near }) {
  const old = document.getElementById('pop');
  if (old) { const same = old.dataset.id === id; old.close(); if (same) return null; }
  const el = Object.assign(document.createElement('div'), { id: 'pop', innerHTML: `<h2>${title}</h2>${html}` });
  el.dataset.id = id; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', title);
  app.root.appendChild(el);
  const outside = (e) => { if (!el.contains(e.target) && !near?.contains?.(e.target)) el.close(); };
  const off = app.bus.on('escape', () => el.close()), off2 = app.bus.on('note', () => el.close());
  el.close = () => { document.removeEventListener('pointerdown', outside, true); off(); off2(); el.remove(); };
  document.addEventListener('pointerdown', outside, true);
  const r = near?.getBoundingClientRect?.() || { left: innerWidth / 2, right: innerWidth / 2, top: 90, bottom: 90 };
  el.place = () => {
    const w = el.offsetWidth, h = el.offsetHeight;
    el.style.left = Math.max(8, Math.min(innerWidth - w - 8, (r.left + r.right) / 2 - w / 2)) + 'px';
    el.style.top = Math.max(8, r.bottom + 8 + h < innerHeight ? r.bottom + 8 : r.top - h - 8) + 'px';
  };
  el.place();
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-pop]'); if (b) onClick?.(b.dataset.pop, b, el); });
  if (onInput) el.addEventListener('input', (e) => onInput(e.target, el));
  el.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); el.close(); } });
  return el;
}
export const popBtn = (act, icon, label, { on = false, dis = false } = {}) => `<button class="pop-b${on ? ' on' : ''}" data-pop="${act}"${on ? ' aria-pressed="true"' : ''}${dis ? ' disabled' : ''}>${icon}<span>${label}</span></button>`;
