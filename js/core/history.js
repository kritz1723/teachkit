// Serialisable commands + undo/redo. Pure logic, runnable under node --test.
//   { op:'add',        page, obj, index? }
//   { op:'remove',     page, obj, index }
//   { op:'update',     page, id, before, after }
//   { op:'addPage',    pageObj, index }
//   { op:'removePage', pageObj, index }
//   { op:'pageProps',  page, before, after }
//   { op:'movePage',   page, from, to }
//   { op:'reorder',    page, before:[ids], after:[ids] }   which object lies on top
//   { op:'batch',      cmds:[...] }
import { findPage } from './scene.js';

export function applyCmd(note, c) {
  switch (c.op) {
    case 'add': {
      const pg = findPage(note, c.page);
      pg.objects.splice(c.index ?? pg.objects.length, 0, c.obj);
      break;
    }
    case 'remove': {
      const pg = findPage(note, c.page);
      let i = pg.objects[c.index]?.id === c.obj.id ? c.index : pg.objects.findIndex((o) => o.id === c.obj.id);
      if (i >= 0) pg.objects.splice(i, 1);
      break;
    }
    case 'update': {
      const o = findPage(note, c.page).objects.find((x) => x.id === c.id);
      if (o) Object.assign(o, c.after);
      break;
    }
    case 'addPage': note.pages.splice(c.index ?? note.pages.length, 0, c.pageObj); break;
    case 'removePage': {
      const i = note.pages.findIndex((p) => p.id === c.pageObj.id);
      if (i >= 0) note.pages.splice(i, 1);
      break;
    }
    case 'pageProps': Object.assign(findPage(note, c.page), c.after); break;
    case 'movePage': { const [p] = note.pages.splice(c.from, 1); if (p) note.pages.splice(c.to, 0, p); break; }
    case 'reorder': {
      const pg = findPage(note, c.page), at = new Map(c.after.map((id, i) => [id, i]));
      pg.objects.sort((a, b) => (at.get(a.id) ?? 1e9) - (at.get(b.id) ?? 1e9));
      break;
    }
    case 'batch': c.cmds.forEach((x) => applyCmd(note, x)); break;
    default: throw new Error('Unknown command ' + c.op);
  }
}

export function invert(c) {
  switch (c.op) {
    case 'add': return { op: 'remove', page: c.page, obj: c.obj, index: c.index };
    case 'remove': return { op: 'add', page: c.page, obj: c.obj, index: c.index };
    case 'update': return { op: 'update', page: c.page, id: c.id, before: c.after, after: c.before };
    case 'addPage': return { op: 'removePage', pageObj: c.pageObj, index: c.index };
    case 'removePage': return { op: 'addPage', pageObj: c.pageObj, index: c.index };
    case 'pageProps': return { op: 'pageProps', page: c.page, before: c.after, after: c.before };
    case 'movePage': return { op: 'movePage', page: c.page, from: c.to, to: c.from };
    case 'reorder': return { op: 'reorder', page: c.page, before: c.after, after: c.before };
    case 'batch': return { op: 'batch', cmds: c.cmds.map(invert).reverse() };
    default: throw new Error('Unknown command ' + c.op);
  }
}

// Remove several objects; highest index first so recorded indexes stay valid.
export function removeCmd(note, pageId, ids) {
  const pg = findPage(note, pageId);
  const cmds = [];
  pg.objects.forEach((o, i) => { if (ids.has(o.id)) cmds.push({ op: 'remove', page: pageId, obj: o, index: i }); });
  cmds.reverse();
  return cmds.length === 1 ? cmds[0] : { op: 'batch', cmds };
}

export function touchedIds(c, out = new Set()) {
  if (c.op === 'batch') c.cmds.forEach((x) => touchedIds(x, out));
  else if (c.obj) out.add(c.obj.id);
  else if (c.id) out.add(c.id);
  return out;
}

export function pageOfCmd(c) {
  if (c.op === 'batch') return c.cmds.length ? pageOfCmd(c.cmds[0]) : null;
  return c.page ?? c.pageObj?.id ?? null;
}

export class History {
  constructor(note, { limit = 500, onChange } = {}) {
    this.note = note; this.limit = limit; this.onChange = onChange;
    this.undoStack = []; this.redoStack = [];
  }
  do(c) {
    applyCmd(this.note, c);
    this.undoStack.push(c);
    if (this.undoStack.length > this.limit) this.undoStack.shift();
    this.redoStack.length = 0;
    this.onChange?.(c, 'do');
  }
  // Record a command whose effect is already applied (e.g. a live drag).
  record(c) {
    this.undoStack.push(c);
    if (this.undoStack.length > this.limit) this.undoStack.shift();
    this.redoStack.length = 0;
    this.onChange?.(c, 'do');
  }
  undo() {
    const c = this.undoStack.pop();
    if (!c) return null;
    const inv = invert(c);
    applyCmd(this.note, inv);
    this.redoStack.push(c);
    this.onChange?.(inv, 'undo');
    return inv;
  }
  redo() {
    const c = this.redoStack.pop();
    if (!c) return null;
    applyCmd(this.note, c);
    this.undoStack.push(c);
    this.onChange?.(c, 'redo');
    return c;
  }
  get canUndo() { return this.undoStack.length > 0; }
  get canRedo() { return this.redoStack.length > 0; }
}
