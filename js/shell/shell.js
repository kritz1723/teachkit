// ChalkLab shell: one app instance hosting modules.
//   Board (Module 1) is the canvas engine (core/app.js) and is always the first tab.
//   A module may extend the board  -> install(app)       (tools, object types, settings, samples)
//   and/or add a tab of its own    -> tab: { label, icon, first?, mount(el, shell), show?(), hide?() }
//   and/or answer links            -> links: { open(ref, shell) }   e.g. { module:'material', book, page }
// Links let one module point into another (a board clip opening the book page it came from).
import { icons } from '../core/icons.js';

export const APP_NAME = 'ChalkLab';

export class Shell {
  constructor(root, app) {
    this.root = root; this.app = app; this.modules = [];
    this.tabs = [{ id: 'board', label: 'Board', icon: icons.board }];
    this.links = new Map();
    this.current = 'board';
    this.bar = root.querySelector('#tabs');
    this.views = root.querySelector('#views');
    this.bar.addEventListener('click', (e) => {
      if (e.target.closest('[data-install]')) return this.app.installer?.install();
      if (e.target.closest('[data-feedback]')) return this.app.feedback?.open();
      if (e.target.closest('[data-account]')) return this.app.account?.reconnect();
      if (e.target.closest('[data-update]')) return this.app.updater?.run();
      const b = e.target.closest('[data-tab]'); if (b) this.show(b.dataset.tab);
    });
    addEventListener('hashchange', () => this.fromHash());
    app.bus.on('ui', () => this.renderBar());
    app.bus.on('show-tab', (id) => this.show(id));
    app.shell = this;
  }

  use(mod) {
    this.modules.push(mod);
    if (mod.install) this.app.use(mod);
    if (mod.links) this.links.set(mod.id, mod.links);
    if (mod.tab) {
      const el = document.createElement('section');
      el.className = 'view'; el.id = 'view-' + mod.id; el.hidden = true;
      el.setAttribute('aria-label', mod.tab.label);
      this.views.appendChild(el);
      const t = { id: mod.id, label: mod.tab.label, icon: mod.tab.icon, el, mod };
      if (mod.tab.first) this.tabs.unshift(t); else this.tabs.push(t);
      mod.tab.mount(el, this);
    }
    return this;
  }

  // Where ChalkLab opens: a tab named in the address (#board, #material…), the board for a sample
  // link, otherwise the "Open ChalkLab on" setting (Home by default).
  get startTab() {
    const want = this.app.settings.get().openOn || 'home';
    return this.tabs.some((t) => t.id === want) ? want : 'board';
  }
  start() {
    const h = location.hash.slice(1), sample = new URLSearchParams(location.search).has('sample');
    this.show(this.tabs.some((t) => t.id === h) ? h : sample ? 'board' : this.startTab, true);
    this.renderBar();
  }

  renderBar() {
    this.bar.innerHTML = `<span class="brand" title="${APP_NAME}"><img src="icons/favicon-64.png" alt="" width="22" height="22">${APP_NAME}</span>` + this.tabs.map((t) =>
      `<button class="tab${t.id === this.current ? ' on' : ''}" data-tab="${t.id}" role="tab" aria-selected="${t.id === this.current}" title="${t.label}">${t.icon || ''}<span>${t.label}</span></button>`).join('')
      + (this.app.installer?.canPrompt && !this.app.installer.installed ? `<button class="tab install" data-install title="Install ChalkLab as an app on this device">${icons.download}<span>Install</span></button>` : '')
      + (this.app.account?.needsClick ? `<button class="tab upd drv" data-account title="Google asks you to sign in again before more is saved to your Drive. Everything is safe on this device.">${icons.upload || icons.download}<span>Sign in to Drive</span></button>` : '')
      + (this.app.updater?.latest ? `<button class="tab upd" data-update title="A new version of ChalkLab is ready (build ${this.app.updater.latest.number}). Your boards are saved first.">${icons.download}<span>Update</span></button>` : '')
      + `<button class="tab fbtab" data-feedback title="Feedback: an idea, a problem, or something new you'd like">${icons.feedback}<span>Feedback</span></button>`;
  }

  show(id, force = false) {
    const next = this.tabs.find((t) => t.id === id) || this.tabs.find((t) => t.id === 'board');
    if (next.id === this.current && !force) return;
    const prev = this.tabs.find((t) => t.id === this.current);
    if (!force && prev?.id === 'board' && next.id !== 'board') this.app.saveNow({ thumb: true }); // fresh preview for Home
    if (prev?.el) { prev.el.hidden = true; prev.mod.tab.hide?.(); }
    this.current = next.id;
    const onBoard = next.id === 'board';
    this.root.classList.toggle('in-view', !onBoard);
    this.app.suspended = !onBoard;            // board keys and shortcuts pause while another tab is open
    if (!onBoard) this.app.bus.emit('escape'); // close board panels, stop a running simulation
    if (next.el) { next.el.hidden = false; next.mod.tab.show?.(); }
    else this.app.invalidate('bg', 'objects', 'live', 'overlay');
    const hash = '#' + next.id;
    if (location.hash !== hash) history.replaceState(null, '', location.pathname + location.search + hash);
    this.renderBar();
  }

  fromHash() { this.show(location.hash.slice(1) || this.startTab); }

  // Follow a link into a module: { module, ...details }. Returns false if nobody answers it.
  open(ref) {
    const h = ref && this.links.get(ref.module);
    if (!h) { this.app.toast('This link points to something that is not available here.', 5000); return false; }
    return h.open(ref, this);
  }
}
