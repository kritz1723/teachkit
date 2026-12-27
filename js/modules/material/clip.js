// Clip: a picture cut from a book page, placed on the board. It keeps where it came from
// ({ book, page, rect }) so a tap on "Open in book" goes back to that page. The picture itself is a
// board asset (note.assets), so it travels with the board and shows even without the book.
//   { type:'clip', x, y, w, h, asset, title, src: { book, page, rect:[x,y,w,h] (PDF points), bookTitle } }
// Clips sit under ink and shapes, like paper on a desk, so writing on them always shows.
import { FONT } from '../../core/editor.js';
import { assetPicture, assetId } from '../../core/pictures.js';
import { scaleBox } from '../../core/xform.js';
export { assetId };

const CAPTION = 18; // world units under the picture for "Book · p. 12"
export const caption = (o) => { const p = o.src?.page ? `p. ${o.src.page}` : ''; return [o.title, p && !(o.title || '').endsWith(p) ? p : ''].filter(Boolean).join(' · '); };

export const clipType = {
  tapPick: true,
  ownPaper: true,
  zIndex: () => 0,
  prepare(o) {
    const cap = o.caption === false ? 0 : CAPTION;
    return { bounds: { x0: o.x, y0: o.y, x1: o.x + o.w, y1: o.y + o.h + cap } };
  },
  render(ctx, o, c, app) {
    const e = assetPicture(app, o.asset);
    ctx.save();
    ctx.fillStyle = '#fff';
    ctx.fillRect(o.x, o.y, o.w, o.h);
    if (e?.ok) ctx.drawImage(e.img, o.x, o.y, o.w, o.h);
    else {
      ctx.fillStyle = '#9aa1ab'; ctx.font = `14px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(e && !e.bad ? 'Loading picture…' : 'Picture missing', o.x + o.w / 2, o.y + o.h / 2);
    }
    ctx.strokeStyle = '#cfd4db'; ctx.lineWidth = 1;
    ctx.strokeRect(o.x, o.y, o.w, o.h);
    if (o.caption !== false) {
      const text = caption(o);
      if (text) {
        ctx.fillStyle = '#7a818c'; ctx.font = `12px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        let t = text;
        while (t.length > 4 && ctx.measureText(t).width > o.w) t = t.slice(0, -2);
        ctx.fillText(t === text ? t : t.trimEnd() + '…', o.x, o.y + o.h + 4);
      }
    }
    ctx.restore();
  },
  hitTest(o, x, y, r) { return x >= o.x - r && x <= o.x + o.w + r && y >= o.y - r && y <= o.y + o.h + CAPTION + r; },
  translate: (o, dx, dy) => ({ x: o.x + dx, y: o.y + dy }),
  scale: scaleBox,
  ready: (o, app) => assetPicture(app, o.asset)?.done,
};

// Grow or shrink clips about their centres (one undo step).
export function scaleClips(app, objs, f) {
  app.updateObjects(objs.map((o) => {
    const w = Math.max(40, o.w * f), h = o.h * (w / o.w);
    return { id: o.id, patch: { x: o.x + (o.w - w) / 2, y: o.y + (o.h - h) / 2, w, h } };
  }));
}
