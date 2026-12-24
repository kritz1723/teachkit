// "From a book" (book button on the board): pick a book, then a page number, a section from its
// contents, or saved marks, and put them on the board without leaving it.
//   - a page: on the current board page (or "Clip part of it" opens the reader at that page)
//   - a section: its pages as new board pages after this one, one book page each
//   - this lesson: the official chapter's pages as pictures (tap to put them on the board), and books, sections and pages kept with the board (note.material), and adding new files
//   - marks: one mark goes on this page; several become new board pages
import { books, marks } from './store.js';
import { openBook, closePdf, outlineOf, clipOf, pagesFor } from './booktools.js';
import { renderPage } from './pdf.js';
import { addFiles, ACCEPT } from './add.js';
import { addLink, bookOf, pagesOf, bestSection, headingOf, officialOf } from './lessonlinks.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const MAX_PAGES = 30; // a section longer than this is cut, so a whole book never lands on a board

export class InsertDialog {
  constructor(mat) { this.mat = mat; this.app = mat.app; this.el = null; this.tab = 'page'; }

  async open() {
    this.close(); this.chapter = null; this.chapter = null; this.gridOf = null; this.blocked = false;    const list = this.books = await books.list().catch(() => []);
    if (this.app.note.material?.length || !list.length || this.fitsChapter()) this.tab = 'lesson'; else if (this.tab === 'lesson') this.tab = 'page';
    const el = this.el = document.createElement('div');
    el.className = 'fb-back';
    el.innerHTML = `<div class="fb bk" role="dialog" aria-modal="true" aria-labelledby="bk-h">
      <h2 id="bk-h">From a book</h2>
      <div class="bk-seg" role="tablist">
        <button data-bk="tab" data-id="lesson" role="tab">This lesson</button>
        <button data-bk="tab" data-id="page" role="tab">Page</button>
        <button data-bk="tab" data-id="section" role="tab">Section</button>
        <button data-bk="tab" data-id="marks" role="tab">Marks</button>
      </div>
      <label class="row" id="bk-pick"><span>Book</span><select id="bk-book"></select></label>
      <div class="bk-body" id="bk-body"></div>
      <input type="file" id="bk-file" accept="${ACCEPT}" multiple hidden>
      <p class="fb-status" id="bk-status" role="status"></p>
      <div class="fb-row"><button class="act" data-bk="close">Close</button></div>
    </div>`;
    document.body.appendChild(el);
    el.addEventListener('click', (e) => this.click(e));
    el.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') this.close(); });
    el.addEventListener('change', (e) => {
      if (e.target.id === 'bk-book') this.pick(e.target.value);
      if (e.target.id === 'bk-file') { const fs = [...e.target.files]; e.target.value = ''; this.add(fs); }
      if (e.target.id === 'bk-page') this.preview();
      if (e.target.dataset.official) { this.chapter = +e.target.value; this.status(''); this.show('lesson'); }
    });
    el.addEventListener('input', (e) => { if (e.target.id === 'bk-page') { clearTimeout(this.pt); this.pt = setTimeout(() => this.preview(), 350); } });
    this.fillBooks();
    if (this.tab === 'lesson') this.show('lesson'); else await this.pick(el.querySelector('#bk-book').value);
  }

  // is this board about a chapter of a book we know?
  fitsChapter() { const t = this.app.note.title.toLowerCase(); return !!this.links?.items.some((c) => t.startsWith(c.title.toLowerCase())); }

  fillBooks(want = this.app.settings.get().lastBook) {
    const sel = this.el.querySelector('#bk-book');
    sel.innerHTML = this.books.map((b) => `<option value="${esc(b.id)}">${esc(b.title || b.name)}</option>`).join('');
    if (this.books.some((b) => b.id === want)) sel.value = want;
    for (const b of this.el.querySelectorAll('[data-bk=tab]:not([data-id=lesson])')) b.disabled = !this.books.length;
  }

  // ---- this lesson: what the teacher keeps with the open board ----
  showLesson(body) {
    const list = this.app.note.material || [];
    if (this.gridOf) { body.innerHTML = `<div class="bk-acts"><button class="act" data-bk="grid-back">‹ Back</button><strong>${esc(this.gridOf.title)}</strong></div><div class="bk-pages" id="bk-pages"></div>`; this.showPages(body.querySelector('#bk-pages'), this.gridOf.id); return; }
    const book = this.official(), first = this.fits; // the chapter comes first only when this board is about one
    body.innerHTML = `${first && book ? book + '<strong>Also for this lesson</strong>' : ''}${list.length ? `<div class="bk-list">${list.map((l) => {
      const there = !!bookOf(l, this.books), id = esc(l.id);
      return `<div class="bk-item bk-link"><span title="${esc(l.label || l.title)}">${esc(l.label || l.title)}<small>${l.label ? esc(l.title) + ', ' : ''}${pagesOf(l)}${there ? '' : ' · not on this device: add the file again'}</small></span>
        ${there ? `<button class="act" data-bk="l-open" data-id="${id}">Read</button><button class="act" data-bk="l-put" data-id="${id}">${l.to == null ? 'Choose pages' : 'Put on board'}</button>` : ''}
        <button class="act" data-bk="l-del" data-id="${id}" title="Take off this list (the book stays in Material)" aria-label="Take ${esc(l.label || l.title)} off this list">✕</button></div>`;
    }).join('')}</div>` : '<p class="fb-sub">Keep a worksheet, notes or part of another book here, one tap away while you teach.</p>'}
      <div class="bk-acts"><button class="act primary" data-bk="add">Add PDFs, a zip or photos…</button>${this.books.length ? '<button class="act" data-bk="tab" data-id="section">Choose from my books</button>' : ''}</div>
      <p class="fb-sub">Files stay on this device. The board keeps only the name and page numbers.</p>${first ? '' : book}`;
    if (book) this.showChapter();
  }

  // Official books other modules know of. The chapter that fits this board is chosen; its pages show as
  // pictures to put on the board. A chapter not on this device yet is fetched when the book's
  // website allows it, else downloaded and added once by hand.
  get links() { return this.app.bookLinks.find((b) => this.app.kitOn(b.kit)); }
  have(i, part) { return this.books.find((b) => { const o = officialOf([this.links], b.name); return o && o.i === i && o.part === part; }); }

  official() {
    const b = this.links;
    if (!b) return '';
    const t = this.app.note.title.toLowerCase(), cls = +(t.match(/class (\d+)/) || [])[1], fits = b.items.filter((c) => t.startsWith(c.title.toLowerCase()));
    if (this.chapter == null) { this.chapter = fits.length ? b.items.indexOf(fits.find((c) => c.cls === cls) || fits[0]) : bestSection(b.items, headingOf(this.app.page), t);
    this.fits = this.chapter >= 0; this.chapter = Math.max(0, this.chapter); }
    const c = b.items[this.chapter]; if (!c.links.some(([l]) => l === this.part)) this.part = c.links[0][0];
    return `<div class="bk-ncert"><strong>${esc(b.title)}</strong><select data-official="0" aria-label="Chapter">${b.items.map((x, i) => `<option value="${i}"${x === c ? ' selected' : ''}>Class ${x.cls}, ${x.ch}. ${esc(x.title)}</option>`).join('')}</select>
      <div class="bk-seg bk-part">${c.links.map(([l]) => `<button data-bk="part" data-id="${esc(l)}" class="${l === this.part ? 'on' : ''}" aria-pressed="${l === this.part}">${esc(l)}</button>`).join('')}</div>
      <div class="bk-pages" id="bk-pages"></div></div>`;
  }

  // under the chapter: its pages, or how to get it (Get is tried first; once refused, the steps by hand show)
  async showChapter() {
    const box = this.el?.querySelector('#bk-pages'), b = this.links;
    if (!box) return;
    const at = this.have(this.chapter, this.part), c = b.items[this.chapter], url = c.links.find(([l]) => l === this.part)[1];
    if (at) { await this.showPages(box, at.id); return; }
    this.gt = (this.gt || 0) + 1;
    box.innerHTML = this.blocked ? `<ol class="bk-steps">
        <li>Download <a href="${esc(url)}" target="_blank" rel="noopener">this chapter</a>${b.wholeOf ? `, or all of Class ${c.cls}: ${b.wholeOf(c.cls).map(([l, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(l)}</a>`).join(', ')}` : ''}.</li>
        <li><button class="act primary" data-bk="add">Add the file…</button> A zip can go in as it is.</li></ol>
        <p class="fb-sub">ChalkLab could not load the chapter straight from the book’s website, so it needs the file once. After that its pages open here, even offline.</p>`
      : `<p class="fb-sub">This chapter is not on this device yet.</p><div class="bk-acts"><button class="act primary" data-bk="get">Get this chapter</button><button class="act" data-bk="add">I have the file…</button></div>`;
  }

  async getChapter() {
    if (this.busy) return;
    const url = this.links.items[this.chapter].links.find(([l]) => l === this.part)[1];
    this.busy = true; this.status('Getting the chapter…');
    let blob = null;
    try { const r = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(60000) }); if (r.ok) blob = await r.blob(); } catch { /* the site refuses, or there is no connection */ }
    this.busy = false;
    if (!this.el) return;
    if (blob && (await blob.slice(0, 5).text()) === '%PDF-') { await this.add([new File([blob], url.split('/').pop(), { type: 'application/pdf' })]); return; }
    this.blocked = navigator.onLine; this.status(navigator.onLine ? '' : 'There is no internet connection.'); this.showChapter();
  }

  // Every page of a book as a small picture; tap the ones to put on the board.
  async showPages(box, id) {
    const turn = this.gt = (this.gt || 0) + 1, live = () => this.el && this.gt === turn && box.isConnected;
    this.picked = new Set(); box.innerHTML = '<p class="fb-sub">Opening the pages…</p>';
    if (this.book?.id !== id || !this.doc) {
      let o; try { o = await openBook(id); } catch (e) { if (live()) box.innerHTML = `<p class="fb-sub">${esc(e.message)}</p>`; return; }
      if (!live()) { closePdf(o.doc); return; }
      if (this.doc) closePdf(this.doc);
      this.book = o.book; this.doc = o.doc; this.outline = null; this.sel = null;
      const s = this.el.querySelector('#bk-book'); if (s) s.value = id;
    }
    const doc = this.doc, wait = [];
    box.innerHTML = `<div class="bk-grid">${Array.from({ length: doc.numPages }, (_, i) => `<button data-bk="pg" data-id="${i + 1}" aria-pressed="false" aria-label="Page ${i + 1}"><span></span><em>${i + 1}</em></button>`).join('')}</div><div class="bk-acts" id="bk-pick-acts"></div>`;
    this.pickActs();
    let busy = false;
    const draw = async () => { // one at a time, only pages scrolled into view
      if (busy) return; busy = true;
      while (wait.length && live() && this.doc === doc) { const b = wait.shift(); try { b.firstChild.replaceChildren(await renderPage(await doc.getPage(+b.dataset.id), 130)); } catch { if (live()) b.firstChild.textContent = 'No picture'; } }
      busy = false;
    };
    const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); wait.push(e.target); } if (!live()) io.disconnect(); else draw(); }, { root: box.firstChild, rootMargin: '150px' });
    for (const b of box.querySelectorAll('[data-bk=pg]')) io.observe(b);
  }

  pickActs() {
    const l = [...this.picked].sort((a, b) => a - b), box = this.el.querySelector('#bk-pick-acts');
    box.innerHTML = l.length ? `<button class="act primary" data-bk="put-pick">${l.length === 1 ? `Put page ${l[0]} on the board` : `Put ${l.length} pages on the board`}</button>${l.length === 1 ? `<button class="act" data-bk="clip-pick">Clip part of page ${l[0]}…</button>` : ''}<button class="act" data-bk="pick-none">Clear</button>` : '<span class="fb-sub">Tap the pages you want on the board.</span>';
  }

  keep(book, opts) {
    this.app.setBoardInfo({ material: addLink(this.app.note.material, book, opts) });
  }

  async add(files) {
    if (!files.length || this.busy) return;
    this.busy = true; this.status('Adding…');
    const r = await addFiles(files, this.app.bookLinks).catch((e) => ({ list: [], message: e.message }));
    this.busy = false;
    // chapters of a known book are found by the list above; anything else is kept with this lesson
    const known = r.list.map((b) => this.links && officialOf([this.links], b.name)).filter(Boolean);
    for (const b of r.list) if (!(this.links && officialOf([this.links], b.name))) this.keep(b);
    if (known.length && !known.some((o) => o.i === this.chapter)) { this.chapter = known[0].i; this.part = known[0].part; }
    if (!this.el) return;
    this.books = await books.list();
    if (!this.el) return;
    this.fillBooks(r.list[0]?.id); this.show('lesson'); this.status(r.message);
  }

  close() {
    clearTimeout(this.pt);
    this.el?.remove(); this.el = null;
    if (this.doc) { closePdf(this.doc); this.doc = null; }
    this.book = null; this.outline = null;
  }

  status(msg) { const s = this.el?.querySelector('#bk-status'); if (s) s.textContent = msg || ''; }

  async pick(id) {
    if (this.doc) { closePdf(this.doc); this.doc = null; }
    this.outline = null; this.sel = null; this.status('Opening the book…');
    try {
      const { book, doc } = await openBook(id);
      if (!this.el) { closePdf(doc); return; }
      this.book = book; this.doc = doc;
      this.app.settings.set('lastBook', id);
      this.status('');
      this.show(this.tab);
    } catch (e) { this.status(e.message); }
  }

  show(tab) {
    this.tab = tab;
    for (const b of this.el.querySelectorAll('[data-bk=tab]')) { const on = b.dataset.id === tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }
    const body = this.el.querySelector('#bk-body');
    this.el.querySelector('#bk-pick').hidden = tab === 'lesson';
    if (tab === 'lesson') { this.showLesson(body); return; }
    if (!this.doc) { body.innerHTML = ''; return; }
    if (tab === 'page') {
      const n = Math.min(this.book.lastPage || 1, this.doc.numPages);
      body.innerHTML = `<div class="bk-page">
        <div class="bk-prev" id="bk-prev">Page preview</div>
        <div class="bk-ctl">
          <div class="bk-num"><span>Page</span><input id="bk-page" type="number" min="1" max="${this.doc.numPages}" value="${n}" inputmode="numeric"><span class="fb-sub">of ${this.doc.numPages}</span></div>
          <button class="act primary" data-bk="put-page">Put this page on the board</button>
          <button class="act" data-bk="clip-page">Clip part of it…</button>
          <button class="act" data-bk="keep-page">Keep for this lesson</button>
          <p class="fb-sub">Clip opens the page in Material: drag a box round a problem or diagram, then Put on board.</p>
        </div></div>`;
      this.preview();
    } else if (tab === 'section') this.showSections(body);
    else this.showMarks(body);
  }

  get pageNo() {
    const v = Math.round(+this.el.querySelector('#bk-page')?.value);
    return Number.isFinite(v) ? Math.min(Math.max(1, v), this.doc.numPages) : 1;
  }

  async preview() {
    const box = this.el?.querySelector('#bk-prev');
    if (!box || !this.doc) return;
    const n = this.pageNo, want = this.book.id + ':' + n;
    this.want = want;
    try {
      const c = await renderPage(await this.doc.getPage(n), 200);
      if (this.want !== want || !this.el) return;
      box.replaceChildren(c);
    } catch { box.textContent = 'No preview'; }
  }

  async showSections(body) {
    body.innerHTML = '<p class="fb-sub">Reading the contents…</p>';
    if (!this.outline) this.outline = await outlineOf(this.doc);
    if (this.tab !== 'section' || !this.el) return;
    if (!this.outline.length) { body.innerHTML = '<p class="fb-sub">This book has no contents list. Use Page, or open it in Material and use Search.</p>'; return; }
    body.innerHTML = `<div class="bk-list" role="listbox">${this.outline.map((s, i) => `<button class="bk-item d${Math.min(s.depth, 3)}" data-bk="sec" data-id="${i}"><span>${esc(s.title)}</span><em>${s.page === s.end ? 'p. ' + s.page : `pp. ${s.page}–${s.end}`}</em></button>`).join('')}</div>
      <div class="bk-acts" id="bk-secacts"><span class="fb-sub">Choose a section.</span></div>`;
    // start at the section that fits the page being taught
    const i = bestSection(this.outline, headingOf(this.app.page), this.app.note.title);
    if (i >= 0) { this.selectSection(i); body.querySelector(`[data-bk=sec][data-id="${i}"]`).scrollIntoView({ block: 'nearest' }); }
  }

  selectSection(i) {
    const s = this.outline[i]; this.sel = s;
    for (const b of this.el.querySelectorAll('[data-bk=sec]')) b.classList.toggle('on', +b.dataset.id === i);
    const n = Math.min(s.end - s.page + 1, MAX_PAGES);
    this.el.querySelector('#bk-secacts').innerHTML = `
      <button class="act primary" data-bk="put-sec">Put ${n === 1 ? 'its page' : `its ${n} pages`} on the board</button>
      <button class="act" data-bk="keep-sec">Keep for this lesson</button>
      <button class="act" data-bk="put-first">Just page ${s.page}</button>
      ${s.end - s.page + 1 > MAX_PAGES ? `<span class="fb-sub">Long section: the first ${MAX_PAGES} pages.</span>` : ''}`;
  }

  async showMarks(body) {
    const list = await marks.of(this.book.id);
    if (this.tab !== 'marks' || !this.el) return;
    body.innerHTML = list.length ? `<div class="bk-list">${list.map((m) => `<label class="bk-item"><input type="checkbox" value="${esc(m.id)}"><span>${esc(m.title)}</span><em>p. ${m.page}</em></label>`).join('')}</div>
      <div class="bk-acts"><button class="act primary" data-bk="put-marks">Put on the board</button><span class="fb-sub">One goes on this page; several get a board page each.</span></div>`
      : '<p class="fb-sub">No marks in this book yet. In Material, open the book, press Clip, drag a box and choose Save mark.</p>';
    this.marks = list;
  }

  // New board pages after the current one, one clip each (one undo step), then go to the first.
  async addPages(clips) {
    const app = this.app, at = app.pageIndex + 1;
    for (const c of clips) app.addAsset(c.id, c.asset);
    const pages = pagesFor(clips, true, app.page.bg);
    app.exec({ op: 'batch', cmds: pages.map((p, i) => ({ op: 'addPage', pageObj: p, index: at + i })) });
    for (let i = 0; i < pages.length; i++) { app.goToPage(at + i); app.fitToContent(); }
    app.goToPage(at);
    this.mat.shell.show('board');
    app.toast(`Added ${pages.length} board page${pages.length > 1 ? 's' : ''} from "${this.book.title}". Use the page arrows to move between them.`, 6000);
  }

  async run(fn) {
    if (this.busy) return;
    this.busy = true; this.status('Preparing…');
    try { await fn(); } catch (e) { console.error(e); this.status(e.message || 'Something went wrong.'); this.busy = false; return; }
    this.busy = false; this.close();
  }

  link(id) { const l = this.app.note.material.find((x) => x.id === id); return { ...l, at: bookOf(l, this.books) }; }

  async click(e) {
    if (e.target === this.el) { this.close(); return; }
    const b = e.target.closest('[data-bk]');
    if (!b) return;
    const book = this.book, doc = this.doc;
    switch (b.dataset.bk) {
      case 'close': this.close(); break;
      case 'tab': this.gridOf = null; if (b.dataset.id === 'lesson' || this.doc) { this.status(''); this.show(b.dataset.id); } else { this.tab = b.dataset.id; await this.pick(this.el.querySelector('#bk-book').value); } break;
      case 'add': this.el.querySelector('#bk-file').click(); break;
      case 'part': this.part = b.dataset.id; this.status(''); this.show('lesson'); break;
      case 'get': await this.getChapter(); break;
      case 'grid-back': this.gridOf = null; this.show('lesson'); break;
      case 'pg': {
        const n = +b.dataset.id, on = !this.picked.has(n);
        if (on && this.picked.size >= MAX_PAGES) { this.status(`Up to ${MAX_PAGES} pages at a time.`); break; }
        if (on) this.picked.add(n); else this.picked.delete(n);
        b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); this.pickActs(); break;
      }
      case 'pick-none': this.picked.clear(); for (const x of this.el.querySelectorAll('.bk-grid .on')) { x.classList.remove('on'); x.setAttribute('aria-pressed', false); } this.pickActs(); break;
      case 'clip-pick': { const n = [...this.picked][0], id = book.id; this.close(); this.mat.shell.open({ module: 'material', book: id, page: n, clip: true }); break; }
      case 'put-pick': {
        const l = [...this.picked].sort((x, y) => x - y);
        await this.run(async () => {
          const clips = [];
          for (const [i, n] of l.entries()) { if (l.length > 1) this.status(`Preparing page ${i + 1} of ${l.length}…`); clips.push({ ...(await clipOf(doc, book, n, null)), whole: true }); }
          if (clips.length === 1) await this.mat.toBoard({ asset: clips[0].asset, title: clips[0].obj.title, src: clips[0].obj.src }); else await this.addPages(clips);
        });
        break;
      }
      case 'keep-page': { const n = this.pageNo; this.keep(book, { from: n, to: n }); this.show('lesson'); this.status('Kept with this lesson.'); break; }
      case 'keep-sec': { const s = this.sel; this.keep(book, { from: s.page, to: s.end, label: s.title }); this.show('lesson'); this.status('Kept with this lesson.'); break; }
      case 'l-del': this.app.setBoardInfo({ material: this.app.note.material.filter((l) => l.id !== b.dataset.id) }); this.show('lesson'); this.status(''); break;
      case 'l-open': { const l = this.link(b.dataset.id); this.close(); this.mat.shell.open({ module: 'material', book: l.at.id, page: l.from }); break; }
      case 'l-put': {
        const l = this.link(b.dataset.id);
        if (l.to == null) { this.gridOf = { id: l.at.id, title: l.at.title || l.title }; this.show('lesson'); break; }
        await this.run(async () => {
          const o = await openBook(l.at.id), clips = [], last = Math.min(l.to, l.from + MAX_PAGES - 1, o.doc.numPages);
          try {
            for (let n = l.from; n <= last; n++) { this.status(`Preparing page ${n} of ${l.from}–${last}…`); clips.push({ ...(await clipOf(o.doc, o.book, n, null, `${l.label || o.book.title}, p. ${n}`)), whole: true }); }
          } finally { closePdf(o.doc); }
          this.book = o.book;
          if (clips.length === 1) await this.mat.toBoard({ asset: clips[0].asset, title: clips[0].obj.title, src: clips[0].obj.src });
          else await this.addPages(clips);
        });
        break;
      }
      case 'sec': this.selectSection(+b.dataset.id); break;
      case 'put-page': { const n = this.pageNo; await this.run(async () => { const c = await clipOf(doc, book, n, null); await this.mat.toBoard({ asset: c.asset, title: c.obj.title, src: c.obj.src }); }); break; }
      case 'clip-page': { const n = this.pageNo, id = book.id; this.close(); this.mat.shell.open({ module: 'material', book: id, page: n, clip: true }); break; }
      case 'put-first': { const s = this.sel; await this.run(async () => { const c = await clipOf(doc, book, s.page, null, `${s.title} (p. ${s.page})`); await this.mat.toBoard({ asset: c.asset, title: c.obj.title, src: c.obj.src }); }); break; }
      case 'put-sec': {
        const s = this.sel, last = Math.min(s.end, s.page + MAX_PAGES - 1);
        await this.run(async () => {
          const clips = [];
          for (let n = s.page; n <= last; n++) { this.status(`Preparing page ${n} of ${s.page}–${last}…`); clips.push({ ...(await clipOf(doc, book, n, null, `${s.title}, p. ${n}`)), whole: true }); }
          await this.addPages(clips);
        });
        break;
      }
      case 'put-marks': {
        const ids = [...this.el.querySelectorAll('.bk-list input:checked')].map((x) => x.value), chosen = this.marks.filter((m) => ids.includes(m.id));
        if (!chosen.length) { this.status('Tick one or more marks first.'); break; }
        await this.run(async () => {
          const clips = [];
          for (const m of chosen) clips.push(await clipOf(doc, book, m.page, m.rect, m.title));
          if (clips.length === 1) await this.mat.toBoard({ asset: clips[0].asset, title: clips[0].obj.title, src: clips[0].obj.src });
          else await this.addPages(clips);
        });
        break;
      }
    }
  }
}
