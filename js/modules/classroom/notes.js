// Teacher notes: a private note for each page of the board. Kept with the board (page.notes), never drawn
// on it, so never in the student view, PDFs, pictures or student copies.
import { Float } from './class.js';
const s = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const NOTES_ICON = s('<path d="M5 3h10l4 4v14H5z"/><path d="M15 3v4h4M8.500 11h7M8.500 14.500h7M8.500 18h4"/>');

export class Notes extends Float {
  constructor(app) {
    super(app, 'notes', 'Teacher notes', NOTES_ICON);
    this.el.classList.add('wide');
    app.bus.on('ui', () => { if (!this.el.hidden && (this.page !== app.page || this.shown !== (app.page.notes || ''))) { if (this.page !== app.page) this.keep(); this.render(); } });
    app.bus.on('note', () => { this.page = null; });
  }
  render() {
    const p = this.page = this.app.page; this.shown = p.notes || '';
    if (!this.body.firstChild) {
      this.body.innerHTML = `<label class="fl-n"><span></span><textarea rows="8" maxlength="8000" placeholder="What to ask, what to watch for, answers, timings"></textarea></label><p class="fb-sub"></p>`;
      const t = this.body.querySelector('textarea'); t.addEventListener('blur', () => this.keep()); t.addEventListener('input', () => { clearTimeout(this.tm); this.tm = setTimeout(() => this.keep(), 1500); });
    }
    this.body.querySelector('span').textContent = `Page ${this.app.pageIndex + 1}`;
    this.body.querySelector('textarea').value = this.shown;
    this.body.querySelector('p').textContent = this.app.studentView?.on ? 'Your students do not see this.' : 'Sharing this whole window in a call? Then students see this too. Use Insert, Student view, and share that window.';
  }
  keep() { // goes to the page it was written on, even if another is open by now
    clearTimeout(this.tm);
    const t = this.body.querySelector('textarea').value, p = this.page;
    if (!p || t === (p.notes || '') || !this.app.note.pages.includes(p)) return;
    this.shown = t;
    this.app.exec({ op: 'pageProps', page: p.id, before: { notes: p.notes }, after: { notes: t || undefined } });
  }
  close() { if (this.page) this.keep(); super.close(); }
}
