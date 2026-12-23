// Writes a PDF with one JPEG picture per sheet. Pure (bytes in, bytes out), runnable under node --test.
//   makePdf([{ w, h, jpeg: Uint8Array, iw, ih }], { title }) -> Uint8Array     w, h in points (1/72 inch)
export function makePdf(sheets, { title = '' } = {}) {
  const enc = new TextEncoder(), parts = [], offsets = [];
  let size = 0;
  const put = (x) => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); size += b.length; };
  const obj = (n, body) => { offsets[n] = size; put(`${n} 0 obj\n`); body(); put('\nendobj\n'); };
  // titles in any script: UTF-16 with a byte-order mark, as hex
  const hex = '<FEFF' + [...Array(title.length)].map((_, i) => title.charCodeAt(i).toString(16).padStart(4, '0')).join('') + '>';
  const n = (v) => +v.toFixed(2);
  put('%PDF-1.4\n'); put(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));
  obj(1, () => put('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2, () => put(`<< /Type /Pages /Count ${sheets.length} /Kids [${sheets.map((_, i) => `${4 + i * 3} 0 R`).join(' ')}] >>`));
  obj(3, () => put(`<< /Title ${hex} /Producer (ChalkLab) >>`));
  sheets.forEach((s, i) => {
    const p = 4 + i * 3, draw = `q ${n(s.w)} 0 0 ${n(s.h)} 0 0 cm /Im Do Q`;
    obj(p, () => put(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n(s.w)} ${n(s.h)}] /Resources << /XObject << /Im ${p + 2} 0 R >> >> /Contents ${p + 1} 0 R >>`));
    obj(p + 1, () => put(`<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`));
    obj(p + 2, () => {
      put(`<< /Type /XObject /Subtype /Image /Width ${s.iw} /Height ${s.ih} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${s.jpeg.length} >>\nstream\n`);
      put(s.jpeg); put('\nendstream');
    });
  });
  const total = 4 + sheets.length * 3, xref = size;
  put(`xref\n0 ${total}\n0000000000 65535 f \n`);
  for (let i = 1; i < total; i++) put(String(offsets[i]).padStart(10, '0') + ' 00000 n \n');
  put(`trailer\n<< /Size ${total} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  const out = new Uint8Array(size);
  let at = 0;
  for (const b of parts) { out.set(b, at); at += b.length; }
  return out;
}

export const PAPERS = { a4: [595.28, 841.89], letter: [612, 792] };
export const MAX_SCALE = 0.85; // points per board unit: writing never prints larger than on screen

// Lay one board page out on sheets. b = content bounds, boxes = bounds of each object (to avoid
// cutting through one), area(landscape) -> [w, h] of the free space in points.
// Returns [{ landscape, scale, rect }]. A tall board runs over several sheets instead of shrinking.
export function planSheets(b, boxes, area, orient = 'auto') {
  const bw = b.x1 - b.x0, bh = b.y1 - b.y0;
  const landscape = orient === 'auto' ? bw > bh : orient === 'landscape';
  const [aw, ah] = area(landscape);
  const byW = Math.min(MAX_SCALE, aw / bw), fit = Math.min(byW, ah / bh);
  if (fit >= byW * 0.65) return [{ landscape, scale: fit, rect: { ...b } }];
  const [pw, ph] = area(false), scale = Math.min(MAX_SCALE, pw / bw), step = ph / scale, out = [];
  let y = b.y0;
  while (y < b.y1 - 1) {
    let end = Math.min(b.y1, y + step);
    if (end < b.y1) {
      // the lowest cut in the bottom 40% of the sheet that no object crosses
      const lo = y + step * 0.6, edges = [end, ...boxes.map((q) => q.y0 - 2)].filter((v) => v > lo && v <= end).sort((p, q) => q - p);
      end = edges.find((v) => !boxes.some((q) => q.y0 < v - 1 && q.y1 > v + 1)) ?? end;
    }
    if (boxes.some((q) => q.y1 > y && q.y0 < end)) out.push({ landscape: false, scale, rect: { x0: b.x0, y0: y, x1: b.x1, y1: end } });
    y = end;
  }
  return out;
}
