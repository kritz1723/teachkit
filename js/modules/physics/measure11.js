// Measuring (Class 11, chapter 1): how errors combine, which figures count, and whether a formula balances.
import { text, line, dot, INK, SOFT, BLUE, RED, GREEN, ORANGE, n, sim, range, select, acts } from '../sims/simkit.js';
import { stepSheet } from '../sims/stepsheet.js';
import { button, press, maker } from '../sims/steps.js';

const UP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }, up = (v) => String(v).replace(/./g, (d) => UP[d] || d);

// ---- errors ----
const OPS = { sum: 'A + B', diff: 'A − B', prod: 'A × B', ratio: 'A ÷ B', pow: 'A to a power' };
export function combine({ op, A, dA, B, dB, k }) { // result, its greatest error by the rule, and the two worst cases worked out directly
  const f = { sum: (a, b) => a + b, diff: (a, b) => a - b, prod: (a, b) => a * b, ratio: (a, b) => a / b, pow: (a) => a ** k }[op], Z = f(A, B), ra = dA / A, rb = dB / B;
  const dZ = op === 'sum' || op === 'diff' ? dA + dB : Math.abs(Z) * (op === 'pow' ? k * ra : ra + rb), ends = [-1, 1].flatMap((s) => [-1, 1].map((t) => f(A + s * dA, B + t * dB)));
  return { Z, dZ, ra, rb, lo: Math.min(...ends), hi: Math.max(...ends) };
}
export function tidy(Z, dZ) { // the error to one figure, the value to the same place
  if (!(dZ > 1e-12)) return [n(Z, 4), '0']; let e = Math.floor(Math.log10(dZ) + 1e-9); if (Math.round(dZ / 10 ** e) === 10) e++;
  const at = (v) => (Math.round(v / 10 ** e) * 10 ** e).toFixed(Math.max(0, -e)).replace('-', '−'); return [at(Z), at(dZ)];
}
const pc = (v) => n(100 * v, 1) + '%';
const errors = stepSheet({
  label: 'Combining errors', hint: 'Two readings with errors: how big is the error in the result?', H: 500, TOP: 196, params: { op: 'prod', A: 10, dA: 0.2, B: 5, dB: 0.2, k: 2 },
  controls: (p) => [select('op', 'Work out', OPS), range('A', 'A', 1, 50, 0.5, ''), range('dA', 'Error in A', 0, 2, 0.05, ''), ...(p.op === 'pow' ? [range('k', 'Power', 2, 4, 1, '')] : [range('B', 'B', 1, 50, 0.5, ''), range('dB', 'Error in B', 0, 2, 0.05, '')])],
  fix: (p) => ({ dA: Math.min(p.dA, +(p.A / 2).toFixed(2)), dB: Math.min(p.dB, +(p.B / 2).toFixed(2)) }), // an error as big as the reading itself says nothing
  lines(p) {
    const q = combine(p), [z, d] = tidy(q.Z, q.dZ), add = p.op === 'sum' || p.op === 'diff', name = { sum: 'A + B', diff: 'A − B', prod: 'AB', ratio: 'A/B', pow: 'A' + up(p.k) }[p.op];
    return [['The result', `Z = ${name} = ${n(q.Z, 3)}`],
      add ? ['Adding or taking away', 'the errors themselves add:  ΔZ = ΔA + ΔB'] : p.op === 'pow' ? ['A power', `the relative error counts ${p.k} times:  ΔZ/Z = ${p.k} ΔA/A`] : ['Multiplying or dividing', 'the relative errors add:  ΔZ/Z = ΔA/A + ΔB/B'],
      ...(add ? [] : [['Relative errors', p.op === 'pow' ? `ΔA/A = ${n(p.dA)}/${n(p.A)} = ${pc(q.ra)}` : `ΔA/A = ${pc(q.ra)},   ΔB/B = ${pc(q.rb)}`]]),
      ['Error in the result', add ? `ΔZ = ${n(p.dA)} + ${n(p.dB)} = ${n(q.dZ)}` : `ΔZ/Z = ${p.op === 'pow' ? `${p.k} × ${pc(q.ra)}` : `${pc(q.ra)} + ${pc(q.rb)}`} = ${pc(q.dZ / Math.abs(q.Z))},   so ΔZ = ${n(q.dZ, 3)}`],
      ['Write it sensibly', `Z = ${z} ± ${d}`]];
  },
  top(c, p, live, at, all) {
    const q = combine(p), rows = [['A', p.A, p.dA, p.A - p.dA, p.A + p.dA, BLUE], ...(p.op === 'pow' ? [] : [['B', p.B, p.dB, p.B - p.dB, p.B + p.dB, ORANGE]]), ['Z', q.Z, q.dZ, q.lo, q.hi, GREEN]];
    rows.forEach(([name, v, d, lo, hi, col], i) => {
      const y = 34 + i * 54, a = Math.min(0, lo * 1.15), b = Math.max(0, hi * 1.15) || 1, X = (u) => 60 + ((u - a) / (b - a)) * 330, hide = name === 'Z' && at < all - 1;
      text(c, name, 24, y, { bold: true, size: 18, color: col }); line(c, [[60, y], [390, y]], '#cfd6df', 2); line(c, [[X(0), y - 6], [X(0), y + 6]], SOFT, 1.5); text(c, '0', X(0), y + 16, { size: 11, color: SOFT, align: 'center' });
      if (hide) { text(c, 'how wide?', 410, y, { size: 14, color: SOFT }); return; }
      c.globalAlpha = 0.35; c.fillStyle = col; c.fillRect(X(lo), y - 9, Math.max(2, X(hi) - X(lo)), 18); c.globalAlpha = 1; line(c, [[X(v), y - 12], [X(v), y + 12]], col, 3);
      text(c, `${n(v, 2)} ± ${n(d, 2)}`, 410, y - 8, { size: 15, bold: true, max: 140 }); text(c, `${n(lo, 2)} to ${n(hi, 2)}`, 410, y + 11, { size: 12, color: SOFT, max: 140 });
    });
    text(c, 'The bar runs from the lowest to the highest it could be. Errors never cancel in the worst case.', 16, 184, { size: 12, color: SOFT, max: 528 });
  },
});

// ---- significant figures ----
export function figures(t) { // which characters count, how many, and why
  const m = t.split(' ')[0], first = m.search(/[1-9]/), point = m.includes('.'), last = point ? m.length - 1 : m.search(/0*$/) - 1, on = [...t].map((ch, i) => i < m.length && /\d/.test(ch) && i >= first && i <= last), count = on.filter(Boolean).length;
  const why = t.includes('×') ? 'The power of ten never counts' : first > 1 ? (/0$/.test(m) ? 'Zeros in front never count; a last zero after the point does' : 'Zeros in front only place the point') : !point && /0$/.test(m) ? 'No point: the last zeros may only place the size' : point && /0$/.test(m) ? 'Last zeros after the point count: they were measured' : /0/.test(m) ? 'A zero between other figures counts' : 'Every figure that is not zero counts';
  return { on, count, why };
}
export function roundTo(t, k) { const [m, , pow] = t.split(' '), e0 = pow ? +[...pow.slice(2)].map((ch) => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(ch) - 1).map((d) => (d < 0 ? '-' : d)).join('') : 0, [a, e] = (+m).toExponential(k - 1).split('e'), x = +e + e0; return !pow && x >= -3 && (k > x) ? (+m).toFixed(k - 1 - x) : `${a} × 10${up(x)}`; }
const LIST = (seed) => { const r = maker(seed), d = () => r.one([1, 2, 3, 4, 6, 7, 8, 9]); return [`${d()}${d()}${d()}.${d()}`, `${d()}.${r.one(['0', '00'])}${d()}${d()}`, `0.${r.one(['0', '00', '000'])}${d()}${d()}${r.one(['', '0'])}`, `${d()}${d()}${r.one(['00', '000'])}`, `${d()}${d()}.${d()}${r.one(['0', '00'])}`, `${d()}.${d()}${d()} × 10${up(r.one([-7, -3, 4, 8]))}`]; };
const SB = [['new', 'New numbers', 16, 112], ['next', 'Next one', 134, 86], ['all', 'Show all', 226, 78], ['none', 'Hide all', 310, 76]];
const sigfig = sim({
  label: 'Significant figures', hint: 'Which figures count? Tap a number to see', H: 440, still: true, params: { seed: 1, to: 2 }, fresh: () => ({ seed: 1 + Math.floor(Math.random() * 99999) }), list: (p) => LIST(p.seed),
  rows: [range('to', 'Round to this many figures', 1, 3, 1, ''), acts('do', [['do:new', 'New numbers'], ['do:next', 'Next one'], ['do:all', 'Show all'], ['do:none', 'Hide all']])],
  draw(c, p, t, live, r) {
    text(c, 'Which figures count?', 16, 22, { size: 17, bold: true, color: BLUE }); text(c, 'how many', 236, 24, { size: 12, color: SOFT }); text(c, `to ${p.to} ${p.to > 1 ? 'figures' : 'figure'}`, 544, 24, { size: 12, color: SOFT, align: 'right' });
    LIST(p.seed).forEach((s, i) => {
      const y = 62 + i * 55, open = r.cover === 'open' || r.open?.has(i), f = figures(s); line(c, [[16, y + 28], [544, y + 28]], '#eceff3', 1); let x = 20;
      [...s].forEach((ch, j) => { text(c, ch, x, y, { size: 26, bold: true, color: !open ? INK : f.on[j] ? '#1c7a2a' : '#b3bac4' }); x += /\d|×/.test(ch) ? 17 : ch === '.' ? 8 : /[⁰-⁹⁻¹²³]/.test(ch) ? 11 : 6; });
      if (open) { text(c, String(f.count), 236, y - 7, { size: 20, bold: true, color: '#1c7a2a' }); text(c, f.why, 236, y + 14, { size: 12, color: SOFT, max: 306 }); if (p.to <= f.count) text(c, roundTo(s, p.to), 544, y - 7, { size: 16, bold: true, align: 'right' }); } else { c.beginPath(); c.roundRect(236, y - 15, 110, 28, 8); c.fillStyle = '#fff3cf'; c.fill(); text(c, 'tap to show', 291, y, { size: 13, color: '#7a5a00', align: 'center' }); }
    });
    if (live) for (const b of SB) button(c, b, 402, b[0] === 'next', b[0] === 'none' && !r.open?.size);
  },
  tap(p, x, y, r) { const k = press(SB, 402, x, y); if (k) return this.act(r, p, k) || true; const i = Math.floor((y - 34) / 55); if (i < 0 || i > 5) return false; r.open ??= new Set(); if (!r.open.delete(i)) r.open.add(i); return true; },
  next(p, r) { const i = [0, 1, 2, 3, 4, 5].find((q) => !r.open?.has(q)); if (i === undefined) return false; (r.open ??= new Set()).add(i); return true; },
  act(r, p, k) { if (k === 'next') this.next(p, r); else r.open = new Set(k === 'all' ? [0, 1, 2, 3, 4, 5] : []); return k === 'new' ? { seed: (p.seed * 7 + 13) % 99991 } : null; },
});

// ---- dimensions ----
const v = { L: 1, T: -1 }, acc = { L: 1, T: -2 }, L = { L: 1 }, T1 = { T: 1 }, M = { M: 1 };
// [formula, left [symbol, dimensions, power][], each term on the right, how a term is written when it has a root]
const F = {
  suvat1: ['v = u + at', [['v', v]], [[['u', v]], [['a', acc], ['t', T1]]]],
  suvat2: ['s = ut + ½at²', [['s', L]], [[['u', v], ['t', T1]], [['a', acc], ['t', T1, 2]]]],
  bad1: ['s = ut + ½at', [['s', L]], [[['u', v], ['t', T1]], [['a', acc], ['t', T1]]]],
  suvat3: ['v² = u² + 2as', [['v', v, 2]], [[['u', v, 2]], [['a', acc], ['s', L]]]],
  bad2: ['v = u + 2as', [['v', v]], [[['u', v]], [['a', acc], ['s', L]]]],
  pend: ['T = 2π√(l/g)', [['T', T1]], [[['l', L, 0.5], ['g', acc, -0.5]]], ['√(L ÷ L T⁻²)']],
  bad3: ['T = 2π√(g/l)', [['T', T1]], [[['g', acc, 0.5], ['l', L, -0.5]]], ['√(L T⁻² ÷ L)']],
  cent: ['F = mv²/r', [['F', { M: 1, L: 1, T: -2 }]], [[['m', M], ['v', v, 2], ['r', L, -1]]]],
  bad4: ['F = mvr', [['F', { M: 1, L: 1, T: -2 }]], [[['m', M], ['v', v], ['r', L]]]],
  bern: ['P = P₀ + ρgh', [['P', { M: 1, L: -1, T: -2 }]], [[['P₀', { M: 1, L: -1, T: -2 }]], [['ρ', { M: 1, L: -3 }], ['g', acc], ['h', L]]]],
  stokes: ['F = 6πηrv', [['F', { M: 1, L: 1, T: -2 }]], [[['η', { M: 1, L: -1, T: -1 }], ['r', L], ['v', v]]]],
  esc: ['v = √(2GM/R)', [['v', v]], [[['G', { M: -1, L: 3, T: -2 }, 0.5], ['M', M, 0.5], ['R', L, -0.5]]], ['√(M⁻¹ L³ T⁻² × M ÷ L)']],
};
export const dimOf = (term) => { const d = {}; for (const [, q, k = 1] of term) for (const b in q) d[b] = (d[b] || 0) + q[b] * k; return d; };
export const dimText = (d) => ['M', 'L', 'T'].filter((b) => d[b]).map((b) => b + (d[b] === 1 ? '' : up(d[b]))).join(' ') || 'no dimensions';
export const balanced = (key) => { const l = dimText(dimOf(F[key][1])); return F[key][2].every((t) => dimText(dimOf(t)) === l); };
export const FORMULAS = Object.keys(F);
const spell = (t, how) => { const names = t.map(([s, , k = 1]) => s + (k === 1 ? '' : up(k))).join(' '), each = how || t.map(([, q, k = 1]) => `(${dimText(q)})${k === 1 ? '' : up(k)}`).join(' '); return t.length === 1 && (t[0][2] ?? 1) === 1 ? `[${names}] = ${dimText(t[0][1])}` : `${how ? '' : `[${names}] = `}${each} = ${dimText(dimOf(t))}`; };
const dims = stepSheet({
  label: 'Does the formula balance?', hint: 'Check a formula by its dimensions, one term at a time', H: 400, TOP: 104, params: { f: 'suvat2' }, tip: 'Can this formula be right? Ask the class for the dimensions of the left side first.',
  controls: () => [select('f', 'Formula', Object.fromEntries(FORMULAS.map((k) => [k, F[k][0]])))],
  lines({ f }) { const [, l, r, how = []] = F[f], ok = balanced(f); return [['Left side', spell(l)], ...r.map((t, i) => [r.length > 1 ? `Right side, term ${i + 1}` : 'Right side', spell(t, how[i])]), [ok ? 'It balances' : 'It does not balance', ok ? 'Every term matches. It may be right.' : 'The terms differ. It must be wrong.', !ok]]; },
  top(c, p, live, at, all) { const ok = balanced(p.f), end = at === all; text(c, F[p.f][0], 280, 44, { size: 32, bold: true, align: 'center', color: !end ? BLUE : ok ? '#1c7a2a' : RED }); text(c, end ? (ok ? 'Dimensions cannot check a pure number such as ½ or 2π.' : 'You cannot add or equate two different kinds of quantity.') : 'Every term must have the same dimensions. Numbers such as ½ and 2π have none.', 280, 84, { size: 13, color: SOFT, align: 'center', max: 528 }); if (end) { dot(c, 520, 44, 16, ok ? GREEN : RED); text(c, ok ? '✓' : '✗', 520, 45, { size: 18, bold: true, color: '#fff', align: 'center' }); } },
});
export const MEASURE11 = { errors, sigfig, dims };
