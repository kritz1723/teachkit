// Lesson summary: a page (or a message) that says what was covered, made from the board's own headings,
// text and equations, plus pictures of the pages with handwriting, which cannot be read as text.
// The teacher ticks what goes in and adds homework. All on this device.
import { FONT, wrap } from '../../core/editor.js';
import { uuid, newPage } from '../../core/scene.js';
import { assetId } from '../../core/pictures.js';
import { fileName } from '../../core/format.js';
import { boardPdf } from '../../shell/export.js';
import { pointsOf, summaryText, covered, chosen, lines, MARK } from './points.js';

const s = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const SUM_ICON = s('<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 11.500l1 1 2-2M14 12h2.500M9 16.500l1 1 2-2M14 17h2.500"/>');
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const W = 960, H = 640, INK = '#1d1d1f', SOFT = '#6b7480', BLUE = '#1f5bd8';

// a page's drawing as a picture for the summary
async function snap(app, i) {
  const cv = app.withPage(i, () => {
    const b = app.contentBounds(), r = { x0: b.x0 - 16, y0: b.y0 - 16, x1: b.x1 + 16, y1: b.y1 + 16 }, w = r.x1 - r.x0, h = r.y1 - r.y0, k = Math.min(2, 1500 / Math.max(w, h));
    const c = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)) }), ctx = c.getContext('2d');
    ctx.setTransform(k, 0, 0, k, -r.x0 * k, -r.y0 * k);
    app.drawBackground(ctx, { ...app.page, bg: 'plain' }, r, k, '#fff'); app.drawObjects(ctx, r, false);
    return c;
  });
  let data = cv.toDataURL('image/webp', 0.88);
  if (!data.startsWith('data:image/webp')) data = cv.toDataURL('image/png');
  return { mime: data.slice(5, data.indexOf(';')), data, w: cv.width, h: cv.height };
}

// Board pages for the chosen things: { title, sub, pages, extra, homework, next, pics: [{ title, id, asset }] }
export function summaryPages(app, d) {
  const out = []; let pg, y;
  const fresh = () => { pg = newPage('plain'); out.push(pg); y = 0; put(out.length > 1 ? `${MARK}, continued` : MARK, 32, BLUE); if (out.length === 1) { put(d.title, 22, INK, 0, 4); put(d.sub, 16, SOFT); } y += 14; };
  const put = (t, size, color, x = 0, gap = 6) => { const l = wrap(t, size, W - x); pg.objects.push({ id: uuid(), type: 'text', x, y, text: l.join('\n'), size, color }); y += l.length * size * 1.25 + gap; };
  const room = (h) => { if (y + h > H) fresh(); };
  const line = (t) => { room(wrap(t, 20, W - 26).length * 25); const at = y; put('•', 20, BLUE); y = at; put(t, 20, INK, 26, 8); };
  const part = (h, items) => { if (!items.length) return; room(90); put(h, 23, BLUE, 0, 8); for (const q of items) q.kind === 'eq' ? eq(q.obj) : q.kind === 'head' ? (room(70), put(q.text, 19, BLUE, 26)) : line(q.text ?? q); y += 12; };
  const eq = (o) => { const k = Math.min(1, 28 / o.size, (W - 26) / o.w), h = o.h * k; room(h + 12); const at = y; y += Math.max(0, h / 2 - 12); put('•', 20, BLUE); y = at; pg.objects.push({ id: uuid(), type: 'equation', x: 26, y, w: +(o.w * k).toFixed(2), h: +h.toFixed(2), tex: o.tex, size: +(o.size * k).toFixed(2), color: INK }); y += Math.max(h, 25) + 10; };
  fresh();
  part('What we covered', covered(d.title, d.pages));
  part('Key points', [...chosen(d.pages), ...lines(d.extra)]);
  part('Homework', lines(d.homework)); part('Next time', lines(d.next));
  for (const p of d.pics) {
    const k = Math.min(W / p.asset.w, 560 / p.asset.h, 1), h = p.asset.h * k;
    room(h + 40); put(p.title, 20, BLUE); pg.objects.push({ id: uuid(), type: 'image', x: 0, y, w: Math.round(p.asset.w * k), h: Math.round(h), asset: p.id }); y += h + 20;
  }
  return out;
}

export function openSummary(app) {
  const note = app.note, pages = pointsOf(note.pages);
  if (!pages.length) { app.toast('There is nothing on this board to sum up yet.'); return; }
  const when = new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }), el = document.createElement('div');
  for (const p of pages) p.pic = p.ink;
  el.className = 'fb-back';
  const lessonName = note.title === 'Untitled board' ? pages[0].title : note.title, title = () => el.querySelector('#ls-title').value.trim() || lessonName;
  el.innerHTML = `<div class="fb ls" role="dialog" aria-modal="true" aria-labelledby="ls-h">
    <h2 id="ls-h">Lesson summary</h2>
    <p class="fb-sub">Made from what is on this board. Untick what you do not want. Handwriting goes in as a picture.</p>
    <label class="ls-f"><span>Lesson</span><input type="text" id="ls-title" maxlength="120" value="${esc(lessonName)}"></label>
    <div class="ls-list">${pages.map((p, i) => `<div class="ls-p" data-p="${i}"><label><input type="checkbox" data-k="on"${p.on ? ' checked' : ''}><b>${esc(p.title)}</b></label>${p.ink ? '<label class="ls-pic"><input type="checkbox" data-k="pic" checked>Picture</label>' : ''}
      ${p.points.length ? `<details${p.points.some((q) => q.on) && pages.length < 4 || p.recap ? ' open' : ''}><summary></summary>${p.points.map((q, j) => `<label><input type="checkbox" data-q="${j}"${q.on ? ' checked' : ''}><span>${esc(q.text)}</span></label>`).join('')}</details>` : ''}</div>`).join('')}</div>
    <label class="ls-f"><span>Your own points</span><textarea id="ls-extra" rows="2" placeholder="One on each line"></textarea></label>
    <label class="ls-f"><span>Homework</span><textarea id="ls-homework" rows="2"></textarea></label>
    <label class="ls-f"><span>Next time</span><input type="text" id="ls-next" maxlength="300"></label>
    <p class="fb-status" role="status"></p>
    <div class="fb-row wrap"><button class="act" data-ls="close">Cancel</button><button class="act" data-ls="copy" title="For WhatsApp, Classroom or email. Text only.">Copy as text</button><button class="act" data-ls="pdf" title="Also puts it at the end of this board">Save as PDF</button><button class="act primary" data-ls="put">Put on the board</button></div></div>`;
  document.body.appendChild(el);
  const say = (t) => { const q = el.querySelector('.fb-status'); if (q) q.textContent = t; };
  const counts = () => el.querySelectorAll('.ls-p').forEach((x, i) => { const p = pages[i], q = x.querySelector('summary'); x.classList.toggle('off', !p.on); if (q) q.textContent = `${p.points.filter((k) => k.on).length} of ${p.points.length} points`; });
  const val = (id) => el.querySelector('#ls-' + id).value, data = () => ({ title: title(), sub: [note.class, note.subject, when].filter(Boolean).join('  ·  '), pages, extra: val('extra'), homework: val('homework'), next: val('next') });
  counts();
  const put = async () => {
    say('Making the summary…');
    const pics = [], use = pages.filter((p) => p.on && p.pic);
    await app.ready(use.map((p) => note.pages[p.index]));
    for (const p of use) { const asset = await snap(app, p.index); pics.push({ title: p.title, asset, id: await assetId(asset.data) }); }
    if (app.note !== note) throw new Error('Another board was opened. Try again there.');
    for (const p of pics) app.addAsset(p.id, p.asset);
    const made = summaryPages(app, { ...data(), pics }), at = note.pages.length;
    app.exec({ op: 'batch', cmds: made.map((pageObj, i) => ({ op: 'addPage', pageObj, index: at + i })) });
    for (let i = made.length - 1; i >= 0; i--) { app.goToPage(at + i); app.fitToContent(); }
    return made.map((_, i) => at + i);
  };
  el.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') el.remove(); });
  el.addEventListener('change', (e) => {
    const x = e.target.closest('[data-p]'), p = x && pages[+x.dataset.p];
    if (!p) return;
    if (e.target.dataset.k) p[e.target.dataset.k] = e.target.checked; else p.points[+e.target.dataset.q].on = e.target.checked;
    counts();
  });
  let busy = false;
  el.addEventListener('click', async (e) => {
    const k = e.target === el ? '' : e.target.closest('[data-ls]')?.dataset.ls;
    if (k === 'close') el.remove();
    if (!k || k === 'close' || busy) return;
    if (k === 'copy') {
      try { await navigator.clipboard.writeText(summaryText(data())); say(`Copied. Paste it into a message.${pages.some((p) => p.on && p.pic) ? ' Pictures of handwriting are not in the text.' : ''}`); } catch { say('This browser did not allow copying. Use Save as PDF instead.'); }
      return;
    }
    busy = true;
    try {
      const at = await put();
      if (k === 'pdf') app.download(await boardPdf(app, { paper: app.settings.get().pdf?.paper || 'a4', only: at, grid: false, covers: 'closed' }), fileName(note).replace(/\.chalklab\.json$/, '') + '-summary.pdf');
      el.remove(); app.toast(k === 'pdf' ? 'Summary saved to your downloads, and added to the end of this board.' : 'Summary added at the end of this board. Undo takes it off.', 5000);
    } catch (err) { console.error(err); say(err.message); }
    busy = false;
  });
}
