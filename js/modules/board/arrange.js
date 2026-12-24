// Copy, paste, duplicate, lock, group, front and back, line up. All of it is ordinary commands, so undo
// takes back each one in a single step.
import { clipText, readClip, freshIds, lineUp } from '../../core/clip.js';
import { migrate } from '../../core/format.js';
import { uuid } from '../../core/scene.js';
import { wrap } from '../../core/editor.js';
import { icons } from '../../core/icons.js';
import { pop, popBtn } from './pop.js';

const s = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const I = {
  paste: s('<rect x="5" y="5" width="14" height="16" rx="2"/><path d="M9 5V3h6v2M9 11h6M9 15h4"/>'),
  dup: s('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M14 11v6M11 14h6M16 5V4H4v12h1"/>'),
  lock: s('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  unlock: s('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.700-1.500"/>'),
  group: s('<rect x="3" y="3" width="18" height="18" rx="2" stroke-dasharray="3 3"/><rect x="7" y="7" width="5" height="5"/><circle cx="15" cy="15" r="2.500"/>'),
  arrange: s('<path d="M4 4v16M8 6h11v4H8zM8 14h7v4H8z"/>'),
  front: s('<rect x="8" y="8" width="12" height="12" rx="1" fill="currentColor"/><path d="M5 16H4V4h12v1"/>'),
  back: s('<path d="M5 16H4V4h12v1"/><rect x="8" y="8" width="12" height="12" rx="1"/><path d="M12 14h4"/>'),
  left: s('<path d="M4 3v18M8 6h12v4H8zM8 14h7v4H8z"/>'), centre: s('<path d="M12 3v3M12 10v4M12 18v3M5 6h14v4H5zM8 14h8v4H8z"/>'), right: s('<path d="M20 3v18M4 6h12v4H4zM9 14h7v4H9z"/>'),
  top: s('<path d="M3 4h18M6 8h4v12H6zM14 8h4v7h-4z"/>'), middle: s('<path d="M3 12h3M10 12h4M18 12h3M6 5h4v14H6zM14 8h4v8h-4z"/>'), bottom: s('<path d="M3 20h18M6 4h4v12H6zM14 9h4v7h-4z"/>'),
  spreadx: s('<path d="M3 4v16M21 4v16M9 8h6v8H9z"/>'), spready: s('<path d="M4 3h16M4 21h16M8 9h8v6H8z"/>'),
};

const move = (app, o, dx, dy) => app.types.get(o.type)?.translate?.(o, dx, dy) || {};
const boundsOf = (app, objs) => objs.reduce((b, o) => { const c = app.prep(o)?.bounds; return c ? { x0: Math.min(b.x0, c.x0), y0: Math.min(b.y0, c.y0), x1: Math.max(b.x1, c.x1), y1: Math.max(b.y1, c.y1) } : b; }, { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity });

export function installArrange(app) {
  let clip = null, times = 0; // what was copied last, kept while the app is open: works from board to board

  function take() {
    const c = app.takeObjects([...app.selection]);
    if (!c.objs.length) return null;
    for (const o of c.objs) delete o.locked;
    times = 0;
    return (clip = { ...c, key: uuid(), page: app.page.id });
  }
  function put(c, near) {
    const pg = app.page, made = freshIds(migrate({ v: c.v || 1, pages: [{ objects: structuredClone(c.objs) }] }, app.types).pages[0].objects).filter((o) => app.types.has(o.type));
    if (!made.length) return;
    const b = boundsOf(app, made); made.forEach((o) => app.cache.delete(o.id));
    const v = app.view.visible(), seen = b.x1 > v.x0 && b.x0 < v.x1 && b.y1 > v.y0 && b.y0 < v.y1;
    let dx = 0, dy = 0;
    if (near || c.page === pg.id) { times++; dx = dy = 20 * times; } // a little to the side, on the grid
    if (!seen) { const g = pg.grid || 20; dx = Math.round(((v.x0 + v.x1) / 2 - (b.x0 + b.x1) / 2) / g) * g; dy = Math.round(((v.y0 + v.y1) / 2 - (b.y0 + b.y1) / 2) / g) * g; }
    for (const [id, a] of Object.entries(c.assets || {})) app.addAsset(id, a);
    const objs = made.map((o) => ({ ...o, ...move(app, o, dx, dy) }));
    app.exec({ op: 'batch', cmds: objs.map((obj) => ({ op: 'add', page: pg.id, obj })) });
    app.setTool('select'); app.select(objs.map((o) => o.id));
  }
  const copy = () => {
    if (!app.selection.size) return false;
    if (!document.execCommand('copy')) take(); // the 'copy' event below does the work and fills the system clipboard
    app.toast(`Copied. Paste on any page or board${app.board.matches(':hover') ? ' (Ctrl+V)' : ''}.`);
    return true;
  };
  const paste = () => { if (clip) put(clip); else app.toast('Nothing copied yet. Select something and press Copy.'); };
  const duplicate = () => { if (!app.selection.size) return; const was = clip, c = app.takeObjects([...app.selection]); for (const o of c.objs) delete o.locked; times = 0; put(c, true); clip = was; times = 0; };
  app.clipboard = { copy, paste, duplicate, get has() { return !!clip; } };

  const busy = (e) => app.suspended || document.querySelector('.fb-back') || e.target.closest?.('input,textarea,select,[contenteditable]');
  const grab = (e) => {
    if (busy(e) || !app.selection.size || String(getSelection()).trim()) return false;
    const c = take();
    if (!c) return false;
    const text = clipText(c);
    e.clipboardData?.setData('text/plain', text.length < 12e6 ? text : clipText({ key: c.key, objs: [], assets: {} })); // too large for some clipboards: this window keeps it
    e.preventDefault();
    return true;
  };
  document.addEventListener('copy', grab);
  document.addEventListener('cut', (e) => { if (grab(e)) app.deleteSelection(); });
  document.addEventListener('paste', (e) => {
    if (busy(e) || [...(e.clipboardData?.files || [])].some((f) => f.type.startsWith('image/'))) return;
    const t = e.clipboardData?.getData('text/plain') || '';
    if (clip && (!t || t.includes(clip.key))) { e.preventDefault(); put(clip); return; }
    const c = readClip(t);
    if (c) { e.preventDefault(); times = 0; put(c); return; }
    if (t.startsWith('{"kind":"chalklab-clip"')) { app.toast('That copy is too large to bring here from another window. Use Board > Save to file.', 5000); return; }
    const words = t.replace(/\r/g, '').trim();
    if (words) { e.preventDefault(); app.place({ type: 'text', x: 0, y: 0, text: wrap(words.slice(0, 6000), 24, 700).join('\n'), size: 24, color: app.style.text.color }); }
  });
  app.keys.set('ctrl+d', duplicate);
  app.keys.set('ctrl+g', (e) => (e.shiftKey ? ungroup() : group()));
  app.keys.set('ctrl+l', () => (app.selection.size ? lock(!app.selectionLocked) : false));

  const patchAll = (fn) => app.updateObjects(app.selectedObjects().map((o) => ({ id: o.id, patch: fn(o) })));
  function lock(on) { patchAll(() => ({ locked: on })); app.toast(on ? 'Locked. It stays put while you write over it. Tap it with the select tool to unlock.' : 'Unlocked.', on ? 4000 : 1500); if (on) app.select([]); }
  function group() { if (app.selection.size < 2) return; const id = uuid(); patchAll(() => ({ group: id })); }
  function ungroup() { patchAll(() => ({ group: undefined })); app.select([]); app.toast('Ungrouped.'); }

  function order(front) {
    const pg = app.page, ids = app.selection, before = pg.objects.map((o) => o.id), mine = before.filter((id) => ids.has(id)), rest = before.filter((id) => !ids.has(id));
    const after = front ? [...rest, ...mine] : [...mine, ...rest];
    const cmds = app.selectedObjects().filter((o) => app.zOf(o) !== 2 && app.zOf(o) !== (front ? 1 : 0)).map((o) => ({ op: 'update', page: pg.id, id: o.id, before: { z: o.z }, after: { z: front ? 1 : 0 } }));
    if (after.some((id, i) => id !== before[i])) cmds.push({ op: 'reorder', page: pg.id, before, after });
    if (cmds.length) app.exec(cmds.length === 1 ? cmds[0] : { op: 'batch', cmds });
  }
  function units() {
    const objs = app.selectedObjects().filter((o) => o.type !== 'connector'), one = new Set(objs.map((o) => o.group || o.id)).size === 1, by = new Map();
    for (const o of objs) { const k = one ? o.id : o.group || o.id; by.set(k, [...(by.get(k) || []), o]); }
    return [...by.values()].map((l) => ({ ids: l.map((o) => o.id), b: boundsOf(app, l) }));
  }
  function align(how) { app.updateObjects([...lineUp(units(), how)].map(([id, [dx, dy]]) => ({ id, patch: move(app, app.byId(id), dx, dy) }))); }

  function arrange() {
    const n = units().length, B = (a, l, min) => popBtn(a, I[a], l, { dis: n < min });
    pop(app, 'arrange', { title: 'Arrange', near: app.root.querySelector('#opts [data-arg=arrange]'),
      html: `<div class="pop-g two">${B('front', 'To the front', 1)}${B('back', 'To the back', 1)}</div>
        <h3>Line up</h3><div class="pop-g">${B('left', 'Left', 2)}${B('centre', 'Centre', 2)}${B('right', 'Right', 2)}${B('top', 'Top', 2)}${B('middle', 'Middle', 2)}${B('bottom', 'Bottom', 2)}</div>
        <h3>Equal gaps</h3><div class="pop-g two">${B('spreadx', 'Across', 3)}${B('spready', 'Down', 3)}</div>`,
      onClick: (a) => { if (a === 'front' || a === 'back') order(a === 'front'); else align(a); } });
  }

  // What the select tool offers for any selection
  app.selectActions = (objs) => {
    if (!objs.length) return clip ? [{ act: 'paste', label: 'Paste (Ctrl+V)', icon: I.paste, text: 'Paste' }] : [];
    if (objs.some((o) => o.locked)) return [{ act: 'unlock', label: 'Unlock (Ctrl+L)', icon: I.unlock, text: 'Unlock' }, { act: 'copy', label: 'Copy (Ctrl+C)', icon: icons.copy }];
    const g = objs[0].group, grouped = g && objs.every((o) => o.group === g);
    return [{ act: 'copy', label: 'Copy (Ctrl+C)', icon: icons.copy }, { act: 'duplicate', label: 'Duplicate (Ctrl+D)', icon: I.dup }, { act: 'lock', label: 'Lock in place (Ctrl+L)', icon: I.lock },
      ...(objs.length > 1 ? [grouped ? { act: 'ungroup', label: 'Ungroup (Ctrl+Shift+G)', icon: I.group, on: true } : { act: 'group', label: 'Group: move as one (Ctrl+G)', icon: I.group }] : []),
      { act: 'arrange', label: 'Arrange: front, back, line up', icon: I.arrange }];
  };
  app.selectAct = (act) => ({ copy, paste, duplicate, lock: () => lock(true), unlock: () => lock(false), group, ungroup, arrange })[act]?.();
}
