// Points typed or tapped onto a graph, and the table of values of an equation. Pure, runnable under node --test.
const N = '[-−+]?(?:\\d+\\.?\\d*|\\.\\d+)(?:\\s*/\\s*\\d+)?', ONE = new RegExp(`^([A-Za-z]['’]?)?\\s*[=:]?\\s*\\(?\\s*(${N})\\s*(?:,|\\s)\\s*(${N})\\s*\\)?$`), MANY = new RegExp(`([A-Za-z]['’]?)?\\s*\\(\\s*(${N})\\s*(?:,|\\s)\\s*(${N})\\s*\\)`, 'g');
const num = (s) => { const [a, b] = s.replace(/\s/g, '').replace('−', '-').split('/'); return b === undefined ? +a : +a / +b; };
export const MOST = 200;
// "2, 5" on each line, or "A (2, 5) B (4, 1)" -> { pts: [[x, y, name]], bad: the first line not understood }
export function readPoints(text) {
  const pts = []; let bad = '';
  for (const raw of String(text || '').split(/[\n;]/)) {
    const l = raw.trim(); if (!l) continue;
    const one = l.match(ONE), all = one ? [one] : [...l.matchAll(MANY)], left = one ? '' : l.replace(MANY, '').replace(/[,\s]|and/g, '');
    if ((!all.length || left) && !bad) bad = l;
    if (!left) for (const m of all) { const q = [num(m[2]), num(m[3]), m[1] || '']; if (q.slice(0, 2).every(Number.isFinite)) pts.push(q); else bad ||= l; }
  }
  return { pts: pts.slice(0, MOST), bad };
}
const tidy = (v) => +v.toPrecision(10);
export const writePoint = ([x, y, name]) => (name ? `${name} (${tidy(x)}, ${tidy(y)})` : `${tidy(x)}, ${tidy(y)}`);
// add a point, or take away the ones at the same place
export function togglePoint(text, x, y, near) {
  const { pts } = readPoints(text), left = pts.filter((q) => !near(q)), l = left.length < pts.length ? left : [...pts, [x, y, '']];
  return l.map(writePoint).join('\n');
}
// the x values of a table: at most 13 columns
export function tableXs({ from, to, step }) { const s = Math.abs(step) || 1, n = Math.min(13, Math.max(1, Math.floor((to - from) / s + 1e-9) + 1)); return Array.from({ length: n }, (_, i) => tidy(from + i * s)); }
