// Finding boards: what a board says about itself, and matching it to a search. Pure.
// Words on the board (text, notes, equations, part labels, clip titles) are searched too.
export function wordsOf(note) {
  const out = [];
  for (const p of note.pages || []) for (const o of p.objects || []) for (const k of ['text', 'tex', 'title', 'label']) if (typeof o[k] === 'string' && o[k]) out.push(o[k]);
  return out.join(' ').slice(0, 20000);
}
const fold = (s) => String(s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

// Every word must appear somewhere; hits in the title come first, then newest first.
export function findBoards(list, query) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return list;
  const hits = [];
  for (const n of list) {
    const title = fold(n.title), rest = fold([n.subject, (n.tags || []).join(' '), n.cls, n.words].join(' '));
    if (words.every((w) => title.includes(w) || rest.includes(w))) hits.push([words.filter((w) => title.includes(w)).length, n]);
  }
  return hits.sort((a, b) => b[0] - a[0] || b[1].updated - a[1].updated).map((h) => h[1]);
}
export const parseTags = (s) => [...new Set(String(s || '').split(/[,;#]+/).map((t) => t.trim().replace(/\s+/g, ' ').slice(0, 40)).filter(Boolean))].slice(0, 12);
