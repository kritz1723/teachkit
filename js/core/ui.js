// Toolbar UI, built from what modules register:
//   left rail = tools; top centre = options for the active tool; top right = board actions;
//   bottom right = save state, undo/redo, pages, zoom.
// A tool can describe its options statically (colors, widths, kinds) or via options().
import { More, MORE } from './more.js';
import { changeBoard, kitNames, startBoard } from './kits.js';
import { subjects, sections, partOptions, isLong, howMany, topicsOf, topicCards, search, offKits } from './catalog.js';
import { icons } from './icons.js';
import { toolIcons } from './toolicons.js';
import { DRAW, LOOK_ICON, docked, barItems, isBar, setLook, trayHtml } from './look.js';
import { PAPERS, COLOR_NAMES } from './ink.js';
import { buildText } from '../build.js';
import { classes, askNewClass } from '../shell/classes.js';
import { parseTags } from '../shell/library.js';
import { openPdfDialog } from '../shell/export.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export class UI {
  constructor(app) {
    this.app = app;
    const r = app.root;
    this.rail = r.querySelector('#rail');
    this.opts = r.querySelector('#opts');
    this.top = r.querySelector('#top');
    this.pager = r.querySelector('#pager');
    this.dock = r.querySelector('#dock');
    // how much of the screen's foot or left side the bar takes: menus and class tools keep clear of it (app.css)
    new ResizeObserver(() => {
      const w = this.dock.offsetWidth, h = this.dock.offsetHeight, bar = isBar(app), v = (k, n) => (n ? r.style.setProperty(k, n + 'px') : r.style.removeProperty(k));
      v('--dock', bar && h ? h + 12 : 0); v('--side', !bar && w ? w + 8 : 0); this.placeOpts();
    }).observe(this.dock);
    this.panel = r.querySelector('#settings');
    this.menu = r.querySelector('#menu');
    this.ins = r.querySelector('#insert');
    this.toastEl = r.querySelector('#toast');
    for (const el of [this.rail, this.opts, this.top, this.pager, this.panel, this.menu, this.ins, r.querySelector('#reveal')]) {
      el.addEventListener('click', (e) => this.click(e));
    }
    this.ins.addEventListener('input', (e) => { if (e.target.id === 'ins-find') this.insFilter(); });
    r.classList.toggle('look-bar', isBar(app));
    this.buildPager();
    this.buildPanel();
    this.buildMenu();
    this.more = new More(app, this);
    app.bus.on('ui', () => this.refresh());
    app.bus.on('view', () => { this.refreshPager(); this.placeOpts(); });
    app.bus.on('tool', () => { this.optsShut = false; if (DRAW.includes(app.toolId)) this.lastDraw = app.toolId; });
    new ResizeObserver(() => this.placeOpts()).observe(this.opts); addEventListener('resize', () => this.placeOpts());
    addEventListener('pointermove', (e) => { if (!e.buttons) this.opts.classList.remove('busy'); }, true); // a lift that never came
    // once a tool is used its options close (press its button to open them again); those of a picked
    // thing hide while the pen is down
    app.board.addEventListener('pointerdown', (e) => { if (e.button === 2) return; this.opts.classList.add('busy'); this.optsShut ||= 'used'; if (this.opts.classList.contains('tray')) this.opts.classList.add('low'); else if (!this.opts.classList.contains('picked')) this.opts.hidden = true; }, true);
    this.opts.addEventListener('input', (e) => { if (e.target.dataset.custom != null && app.toolId !== 'select') app.style[app.toolId].color = e.target.value; }); // any colour
    this.opts.addEventListener('change', (e) => { if (e.target.dataset.custom != null) { const t = app.tool, c = e.target.value; if (t.onColor) t.onColor(c); else app.style[app.toolId].color = c; this.refresh(); } });
    for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { this.opts.classList.remove('busy'); requestAnimationFrame(() => this.placeOpts()); }, true);
    app.bus.on('input', () => this.refreshStatus());
    app.bus.on('save', () => this.refreshSave());
    app.bus.on('note', () => { this.titleEl.value = app.note.title; });
    app.bus.on('kits', () => { this.buildPanel(); this.buildMenu(); this.titleEl.value = app.note.title; if (!this.ins.hidden) this.showInsert(true); });
    app.bus.on('update', () => this.refreshUpdate());
    app.bus.on('toast', ({ msg, ms }) => this.toast(msg, ms));
    app.bus.on('escape', () => { this.showPanel(false); this.showMenu(false); this.showInsert(false); r.querySelector('#editor').hidden = true; });
  }

  btn(act, icon, label, { on, arg, dis, key, text } = {}) {
    return `<button class="btn${text ? ' txt' : ''}${on ? ' on' : ''}" data-act="${act}"${arg != null ? ` data-arg="${esc(arg)}"` : ''}
      title="${esc(label)}${key ? ` (${key})` : ''}" aria-label="${esc(label)}"${on ? ' aria-pressed="true"' : ''}${dis ? ' disabled' : ''}>${icon}${text ? `<span>${esc(text)}</span>` : ''}</button>`;
  }

  refresh() {
    const a = this.app;
    const { items, extra } = this.more.rail(), y = this.rail.scrollTop, one = (id) => {
      const x = a.tools.get(id), c = a.style[id]?.color;
      if (!x) { const e = this.more.entry(id); return this.btn('pinned', id === 'ins:table' ? toolIcons.table : e.icon, e.label, { arg: id }); }
      return this.btn('tool', x.icon, x.label, { on: id === a.toolId, arg: id, key: x.key?.toUpperCase() }).replace('<button', `<button${c ? ` style="--tc:${a.ink(c)}"` : ''}`);
    };
    const barOne = (id) => { // the same pictures as at the side; one button for everything that draws, in the colour in use
      if (id === 'draw') { const d = DRAW.includes(a.toolId) ? a.toolId : this.lastDraw || 'pen', c = a.style[d]?.color; return this.btn('draw', a.tools.get(d).icon, 'Draw: pen, marker, highlighter, brush, eraser', { on: d === a.toolId }).replace('<button', `<button${c ? ` style="--tc:${a.ink(c)}"` : ''}`); }
      return one(id) + (id === 'hand' ? '<span class="sep"></span>' : '');
    };
    if (isBar(a) && !a.settings.get().pins) items.splice(items.indexOf('shapes') + 1, 0, 'ins:table');
    this.rail.innerHTML = (isBar(a) ? barItems([...items, ...extra]).map(barOne) : [...items, ...extra].map(one)).join('') + this.btn('more', MORE, 'More tools: find any tool, choose what stays here', { on: !this.more.el.hidden });
    this.rail.scrollTop = y;
    this.refreshOpts();
    this.top.innerHTML = `
      ${this.btn('menu', icons.folder, 'Board: save, open, image, new', { on: !this.menu.hidden })}
      ${a.visibleInserts.length ? this.btn('insert', icons.insert, 'Insert: tools for every subject', { on: !this.ins.hidden, text: 'Insert' }) : ''}
      ${a.topActions.map((x) => this.btn('top', x.icon, x.label, { arg: x.act })).join('')}
      ${this.btn('bg', icons.grid, `Board colour and lines: ${PAPERS[a.page.paper || '']?.label || 'Whiteboard'}`)}
      ${this.btn('clear', icons.trash, 'Clear page')}
      ${this.btn('look', LOOK_ICON, isBar(a) ? 'Switch to the side toolbar' : 'Switch to the bottom toolbar with the pen tray')}
      ${this.btn('settings', icons.gear, 'Settings', { on: !this.panel.hidden })}
      ${this.btn('hide', icons.hide, 'Hide toolbar', { key: 'H' })}`;
    this.undoEl.disabled = !a.history.canUndo;
    this.redoEl.disabled = !a.history.canRedo;
    this.refreshPager();
  }

  refreshOpts() {
    const a = this.app, t = a.tool, st = a.style[a.toolId] || {};
    const o = t.options ? t.options() : { kinds: t.kinds, colors: t.colors, widths: t.widths };
    const parts = [], tray = isBar(a) && DRAW.includes(a.toolId);
    const custom = t.custom && o.colors && (a.toolId !== 'select' || o.colors === t.colors), now = o.color ?? st.color, own = custom && now && !o.colors.includes(now);
    if (a.pens?.now) parts.push(a.pens.html());
    if (o.kinds) parts.push(o.kinds.map((k, i) => (k.group && k.group !== o.kinds[i - 1]?.group ? `<b class="cap">${esc(k.group)}</b>` : '') + this.btn('kind', k.icon, k.label, { text: k.text, on: (o.kind ?? st.kind) === k.id, arg: k.id })).join(''));
    if (o.colors) parts.push(o.colors.map((c) =>
      `<button class="sw${(o.color ?? st.color) === c ? ' on' : ''}" data-act="color" data-arg="${c}" style="--c:${a.toolId === 'sticky' || a.toolId === 'cover' ? c : a.ink(c)}" title="${COLOR_NAMES[c] || 'Colour'}" aria-label="${COLOR_NAMES[c] || 'Colour ' + c}"></button>`).join('') + (custom ? `<label class="sw any${own ? ' on' : ''}" title="Any colour"${own ? ` style="--c:${a.ink(now)}"` : ''}><input type="color" data-custom aria-label="Any colour" value="${/^#[0-9a-f]{6}$/i.test(now) ? now : '#1f5bd8'}"></label>` : ''));
    if (o.widths) parts.push(o.widths.map((w, i) =>
      `<button class="wd${(o.width ?? st.w) === w ? ' on' : ''}" data-act="width" data-arg="${w}" title="Thickness ${i + 1}" aria-label="Thickness ${i + 1}"><i style="--d:${4 + i * (o.widths.length > 3 ? 4 : 6)}px"></i></button>`).join(''));
    const acts = (l) => l.map((x) => this.btn('action', x.icon || '', x.label, { arg: x.act, text: x.text, on: x.on })).join('');
    if (o.actions?.length) parts.push(acts(o.actions));
    for (const g of o.sets || []) parts.push(`<b class="cap">${esc(g.label)}</b>${acts(g.actions)}`);
    if (o.hint) parts.push(`<span class="hint">${esc(o.hint)}</span>`);
    this.opts.innerHTML = (tray ? `<div class="tray-pens">${trayHtml(a)}</div><div class="tray-set">` : '') + parts.map((p) => `<div class="og">${p}</div>`).join('<span class="sep"></span>') + (tray ? '</div>' : '');
    this.opts.classList.toggle('tray', tray); this.opts.classList.toggle('low', tray && this.optsShut === 'used');
    this.opts.classList.toggle('wide', isBar(a) && !tray && (o.sets || []).length > 1);
    const picked = a.toolId === 'select' && a.selection.size > 0;
    this.opts.classList.toggle('picked', picked);
    const using = picked && a.selectedObjects().every((o) => a.inUse(o)); // a simulation that is running
    this.opts.hidden = !parts.length || using || (((tray ? this.optsShut === true : this.optsShut) || !this.more.el.hidden) && !picked);
    this.placeOpts();
  }

  // The options sit right beside what they belong to: the picked thing, or the button of the tool in
  // use. Pressing that button again puts them away.
  placeOpts() {
    const el = this.opts, a = this.app, W = a.root.clientWidth, H = a.root.clientHeight, w = el.offsetWidth, h = el.offsetHeight;
    if (!w) return;
    const rail = this.rail.getBoundingClientRect(), clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v)), bar = isBar(a);
    const dock = docked(a) ? this.dock.getBoundingClientRect() : null; // all in one bar: the top is free
    const top = dock ? 12 : Math.max(this.top.getBoundingClientRect().bottom, 54) + 8, x0 = bar ? 8 : (dock || rail).right + 8;
    let x = x0, y;
    if (el.classList.contains('picked')) {
      el.style.maxHeight = '';
      const bs = a.selectedObjects().map((o) => a.prep(o)?.bounds).filter(Boolean); if (!bs.length) return;
      const p = a.view.toScreen(Math.min(...bs.map((b) => b.x0)), Math.min(...bs.map((b) => b.y0))), q = a.view.toScreen(Math.max(...bs.map((b) => b.x1)), Math.max(...bs.map((b) => b.y1)));
      const side = a.root.querySelector('#inspect:not([hidden])')?.getBoundingClientRect(), beside = side && side.left > W / 2, right = beside ? side.left - 8 : W - 8;
      const low = Math.min(dock ? (bar ? dock.top : H) : this.pager.getBoundingClientRect().top, side && !beside ? side.top : H, bar && !dock ? rail.top : H) - 8;
      const m = Math.max(0, ...a.selectedObjects().map((o) => a.types.get(o.type)?.margin || 0)); // room for a type's own handles
      const up = p.sy - h - m - (a.selectedObjects().every((o) => a.types.get(o.type)?.rotate) ? 46 : 14);
      y = q.sy + Math.max(m, ...a.selectedObjects().map((o) => a.types.get(o.type)?.below?.(o) || 0)) + 16; // under it, or over it (clear of its turning handle), or over its lower edge
      if (y + h > low || (bar && up >= top)) y = up >= top ? up : low - h; // with the bar at the bottom: over it when there is room
      x = clamp((p.sx + q.sx) / 2 - w / 2, x0, Math.max(x0, right - w)); y = clamp(y, top, Math.max(top, low - h));
    } else if (bar) { // over the bar, above the button in use; clear of the page buttons
      const b = this.rail.querySelector('.btn.on')?.getBoundingClientRect() || rail, pg = this.pager.getBoundingClientRect(), tray = el.classList.contains('tray');
      x = clamp((tray ? (rail.left + rail.right) / 2 : (b.left + b.right) / 2) - w / 2, 8, Math.max(8, W - w - 8));
      const low = (dock ? dock.top : Math.min(rail.top, x + w + 8 > pg.left ? pg.top : H)) - 8;
      el.style.maxHeight = low - top + 'px'; y = Math.max(top, low - h);
    } else {
      const b = this.rail.querySelector('.btn.on')?.getBoundingClientRect() || rail;
      const pg = this.pager.getBoundingClientRect(), low = !dock && pg.left < x0 + w + 8 ? pg.top - 8 : H - 12;
      el.style.maxHeight = low - top + 'px'; y = clamp(b.top - 6, top, Math.max(top, low - h));
    }
    el.style.left = Math.round(x) + 'px'; el.style.top = Math.round(y) + 'px';
  }

  buildPager() {
    this.pager.innerHTML = `
      <span class="save" data-state="saved" title="Autosave"></span>
      <span class="sep"></span>
      ${this.btn('undo', icons.undo, 'Undo', { key: 'Ctrl+Z' })}
      ${this.btn('redo', icons.redo, 'Redo', { key: 'Ctrl+Y' })}
      <span class="sep"></span>
      ${this.btn('prev', icons.prev, 'Previous page', { key: 'PageUp' })}
      <button class="pg" data-act="pages" title="All pages"></button>
      ${this.btn('next', icons.next, 'Next page', { key: 'PageDown' })}
      <span class="sep"></span>
      <span class="zm">${this.btn('zoomout', icons.minus, 'Zoom out', { key: 'Ctrl+-' })}</span>
      <button class="zv" data-act="zoomreset" title="Reset zoom (Ctrl+0)"></button>
      <span class="zm">${this.btn('zoomin', icons.plus, 'Zoom in', { key: 'Ctrl++' })}</span>
      <span class="zm">${this.btn('zoomarea', icons.zoomarea, 'Zoom to an area', { key: 'Z' })}</span>`;
    const q = (s) => this.pager.querySelector(s);
    this.pgEl = q('.pg'); this.saveEl = q('.save'); this.zvEl = q('.zv'); this.zaEl = q('[data-act=zoomarea]');
    this.prevEl = q('[data-act=prev]'); this.nextEl = q('[data-act=next]');
    this.undoEl = q('[data-act=undo]'); this.redoEl = q('[data-act=redo]');
  }

  refreshPager() {
    const a = this.app, n = a.note.pages.length, i = a.pageIndex, last = i === n - 1;
    this.pgEl.textContent = `${i + 1} / ${n}`; this.pgEl.setAttribute('aria-label', `Page ${i + 1} of ${n}. Show all pages`);
    this.zvEl.textContent = Math.round(a.view.v.zoom * 100) + '%';
    if (a.zoomArea) {
      const back = !!a.zoomArea.back, t = back ? 'Back to the whole view' : 'Zoom to an area';
      this.zaEl.innerHTML = back ? icons.zoomback : icons.zoomarea; this.zaEl.title = t + (back ? ' (Esc)' : ' (Z)'); this.zaEl.setAttribute('aria-label', t); this.zaEl.classList.toggle('on', back || a.toolId === 'zoomarea');
    }
    this.prevEl.disabled = i === 0;
    this.nextEl.innerHTML = last ? icons.pageadd : icons.next;
    this.nextEl.title = last ? 'New page (PageDown)' : 'Next page (PageDown)';
    this.nextEl.setAttribute('aria-label', last ? 'New page' : 'Next page');
  }

  refreshSave() {
    const s = this.app.saveState;
    this.saveEl.dataset.state = s;
    this.saveEl.textContent = { saved: 'Saved', pending: 'Saving…', saving: 'Saving…', error: 'Not saved', off: 'Not saving' }[s];
    this.saveEl.title = s === 'off' ? 'This browser blocks local saving. Use Board > Save to file.'
      : s === 'error' ? 'Saving failed. Use Board > Save to file to keep a copy.' : 'Saved automatically in this browser';
  }

  buildPanel() {
    const s = this.app.settings.get();
    this.panel.innerHTML = `
      <h2>Settings</h2>
      <label class="row"><span>Pen pressure</span><input type="checkbox" id="s-pressure"${s.pressure ? ' checked' : ''}></label>
      <label class="row col"><span>Smoothing <output id="s-smooth-v"></output></span>
        <input type="range" id="s-smoothing" min="0" max="1" step="0.05" value="${s.smoothing}"></label>
      <label class="row"><span>Toolbar</span><select id="s-look"><option value="side">Down the side</option><option value="bar">Along the bottom, with a pen tray</option></select></label>
      <label class="row"><span>Pen side button</span><select id="s-barrel">
        <option value="erase">Erases while held</option><option value="wheel">Opens the tool wheel</option><option value="none">Does nothing</option></select></label>
      <label class="row"><span>Finger draws</span><select id="s-touch">
        <option value="auto">Until a pen is used</option><option value="always">Always</option><option value="never">Never</option></select></label>
      <label class="row"><span>Low-latency ink<small>Experimental. Turn off if the board goes black.</small></span><input type="checkbox" id="s-lowlat"${s.lowLatency ? ' checked' : ''}></label>
      ${this.app.kits.length ? `<h3>My tool kits</h3><p class="tip">Your usual set. A board can have its own: Insert, then Kits.</p>
      ${this.app.kits.map((k) => `<label class="row"><span>${esc(k.label)}<small>${esc(k.about || '')}</small></span><input type="checkbox" data-kit="${esc(k.id)}"${this.app.usualKits.includes(k.id) ? ' checked' : ''}></label>`).join('')}
      <label class="row"><span>Ask which kits for each new board</span><input type="checkbox" id="s-askkits"${s.askKits !== false ? ' checked' : ''}></label>` : ''}
      ${this.app.extraSettings.filter((x) => this.app.kitOn(x.kit)).map((x) => `<label class="row"><span>${esc(x.label)}</span><select data-extra="${esc(x.key)}">${x.options.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('')}</select></label>`).join('')}
      <div class="status" id="s-status">Move your pen over the board to test it.</div>
      <p class="tip">Pen tablet on Windows drawing with no pressure? Turn on <b>Windows Ink</b> in the tablet's settings (Wacom: Tablet Properties, Mapping), then reload.</p>
      <h3>Software</h3>
      <p class="tip build">${esc(buildText())} · <a href="#" data-act="feedback">Send feedback</a></p>
      <div class="acts"><button class="act" data-act="update" id="s-update">Check for updates</button></div>
      <button class="close" data-act="settings">Done</button>`;
    const $ = (id) => this.panel.querySelector('#' + id);
    $('s-look').value = isBar(this.app) ? 'bar' : 'side'; $('s-look').addEventListener('change', (e) => setLook(this.app, e.target.value));
    $('s-barrel').value = s.barrel; $('s-touch').value = s.touchDraw;
    const sv = () => { $('s-smooth-v').textContent = Math.round($('s-smoothing').value * 100) + '%'; };
    sv();
    const set = (k, v) => this.app.settings.set(k, v);
    $('s-pressure').addEventListener('change', (e) => set('pressure', e.target.checked));
    $('s-smoothing').addEventListener('input', (e) => { set('smoothing', +e.target.value); sv(); });
    $('s-barrel').addEventListener('change', (e) => set('barrel', e.target.value));
    $('s-touch').addEventListener('change', (e) => set('touchDraw', e.target.value));
    $('s-lowlat').addEventListener('change', (e) => { set('lowLatency', e.target.checked); this.toast('Reload the page to apply low-latency ink.', 4000); });
    $('s-askkits')?.addEventListener('change', (e) => set('askKits', e.target.checked));
    for (const box of this.panel.querySelectorAll('[data-kit]')) {
      box.addEventListener('change', () => {
        const k = this.app.kits.find((x) => x.id === box.dataset.kit);
        this.app.setKit(k.id, box.checked);
        this.toast(this.app.note.kits ? 'Saved. The open board keeps its own kits; change them from Insert.' : box.checked ? `${k.label} kit is on.` : `${k.label} kit is off. Its parts already on a board stay there.`, 3000);
      });
    }
    for (const x of this.app.extraSettings.filter((x) => this.app.kitOn(x.kit))) {
      const sel = this.panel.querySelector(`[data-extra="${x.key}"]`);
      sel.value = s[x.key] ?? x.options[0][0];
      sel.addEventListener('change', () => { set(x.key, sel.value); x.onChange?.(sel.value); });
    }
    this.statusEl = $('s-status');
    this.refreshUpdate();
  }

  refreshUpdate() {
    const b = this.panel.querySelector('#s-update'), u = this.app.updater;
    if (!b || !u) return;
    b.textContent = u.busy ? 'Checking…' : u.latest ? `Update to build ${u.latest.number}` : 'Check for updates';
    b.classList.toggle('primary', !!u.latest);
  }

  buildMenu() {
    this.menu.innerHTML = `
      <h2>Board</h2>
      <label class="row col"><span>Name</span><input type="text" id="board-title" maxlength="120" autocomplete="off"></label>
      ${this.app.kits.length ? `<button class="kits-now" data-act="kits"><span>Kits: ${esc(kitNames(this.app))}</span><b>Change</b></button>` : ''}
      <label class="row"><span>Class</span><select id="board-class" aria-label="Class of this board"></select></label>
      <label class="row"><span>Subject</span><input type="text" id="board-subject" list="board-subjects" maxlength="60" autocomplete="off" placeholder="Physics"></label>
      <datalist id="board-subjects"></datalist>
      <label class="row"><span>Tags</span><input type="text" id="board-tags" maxlength="200" autocomplete="off" placeholder="revision, chapter 4"></label>
      <p class="tip">Saved automatically in this browser, also offline. Use a file to move a board to another device.</p>
      <div class="acts">
        <button class="act" data-act="export">Save to file</button>
        <button class="act" data-act="import">Open file…</button>
        <button class="act" data-act="pdf">Save as PDF or handout…</button>
        ${this.app.studentCopy ? '<button class="act" data-act="studentcopy">Copy for students…</button>' : ''}
        <button class="act" data-act="png">Save page as image (PNG)</button>
        <button class="act" data-act="new">New board</button>
        ${this.app.lessonPlans ? '<button class="act" data-act="plan">Save as a lesson plan…</button>' : ''}
        ${this.app.lessonSummary ? '<button class="act" data-act="summary">Lesson summary…</button>' : ''}
      </div>
      <div id="board-recent"></div>
      <div id="board-app"></div>
      ${this.app.visibleTemplates.some((t) => !t.plan) ? `<h3>Sample circuits</h3>
      <p class="tip">Opens as a new board; your current board stays saved.</p>
      <div class="acts">${this.app.visibleTemplates.filter((t) => !t.plan).map((t) => `<button class="act" data-act="template" data-arg="${esc(t.id)}">${esc(t.title)}</button>`).join('')}</div>` : ''}
      <input type="file" id="board-file" accept=".json,application/json" hidden>
      <button class="close" data-act="menu">Done</button>`;
    this.titleEl = this.menu.querySelector('#board-title');
    this.titleEl.value = this.app.note.title;
    this.titleEl.addEventListener('input', () => this.app.renameBoard(this.titleEl.value));
    this.titleEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') this.titleEl.blur(); });
    this.subjEl = this.menu.querySelector('#board-subject'); this.tagsEl = this.menu.querySelector('#board-tags');
    this.subjEl.addEventListener('change', () => this.app.setBoardInfo({ subject: this.subjEl.value.trim() }));
    this.tagsEl.addEventListener('change', () => { const tags = parseTags(this.tagsEl.value); this.tagsEl.value = tags.join(', '); this.app.setBoardInfo({ tags }); });
    this.classEl = this.menu.querySelector('#board-class');
    this.classEl.addEventListener('change', () => {
      let c = this.classEl.value;
      if (c === '\u0001new') c = askNewClass(this.app);
      this.app.setBoardClass(c); this.refreshClass();
      if (c) this.toast(`This board is a lesson in ${c}. Home lists it under that class.`, 3500);
    });
    this.fileEl = this.menu.querySelector('#board-file');
    this.ins.addEventListener('change', (e) => { const k = e.target.dataset?.set; if (k) this.app.settings.set(k, e.target.checked); if (e.target.id === 'ins-part') { this.app.settings.set('insPart', e.target.value); this.insFilter(); } });
    this.fileEl.addEventListener('change', () => {
      const f = this.fileEl.files[0];
      if (f) this.app.importFile(f).then(() => this.showMenu(false));
      this.fileEl.value = '';
    });
  }

  refreshStatus() {
    if (this.panel.hidden) return;
    const li = this.app.lastInput;
    if (!li) return;
    const names = { pen: 'Pen', mouse: 'Mouse', touch: 'Finger' };
    let msg = `Last input: ${names[li.type] || li.type}`;
    if (li.type === 'pen') {
      msg += li.buttons ? ` · pressure ${li.pressure.toFixed(2)}` : ' · hovering';
      if (li.buttons & 32) msg += ' · eraser end';
      else if (li.buttons & 2) msg += ' · side button';
    } else if (li.type === 'mouse') msg += ' (no pressure. A pen tablet showing up here needs Windows Ink)';
    this.statusEl.textContent = msg;
  }

  // Insert panel: everything modules offer in app.inserts, by group.
  // Opens where you were: the last subject, and in a subject with chapters the last chapter.
  showInsert(show, subject) {
    this.ins.hidden = !show;
    if (show) {
      this.panel.hidden = this.menu.hidden = true;
      const list = subjects(this.app);
      this.insSubject = subject ?? this.app.settings.get().insSubject ?? '';
      if (!list.some((s) => s.id === this.insSubject)) this.insSubject = '';
      this.ins.innerHTML = `<h2>Insert</h2>${this.app.kits.length ? `<button class="kits-now" data-act="kits"><span>Kits: ${esc(kitNames(this.app))}</span><b>Change</b></button>` : ''}<div class="ins-top"><input type="search" class="find" id="ins-find" placeholder="Search: map, timer, waves…" aria-label="Search the tools" autocomplete="off">
        <div class="ins-jump">${[{ id: '', label: 'All' }, ...list].map((s) => `<button data-act="inssub" data-arg="${esc(s.id)}">${esc(s.label)}</button>`).join('')}</div></div>
        <div id="ins-body"></div>
        ${this.app.insertToggles.map((t) => `<label class="ins-tick"><input type="checkbox" data-set="${esc(t.key)}"${this.app.settings.get()[t.key] ? ' checked' : ''}><span>${esc(t.label)}</span></label>`).join('')}`;
      this.insFilter();
    }
    this.refresh();
  }

  // One subject, all of them, or what matches the search (which looks in every subject, kits that are off too).
  insFilter() {
    const q = this.ins.querySelector('#ins-find').value.trim(), list = subjects(this.app), sub = q ? '' : this.insSubject, by = list.find((s) => s.id === sub), set = this.app.settings.get();
    const grid = (items, act = 'ins', tag = false) => `<div class="ins-grid">${items.map((x) => `<button class="ins" data-act="${act}" data-arg="${esc(x.id)}" title="${esc(x.hint ? `${x.label}: ${x.hint}` : x.label)}">${x.icon}<span>${esc(x.label)}</span>${tag && x.tag ? `<small>${esc(x.tag)}</small>` : ''}</button>`).join('')}</div>`;
    const sec = (h, html, s) => `<section${s ? ` data-sub="${esc(s.id)}"` : ''}><h3>${esc(h)}</h3>${html}</section>`;
    const plain = (s) => sections(s).map((g) => sec(g.label === 'Add' ? 'Write' : g.label, grid(g.items), s)).join('');
    const row = (act, arg, label, about) => `<button class="ins-row" data-act="${act}" data-arg="${esc(arg)}"><span><b>${esc(label)}</b><small>${esc(about)}</small></span>${icons.arrowRight}</button>`;
    let html = '';
    if (q) {
      const off = offKits(this.app).map((s) => [s, search(s, q)]).filter(([, l]) => l.length);
      html = list.map((s) => [s, search(s, q)]).filter(([, l]) => l.length).map(([s, l]) => sec(s.label, grid(l, 'ins', true), s)).join('') || `<p class="tip" id="ins-none">Nothing found${off.length ? ' in the kits on this board' : '. Try another word'}.</p>`;
      if (off.length) html += `<h2 class="ins-off">In other kits</h2><p class="tip">Tap one to use it. Its kit is added to this board.</p>${off.map(([s, l]) => sec(s.label, grid(l.slice(0, 12), 'insoff', true), s)).join('')}`;
    } else if (by?.parts) {
      const all = sections(by), groups = [...new Set(all.map((p) => p.group).filter(Boolean))], part = all.find((p) => p.id === set.insPart), group = part?.group || (groups.includes(set.insGroup) ? set.insGroup : groups[0]), mine = all.filter((p) => !p.group || p.group === group);
      html = `${groups.length > 1 ? `<div class="ins-groups" role="group">${groups.map((g) => `<button data-act="insgroup" data-arg="${esc(g)}" aria-pressed="${g === group}"${g === group ? ' class="on"' : ''}>${esc(g)}</button>`).join('')}</div>` : ''}
        ${part ? `<label class="ins-part"><span>${esc(by.partName)}</span><select id="ins-part"><option value="">All of ${esc(group)}</option>${partOptions(mine, part.id, esc)}</select></label>
          ${topicCards(by, part.items, (id) => `data-act="ins" data-arg="${esc(id)}"`, esc)}`
    : `<div class="ins-rows">${mine.map((p) => row('inspart', p.id, p.label, by.topics ? topicsOf(by, p.items).map((t) => t.label).join(', ') : `${p.items.length} tools`)).join('')}</div>`}`;
    } else if (by) html = plain(by);
    else {
      const last = (set.insRecent || []).map((id) => this.app.visibleInserts.find((x) => x.id === id)).filter(Boolean).slice(0, 3), long = list.filter(isLong);
      html = (last.length ? sec('Used last', grid(last)) : '') + (long.length ? `<div class="ins-rows">${long.map((s) => row('inssub', s.id, s.label, howMany(s))).join('')}</div>` : '') + list.filter((s) => !isLong(s)).map(plain).join('');
    }
    this.ins.querySelector('#ins-body').innerHTML = html;
    for (const b of this.ins.querySelectorAll('.ins-jump [data-act=inssub]')) { const on = b.dataset.arg === sub; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
    this.ins.scrollTop = 0;
  }

  showPanel(show) { this.panel.hidden = !show; if (show) this.menu.hidden = this.ins.hidden = true; this.refresh(); }
  showMenu(show) { this.menu.hidden = !show; if (show) { this.panel.hidden = this.ins.hidden = true; this.refreshRecent(); this.refreshApp(); this.refreshClass(); } this.refresh(); }

  async refreshClass() {
    this.subjEl.value = this.app.note.subject || ''; this.tagsEl.value = (this.app.note.tags || []).join(', ');
    const all = await this.app.storage.listNotes(), cur = this.app.note.class || '', names = classes.list(all);
    this.menu.querySelector('#board-subjects').innerHTML = [...new Set(all.map((n) => n.subject).filter(Boolean))].map((x) => `<option value="${esc(x)}">`).join('');
    if (cur && !names.includes(cur)) names.push(cur);
    this.classEl.innerHTML = `<option value="">No class</option>${names.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}<option value="\u0001new">New class…</option>`;
    this.classEl.value = cur;
  }

  refreshApp() {
    const el = this.menu.querySelector('#board-app'), inst = this.app.installer;
    if (!inst) return;
    el.innerHTML = inst.installed
      ? '<h3>App</h3><p class="tip">ChalkLab is installed on this device and works offline.</p>'
      : '<h3>App</h3><p class="tip">Install ChalkLab: its own window, a Start menu and desktop icon, works offline, updates itself.</p><div class="acts"><button class="act" data-act="install">Install ChalkLab on this device</button></div>';
  }

  // Boards saved in this browser, newest first, so opening a sample or a new board never loses one.
  async refreshRecent() {
    const el = this.menu.querySelector('#board-recent'), list = (await this.app.storage.listNotes()).filter((n) => n.id !== this.app.note.id);
    const when = (t) => new Date(t).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    el.innerHTML = list.length ? `<h3>Recent boards</h3><p class="tip">Saved in this browser. Tap one to open it.</p>
      <div class="acts recent">${list.slice(0, 12).map((n) => `<button class="act" data-act="open" data-arg="${esc(n.id)}"><span>${esc(n.title || 'Untitled board')}</span><small>${esc(when(n.updated))}</small></button>`).join('')}</div>` : '';
  }

  closePanels() { this.panel.hidden = this.menu.hidden = this.ins.hidden = true; }

  click(e) {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const a = this.app, t = a.tool, { act, arg } = b.dataset;
    if (act !== 'more') this.more.show(false);
    switch (act) {
      case 'tool': if (arg === a.toolId && !a.selection.size) { this.optsShut = !this.optsShut; this.refresh(); } else a.setTool(arg); break;
      case 'draw': if (DRAW.includes(a.toolId) && !a.selection.size) { this.optsShut = this.optsShut ? false : true; this.refresh(); } else a.setTool(DRAW.includes(this.lastDraw) ? this.lastDraw : 'pen'); break;
      case 'tray': if (arg === a.toolId) { this.optsShut = false; this.refresh(); } else a.setTool(arg); break;
      case 'look': setLook(a, isBar(a) ? 'side' : 'bar'); this.optsShut = false; this.refresh(); this.panel.querySelector('#s-look').value = a.settings.get().look; this.toast(isBar(a) ? 'All buttons are along the bottom. Press the same button to go back.' : 'All buttons are down the side.', 3000); break;
      case 'more': this.more.show(this.more.el.hidden); break;
      case 'pinned': this.more.use(arg); break;
      case 'kind': if (t.onKind) t.onKind(arg); else a.style[a.toolId].kind = arg; if ((innerWidth <= 900 && a.toolId === 'select') || (innerWidth < 600 && isBar(a) && a.toolId === 'shapes')) this.optsShut = true; this.refresh(); break; // small screen: out of the way
      case 'color': if (t.onColor) t.onColor(arg); else a.style[a.toolId].color = arg; this.refresh(); break;
      case 'width': if (t.onWidth) t.onWidth(+arg); else a.style[a.toolId].w = +arg; this.refresh(); break;
      case 'fav': a.pens.use(+arg); break;
      case 'star': a.pens.star(); break;
      case 'zoomarea': a.zoomArea.press(); break;
      case 'studentcopy': this.showMenu(false); a.studentCopy(); break;
      case 'action': t.onAction?.(arg); this.refresh(); break;
      case 'pdf': this.showMenu(false); openPdfDialog(a); break;
      case 'insert': this.showInsert(this.ins.hidden); break;
      case 'inssub': this.ins.querySelector('#ins-find').value = ''; this.insSubject = arg; a.settings.set('insSubject', arg); this.insFilter(); break;
      case 'insgroup': a.settings.set('insGroup', arg); a.settings.set('insPart', ''); this.insFilter(); break;
      case 'inspart': a.settings.set('insPart', arg); this.insFilter(); break;
      case 'insoff': this.showInsert(false); a.useOff(arg); break;
      case 'ins': {
        this.showInsert(false); a.useInsert(arg);
        break;
      }
      case 'undo': a.undo(); break;
      case 'redo': a.redo(); break;
      case 'clear': a.clearPage(); break;
      case 'bg': a.openPaper(b); break;
      case 'pages': a.openPages(); break;
      case 'settings': this.showPanel(this.panel.hidden); break;
      case 'menu': this.showMenu(this.menu.hidden); break;
      case 'export': a.exportFile(); break;
      case 'import': this.fileEl.click(); break;
      case 'png': a.exportPNG(); break;
      case 'new': startBoard(a).then((ok) => { if (ok) this.showMenu(false); }); break;
      case 'kits': changeBoard(a); break;
      case 'plan': this.showMenu(false); a.lessonPlans.save(); break;
      case 'summary': this.showMenu(false); a.lessonSummary(); break;
      case 'template': a.openTemplate(arg).then(() => this.showMenu(false)); break;
      case 'open': a.openBoard(arg).then(() => this.showMenu(false)); break;
      case 'install': a.installer?.install(); break;
      case 'update': a.updater?.run(); break;
      case 'top': a.topActions.find((x) => x.act === arg)?.run(a); break;
      case 'feedback': e.preventDefault(); this.showPanel(false); a.feedback?.open(); break;
      case 'hide': a.toggleClean(); break;
      case 'prev': a.prevPage(); break;
      case 'next': a.nextPage(); break;
      case 'zoomin': a.zoomBy(1.25); break;
      case 'zoomout': a.zoomBy(0.8); break;
      case 'zoomreset': a.zoomReset(); break;
    }
    if (act !== 'settings' && act !== 'menu') b.blur(); // keep Space/keys for the board
  }

  toast(msg, ms) {
    const el = this.toastEl;
    el.textContent = msg; el.classList.add('show');
    clearTimeout(this.tt);
    this.tt = setTimeout(() => el.classList.remove('show'), ms);
  }
}
