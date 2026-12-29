// Reveal mode: covers that hide an answer, a step or part of a clip until you tap them.
//   'cover' type { x, y, w, h, color }: always drawn on top.
// Which covers are open is never saved: every board opens with all of them closed, and opening one
// is not an undo step.
import { icons } from '../../core/icons.js';
import { DARK_COLORS, inkOn } from '../../core/ink.js';
import { uuid } from '../../core/scene.js';
import { scaleBox } from '../../core/xform.js';
import { FONT } from '../../core/editor.js';

const s = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const COVER_ICON = s('<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M10 10a2.200 2.200 0 1 1 2.800 2.100c-.6.2-.8.6-.8 1.100M12 15.500v.01"/>');
const EYE = s('<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>');
export const COVER_COLORS = ['#d9dee6', '#ffe08a', '#bcd7ff', '#c8ecc0', '#ffc9d6', ...DARK_COLORS];
const TAB = 26; // the little tab left on an open cover, in screen pixels

export class Covers {
  constructor(app) {
    this.app = app; this.open = new Set(); this.mode = null;
    this.bar = document.createElement('div');
    this.bar.id = 'coverbar'; this.bar.className = 'pill'; this.bar.hidden = true;
    app.root.appendChild(this.bar);
    this.bar.addEventListener('click', (e) => {
      const k = e.target.closest('[data-cover]')?.dataset.cover;
      if (k === 'next') this.next();
      if (k === 'reset') this.closeAll();
      e.target.closest('button')?.blur();
    });
    app.bus.on('note', () => { this.open.clear(); this.refresh(); });
    app.bus.on('ui', () => this.refresh());
    app.taps.push((pt) => this.tap(pt));
    app.keys.set('.', () => { const l = this.list(); if (!l.some((o) => !this.open.has(o.id)) && app.reveals.some((f) => f())) return; if (!l.length) return false; this.next(); });
  }
  list() { return this.app.page.objects.filter((o) => o.type === 'cover'); }
  // open for drawing: exports can ask for all open or all closed
  isOpen(o) { return this.mode ? this.mode === 'open' : this.open.has(o.id); }
  as(mode, fn) { this.mode = mode; try { fn(); } finally { this.mode = null; } return true; }
  set(id, on) { if (on) this.open.add(id); else this.open.delete(id); this.app.invalidate('objects', 'overlay'); this.refresh(); }
  toggle(o) { this.set(o.id, !this.open.has(o.id)); }
  next() {
    const o = this.list().find((q) => !this.open.has(q.id));
    if (o) this.set(o.id, true); else this.app.toast('Everything on this page is showing.');
  }
  closeAll() { this.open.clear(); this.app.invalidate('objects', 'overlay'); this.refresh(); }
  // the tab of an open cover, in board coordinates
  tab(o) { const w = Math.min(TAB / this.app.view.v.zoom, o.w, o.h); return { x: o.x + o.w - w, y: o.y, w }; }

  tap(pt) {
    const id = this.app.toolId;
    if (id === 'select' || id === 'cover' || id === 'eraser') return false; // those move, draw or leave covers alone
    for (const o of this.list().reverse()) {
      const inside = pt.x >= o.x && pt.x <= o.x + o.w && pt.y >= o.y && pt.y <= o.y + o.h;
      if (!inside) continue;
      if (!this.open.has(o.id)) { this.set(o.id, true); return true; }
      const t = this.tab(o);
      if (pt.x >= t.x && pt.y <= t.y + t.w) { this.set(o.id, false); return true; }
    }
    return false;
  }

  refresh() {
    const l = this.list(), n = l.filter((o) => this.open.has(o.id)).length;
    this.bar.hidden = !l.length;
    const key = `${n}/${l.length}`;
    if (!l.length || this.shown === key) return;
    this.shown = key;
    this.bar.innerHTML = `<button class="btn txt" data-cover="next" title="Show the next covered answer (full stop key)"${n === l.length ? ' disabled' : ''}>${EYE}<span>Reveal next</span></button>
      <span class="pg" title="Showing">${n} / ${l.length}</span>
      <button class="btn txt" data-cover="reset" title="Cover everything on this board again"${this.open.size ? '' : ' disabled'}>${icons.undo}<span>Cover all again</span></button>`;
  }
}

export const coverType = {
  ownPaper: true,
  zIndex: () => 2,
  prepare: (o) => ({ bounds: { x0: o.x - 1, y0: o.y - 1, x1: o.x + o.w + 1, y1: o.y + o.h + 1 } }),
  render(ctx, o, c, app) {
    ctx.save();
    if (app.covers.isOpen(o)) {
      if (!app.printing) {
        const t = app.covers.tab(o), r = t.w * 0.25;
        ctx.globalAlpha = 0.85; ctx.fillStyle = o.color; ctx.beginPath(); ctx.roundRect(t.x, t.y, t.w, t.w, r); ctx.fill();
        ctx.strokeStyle = '#4b5563'; ctx.lineWidth = t.w * 0.07; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(t.x + t.w * 0.3, t.y + t.w * 0.6); ctx.lineTo(t.x + t.w * 0.5, t.y + t.w * 0.38); ctx.lineTo(t.x + t.w * 0.7, t.y + t.w * 0.6); ctx.stroke();
      }
    } else {
      if (app.studentView?.on && !app.forStudents && !app.printing) ctx.globalAlpha = 0.4; // the teacher sees through while students have their own view
      ctx.fillStyle = o.color; ctx.strokeStyle = 'rgba(0,0,0,.22)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.roundRect(o.x, o.y, o.w, o.h, Math.min(8, o.w / 4, o.h / 4)); ctx.fill(); ctx.stroke();
      const f = Math.min(30, o.h * 0.6, o.w * 0.6);
      ctx.fillStyle = inkOn(o.color) === '#ffffff' ? 'rgba(255,255,255,.75)' : 'rgba(0,0,0,.35)'; ctx.font = `600 ${f}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('?', o.x + o.w / 2, o.y + o.h / 2 + f * 0.05);
    }
    ctx.restore();
  },
  hitTest(o, x, y, r, app) {
    if (app.covers.open.has(o.id)) { const t = app.covers.tab(o); return x >= t.x - r && x <= t.x + t.w + r && y >= t.y - r && y <= t.y + t.w + r; } // what is under an open cover can be picked
    return x >= o.x - r && x <= o.x + o.w + r && y >= o.y - r && y <= o.y + o.h + r;
  },
  translate: (o, dx, dy) => ({ x: o.x + dx, y: o.y + dy }),
  scale: scaleBox, freeScale: () => true,
  edit: (o, app) => app.covers.toggle(o), // double tap with the select tool
  erasable: false,
  colors: COVER_COLORS,
};

export class CoverTool {
  constructor(app, def) { Object.assign(this, def); this.app = app; this.cursor = 'crosshair'; this.inToolbar = false; }
  get st() { return this.app.style.cover; }
  options() { return { colors: this.colors, hint: 'Drag a box over anything you want to hide. Then take the pen and tap a cover to open it.' }; }
  begin(pt) { this.a = this.b = pt; }
  add(l) { this.b = l[l.length - 1] || this.b; this.app.setLive((ctx) => { const r = this.rect(); ctx.globalAlpha = 0.7; ctx.fillStyle = this.st.color; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.globalAlpha = 1; }); }
  rect() { const { a, b } = this, q = Math.round; return { x: q(Math.min(a.x, b.x)), y: q(Math.min(a.y, b.y)), w: q(Math.abs(a.x - b.x)), h: q(Math.abs(a.y - b.y)) }; }
  end() {
    const r = this.rect(), a = this.app, min = 14 / a.view.v.zoom;
    a.setLive(null);
    if (r.w < min || r.h < min) return;
    a.exec({ op: 'add', page: a.page.id, obj: { id: uuid(), type: 'cover', ...r, color: this.st.color } });
  }
  cancel() { this.app.setLive(null); }
}

// one cover over everything that is selected
export function coverSelection(objs, app) {
  const bs = objs.map((o) => app.prep(o)?.bounds).filter(Boolean), p = 6;
  if (!bs.length) return;
  const x0 = Math.min(...bs.map((b) => b.x0)) - p, y0 = Math.min(...bs.map((b) => b.y0)) - p, x1 = Math.max(...bs.map((b) => b.x1)) + p, y1 = Math.max(...bs.map((b) => b.y1)) + p;
  const o = { id: uuid(), type: 'cover', x: Math.round(x0), y: Math.round(y0), w: Math.round(x1 - x0), h: Math.round(y1 - y0), color: app.style.cover.color };
  app.exec({ op: 'add', page: app.page.id, obj: o });
  app.select([o.id]);
  app.toast('Covered. Take the pen and tap it, or press Reveal next, to show it.', 4000);
}

// A cover on each piece of writing in the selection: a labelled diagram becomes a quiz. Single signs (+, −, V) stay.
export const wordsIn = (objs) => objs.filter((o) => o.type === 'text' && o.text.trim().length > 1);
export function coverWords(objs, app) {
  const list = wordsIn(objs).map((o) => { const b = app.prep(o).bounds; return { id: uuid(), type: 'cover', x: Math.round(b.x0 - 5), y: Math.round(b.y0 - 2), w: Math.round(b.x1 - b.x0 + 10), h: Math.round(b.y1 - b.y0 + 4), color: app.style.cover.color, ...(o.group ? { group: o.group } : {}) }; });
  if (!list.length) return;
  app.exec({ op: 'batch', cmds: list.map((obj) => ({ op: 'add', page: app.page.id, obj })) }); app.select([]);
  app.toast('Every label is covered. Take the pen and tap one, or press Reveal next, to show it.', 4500);
}
export const WORDS_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="9" height="5" rx="1" fill="currentColor"/><rect x="12" y="15" width="9" height="5" rx="1" fill="currentColor"/><path d="M15 6.500h6M3 17.500h6M7 9l5 6"/></svg>';
