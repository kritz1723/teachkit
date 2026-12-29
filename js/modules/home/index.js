// Home: where ChalkLab opens. Continue the last board, start a new one, reopen recent boards
// (with previews), start from a sample, jump to a module. "Open ChalkLab on" chooses Home or the board.
import { changeBoard, changeUsual, kitNames, startBoard } from '../../core/kits.js';
import { icons } from '../../core/icons.js';
import { buildText } from '../../build.js';
import { classes, lessonsOf, askNewClass } from '../../shell/classes.js';
import { subjects, sections, partOptions, topicCards } from '../../core/catalog.js';
import { findBoards } from '../../shell/library.js';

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
    el.addEventListener('input', (e) => { if (e.target.id === 'home-find') { clearTimeout(this.ft); this.ft = setTimeout(() => { this.query = e.target.value; this.renderResults(); }, 120); } });
    el.addEventListener('change', (e) => {
      if (e.target.matches('[data-move]')) { this.move(e.target.dataset.move, e.target.value, e.target); return; }
      if (e.target.id === 'home-part') { this.app.settings.set('insPart', e.target.value); this.el.querySelector('#home-tools').innerHTML = this.tools(); this.el.querySelector('#home-part')?.focus(); }
      if (e.target.id === 'home-openon') { this.app.settings.set('openOn', e.target.value); this.app.toast(`ChalkLab will open on ${e.target.value === 'home' ? 'Home' : 'the board'}.`); }
    });
    this.fileEl = Object.assign(document.createElement('input'), { type: 'file', accept: '.json,application/json', hidden: true });
    this.fileEl.addEventListener('change', async () => {
      const f = this.fileEl.files[0]; this.fileEl.value = '';
      if (f) { await this.app.importFile(f); this.shell.show('board'); }
    });
    el.appendChild(this.fileEl);
    this.backupEl = Object.assign(document.createElement('input'), { type: 'file', accept: '.json,application/json', hidden: true });
    this.backupEl.addEventListener('change', () => { const f = this.backupEl.files[0]; this.backupEl.value = ''; if (f) this.app.backup.restore(f); });
    el.appendChild(this.backupEl);
    const later = () => { if (!el.hidden) this.refresh(); };
    this.app.bus.on('note', later);
    this.app.bus.on('boards', later);
    this.app.bus.on('save', (s) => { if (s === 'saved') later(); });
    this.app.bus.on('ui', () => { if (!el.hidden) this.renderInstall(); });
    this.app.bus.on('kits', later);
    this.app.bus.on('templates', later);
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
    const all = await app.storage.listNotes(), names = classes.list(all);
    let cls = app.settings.get().homeClass || '';
    if (cls && !names.includes(cls)) cls = '';
    this.all = all; this.names = names; this.cls = cls;
    // redraw only when something shown has changed, so a tap never lands on a page being replaced
    const sig = JSON.stringify([cur.id, cur.title, cur.updated, cur.class, app.thumbsSaved, all.map((n) => [n.id, n.title, n.updated, n.cls, n.subject, n.tags]), names, cls, app.settings.get().openOn, app.settings.get().kitsOff, app.activeKits, app.templates.map((t) => t.id), app.homeCards.map((c, i) => c.html(all, i))]);
    if (sig === this.sig && this.el.firstElementChild) return;
    this.sig = sig;
    const old = this.urls; this.urls = [];
    const found = this.el.querySelector('#home-find'), typing = found && document.activeElement === found && [found.selectionStart, found.selectionEnd];
    const curThumb = await this.thumb(cur.id);
    const results = await this.results();
    const count = (c) => all.filter((n) => n.cls === c).length;
    const boardsSection = `<section class="classes"><h2>Classes and boards</h2>
          ${all.length > 1 ? `<input type="search" id="home-find" class="find" placeholder="Find a board: name, subject, tag, or words on it" aria-label="Find a board" autocomplete="off" value="${esc(this.query || '')}">` : ''}
          <div class="cls-chips" role="tablist" aria-label="Show boards of">
            <button class="cls-chip${cls ? '' : ' on'}" role="tab" aria-selected="${!cls}" data-home="cls" data-id="">All boards</button>
            ${names.map((c) => `<button class="cls-chip${c === cls ? ' on' : ''}" role="tab" aria-selected="${c === cls}" data-home="cls" data-id="${esc(c)}">${esc(c)} <small>${count(c)}</small></button>`).join('')}
            <button class="cls-chip add" data-home="cls-new">${icons.plus}<span>New class</span></button>
          </div>
          ${cls ? `<div class="cls-bar">
            <button class="act primary" data-home="lesson-new">${icons.plus}<span>New lesson</span></button>
            ${app.prepLesson ? `<button class="act" data-home="prep">${icons.book}<span>Lesson from book marks</span></button>` : ''}
            <span class="grow"></span>
            <button class="act" data-home="cls-rename">Rename</button>
            <button class="act" data-home="cls-del">Delete class</button>
          </div>` : (!names.length ? '<p class="tip">Make a class (for example "Grade 10 Physics") to keep its lessons together, in order.</p>' : '')}
          <div id="home-results">${results}</div>
        </section>`;
    const tabs = this.shell.tabs.filter((t) => t.id !== 'home');
    const kitsOn = app.kits.filter((k) => app.kitOn(k.id)).map((k) => k.label);
    const about = (id) => (MODULE_INFO[id] || '') + (id === 'board' && app.kits.length ? ` Tool kits: ${kitsOn.length ? kitsOn.join(', ') : 'none'}.` : '');
    const samples = app.visibleTemplates.filter((t) => !t.plan);
    const openOn = app.settings.get().openOn || 'home';
    this.el.innerHTML = `
      <div class="home-wrap">
        <header class="home-head">
          <h1><img class="wordmark" src="icons/wordmark.png" alt="ChalkLab" width="1000" height="272"></h1>
          <p>Teach any subject: a board for your pen, your books alongside, and ready tools for every subject below.</p>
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
            <button class="quick-btn" data-home="tools">${icons.insert}<span>Tools by subject</span></button>
            <button class="quick-btn" data-home="kits">${icons.shapes}<span>My tool kits</span></button>
            <button class="quick-btn" data-home="file">${icons.folder}<span>Open a board file</span></button>
            <div id="home-install"></div>
          </div>
        </section>

        ${app.homeCards.map((c, i) => c.html(all, i)).join('')}
        ${boardsSection}
        <section class="tools"><h2>Tools for your lesson</h2><p class="tip">Tap one to put it on your open board. On the board they are all under <strong>Insert</strong>.</p><button class="kits-now" data-home="board-kits"><span>Kits on the open board: ${esc(kitNames(app))}</span><b>Change</b></button><div id="home-tools">${this.tools()}</div></section>

        ${this.readyLessons(cls)}
        <section><h2>Start from a lesson plan</h2>${cls ? `<p class="tip">The new lesson goes in ${esc(cls)}.</p>` : ''}<div class="grid small">${app.visibleTemplates.filter((t) => t.plan && !t.ready).map((t) => `
          <div class="card board-card"><button class="card-main" data-home="plan" data-id="${esc(t.id)}"><span class="card-title">${esc(t.title)}</span><span class="card-sub">${esc(t.about)}</span></button>
          ${t.own ? `<button class="card-del" data-home="plan-del" data-id="${esc(t.own)}" title="Delete this lesson plan" aria-label="Delete the lesson plan ${esc(t.title)}">${icons.trash}</button>` : ''}</div>`).join('')}</div></section>

        ${samples.length ? `<section><h2>Start from a sample</h2><div class="grid small">${samples.map((t) => `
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
          <p class="tip">${app.storage.profile ? 'Boards are saved on this device and in your Google Drive.' : 'Boards are saved in this browser on this device.'} Use Board menu > Save to file to move one to another device.</p>
          <div class="acts"><button class="act" data-home="backup">Back up all boards</button><button class="act" data-home="restore">Restore a backup</button></div>
          <p class="tip">One file with your boards, classes, question bank, lesson plans and bundles, to move to another device or web address. Books and student names are not in it.</p>
          <p class="tip build">${esc(buildText())} · <a href="#" data-home="update">Check for updates</a></p>
        </section>
      </div>`;
    old.forEach((u) => URL.revokeObjectURL(u));
    if (typing) { const f = this.el.querySelector('#home-find'); f?.focus(); f?.setSelectionRange(...typing); }
    this.el.querySelectorAll('.ready-set').forEach((d) => d.addEventListener('toggle', () => { this.shut ||= new Set(); this.shut[d.open ? 'delete' : 'add'](d.dataset.set); }));
    this.renderInstall();
  }

  readyLessons(cls) {
    const list = this.app.visibleTemplates.filter((t) => t.ready);
    return list.length ? `<section class="ready"><h2>Ready-made lessons</h2><p class="tip">Whole lessons with simulations and questions. Each opens as a new board${cls ? ` in ${esc(cls)}` : ''}, yours to change. Add your own chapter or worksheet with the book button.</p>${[...new Set(list.map((t) => t.cls))].sort((a, b) => a - b).map((g) => `<details class="ready-set"${this.shut?.has(String(g)) ? '' : ' open'} data-set="${g}"><summary>Physics, Class ${g}</summary><div class="grid small">${list.filter((t) => t.cls === g).sort((a, b) => a.ch - b.ch).map((t) => `<div class="card board-card"><button class="card-main" data-home="plan" data-id="${esc(t.id)}"><span class="card-title">${t.ch}. ${esc(t.short || t.title)}</span><span class="card-sub">${esc(t.about)}</span></button></div>`).join('')}</div></details>`).join('')}</section>` : '';
  }

  // Every tool the board offers, one subject at a time. Ready-drawn parts have no hint: a short list under the rest.
  tools() {
    const list = subjects(this.app).filter((s) => s.id !== 'bundles'), cur = list.find((s) => s.id === this.subject) || list[0];
    const chips = `<div class="cls-chips" role="tablist" aria-label="Subject">${list.map((s) => `<button class="cls-chip${s === cur ? ' on' : ''}" role="tab" aria-selected="${s === cur}" data-home="subject" data-id="${esc(s.id)}">${esc(s.label)} <small>${s.items.length}</small></button>`).join('')}</div>`;
    const card = (x, about) => `<button class="tool-card" data-home="tool" data-id="${esc(x.id)}">${x.icon}<span><b>${esc(x.label)}</b><small>${esc(about)}</small></span></button>`;
    if (cur.parts) { // by chapter: the one chosen, or all of them folded up
      const l = sections(cur), part = l.some((p) => p.id === this.app.settings.get().insPart) ? this.app.settings.get().insPart : '';
      return `${chips}<label class="tool-part"><span>${esc(cur.partName)}</span><select id="home-part"><option value="">All</option>${partOptions(l, part, esc)}</select></label>
        ${l.filter((p) => !part || p.id === part).map((p) => `<details class="tool-set"${part ? ' open' : ''}><summary><b>${esc(p.label)}</b> <small>${esc(p.group)} </small></summary>${topicCards(cur, p.items, (id) => `data-home="tool" data-id="${esc(id)}"`, esc)}</details>`).join('')}`;
    }
    const main = cur.items.filter((x) => x.hint), parts = Map.groupBy ? [...Map.groupBy(cur.items.filter((x) => !x.hint), (x) => x.group)] : [['Ready-drawn', cur.items.filter((x) => !x.hint)]].filter(([, l]) => l.length);
    return `${chips}
      <div class="tool-grid">${main.map((x) => card(x, x.hint)).join('')}</div>
      ${parts.map(([g, l]) => `<h3>${esc(g)}, ready drawn</h3><div class="tool-parts">${l.map((x) => `<button data-home="tool" data-id="${esc(x.id)}">${esc(x.label)}</button>`).join('')}</div>`).join('')}`;
  }

  // The boards under the search box: matches from every class, a class's lessons in order, or the
  // most recent boards (the open one is under Continue).
  async results() {
    const cur = this.app.note, cls = this.cls, q = (this.query || '').trim(), all = this.all;
    const list = q ? findBoards(all, q) : cls ? lessonsOf(all, cls) : all.filter((n) => n.id !== cur.id);
    const max = this.showAll || (cls && !q) ? list.length : 24, shown = list.slice(0, max);
    if (!shown.length) return `<p class="tip">${q ? `No board matches "${esc(q)}".` : cls ? `No lessons in ${esc(cls)} yet. Press New lesson, or make one from your book marks.` : 'No other boards yet.'}</p>`;
    const moveOpts = (sel) => `<option value="">No class</option>${this.names.map((c) => `<option value="${esc(c)}"${c === sel ? ' selected' : ''}>${esc(c)}</option>`).join('')}<option value="\u0001new">New class…</option>`;
    const cards = await Promise.all(shown.map(async (n, i) => `
      <div class="card board-card">
        <button class="card-main" data-home="open" data-id="${esc(n.id)}" title="Open ${esc(n.title || 'Untitled board')}">
          <span class="thumb">${await this.thumb(n.id) || icons.board}</span>
          ${cls && !q ? `<span class="eyebrow">Lesson ${i + 1}${n.id === cur.id ? ' · open now' : ''}</span>` : n.id === cur.id ? '<span class="eyebrow">Open now</span>' : ''}
          <span class="card-title">${esc(n.title || 'Untitled board')}</span>
          <span class="card-sub">${esc(ago(n.updated))}${n.pages > 1 ? ` · ${n.pages} pages` : ''}</span>
          ${n.subject || n.tags.length ? `<span class="card-tags">${[n.subject, ...n.tags].filter(Boolean).map((t) => `<em>${esc(t)}</em>`).join('')}</span>` : ''}
        </button>
        <div class="card-foot">
          <select data-move="${esc(n.id)}" title="Class of this board" aria-label="Class of ${esc(n.title || 'board')}">${moveOpts(n.cls)}</select>
          <button class="card-act" data-home="dup" data-id="${esc(n.id)}" title="Make a copy (for example for next year's class)" aria-label="Copy ${esc(n.title || 'board')}">${icons.copy}</button>
        </div>
        <button class="card-del" data-home="delete" data-id="${esc(n.id)}" title="Delete this board" aria-label="Delete ${esc(n.title || 'board')}">${icons.trash}</button>
      </div>`));
    return `<div class="grid">${cards.join('')}</div>${list.length > max ? `<button class="act more" data-home="all">Show all ${list.length} boards</button>` : ''}`;
  }
  async renderResults() {
    const me = this.rn = (this.rn || 0) + 1, html = await this.results(), box = this.el.querySelector('#home-results');
    if (me === this.rn && box) box.innerHTML = html; // a newer search may have finished first
  }

  renderInstall() {
    const box = this.el.querySelector('#home-install'), inst = this.app.installer;
    if (!box || !inst) return;
    box.innerHTML = inst.installed ? '' : `<button class="quick-btn" data-home="install">${icons.download}<span>Install ChalkLab</span></button>${inst.windowsFile ? `<p class="tip setup">Or <a href="${inst.windowsFile}">download the Windows installer</a>. If Windows warns you, choose More info, then Run anyway.</p>` : ''}`;
  }

  async move(id, value, sel) {
    const app = this.app;
    let cls = value;
    if (value === '\u0001new') { cls = askNewClass(app); if (!cls) { this.sig = null; this.refresh(); return; } }
    await app.patchBoard(id, { class: cls });
    app.toast(cls ? `Moved to ${cls}.` : 'Moved out of its class.');
  }

  async click(e) {
    const hc = e.target.closest('[data-hc]');
    if (hc) { this.app.homeCards[+hc.dataset.i].click(hc.dataset.hc); return; }
    const b = e.target.closest('[data-home]');
    if (!b) return;
    const app = this.app, id = b.dataset.id;
    switch (b.dataset.home) {
      case 'continue': this.shell.show('board'); break;
      case 'new': if (await startBoard(app)) this.shell.show('board'); break;
      case 'kits': await changeUsual(app); break;
      case 'file': this.fileEl.click(); break;
      case 'open': await app.openBoard(id); this.shell.show('board'); break;
      case 'sample': if (await app.openTemplate(id)) this.shell.show('board'); break;
      case 'plan': { const cls = this.cls, title = cls && !app.templates.find((t) => t.id === id)?.ready && `Lesson ${lessonsOf(this.all, cls).length + 1}`; if (await app.openTemplate(id, { cls, title })) this.shell.show('board'); break; }
      case 'plan-del': if (confirm('Delete this lesson plan? Lessons already made from it stay.')) await app.lessonPlans.remove(id); break;
      case 'tab': this.shell.show(id); break;
      case 'tools': this.el.querySelector('.tools').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); break;
      case 'subject': this.subject = id; this.el.querySelector('#home-tools').innerHTML = this.tools(); break;
      case 'tool': this.shell.show('board'); app.useInsert(id); break;
      case 'install': app.installer?.install(); break;
      case 'fb': app.feedback?.open(id); break;
      case 'backup': await app.backup.save(); break;
      case 'restore': this.backupEl.click(); break;
      case 'update': e.preventDefault(); app.updater?.run(); break;
      case 'all': this.showAll = true; this.renderResults(); break;
      case 'cls': this.query = ''; this.showAll = false; this.sig = null; app.settings.set('homeClass', id); this.refresh(); break;
      case 'cls-new': { const c = askNewClass(app); if (c) { app.settings.set('homeClass', c); this.refresh(); } break; }
      case 'board-kits': await changeBoard(app); break;
      case 'lesson-new': { const c = app.settings.get().homeClass, l = lessonsOf(await app.storage.listNotes(), c), kits = l.length ? (await app.storage.loadNote(l.at(-1).id))?.kits : null; // a class keeps the kits of its last lesson
        if (await startBoard(app, { cls: c, title: `Lesson ${l.length + 1}`, ...(kits ? { kits } : {}) })) this.shell.show('board'); break; }
      case 'prep': app.prepLesson?.({ cls: app.settings.get().homeClass }); break;
      case 'dup': { const copy = await app.duplicateBoard(id); if (copy) app.toast(`Made a copy: "${copy.title}". Change its class with the menu on its card.`, 5000); break; }
      case 'cls-rename': {
        const from = app.settings.get().homeClass, to = prompt(`New name for "${from}":`, from);
        const name = to && classes.rename(from, to);
        if (!name || name === from) break;
        for (const n of lessonsOf(await app.storage.listNotes(), from)) await app.patchBoard(n.id, { class: name });
        classes.remove(from); classes.add(name); app.bus.emit('class-renamed', { from, to: name }); app.settings.set('homeClass', name); this.refresh();
        break;
      }
      case 'cls-del': {
        const c = app.settings.get().homeClass, names = app.roster?.get(c).names.length ? ' Its list of names is deleted too.' : '', ls = lessonsOf(await app.storage.listNotes(), c);
        if (!confirm(ls.length ? `Delete the class "${c}"? Its ${ls.length} lesson${ls.length > 1 ? 's stay' : ' stays'} under All boards, without a class.${names}` : `Delete the class "${c}"?${names}`)) break;
        for (const n of ls) await app.patchBoard(n.id, { class: '' });
        classes.remove(c); app.bus.emit('class-deleted', { name: c }); app.settings.set('homeClass', ''); this.refresh();
        break;
      }
      case 'delete': {
        const n = (await app.storage.listNotes()).find((x) => x.id === id);
        if (n && confirm(`Delete "${n.title || 'Untitled board'}" from this device? ${app.storage.owners[id] ? 'Its copy in your Google Drive goes to the Drive bin.' : 'This cannot be undone.'}`)) {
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
