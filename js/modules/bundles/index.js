// Bundles: the teacher picks tools, ready-made pages and own pages for a coming class and puts them in
// order. A bundle becomes a lesson board (a page for each), or stays beside the open board to press from.
import { Float } from '../classroom/class.js';
import { freshIds } from '../../core/clip.js';
import { newPage, newNote } from '../../core/scene.js';
import { migrate } from '../../core/format.js';
import { icons } from '../../core/icons.js';
import { store } from './store.js';
import { Editor } from './editor.js';
import { inOrder, about, pagesOf, headOf, whenText } from './model.js';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const s = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const BUNDLE_ICON = s('<path d="M4 8l8-4 8 4-8 4z"/><path d="M4 12l8 4 8-4M4 16l8 4 8-4"/>');

class Panel extends Float {
  constructor(app, all) { super(app, 'bundle', 'Bundle', BUNDLE_ICON); this.all = all; this.used = new Set(); }
  render() {
    const b = this.b = this.all.list.find((x) => x.id === this.id); if (!b) { this.close(); return; }
    this.body.innerHTML = `<div class="bd-use"><b>${esc(b.title)}</b><small>${esc(about(b))}</small></div>
      <ol class="bd-press">${b.items.map((x, i) => `<li><button data-use="${i}" class="${this.used.has(x.uid) ? 'done' : ''}"><span>${esc(x.title)}</span><small>${x.min ? `${x.min} min` : ''}${this.used.has(x.uid) ? ' ✓' : ''}</small></button></li>`).join('')}</ol>
      <p class="fb-sub">Press one to put it on this page. Whole pages go in after this one.</p><div class="fl-h"><button class="act" data-edit>Change bundle</button></div>`;
  }
  click(e) {
    if (e.target.closest('[data-edit]')) { this.all.editor.open(this.b); return; }
    const q = e.target.closest('[data-use]'), x = q && this.b.items[+q.dataset.use]; if (!x) return;
    q.blur(); if (this.all.place(x)) { this.used.add(x.uid); this.render(); }
  }
}

class Bundles {
  constructor(app) { this.app = app; this.list = []; this.editor = new Editor(app, this); this.panel = new Panel(app, this); this.built = new Map(); }

  async read() {
    this.list = inOrder(await store.list().catch(() => []));
    const app = this.app, mine = this.list.map((b) => ({ id: 'bundle:' + b.id, group: 'My bundles', label: b.title, hint: about(b), icon: BUNDLE_ICON, run: () => this.use(b.id) }));
    app.inserts = [...app.inserts.filter((x) => !x.id.startsWith('bundle:')), ...mine];
    if (!this.panel.el.hidden) this.panel.render();
    app.bus.emit('templates');
  }
  async put(b) { try { await store.put(b); } catch { return false; } await this.read(); return true; }
  async remove(id) { await store.remove(id); await this.read(); }

  // what a tool puts on the board: an object, null if it opens something instead, undefined if there is no such tool
  maker(ref) { return this.app.inserts.find((x) => x.id === ref)?.make; }
  lessonPages(id) { if (!this.built.has(id)) this.built.set(id, this.app.templates.find((t) => t.id === id)?.build() || null); return this.built.get(id); }
  takePage() {
    const { note, page } = this.app; if (!page.objects.length) return null;
    const objects = structuredClone(page.objects), assets = Object.fromEntries(objects.filter((o) => note.assets[o.asset]).map((o) => [o.asset, note.assets[o.asset]]));
    return { kind: 'own', title: (headOf(page) || `${note.title}, page ${this.app.pageIndex + 1}`).slice(0, 120), v: note.v, page: { bg: page.bg, grid: page.grid, objects }, assets, note: page.notes || '' };
  }
  own(x) { const p = migrate({ ...newNote(), v: x.v, pages: [{ ...newPage(x.page.bg), ...structuredClone(x.page) }] }, this.app.types).pages[0]; return { bg: p.bg, grid: p.grid, objects: freshIds(p.objects), assets: x.assets }; }
  pages(b) {
    const app = this.app, fresh = new Map(); // built again for each board, so ids and hidden values are new
    return pagesOf(b, {
      make: (ref) => { const x = app.inserts.find((q) => q.id === ref); return x ? x.make?.() || null : undefined; },
      lesson: (ref) => { if (!fresh.has(ref)) fresh.set(ref, app.templates.find((t) => t.id === ref)?.build() || null); const l = fresh.get(ref); return l?.map((p) => ({ ...p, objects: freshIds(p.objects) })); },
      own: (x) => this.own(x), bounds: (o) => app.types.get(o.type).prepare({ ...o }, app).bounds, shift: (o, dx, dy) => app.types.get(o.type).translate(o, dx, dy),
    });
  }
  async make(b) {
    const app = this.app, { pages, lost } = this.pages(b); if (!pages.length) { app.toast('Nothing in this bundle makes a page. Use it from Insert, My bundles.', 5000); return; }
    const assets = Object.assign({}, ...pages.map((p) => p.assets || {}));
    if (await app.openTemplate({ id: 'bundle', title: b.title, plan: true, assets, build: () => pages }, { cls: b.cls })) {
      app.bus.emit('show-tab', 'board');
      if (lost.length) app.toast(`Left out, not in this version: ${lost.join(', ')}.`, 7000);
    }
  }
  use(id) { this.app.bus.emit('show-tab', 'board'); if (this.panel.id !== id) this.panel.used.clear(); this.panel.id = id; this.panel.show(); }

  // one thing from the panel onto the open board
  place(x) {
    const app = this.app;
    if (x.kind === 'tool') { if (app.useInsert(x.ref)) return true; app.toast('That tool is not in this version of ChalkLab.'); return false; }
    const { pages: [p] } = this.pages({ items: [x] }); if (!p) { app.toast('That page is no longer there.'); return false; }
    for (const [k, a] of Object.entries(p.assets || {})) app.note.assets[k] ||= a;
    const at = app.pageIndex + 1; app.exec({ op: 'addPage', pageObj: { ...newPage(p.bg, app.page.paper), ...(p.grid ? { grid: p.grid } : {}), objects: p.objects, ...(p.notes ? { notes: p.notes } : {}) }, index: at });
    app.goToPage(at); app.fitToContent(); return true;
  }

  // ---- on Home ----
  html(all, i) {
    const b = (act, id, label, cls = 'act') => `<button class="${cls}" data-hc="${act}:${esc(id)}" data-i="${i}">${label}</button>`;
    return `<section class="bundles"><h2>Bundles for your next class</h2><p class="tip">Pick what you need for one class and put it in order: simulations, practicals, derivations, ready-made pages, your own pages.</p>
      <div class="grid small">${this.list.slice(0, this.more ? 999 : 8).map((x) => `<div class="card board-card bundle"><button class="card-main" data-hc="edit:${esc(x.id)}" data-i="${i}" title="Open and change this bundle">${x.date ? `<span class="eyebrow">${esc(whenText(x.date))}</span>` : ''}<span class="card-title">${esc(x.title)}</span><span class="card-sub">${esc(about({ ...x, date: '' }))}</span></button>
        <div class="card-foot">${x.items.length ? b('make', x.id, 'Make the lesson board') : b('edit', x.id, 'Add things')}</div></div>`).join('')}
        <button class="card bundle-new" data-hc="new:" data-i="${i}">${icons.plus}<span>New bundle</span></button></div>${!this.more && this.list.length > 8 ? b('more', '', `Show all ${this.list.length}`) : ''}</section>`;
  }
  click(act) {
    const k = act.slice(0, act.indexOf(':')), b = this.list.find((x) => x.id === act.slice(k.length + 1));
    if (k === 'new') this.editor.open(); else if (k === 'more') { this.more = true; this.app.bus.emit('templates'); } else if (b) k === 'make' ? this.make(b) : this.editor.open(b);
  }
}

export default {
  id: 'bundles',
  install(app) {
    app.backups?.push({ key: 'bundles', ...store });
    const all = app.bundles = new Bundles(app);
    app.inserts.push({ id: 'new-bundle', group: 'My bundles', label: 'New bundle', hint: 'Pick tools and pages for a coming class', icon: BUNDLE_ICON, run: () => all.editor.open() });
    app.homeCards.push({ html: (l, i) => all.html(l, i), click: (a) => all.click(a) });
    const each = async (from, to) => { for (const b of all.list.filter((x) => x.cls === from)) await store.put({ ...b, cls: to }); await all.read(); };
    app.bus.on('class-renamed', ({ from, to }) => each(from, to)); app.bus.on('class-deleted', ({ name }) => each(name, ''));
    all.read();
  },
};
