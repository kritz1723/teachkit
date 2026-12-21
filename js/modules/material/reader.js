// Book reader: pages scroll top to bottom, drawn only near the screen (big books stay light);
// contents (the PDF's outline), search inside the book, zoom, and it remembers the page.
import { icons } from '../../core/icons.js';
import { books, bookFile } from './store.js';
import { openPdf, renderPage, pdfjs, closePdf } from './pdf.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const GAP = 14, KEEP = 12; // px between pages; pages kept drawn at once
const ZOOMS = [0.5, 0.67, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3];
const close = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>`;
const search = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/></svg>`;
const list = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg>`;
const fit = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V5h4M20 9V5h-4M4 15v4h4M20 15v4h-4"/></svg>`;

export class Reader {
  constructor(el, mat) {
    this.el = el; this.mat = mat; this.app = mat.app;
    this.doc = null; this.book = null; this.pages = []; this.drawn = new Set(); this.text = new Map();
    this.zoom = 'fit'; this.side = null; this.hits = []; this.mark = null;
    el.innerHTML = `
      <div class="rd-bar pill" role="toolbar" aria-label="Book">
        <button class="btn" data-rd="back" title="Back to the library (Esc)">${icons.prev}</button>
        <span class="rd-title"></span>
        <span class="sep"></span>
        <button class="btn" data-rd="contents" title="Contents">${list}</button>
        <button class="btn" data-rd="search" title="Search this book (Ctrl+F)">${search}</button>
        <span class="sep"></span>
        <button class="btn" data-rd="prevp" title="Previous page">${icons.prev}</button>
        <span class="rd-page"><input type="text" inputmode="numeric" aria-label="Page number" value="1"><span class="rd-of">/ 1</span></span>
        <button class="btn" data-rd="nextp" title="Next page">${icons.next}</button>
        <span class="sep rd-z"></span>
        <button class="btn rd-z" data-rd="zout" title="Zoom out (−)">${icons.minus}</button>
        <button class="zv rd-z rd-zv" data-rd="fit" title="Fit page width">Fit</button>
        <button class="btn rd-z" data-rd="zin" title="Zoom in (+)">${icons.plus}</button>
      </div>
      <aside class="rd-side" hidden>
        <div class="rd-side-head"><strong></strong><button class="btn" data-rd="closeside" title="Close">${close}</button></div>
        <div class="rd-find" hidden><input type="search" placeholder="Search this book" aria-label="Search this book"><span class="rd-status" role="status"></span></div>
        <div class="rd-list"></div>
      </aside>
      <div class="rd-scroll" tabindex="0"><div class="rd-pages"></div></div>`;
    this.scroller = el.querySelector('.rd-scroll'); this.host = el.querySelector('.rd-pages');
    this.pageIn = el.querySelector('.rd-page input');
    el.addEventListener('click', (e) => this.click(e));
    this.pageIn.addEventListener('change', () => this.goto(parseInt(this.pageIn.value, 10) || 1));
    this.pageIn.addEventListener('focus', () => this.pageIn.select());
    el.querySelector('.rd-find input').addEventListener('keydown', (e) => { if (e.key === 'Enter') this.find(e.target.value); });
    this.scroller.addEventListener('scroll', () => this.onScroll(), { passive: true });
    // Ctrl + wheel or trackpad pinch zooms the book, not the page
    this.scroller.addEventListener('wheel', (e) => { if (e.ctrlKey) { e.preventDefault(); this.step(e.deltaY < 0 ? 1 : -1); } }, { passive: false });
    this.ro = new ResizeObserver(() => { if (this.doc && this.zoom === 'fit') this.layout(); });
    this.ro.observe(this.scroller);
  }

  async open(id, page) {
    const book = await books.get(id);
    if (!book) { this.app.toast('That book is no longer in the library.'); return false; }
    if (this.book?.id === id && this.doc) { if (page) this.goto(page, true); return true; }
    let file;
    try { file = await bookFile(book, true); } catch (err) { this.app.toast(err.message, 8000); return false; }
    this.closeDoc();
    this.book = book;
    this.el.querySelector('.rd-title').textContent = book.title;
    this.el.querySelector('.rd-title').title = book.title;
    this.host.innerHTML = '<p class="rd-loading">Opening…</p>';
    try { this.doc = await openPdf(file); }
    catch (err) {
      this.host.innerHTML = '';
      this.app.toast(err.name === 'PasswordException' ? 'This PDF is password-protected, which ChalkLab cannot open yet.' : `Could not open "${book.name}": ${err.message}`, 8000);
      return false;
    }
    const n = this.doc.numPages;
    this.el.querySelector('.rd-of').textContent = '/ ' + n;
    this.zoom = book.zoom || 'fit';
    // all page sizes up front (fast, no drawing) so the scroll bar is right from the start
    const first = (await this.doc.getPage(1)).getViewport({ scale: 1 });
    this.pages = Array.from({ length: n }, (_, i) => ({ n: i + 1, w: first.width, h: first.height, el: null, canvas: null, sized: i === 0 }));
    this.host.innerHTML = '';
    for (const p of this.pages) {
      p.el = document.createElement('div'); p.el.className = 'rd-pg'; p.el.dataset.n = p.n;
      p.el.innerHTML = `<span class="rd-pn">${p.n}</span>`;
      this.host.appendChild(p.el);
    }
    this.layout();
    books.patch(id, { opened: Date.now(), pages: n });
    this.outline = null; this.text.clear(); this.hits = [];
    this.goto(page || book.lastPage || 1, true);
    this.sizeRest();
    if (this.side === 'contents') this.showContents(); else if (this.side === 'search') this.showSearch();
    return true;
  }

  closeDoc() {
    for (const p of this.pages) p.canvas?._task?.cancel();
    this.pages = []; this.drawn.clear();
    closePdf(this.doc); this.doc = null;
  }

  // Real sizes of the other pages (books mix page sizes, e.g. fold-out diagrams), a few at a time.
  async sizeRest() {
    const doc = this.doc;
    for (let i = 1; i < this.pages.length; i++) {
      if (doc !== this.doc) return;
      const vp = (await doc.getPage(i + 1)).getViewport({ scale: 1 }), p = this.pages[i];
      if (Math.abs(vp.width - p.w) > 1 || Math.abs(vp.height - p.h) > 1) { p.w = vp.width; p.h = vp.height; this.layoutPage(p); }
      p.sized = true;
      if (i % 40 === 0) await new Promise((r) => setTimeout(r, 0));
    }
  }

  get scale() {
    if (this.zoom !== 'fit') return this.zoom;
    const avail = Math.max(200, this.scroller.clientWidth - 2 * GAP - 8);
    return Math.min(avail / this.pages[0].w, 4);
  }

  layout() {
    const cur = this.current || 1;
    for (const p of this.pages) this.layoutPage(p);
    this.el.querySelector('.rd-zv').textContent = this.zoom === 'fit' ? 'Fit' : Math.round(this.zoom * 100) + '%';
    for (const n of this.drawn) this.undraw(this.pages[n - 1]);
    this.goto(cur, true);
  }

  layoutPage(p) {
    const s = this.scale;
    p.el.style.width = Math.round(p.w * s) + 'px';
    p.el.style.height = Math.round(p.h * s) + 'px';
  }

  goto(n, instant) {
    if (!this.pages.length) return;
    n = Math.max(1, Math.min(this.pages.length, n));
    const p = this.pages[n - 1];
    this.scroller.scrollTo({ top: p.el.offsetTop - GAP, behavior: instant ? 'instant' : 'smooth' });
    this.setCurrent(n);
    this.draw();
  }

  setCurrent(n) {
    if (n === this.current) return;
    this.current = n;
    if (document.activeElement !== this.pageIn) this.pageIn.value = n;
    clearTimeout(this.saveT);
    const id = this.book?.id;
    this.saveT = setTimeout(() => id && books.patch(id, { lastPage: n }), 600);
  }

  onScroll() {
    if (!this.pages.length) return;
    const mid = this.scroller.scrollTop + this.scroller.clientHeight * 0.35;
    // binary search for the page under the upper third of the screen
    let lo = 0, hi = this.pages.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (this.pages[m].el.offsetTop <= mid) lo = m; else hi = m - 1; }
    this.setCurrent(lo + 1);
    cancelAnimationFrame(this.drawRaf);
    this.drawRaf = requestAnimationFrame(() => this.draw());
  }

  // Draw pages on and near the screen; let go of far ones.
  draw() {
    const top = this.scroller.scrollTop, bottom = top + this.scroller.clientHeight, margin = this.scroller.clientHeight;
    const want = this.pages.filter((p) => p.el.offsetTop + p.el.offsetHeight > top - margin && p.el.offsetTop < bottom + margin);
    for (const p of want) if (!p.canvas) this.drawPage(p);
    if (this.drawn.size > KEEP) {
      const keep = new Set(want.map((p) => p.n));
      const far = [...this.drawn].filter((n) => !keep.has(n)).sort((a, b) => Math.abs(b - this.current) - Math.abs(a - this.current));
      for (const n of far.slice(0, this.drawn.size - KEEP)) this.undraw(this.pages[n - 1]);
    }
  }

  async drawPage(p) {
    const doc = this.doc, c = document.createElement('canvas');
    p.canvas = c; this.drawn.add(p.n);
    try {
      const page = await doc.getPage(p.n);
      if (p.canvas !== c) return;
      await renderPage(page, p.w * this.scale, c);
      if (p.canvas !== c || doc !== this.doc) return;
      p.el.prepend(c);
      if (this.mark?.page === p.n) this.showMark(p);
    } catch (err) {
      if (err?.name !== 'RenderingCancelledException' && p.canvas === c) { p.canvas = null; this.drawn.delete(p.n); }
    }
  }

  undraw(p) {
    if (!p?.canvas) return;
    p.canvas._task?.cancel(); p.canvas.remove(); p.canvas.width = 0; p.canvas = null;
    p.el.querySelectorAll('.rd-hit').forEach((h) => h.remove());
    this.drawn.delete(p.n);
  }

  setZoom(z) {
    this.zoom = z;
    if (this.book) books.patch(this.book.id, { zoom: z });
    this.layout();
  }

  step(d) {
    const s = this.scale;
    const i = d > 0 ? ZOOMS.findIndex((z) => z > s + 0.01) : ZOOMS.findLastIndex((z) => z < s - 0.01);
    if (i >= 0) this.setZoom(ZOOMS[i]);
  }

  click(e) {
    const b = e.target.closest('[data-rd]');
    if (b) {
      switch (b.dataset.rd) {
        case 'back': this.mat.showLibrary(); break;
        case 'prevp': this.goto(this.current - 1); break;
        case 'nextp': this.goto(this.current + 1); break;
        case 'zin': this.step(1); break;
        case 'zout': this.step(-1); break;
        case 'fit': this.setZoom('fit'); break;
        case 'contents': this.side === 'contents' ? this.closeSide() : this.showContents(); break;
        case 'search': this.side === 'search' ? this.closeSide() : this.showSearch(); break;
        case 'closeside': this.closeSide(); break;
      }
      return;
    }
    const go = e.target.closest('[data-page]');
    if (go) {
      const n = +go.dataset.page;
      if (go.dataset.q) this.mark = { page: n, q: go.dataset.q };
      this.goto(n);
      const p = this.pages[n - 1];
      if (p?.canvas?.isConnected && this.mark) this.showMark(p);
      if (matchMedia('(max-width: 900px)').matches) this.closeSide();
    }
  }

  key(e) {
    if (!this.doc || e.target.closest('input')) {
      if (e.key === 'Escape' && e.target.closest('.rd-find')) this.closeSide();
      return;
    }
    const k = e.key;
    if ((e.ctrlKey || e.metaKey) && k === 'f') { e.preventDefault(); this.showSearch(); }
    else if (k === 'ArrowRight' || k === 'PageDown' && e.shiftKey) { e.preventDefault(); this.goto(this.current + 1); }
    else if (k === 'ArrowLeft' || k === 'PageUp' && e.shiftKey) { e.preventDefault(); this.goto(this.current - 1); }
    else if (k === 'Home' && e.ctrlKey) this.goto(1);
    else if (k === 'End' && e.ctrlKey) this.goto(this.pages.length);
    else if (k === '+' || k === '=') this.step(1);
    else if (k === '-') this.step(-1);
    else if (k === '0') this.setZoom('fit');
    else if (k === 'Escape') { if (this.side) this.closeSide(); else this.mat.showLibrary(); }
  }

  openSide(kind, title) {
    this.side = kind;
    const s = this.el.querySelector('.rd-side');
    s.hidden = false; s.querySelector('strong').textContent = title;
    s.querySelector('.rd-find').hidden = kind !== 'search';
    this.el.classList.add('with-side');
    this.el.querySelectorAll('[data-rd=contents],[data-rd=search]').forEach((b) => b.classList.toggle('on', b.dataset.rd === kind));
    if (this.zoom === 'fit') this.layout();
    return s.querySelector('.rd-list');
  }

  closeSide() {
    this.side = null;
    this.el.querySelector('.rd-side').hidden = true;
    this.el.classList.remove('with-side');
    this.el.querySelectorAll('[data-rd=contents],[data-rd=search]').forEach((b) => b.classList.remove('on'));
    if (this.zoom === 'fit') this.layout();
    this.scroller.focus({ preventScroll: true });
  }

  async showContents() {
    const box = this.openSide('contents', 'Contents');
    if (!this.doc) return;
    box.innerHTML = '<p class="rd-status">Reading the contents…</p>';
    const doc = this.doc;
    if (!this.outline) {
      const items = await doc.getOutline().catch(() => null);
      const resolve = async (dest) => {
        try {
          const d = typeof dest === 'string' ? await doc.getDestination(dest) : dest;
          if (!Array.isArray(d)) return null;
          return typeof d[0] === 'number' ? d[0] + 1 : (await doc.getPageIndex(d[0])) + 1;
        } catch { return null; }
      };
      const walk = async (its, depth) => {
        let html = '';
        for (const it of its || []) {
          const page = it.dest ? await resolve(it.dest) : null;
          html += `<button class="rd-item d${Math.min(depth, 3)}" ${page ? `data-page="${page}"` : 'disabled'}><span>${esc(it.title)}</span>${page ? `<em>${page}</em>` : ''}</button>`;
          if (it.items?.length) html += await walk(it.items, depth + 1);
        }
        return html;
      };
      this.outline = items?.length ? await walk(items, 0) : '';
    }
    if (doc !== this.doc || this.side !== 'contents') return;
    box.innerHTML = this.outline || '<p class="rd-status">This PDF has no contents list. Use Search to find a chapter or problem.</p>';
  }

  showSearch() {
    const box = this.openSide('search', 'Search');
    const inp = this.el.querySelector('.rd-find input');
    inp.focus(); inp.select();
    if (!this.hits.length) box.innerHTML = '<p class="rd-status">Type a word, a problem number or a formula name, then press Enter.</p>';
  }

  async pageText(n) {
    if (!this.text.has(n)) {
      const page = await this.doc.getPage(n);
      const tc = await page.getTextContent();
      // join items, keeping where each starts so a match can be traced back to its text items
      let s = '';
      const starts = [];
      for (const it of tc.items) { if (!('str' in it)) continue; starts.push([s.length, it]); s += it.str + (it.hasEOL ? '\n' : ' '); }
      this.text.set(n, { s, low: s.toLowerCase(), starts });
    }
    return this.text.get(n);
  }

  async find(q) {
    q = q.trim();
    const box = this.el.querySelector('.rd-list'), status = this.el.querySelector('.rd-status') || box;
    if (!q || !this.doc) return;
    const doc = this.doc, low = q.toLowerCase(), token = (this.findToken = {});
    this.hits = []; box.innerHTML = '';
    const stat = this.el.querySelector('.rd-find .rd-status');
    let html = '', textless = 0;
    for (let n = 1; n <= this.pages.length; n++) {
      if (token !== this.findToken || doc !== this.doc) return;
      const t = await this.pageText(n);
      if (!t.s.trim()) textless++;
      let i = t.low.indexOf(low), per = 0;
      while (i >= 0 && per < 5) {
        const a = Math.max(0, i - 40), snippet = esc(t.s.slice(a, i)) + '<mark>' + esc(t.s.slice(i, i + q.length)) + '</mark>' + esc(t.s.slice(i + q.length, i + q.length + 50));
        this.hits.push(n);
        html += `<button class="rd-item hit" data-page="${n}" data-q="${esc(q)}"><em>p. ${n}</em><span>${(a ? '…' : '') + snippet.replace(/\n/g, ' ')}</span></button>`;
        i = t.low.indexOf(low, i + low.length); per++;
      }
      if (n % 20 === 0 || n === this.pages.length) {
        stat.textContent = n < this.pages.length ? `Searching… page ${n} of ${this.pages.length}` : `${this.hits.length || 'No'} result${this.hits.length === 1 ? '' : 's'}`;
        box.innerHTML = html; await new Promise((r) => setTimeout(r, 0));
      }
      if (this.hits.length >= 300) { stat.textContent = '300+ results: try more words'; break; }
    }
    box.innerHTML = html;
    if (!this.hits.length && textless > this.pages.length * 0.8) box.innerHTML = '<p class="rd-status">This book is scanned pictures of pages with no text inside, so it cannot be searched. Use Contents or page numbers.</p>';
    void status;
  }

  // Yellow boxes over the text items that contain the searched words on a page.
  async showMark(p) {
    p.el.querySelectorAll('.rd-hit').forEach((h) => h.remove());
    const { q } = this.mark, low = q.toLowerCase(), t = await this.pageText(p.n), m = await pdfjs();
    const page = await this.doc.getPage(p.n), vp = page.getViewport({ scale: this.scale });
    let i = t.low.indexOf(low);
    while (i >= 0) {
      for (const [start, it] of t.starts) {
        if (start + it.str.length < i || start > i + low.length) continue;
        const tr = m.Util.transform(vp.transform, it.transform);
        const h = Math.hypot(tr[2], tr[3]), w = it.width * this.scale;
        const d = document.createElement('span'); d.className = 'rd-hit';
        Object.assign(d.style, { left: tr[4] + 'px', top: tr[5] - h + 'px', width: w + 'px', height: h * 1.15 + 'px' });
        p.el.appendChild(d);
      }
      i = t.low.indexOf(low, i + low.length);
    }
  }
}
