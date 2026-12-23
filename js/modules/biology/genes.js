// Punnett squares. Pure, runnable under node --test.
// "Bb" or "RrYy" -> [['B','b'], ...]; each gene is one letter, capital for dominant
export function readGenes(s) {
  const t = String(s || '').replace(/\s+/g, ''), out = [];
  if (!/^[A-Za-z]+$/.test(t) || t.length % 2 || t.length > 4) return null;
  for (let i = 0; i < t.length; i += 2) { const [a, b] = [t[i], t[i + 1]]; if (a.toLowerCase() !== b.toLowerCase() || out.some((q) => q[0].toLowerCase() === a.toLowerCase())) return null; out.push([a, b].sort()); } // capitals sort first
  return out;
}
export const gametes = (g) => (g.length === 1 ? [...g[0]] : g[0].flatMap((a) => g[1].map((b) => a + b)));
export const join = (x, y) => [...x].map((a, i) => [a, y[i]].sort().join('')).join('');
export const looks = (child) => [...child].filter((_, i) => i % 2 === 0).map((a) => a !== a.toLowerCase()); // one true (dominant shows) for each gene
export function cross(one, two) {
  const a = readGenes(one), b = readGenes(two);
  if (!a || !b) return { error: 'Use pairs of one letter, like Bb, or two pairs, like RrYy.' };
  if (a.length !== b.length || a.some((q, i) => q[0].toLowerCase() !== b[i][0].toLowerCase())) return { error: 'Both parents need the same genes in the same order.' };
  const rows = gametes(a), cols = gametes(b), cells = rows.map((r) => cols.map((q) => join(r, q))), types = new Map(), shows = new Map();
  for (const k of cells.flat()) { types.set(k, (types.get(k) || 0) + 1); const s = looks(k).map(Number).join(''); shows.set(s, (shows.get(s) || 0) + 1); }
  return { rows, cols, cells, types: [...types].sort((p, q) => (p[0] < q[0] ? -1 : 1)), shows: [...shows].sort((p, q) => (p[0] > q[0] ? -1 : 1)), total: cells.length * cells.length };
}
