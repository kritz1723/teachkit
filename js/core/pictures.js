// Pictures drawn on the board canvas, loaded once and kept: board assets (photos, book clips) by
// asset id, and generated ones (equations) by any key with their own source.
const cache = new Map(); // key -> { img, ok, bad, done: Promise }

export function loadPicture(app, key, src) {
  let e = cache.get(key);
  if (e) return e;
  if (!src) return null;
  const img = new Image();
  e = { img, ok: false, bad: false };
  e.done = new Promise((res) => {
    img.onload = () => { e.ok = true; app.invalidate('objects'); res(); };
    img.onerror = () => { e.bad = true; app.invalidate('objects'); res(); };
  });
  cache.set(key, e);
  img.src = src;
  return e;
}
export const assetPicture = (app, id) => loadPicture(app, id, app.note.assets?.[id]?.data);

// A stable id for a picture, so the same one added twice is stored once.
export async function assetId(data) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(data));
  return 'img-' + [...new Uint8Array(d).slice(0, 10)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
