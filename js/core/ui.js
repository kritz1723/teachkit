// Toolbar rail, page/zoom pill, settings panel and toast. Built from what modules register.
import { icons } from './icons.js';
import { BACKGROUNDS } from './app.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export class UI {
  constructor(app) {
    this.app = app;
    const r = app.root;
    this.rail = r.querySelector('#rail');
    this.pager = r.querySelector('#pager');
    this.panel = r.querySelector('#settings');
    this.toastEl = r.querySelector('#toast');
    this.menu = r.querySelector('#menu');
    for (const el of [this.rail, this.pager, this.panel, this.menu, r.querySelector('#reveal')]) {
      el.addEventListener('click', (e) => this.click(e));
    }
    this.buildPager();
    this.buildPanel();
    this.buildMenu();
    app.bus.on('save', () => this.refreshSave());
    app.bus.on('note', () => { this.titleEl.value = app.note.title; });
    app.bus.on('ui', () => this.refresh());
    app.bus.on('view', () => this.refreshPager());
    app.bus.on('input', () => this.refreshStatus());
    app.bus.on('toast', ({ msg, ms }) => this.toast(msg, ms));
    app.bus.on('escape', () => { this.showPanel(false); this.showMenu(false); });
  }

  btn(act, icon, label, { on, arg, dis, key } = {}) {
    return `<button class="btn${on ? ' on' : ''}" data-act="${act}"${arg != null ? ` data-arg="${esc(arg)}"` : ''}
      title="${esc(label)}${key ? ` (${key})` : ''}" aria-label="${esc(label)}"${on ? ' aria-pressed="true"' : ''}${dis ? ' disabled' : ''}>${icon}</button>`;
  }

  refresh() {
    const a = this.app, t = a.tool, st = a.style[a.toolId] || {};
    const tools = a.toolOrder.map((id) => {
      const x = a.tools.get(id);
      return this.btn('tool', x.icon, x.label, { on: id === a.toolId, arg: id, key: x.key?.toUpperCase() });
    }).join('');
    const colors = (t.colors || []).map((c) =>
      `<button class="sw${st.color === c ? ' on' : ''}" data-act="color" data-arg="${c}" style="--c:${c}" title="Colour" aria-label="Colour ${c}"></button>`).join('');
    const widths = (t.widths || []).map((w, i) =>
      `<button class="wd${st.w === w ? ' on' : ''}" data-act="width" data-arg="${w}" title="Size ${i + 1}" aria-label="Size ${i + 1}"><i style="--d:${4 + i * 6}px"></i></button>`).join('');
    const bg = BACKGROUNDS[a.page.bg];
    this.rail.innerHTML = `
      <div class="grp">${tools}</div>
      ${colors ? `<div class="grp sws">${colors}</div>` : ''}
      ${widths ? `<div class="grp wds">${widths}</div>` : ''}
      <div class="grp">
        ${this.btn('undo', icons.undo, 'Undo', { dis: !a.history.canUndo, key: 'Ctrl+Z' })}
        ${this.btn('redo', icons.redo, 'Redo', { dis: !a.history.canRedo, key: 'Ctrl+Y' })}
        ${this.btn('clear', icons.trash, 'Clear page')}
      </div>
      <div class="grp">
        ${this.btn('menu', icons.board, 'Board: save, open, new', { on: !this.menu.hidden })}
        ${this.btn('bg', icons.grid, 'Background: ' + bg)}
        ${this.btn('settings', icons.gear, 'Settings', { on: !this.panel.hidden })}
        ${this.btn('hide', icons.hide, 'Hide toolbar', { key: 'H' })}
      </div>`;
    this.refreshPager();
  }

  buildPager() {
    this.pager.innerHTML = `
      <span class="save" data-state="saved" title="Autosave"></span>
      <span class="sep"></span>
      ${this.btn('prev', icons.prev, 'Previous page', { key: 'PageUp' })}
      <span class="pg" aria-live="polite"></span>
      ${this.btn('next', icons.next, 'Next page', { key: 'PageDown' })}
      <span class="sep"></span>
      ${this.btn('zoomout', icons.minus, 'Zoom out', { key: 'Ctrl+-' })}
      <button class="zv" data-act="zoomreset" title="Reset zoom (Ctrl+0)"></button>
      ${this.btn('zoomin', icons.plus, 'Zoom in', { key: 'Ctrl++' })}`;
    this.pgEl = this.pager.querySelector('.pg');
    this.saveEl = this.pager.querySelector('.save');
    this.zvEl = this.pager.querySelector('.zv');
    this.prevEl = this.pager.querySelector('[data-act=prev]');
    this.nextEl = this.pager.querySelector('[data-act=next]');
  }

  refreshPager() {
    const a = this.app, n = a.note.pages.length, i = a.pageIndex, last = i === n - 1;
    this.pgEl.textContent = `${i + 1} / ${n}`;
    this.zvEl.textContent = Math.round(a.view.v.zoom * 100) + '%';
    this.prevEl.disabled = i === 0;
    this.nextEl.innerHTML = last ? icons.plus : icons.next;
    this.nextEl.title = last ? 'New page (PageDown)' : 'Next page (PageDown)';
    this.nextEl.setAttribute('aria-label', last ? 'New page' : 'Next page');
  }

  buildPanel() {
    const s = this.app.settings.get();
    this.panel.innerHTML = `
      <h2>Settings</h2>
      <label class="row"><span>Pen pressure</span><input type="checkbox" id="s-pressure"${s.pressure ? ' checked' : ''}></label>
      <label class="row col"><span>Smoothing <output id="s-smooth-v"></output></span>
        <input type="range" id="s-smoothing" min="0" max="1" step="0.05" value="${s.smoothing}"></label>
      <label class="row"><span>Pen side button</span><select id="s-barrel">
        <option value="erase">Erases while held</option><option value="none">Does nothing</option></select></label>
      <label class="row"><span>Finger draws</span><select id="s-touch">
        <option value="auto">Until a pen is used</option><option value="always">Always</option><option value="never">Never</option></select></label>
      <label class="row"><span>Low-latency ink<small>Experimental. Turn off if the board goes black.</small></span><input type="checkbox" id="s-lowlat"${s.lowLatency ? ' checked' : ''}></label>
      <div class="status" id="s-status">Move your pen over the board to test it.</div>
      <p class="tip">Pen tablet on Windows drawing with no pressure? Turn on <b>Windows Ink</b> in the tablet's settings (Wacom: Tablet Properties, Mapping), then reload.</p>
      <button class="close" data-act="settings">Done</button>`;
    const $ = (id) => this.panel.querySelector('#' + id);
    $('s-barrel').value = s.barrel; $('s-touch').value = s.touchDraw;
    const sv = () => { $('s-smooth-v').textContent = Math.round($('s-smoothing').value * 100) + '%'; };
    sv();
    $('s-pressure').addEventListener('change', (e) => this.app.settings.set('pressure', e.target.checked));
    $('s-smoothing').addEventListener('input', (e) => { this.app.settings.set('smoothing', +e.target.value); sv(); });
    $('s-barrel').addEventListener('change', (e) => this.app.settings.set('barrel', e.target.value));
    $('s-touch').addEventListener('change', (e) => this.app.settings.set('touchDraw', e.target.value));
    $('s-lowlat').addEventListener('change', (e) => {
      this.app.settings.set('lowLatency', e.target.checked);
      this.toast('Reload the page to apply low-latency ink.', 4000);
    });
    this.statusEl = $('s-status');
  }

  refreshSave() {
    const s = this.app.saveState;
    const text = { saved: 'Saved', pending: 'Saving…', saving: 'Saving…', error: 'Not saved', off: 'Not saving' }[s];
    this.saveEl.dataset.state = s;
    this.saveEl.textContent = text;
    this.saveEl.title = s === 'off' ? 'This browser blocks local saving. Use Board > Save to file.'
      : s === 'error' ? 'Saving failed. Use Board > Save to file to keep a copy.' : 'Saved automatically in this browser';
  }

  buildMenu() {
    this.menu.innerHTML = `
      <h2>Board</h2>
      <label class="row col"><span>Name</span><input type="text" id="board-title" maxlength="120" autocomplete="off"></label>
      <p class="tip">Saved automatically in this browser, also offline. Use a file to move a board to another device.</p>
      <div class="acts">
        <button class="act" data-act="export">Save to file</button>
        <button class="act" data-act="import">Open file…</button>
        <button class="act" data-act="new">New board</button>
      </div>
      <input type="file" id="board-file" accept=".json,application/json" hidden>
      <button class="close" data-act="menu">Done</button>`;
    this.titleEl = this.menu.querySelector('#board-title');
    this.titleEl.value = this.app.note.title;
    this.titleEl.addEventListener('input', () => this.app.renameBoard(this.titleEl.value));
    this.titleEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') this.titleEl.blur(); });
    this.fileEl = this.menu.querySelector('#board-file');
    this.fileEl.addEventListener('change', () => {
      const f = this.fileEl.files[0];
      if (f) this.app.importFile(f).then(() => this.showMenu(false));
      this.fileEl.value = '';
    });
  }

  showMenu(show) { this.menu.hidden = !show; if (show) this.panel.hidden = true; this.refresh(); }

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

  showPanel(show) { this.panel.hidden = !show; if (show) this.menu.hidden = true; this.refresh(); }

  click(e) {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const a = this.app, { act, arg } = b.dataset;
    switch (act) {
      case 'tool': a.setTool(arg); break;
      case 'color': a.style[a.toolId].color = arg; this.refresh(); break;
      case 'width': a.style[a.toolId].w = +arg; this.refresh(); break;
      case 'undo': a.undo(); break;
      case 'redo': a.redo(); break;
      case 'clear': a.clearPage(); break;
      case 'bg': a.cycleBg(); break;
      case 'settings': this.showPanel(this.panel.hidden); break;
      case 'menu': this.showMenu(this.menu.hidden); break;
      case 'export': a.exportFile(); break;
      case 'import': this.fileEl.click(); break;
      case 'new': a.newBoard().then(() => this.showMenu(false)); break;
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
