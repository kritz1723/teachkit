// The toolbar and its "More" box. Teachers choose what stays on the toolbar by pinning it: any tool, and
// anything in Insert ('ins:<id>'). The choice and its order are kept in settings (pins; null = the usual set).
import { subjects, matches, search, isLong, howMany, offKits } from './catalog.js';
import { changeBoard, kitNames } from './kits.js';

export const INS = 'ins:';
export function togglePin(pins, id) { return pins.includes(id) ? pins.filter((x) => x !== id) : [...pins, id]; }
export function movePin(pins, id, by, shown = pins) { // shown: the ones that can be seen now (others keep their place)
  const i = shown.indexOf(id), other = shown[i + by];
  if (i < 0 || !other) return pins;
  return pins.map((x) => (x === id ? other : x === other ? id : x));
}
// What is on the toolbar: Select, the pinned things that exist now, then the tool in use if it is not
// pinned (with the others of its subject, such as circuit parts and wires).
export function railItems(pins, tools, inserts, active) {
  const has = new Set(tools.map((t) => t.id)), ins = new Set(inserts.map((x) => INS + x.id)), out = ['select', ...pins.filter((id) => id !== 'select' && (has.has(id) || ins.has(id)))].filter((id, i, l) => l.indexOf(id) === i);
  const cur = tools.find((t) => t.id === active), extra = cur && !out.includes(active) ? tools.filter((t) => t.id === active || (cur.kit && t.kit === cur.kit)).map((t) => t.id).filter((id) => !out.includes(id)) : [];
  return { items: out.filter((id) => has.has(id) || ins.has(id)), extra };
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const PIN = svg('<path d="M9 3.500h6M10 3.500v6l-3 3.500v1.500h10V13l-3-3.500v-6M12 14.500V21"/>'), UP = svg('<path d="M6 14l6-6 6 6"/>'), DOWN = svg('<path d="M6 10l6 6 6-6"/>');
const NEXT = svg('<path d="M9 6l6 6-6 6"/>');
export const MORE = svg('<circle cx="5" cy="12" r="1.500" fill="currentColor"/><circle cx="12" cy="12" r="1.500" fill="currentColor"/><circle cx="19" cy="12" r="1.500" fill="currentColor"/>');

export class More {
  constructor(app, ui) {
    this.app = app; this.ui = ui;
    const el = this.el = document.createElement('section');
    el.id = 'more'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'More tools');
    app.root.appendChild(el);
    el.addEventListener('input', () => this.list());
    el.addEventListener('click', (e) => this.click(e));
    el.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') { this.show(false); ui.rail.querySelector('[data-act=more]')?.focus(); } });
    app.bus.on('escape', () => this.show(false)); app.bus.on('tool', () => this.show(false));
    app.bus.on('kits', () => { if (!el.hidden) this.list(); });
    app.board.addEventListener('pointerdown', () => this.show(false), true);
  }
  get tools() { return this.app.visibleTools.map((id) => this.app.tools.get(id)); }
  get pins() { return this.app.settings.get().pins || this.tools.filter((t) => t.pinned !== false).map((t) => t.id); }
  set pins(l) { this.app.settings.set('pins', l); this.app.bus.emit('ui'); this.list(); }
  rail() { return railItems(this.pins, this.tools, this.app.visibleInserts, this.app.toolId); }
  entry(id) {
    if (id.startsWith(INS)) { const x = this.app.inserts.find((q) => INS + q.id === id); return x && { id, label: x.label, icon: x.icon, hint: x.hint || '' }; }
    const t = this.app.tools.get(id); return t && { id, label: t.name || t.label, icon: t.icon, hint: t.about || '' };
  }

  show(on) {
    if (on === !this.el.hidden) return;
    this.el.hidden = !on;
    if (on) {
      this.ui.closePanels();
      this.el.innerHTML = '<div class="mo-top"><input type="search" class="find" placeholder="Search tools: fill, timer, pendulum…" aria-label="Search the tools" autocomplete="off"><button class="btn" data-mo="close" aria-label="Close" title="Close">' + svg('<path d="M6 6l12 12M18 6L6 18"/>') + '</button></div><p class="tip">Tap a tool to use it. Tap its pin to keep it on the toolbar.</p><button class="kits-now" data-mo="kits"><span></span><b>Change</b></button><div class="mo-list"></div>';
      this.list();
      if (matchMedia('(hover: hover)').matches) this.el.querySelector('input').focus();
    }
    this.app.bus.emit('ui');
  }
  list() {
    if (this.el.hidden) return;
    const kb = this.el.querySelector('.kits-now'); kb.hidden = !this.app.kits.length; kb.firstChild.textContent = 'Kits: ' + kitNames(this.app);
    const q = this.el.querySelector('input').value.trim(), pins = this.pins, on = this.rail().items.filter((id) => id !== 'select'), box = this.el.querySelector('.mo-list'), at = document.activeElement?.closest?.('#more [data-mo]')?.dataset;
    const row = (x, i) => {
      const p = pins.includes(x.id);
      return `<li><button class="mo-use" data-mo="use" data-id="${esc(x.id)}"><i>${x.icon}</i><span><b>${esc(x.label)}</b>${x.hint ? `<small>${esc(x.hint)}</small>` : ''}</span></button>${i == null ? '' : `<button class="btn" data-mo="up" data-id="${esc(x.id)}" aria-label="Move ${esc(x.label)} up" title="Move up"${i ? '' : ' disabled'}>${UP}</button><button class="btn" data-mo="down" data-id="${esc(x.id)}" aria-label="Move ${esc(x.label)} down" title="Move down"${i < on.length - 1 ? '' : ' disabled'}>${DOWN}</button>`}
        <button class="btn mo-pin${p ? ' on' : ''}" data-mo="pin" data-id="${esc(x.id)}" aria-pressed="${p}" aria-label="${p ? `Take ${esc(x.label)} off the toolbar` : `Pin ${esc(x.label)} to the toolbar`}" title="${p ? 'Take off the toolbar' : 'Pin to the toolbar'}">${PIN}</button></li>`;
    };
    const sec = (h, l, order) => (l.length ? `<h3>${esc(h)}</h3><ul>${l.map((x, i) => row(x, order ? i : null)).join('')}</ul>` : '');
    const offSec = (s, l) => (l.length ? `<h3>${esc(s.label)}, not on this board yet</h3><ul>${l.map((x) => `<li><button class="mo-use" data-mo="off" data-id="${esc(x.id)}"><i>${x.icon}</i><span><b>${esc(x.label)}</b><small>Tap to add the kit and use it</small></span></button></li>`).join('')}</ul>` : '');
    const tools = this.tools.filter((t) => t.id !== 'select').map((t) => this.entry(t.id)), subs = subjects(this.app), y = box.scrollTop;
    const html = q ? sec('Tools', tools.filter((x) => matches(x, 'tool', q))) + subs.map((s) => sec(s.label, search(s, q).map((x) => this.entry(INS + x.id)))).join('') + offKits(this.app).map((s) => offSec(s, search(s, q).slice(0, 12))).join('')
      : sec('On your toolbar', on.map((id) => this.entry(id)), true) + `<button class="act" data-mo="usual"${this.app.settings.get().pins ? '' : ' hidden'}>Back to the usual toolbar</button>`
        + sec('More tools', tools.filter((x) => !pins.includes(x.id))) + (subs.some(isLong) ? `<h3>Subjects</h3><ul>${subs.filter(isLong).map((s) => `<li><button class="mo-use mo-sub" data-mo="sub" data-id="${esc(s.id)}"><i>${this.app.kits.find((k) => k.id === s.id)?.icon || ''}</i><span><b>${esc(s.label)}</b><small>${esc(howMany(s))}</small></span>${NEXT}</button></li>`).join('')}</ul>` : '') + subs.filter((s) => !isLong(s)).map((s) => sec(s.label, s.items.filter((x) => !pins.includes(INS + x.id)).map((x) => this.entry(INS + x.id)))).join('');
    box.innerHTML = html || '<p class="tip">Nothing found. Try another word.</p>';
    box.scrollTop = q ? 0 : y;
    if (at?.id) box.querySelector(`[data-mo="${at.mo}"][data-id="${CSS.escape(at.id)}"]`)?.focus({ preventScroll: at.mo === 'pin' }); // keep the keyboard's place
  }
  click(e) {
    const b = e.target.closest('[data-mo]'); if (!b) return;
    const { mo, id } = b.dataset;
    if (mo === 'close') this.show(false);
    else if (mo === 'kits') changeBoard(this.app);
    else if (mo === 'sub') { this.show(false); this.ui.showInsert(true, id); }
    else if (mo === 'off') { this.show(false); this.app.useOff(id); }
    else if (mo === 'use') { this.show(false); this.use(id); }
    else if (mo === 'pin') this.pins = togglePin(this.pins, id);
    else if (mo === 'usual') this.pins = null;
    else this.pins = movePin(this.pins, id, mo === 'up' ? -1 : 1, this.rail().items.filter((x) => x !== 'select'));
  }
  use(id) { if (id.startsWith(INS)) this.app.useInsert(id.slice(INS.length)); else this.app.setTool(id); }
}
