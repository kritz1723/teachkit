// Copy for students: one file with a picture of every page that opens in any browser, also on a phone and
// without internet. No scripts, no notes; answers under covers open with a tap.
import { fileName } from '../../core/format.js';
import { headingOf } from '../material/lessonlinks.js';
const s = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const COPY_ICON = s('<path d="M7 3h7l4 4v6"/><path d="M14 3v4h4M18 21H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1"/><path d="M13 17h8M18 14l3 3-3 3"/>');
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// pages: [{ title, shut: data URL, open?: data URL with the answers }]
export function studentHtml({ title, sub, pages }) {
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'">
<title>${esc(title)}</title>
<style>body{margin:0;background:#eef0f3;color:#1d1d1f;font:17px/1.45 system-ui,sans-serif}main{max-width:1000px;margin:auto;padding:20px 14px 40px}h1{font-size:26px;margin:0}header p{margin:4px 0 20px;color:#5b626c}section{background:#fff;border-radius:12px;padding:12px;margin:0 0 16px}h2{font-size:14px;font-weight:600;color:#5b626c;margin:0 0 8px}img{display:block;width:100%;height:auto}summary{cursor:pointer;padding:12px 4px 4px;color:#1f5bd8;font-weight:600}@media print{body{background:#fff}section{break-inside:avoid;padding:0}summary{display:none}}</style></head>
<body><main><header><h1>${esc(title)}</h1><p>${esc(sub)}</p></header>
${pages.map((p, i) => `<section><h2>Page ${i + 1} of ${pages.length}</h2><img src="${p.shut}" alt="${esc(`Page ${i + 1}${p.title ? ': ' + p.title : ''}`)}">${p.open ? `<details><summary>Show the answers</summary><img src="${p.open}" alt="Page ${i + 1} with the answers"></details>` : ''}</section>`).join('\n')}
</main></body></html>`;
}

const toUrl = (blob) => new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(blob); });
async function picture(app, i, covers) {
  const cv = document.createElement('canvas');
  const some = app.withPage(i, () => {
    const c = app.contentBounds(); if (!c) return false;
    const r = { x0: c.x0 - 20, y0: c.y0 - 20, x1: c.x1 + 20, y1: c.y1 + 20 }, w = r.x1 - r.x0, h = r.y1 - r.y0, k = Math.min(2, 1600 / w, 6000 / h);
    cv.width = Math.ceil(w * k); cv.height = Math.ceil(h * k); const ctx = cv.getContext('2d'); ctx.setTransform(k, 0, 0, k, -r.x0 * k, -r.y0 * k);
    app.drawBackground(ctx, { ...app.page, bg: 'plain' }, r, k, '#fff'); app.covers.as(covers, () => app.drawObjects(ctx, r, false));
    return true;
  });
  if (!some) return null;
  const [png, jpg] = await Promise.all([new Promise((q) => cv.toBlob(q, 'image/png')), new Promise((q) => cv.toBlob(q, 'image/jpeg', 0.86))]); cv.width = 0;
  return toUrl(png.size <= jpg.size ? png : jpg); // drawings are smaller as PNG, photos as JPEG
}
export async function studentCopy(app, answers = 'tap') { // answers: 'tap' | 'none' | 'open'
  const n = app.note, pages = []; await app.ready(n.pages);
  for (const [i, p] of n.pages.entries()) {
    const shut = await picture(app, i, answers === 'open' ? 'open' : 'closed'); if (!shut) continue;
    pages.push({ title: headingOf(p), shut, open: answers === 'tap' && p.objects.some((o) => o.type === 'cover') ? await picture(app, i, 'open') : null });
  }
  if (!pages.length) throw new Error('There is nothing on this board to share yet.');
  const when = new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
  return new File([studentHtml({ title: n.title || 'Lesson', sub: [n.class, n.subject, when].filter(Boolean).join(' · '), pages })], fileName(n).replace(/\.chalklab\.json$/, '') + '-for-students.html', { type: 'text/html' });
}

export function openStudentCopy(app) {
  const el = document.createElement('div'), covers = app.note.pages.some((p) => p.objects.some((o) => o.type === 'cover')); el.className = 'fb-back';
  let can = false; try { can = !!navigator.canShare?.({ files: [new File(['x'], 'x.html', { type: 'text/html' })] }); } catch { /* no sharing here */ }
  el.innerHTML = `<div class="fb" role="dialog" aria-modal="true" aria-labelledby="sc-h"><h2 id="sc-h">Copy for students</h2>
    <p class="fb-sub">One file with every page of this board. Send it by WhatsApp, email or Classroom; it opens in any browser, on a phone too. Your teacher notes are not in it.</p>
    ${covers ? '<label class="row"><span>Covered answers</span><select id="sc-a"><option value="tap">Open with a tap</option><option value="none">Stay hidden</option><option value="open">Already showing</option></select></label>' : ''}
    <p class="fb-status" role="status"></p>
    <div class="fb-row"><button class="act" data-k="x">Cancel</button>${can ? '<button class="act" data-k="save">Save file</button><button class="act primary" data-k="share">Send…</button>' : '<button class="act primary" data-k="save">Save file</button>'}</div></div>`;
  document.body.appendChild(el); el.querySelector('.primary').focus();
  let made = null; el.addEventListener('change', () => { made = null; });
  el.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') el.remove(); });
  el.addEventListener('click', async (e) => {
    const k = e.target === el ? 'x' : e.target.closest('[data-k]')?.dataset.k, say = el.querySelector('.fb-status');
    if (k === 'x') el.remove();
    if (k !== 'save' && k !== 'share') return;
    const all = [...el.querySelectorAll('button')]; all.forEach((b) => { b.disabled = true; }); say.textContent = 'Making the copy…';
    try {
      made ||= await studentCopy(app, el.querySelector('#sc-a')?.value || 'tap');
      if (k === 'save') { app.download(made, made.name); el.remove(); app.toast('Saved to your downloads. Send that file to your students.', 5000); return; }
      await navigator.share({ files: [made], title: app.note.title }); el.remove();
    } catch (err) { say.textContent = err.name === 'AbortError' ? '' : err.name === 'NotAllowedError' ? 'Ready. Press Send again.' : err.message; all.forEach((b) => { b.disabled = false; }); }
  });
}
