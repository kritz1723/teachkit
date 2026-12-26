// A bundle: what a teacher wants ready for one class, in order. Pure apart from what is passed in.
//   { id, title, cls, date: 'YYYY-MM-DD' or '', items, created, updated }
//   item { uid, kind, ref?, title, note, min, join? }
//     tool    ref: id in app.inserts. One that draws something gets a page (join: on the page of the one before);
//             one that opens something (a timer, a quiz) stays in the Bundle panel, to press in class
//     lesson  ref: a ready-made lesson, page: which page of it (found again by its heading if pages move)
//     page    an empty page with a heading
//     own     a page saved from a board: { page: { bg, objects }, assets, v }
import { uuid } from '../../core/scene.js';
const INK = '#1d1d1f', BLUE = '#1f5bd8';
export const blank = (o = {}) => ({ id: uuid(), title: '', cls: '', date: '', items: [], created: Date.now(), updated: Date.now(), ...o });
export const item = (o) => ({ uid: uuid(), note: '', min: 0, ...o });
export const minutesOf = (b) => b.items.reduce((s, x) => s + (+x.min || 0), 0);
export const dayOf = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function whenText(date, today = dayOf()) {
  if (!/^\d{4}-\d\d-\d\d$/.test(date || '')) return '';
  const at = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }, days = Math.round((at(date) - at(today)) / 864e5);
  return days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : days === -1 ? 'Yesterday' : at(date).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
}
// the next class first, then bundles without a day, then the ones whose day has gone
export function inOrder(list, today = dayOf()) {
  const rank = (b) => (!b.date ? 1 : b.date >= today ? 0 : 2);
  return [...list].sort((a, b) => rank(a) - rank(b) || (rank(a) === 0 ? a.date.localeCompare(b.date) : rank(a) === 2 ? b.date.localeCompare(a.date) : 0) || b.updated - a.updated);
}
export const move = (items, i, by) => { const l = [...items], [x] = l.splice(i, 1); l.splice(Math.max(0, Math.min(l.length, i + by)), 0, x); return l; };
export const about = (b) => [b.cls, whenText(b.date), `${b.items.length} item${b.items.length === 1 ? '' : 's'}`, minutesOf(b) ? `${minutesOf(b)} min` : ''].filter(Boolean).join(' · ');

const text = (t, x, y, size, color = INK) => ({ id: uuid(), type: 'text', x, y, text: t, size, color });
// Tools on one page: one simulation or graph large, several side by side; drawn parts keep their own size.
export function layOut(title, objs, { bounds, shift }) {
  const out = [text(title, 0, 0, 40, BLUE)], wide = objs.length === 1 ? 840 : 470, big = (o) => o.type === 'sim' || o.type === 'plot';
  let x = 0, y = 80, row = 0;
  for (const o of objs) {
    let q = { ...o, id: uuid(), ...(big(o) ? { x: 0, y: 0, w: wide, h: Math.round((o.h * wide) / o.w) } : {}) };
    const b = bounds(q), w = b.x1 - b.x0, h = b.y1 - b.y0;
    if (x && x + w > 970) { x = 0; y += row + 24; row = 0; }
    q = { ...q, ...shift(q, Math.round(x - b.x0), Math.round(y - b.y0)) }; out.push(q);
    x += w + 20; row = Math.max(row, h);
  }
  return out;
}
const say = (x) => [x.min ? `${x.min} min` : '', x.note?.trim()].filter(Boolean).join('\n');

// bundle -> pages [{ bg, objects, notes?, assets? }]. io: { make(ref) -> object or null, name(ref), lesson(ref) -> pages or null, own(item) -> page, bounds, shift }
export function pagesOf(b, io) {
  const out = [], lost = []; let waiting = [], open = null; // open: the page tools can still join
  const add = (p, x) => { p.notes = [...waiting, say(x)].filter(Boolean).join('\n\n'); waiting = []; out.push(p); };
  for (const x of b.items) {
    if (x.kind === 'tool') {
      const o = io.make(x.ref);
      if (o === undefined) { lost.push(x.title); continue; }
      if (!o) { // something to open in class: the notes of the page before it say so
        const t = [`Open: ${x.title}`, say(x)].filter(Boolean).join('\n');
        if (out.length) out.at(-1).notes = [out.at(-1).notes, t].filter(Boolean).join('\n\n'); else waiting.push(t);
        continue;
      }
      if (x.join && open) { open.tools.push(o); open.page.notes = [open.page.notes, say(x)].filter(Boolean).join('\n\n'); } else { const page = { bg: 'plain', objects: [] }; open = { page, title: x.title, tools: [o] }; add(page, x); }
      open.page.objects = layOut(open.title, open.tools, io);
      continue;
    }
    open = null;
    if (x.kind === 'page') { add({ bg: 'plain', objects: x.title ? [text(x.title, 0, 0, 40, BLUE)] : [] }, x); continue; }
    const p = x.kind === 'own' ? io.own(x) : pick(io.lesson(x.ref), x);
    if (p) add({ ...p }, x); else lost.push(x.title);
  }
  if (waiting.length) add({ bg: 'plain', objects: [] }, { note: '' });
  for (const p of out) if (!p.notes) delete p.notes;
  return { pages: out, lost };
}
export const headOf = (p) => { const t = p?.objects.find((o) => o.type === 'text'); return t ? t.text.split('\n')[0] : ''; };
const pick = (pages, x) => (!pages ? null : headOf(pages[x.page]) === x.head || !x.head ? pages[x.page] : pages.find((p) => headOf(p) === x.head) || pages[x.page]) || null;
