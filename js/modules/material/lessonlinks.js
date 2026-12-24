// Material kept with a board: note.material = [{ id, book, name, size, title, label, from, to }].
// Only names and page numbers; the file itself stays in this device's library. to = null: the whole book.
// Pure, runnable under node --test.
export const pagesOf = (l) => (l.to == null ? 'whole book' : l.from === l.to ? `p. ${l.from}` : `pp. ${l.from}–${l.to}`);

export function addLink(list, book, { from = 1, to = null, label = '' } = {}) {
  const all = Array.isArray(list) ? list : [];
  if (all.some((l) => l.book === book.id && l.from === from && l.to === to)) return all;
  return [...all, { id: crypto.randomUUID(), book: book.id, name: book.name, size: book.size, title: book.title || book.name, label, from, to }];
}

// The book on this device: by id, or the same file added again (another PC, a reinstalled browser).
export const bookOf = (link, books) => books.find((b) => b.id === link.book) || books.find((b) => b.name === link.name && b.size === link.size) || null;

// A PDF's own title is often junk left by the program that made it: a path or a source file's name.
export const goodTitle = (t) => !!t && t.length > 3 && !/[\\]|^[a-z]:|^(file|https?):|^\/|^untitled|^microsoft (word|powerpoint)|\.(docx?|pptx?|indd|tex|pmd|p65|qxd|cdr|pdf|dvi)$/i.test(t);

const words = (s) => [...new Set(String(s || '').toLowerCase().match(/\p{L}{4,}/gu) || [])].filter((w) => !['class', 'lesson', 'process', 'with', 'from', 'done'].includes(w));
// The section whose title fits best: words of the page's heading count more than the board's name.
export function bestSection(outline, heading, title) {
  const h = words(heading), t = words(title);
  let best = -1, top = 0;
  outline.forEach((s, i) => {
    const w = words(s.title), n = (ws, k) => ws.reduce((a, x) => a + (w.includes(x) ? k : 0), 0), score = n(h, 3) + n(t, 1);
    if (score > top) { top = score; best = i; }
  });
  return best;
}
// The page's heading: its biggest text.
export const headingOf = (page) => (page.objects || []).filter((o) => o.type === 'text' && o.text).reduce((a, o) => (!a || (o.size || 0) > (a.size || 0) ? o : a), null)?.text.split('\n')[0] || '';

// Which chapter of an official book (app.bookLinks) a file is, going by its name; null when it is something else.
export function officialOf(links, name) {
  for (const b of links) { const m = b.fileOf?.(name), i = m ? b.items.findIndex((c) => c.cls === m.cls && c.ch === m.ch) : -1; if (i >= 0) { const c = b.items[i]; return { kit: b.kit, i, part: m.part, name: `${c.title} (${b.short || b.title}, Class ${c.cls}${m.part === c.links[0][0] ? '' : ', ' + m.part})` }; } }
  return null;
}
