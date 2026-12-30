// 'sticky' type { x, y, w, h, text, color, by? }: ports n/e/s/w. Tap with the sticky tool to add one.
import { editText, wrap, FONT } from '../../core/editor.js';
import { DARK_COLORS, inkOn } from '../../core/ink.js';
import { uuid } from '../../core/scene.js';
import { scaleBox } from '../../core/xform.js';

const PAD = 12, SIZE = 18, LH = 1.3;
export const STICKY_COLORS = ['#fff3a3', '#ffd6e0', '#cfe8ff', '#d4f5c9', '#ffe0b8', ...DARK_COLORS];

export const stickyType = {
  tapPick: true, below: () => 20, cursorAt: (o, pt, app) => (app.joinDot?.(pt) ? 'pointer' : null),
  prepare(o) { return { bounds: { x0: o.x - 2, y0: o.y - 2, x1: o.x + o.w + 4, y1: o.y + o.h + 6 } }; },
  render(ctx, o) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.18)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
    ctx.fillStyle = o.color; ctx.fillRect(o.x, o.y, o.w, o.h);
    ctx.restore();
    ctx.save();
    ctx.beginPath(); ctx.rect(o.x, o.y, o.w, o.h); ctx.clip();
    ctx.fillStyle = inkOn(o.color); ctx.font = `${SIZE}px ${FONT}`; ctx.textBaseline = 'top';
    wrap(o.text, SIZE, o.w - PAD * 2).forEach((l, i) => ctx.fillText(l, o.x + PAD, o.y + PAD + i * SIZE * LH));
    if (o.by) { ctx.globalAlpha = 0.6; ctx.font = `13px ${FONT}`; ctx.fillText(o.by, o.x + PAD, o.y + o.h - 24, o.w - PAD * 2); } // the writer's name, if asked for
    ctx.restore();
  },
  hitTest(o, x, y, r) { return x >= o.x - r && x <= o.x + o.w + r && y >= o.y - r && y <= o.y + o.h + r; },
  translate: (o, dx, dy) => ({ x: o.x + dx, y: o.y + dy }),
  scale: scaleBox,
  freeScale: () => true,
  ports(o) {
    const cx = o.x + o.w / 2, cy = o.y + o.h / 2;
    return [
      { name: 'n', x: cx, y: o.y, kind: 'side' }, { name: 'e', x: o.x + o.w, y: cy, kind: 'side' },
      { name: 's', x: cx, y: o.y + o.h, kind: 'side' }, { name: 'w', x: o.x, y: cy, kind: 'side' },
    ];
  },
  edit(o, app) {
    editText(app, {
      x: o.x, y: o.y, w: o.w, h: o.h, pad: PAD, bg: o.color, text: o.text, size: SIZE, color: inkOn(o.color), hideId: o.id,
      onCommit: (t) => { if (app.byId(o.id) && t !== o.text) app.updateObjects([{ id: o.id, patch: { text: t } }]); },
    });
  },
  ownPaper: true,
  zIndex: () => 0, // ink drawn on a sticky stays visible
  erasable: false,
  colors: STICKY_COLORS,
  migrate: (o) => o,
};

export class StickyTool {
  constructor(app, def) { Object.assign(this, def); this.app = app; this.cursor = 'copy'; }
  get st() { return this.app.style[this.id]; }
  begin(pt) { this.pt = document.querySelector('.ted') ? null : pt; }
  add() {}
  end() {
    const a = this.app, pt = this.pt;
    if (!pt) return;
    this.pt = null;
    const hit = a.objectAt(pt.x, pt.y, 0, 'select', (o) => o.type === 'sticky');
    if (hit) { stickyType.edit(hit, a); return; }
    const o = { id: uuid(), type: 'sticky', x: Math.round(pt.x - 90), y: Math.round(pt.y - 20), w: 180, h: 140, text: '', color: this.st.color };
    const by = a.settings.get().noteBy; if (by) o.by = by;
    a.exec({ op: 'add', page: a.page.id, obj: o });
    stickyType.edit(a.byId(o.id), a);
  }
  cancel() { this.pt = null; }
}
