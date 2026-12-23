// Data typed by the teacher, read and summed up; and chance experiments. Pure, runnable under node --test.
const num = (s) => { const v = Number(String(s).trim().replace('−', '-')); return String(s).trim() && Number.isFinite(v) ? v : null; };
// "Football 12, Tennis 5" -> named; "3, 5, 5, 8" -> values; "1 2, 2 4.5" -> pairs
export function readData(text) {
  const t = String(text || '').replace(/[()]/g, ' '), parts = t.split(/[\n;,]+/).map((s) => s.trim()).filter(Boolean).slice(0, 400);
  if (!parts.length) return { error: 'Type some data.' };
  const rows = parts.map((s) => s.split(/[\s:=]+/).filter(Boolean)), nums = rows.map((r) => r.map(num));
  if (nums.every((r) => r.every((v) => v !== null))) {
    if (nums.every((r) => r.length === 2)) return { kind: 'pairs', pairs: nums };
    if (nums.every((r) => r.length === 1) || nums.length === 1) return { kind: 'values', values: nums.flat() };
  }
  const named = []; for (const [i, r] of rows.entries()) { const v = nums[i].at(-1), name = r.slice(0, -1).join(' '); if (v === null || !name) return { error: `"${parts[i]}" needs a name and a number, like Football 12.` }; named.push([name.slice(0, 40), v]); }
  return { kind: 'named', named };
}
// Quartiles as taught in school: the medians of the lower and upper halves, without the middle value.
const med = (l) => { const n = l.length; return n % 2 ? l[(n - 1) / 2] : (l[n / 2 - 1] + l[n / 2]) / 2; };
export function summary(values) {
  const l = [...values].sort((a, b) => a - b), n = l.length, sum = l.reduce((a, b) => a + b, 0), mean = sum / n, count = new Map(); for (const v of l) count.set(v, (count.get(v) || 0) + 1);
  const top = Math.max(...count.values()), h = Math.floor(n / 2);
  return { n, sum, mean, median: med(l), mode: top > 1 && !(count.size > 1 && [...count.values()].every((c) => c === top)) ? [...count].filter((c) => c[1] === top).map((c) => c[0]) : [], min: l[0], max: l[n - 1], q1: n > 1 ? med(l.slice(0, h)) : l[0], q3: n > 1 ? med(l.slice(n - h)) : l[0], sd: Math.sqrt(l.reduce((a, v) => a + (v - mean) ** 2, 0) / n), count };
}
export function bins(values, width) { const lo = Math.floor(Math.min(...values) / width + 1e-9) * width, hi = Math.max(...values), n = Math.min(60, Math.floor((hi - lo) / width + 1e-9) + 1), out = Array(n).fill(0); for (const v of values) out[Math.min(n - 1, Math.floor((v - lo) / width + 1e-9))]++; return { lo, out }; }
export function bestFit(pairs) { const n = pairs.length, mx = pairs.reduce((a, p) => a + p[0], 0) / n, my = pairs.reduce((a, p) => a + p[1], 0) / n; let xy = 0, xx = 0, yy = 0; for (const [x, y] of pairs) { xy += (x - mx) * (y - my); xx += (x - mx) ** 2; yy += (y - my) ** 2; } return xx ? { m: xy / xx, c: my - (xy / xx) * mx, r: yy ? xy / Math.sqrt(xx * yy) : 0 } : null; }

// ---- chance ----  outcomes: [name, probability]; roll() gives the index of one
export const CHANCE = {
  coin: ['Coin', () => [['Heads', 1 / 2], ['Tails', 1 / 2]]],
  coins: ['Two coins', () => [['0 heads', 1 / 4], ['1 head', 1 / 2], ['2 heads', 1 / 4]]],
  die: ['Dice', () => [1, 2, 3, 4, 5, 6].map((v) => [String(v), 1 / 6])],
  dice: ['Two dice, added', () => Array.from({ length: 11 }, (_, i) => [String(i + 2), (6 - Math.abs(i - 5)) / 36])],
  spin: ['Spinner', (p) => { const w = [p.a, p.b, p.c, p.d], s = w.reduce((x, y) => x + y, 0) || 1; return ['Blue', 'Orange', 'Green', 'Yellow'].map((k, i) => [k, w[i] / s]).filter((o) => o[1]); }],
};
export function roll(list, rnd = Math.random) { let r = rnd(); for (let i = 0; i < list.length; i++) { r -= list[i][1]; if (r < 0) return i; } return list.length - 1; }
