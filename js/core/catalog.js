// What the board offers, by subject: used by the Insert panel and by Home, so both show the same tools.
// Modules only fill app.inserts ({ id, group, label, hint?, icon, run, kit? }) and app.kits.
const GROUPS = { Add: 'basics', Measure: 'basics', 'In class': 'class' };
export function subjects(app) {
  const all = [{ id: 'class', label: 'In class' }, ...app.kits.map((k) => ({ id: k.id, label: k.label })), { id: 'basics', label: 'Write and measure' }];
  const of = (x) => x.kit || GROUPS[x.group] || 'basics', items = [...app.visibleInserts].sort((a, b) => !a.hint - !b.hint); // explained tools first, then ready-drawn parts
  return all.map((s) => ({ ...s, items: items.filter((x) => of(x) === s.id) })).filter((s) => s.items.length);
}
// Every word typed must start a word somewhere in the name, the group, the subject or the hint.
export function matches(x, subject, query) {
  const has = ` ${x.label} ${x.group} ${subject} ${x.hint || ''}`.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ');
  return query.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean).every((w) => has.includes(' ' + w));
}
