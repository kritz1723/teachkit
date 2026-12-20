// App shell: owns the note, history, viewport, layers, input and render loop.
// Modules plug in with app.use({ install(app) }) and register object types and tools.
import { Bus } from './events.js';
import { Settings } from './settings.js';
import { newNote, newPage } from './scene.js';
import { History, touchedIds, pageOfCmd, removeCmd } from './history.js';
import { Viewport } from './viewport.js';
import { Layers } from './layers.js';
import { Input } from './input.js';
import { clamp, intersects } from './geom.js';
import { Storage } from './storage.js';
import { migrate, parse, serialise, fileName } from './format.js';

export const BACKGROUNDS = { plain: 'Plain', grid: 'Grid', graph: 'Graph paper', lined: 'Lined' };
const PAPER = '#fbfbf8';

export class App {
  constructor(root) {
    this.root = root;
    this.bus = new Bus();
    this.types = new Map();   // type name -> { prepare, render, hitTest, ports, migrate }
    this.tools = new Map();   // tool id -> tool
    this.toolOrder = [];
    this.style = {};          // per-tool style, e.g. style.pen = { color, w }
    this.settings = new Settings();
    this.note = newNote();
    this.pageIndex = 0;
    this.history = new History(this.note, { onChange: (c, how) => this.changed(c, how) });
    this.view = new Viewport(this);
    this.cache = new Map();   // obj id -> { path, bounds } (never saved)
    this.hidden = new Set();  // ids hidden while an eraser drag is in progress
    this.dirty = new Set();
    this.hover = null; this.live = null; this.activeTool = null; this.lastInput = null;
    this.board = root.querySelector('#board');
    this.layers = new Layers(this.board);
    this.layers.add('bg');
    this.layers.add('objects');
    this.layers.add('live', { desynchronized: !!this.settings.get().lowLatency });
    this.layers.add('overlay');
    this.layers.onResize = () => this.invalidate('bg', 'objects', 'live', 'overlay');
    this.input = new Input(this, this.board);
    this.bus.on('view', () => this.invalidate('bg', 'objects', 'live', 'overlay'));
    this.storage = new Storage();
    this.saveState = 'saved';
    this.bus.on('change', () => this.scheduleSave(600));
    this.bus.on('view', () => this.scheduleSave(2000)); // page views are saved too, less eagerly
  }

  // ---- notes: load, autosave, files ----
  setNote(note) {
    this.note = note;
    this.history = new History(note, { onChange: (c, how) => this.changed(c, how) });
    this.pageIndex = 0; this.cache.clear(); this.hidden.clear(); this.live = null;
    this.invalidate('bg', 'objects', 'live', 'overlay');
    this.bus.emit('note'); this.bus.emit('ui'); this.bus.emit('view');
  }

  async restore() {
    if (!(await this.storage.open())) { this.setSaveState('off'); return; }
    try {
      const id = await this.storage.lastNoteId();
      const saved = id && (await this.storage.loadNote(id));
      if (saved) { this.setNote(migrate(saved, this.types)); this.setSaveState('saved'); }
      else await this.saveNow();
    } catch (e) {
      console.error(e);
      this.toast('Could not open the last board: ' + e.message, 6000);
    }
  }

  setSaveState(s) { this.saveState = s; this.bus.emit('save', s); }

  scheduleSave(ms) {
    if (this.saveState === 'off') return;
    this.setSaveState('pending');
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => this.saveNow(), ms);
  }

  async saveNow() {
    clearTimeout(this.saveTimer);
    if (!this.storage.ok) { this.setSaveState('off'); return; }
    this.setSaveState('saving');
    try { await this.storage.saveNote(this.note); this.setSaveState('saved'); }
    catch (e) { console.error(e); this.setSaveState('error'); }
  }

  async newBoard() {
    await this.saveNow();
    this.setNote(newNote());
    await this.saveNow();
    this.toast('New board. Your previous board is still saved in this browser.');
  }

  renameBoard(title) {
    this.note.title = title.trim() || 'Untitled board';
    this.note.updated = Date.now();
    this.scheduleSave(400);
  }

  exportFile() {
    const blob = new Blob([serialise(this.note)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = fileName(this.note);
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  async importFile(file) {
    try {
      const note = parse(await file.text(), this.types);
      await this.saveNow();
      this.setNote(note);
      await this.saveNow();
      this.toast(`Opened "${note.title}".`);
    } catch (e) {
      this.toast(e.message || 'Could not open that file.', 6000);
    }
  }

  get page() { return this.note.pages[this.pageIndex]; }

  use(mod) { mod.install(this); if (!this.note.modules.includes(mod.id)) this.note.modules.push(mod.id); return this; }
  registerType(name, hooks) { this.types.set(name, hooks); }
  registerTool(tool) { this.tools.set(tool.id, tool); if (tool.inToolbar !== false) this.toolOrder.push(tool.id); }

  setTool(id) {
    if (!this.tools.has(id)) return;
    this.tool = this.tools.get(id); this.toolId = id;
    this.bus.emit('ui'); this.invalidate('overlay');
  }

  // ---- commands ----
  exec(c) { this.history.do(c); }
  undo() { this.history.undo(); }
  redo() { this.history.redo(); }

  changed(c, how) {
    touchedIds(c).forEach((id) => this.cache.delete(id));
    this.note.updated = Date.now();
    if (how !== 'do') {
      const pid = pageOfCmd(c), i = this.note.pages.findIndex((p) => p.id === pid);
      if (i >= 0) this.pageIndex = i;
    }
    this.pageIndex = clamp(this.pageIndex, 0, this.note.pages.length - 1);
    this.invalidate('bg', 'objects', 'live', 'overlay');
    this.bus.emit('change', { cmd: c, how });
    this.bus.emit('ui');
  }

  clearPage() {
    const pg = this.page;
    if (!pg.objects.length) return;
    this.exec(removeCmd(this.note, pg.id, new Set(pg.objects.map((o) => o.id))));
    this.toast('Page cleared. Press Ctrl+Z to undo.');
  }

  cycleBg() {
    const keys = Object.keys(BACKGROUNDS), pg = this.page;
    const bg = keys[(keys.indexOf(pg.bg) + 1) % keys.length];
    this.exec({ op: 'pageProps', page: pg.id, before: { bg: pg.bg }, after: { bg } });
    this.toast('Background: ' + BACKGROUNDS[bg]);
  }

  // ---- pages ----
  goToPage(i) {
    i = clamp(i, 0, this.note.pages.length - 1);
    if (i === this.pageIndex) return;
    this.pageIndex = i; this.hover = null;
    this.invalidate('bg', 'objects', 'live', 'overlay');
    this.bus.emit('ui'); this.bus.emit('view');
  }
  prevPage() { this.goToPage(this.pageIndex - 1); }
  nextPage() {
    if (this.pageIndex === this.note.pages.length - 1) {
      const pageObj = newPage(this.page.bg);
      this.exec({ op: 'addPage', pageObj, index: this.note.pages.length });
    }
    this.goToPage(this.pageIndex + 1);
  }

  // ---- view ----
  zoomBy(f) { this.view.zoomAt(this.layers.w / 2, this.layers.h / 2, f); }
  zoomReset() { this.zoomBy(1 / this.view.v.zoom); }

  // ---- ui hooks ----
  setHover(h) { this.hover = h; this.invalidate('overlay'); }
  setCursor(c) { this.board.style.cursor = c || ''; }
  setLive(fn) { this.live = fn; this.invalidate('live'); }
  noteInput(e) {
    this.lastInput = { type: e.pointerType, pressure: e.pressure, buttons: e.buttons };
    this.bus.emit('input');
  }
  noPressureHint() {
    if (this._pressureHinted) return;
    this._pressureHinted = true;
    this.toast('Pen pressure is not coming through. On Windows, turn on "Windows Ink" in your tablet settings, then reload.', 8000);
  }
  toggleClean() {
    const on = this.root.classList.toggle('clean');
    if (on) this.toast('Toolbar hidden. Press H to show it.');
  }
  toast(msg, ms = 2500) { this.bus.emit('toast', { msg, ms }); }

  // ---- rendering ----
  prep(obj) {
    let c = this.cache.get(obj.id);
    if (!c) {
      const t = this.types.get(obj.type);
      if (!t) return null; // unknown type: kept in data, not drawn
      c = t.prepare(obj); this.cache.set(obj.id, c);
    }
    return c;
  }

  invalidate(...names) {
    names.forEach((n) => this.dirty.add(n));
    if (!this.raf) this.raf = requestAnimationFrame(() => this.render());
  }

  render() {
    this.raf = 0;
    const d = this.dirty; this.dirty = new Set();
    if (d.has('bg')) this.renderBg();
    if (d.has('objects')) this.renderObjects();
    if (d.has('live')) this.renderLive();
    if (d.has('overlay')) this.renderOverlay();
  }

  renderBg() {
    const L = this.layers.bg, ctx = L.ctx, pg = this.page, v = pg.view;
    this.layers.screen(L);
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, this.layers.w, this.layers.h);
    if (pg.bg === 'plain') return;
    const r = this.view.visible(), g = pg.grid || 20;
    this.layers.world(L, v);
    const lines = (step, color, vertical = true) => {
      if (step * v.zoom < 5) return;
      ctx.beginPath();
      for (let y = Math.floor(r.y0 / step) * step; y <= r.y1; y += step) { ctx.moveTo(r.x0, y); ctx.lineTo(r.x1, y); }
      if (vertical) for (let x = Math.floor(r.x0 / step) * step; x <= r.x1; x += step) { ctx.moveTo(x, r.y0); ctx.lineTo(x, r.y1); }
      ctx.strokeStyle = color; ctx.lineWidth = 1 / v.zoom; ctx.stroke();
    };
    if (pg.bg === 'grid') { lines(g, '#e6e8ec'); lines(g * 5, '#d3d8df'); }
    else if (pg.bg === 'graph') { lines(g / 4, '#e3eef3'); lines(g, '#c5dde8'); lines(g * 5, '#9fc6d8'); }
    else if (pg.bg === 'lined') { lines(g * 1.6, '#cfdcec', false); }
  }

  renderObjects() {
    const L = this.layers.objects, ctx = L.ctx;
    this.layers.clear(L);
    this.layers.world(L, this.page.view);
    const vis = this.view.visible();
    // Types may put objects on an under-pass (zIndex 0, e.g. highlighter) below normal objects (1).
    for (const pass of [0, 1]) {
      for (const o of this.page.objects) {
        if (this.hidden.has(o.id)) continue;
        const t = this.types.get(o.type);
        if ((t?.zIndex?.(o) ?? 1) !== pass) continue;
        const c = this.prep(o);
        if (!c || !intersects(c.bounds, vis)) continue;
        t.render(ctx, o, c);
      }
    }
  }

  renderLive() {
    const L = this.layers.live;
    this.layers.clear(L);
    if (!this.live) return;
    this.layers.world(L, this.page.view);
    this.live(L.ctx);
  }

  renderOverlay() {
    const L = this.layers.overlay, ctx = L.ctx, h = this.hover;
    this.layers.clear(L);
    const tool = this.activeTool || this.tool;
    if (!h || !tool?.cursorRadius) return;
    if (this.activeTool && !tool.showCursorWhileActive) return;
    this.layers.screen(L);
    const r = Math.max(1.5, tool.cursorRadius());
    ctx.beginPath(); ctx.arc(h.sx, h.sy, r, 0, Math.PI * 2);
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.stroke();
    ctx.lineWidth = 1.25; ctx.strokeStyle = tool.cursorColor?.() || '#555'; ctx.stroke();
  }

  // ---- keyboard ----
  start() {
    addEventListener('keydown', (e) => this.key(e));
    addEventListener('keyup', (e) => {
      if (e.key === ' ') { this.input.space = false; this.setCursor(null); e.preventDefault(); }
    });
    addEventListener('blur', () => { this.input.space = false; this.setCursor(null); });
    const flush = () => { if (this.saveState === 'pending') this.saveNow(); };
    addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
    this.layers.resize();
    this.bus.emit('ui');
    return this.restore();
  }

  key(e) {
    if (e.target.closest?.('input,select,textarea')) return;
    const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (mod) {
      if (k === 's') { e.preventDefault(); this.saveNow().then(() => this.toast(this.storage.ok ? 'Saved in this browser.' : 'Saving is blocked in this browser. Use Board > Save to file.')); }
      else if (k === 'z') { e.preventDefault(); e.shiftKey ? this.redo() : this.undo(); }
      else if (k === 'y') { e.preventDefault(); this.redo(); }
      else if (k === '=' || k === '+') { e.preventDefault(); this.zoomBy(1.25); }
      else if (k === '-') { e.preventDefault(); this.zoomBy(0.8); }
      else if (k === '0') { e.preventDefault(); this.zoomReset(); }
      return;
    }
    if (e.altKey) return;
    if (k === ' ') { e.preventDefault(); this.input.space = true; if (!this.input.pan) this.setCursor('grab'); return; }
    if (e.key === 'PageDown') { e.preventDefault(); this.nextPage(); return; }
    if (e.key === 'PageUp') { e.preventDefault(); this.prevPage(); return; }
    if (k === 'h') { this.toggleClean(); return; }
    if (k === 'escape') { this.bus.emit('escape'); return; }
    for (const t of this.tools.values()) if (t.key === k) { this.setTool(t.id); return; }
  }
}
