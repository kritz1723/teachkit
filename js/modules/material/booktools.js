// Shared by "From a book" (on the board) and "Lesson from marks": open a book, read its contents,
// turn pages or marked boxes into board clips, build pages and lessons from them.
import { uuid, newNote, newPage } from '../../core/scene.js';
import { books, bookFile } from './store.js';
import { openPdf, closePdf, renderRegion, canvasAsset } from './pdf.js';
import { assetId } from './clip.js';

export async function openBook(id) {
  const book = await books.get(id);
  if (!book) throw new Error('That book is no longer in the library.');
  const doc = await openPdf(await bookFile(book, true));
  return { book, doc };
}
export { closePdf };

// Contents as a flat list: [{ title, page, depth, end }] (end = last page of that section).
export async function outlineOf(doc) {
  const items = await doc.getOutline().catch(() => null), out = [];
  const resolve = async (dest) => {
    try {
      const d = typeof dest === 'string' ? await doc.getDestination(dest) : dest;
      if (!Array.isArray(d)) return null;
      return typeof d[0] === 'number' ? d[0] + 1 : (await doc.getPageIndex(d[0])) + 1;
    } catch { return null; }
  };
  const walk = async (its, depth) => {
    for (const it of its || []) {
      const page = it.dest ? await resolve(it.dest) : null;
      if (page) out.push({ title: it.title, page, depth });
      if (it.items?.length) await walk(it.items, depth + 1);
    }
  };
  await walk(items, 0);
  for (let i = 0; i < out.length; i++) {
    const next = out.slice(i + 1).find((x) => x.depth <= out[i].depth);
    out[i].end = Math.max(out[i].page, (next ? next.page - 1 : doc.numPages));
  }
  return out;
}

// A clip object for a box of a page ([x,y,w,h] in PDF points; whole page when rect is null),
// with its picture. Returns { obj (without position), asset, id }.
export async function clipOf(doc, book, page, rect, title) {
  const p = await doc.getPage(page), vp = p.getViewport({ scale: 1 });
  const r = rect || [0, 0, vp.width, vp.height];
  const asset = await canvasAsset(await renderRegion(p, r));
  const id = await assetId(asset.data);
  return { asset, id, obj: { type: 'clip', asset: id, title: title || `${book.title}, p. ${page}`, src: { book: book.id, page, rect: r, bookTitle: book.title } } };
}

// Size of a clip on the board: book boxes a bit larger than print, whole pages about a screen high.
export function clipSize(rect, whole) {
  const ratio = rect[3] / rect[2];
  let w = whole ? 640 / ratio : Math.min(rect[2] * 1.4, 760);
  if (w * ratio > 900) w = 900 / ratio;
  return { w: Math.round(w), h: Math.round(w * ratio) };
}

// Board pages holding clips: one clip per page, or all stacked on one page.
export function pagesFor(clips, onePerPage = true, bg = 'grid') {
  const place = (c, y) => { const { w, h } = clipSize(c.obj.src.rect, c.whole); return { ...c.obj, id: uuid(), x: -Math.round(w / 2), y, w, h }; };
  if (onePerPage) return clips.map((c) => { const pg = newPage(bg); const o = place(c, 0); o.y = -Math.round(o.h / 2); pg.objects.push(o); return pg; });
  const pg = newPage(bg); let y = 0;
  for (const c of clips) { const o = place(c, y); pg.objects.push(o); y += o.h + 48; }
  return [pg];
}

// A new lesson board: title, class, pages of clips, and their pictures.
export function lessonNote({ title, cls, clips, onePerPage }) {
  const note = newNote();
  note.title = title || 'Lesson'; note.class = cls || '';
  note.pages = pagesFor(clips, onePerPage);
  for (const c of clips) note.assets[c.id] = c.asset;
  return note;
}
