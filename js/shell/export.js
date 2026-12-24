// Board > Save as PDF: the whole board or this page, as is or as a student handout
// (heading, name line, plain paper, room for notes). Made on the device; nothing is uploaded.
import { makePdf, planSheets, PAPERS } from '../core/pdfout.js';
import { FONT } from '../core/editor.js';
import { fileName } from '../core/format.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const DPI = 200, M = 28; // points of margin

// opts: { paper:'a4'|'letter', only: page index, list of them | null, handout, grid, name, notes }
export async function boardPdf(app, opts, onStep = () => {}) {
  const note = app.note, paper = PAPERS[opts.paper] || PAPERS.a4, px = DPI / 72;
  const idx = opts.only != null ? [opts.only].flat() : note.pages.map((_, i) => i);
  await app.ready(idx.map((i) => note.pages[i]));
  const head = opts.handout ? 58 : 0, foot = opts.handout || idx.length > 1 ? 16 : 0;
  const area = (land) => { const [w, h] = land ? [paper[1], paper[0]] : paper; return [w - 2 * M, (h - 2 * M - head - foot) * (opts.handout && opts.notes ? 0.6 : 1)]; };
  const plan = [];
  for (const i of idx) {
    app.withPage(i, () => {
      const c = app.contentBounds();
      if (!c) return;
      const b = { x0: c.x0 - 12, y0: c.y0 - 12, x1: c.x1 + 12, y1: c.y1 + 12 };
      const boxes = app.page.objects.map((o) => app.prep(o)?.bounds).filter(Boolean);
      for (const s of planSheets(b, boxes, area, opts.handout ? 'portrait' : 'auto')) plan.push({ ...s, page: i });
    });
  }
  if (!plan.length) throw new Error('There is nothing on this board to save yet.');
  const sheets = [], when = new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
  for (const [k, s] of plan.entries()) {
    onStep(k + 1, plan.length);
    const [w, h] = s.landscape ? [paper[1], paper[0]] : paper, cv = document.createElement('canvas');
    cv.width = Math.round(w * px); cv.height = Math.round(h * px);
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.setTransform(px, 0, 0, px, 0, 0);
    const [aw, ah] = area(s.landscape), r = s.rect, top = M + head;
    const dw = (r.x1 - r.x0) * s.scale, dh = Math.min((r.y1 - r.y0) * s.scale, ah), dx = opts.handout ? M : M + (aw - dw) / 2;
    if (opts.handout) {
      ctx.fillStyle = '#1d1d1f'; ctx.textBaseline = 'alphabetic';
      ctx.font = `600 16px ${FONT}`; ctx.fillText(note.title || 'Handout', M, M + 14, w - 2 * M);
      ctx.font = `10px ${FONT}`; ctx.fillStyle = '#5b626c';
      ctx.fillText([note.class, note.subject, when].filter(Boolean).join('  ·  '), M, M + 29, w - 2 * M);
      if (opts.name && k === 0) { ctx.fillStyle = '#1d1d1f'; ctx.fillText('Name', M, M + 48); ctx.strokeStyle = '#8a919b'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(M + 30, M + 49); ctx.lineTo(M + 260, M + 49); ctx.stroke(); }
    }
    ctx.save();
    ctx.beginPath(); ctx.rect(dx, top, dw, dh); ctx.clip();
    ctx.translate(dx, top); ctx.scale(s.scale, s.scale); ctx.translate(-r.x0, -r.y0);
    app.withPage(s.page, () => {
      app.drawBackground(ctx, opts.grid ? app.page : { ...app.page, bg: 'plain' }, r, s.scale * px, '#fff');
      app.covers?.as(opts.covers === 'open' ? 'open' : 'closed', () => app.drawObjects(ctx, r, false)) ?? app.drawObjects(ctx, r, false);
    });
    ctx.restore();
    if (opts.handout && opts.notes) {
      ctx.strokeStyle = '#c9ced6'; ctx.lineWidth = 0.6;
      for (let y = top + dh + 30; y < h - M - foot; y += 24) { ctx.beginPath(); ctx.moveTo(M, y); ctx.lineTo(w - M, y); ctx.stroke(); }
    }
    if (foot && plan.length > 1) { ctx.fillStyle = '#8a919b'; ctx.font = `9px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(`${k + 1} / ${plan.length}`, w / 2, h - M + 6); }
    const blob = await new Promise((res) => cv.toBlob(res, 'image/jpeg', 0.92));
    sheets.push({ w, h, iw: cv.width, ih: cv.height, jpeg: new Uint8Array(await blob.arrayBuffer()) });
    cv.width = 0;
  }
  return new Blob([makePdf(sheets, { title: note.title })], { type: 'application/pdf' });
}

export function openPdfDialog(app) {
  const s = { paper: 'a4', handout: false, covers: 'closed', all: true, grid: true, name: true, notes: false, ...app.settings.get().pdf }, el = document.createElement('div');
  el.className = 'fb-back';
  const check = (id, label, small, on) => `<label class="row"><span>${label}${small ? `<small>${small}</small>` : ''}</span><input type="checkbox" id="pdf-${id}"${on ? ' checked' : ''}></label>`;
  const render = () => {
    el.innerHTML = `<div class="fb" role="dialog" aria-modal="true" aria-labelledby="pdf-h">
      <h2 id="pdf-h">Save as PDF</h2>
      <div class="bk-seg"><button data-kind="board" class="${s.handout ? '' : 'on'}">Board as it is</button><button data-kind="handout" class="${s.handout ? 'on' : ''}">Student handout</button></div>
      <p class="fb-sub">${s.handout ? 'Portrait sheets on white paper with the board\'s name, class and date at the top.' : 'One sheet per board page; long pages run over several sheets.'}</p>
      <div>
      <label class="row"><span>Paper</span><select id="pdf-paper"><option value="a4">A4</option><option value="letter">Letter</option></select></label>
      ${app.note.pages.length > 1 ? check('all', 'All pages', `${app.note.pages.length} pages; off = only the page you are on`, s.all) : ''}
      ${s.handout ? check('name', 'Line for the student\'s name', '', s.name) + check('notes', 'Ruled lines for notes', 'Under each part of the board', s.notes) : ''}
      ${app.note.pages.some((p) => p.objects.some((o) => o.type === 'cover')) ? '<label class="row"><span>Covered answers<small>What is under your covers</small></span><select id="pdf-covers"><option value="closed">Stay covered (students)</option><option value="open">Show (answer copy)</option></select></label>' : ''}
      ${check('grid', 'Print the grid or lines', '', s.handout ? s.hgrid : s.grid)}
      </div>
      <p class="fb-status" id="pdf-status" role="status"></p>
      <div class="fb-row"><button class="act" data-kind="close">Cancel</button><button class="act primary" data-kind="go">Save PDF</button></div></div>`;
    el.querySelector('#pdf-paper').value = s.paper;
    const cv = el.querySelector('#pdf-covers'); if (cv) cv.value = s.covers;
  };
  render();
  document.body.appendChild(el);
  el.querySelector('[data-kind=go]').focus();
  el.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') el.remove(); });
  el.addEventListener('change', (e) => {
    const id = e.target.id.slice(4), v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    s[id === 'grid' && s.handout ? 'hgrid' : id] = v;
  });
  el.addEventListener('click', async (e) => {
    const k = e.target === el ? 'close' : e.target.closest('[data-kind]')?.dataset.kind;
    if (k === 'close') el.remove();
    if (k === 'board' || k === 'handout') { s.handout = k === 'handout'; render(); }
    if (k !== 'go') return;
    app.settings.set('pdf', s);
    const say = (t) => { const q = el.querySelector('#pdf-status'); if (q) q.textContent = t; };
    e.target.closest('button').disabled = true;
    try {
      const blob = await boardPdf(app, { ...s, grid: s.handout ? s.hgrid : s.grid, only: s.all || app.note.pages.length === 1 ? null : app.pageIndex }, (a, b) => say(`Sheet ${a} of ${b}…`));
      app.download(blob, fileName(app.note).replace(/\.chalklab\.json$/, '') + (s.handout ? '-handout.pdf' : '.pdf'));
      el.remove(); app.toast('PDF saved to your downloads.');
    } catch (err) { console.error(err); say(err.message); const go = el.querySelector('[data-kind=go]'); if (go) go.disabled = false; }
  });
}
