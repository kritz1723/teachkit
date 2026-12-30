// 'table' type { x, y, cols: [widths], rows: [least heights], cells: [[{ t, f? }]], size, color, head, align }
//   t text, f background colour. A row grows to fit its text. Sits under the ink, so it can be written on.
// While one table is picked with the select tool: tap a cell to type; the tabs beside rows and columns
// open a menu; + adds one at the end; lines between cells can be dragged.
import { editText, wrap, FONT } from '../../core/editor.js';
import { inkOn } from '../../core/ink.js';
import { round2 } from '../../core/geom.js';
import { pop } from '../board/pop.js';

const PAD = 8, LH = 1.3, OUT = 24, MIN = 24, MAXR = 60, MAXC = 20;
export const CELL_COLORS = ['#fff3a3', '#ffd6e0', '#cfe8ff', '#d4f5c9', '#ffe0b8', '#e6dcfb'];
const sum = (a) => a.reduce((p, q) => p + q, 0), ins = (a, i, v) => [...a.slice(0, i), v, ...a.slice(i)], out = (a, i) => a.filter((_, k) => k !== i);

// ---- pure: every change is a patch ----
export const newTable = (r = 3, c = 3, { w = 140, h = 44 } = {}) => ({ type: 'table', x: 0, y: 0, cols: Array(c).fill(w), rows: Array(r).fill(h), cells: Array.from({ length: r }, () => Array.from({ length: c }, () => ({ t: '' }))), size: 18, color: '#1d1d1f', head: true, align: 'left' });
export const addRow = (o, i) => (o.rows.length >= MAXR ? null : { rows: ins(o.rows, i, o.rows[Math.min(i, o.rows.length - 1)]), cells: ins(o.cells, i, o.cols.map(() => ({ t: '' }))) });
export const addCol = (o, i) => (o.cols.length >= MAXC ? null : { cols: ins(o.cols, i, o.cols[Math.min(i, o.cols.length - 1)]), cells: o.cells.map((r) => ins(r, i, { t: '' })) });
export const dropRow = (o, i) => (o.rows.length < 2 ? null : { rows: out(o.rows, i), cells: out(o.cells, i) });
export const dropCol = (o, i) => (o.cols.length < 2 ? null : { cols: out(o.cols, i), cells: o.cells.map((r) => out(r, i)) });
const mapCells = (o, fn) => ({ cells: o.cells.map((r, i) => r.map((q, k) => fn(q, i, k))) });
export const setText = (o, r, c, t) => mapCells(o, (q, i, k) => (i === r && k === c ? { ...q, t } : q));
export const tint = (o, dir, at, f) => mapCells(o, (q, i, k) => { if ((dir === 'row' ? i : k) !== at) return q; const { f: _, ...rest } = q; return f ? { ...rest, f } : rest; });

let typing = null; // the cell being typed in: its text is in the editor, not on the board
const bold = (o, r) => o.head && r === 0;

function geo(o) {
  const xs = [o.x], ys = [o.y], lines = [];
  for (const w of o.cols) xs.push(xs.at(-1) + w);
  o.cells.forEach((row, r) => {
    lines.push(row.map((q, c) => (q.t ? wrap(q.t, o.size * (bold(o, r) ? 1.06 : 1), Math.max(8, o.cols[c] - PAD * 2)) : [])));
    ys.push(ys.at(-1) + Math.max(o.rows[r], ...lines[r].map((l) => l.length * o.size * LH + PAD * 2)));
  });
  return { xs, ys, lines, bounds: { x0: o.x - 1, y0: o.y - 1, x1: xs.at(-1) + 1, y1: ys.at(-1) + 1 } };
}

export const tableType = {
  tapPick: true, erasable: false, zIndex: () => 0, margin: 30,
  weight: () => ({ k: 'size', list: [14, 18, 24, 32, 44] }),
  prepare: geo,
  render(ctx, o, g) {
    const { xs, ys } = g, X = xs.at(-1), Y = ys.at(-1);
    ctx.save(); ctx.fillStyle = '#ffffff'; ctx.fillRect(o.x, o.y, X - o.x, Y - o.y);
    ctx.textBaseline = 'middle';
    o.cells.forEach((row, r) => row.forEach((q, c) => {
      const f = q.f || (bold(o, r) ? '#eceff3' : null), w = xs[c + 1] - xs[c], h = ys[r + 1] - ys[r];
      if (f) { ctx.fillStyle = f; ctx.fillRect(xs[c], ys[r], w, h); }
      if (typing && typing.id === o.id && typing.r === r && typing.c === c) return;
      const l = g.lines[r][c]; if (!l.length) return;
      ctx.save(); ctx.beginPath(); ctx.rect(xs[c], ys[r], w, h); ctx.clip();
      ctx.fillStyle = q.f && inkOn(q.f) === '#ffffff' ? '#ffffff' : o.color; ctx.font = `${bold(o, r) ? '600 ' : ''}${o.size}px ${FONT}`;
      ctx.textAlign = o.align === 'center' ? 'center' : 'left';
      l.forEach((s, i) => ctx.fillText(s, o.align === 'center' ? xs[c] + w / 2 : xs[c] + PAD, ys[r] + h / 2 + (i - (l.length - 1) / 2) * o.size * LH));
      ctx.restore();
    }));
    ctx.strokeStyle = '#aab1bb'; ctx.lineWidth = 1.2; ctx.beginPath();
    for (const x of xs) { ctx.moveTo(x, o.y); ctx.lineTo(x, Y); }
    for (const y of ys) { ctx.moveTo(o.x, y); ctx.lineTo(X, y); }
    ctx.stroke(); ctx.restore();
  },
  hitTest(o, x, y, r, app) { const b = app.prep(o).bounds; return x >= b.x0 - r && x <= b.x1 + r && y >= b.y0 - r && y <= b.y1 + r; },
  translate: (o, dx, dy) => ({ x: o.x + dx, y: o.y + dy }),
  freeScale: () => true,
  scale: (o, fx, fy, ax, ay) => ({ x: round2(ax + (o.x - ax) * fx), y: round2(ay + (o.y - ay) * fy), cols: o.cols.map((w) => round2(Math.max(MIN, w * fx))), rows: o.rows.map((h) => round2(Math.max(MIN, h * fy))) }),
  ports(o, app) {
    const { x0, y0, x1, y1 } = app.prep(o).bounds, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    return [['n', cx, y0], ['e', x1, cy], ['s', cx, y1], ['w', x0, cy]].map(([name, x, y]) => ({ name, x, y, kind: 'side' }));
  },
  edit: (o, app) => typeIn(app, o.id, 0, 0),
  cursorAt(o, pt, app) { const h = app.tables?.at(pt); return h?.k === 'colline' ? 'col-resize' : h?.k === 'rowline' ? 'row-resize' : h?.k === 'cell' ? 'text' : h ? 'pointer' : null; },
};

// Type in a cell. Tab: the next one (a new row after the last). Enter: the one below. Shift+Enter: a new line.
export function typeIn(app, id, r, c) {
  const o = app.byId(id); if (!o?.cells[r]?.[c]) return;
  const g = app.prep(o), q = o.cells[r][c], w = o.cols[c], h = g.ys[r + 1] - g.ys[r], b = bold(o, r);
  typing = { id, r, c }; app.tables.on = { id, r, c }; app.invalidate('objects', 'overlay');
  const go = (nr, nc) => (e, finish) => { e.preventDefault(); finish(); const t = app.byId(id); if (!t) return; if (nr >= t.rows.length) { const p = addRow(t, t.rows.length); if (!p) return; app.updateObjects([{ id, patch: p }]); } typeIn(app, id, nr, nc); };
  editText(app, {
    x: g.xs[c], y: g.ys[r], w, h, pad: PAD, text: q.t, size: o.size, bg: q.f || (b ? '#eceff3' : '#ffffff'), color: q.f ? inkOn(q.f) : o.color,
    onKey(e, finish) {
      const last = c === o.cols.length - 1;
      if (e.key === 'Tab' && !e.shiftKey) { go(last ? r + 1 : r, last ? 0 : c + 1)(e, finish); return true; }
      if (e.key === 'Tab') { if (r || c) go(c ? r : r - 1, c ? c - 1 : o.cols.length - 1)(e, finish); else { e.preventDefault(); finish(); } return true; }
      if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.isComposing) { if (r + 1 < o.rows.length) go(r + 1, c)(e, finish); else { e.preventDefault(); finish(); } return true; }
      return false;
    },
    onCommit(t) { typing = null; const now = app.byId(id); if (now?.cells[r]?.[c] && now.cells[r][c].t !== t) app.updateObjects([{ id, patch: setText(now, r, c, t) }]); else app.invalidate('objects'); },
  });
}

export function installTable(app) {
  app.registerType('table', tableType);
  const T = app.tables = {
    on: null, // the cell last used
    get o() { const s = app.toolId === 'select' && app.selection.size === 1 ? app.selectedObjects()[0] : null; return s?.type === 'table' && !s.locked ? s : null; },
    // what is under the pointer, in screen pixels
    at(pt) {
      const o = T.o; if (!o) return null;
      const g = app.prep(o), v = app.view, xs = g.xs.map((x) => v.toScreen(x, 0).sx), ys = g.ys.map((y) => v.toScreen(0, y).sy), { sx, sy } = v.toScreen(pt.x, pt.y);
      const find = (a, q) => a.findIndex((x, i) => q >= x && q < a[i + 1]), L = xs[0], R = xs.at(-1), U = ys[0], D = ys.at(-1);
      if (Math.hypot(sx - R - OUT, sy - (U + D) / 2) < 16) return { o, k: 'addcol' };
      if (Math.hypot(sx - (L + R) / 2, sy - D - OUT) < 16) return { o, k: 'addrow' };
      const c = find(xs, sx), r = find(ys, sy);
      if (r >= 0 && sx < L - 12 && sx > L - OUT - 14) return { o, k: 'row', i: r };
      if (c >= 0 && sy < U - 12 && sy > U - OUT - 14) return { o, k: 'col', i: c };
      if (r < 0 || c < 0) return null;
      const lx = xs.findIndex((x, i) => i && i < xs.length - 1 && Math.abs(sx - x) < 5), ly = ys.findIndex((y, i) => i && i < ys.length - 1 && Math.abs(sy - y) < 5);
      return lx > 0 ? { o, k: 'colline', i: lx - 1, r, c } : ly > 0 ? { o, k: 'rowline', i: ly - 1, r, c } : { o, k: 'cell', r, c };
    },
  };

  const patch = (id, p, what) => { if (p) app.updateObjects([{ id, patch: p }]); else app.toast(what); };
  function menu(o, dir, i) {
    const g = app.prep(o), row = dir === 'row', q = app.layers.rect, s = row ? app.view.toScreen(g.xs[0], (g.ys[i] + g.ys[i + 1]) / 2) : app.view.toScreen((g.xs[i] + g.xs[i + 1]) / 2, g.ys[0]);
    const x = q.left + s.sx + (row ? 60 : 0), y = q.top + s.sy; T.on = { id: o.id, [row ? 'r' : 'c']: i, dir }; app.invalidate('overlay');
    const el = pop(app, 'table-' + dir, {
      title: `${row ? 'Row' : 'Column'} ${i + 1}`, near: { getBoundingClientRect: () => ({ left: x, right: x, top: y - (row ? 12 : 30), bottom: y + (row ? 12 : -4) }) },
      html: `<div class="tb-m"><button data-pop="before">Insert ${row ? 'row above' : 'column left'}</button><button data-pop="after">Insert ${row ? 'row below' : 'column right'}</button>
        <div class="tb-c" role="group" aria-label="Colour">${['', ...CELL_COLORS].map((c) => `<button class="sw${c ? '' : ' none'}" data-pop="f${c}" style="--c:${c || '#fff'}" title="${c ? 'Colour' : 'No colour'}" aria-label="${c ? 'Colour ' + c : 'No colour'}"></button>`).join('')}</div>
        <button data-pop="del" class="red">Delete ${row ? 'row' : 'column'}</button></div>`,
      onClick(a) {
        const t = app.byId(o.id); el.close(); if (!t) return;
        if (a === 'before' || a === 'after') patch(t.id, (row ? addRow : addCol)(t, i + (a === 'after' ? 1 : 0)), `That is the most ${row ? 'rows' : 'columns'} a table can have.`);
        else if (a === 'del') { const p = (row ? dropRow : dropCol)(t, i); if (p) patch(t.id, p); else app.deleteObjects([t.id]); } else patch(t.id, tint(t, dir, i, a.slice(1)));
        T.on = null;
      },
    });
  }

  // Used in place of the select tool for one press on a picked table; a drag from a cell moves the table.
  const press = {
    begin(pt, info) { this.h = T.at(pt); this.from = pt; this.info = info; this.drag = null; },
    add(list) {
      const q = list.at(-1), h = this.h, sel = app.tools.get('select'); if (!q) return;
      if (!this.drag) {
        if (Math.hypot(q.sx - this.from.sx, q.sy - this.from.sy) < 5) return;
        if (h.k === 'colline' || h.k === 'rowline') { this.drag = 'line'; app.beginEdit(h.o.id, h.k === 'colline' ? ['cols'] : ['rows']); this.was = h.k === 'colline' ? h.o.cols : h.o.rows.map((_, i) => { const y = app.prep(h.o).ys; return y[i + 1] - y[i]; }); } else if (h.k === 'cell') { this.drag = 'move'; sel.lastTap = null; sel.begin(this.from, this.info); } else { this.drag = 'none'; }
      }
      if (this.drag === 'move') sel.add(list);
      if (this.drag === 'line') { const col = h.k === 'colline', d = col ? q.x - this.from.x : q.y - this.from.y; app.editLive({ [col ? 'cols' : 'rows']: (col ? this.was : h.o.rows).map((v, i) => (i === h.i ? round2(Math.max(MIN, this.was[i] + d)) : v)) }); }
    },
    end() {
      const h = this.h, d = this.drag; this.drag = null;
      if (d === 'move') { app.tools.get('select').end(); return; }
      if (d === 'line') { app.endEdit(); return; }
      if (d) return;
      if (h.k === 'addrow') patch(h.o.id, addRow(h.o, h.o.rows.length), 'That is the most rows a table can have.');
      else if (h.k === 'addcol') patch(h.o.id, addCol(h.o, h.o.cols.length), 'That is the most columns a table can have.');
      else if (h.k === 'row' || h.k === 'col') menu(h.o, h.k, h.i); else typeIn(app, h.o.id, h.r, h.c);
    },
    cancel() { if (this.drag === 'move') app.tools.get('select').cancel(); if (this.drag === 'line') app.cancelEdit(); this.drag = null; },
    drawOverlay(ctx) { if (this.drag === 'move') app.tools.get('select').drawOverlay(ctx); },
  };
  app.grabs.push((pt) => (T.o && !document.querySelector('.ted') && !app.tools.get('select').frameAt(pt) && T.at(pt) ? press : null));

  app.overlays.push((ctx) => { // tabs, + buttons, and the cell last used
    const o = T.o; if (!o || app.moving || app.xf) return;
    const g = app.prep(o), v = app.view, xs = g.xs.map((x) => v.toScreen(x, 0).sx), ys = g.ys.map((y) => v.toScreen(0, y).sy), on = T.on?.id === o.id ? T.on : {}, L = xs[0], R = xs.at(-1), U = ys[0], D = ys.at(-1);
    const tab = (x, y, w, h, hot) => { ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, 7); ctx.fillStyle = hot ? '#1f5bd8' : '#fff'; ctx.fill(); ctx.stroke(); ctx.beginPath(); for (const k of [-3.5, 0, 3.5]) if (w < h) { ctx.moveTo(x - 3, y + k); ctx.lineTo(x + 3, y + k); } else { ctx.moveTo(x + k, y - 3); ctx.lineTo(x + k, y + 3); } ctx.save(); ctx.strokeStyle = hot ? '#fff' : '#1f5bd8'; ctx.stroke(); ctx.restore(); };
    const plus = (x, y) => { ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - 5, y); ctx.lineTo(x + 5, y); ctx.moveTo(x, y - 5); ctx.lineTo(x, y + 5); ctx.stroke(); };
    ctx.save(); ctx.strokeStyle = '#1f5bd8'; ctx.lineWidth = 1.6;
    if (on.dir) { ctx.fillStyle = 'rgba(31,91,216,.13)'; if (on.dir === 'row' && ys[on.r + 1]) ctx.fillRect(L, ys[on.r], R - L, ys[on.r + 1] - ys[on.r]); if (on.dir === 'col' && xs[on.c + 1]) ctx.fillRect(xs[on.c], U, xs[on.c + 1] - xs[on.c], D - U); }
    for (let i = 0; i < ys.length - 1; i++) tab(L - OUT, (ys[i] + ys[i + 1]) / 2, 14, Math.min(26, ys[i + 1] - ys[i] - 2), on.r === i);
    for (let i = 0; i < xs.length - 1; i++) tab((xs[i] + xs[i + 1]) / 2, U - OUT, Math.min(26, xs[i + 1] - xs[i] - 2), 14, on.c === i);
    plus(R + OUT, (U + D) / 2); plus((L + R) / 2, D + OUT); ctx.restore();
  });

  const one = (l) => l.length === 1 && l[0].type === 'table', ic = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  app.selectionActions.push(
    { act: 'table-head', label: 'Heading row on or off', icon: ic('<rect x="4" y="5" width="16" height="14" rx="1"/><path d="M4 10h16M12 10v9"/><path d="M4 5h16v5H4z" fill="currentColor" fill-opacity=".35"/>'), when: one, run: ([o]) => app.updateObjects([{ id: o.id, patch: { head: !o.head } }]) },
    { act: 'table-align', label: 'Centre the text, or line it up on the left', icon: ic('<path d="M4 6h16M7 10.500h10M4 15h16M8 19.500h8"/>'), when: one, run: ([o]) => app.updateObjects([{ id: o.id, patch: { align: o.align === 'center' ? 'left' : 'center' } }]) },
  );

  const run = () => {
    const el = pop(app, 'table', {
      title: 'Table', near: app.root.querySelector('#rail .btn[data-arg="ins:table"]') || app.root.querySelector('#opts:not([hidden]) .btn[data-arg=table]') || app.root.querySelector('#top [data-act=insert]'),
      html: `<p class="tb-n" aria-live="polite">Tap the size you want</p><div class="tb-g">${Array.from({ length: 48 }, (_, i) => { const r = Math.floor(i / 6) + 1, c = (i % 6) + 1; return `<button data-pop="${r}x${c}" aria-label="${r} rows, ${c} columns"></button>`; }).join('')}</div>`,
      onClick(a) { const [r, c] = a.split('x').map(Number); el.close(); const o = app.place(newTable(r, c, { w: c > 4 || innerWidth < 600 ? 90 : 140 })); T.on = { id: o.id, r: 0, c: 0 }; app.toast('Tap a cell to type. The tabs at the side and top add or remove rows and columns.', 5000); },
    });
    if (!el) return;
    const show = (b) => { const [r, c] = b.dataset.pop.split('x').map(Number); el.querySelector('.tb-n').textContent = `${r} ${r > 1 ? 'rows' : 'row'}, ${c} ${c > 1 ? 'columns' : 'column'}`; el.querySelectorAll('.tb-g button').forEach((q) => { const [a, z] = q.dataset.pop.split('x').map(Number); q.classList.toggle('on', a <= r && z <= c); }); };
    for (const k of ['pointerover', 'focusin']) el.addEventListener(k, (e) => { if (e.target.closest('.tb-g button')) show(e.target); });
  };
  app.inserts.push({ id: 'table', group: 'Add', label: 'Table', hint: 'Rows and columns to type or write in', icon: ic('<rect x="3.500" y="4.500" width="17" height="15" rx="1.500"/><path d="M3.500 9.500h17M3.500 14.500h17M9.200 4.500v15M14.800 4.500v15"/>'), run });
}
