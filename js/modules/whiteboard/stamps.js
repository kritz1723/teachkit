// 'stamp' type { x, y, w, h, kind, color, n?, rot? }: marks for quick feedback. Tap to place, again and
// again; the number stamp counts up by itself.
import { boxBounds, inBox, drawTurned, scaleBox, rotateBox } from '../../core/xform.js';
import { FONT } from '../../core/editor.js';
import { uuid } from '../../core/scene.js';

// drawn on a 24 x 24 square; fill: true = solid
const D = {
  tick: { d: 'M3 13l6 6L21 5', w: 3.4 }, cross: { d: 'M5 5l14 14M19 5L5 19', w: 3.4 },
  star: { d: 'M12 2.500l2.900 6.200 6.800.8-5 4.600 1.300 6.700-6-3.300-6 3.300 1.300-6.700-5-4.600 6.800-.8z', fill: true },
  heart: { d: 'M12 21C5 15.500 2.500 12 2.500 8.300A4.800 4.800 0 0 1 12 6.500a4.800 4.800 0 0 1 9.500 1.800C21.500 12 19 15.500 12 21z', fill: true },
  question: { d: 'M7 8a5 5 0 1 1 7.500 4.300C12.800 13.300 12 14 12 16M12 20.500v.01', w: 3 }, bang: { d: 'M12 3v11.500M12 20v.01', w: 3.600 },
  smile: { d: 'M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19zM8.500 9v.8M15.500 9v.8M7.500 14c1.200 2 2.700 3 4.500 3s3.300-1 4.500-3', w: 2 },
  target: { d: 'M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19z', w: 2.600 },
  number: { num: true },
};
export const STAMPS = [['tick', 'Tick'], ['cross', 'Cross'], ['star', 'Star'], ['question', 'Question mark'], ['bang', 'Important'], ['number', 'Numbers (1, 2, 3…)'], ['target', 'Ring'], ['smile', 'Smile'], ['heart', 'Heart']];
const cache = new Map(), path = (k) => { if (!cache.has(k)) cache.set(k, new Path2D(D[k].d)); return cache.get(k); };

export const stampType = {
  cuttable: true,
  prepare: (o) => ({ bounds: boxBounds(o, 1) }),
  render(ctx, o) {
    const d = D[o.kind];
    if (!d) return;
    drawTurned(ctx, o, () => {
      ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.w / 24, o.h / 24);
      ctx.fillStyle = ctx.strokeStyle = o.color; ctx.lineCap = ctx.lineJoin = 'round';
      if (d.num) {
        ctx.beginPath(); ctx.arc(12, 12, 11, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = `700 ${String(o.n).length > 1 ? 12 : 15}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.n, 12, 12.8);
      } else if (d.fill) ctx.fill(path(o.kind));
      else { ctx.lineWidth = d.w; ctx.stroke(path(o.kind)); }
      ctx.restore();
    });
  },
  hitTest: (o, x, y, r) => inBox(o, x, y, r),
  translate: (o, dx, dy) => ({ x: o.x + dx, y: o.y + dy }),
  scale: scaleBox, rotate: rotateBox,
};

const icon = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${D[k].num ? '<circle cx="12" cy="12" r="9"/><path d="M10 9l2.500-1.500V17"/>' : `<path d="${D[k].d}"/>`}</svg>`;
export const STAMP_ICON = icon('star');

export class StampTool {
  constructor(app, def) { Object.assign(this, def); this.app = app; this.cursor = 'copy'; this.inToolbar = false; this.kinds = STAMPS.map(([id, label]) => ({ id, label, icon: icon(id) })); }
  get st() { return this.app.style[this.id]; }
  begin(pt) { this.pt = pt; }
  add() {}
  cancel() { this.pt = null; }
  end() {
    const pt = this.pt, a = this.app, { kind, color, w } = this.st;
    if (!pt) return;
    this.pt = null;
    const o = { id: uuid(), type: 'stamp', kind, color, x: pt.x - w / 2, y: pt.y - w / 2, w, h: w };
    if (kind === 'number') o.n = 1 + Math.max(0, ...a.page.objects.filter((q) => q.type === 'stamp' && q.kind === 'number').map((q) => q.n)); // carries on from the page's last number
    a.exec({ op: 'add', page: a.page.id, obj: o });
  }
}
