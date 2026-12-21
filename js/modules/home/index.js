// Home: where ChalkLab opens. Continue the last board, start a new one, reopen recent boards
// (with previews), start from a sample, jump to a module. "Open ChalkLab on" chooses Home or the board.
import { icons } from '../../core/icons.js';
import { buildText } from '../../build.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
function ago(t) {
  const s = (Date.now() - t) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} d ago`;
  return new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}
const MODULE_INFO = {
  board: 'Pen, shapes, text, notes, laser, pages.',
  material: 'Your books: read, search, mark a problem or diagram and drop it on the board.',
};

class HomeView {
  constructor(el, shell) {
    this.el = el; this.shell = shell; this.app = shell.app; this.urls = [];
    el.classList.add('home');
    el.addEventListener('click', (e) => this.click(e));
    el.addEventListener('change', (e) => {
      if (e.target.id === 'home-openon') { this.app.settings.set('openOn', e.target.value); this.app.toast(`ChalkLab will open on ${e.target.value === 'home' ? 'Home' : 'the board'}.`); }
    });
    this.fileEl = Object.assign(document.createElement('input'), { type: 'file', accept: '.json,application/json', hidden: true });
    this.fileEl.addEventListener('change', async () => {
      const f = this.fileEl.files[0]; this.fileEl.value = '';
      if (f) { await this.app.importFile(f); this.shell.show('board'); }
    });
    el.appendChild(this.fileEl);
    const later = () => { if (!el.hidden) this.refresh(); };
    this.app.bus.on('note', later);
    this.app.bus.on('boards', later);
    this.app.bus.on('save', (s) => { if (s === 'saved') later(); });
    this.app.bus.on('ui', () => { if (!el.hidden) this.renderInstall(); });
    this.app.bus.on('kits', later);
  }

  async refresh() {
    if (this.busy) { this.again = true; return; }
    this.busy = true;
    try { await this.render(); } finally { this.busy = false; }
    if (this.again) { this.again = false; this.refresh(); }
  }

  async thumb(id) {
    const blob = await this.app.storage.loadThumb(id).catch(() => null);
    if (!blob) return '';
    const u = URL.createObjectURL(blob); this.urls.push(u);
    return `<img src="${u}" alt="" loading="lazy">`;
  }

  async render() {
    const app = this.app, cur = app.note;
    const all = await app.storage.listNotes(), others = all.filter((n) => n.id !== cur.id).slice(0, 24);
    // redraw only when something shown has changed, so a tap never lands on a page being replaced
    const sig = JSON.stringify([cur.id, cur.title, cur.updated, app.thumbsSaved, others.map((n) => [n.id, n.title, n.updated]), app.settings.get().openOn, app.settings.get().kitsOff]);
    if (sig === this.sig && this.el.firstElementChild) return;
    this.sig = sig;
    const old = this.urls; this.urls = [];
    const curThumb = await this.thumb(cur.id);
    const cards = await Promise.all(others.map(async (n) => `
      <div class="card board-card">
        <button class="card-main" data-home="open" data-id="${esc(n.id)}" title="Open ${esc(n.title || 'Untitled board')}">
          <span class="thumb">${await this.thumb(n.id) || icons.board}</span>
          <span class="card-title">${esc(n.title || 'Untitled board')}</span>
          <span class="card-sub">${esc(ago(n.updated))}${n.pages > 1 ? ` · ${n.pages} pages` : ''}</span>
        </button>
        <button class="card-del" data-home="delete" data-id="${esc(n.id)}" title="Delete this board" aria-label="Delete ${esc(n.title || 'board')}">${icons.trash}</button>
      </div>`));
    const tabs = this.shell.tabs.filter((t) => t.id !== 'home');
    const kitsOn = app.kits.filter((k) => app.kitOn(k.id)).map((k) => k.label);
    const about = (id) => (MODULE_INFO[id] || '') + (id === 'board' && app.kits.length ? ` Subject kits: ${kitsOn.length ? kitsOn.join(', ') : 'none'} (Settings).` : '');
    const openOn = app.settings.get().openOn || 'home';
    this.el.innerHTML = `
      <div class="home-wrap">
        <header class="home-head">
          <h1><img class="wordmark" src="icons/wordmark.png" alt="ChalkLab" width="1000" height="272"></h1>
          <p>Teach any subject: a board for your pen, your books alongside, and extras like circuits that simulate.</p>
        </header>

        <section class="home-top">
          <button class="continue" data-home="continue">
            <span class="thumb big">${curThumb || icons.board}</span>
            <span class="continue-text">
              <span class="eyebrow">Continue</span>
              <span class="card-title">${esc(cur.title || 'Untitled board')}</span>
              <span class="card-sub">Edited ${esc(ago(cur.updated))}${cur.pages.length > 1 ? ` · ${cur.pages.length} pages` : ''}</span>
              <span class="go">Open board ${icons.arrowRight}</span>
            </span>
          </button>
          <div class="quick">
            <button class="quick-btn" data-home="new">${icons.plus}<span>New board</span></button>
            <button class="quick-btn" data-home="file">${icons.folder}<span>Open a board file</span></button>
            <div id="home-install"></div>
          </div>
        </section>

        ${cards.length ? `<section><h2>Recent boards</h2><div class="grid">${cards.join('')}</div></section>` : ''}

        ${app.visibleTemplates.length ? `<section><h2>Start from a sample</h2><div class="grid small">${app.visibleTemplates.map((t) => `
          <button class="card sample" data-home="sample" data-id="${esc(t.id)}">
            <span class="sample-icon">${icons.circuit}</span>
            <span class="card-title">${esc(t.title)}</span>
            <span class="card-sub">Ready to simulate</span>
          </button>`).join('')}</div></section>` : ''}

        <section><h2>Modules</h2><div class="grid small">${tabs.map((t) => `
          <button class="card module" data-home="tab" data-id="${esc(t.id)}">
            <span class="sample-icon">${t.icon || ''}</span>
            <span class="card-title">${esc(t.label)}</span>
            <span class="card-sub">${esc(about(t.id))}</span>
          </button>`).join('')}</div></section>

        <section class="home-foot">
          <div class="fbbox"><div><strong>Help shape ChalkLab.</strong> How can it do better? What would you like to see next?</div>
            <div class="fb-quick"><button class="act" data-home="fb" data-id="idea">Share an idea</button><button class="act" data-home="fb" data-id="problem">Report a problem</button><button class="act" data-home="fb" data-id="new">Ask for something new</button></div></div>
          <div class="tipbox"><strong>Teaching in Google Meet:</strong> Share screen, then choose the ChalkLab window (installed app) or this Chrome tab.
          Press H on the board to hide the toolbars for a clean view.</div>
          <label class="row"><span>Open ChalkLab on</span>
            <select id="home-openon"><option value="home"${openOn === 'home' ? ' selected' : ''}>Home</option><option value="board"${openOn === 'board' ? ' selected' : ''}>Last board</option></select>
          </label>
          <p class="tip">Boards are saved in this browser on this device. Use Board menu > Save to file to move one to another device.</p>
          <p class="tip build">${esc(buildText())} · <a href="#" data-home="update">Check for updates</a></p>
        </section>
      </div>`;
    old.forEach((u) => URL.revokeObjectURL(u));
    this.renderInstall();
  }

  renderInstall() {
    const box = this.el.querySelector('#home-install'), inst = this.app.installer;
    if (!box || !inst) return;
    box.innerHTML = inst.installed ? '' : `<button class="quick-btn" data-home="install">${icons.download}<span>Install ChalkLab</span></button>`;
  }

  async click(e) {
    const b = e.target.closest('[data-home]');
    if (!b) return;
    const app = this.app, id = b.dataset.id;
    switch (b.dataset.home) {
      case 'continue': this.shell.show('board'); break;
      case 'new': await app.newBoard(); this.shell.show('board'); break;
      case 'file': this.fileEl.click(); break;
      case 'open': await app.openBoard(id); this.shell.show('board'); break;
      case 'sample': if (await app.openTemplate(id)) this.shell.show('board'); break;
      case 'tab': this.shell.show(id); break;
      case 'install': app.installer?.install(); break;
      case 'fb': app.feedback?.open(id); break;
      case 'update': e.preventDefault(); app.updater?.run(); break;
      case 'delete': {
        const n = (await app.storage.listNotes()).find((x) => x.id === id);
        if (n && confirm(`Delete "${n.title || 'Untitled board'}" from this device? This cannot be undone.`)) {
          await app.deleteBoard(id); app.toast(`Deleted "${n.title || 'Untitled board'}".`);
        }
        break;
      }
    }
  }
}

export default {
  id: 'home',
  install(app) {
    app.extraSettings.push({ key: 'openOn', label: 'Open ChalkLab on', options: [['home', 'Home'], ['board', 'Last board']] });
  },
  tab: {
    label: 'Home',
    icon: icons.home,
    first: true,
    mount(el, shell) { this.view = new HomeView(el, shell); },
    show() { this.view.refresh(); },
  },
};
