// Reads formulas and balances equations. Pure, runnable under node --test.
//   parseFormula('Ca(OH)2') -> { counts: Map(symbol -> n), charge, src }      balance('H2 + O2 -> H2O') -> { left, right, n: [2, 1, 2], arrow }
// Errors carry a plain message to show the teacher.
import { BY_SYMBOL } from './elements.js';

const SUB = '₀₁₂₃₄₅₆₇₈₉', SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
export function plain(s) {
  return String(s || '').replace(/[₀-₉]/g, (c) => SUB.indexOf(c)).replace(/[⁰¹²³⁴-⁹⁺⁻]+/g, (m) => '^' + [...m].map((c) => (c === '⁺' ? '+' : c === '⁻' ? '-' : SUP.indexOf(c))).join('')).replace(/[−–]/g, '-').replace(/[[{]/g, '(').replace(/[\]}]/g, ')').trim();
}
export function parseFormula(text) {
  let s = plain(text).replace(/\s+/g, '');
  if (!s) throw new Error('Type a formula, for example H2SO4.');
  const state = /\((s|l|g|aq)\)$/.exec(s)?.[0] || ''; s = s.slice(0, s.length - state.length);
  if (/^e(\^?-)?$/.test(s)) return { counts: new Map(), charge: -1, src: 'e^-', state };
  let charge = 0, q = /\^(\d*)([+-])$|\^([+-])(\d*)$/.exec(s), ch = '';
  if (!q) { q = /^([A-Z][a-z]?)(\d*)([+-])$/.exec(s); if (q) { charge = (+q[2] || 1) * (q[3] === '+' ? 1 : -1); s = q[1]; } else if ((q = /([+-])$/.exec(s))) { charge = q[1] === '+' ? 1 : -1; s = s.slice(0, -1); } } else { charge = (+(q[1] || q[4]) || 1) * ((q[2] || q[3]) === '+' ? 1 : -1); s = s.slice(0, q.index); }
  if (charge) ch = '^' + (Math.abs(charge) > 1 ? Math.abs(charge) : '') + (charge > 0 ? '+' : '-');
  const counts = new Map(), add = (m, k) => { for (const [e, n] of m) counts.set(e, (counts.get(e) || 0) + n * k); };
  const src = [];
  for (const [i, bit] of s.split(/[·.*•]/).entries()) { // CuSO4·5H2O
    const lead = i ? /^\d*/.exec(bit)[0] : ''; if (!i && /^\d/.test(bit)) throw new Error(`Leave out the number in front of ${bit.replace(/^\d+/, '')}.`);
    add(group(bit.slice(lead.length), text), +(lead || 1)); src.push(bit);
  }
  return { counts, charge, src: src.join('*') + ch, state };
}
function group(s, whole) {
  if (!s) throw new Error(`"${whole}" is not a complete formula.`);
  const stack = [new Map()], re = /([A-Z][a-z]?)(\d*)|(\()|\)(\d*)/y; let i = 0;
  while (i < s.length) {
    re.lastIndex = i; const m = re.exec(s);
    if (!m) throw new Error(/[a-z]/.test(s[i]) ? `Elements start with a capital letter: check "${s.slice(i)}" in ${whole}.` : `"${s[i]}" is not understood in ${whole}.`);
    i = re.lastIndex; const top = stack[stack.length - 1];
    if (m[1]) { if (!BY_SYMBOL.has(m[1])) throw new Error(`There is no element ${m[1]}.`); if (m[2] === '0') throw new Error(`${m[1]}0 is not possible.`); top.set(m[1], (top.get(m[1]) || 0) + +(m[2] || 1)); } else if (m[3]) stack.push(new Map()); else {
      if (stack.length < 2) throw new Error(`There is a ) too many in ${whole}.`);
      stack.pop(); const k = +(m[4] || 1), up = stack[stack.length - 1]; for (const [e, n] of top) up.set(e, (up.get(e) || 0) + n * k);
    }
  }
  if (stack.length > 1) throw new Error(`A bracket is not closed in ${whole}.`);
  if (!stack[0].size) throw new Error(`"${whole}" has no elements in it.`);
  return stack[0];
}

// exact fractions, so big equations balance without rounding
const gcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
const fr = (a, b = 1n) => { const g = gcd(a, b) || 1n; return b < 0n ? [-a / g, -b / g] : [a / g, b / g]; };
const mul = (p, q) => fr(p[0] * q[0], p[1] * q[1]), sub = (p, q) => fr(p[0] * q[1] - q[0] * p[1], p[1] * q[1]), div = (p, q) => fr(p[0] * q[1], p[1] * q[0]);

export function balance(text) {
  const t = plain(text), m = /<?-+>|<?=+>|→|⇌|⟶|=/.exec(t);
  if (!m) throw new Error('Put an arrow between the two sides: H2 + O2 -> H2O');
  const side = (s, name) => {
    const list = s.split(/\+\s*(?=\d*\s*(?:[A-Z]|\((?!(?:s|l|g|aq)\))|e\^?-))/).map((x) => x.trim()).filter(Boolean);
    if (!list.length) throw new Error(`There is nothing on the ${name} side yet.`);
    return list.map((x) => parseFormula(x.replace(/^\d+\s*(?=[A-Z(e])/, ''))); // numbers already typed in front are worked out afresh
  };
  const left = side(t.slice(0, m.index), 'left'), right = side(t.slice(m.index + m[0].length), 'right'), all = [...left, ...right];
  const els = [...new Set(all.flatMap((f) => [...f.counts.keys()]))], has = (l, e) => l.some((f) => f.counts.has(e));
  for (const e of els) if (has(left, e) !== has(right, e)) throw new Error(`${BY_SYMBOL.get(e).name} (${e}) is only on the ${has(left, e) ? 'left' : 'right'} side.`);
  const sg = (i) => (i < left.length ? 1 : -1), rows = [...els.map((e) => all.map((f, i) => fr(BigInt((f.counts.get(e) || 0) * sg(i))))), all.map((f, i) => fr(BigInt(f.charge * sg(i))))];
  const piv = []; let r = 0;
  for (let c = 0; c < all.length && r < rows.length; c++) {
    const p = rows.findIndex((row, i) => i >= r && row[c][0] !== 0n);
    if (p < 0) continue;
    [rows[r], rows[p]] = [rows[p], rows[r]]; const d = rows[r][c]; rows[r] = rows[r].map((v) => div(v, d));
    rows.forEach((row, i) => { if (i !== r && row[c][0] !== 0n) { const k = row[c]; rows[i] = row.map((v, j) => sub(v, mul(k, rows[r][j]))); } });
    piv.push(c); r++;
  }
  const free = all.map((_, i) => i).filter((i) => !piv.includes(i));
  if (!free.length) throw new Error(all.some((f) => f.charge) ? 'This cannot be balanced: check the formulas and the charges.' : 'This cannot be balanced: check the formulas.');
  if (free.length > 1) throw new Error('This can be balanced in more than one way. It may be two reactions written as one, or have something on both sides.');
  const x = all.map(() => [0n, 1n]); x[free[0]] = [1n, 1n]; piv.forEach((c, i) => { x[c] = sub([0n, 1n], rows[i][free[0]]); });
  if (x.some((v) => v[0] <= 0n)) throw new Error('This cannot be balanced as written: something may be missing or on the wrong side.');
  const lcm = x.reduce((a, v) => (a * v[1]) / gcd(a, v[1]), 1n), ints = x.map((v) => (v[0] * lcm) / v[1]), g = ints.reduce(gcd);
  return { left, right, n: ints.map((v) => Number(v / g)), arrow: /⇌|<=>|<->|<-+>/.test(m[0]) ? '<=>' : '->' };
}
// for the equation writer: \ce{2H2 + O2 -> 2H2O}
export function toTex(b, withNumbers = true) {
  const f = (q, i) => `${withNumbers && b.n[i] > 1 ? b.n[i] + ' ' : ''}${q.src}${q.state ? ` ${q.state}` : ''}`, k = b.left.length;
  return `\\ce{${b.left.map((q, i) => f(q, i)).join(' + ')} ${b.arrow} ${b.right.map((q, i) => f(q, i + k)).join(' + ')}}`;
}
export const pretty = (src) => src.replace(/\*/g, '·').replace(/\^(\d*)([+-])/g, (_, d, s) => [...d].map((c) => SUP[c]).join('') + (s === '+' ? '⁺' : '⁻')).replace(/([A-Za-z)])(\d+)/g, (_, a, d) => a + [...d].map((c) => SUB[c]).join(''));

export function molarMass(text) {
  const f = parseFormula(String(text || '').replace(/^\s*\d+\s*(?=[A-Z(])/, ''));
  const rows = [...f.counts].map(([sym, n]) => { const e = BY_SYMBOL.get(sym), m = e.mass; return { sym, name: e.name, n, mass: m, sum: Math.round(n * m * 1000) / 1000 }; });
  return { src: f.src, rows, total: Math.round(rows.reduce((a, r) => a + r.sum, 0) * 100) / 100 };
}
