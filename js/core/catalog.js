// What the board offers, by subject: used by the Insert panel and by Home, so both show the same tools.
// Modules only fill app.inserts ({ id, group, label, hint?, icon, run, kit? }) and app.kits.
// A kit with `parts` ([{ id, group, label }], for example chapters) is listed by those: its tools say
// `parts: [ids]`, a `tag` (what sort of tool) and an `order` inside the part.
const GROUPS = { 'My bundles': 'bundles', Add: 'basics', Measure: 'basics', 'In class': 'class' };
export function subjects(app, list = app.visibleInserts) {
  const all = [{ id: 'bundles', label: 'My bundles' }, { id: 'class', label: 'In class' }, ...app.kits.map((k) => ({ id: k.id, label: k.label, parts: k.parts, partName: k.partName, topics: k.topics, verbs: k.verbs })), { id: 'basics', label: 'Write and measure' }];
  const of = (x) => x.kit || GROUPS[x.group] || 'basics', items = [...list].sort((a, b) => !a.hint - !b.hint); // explained tools first, then ready-drawn parts
  return all.map((s) => ({ ...s, items: items.filter((x) => of(x) === s.id) })).filter((s) => s.items.length);
}
// A subject's tools under headings: its parts in order (a tool may be in two), or else its groups.
export function sections(s) {
  if (!s.parts) return [...new Set(s.items.map((x) => x.group))].map((g) => ({ id: '', label: g, items: s.items.filter((x) => x.group === g) }));
  const out = s.parts.map((p) => ({ ...p, items: s.items.filter((x) => x.parts?.includes(p.id)).sort((a, b) => a.order - b.order) })), rest = s.items.filter((x) => !x.parts?.length);
  return [...out, ...(rest.length ? [{ id: 'other', group: '', label: 'Other', items: rest }] : [])].filter((p) => p.items.length);
}
export const partOptions = (list, cur, esc) => [...new Set(list.map((p) => p.group))].map((g) => `<optgroup label="${esc(g || 'More')}">${list.filter((p) => p.group === g).map((p) => `<option value="${esc(p.id)}"${p.id === cur ? ' selected' : ''}>${esc(p.label)}</option>`).join('')}</optgroup>`).join('');
// Every word typed must start a word somewhere in the name, the group, the subject or the hint.
export function matches(x, subject, query) {
  const has = ` ${x.label} ${x.group} ${subject} ${x.hint || ''}`.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ');
  return query.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean).every((w) => has.includes(' ' + w));
}

// A subject long enough to need its own page: shown as one row where everything is listed together.
export const isLong = (s) => !!s.parts || s.items.length > 20;
export const howMany = (s) => (s.parts ? `${sections(s).filter((p) => p.id !== 'other').length} ${(s.partName || 'part').toLowerCase()}s` : `${s.items.length} tools`);
// Tools as cards, one for each topic of the kit (kit.topics: [{ label, tools: [ids], words? }], kit.verbs: { tag:
// what to press }). A card has every tool of its topic, wherever it is listed; a tool with no topic gets its own.
export function topicsOf(s, items) {
  const ids = new Map(s.items.map((x) => [x.id, x])), used = new Set(), out = [];
  for (const x of items) {
    if (used.has(x.id)) continue;
    const t = s.topics?.find((q) => q.tools.includes(x.id)), l = t ? t.tools.map((id) => ids.get(id)).filter(Boolean) : [x];
    l.forEach((q) => used.add(q.id));
    const tags = [...new Set(l.map((q) => q.tag || ''))].sort((a, b) => Math.min(...l.filter((q) => (q.tag || '') === a).map((q) => q.order ?? 0)) - Math.min(...l.filter((q) => (q.tag || '') === b).map((q) => q.order ?? 0)));
    out.push({ label: t?.label || x.label, icon: l[0].icon, ways: tags.map((tag) => ({ verb: s.verbs?.[tag] || 'Use it', items: l.filter((q) => (q.tag || '') === tag) })) });
  }
  return out;
}
// One way with one tool is a button that says what it does; with several, each tool is named beside it.
export function topicCards(s, items, attrs, esc) {
  const btn = (x, label) => `<button class="t-b" ${attrs(x.id)} title="${esc(x.hint ? `${x.label}: ${x.hint}` : x.label)}">${esc(label)}</button>`;
  return `<div class="topics">${topicsOf(s, items).map((t) => {
    const one = t.ways.filter((w) => w.items.length === 1), many = t.ways.filter((w) => w.items.length > 1);
    return `<div class="topic" role="group" aria-label="${esc(t.label)}"><h4>${t.icon}<span>${esc(t.label)}</span></h4>${one.length ? `<div class="t-w">${one.map((w) => btn(w.items[0], w.verb)).join('')}</div>` : ''}${many.map((w) => `<div class="t-w"><small>${esc(w.verb)}</small>${w.items.map((x) => btn(x, x.label)).join('')}</div>`).join('')}</div>`;
  }).join('')}</div>`;
}
// What a search finds in a subject: tools that match themselves or by their topic first, then those of a part (chapter) that does.
export function search(s, query) {
  const names = new Map((s.parts || []).map((p) => [p.id, p.label]));
  const near = (x) => (s.topics || []).some((t) => t.tools.includes(x.id) && matches({ label: t.label, group: '', hint: t.words }, s.label, query));
  const own = s.items.filter((x) => matches(x, s.label, query) || near(x));
  const rest = s.parts ? s.items.filter((x) => !own.includes(x) && x.parts?.some((p) => matches({ label: names.get(p) || '', group: '' }, s.label, query))) : [];
  const by = (l) => [...l].sort((a, b) => (a.order ?? 0) % 1000 - (b.order ?? 0) % 1000);
  return [...by(own), ...by(rest)];
}
// Tools of kits that are switched off, for a search that should still find them.
export const offKits = (app) => app.kits.filter((k) => !app.kitOn(k.id)).flatMap((k) => subjects(app, app.inserts.filter((x) => x.kit === k.id)).filter((s) => s.id === k.id));
