// SI value parsing and display. "4.7k", "4k7", "220nF", "1.5 V", "10 ohm" -> numbers. Pure.
const PREFIX = { p: 1e-12, n: 1e-9, u: 1e-6, 'µ': 1e-6, 'μ': 1e-6, m: 1e-3, '': 1, k: 1e3, K: 1e3, M: 1e6, G: 1e9 };
const UNIT = '(?:Ω|ohms?|Ohms?|F|H|V|A|Hz|hz|W|s)?';
const RE = new RegExp(`^([+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[+-]?\\d+)?)([pnuµμmkKMG]?)${UNIT}$`);
const RE_MID = /^(\d+)([pnuµμmkKMGR])(\d+)$/; // 4k7 = 4.7k, 4R7 = 4.7

export function parseValue(str) {
  const s = String(str ?? '').replace(/\s+/g, '');
  let m = s.match(RE_MID);
  if (m) return tidy(parseFloat(`${m[1]}.${m[3]}`) * (m[2] === 'R' ? 1 : PREFIX[m[2]]));
  m = s.match(RE);
  if (!m) return NaN;
  return tidy(parseFloat(m[1]) * PREFIX[m[2]]);
}

const tidy = (v) => +v.toPrecision(12);

const STEPS = [[1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']];
export function formatValue(v, unit = '') {
  if (!Number.isFinite(v)) return '?';
  if (v === 0) return `0 ${unit}`.trim();
  const a = Math.abs(v), [p, sym] = STEPS.find(([p]) => a >= p * 0.9995) || STEPS[STEPS.length - 1];
  const n = +(v / p).toPrecision(3);
  return `${n} ${sym}${unit}`.trim();
}
