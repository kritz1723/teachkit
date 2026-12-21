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
