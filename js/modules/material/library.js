// The library: every book on this device, added by import (a copy in the browser) or by linking a
// folder on the PC (read in place, Chrome/Edge). Covers and page counts are made in the background.
import { icons } from '../../core/icons.js';
import { books, folders, folderSupported, canRead, bookFile } from './store.js';
import { openPdf, renderPage, closePdf } from './pdf.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const isPdf = (name) => /\.pdf$/i.test(name);
const titleOf = (name) => name.replace(/\.pdf$/i, '').replace(/[_]+/g, ' ').trim() || 'Untitled book';
const mb = (n) => (n >= 1e9 ? (n / 1e9).toFixed(1) + ' GB' : Math.max(0.1, n / 1e6).toFixed(1) + ' MB');
const ago = (t) => {
  if (!t) return 'not opened yet';
  const d = (Date.now() - t) / 1000;
  return d < 90 ? 'just now' : d < 3600 ? `${Math.round(d / 60)} min ago` : d < 86400 ? `${Math.round(d / 3600)} h ago` : `${Math.round(d / 86400)} days ago`;
};

export class Library {
  constructor(el, mat) {
    this.el = el; this.mat = mat; this.app = mat.app; this.urls = []; this.query = '';
    this.fileEl = Object.assign(document.createElement('input'), { type: 'file', accept: 'application/pdf,.pdf', multiple: true, hidden: true });
    this.fileEl.addEventListener('change', () => { const fs = [...this.fileEl.files]; this.fileEl.value = ''; this.importFiles(fs); });
    el.addEventListener('click', (e) => this.click(e));
    el.addEventListener('input', (e) => { if (e.target.id === 'lib-search') { this.query = e.target.value; this.filter(); } });
    // drop PDFs anywhere on the library
    el.addEventListener('dragover', (e) => { if ([...e.dataTransfer.items].some((i) => i.kind === 'file')) { e.preventDefault(); el.classList.add('drop'); } });
    el.addEventListener('dragleave', (e) => { if (e.target === el) el.classList.remove('drop'); });
    el.addEventListener('drop', (e) => { e.preventDefault(); el.classList.remove('drop'); this.importFiles([...e.dataTransfer.files]); });
  }

  async render() {
    const [list, fl] = await Promise.all([books.list(), folders.list()]);
    this.list = list;
    for (const u of this.urls) URL.revokeObjectURL(u);
    this.urls = [];
    const est = await navigator.storage?.estimate?.().catch(() => null);
    const imported = list.filter((b) => b.source === 'import').reduce((t, b) => t + (b.size || 0), 0);
    const cards = await Promise.all(list.map(async (b) => {
      const c = await books.cover(b.id).catch(() => null), url = c ? URL.createObjectURL(c) : null;
      if (url) this.urls.push(url);
      const where = b.source === 'folder' ? `${icons.folder}<span>${esc(fl.find((f) => f.id === b.folder)?.name || 'PC folder')}</span>` : '';
      return `<div class="card book-card" data-title="${esc((b.title + ' ' + b.name).toLowerCase())}">
        <button class="card-main" data-lib="open" data-id="${esc(b.id)}" title="Open ${esc(b.title)}">
          <span class="cover">${url ? `<img src="${url}" alt="">` : icons.book}</span>
          <span class="card-title">${esc(b.title)}</span>
          <span class="card-sub">${b.pages ? `${b.pages} pages · ` : ''}${b.lastPage > 1 ? `page ${b.lastPage} · ` : ''}${esc(ago(b.opened))}</span>
          ${where ? `<span class="card-sub where">${where}</span>` : ''}
        </button>
        <button class="card-del" data-lib="remove" data-id="${esc(b.id)}" title="Remove from library" aria-label="Remove ${esc(b.title)}">${icons.trash}</button>
      </div>`;
    }));
    const folderRows = fl.map((f) => `<span class="chip">${icons.folder}<span>${esc(f.name)}</span>
      <button class="chip-btn" data-lib="rescan" data-id="${esc(f.id)}" title="Look for new or removed books in this folder">Refresh</button>
      <button class="chip-btn" data-lib="unlink" data-id="${esc(f.id)}" title="Stop using this folder (the files on your PC are not touched)">Unlink</button></span>`).join('');
    this.el.innerHTML = `
      <div class="lib-wrap">
        <header class="lib-head">
          <div><h1>Material</h1><p>Your books and worksheets. They stay on this device and are never uploaded.</p></div>
          <div class="lib-actions">
            <button class="act primary" data-lib="import">${icons.plus}<span>Add PDF books</span></button>
            <button class="act" data-lib="prep" title="Make a lesson board from marks you saved in your books">${icons.board}<span>Lesson from marks</span></button>
            ${folderSupported() ? `<button class="act" data-lib="folder" title="Use a folder of PDFs on this PC without copying them">${icons.folder}<span>Link a PC folder</span></button>` : ''}
          </div>
        </header>
        ${folderRows ? `<div class="chips">${folderRows}</div>` : ''}
        ${list.length ? `
          <div class="lib-tools">
            <input id="lib-search" type="search" placeholder="Find a book" value="${esc(this.query)}" aria-label="Find a book">
            <span class="lib-count"></span>
          </div>
          <div class="grid books">${cards.join('')}</div>
          <p class="tip">${list.length} book${list.length > 1 ? 's' : ''}${imported ? ` · ${mb(imported)} stored in this browser` : ''}${est?.quota ? ` · ${mb(Math.max(0, est.quota - est.usage))} free` : ''}. Drop PDF files here to add them.</p>`
        : `<div class="empty">
            <div class="empty-icon">${icons.book}</div>
            <h2>Add your first book</h2>
            <p>Add PDF books${folderSupported() ? ', or link a folder of PDFs on this PC (read in place, nothing copied)' : ''}. Read and search them here; soon you will mark a diagram or problem and drop it onto the board.</p>
            <p class="tip">You can also drop PDF files here. Books stay on this device.</p>
          </div>`}
      </div>`;
    this.el.appendChild(this.fileEl);
    this.filter();
    this.fillMissing();
  }

  filter() {
    const q = this.query.trim().toLowerCase();
    let n = 0;
    for (const c of this.el.querySelectorAll('.book-card')) { const on = !q || c.dataset.title.includes(q); c.hidden = !on; n += on; }
    const cnt = this.el.querySelector('.lib-count');
    if (cnt) cnt.textContent = q ? `${n} found` : '';
  }

  async click(e) {
    const b = e.target.closest('[data-lib]');
    if (!b) return;
    const id = b.dataset.id;
    switch (b.dataset.lib) {
      case 'import': this.fileEl.click(); break;
      case 'prep': this.mat.app.prepLesson?.(); break;
      case 'folder': this.linkFolder(); break;
      case 'open': this.mat.openBook(id); break;
      case 'remove': {
        const bk = this.list.find((x) => x.id === id);
        const note = bk?.source === 'folder' ? ' The file stays in your PC folder.' : ' Its copy in this browser is deleted.';
        if (confirm(`Remove "${bk?.title}" from the library?${note}`)) { await books.remove(id); this.render(); }
        break;
      }
      case 'rescan': {
        const f = (await folders.list()).find((x) => x.id === id);
        if (f) this.scanFolder(f, true);
        break;
      }
      case 'unlink':
        if (confirm('Stop using this folder? Its books leave the library; the files on your PC are not touched.')) { await folders.remove(id); this.render(); }
        break;
    }
  }

  async importFiles(files) {
    const pdfs = files.filter((f) => isPdf(f.name) || f.type === 'application/pdf');
    if (!pdfs.length) { if (files.length) this.app.toast('Only PDF files can be added for now.'); return; }
    const have = new Set((this.list || []).map((b) => b.name + ':' + b.size));
    let added = 0;
    for (const f of pdfs) {
      if (have.has(f.name + ':' + f.size)) continue;
      const book = { id: crypto.randomUUID(), title: titleOf(f.name), name: f.name, size: f.size, pages: 0, added: Date.now(), opened: 0, lastPage: 1, source: 'import' };
      try { await books.addImported(book, f); added++; }
      catch (err) { this.app.toast(`Could not add "${f.name}": ${err.name === 'QuotaExceededError' ? 'this device is out of space for books.' : err.message}`, 8000); break; }
    }
    const skipped = pdfs.length - added;
    this.app.toast(added ? `Added ${added} book${added > 1 ? 's' : ''}.${skipped ? ` ${skipped} already in the library.` : ''}` : 'Already in the library.');
    navigator.storage?.persist?.().catch(() => {});
    this.render();
  }

  async linkFolder() {
    let handle;
    try { handle = await showDirectoryPicker({ id: 'chalklab-books', mode: 'read' }); }
    catch (err) { if (err.name !== 'AbortError') this.app.toast('Could not open that folder: ' + err.message); return; }
    const all = await folders.list();
    for (const f of all) if (await f.handle.isSameEntry?.(handle)) { this.app.toast(`"${handle.name}" is already linked. Refreshing it.`); return this.scanFolder(f, false); }
    const f = { id: crypto.randomUUID(), name: handle.name, handle, added: Date.now() };
    await folders.put(f);
    this.scanFolder(f, false);
  }

  // Find PDFs in a linked folder (and its subfolders, 3 levels down); add new ones, drop missing ones.
  async scanFolder(f, ask) {
    if (!(await canRead(f.handle, true))) { this.app.toast('ChalkLab needs permission to read that folder. Press Refresh and choose Allow.', 7000); return; }
    this.app.toast(`Looking for PDFs in "${f.name}"…`);
    const found = [];
    const walk = async (dir, path, depth) => {
      for await (const [name, h] of dir.entries()) {
        if (h.kind === 'file' && isPdf(name)) found.push({ path: path + name, h });
        else if (h.kind === 'directory' && depth < 3 && !name.startsWith('.')) await walk(h, path + name + '/', depth + 1);
      }
    };
    try { await walk(f.handle, '', 0); } catch (err) { this.app.toast('Could not read the folder: ' + err.message, 7000); return; }
    const existing = (await books.list()).filter((b) => b.folder === f.id);
    const byPath = new Map(existing.map((b) => [b.path, b]));
    let added = 0, removed = 0;
    for (const { path, h } of found) {
      if (byPath.has(path)) { byPath.delete(path); continue; }
      const file = await h.getFile().catch(() => null);
      await books.addLinked({ id: crypto.randomUUID(), title: titleOf(h.name), name: h.name, size: file?.size || 0, pages: 0, added: Date.now(), opened: 0, lastPage: 1, source: 'folder', folder: f.id, path }, h);
      added++;
    }
    if (ask) for (const b of byPath.values()) { await books.remove(b.id); removed++; }
    this.app.toast(`"${f.name}": ${found.length} PDF${found.length === 1 ? '' : 's'}${added ? `, ${added} new` : ''}${removed ? `, ${removed} gone` : ''}.`);
    this.render();
  }

  // Page counts and covers for books that do not have them yet, one at a time in the background.
  async fillMissing() {
    if (this.filling) return;
    this.filling = true;
    try {
      for (const b of (this.list || []).filter((x) => !x.pages)) {
        if (this.el.hidden) break;
        let doc;
        try {
          const file = await bookFile(b, false);
          doc = await openPdf(file);
          const page = await doc.getPage(1);
          const c = await renderPage(page, 180, undefined, 2);
          const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.8));
          const meta = await doc.getMetadata().catch(() => null);
          const t = meta?.info?.Title?.trim();
          await books.saveCover(b.id, blob);
          await books.patch(b.id, { pages: doc.numPages, ...(t && t.length > 3 && !/^untitled|\.(docx?|indd|tex)$/i.test(t) && b.title === titleOf(b.name) ? { title: t } : {}) });
          this.updateCard(b.id, blob, doc.numPages);
        } catch { /* folder not readable yet, or a broken file: try again next time */ }
        finally { closePdf(doc); }
      }
    } finally { this.filling = false; }
  }

  updateCard(id, blob, pages) {
    const card = this.el.querySelector(`[data-lib=open][data-id="${CSS.escape(id)}"]`);
    if (!card) return;
    const url = URL.createObjectURL(blob); this.urls.push(url);
    card.querySelector('.cover').innerHTML = `<img src="${url}" alt="">`;
    const sub = card.querySelector('.card-sub');
    if (!/pages/.test(sub.textContent)) sub.textContent = `${pages} pages · ` + sub.textContent;
  }
}
