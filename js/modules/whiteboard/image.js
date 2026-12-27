// 'image' type: a photo or picture on the board { x, y, w, h, asset, rot? }. The picture is a board
// asset, so saved files carry it. It sits under the ink: write on it with any pen.
// Ways in: Insert > Picture, paste (Ctrl+V), or drop a file on the board.
import { assetPicture, assetId } from '../../core/pictures.js';
import { boxBounds, inBox, drawTurned, scaleBox, rotateBox } from '../../core/xform.js';
import { FONT } from '../../core/editor.js';

const MAX_SIDE = 1800; // larger photos are made smaller so boards stay quick to save and open

export const imageType = {
  tapPick: true,
  ownPaper: true,
  zIndex: () => 0,
  prepare: (o) => ({ bounds: boxBounds(o) }),
  render(ctx, o, c, app) {
    const e = assetPicture(app, o.asset);
    drawTurned(ctx, o, () => {
      if (e?.ok) { ctx.drawImage(e.img, o.x, o.y, o.w, o.h); return; }
      ctx.save();
      ctx.fillStyle = '#eef0f3'; ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.fillStyle = '#7a818c'; ctx.font = `14px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(e && !e.bad ? 'Loading picture…' : 'Picture missing', o.x + o.w / 2, o.y + o.h / 2);
      ctx.restore();
    });
  },
  hitTest: (o, x, y, r) => inBox(o, x, y, r),
  erasable: false, // rubbing out notes on a photo must not remove the photo
  translate: (o, dx, dy) => ({ x: o.x + dx, y: o.y + dy }),
  scale: scaleBox,
  rotate: rotateBox,
  ready: (o, app) => assetPicture(app, o.asset)?.done,
};

// Decode, shrink if large, and re-encode (this also drops photo details such as location).
async function readImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const nw = img.naturalWidth || 800, nh = img.naturalHeight || 600, k = Math.min(1, MAX_SIDE / Math.max(nw, nh));
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(nw * k)); cv.height = Math.max(1, Math.round(nh * k));
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    let data = cv.toDataURL('image/webp', 0.88);
    if (!data.startsWith('data:image/webp')) data = cv.toDataURL(file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png', 0.88);
    return { mime: data.slice(5, data.indexOf(';')), data, w: cv.width, h: cv.height };
  } finally { URL.revokeObjectURL(url); }
}

export async function addImages(app, files) {
  const pics = [...files].filter((f) => f.type.startsWith('image/'));
  if (!pics.length) { app.toast('That is not a picture. Use a photo or image file (JPG, PNG, WebP, GIF, SVG).', 5000); return 0; }
  let n = 0;
  for (const f of pics) {
    try {
      const asset = await readImage(f), id = app.addAsset(await assetId(asset.data), asset);
      const v = app.view.visible(), k = Math.min(1, (v.x1 - v.x0) * 0.6 / asset.w, (v.y1 - v.y0) * 0.6 / asset.h);
      app.place({ type: 'image', x: 0, y: 0, w: Math.round(asset.w * k), h: Math.round(asset.h * k), asset: id });
      n++;
    } catch (e) { console.warn(e); app.toast(`Could not open "${f.name}". Some phone photos (HEIC) need saving as JPG first.`, 6000); }
  }
  if (n) app.toast('Drag a corner to resize it, the round handle to turn it. Write on it with the pen.', 5000);
  return n;
}

export function installImages(app) {
  const input = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*', multiple: true, hidden: true, id: 'image-file' });
  input.addEventListener('change', async () => { const f = [...input.files]; input.value = ''; if (f.length) await addImages(app, f); });
  app.root.appendChild(input);
  document.addEventListener('paste', (e) => {
    if (app.suspended || e.target.closest?.('input,textarea,[contenteditable]') || document.querySelector('.fb-back')) return;
    const f = [...(e.clipboardData?.files || [])].filter((x) => x.type.startsWith('image/'));
    if (f.length) { e.preventDefault(); addImages(app, f); }
  });
  // dropped files never make the browser leave the app; pictures land on the board
  const hasFiles = (e) => [...(e.dataTransfer?.types || [])].includes('Files');
  addEventListener('dragover', (e) => { if (!app.suspended && hasFiles(e)) e.preventDefault(); });
  addEventListener('drop', (e) => { if (!app.suspended && hasFiles(e)) { e.preventDefault(); addImages(app, e.dataTransfer.files); } });
  return () => input.click();
}
