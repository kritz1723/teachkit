// Add files to the library: PDFs as they are; photos and pictures (notes, a worksheet, a page from
// a book) become one PDF, a page each, so they read, clip and mark like any book. Stays on the device.
import { makePdf } from '../../core/pdfout.js';
import { books } from './store.js';
import { isZip, unzip } from './zip.js';
import { officialOf } from './lessonlinks.js';

const isPdf = (f) => /\.pdf$/i.test(f.name) || f.type === 'application/pdf';
const isPic = (f) => /^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|bmp|heic|heif)$/i.test(f.name);
export const ACCEPT = 'application/pdf,.pdf,.zip,application/zip,image/*';
export const titleOf = (name) => name.replace(/\.(pdf|jpe?g|png|webp|gif|bmp|heic|heif)$/i, '').replace(/[_]+/g, ' ').trim() || 'Untitled book';

async function picturesPdf(pics, title) {
  const sheets = [];
  for (const f of pics) {
    let bmp;
    try { bmp = await createImageBitmap(f); } catch { throw new Error(`Could not read "${f.name}". Save it as JPG or PNG and try again.`); }
    const k = Math.min(1, 2200 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.88)), p = 842 / Math.max(c.width, c.height); // long side as A4
    sheets.push({ w: Math.round(c.width * p), h: Math.round(c.height * p), iw: c.width, ih: c.height, jpeg: new Uint8Array(await blob.arrayBuffer()) });
    c.width = 0;
  }
  return new Blob([makePdf(sheets, { title })], { type: 'application/pdf' });
}

// Returns { list: the books these files are now (new or already there), added, message }.
// links: app.bookLinks, so a chapter of a known book gets its real name instead of "keph204".
export async function addFiles(given, links = []) {
  const files = []; let zipProblem = '';
  for (const f of given) { if (!isZip(f)) files.push(f); else try { files.push(...await unzip(f)); } catch (e) { zipProblem = e.message; } }
  const pdfs = files.filter(isPdf), pics = files.filter((f) => !isPdf(f) && isPic(f)), other = files.length - pdfs.length - pics.length;
  const have = await books.list(), list = [];
  let added = 0, problem = zipProblem;
  const put = async (name, title, blob, size) => {
    const old = have.find((b) => b.name === name && b.size === size);
    if (old) { list.push(old); return; }
    const book = { id: crypto.randomUUID(), title, name, size, pages: 0, added: Date.now(), opened: 0, lastPage: 1, source: 'import' };
    await books.addImported(book, blob); have.push(book); list.push(book); added++;
  };
  try {
    for (const f of pdfs) await put(f.name, officialOf(links, f.name)?.name || titleOf(f.name), f, f.size);
    if (pics.length) {
      const title = pics.length > 1 ? `${titleOf(pics[0].name)} and ${pics.length - 1} more` : titleOf(pics[0].name), size = pics.reduce((t, f) => t + f.size, 0), name = title + '.pdf';
      // the size kept is that of the photos, so adding the same ones again is noticed
      if (have.some((b) => b.name === name && b.size === size)) await put(name, title, null, size);
      else await put(name, title, await picturesPdf(pics, title), size);
    }
  } catch (e) { problem = e.name === 'QuotaExceededError' ? 'This device is out of space for books.' : e.message; }
  if (added) navigator.storage?.persist?.().catch(() => {});
  if (!problem && other) problem = 'Only PDFs, zip files of PDFs and pictures can be added. For Word or PowerPoint, save the file as PDF first.';
  const same = list.length - added;
  return { list, added, message: [added ? `Added ${added} item${added > 1 ? 's' : ''}.` : '', same ? `${same} already in the library.` : '', problem].filter(Boolean).join(' ') };
}
