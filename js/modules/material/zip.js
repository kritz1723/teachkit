// Reads the files in a .zip without unpacking it first (books often come as one zip). Only what is needed:
// stored and deflated entries, no passwords, no split or zip64 archives. Runs under node --test.
const LIMIT = 600e6; // unpacked bytes in all, so a broken or hostile zip cannot fill the memory
export const isZip = (f) => /\.zip$/i.test(f.name) || /^application\/(x-)?zip/.test(f.type);

export async function entriesOf(blob) {
  const at = async (a, b) => new DataView(await blob.slice(a, b).arrayBuffer()), bad = () => new Error('This zip file could not be read. Unzip it on your computer and add the PDFs.');
  const from = Math.max(0, blob.size - 65557), end = await at(from, blob.size); let i = end.byteLength - 22;
  while (i >= 0 && end.getUint32(i, true) !== 0x06054b50) i--;
  if (i < 0) throw bad();
  const count = end.getUint16(i + 10, true), size = end.getUint32(i + 12, true), start = end.getUint32(i + 16, true);
  if (start + size > blob.size) throw bad();
  const d = await at(start, start + size), out = []; let p = 0;
  for (let k = 0; k < count; k++) {
    if (p + 46 > d.byteLength || d.getUint32(p, true) !== 0x02014b50) throw bad();
    const flags = d.getUint16(p + 8, true), nl = d.getUint16(p + 28, true), raw = new Uint8Array(d.buffer, d.byteOffset + p + 46, nl);
    out.push({ path: new TextDecoder().decode(raw), locked: !!(flags & 1), method: d.getUint16(p + 10, true), packed: d.getUint32(p + 20, true), size: d.getUint32(p + 24, true), at: d.getUint32(p + 42, true) });
    p += 46 + nl + d.getUint16(p + 30, true) + d.getUint16(p + 32, true);
  }
  return out.filter((e) => !e.path.endsWith('/') && !/(^|\/)(__MACOSX\/|\.)/.test(e.path));
}

export async function readEntry(blob, e) {
  if (e.locked) throw new Error('This zip file has a password. Unzip it on your computer and add the PDFs.');
  const h = new DataView(await blob.slice(e.at, e.at + 30).arrayBuffer()), a = e.at + 30 + h.getUint16(26, true) + h.getUint16(28, true), body = blob.slice(a, a + e.packed);
  if (e.method === 0) return body;
  if (e.method !== 8) throw new Error('This zip file is packed in a way ChalkLab cannot read. Unzip it on your computer and add the PDFs.');
  const r = body.stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > e.size) { r.cancel().catch(() => {}); throw new Error('This zip file is damaged.'); } parts.push(value); }
  return new Blob(parts);
}

// The PDFs in a zip as files (or its pictures, when it holds no PDF).
export async function unzip(file) {
  const all = await entriesOf(file), pdf = all.filter((e) => /\.pdf$/i.test(e.path)), use = pdf.length ? pdf : all.filter((e) => /\.(jpe?g|png|webp)$/i.test(e.path));
  if (!use.length) throw new Error(`There are no PDFs in "${file.name}".`);
  if (use.reduce((t, e) => t + e.size, 0) > LIMIT) throw new Error(`"${file.name}" is too large to read in one go. Unzip it on your computer and add the PDFs you need.`);
  const out = [];
  for (const e of use) out.push(new File([await readEntry(file, e)], e.path.split('/').pop(), { type: pdf.length ? 'application/pdf' : '' }));
  return out;
}
