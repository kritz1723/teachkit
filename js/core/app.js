// App shell: owns the note, history, viewport, layers, input, selection and render loop.
// Modules plug in with app.use({ id, install(app) }) and register object types and tools.
//
// Object type hooks (all optional except prepare/render):
//   prepare(o, app)            -> { bounds:{x0,y0,x1,y1}, ...cache }   cached per id unless type.volatile
//   render(ctx, o, cache, app)
//   hitTest(o, x, y, r, app, mode)   mode: 'select' | 'erase'
//   translate(o, dx, dy)       -> patch of moved fields
//   ports(o, app)              -> [{ name, x, y, kind:'side'|'terminal' }] in world coords
//   onDeleted(o, ids, app)     -> 'remove' | patch | null   (react to objects it depends on being deleted)
//   edit(o, app)               open an editor (double tap with the select tool)
//   scale / rotate / freeScale resize and turn with the select tool's handles (see xform.js)
//   ready(o, app)              -> promise once its picture can be drawn (exports wait for it)
//   snap(o)                    -> {x,y} anchor to keep on the grid while moving
//   zIndex(o)                  0 = under ink, 1 = normal
//   weight(o)                  { k, list }: the field that holds its thickness (or letter size), five steps
//   inUse(o, app)              true while it is being used (a running simulation): no selection frame or options
//   tapPick                    true: a tap with a pen picks it up (see tapPick below)
//   cuttable                   true: the eraser may take part of it (core/cut.js)
//   erasable                   false to protect from the eraser (default true)
//   migrate(o, fromVersion)
import { Bus } from './events.js';
import { withCuts } from './cut.js';
import { boardKits, usualKits } from './kits.js';
import { Settings } from './settings.js';
import { newNote, newPage, uuid } from './scene.js';
import { History, touchedIds, pageOfCmd, removeCmd } from './history.js';
import { Viewport } from './viewport.js';
import { Layers } from './layers.js';
import { Input } from './input.js';
import { clamp, intersects } from './geom.js';
import { Storage } from './storage.js';
import { PAPERS, isDark, paperColor, darkInk, adapt } from './ink.js';
import { migrate, parse, serialise, fileName } from './format.js';

export const BACKGROUNDS = { plain: 'Plain', grid: 'Grid', graph: 'Graph paper', lined: 'Lined' };
const DARK_LINES = { '#e6e8ec': 'rgba(255,255,255,.07)', '#d3d8df': 'rgba(255,255,255,.15)', '#e3eef3': 'rgba(255,255,255,.04)', '#c5dde8': 'rgba(255,255,255,.09)', '#9fc6d8': 'rgba(255,255,255,.18)', '#cfdcec': 'rgba(255,255,255,.14)' };
const pick = (o, keys) => Object.fromEntries(keys.map((k) => [k, structuredClone(o[k])]));

export class App {
  constructor(root) {
    this.root = root;
    this.bus = new Bus();
    this.types = new Map();
    this.tools = new Map();
    this.toolOrder = [];
    this.style = {};
    this.insertToggles = []; // { key, label }: settings shown as ticks in the Insert panel
    this.selectionActions = []; // { act, label, icon, when(objs), run(objs, app) }
    this.keys = new Map();      // plain key -> handler(e) registered by modules
    this.templates = [];        // { id, title, hint?, tool?, build() -> objects } ready-made boards, from modules
    this.extraSettings = [];    // { key, label, options:[[value,label]], onChange, kit? } added to the Settings panel by modules
    this.bookLinks = [];        // { kit, title, items:[{ cls, ch, title, links:[[label, url]] }] } official books, from modules; fileOf(name) → { cls, ch, part }, wholeOf(cls) → [[label, url]]
    this.topActions = [];       // { act, icon, label, run(app) } extra buttons in the board's top bar, from modules
    this.homeCards = [];        // { html(), click(act) } sections on Home, from modules
    this.inserts = [];          // { id, group, label, icon, run(app), kit? } things in the board's Insert panel, from modules
    this.kits = [];             // { id, label, about } subject kits; tools, samples and settings with kit:<id> show only while it is on
    this.overlays = [];         // fn(ctx) drawn above the board in screen coordinates (e.g. the ruler)
    this.grabs = [];            // fn(worldPoint) -> a tool that takes this press over (e.g. moving the ruler), or null
    this.shades = [];           // fn(worldPoint) -> true where taps must not reach what is on the board (e.g. outside the spotlight)
    this.mirror = null;         // fn(dirty) called after each drawing, to show the board somewhere else as well
    this.guide = null;          // (worldPoint) -> fn(point) keeping ink on an edge that starts there, or null
    this.taps = []; this.reveals = [];             // fn(worldPoint) -> true to consume a tap before the tool sees it (e.g. simulation)
    this.settings = new Settings();
    this.note = newNote();
    this.pageIndex = 0;
    this.history = new History(this.note, { onChange: (c, how) => this.changed(c, how) });
    this.view = new Viewport(this);
    this.cache = new Map();
    this.hidden = new Set();
    this.partly = new Map(); // id -> draw(ctx): things being drawn step by step
    this.selection = new Set();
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
    this.bus.on('view', () => this.scheduleSave(2000));
  }

  hasControls(o) { return !!this.types.get(o.type)?.controls?.(o, this); }
  interceptTap(pt) { return !this.shades.some((f) => f(pt)) && this.taps.some((f) => f(pt)); }
  grab(pt) { for (const f of this.grabs) { const t = f(pt); if (t) return t; } return null; }

  get page() { return this.note.pages[this.pageIndex]; }

  use(mod) { mod.install(this); if (!this.note.modules.includes(mod.id)) this.note.modules.push(mod.id); return this; }
  registerType(name, hooks) { this.types.set(name, hooks.cuttable ? withCuts(hooks) : hooks); }
  registerTool(tool) { this.tools.set(tool.id, tool); if (tool.inToolbar !== false) this.toolOrder.push(tool.id); }

  // ---- subject kits (Settings > Subject kits) ----
  // A kit is a set of subject tools (Circuits now, more later). Turning one off hides its tools,
  // samples and settings; its parts already on a board stay there and still draw.
  registerKit(kit) { this.kits.push(kit); }
  get usualKits() { return usualKits(this.kits.map((k) => k.id), this.settings.get().kitsOff); }
  get activeKits() { return boardKits(this.kits.map((k) => k.id), this.settings.get().kitsOff, this.note?.kits); }
  kitOn(id) { return !id || this.activeKits.includes(id); }
  setKit(id, on) { this.setUsualKits(on ? [...this.usualKits, id] : this.usualKits.filter((x) => x !== id)); }
  setUsualKits(ids) { this.settings.set('kitsOff', this.kits.map((k) => k.id).filter((id) => !ids.includes(id))); this.kitsChanged(); }
  setBoardKits(ids) { this.note.kits = ids; this.note.updated = Date.now(); this.scheduleSave(200); this.kitsChanged(); this.bus.emit('boards'); }
  kitsChanged() {
    this._kits = this.activeKits.join();
    if (!this.kitOn(this.tools.get(this.toolId)?.kit)) this.setTool(this.tools.has('pen') ? 'pen' : this.toolOrder[0]);
    this.bus.emit('kits');
    this.bus.emit('ui');
  }

  get visibleTools() { return this.toolOrder.filter((id) => this.kitOn(this.tools.get(id).kit)); }
  get visibleInserts() { return this.inserts.filter((t) => this.kitOn(t.kit)); }
  get visibleTemplates() { return this.templates.filter((t) => !t.kit || this.usualKits.includes(t.kit)); } // they open as boards with the usual kits

  // Run one of the Insert tools. Says what it put on the page, if anything.
  useInsert(id) {
    const x = this.inserts.find((q) => q.id === id), page = this.page, had = new Set(page.objects.map((o) => o.id));
    if (!x) return false;
    this.settings.set('insRecent', [id, ...(this.settings.get().insRecent || []).filter((r) => r !== id)].slice(0, 12));
    x.run(this);
    const added = this.page === page ? page.objects.filter((o) => !had.has(o.id)).map((o) => o.id) : [];
    if (added.length) this.bus.emit('inserted', added);
    return true;
  }

  // Use a tool whose kit is off on this board: the kit comes on for this board first.
  useOff(id) {
    const x = this.inserts.find((q) => q.id === id), kit = x && this.kits.find((k) => k.id === x.kit); if (!x) return;
    if (kit && !this.kitOn(kit.id)) { this.setBoardKits([...this.activeKits, kit.id]); this.toast(`${kit.label} kit added to this board.`, 3500); }
    this.useInsert(id);
  }

  setTool(id) {
    if (!this.tools.has(id) || !this.kitOn(this.tools.get(id).kit)) return;
    if (id !== 'select' && this.selection.size) this.selection.clear();
    this.tool?.deactivate?.();
    this.tool = this.tools.get(id); this.toolId = id; this.bus.emit('tool', id);
    this.setCursor(null);
    this.bus.emit('ui'); this.invalidate('overlay');
  }

  // ---- lookup ----
  byId(id) {
    if (!this._index || this._indexPage !== this.page) {
      this._index = new Map(this.page.objects.map((o) => [o.id, o]));
      this._indexPage = this.page;
    }
    return this._index.get(id);
  }

  prep(o) {
    const t = this.types.get(o.type);
    if (!t) return null; // unknown type: kept in data, not drawn
    if (t.volatile) return t.prepare(o, this);
    let c = this.cache.get(o.id);
    if (!c) { c = t.prepare(o, this); this.cache.set(o.id, c); }
    return c;
  }

  // 0 = under the ink, 1 = with the ink, 2 = above everything (covers). Bring to front / Send to back set o.z.
  zOf(o) { const z = this.types.get(o.type)?.zIndex?.(o) ?? 1; return z === 2 ? 2 : o.z ?? z; }

  // Topmost object under (x, y). Types marked lowHit (wires, connectors) only win when nothing else is there.
  objectAt(x, y, r, mode = 'select', filter) {
    const objs = this.page.objects;
    const rank = (o, t) => (t.lowHit ? 2 : this.zOf(o) === 2 ? 0 : 1); // covers lie on top of everything
    for (const pass of [0, 1, 2]) {
      for (let i = objs.length - 1; i >= 0; i--) {
        const o = objs[i], t = this.types.get(o.type);
        if (!t || rank(o, t) !== pass || this.hidden.has(o.id) || (filter && !filter(o, t))) continue;
        const c = this.prep(o), b = c?.bounds;
        if (!b || x + r < b.x0 || x - r > b.x1 || y + r < b.y0 || y - r > b.y1) continue;
        if (t.hitTest ? t.hitTest(o, x, y, r, this, mode) : true) return o;
      }
    }
    return null;
  }

  portsOf(o) { return this.types.get(o.type)?.ports?.(o, this) || []; }
  portPos(ref) {
    if (!ref) return null;
    const o = this.byId(ref.id);
    return o ? this.portsOf(o).find((p) => p.name === ref.port) || null : null;
  }
  // Nearest port within r (world units), optionally filtered by port kind and object.
  findPort(x, y, r, kind, skipId) {
    let best = null, bd = r;
    for (const o of this.page.objects) {
      if (o.id === skipId || this.hidden.has(o.id)) continue;
      for (const p of this.portsOf(o)) {
        if (kind && p.kind !== kind) continue;
        const d = Math.hypot(p.x - x, p.y - y);
        if (d <= bd) { bd = d; best = { id: o.id, port: p.name, x: p.x, y: p.y }; }
      }
    }
    return best;
  }

  // ---- commands ----
  exec(c) { this.history.do(c); }
  undo() { this.history.undo(); }
  redo() { this.history.redo(); }

  changed(c, how) {
    touchedIds(c).forEach((id) => this.cache.delete(id));
    this._index = null;
    this.note.updated = Date.now(); this._thumbDirty = true;
    if (how !== 'do') {
      const pid = pageOfCmd(c), i = this.note.pages.findIndex((p) => p.id === pid);
      if (i >= 0) this.pageIndex = i;
    }
    this.pageIndex = clamp(this.pageIndex, 0, this.note.pages.length - 1);
    for (const id of this.selection) if (!this.byId(id)) this.selection.delete(id);
    this.invalidate('bg', 'objects', 'live', 'overlay');
    this.bus.emit('change', { cmd: c, how });
    this.bus.emit('ui');
  }

  // Delete objects plus whatever depends on them (connectors removed, wires detached).
  deleteObjects(ids) { const cmds = this.deleteCmds(ids); if (cmds.length) this.exec({ op: 'batch', cmds }); }
  deleteCmds(ids) {
    ids = new Set(ids);
    if (!ids.size) return [];
    const pid = this.page.id, updates = [];
    for (const o of this.page.objects) {
      if (ids.has(o.id)) continue;
      const r = this.types.get(o.type)?.onDeleted?.(o, ids, this);
      if (r === 'remove') ids.add(o.id);
      else if (r) updates.push({ op: 'update', page: pid, id: o.id, before: pick(o, Object.keys(r)), after: r });
    }
    const rm = removeCmd(this.note, pid, ids);
    return [...updates, ...(rm.op === 'batch' ? rm.cmds : [rm])];
  }

  // Pictures used by objects (e.g. a clip from a book), kept in the board itself so saved files and
  // copies carry them: note.assets[id] = { mime, data (data: URL), w, h }. Objects refer to one by
  // `asset`. Adding one is not an undo step; ones no object uses are dropped when a board opens.
  addAsset(id, asset) {
    if (!this.note.assets[id]) { this.note.assets[id] = asset; this.note.updated = Date.now(); }
    return id;
  }

  pruneAssets(note) {
    const used = new Set(note.pages.flatMap((p) => p.objects.map((o) => o.asset).filter(Boolean)));
    for (const k of Object.keys(note.assets || {})) if (!used.has(k)) delete note.assets[k];
  }

  updateObjects(patches) { // [{ id, patch }] as one undo step
    const pid = this.page.id, cmds = [];
    for (const { id, patch } of patches) {
      const o = this.byId(id);
      if (o) cmds.push({ op: 'update', page: pid, id, before: pick(o, Object.keys(patch)), after: patch });
    }
    if (cmds.length) this.exec(cmds.length === 1 ? cmds[0] : { op: 'batch', cmds });
  }

  // Live move: objects are moved in place while dragging, then one command is recorded.
  beginMove(ids) {
    const orig = new Map();
    for (const id of ids) { const o = this.byId(id); if (o && !o.locked && this.types.get(o.type)?.translate) orig.set(id, structuredClone(o)); }
    this.moving = { orig, dx: 0, dy: 0 };
  }
  moveBy(dx, dy) {
    const m = this.moving;
    if (!m) return;
    m.dx = dx; m.dy = dy;
    for (const [id, o0] of m.orig) {
      Object.assign(this.byId(id), this.types.get(o0.type).translate(o0, dx, dy));
      this.cache.delete(id);
    }
    this.invalidate('objects', 'overlay');
  }
  endMove() {
    const m = this.moving;
    this.moving = null;
    if (!m || (!m.dx && !m.dy) || !m.orig.size) return;
    const pid = this.page.id, cmds = [];
    for (const [id, o0] of m.orig) {
      const keys = Object.keys(this.types.get(o0.type).translate(o0, 0, 0));
      cmds.push({ op: 'update', page: pid, id, before: pick(o0, keys), after: pick(this.byId(id), keys) });
    }
    this.history.record(cmds.length === 1 ? cmds[0] : { op: 'batch', cmds });
  }

  // Live resize or turn of several objects: fn(original, type) gives each one's patch.
  beginTransform(ids) { this.xf = new Map([...ids].map((id) => this.byId(id)).filter(Boolean).map((o) => [o.id, { orig: structuredClone(o), keys: new Set() }])); }
  transformLive(fn) {
    for (const [id, e] of this.xf || []) {
      const o = this.byId(id), patch = fn(e.orig, this.types.get(e.orig.type));
      if (!o || !patch) continue;
      Object.keys(patch).forEach((k) => e.keys.add(k));
      Object.assign(o, patch); this.cache.delete(id);
    }
    this.invalidate('objects', 'overlay');
  }
  endTransform(keep = true) {
    const cmds = [], pid = this.page.id;
    for (const [id, e] of this.xf || []) {
      const o = this.byId(id), keys = [...e.keys];
      if (!o || !keys.length) continue;
      const before = pick(e.orig, keys), after = pick(o, keys);
      if (!keep) { Object.assign(o, before); this.cache.delete(id); } else if (JSON.stringify(before) !== JSON.stringify(after)) cmds.push({ op: 'update', page: pid, id, before, after });
    }
    this.xf = null;
    if (cmds.length) this.history.record(cmds.length === 1 ? cmds[0] : { op: 'batch', cmds });
    this.invalidate('objects', 'overlay');
  }

  // Add something in the middle of what is showing, selected and ready to move.
  place(obj) {
    const v = this.view.visible(), o = { id: uuid(), ...obj };
    const b = this.types.get(o.type).prepare({ ...o }, this).bounds;
    const mid = this.hasControls(o) && innerWidth <= 900 ? 0.33 : 0.5; // small screens: above its controls
    const off = 14 * (this._placed = ((this._placed || 0) + 1) % 6); // several in a row do not hide each other
    Object.assign(o, this.types.get(o.type).translate(o, Math.round((v.x0 + v.x1) / 2 - (b.x0 + b.x1) / 2) + off, Math.round(v.y0 + (v.y1 - v.y0) * mid - (b.y0 + b.y1) / 2) + off));
    this.exec({ op: 'add', page: this.page.id, obj: o });
    this.setTool('select'); this.select([o.id]);
    return o;
  }
  // Resolves when every picture and equation on these pages can be drawn.
  ready(pages = [this.page]) { return Promise.all(pages.flatMap((p) => p.objects.map((o) => this.types.get(o.type)?.ready?.(o, this)))); }

  // Live edit of one object (bending a line, dragging its end): changed in place while dragging,
  // then recorded as one update command.
  beginEdit(id, keys) { const o = this.byId(id); this.editing = o ? { id, keys, before: pick(o, keys) } : null; }
  editLive(patch) {
    const e = this.editing, o = e && this.byId(e.id);
    if (!o) return;
    Object.assign(o, patch); this.cache.delete(e.id);
    this.invalidate('objects', 'overlay');
  }
  endEdit() {
    const e = this.editing, o = e && this.byId(e.id);
    this.editing = null;
    if (!o) return;
    const after = pick(o, e.keys);
    if (JSON.stringify(after) === JSON.stringify(e.before)) return;
    this.history.record({ op: 'update', page: this.page.id, id: e.id, before: e.before, after });
  }
  cancelEdit() {
    const e = this.editing, o = e && this.byId(e.id);
    this.editing = null;
    if (o) { Object.assign(o, e.before); this.cache.delete(e.id); this.invalidate('objects', 'overlay'); }
  }

  // Everything that belongs with these: a group is picked, moved and copied as one.
  withGroups(ids) {
    const out = new Set(ids), groups = new Set([...out].map((id) => this.byId(id)?.group).filter(Boolean));
    if (groups.size) for (const o of this.page.objects) if (groups.has(o.group)) out.add(o.id);
    return out;
  }
  get selectionLocked() { return this.selectedObjects().some((o) => o.locked); }
  deleteSelection() {
    const free = this.selectedObjects().filter((o) => !o.locked);
    if (free.length) this.deleteObjects(free.map((o) => o.id)); else if (this.selection.size) this.toast('This is locked. Unlock it first.');
  }
  // These objects ready to live elsewhere: links to things left behind are cut, as if those had been
  // deleted, and the pictures they use come along.
  takeObjects(ids) {
    ids = new Set(ids);
    const away = new Set(this.page.objects.map((o) => o.id).filter((id) => !ids.has(id))), objs = [], assets = {};
    for (const o of this.page.objects) {
      if (!ids.has(o.id)) continue;
      const r = this.types.get(o.type)?.onDeleted?.(o, away, this);
      if (r !== 'remove') objs.push({ ...structuredClone(o), ...(r || {}) });
    }
    for (const o of objs) if (o.asset && this.note.assets[o.asset]) assets[o.asset] = this.note.assets[o.asset];
    return { objs, assets };
  }

  // A tap on something that was put on the board (a picture, a simulation, a graph...: types with
  // `tapPick`) picks it up with the select tool, so its controls show, even while a pen is in use.
  // Dragging still draws on it, and a dot made while writing stays a dot.
  tapPick(pt, also) { // also: another type this tool may pick
    const l = this.page.objects.filter((o) => (o.type === also || this.types.get(o.type)?.tapPick) && !o.locked && !this.hidden.has(o.id) && !this.partly.has(o.id));
    return l.reverse().find((o) => this.types.get(o.type).hitTest(o, pt.x, pt.y, 0, this, 'select')) || null;
  }
  inUse(o) { return !!this.types.get(o.type)?.inUse?.(o, this); }
  pickUp(o) { if (this.toolId !== 'select') this.setTool('select'); if (this.selection.size !== 1 || !this.selection.has(o.id)) this.select([o.id]); }
  select(ids) { this.selection = this.withGroups(ids); this.bus.emit('ui'); this.invalidate('overlay'); }
  selectedObjects() { return [...this.selection].map((id) => this.byId(id)).filter(Boolean); }

  clearPage() {
    const pg = this.page;
    if (!pg.objects.length) return;
    const free = pg.objects.filter((o) => !o.locked);
    if (!free.length) { this.toast('Everything left on this page is locked.'); return; }
    this.exec(removeCmd(this.note, pg.id, new Set(free.map((o) => o.id))));
    this.toast(`Page cleared${free.length < pg.objects.length ? ' except for what is locked' : ''}. Press Ctrl+Z to undo.`);
  }

  // patch: { bg?, paper?, notes? } on this page, or on every page, as one undo step
  setPageProps(patch, all = false) {
    const cmds = (all ? this.note.pages : [this.page]).map((p) => ({ op: 'pageProps', page: p.id, before: Object.fromEntries(Object.keys(patch).map((k) => [k, p[k]])), after: patch }))
      .filter((c) => Object.keys(patch).some((k) => (c.before[k] || '') !== (patch[k] || '')));
    if (cmds.length) { const at = this.pageIndex; this.exec(cmds.length === 1 ? cmds[0] : { op: 'batch', cmds }); this.pageIndex = at; }
  }

  // ---- notes: load, autosave, files ----
  setNote(note) {
    this.pruneAssets(note);
    this.note = note; this._thumbDirty = true;
    this.history = new History(note, { onChange: (c, how) => this.changed(c, how) });
    this.pageIndex = 0; this.cache.clear(); this.hidden.clear(); this.partly.clear(); this.selection.clear(); this.live = null; this._index = null;
    this.invalidate('bg', 'objects', 'live', 'overlay');
    if (this._kits !== this.activeKits.join()) this.kitsChanged();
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
  // opts.thumb: also refresh the board's preview picture now (otherwise at most every 10 s).
  async saveNow(opts = {}) {
    clearTimeout(this.saveTimer);
    if (!this.storage.ok) { this.setSaveState('off'); return; }
    this.setSaveState('saving');
    try {
      await this.storage.saveNote(this.note);
      const fresh = this._thumbFor !== this.note.id; // a board seen for the first time gets its preview at once
      if (fresh || (this._thumbDirty && (opts.thumb || Date.now() - (this._thumbAt || 0) > 10000))) this.saveThumb();
      this.setSaveState('saved');
    } catch (e) { console.error(e); this.setSaveState('error'); }
  }
  // Draws the preview now (so it shows this board even if another opens next), then encodes and
  // stores it in the background: opening a board never waits for the picture.
  saveThumb() {
    this._thumbDirty = false; this._thumbAt = Date.now(); this._thumbFor = this.note.id;
    const id = this.note.id, cv = this.drawThumb();
    cv.toBlob((blob) => {
      if (!blob) return;
      this.storage.saveThumb(id, blob).then(() => { this.thumbsSaved = (this.thumbsSaved || 0) + 1; this.bus.emit('boards'); }).catch(() => {});
    }, 'image/png');
  }
  // A small picture of the current page: its content fitted into w x h, on its paper.
  drawThumb(w = 360, h = 225) {
    const pg = this.page, b = this.contentBounds();
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d');
    let scale = 0.5, cx = 0, cy = 0;
    if (b) {
      const pad = 24, bw = b.x1 - b.x0 + 2 * pad, bh = b.y1 - b.y0 + 2 * pad;
      scale = Math.min(1, w / bw, h / bh); cx = (b.x0 + b.x1) / 2; cy = (b.y0 + b.y1) / 2;
    }
    const r = { x0: cx - w / 2 / scale, y0: cy - h / 2 / scale, x1: cx + w / 2 / scale, y1: cy + h / 2 / scale };
    ctx.setTransform(scale, 0, 0, scale, -r.x0 * scale, -r.y0 * scale);
    this.drawBackground(ctx, pg, r, scale);
    this.drawObjects(ctx, r, false);
    return cv;
  }
  async deleteBoard(id) {
    if (id === this.note.id) return false;
    await this.storage.deleteNote(id);
    this.bus.emit('board-deleted', id);
    this.bus.emit('boards');
    return true;
  }
  async newBoard(opts = {}) {
    await this.saveNow({ thumb: true });
    const n = newNote();
    this.usePaper(n);
    if (opts.cls) n.class = opts.cls;
    if (opts.title) n.title = opts.title;
    if (opts.kits) n.kits = opts.kits;
    this.setNote(n);
    await this.saveNow();
    this.toast(opts.cls ? `New lesson in ${opts.cls}.` : 'New board. Your previous board is still saved in this browser.');
  }
  // Open a board built elsewhere (e.g. a lesson made from marks), one fitted view per page.
  async openNewNote(note) {
    await this.saveNow({ thumb: true });
    this.setNote(note);
    for (let i = 0; i < note.pages.length; i++) { this.goToPage(i); this.fitToContent(); }
    this.goToPage(0);
    await this.saveNow();
  }
  // ---- classes: a board can belong to a class (note.class); Home groups lessons by class ----
  setBoardClass(cls) {
    this.note.class = cls || ''; this.note.updated = Date.now();
    this.scheduleSave(200); this.bus.emit('boards');
  }
  // Change a saved board without opening it (move to a class, rename a class).
  async patchBoard(id, patch) {
    if (id === this.note.id) { Object.assign(this.note, patch); await this.saveNow(); this.bus.emit('boards'); return; }
    const n = await this.storage.loadNote(id);
    if (!n) return;
    await this.storage.saveNote({ ...n, ...patch });
    await this.storage.setLastNoteId(this.note.id); // saving another board must not change which opens next
    this.bus.emit('boards');
  }
  // A copy of a saved board (e.g. last year's lesson for this year's class). Not opened.
  async duplicateBoard(id, cls) {
    if (id === this.note.id) await this.saveNow();
    const n = await this.storage.loadNote(id);
    if (!n) return null;
    const now = Date.now(), copy = { ...structuredClone(n), id: newNote().id, title: n.title + ' (copy)', created: now, updated: now };
    if (cls !== undefined) copy.class = cls;
    delete copy.driveFileId; delete copy.driveModified;
    await this.storage.saveNote(copy);
    if (id !== this.note.id) await this.storage.setLastNoteId(this.note.id);
    const thumb = await this.storage.loadThumb(id).catch(() => null);
    if (thumb) await this.storage.saveThumb(copy.id, thumb);
    this.bus.emit('boards');
    return copy;
  }
  // Open another board saved in this browser.
  async openBoard(id) {
    if (id === this.note.id) return;
    try {
      const saved = await this.storage.loadNote(id);
      if (!saved) { this.toast('That board is no longer saved here.', 5000); return; }
      await this.saveNow({ thumb: true });
      this.setNote(migrate(saved, this.types));
      await this.saveNow();
      this.toast(`Opened "${this.note.title}".`);
    } catch (e) {
      console.error(e);
      this.toast('Could not open that board: ' + e.message, 6000);
    }
  }

  // The board colour the teacher starts new boards with
  usePaper(note) { const p = this.settings.get().paper; if (p && PAPERS[p]) for (const pg of note.pages) pg.paper ??= p; }

  // A ready-made board from a module (Board menu, or ?sample=<id> in the address).
  // A template's build() gives the objects of one page, or (plan: true) whole pages.
  async openTemplate(id, { cls = '', title } = {}) {
    const t = typeof id === 'object' ? id : this.templates.find((x) => x.id === id);
    if (!t) { this.toast('No sample called "' + id + '".', 5000); return false; }
    await this.saveNow({ thumb: true });
    let note = newNote();
    note.title = title || t.title; note.class = cls;
    if (t.plan) { note.pages = t.build().map((p) => ({ ...newPage(p.bg), ...(p.grid ? { grid: p.grid } : {}), objects: p.objects, ...(p.notes ? { notes: p.notes } : {}) })); note.assets = structuredClone(t.assets || {}); if (t.v) note = migrate({ ...note, v: t.v }, this.types); } else note.pages[0].objects = t.build();
    this.usePaper(note); this.setNote(note);
    for (let i = note.pages.length - 1; i >= 0; i--) { this.goToPage(i); this.fitToContent(); }
    if (t.tool && this.tools.has?.(t.tool)) this.setTool(t.tool);
    await this.saveNow();
    this.toast(t.plan ? `New lesson from "${t.title}"${cls ? ` in ${cls}` : ''}. Your previous board is still saved.` : `Opened sample "${t.title}". ${t.hint || ''} Your previous board is still saved.`, 7000);
    return true;
  }
  contentBounds() {
    let b = null;
    for (const o of this.page.objects) {
      const c = this.prep(o);
      if (!c) continue;
      b = b ? { x0: Math.min(b.x0, c.bounds.x0), y0: Math.min(b.y0, c.bounds.y0), x1: Math.max(b.x1, c.bounds.x1), y1: Math.max(b.y1, c.bounds.y1) } : { ...c.bounds };
    }
    return b;
  }
  // Fit the page's content on screen, clear of the toolbars.
  fitToContent() { this.fitTo(this.contentBounds()); }
  fitTo(b, { pad = 30, max = 1.5, below = 0 } = {}) {
    if (!b) return;
    const { w, h } = this.layers, phone = w <= 900;
    const left = w > 1100 ? 250 : 70, right = 20, top = phone ? 90 : 96, bottom = (phone ? 190 : 90) + below;
    const aw = Math.max(100, w - left - right), ah = Math.max(100, h - top - bottom);
    const bw = b.x1 - b.x0 + 2 * pad, bh = b.y1 - b.y0 + 2 * pad;
    const zoom = Math.max(0.3, Math.min(max, aw / bw, ah / bh)), v = this.page.view;
    v.zoom = zoom;
    v.x = (b.x0 + b.x1) / 2 - (left + aw / 2) / zoom;
    v.y = (b.y0 + b.y1) / 2 - (top + ah / 2) / zoom;
    this.invalidate('bg', 'objects', 'overlay'); this.bus.emit('view');
  }
  // Subject and tags, for finding the board again.
  setBoardInfo(patch) { Object.assign(this.note, patch); this.note.updated = Date.now(); this.scheduleSave(400); }
  renameBoard(title) {
    this.note.title = title.trim() || 'Untitled board';
    this.note.updated = Date.now();
    this.scheduleSave(400);
  }
  download(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  exportFile() { this.download(new Blob([serialise(this.note)], { type: 'application/json' }), fileName(this.note)); }
  async importFile(file) {
    try {
      const note = parse(await file.text(), this.types);
      await this.saveNow({ thumb: true });
      this.setNote(note);
      await this.saveNow();
      this.toast(`Opened "${note.title}".`);
    } catch (e) {
      this.toast(e.message || 'Could not open that file.', 6000);
    }
  }

  // Current page as a PNG: everything drawn, plus a margin; no toolbar, selection or laser.
  async exportPNG() {
    await this.ready();
    const pg = this.page;
    const b = this.contentBounds() || this.view.visible();
    const pad = 40, r = { x0: b.x0 - pad, y0: b.y0 - pad, x1: b.x1 + pad, y1: b.y1 + pad };
    const w = r.x1 - r.x0, h = r.y1 - r.y0, scale = Math.min(2, 8000 / Math.max(w, h));
    const cv = document.createElement('canvas');
    cv.width = Math.ceil(w * scale); cv.height = Math.ceil(h * scale);
    const ctx = cv.getContext('2d');
    ctx.setTransform(scale, 0, 0, scale, -r.x0 * scale, -r.y0 * scale);
    this.drawBackground(ctx, pg, r, scale);
    this.drawObjects(ctx, r, false);
    const name = fileName(this.note).replace(/\.(chalklab|teachkit)\.json$/, '') + `-page-${this.pageIndex + 1}.png`;
    cv.toBlob((blob) => blob && this.download(blob, name), 'image/png');
  }

  // ---- pages ----
  goToPage(i) {
    i = clamp(i, 0, this.note.pages.length - 1);
    if (i === this.pageIndex) return;
    this.pageIndex = i; this.hover = null; this.selection.clear(); this._index = null;
    this.invalidate('bg', 'objects', 'live', 'overlay');
    this.bus.emit('ui'); this.bus.emit('view');
  }
  prevPage() { this.goToPage(this.pageIndex - 1); }
  nextPage() {
    if (this.pageIndex === this.note.pages.length - 1) {
      this.exec({ op: 'addPage', pageObj: newPage(this.page.bg, this.page.paper), index: this.note.pages.length });
    }
    this.goToPage(this.pageIndex + 1);
  }

  // ---- view ----
  zoomBy(f) { this.view.zoomAt(this.layers.w / 2, this.layers.h / 2, f); }
  zoomReset() { this.zoomBy(1 / this.view.v.zoom); }

  // ---- ui hooks ----
  setHover(h) { this.hover = h; this.invalidate('overlay'); }
  setCursor(c) { this.board.style.cursor = c || this.tool?.cursor || ''; }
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
  invalidate(...names) {
    names.forEach((n) => this.dirty.add(n));
    if (!this.raf) this.raf = requestAnimationFrame(() => this.render());
  }

  // Redraw the objects in one part of the page only (world units). For the eraser on very full pages.
  invalidateArea(b) {
    const a = this.area;
    this.area = a ? { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) } : { ...b };
    this.invalidate('area');
  }

  render() {
    this.raf = 0;
    const d = this.dirty; this.dirty = new Set();
    if (d.has('bg')) this.renderBg();
    if (d.has('objects')) this.renderObjects(); else if (d.has('area')) this.renderArea(this.area);
    this.area = null;
    if (d.has('live')) this.renderLive();
    if (d.has('overlay')) this.renderOverlay();
    this.mirror?.(d); // the students' window, when it is open
  }

  // Run fn with page i as the current one (for exports), then put things back. fn must be synchronous.
  withPage(i, fn) {
    const was = this.pageIndex;
    this.pageIndex = i; this._index = null;
    try { return fn(); } finally { this.pageIndex = was; this._index = null; }
  }

  // Colours as this board shows them (for the swatches, the text editor and the pen's cursor)
  ink(c) { return isDark(this.page) ? darkInk(c) : c; }

  // With `paper` (white, for printing) a dark board comes out as dark ink on that paper.
  drawBackground(ctx, pg, r, zoom, paper) {
    const dark = !paper && isDark(pg);
    adapt(ctx, false);
    ctx.fillStyle = paper || paperColor(pg);
    ctx.fillRect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0);
    adapt(ctx, dark); // what is drawn next goes on this board
    if (pg.bg === 'plain') return;
    const g = pg.grid || 20;
    const lines = (step, color, vertical = true) => {
      if (step * zoom < 5) return;
      ctx.beginPath();
      for (let y = Math.floor(r.y0 / step) * step; y <= r.y1; y += step) { ctx.moveTo(r.x0, y); ctx.lineTo(r.x1, y); }
      if (vertical) for (let x = Math.floor(r.x0 / step) * step; x <= r.x1; x += step) { ctx.moveTo(x, r.y0); ctx.lineTo(x, r.y1); }
      ctx.strokeStyle = dark ? DARK_LINES[color] : color; ctx.lineWidth = 1 / zoom; ctx.stroke();
    };
    if (pg.bg === 'grid') { lines(g, '#e6e8ec'); lines(g * 5, '#d3d8df'); }
    else if (pg.bg === 'graph') { lines(g / 4, '#e3eef3'); lines(g, '#c5dde8'); lines(g * 5, '#9fc6d8'); }
    else if (pg.bg === 'lined') { lines(g * 1.6, '#cfdcec', false); }
  }

  // skipHidden false = for a file or picture: this.printing lets types leave their buttons out
  drawObjects(ctx, vis, skipHidden = true) {
    this.printing = !skipHidden;
    for (const pass of [0, 1, 2]) {
      for (const o of this.page.objects) {
        if (skipHidden && this.hidden.has(o.id)) continue;
        const t = this.types.get(o.type);
        if (!t || this.zOf(o) !== pass) continue;
        const c = this.prep(o);
        if (!c || !intersects(c.bounds, vis)) continue;
        const dark = ctx.dark;
        if (dark && t.ownPaper) ctx.dark = false; // pictures, notes and simulations bring their own background
        const part = skipHidden && this.partly.get(o.id);
        if (part) part(ctx); else t.render(ctx, o, c, this);
        if (dark) ctx.dark = true;
      }
    }
    this.printing = false;
  }

  renderBg() {
    const L = this.layers.bg, v = this.page.view;
    this.layers.world(L, v);
    this.drawBackground(L.ctx, this.page, this.view.visible(), v.zoom);
  }

  renderObjects() {
    const L = this.layers.objects;
    this.layers.clear(L);
    this.layers.world(L, this.page.view);
    adapt(L.ctx, isDark(this.page));
    this.drawObjects(L.ctx, this.view.visible());
  }

  // Whole device pixels, so no seam shows. The margin covers ink outside an object's bounds (shadows, thick ends).
  renderArea(b) {
    const L = this.layers.objects, c = L.ctx, d = this.layers.dpr, M = 24, a = this.view.toScreen(b.x0 - M, b.y0 - M), z = this.view.toScreen(b.x1 + M, b.y1 + M);
    const x0 = Math.max(0, Math.floor(a.sx * d)), y0 = Math.max(0, Math.floor(a.sy * d)), x1 = Math.min(L.canvas.width, Math.ceil(z.sx * d)), y1 = Math.min(L.canvas.height, Math.ceil(z.sy * d));
    if (x1 <= x0 || y1 <= y0) return;
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); c.rect(x0, y0, x1 - x0, y1 - y0); c.clip(); c.clearRect(x0, y0, x1 - x0, y1 - y0);
    this.layers.world(L, this.page.view);
    this.drawObjects(c, { x0: b.x0 - 2 * M, y0: b.y0 - 2 * M, x1: b.x1 + 2 * M, y1: b.y1 + 2 * M });
    c.restore();
  }

  renderLive() {
    const L = this.layers.live;
    this.layers.clear(L);
    if (!this.live) return;
    this.layers.world(L, this.page.view);
    adapt(L.ctx, isDark(this.page));
    this.live(L.ctx);
  }

  renderOverlay() {
    const L = this.layers.overlay, ctx = L.ctx, h = this.hover;
    this.layers.clear(L);
    this.layers.screen(L);
    if (this.selection.size) this.drawSelection(ctx);
    for (const fn of this.overlays) fn(ctx);
    const tool = this.activeTool || this.tool;
    tool?.drawOverlay?.(ctx, this);
    if (!h || !tool?.cursorRadius) return;
    if (this.activeTool && !tool.showCursorWhileActive) return;
    const r = Math.max(1.5, tool.cursorRadius());
    ctx.beginPath(); ctx.arc(h.sx, h.sy, r, 0, Math.PI * 2);
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.stroke();
    ctx.lineWidth = 1.25; ctx.strokeStyle = this.ink(tool.cursorColor?.() || '#555'); ctx.stroke();
  }

  // Selected things: each gets a blue tint, a solid outline and corner marks, so it is plain
  // which ones are picked; several get a dashed box round the lot with a count.
  drawSelection(ctx) {
    const boxes = [], groups = new Map(); // a group shows one frame, not one per piece
    for (const o of this.selectedObjects()) {
      const b = this.prep(o)?.bounds;
      if (!b || this.inUse(o)) continue; // a running simulation is shown without its frame
      const a = this.view.toScreen(b.x0, b.y0), z = this.view.toScreen(b.x1, b.y1);
      const r = { x: a.sx - 5, y: a.sy - 5, w: z.sx - a.sx + 10, h: z.sy - a.sy + 10, clear: this.hasControls(o) }, g = o.group && groups.get(o.group);
      if (g) { const x1 = Math.max(g.x + g.w, r.x + r.w), y1 = Math.max(g.y + g.h, r.y + r.h); g.x = Math.min(g.x, r.x); g.y = Math.min(g.y, r.y); g.w = x1 - g.x; g.h = y1 - g.y; g.clear = true; continue; }
      if (o.group) groups.set(o.group, r);
      boxes.push(r); // graphs and simulations stay easy to see
    }
    if (!boxes.length) return;
    ctx.save();
    for (const r of boxes) {
      ctx.fillStyle = 'rgba(31, 91, 216, .10)'; if (!r.clear) ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.strokeRect(r.x, r.y, r.w, r.h);
      ctx.lineWidth = 2; ctx.strokeStyle = '#1f5bd8'; ctx.strokeRect(r.x, r.y, r.w, r.h);
      ctx.fillStyle = '#1f5bd8';
      for (const [cx, cy] of [[r.x, r.y], [r.x + r.w, r.y], [r.x, r.y + r.h], [r.x + r.w, r.y + r.h]]) ctx.fillRect(cx - 3.5, cy - 3.5, 7, 7);
    }
    if (boxes.length > 1) {
      const x0 = Math.min(...boxes.map((r) => r.x)) - 6, y0 = Math.min(...boxes.map((r) => r.y)) - 6;
      const x1 = Math.max(...boxes.map((r) => r.x + r.w)) + 6, y1 = Math.max(...boxes.map((r) => r.y + r.h)) + 6;
      ctx.setLineDash([6, 4]); ctx.lineWidth = 1.5; ctx.strokeStyle = '#1f5bd8'; ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
      ctx.setLineDash([]);
      const label = `${boxes.length} selected`;
      ctx.font = '600 12px system-ui, sans-serif';
      const tw = ctx.measureText(label).width + 14, ty = y0 > 26 ? y0 - 24 : y1 + 4;
      ctx.fillStyle = '#1f5bd8'; ctx.beginPath(); ctx.roundRect?.(x0, ty, tw, 20, 10) ?? ctx.rect(x0, ty, tw, 20); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(label, x0 + 7, ty + 10.5);
    }
    ctx.restore();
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
    this.setCursor(null);
    this.bus.emit('ui');
    return this.restore().then(() => this.openFromAddress());
  }

  // ?sample=<id> opens a ready-made board once, then the address is cleaned so a reload keeps your work.
  async openFromAddress() {
    const q = new URLSearchParams(location.search), id = q.get('sample');
    if (!id) return;
    q.delete('sample');
    history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
    if (await this.openTemplate(id)) this.bus.emit('show-tab', 'board');
  }

  key(e) {
    if (this.suspended) return; // another tab is showing
    if (e.target.closest?.('input,select,textarea,[contenteditable]')) return;
    const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (mod) {
      if (k === 's') { e.preventDefault(); this.saveNow().then(() => this.toast(this.storage.ok ? 'Saved in this browser.' : 'Saving is blocked in this browser. Use Board > Save to file.')); }
      else if (k === 'z') { e.preventDefault(); e.shiftKey ? this.redo() : this.undo(); }
      else if (k === 'y') { e.preventDefault(); this.redo(); }
      else if (k === 'a') { e.preventDefault(); this.setTool('select'); this.select(this.page.objects.filter((o) => !o.locked).map((o) => o.id)); }
      else if (this.keys.has('ctrl+' + k) && this.keys.get('ctrl+' + k)(e) !== false) e.preventDefault();
      else if (k === '=' || k === '+') { e.preventDefault(); this.zoomBy(1.25); }
      else if (k === '-') { e.preventDefault(); this.zoomBy(0.8); }
      else if (k === '0') { e.preventDefault(); this.zoomReset(); }
      return;
    }
    if (e.altKey) return;
    if (k === ' ') { e.preventDefault(); this.input.space = true; if (!this.input.pan) this.setCursor('grab'); return; }
    if (e.key === 'PageDown') { e.preventDefault(); this.nextPage(); return; }
    if (e.key === 'PageUp') { e.preventDefault(); this.prevPage(); return; }
    if ((k === 'delete' || k === 'backspace') && this.selection.size) { e.preventDefault(); this.deleteSelection(); return; }
    if (k === 'escape') { if (this.selection.size) this.select([]); this.bus.emit('escape'); return; }
    if (k === 'h') { this.toggleClean(); return; }
    if (this.keys.has(k) && this.keys.get(k)(e) !== false) return;
    for (const t of this.tools.values()) if (t.key === k && this.kitOn(t.kit)) { this.setTool(t.id); return; }
  }
}
