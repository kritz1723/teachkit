// pdf.js, loaded only when a book is first opened (it is large). Vendored in vendor/, no CDN.
const PDFJS = new URL('../../../vendor/pdfjs-6.5.438/', import.meta.url).href;
let lib = null;

export async function pdfjs() {
  if (!lib) {
    lib = import(PDFJS + 'pdf.min.mjs').then((m) => {
      m.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.mjs';
      return m;
    });
    lib.catch(() => { lib = null; });
  }
  return lib;
}

// Open a PDF from a Blob/File. Returns the pdf.js document.
export async function openPdf(blob) {
  const m = await pdfjs();
  const data = new Uint8Array(await blob.arrayBuffer());
  return m.getDocument({
    data,
    cMapUrl: PDFJS + 'cmaps/',
    cMapPacked: true,
    standardFontDataUrl: PDFJS + 'standard_fonts/',
    wasmUrl: PDFJS + 'wasm/',
    iccUrl: PDFJS + 'iccs/',
    isEvalSupported: false,
    enableScripting: false,
  }).promise;
}

// Render one page into a canvas at a CSS width; returns the canvas. Caps the bitmap size so huge
// pages on high-density screens do not run out of memory.
export async function renderPage(page, cssWidth, canvas = document.createElement('canvas'), dpr = devicePixelRatio || 1) {
  const base = page.getViewport({ scale: 1 });
  let scale = (cssWidth / base.width) * dpr;
  const MAX = 4096;
  if (base.width * scale > MAX || base.height * scale > MAX) scale = Math.min(MAX / base.width, MAX / base.height);
  const vp = page.getViewport({ scale });
  canvas.width = Math.floor(vp.width); canvas.height = Math.floor(vp.height);
  const task = page.render({ canvasContext: canvas.getContext('2d', { alpha: false }), viewport: vp, background: '#ffffff' });
  canvas._task = task;
  await task.promise;
  return canvas;
}

// Free a document and its worker memory.
export function closePdf(doc) {
  try { (doc?.loadingTask || doc)?.destroy?.(); } catch { /* already closed */ }
}

// Draw just a box of a page (PDF points: [x, y, w, h], from the top left) sharp enough for the
// board: about 1600 px across, at least 2× and at most 2400 px on a side.
export async function renderRegion(page, [x, y, w, h]) {
  let k = Math.min(4, Math.max(2, 1600 / w));
  k = Math.min(k, 2400 / w, 2400 / h);
  const vp = page.getViewport({ scale: k, offsetX: -x * k, offsetY: -y * k });
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
  await page.render({ canvasContext: c.getContext('2d', { alpha: false }), viewport: vp, background: '#ffffff' }).promise;
  return c;
}

// Canvas -> { mime, data (data: URL), w, h }. WebP keeps book diagrams small; PNG where WebP is missing.
export async function canvasAsset(c) {
  let blob = await new Promise((r) => c.toBlob(r, 'image/webp', 0.9));
  if (!blob || blob.type !== 'image/webp') blob = await new Promise((r) => c.toBlob(r, 'image/png'));
  const data = await new Promise((r, j) => { const f = new FileReader(); f.onload = () => r(f.result); f.onerror = () => j(f.error); f.readAsDataURL(blob); });
  return { mime: blob.type, data, w: c.width, h: c.height };
}
