// What the board offers, by subject: used by the Insert panel and by Home, so both show the same tools.
// Modules only fill app.inserts ({ id, group, label, hint?, icon, run, kit? }) and app.kits.
// A kit with `parts` ([{ id, group, label }], for example chapters) is listed by those: its tools say
// `parts: [ids]`, a `tag` (what sort of tool) and an `order` inside the part.
const GROUPS = { 'My bundles': 'bundles', Add: 'basics', Measure: 'basics', 'In class': 'class' };
export function subjects(app, list = app.visibleInserts) {
  const all = [{ id: 'bundles', label: 'My bundles' }, { id: 'class', label: 'In class' }, ...app.kits.map((k) => ({ id: k.id, label: k.label, parts: k.parts, partName: k.partName })), { id: 'basics', label: 'Write and measure' }];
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
// The tools of one chapter by what they are (their tag), simulations and drawings as they come. When there
// are many, only the first kinds (up to 9 tools) are open.
export function kinds(items, many = 12) {
  const tags = [...new Set(items.map((x) => x.tag || ''))];
  let shown = 0;
  return tags.map((t) => { const l = items.filter((x) => (x.tag || '') === t), folded = shown > 0 && items.length > many && shown + l.length > 9; if (!folded) shown += l.length; return { label: t ? t + 's' : 'Tools', items: l, folded }; });
}
// What a search finds in a subject: tools that match themselves first, then those of a part (chapter) that does.
export function search(s, query) {
  const own = s.items.filter((x) => matches(x, s.label, query)), names = new Map((s.parts || []).map((p) => [p.id, p.label]));
  const rest = s.parts ? s.items.filter((x) => !own.includes(x) && x.parts?.some((p) => matches({ label: names.get(p) || '', group: '' }, s.label, query))) : [];
  const by = (l) => [...l].sort((a, b) => (a.order ?? 0) % 1000 - (b.order ?? 0) % 1000);
  return [...by(own), ...by(rest)];
}
// Tools of kits that are switched off, for a search that should still find them.
export const offKits = (app) => app.kits.filter((k) => !app.kitOn(k.id)).flatMap((k) => subjects(app, app.inserts.filter((x) => x.kit === k.id)).filter((s) => s.id === k.id));
