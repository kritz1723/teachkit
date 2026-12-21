// "Lesson from marks": tick saved marks from any books, name the lesson, pick its class, and get a
// ready board: one problem or diagram per page (or all on one page), each linking back to its book.
import { books, marks } from './store.js';
import { openBook, closePdf, clipOf, lessonNote } from './booktools.js';
import { classes, lessonsOf, askNewClass } from '../../shell/classes.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export class PrepDialog {
  constructor(mat) { this.mat = mat; this.app = mat.app; this.el = null; }

  async open({ cls = '' } = {}) {
    this.close();
    const app = this.app, [all, bookList, boards] = await Promise.all([marks.all().catch(() => []), books.list().catch(() => []), app.storage.listNotes()]);
    const names = classes.list(boards), byBook = bookList.map((b) => ({ b, ms: all.filter((m) => m.book === b.id) })).filter((x) => x.ms.length);
    const n = cls ? lessonsOf(boards, cls).length + 1 : 0;
    const el = this.el = document.createElement('div');
    el.className = 'fb-back';
    el.innerHTML = `<form class="fb bk" role="dialog" aria-modal="true" aria-labelledby="pr-h">
      <h2 id="pr-h">Lesson from book marks</h2>
      <p class="fb-sub">Tick the problems and diagrams you saved as marks. ChalkLab makes a board with them, ready to teach.</p>
      <label class="row"><span>Name</span><input type="text" name="lname" maxlength="120" value="${esc(cls ? `Lesson ${n}` : 'New lesson')}"></label>
      <label class="row"><span>Class</span><select name="cls"><option value="">No class</option>${names.map((c) => `<option value="${esc(c)}"${c === cls ? ' selected' : ''}>${esc(c)}</option>`).join('')}<option value="\u0000new">New class…</option></select></label>
      ${byBook.length ? `<div class="bk-list">${byBook.map(({ b, ms }) => `<div class="bk-group">${esc(b.title || b.name)}</div>${ms.map((m) => `<label class="bk-item"><input type="checkbox" value="${esc(m.id)}"><span>${esc(m.title)}</span><em>p. ${m.page}</em></label>`).join('')}`).join('')}</div>
        <label class="bk-check"><input type="checkbox" name="one" checked> One per board page (untick to put them all on one page)</label>`
        : '<p class="fb-sub">No marks yet. In Material, open a book, press Clip, drag a box round a problem and choose Save mark. Then come back here.</p>'}
      <p class="fb-status" role="status"></p>
      <div class="fb-row"><button type="button" class="act" data-pr="close">Cancel</button>${byBook.length ? '<button type="submit" class="act primary">Make the lesson</button>' : '<button type="button" class="act primary" data-pr="material">Open Material</button>'}</div>
    </form>`;
    document.body.appendChild(el);
    this.all = all;
    const form = el.querySelector('form');
    el.addEventListener('click', (e) => {
      if (e.target === el) this.close();
      const b = e.target.closest('[data-pr]');
      if (b?.dataset.pr === 'close') this.close();
      if (b?.dataset.pr === 'material') { this.close(); this.mat.shell.show('material'); }
    });
    el.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') this.close(); });
    form.cls.addEventListener('change', () => {
      if (form.cls.value !== '\u0000new') return;
      const c = askNewClass(app);
      if (c) form.cls.insertBefore(new Option(c, c), form.cls.lastElementChild);
      form.cls.value = c;
    });
    form.addEventListener('submit', (e) => { e.preventDefault(); this.make(form); });
  }

  close() { this.el?.remove(); this.el = null; }

  async make(form) {
    const st = form.querySelector('.fb-status');
    const ids = [...form.querySelectorAll('.bk-list input:checked')].map((x) => x.value);
    const chosen = this.all.filter((m) => ids.includes(m.id));
    if (!chosen.length) { st.textContent = 'Tick at least one mark.'; return; }
    if (this.busy) return;
    this.busy = true;
    const clips = [];
    try {
      // one book open at a time; marks keep the order they are listed in
      for (const bookId of [...new Set(chosen.map((m) => m.book))]) {
        const { book, doc } = await openBook(bookId);
        try {
          for (const m of chosen.filter((x) => x.book === bookId)) {
            st.textContent = `Preparing ${clips.length + 1} of ${chosen.length}…`;
            clips.push({ ...(await clipOf(doc, book, m.page, m.rect, m.title)), order: ids.indexOf(m.id) });
          }
        } finally { closePdf(doc); }
      }
    } catch (e) { st.textContent = e.message; this.busy = false; return; }
    clips.sort((a, b) => a.order - b.order);
    const cls = form.cls.value === '\u0000new' ? '' : form.cls.value;
    const note = lessonNote({ title: form.lname.value.trim() || 'New lesson', cls, clips, onePerPage: form.one.checked });
    this.busy = false; this.close();
    await this.app.openNewNote(note);
    this.mat.shell.show('board');
    this.app.toast(`Lesson ready: ${clips.length} item${clips.length > 1 ? 's' : ''}${form.one.checked && clips.length > 1 ? `, one per page (${clips.length} pages)` : ''}.${cls ? ` Saved in ${cls}.` : ''}`, 6000);
  }
}
