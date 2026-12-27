// 'text' type { x, y, text, size, color } and the text tool (tap to type, tap text to edit).
import { editText, measure, FONT } from '../../core/editor.js';
import { uuid } from '../../core/scene.js';

const LH = 1.25;

export const textType = {
  weight: () => ({ k: 'size', list: [18, 28, 36, 44, 64] }),
  cuttable: true,
  prepare(o) {
    const lines = String(o.text).split('\n');
    const w = Math.max(4, ...lines.map((l) => measure(l, o.size)));
    return { lines, bounds: { x0: o.x, y0: o.y, x1: o.x + w, y1: o.y + lines.length * o.size * LH } };
  },
  render(ctx, o, c) {
    ctx.font = `${o.size}px ${FONT}`; ctx.fillStyle = o.color; ctx.textBaseline = 'top';
    c.lines.forEach((l, i) => ctx.fillText(l, o.x, o.y + i * o.size * LH + o.size * 0.1));
  },
  hitTest(o, x, y, r, app) {
    const b = app.prep(o).bounds;
    return x >= b.x0 - r && x <= b.x1 + r && y >= b.y0 - r && y <= b.y1 + r;
  },
  translate: (o, dx, dy) => ({ x: o.x + dx, y: o.y + dy }),
  scale: (o, fx, fy, ax, ay) => ({ x: ax + (o.x - ax) * fx, y: ay + (o.y - ay) * fy, size: +(o.size * fx).toFixed(2) }),
  edit(o, app) {
    editText(app, {
      x: o.x, y: o.y, text: o.text, size: o.size, color: o.color, hideId: o.id,
      onCommit: (t) => {
        if (!app.byId(o.id)) return;
        if (!t.trim()) app.deleteObjects([o.id]);
        else if (t !== o.text) app.updateObjects([{ id: o.id, patch: { text: t, ...(o.cut ? { cut: undefined } : {}) } }]);
      },
    });
  },
  migrate: (o) => o,
};

export class TextTool {
  constructor(app, def) { Object.assign(this, def); this.app = app; this.cursor = 'text'; }
  get st() { return this.app.style[this.id]; }
  // A tap while an editor is open only finishes that text; it doesn't start another.
  begin(pt) { this.pt = document.querySelector('.ted') ? null : pt; }
  add() {}
  end() { // open the editor on release so the new textarea keeps focus
    const a = this.app, pt = this.pt;
    if (!pt) return;
    this.pt = null;
    const hit = a.objectAt(pt.x, pt.y, 4 / a.view.v.zoom, 'select', (o) => o.type === 'text');
    if (hit) { textType.edit(hit, a); return; }
    const { color, w: size } = this.st, x = pt.x, y = pt.y - size * 0.6;
    editText(a, {
      x, y, size, color,
      onCommit: (t) => { if (t.trim()) a.exec({ op: 'add', page: a.page.id, obj: { id: uuid(), type: 'text', x, y, text: t, size, color } }); },
    });
  }
  cancel() { this.pt = null; }
}
