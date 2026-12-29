// Dot and cross diagrams, one step at a time: sharing electrons, giving them away, and a shared pair from one atom.
import { INK, SOFT, BLUE, ORANGE, GREEN, line, text, dot, arrow, select, check } from '../sims/simkit.js';
import { stepSheet } from '../sims/stepsheet.js';
import { pretty } from './formula.js';
import { spread } from './mol.js';
import { BY_SYMBOL } from './elements.js';

export const OUTER = { H: 1, Li: 1, Na: 1, K: 1, Mg: 2, Ca: 2, Al: 3, C: 4, N: 5, P: 5, O: 6, S: 6, F: 7, Cl: 7 };
const full = (e) => (e === 'H' ? 2 : 8), D = Math.PI / 180;
// shared: atoms as [symbol, joined to, direction in degrees, pairs shared]; ionic: [metal, how many, other, how many]
export const DOTS = {
  H2: { name: 'Hydrogen', at: [['H'], ['H', 0, 0, 1]] }, Cl2: { name: 'Chlorine', at: [['Cl'], ['Cl', 0, 0, 1]] }, HCl: { name: 'Hydrogen chloride', at: [['Cl'], ['H', 0, 180, 1]] }, O2: { name: 'Oxygen', at: [['O'], ['O', 0, 0, 2]] }, N2: { name: 'Nitrogen', at: [['N'], ['N', 0, 0, 3]] },
  H2O: { name: 'Water', at: [['O'], ['H', 0, 142, 1], ['H', 0, 38, 1]] }, NH3: { name: 'Ammonia', at: [['N'], ['H', 0, 180, 1], ['H', 0, 90, 1], ['H', 0, 0, 1]] }, CH4: { name: 'Methane', at: [['C'], ['H', 0, 180, 1], ['H', 0, 90, 1], ['H', 0, 0, 1], ['H', 0, -90, 1]] }, CO2: { name: 'Carbon dioxide', at: [['C'], ['O', 0, 180, 2], ['O', 0, 0, 2]] },
  C2H4: { name: 'Ethene', at: [['C'], ['C', 0, 0, 2], ['H', 0, 125, 1], ['H', 0, -125, 1], ['H', 1, 55, 1], ['H', 1, -55, 1]] }, C2H2: { name: 'Ethyne', at: [['C'], ['C', 0, 0, 3], ['H', 0, 180, 1], ['H', 1, 0, 1]] }, 'NH4^+': { name: 'Ammonium ion', gift: 4, at: [['N'], ['H', 0, 180, 1], ['H', 0, 90, 1], ['H', 0, 0, 1], ['H', 0, -90, 1]] },
  NaCl: { name: 'Sodium chloride', ions: ['Na', 1, 'Cl', 1] }, LiF: { name: 'Lithium fluoride', ions: ['Li', 1, 'F', 1] }, MgO: { name: 'Magnesium oxide', ions: ['Mg', 1, 'O', 1] }, CaO: { name: 'Calcium oxide', ions: ['Ca', 1, 'O', 1] }, MgCl2: { name: 'Magnesium chloride', ions: ['Mg', 1, 'Cl', 2] }, CaF2: { name: 'Calcium fluoride', ions: ['Ca', 1, 'F', 2] }, Na2O: { name: 'Sodium oxide', ions: ['Na', 2, 'O', 1] }, K2S: { name: 'Potassium sulfide', ions: ['K', 2, 'S', 1] },
};
const word = ['no', 'one', 'two', 'three', 'four', 'five', 'six'], s = (k) => (k === 1 ? '' : 's');
// electrons of each atom: shared with others, and in pairs of its own
export function count(d) {
  return d.at.map(([e], i) => { const b = d.at.map((a, j) => [a, j]).filter(([a, j]) => j && (j === i || a[1] === i)), gift = d.gift && b.some(([, j]) => j === d.gift), shared = b.reduce((t, [a]) => t + a[3], 0), own = d.gift === i ? 0 : OUTER[e], mine = shared - (gift ? 1 : 0) + (gift && i === 0 ? 2 : 0); return { e, own, shared, lone: d.gift === i ? 0 : (own - mine) / 2, total: shared * 2 + (d.gift === i ? 0 : own - mine), gift }; });
}
const per = (list) => [...new Map(list.map((q) => [q.join('|'), q])).values()];
export function steps(k) {
  const d = DOTS[k];
  if (d.ions) {
    const [m, a, x, b] = d.ions, lose = OUTER[m], gain = 8 - OUTER[x], c = (v, g) => pretty(`^${v > 1 ? v : ''}${g}`), nm = (e) => BY_SYMBOL.get(e).name.toLowerCase();
    return [['Outer electrons', `${m} has ${lose},  ${x} has ${OUTER[x]}`], ['To get a full outer shell', `${a > 1 ? `each ${m}` : m} loses ${lose},  ${b > 1 ? `each ${x}` : x} gains ${gain}`], ['The electrons move across', `${a * lose} electron${s(a * lose)} from ${nm(m)} to ${nm(x)}`], ['Now they are ions', `${a > 1 ? `${a} ` : ''}${m}${c(lose, '+')}  and  ${b > 1 ? `${b} ` : ''}${x}${c(gain, '-')}`], ['Ionic bond', `opposite charges attract: ${pretty(k)}`]];
  }
  const c = count(d), kinds = per(c.map((q) => [q.e, q.own])).map(([e, o]) => (o ? `${e} has ${o}` : `${e}⁺ has none`)), bonds = d.at.slice(1), pairs = bonds.reduce((t, b) => t + b[3], 0), lone = c.reduce((t, q) => t + q.lone, 0), names = { 1: 'single', 2: 'double', 3: 'triple' };
  const need = per(c.filter((q) => q.own).map((q) => [q.e, full(q.e) - q.own])).map(([e, q]) => `${e} needs ${q}`), kind = [3, 2, 1].map((o) => [o, bonds.filter((b) => b[3] === o).length]).filter((q) => q[1]).map(([o, q]) => `${word[q]} ${names[o]} bond${s(q)}`).join(', ');
  return [['Outer electrons', kinds.join(',  ')], ['To get a full outer shell', d.gift ? 'N shares with three H, and has a pair left over' : need.join(',  ')], [d.gift ? 'N shares its pair with H⁺' : 'They share', `${word[pairs]} shared pair${s(pairs)}: ${kind}`], ['Check every shell', per(c.map((q) => [q.e, q.total])).map(([e, t]) => `${e} has ${t}`).join(',  ')], [d.gift ? 'Coordinate bond' : 'Covalent bonds', d.gift ? 'both electrons came from N; the charge is 1+' : `${pretty(k)} with ${lone ? `${lone} lone pair${s(lone)}` : 'no lone pairs'}`]];
}

const RA = (e) => (e === 'H' ? 33 : 46), CROSS = ORANGE;
function electron(c, x, y, cross, ring) { if (cross) { line(c, [[x - 4.6, y - 4.6], [x + 4.6, y + 4.6]], CROSS, 2.6); line(c, [[x - 4.6, y + 4.6], [x + 4.6, y - 4.6]], CROSS, 2.6); } else dot(c, x, y, 5, BLUE); if (ring) { c.beginPath(); c.arc(x, y, 9.5, 0, 7); c.strokeStyle = GREEN; c.lineWidth = 1.6; c.stroke(); } }
const shell = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.strokeStyle = '#8a919b'; c.lineWidth = 1.7; c.stroke(); };
function fit(c, box, fn) { const [x0, y0, x1, y1] = box, k = Math.min(1.25, 500 / (x1 - x0), 196 / (y1 - y0)); c.save(); c.translate(280, 128); c.scale(k, k); c.translate(-(x0 + x1) / 2, -(y0 + y1) / 2); fn(); c.restore(); }

function covalent(c, d, at) {
  const joined = at >= 3, pos = [[0, 0]], N = count(d), mark = d.at.map((a, i) => (i ? null : false)); // the first atom has dots
  d.at.forEach(([e, p, deg, o], i) => { if (!i) return; const L = RA(e) + RA(d.at[p][0]) + (joined ? -(o === 3 ? 34 : o === 2 ? 28 : 21) : 22); pos[i] = [pos[p][0] + L * Math.cos(deg * D), pos[p][1] + L * Math.sin(deg * D)]; mark[i] = !mark[p]; });
  const b = [Math.min(...pos.map((q, i) => q[0] - RA(d.at[i][0]))), Math.min(...pos.map((q, i) => q[1] - RA(d.at[i][0]))), Math.max(...pos.map((q, i) => q[0] + RA(d.at[i][0]))), Math.max(...pos.map((q, i) => q[1] + RA(d.at[i][0])))].map((v, i) => v + (i < 2 ? -8 : 8));
  fit(c, b, () => {
    pos.forEach(([x, y], i) => { shell(c, x, y, RA(d.at[i][0])); text(c, d.at[i][0] + (d.gift === i && !joined ? '⁺' : ''), ...(joined && d.at[i][0] === 'H' && i ? [x + 9 * Math.cos(d.at[i][2] * D), y + 9 * Math.sin(d.at[i][2] * D)] : [x, y]), { size: d.at[i][0] === 'H' ? 19 : 23, bold: true, align: 'center' }); });
    d.at.forEach(([e, p, deg, o], i) => {
      if (!i) return;
      const a = deg * D, u = [Math.cos(a), Math.sin(a)], w = [-u[1], u[0]], rp = RA(d.at[p][0]), re = RA(e), gift = d.gift === i, P = pos[p], Q = pos[i];
      if (joined) { const g = o === 1 ? 14 : 12.5, m = 2 * o, L = Math.hypot(Q[0] - P[0], Q[1] - P[1]), mid = (L + (rp * rp - re * re) / L) / 2; for (let k = 0; k < m; k++) { const h = (k - (m - 1) / 2) * g; electron(c, P[0] + u[0] * mid + w[0] * h, P[1] + u[1] * mid + w[1] * h, gift ? mark[p] : (k % 2 ? mark[i] : mark[p]), false); } } else for (let k = 0; k < o; k++) { const h = (k - (o - 1) / 2) * 15; if (gift) for (const q of [-7, 7]) electron(c, P[0] + u[0] * rp + w[0] * q, P[1] + u[1] * rp + w[1] * q, mark[p]); else { electron(c, P[0] + u[0] * Math.sqrt(rp * rp - h * h) + w[0] * h, P[1] + u[1] * Math.sqrt(rp * rp - h * h) + w[1] * h, mark[p]); electron(c, Q[0] - u[0] * Math.sqrt(re * re - h * h) + w[0] * h, Q[1] - u[1] * Math.sqrt(re * re - h * h) + w[1] * h, mark[i]); } }
    });
    N.forEach((q, i) => { if (!q.lone) return; const have = d.at.flatMap(([, p, deg], j) => (!j ? [] : j === i ? [(deg + 180) * D] : p === i ? [deg * D] : [])); for (const a of spread(have, q.lone)) for (const t of [-9.5, 9.5]) { const r = RA(q.e), z = a + t / r; electron(c, pos[i][0] + r * Math.cos(z), pos[i][1] + r * Math.sin(z), mark[i]); } });
  });
  if (d.gift && joined) bracket(c, 280 - 122, 26, 280 + 122, 230, '+');
}
function bracket(c, x0, y0, x1, y1, q) { line(c, [[x0 + 9, y0], [x0, y0], [x0, y1], [x0 + 9, y1]], INK, 2.2); line(c, [[x1 - 9, y0], [x1, y0], [x1, y1], [x1 - 9, y1]], INK, 2.2); text(c, q, x1 + 6, y0 + 6, { size: 21, bold: true }); }
// eight places round a shell, filled singly first and then in pairs
const place = (n) => { const o = []; for (let k = 0; k < n; k++) o.push([k % 4, k >= 4]); return o.map(([d, second]) => { const pair = n > 4 + d; return -Math.PI / 2 + d * (Math.PI / 2) + (pair ? (second ? 1 : -1) * 0.21 : 0); }); };
function ionic(c, d, at) {
  const [m, a, x, b] = d.ions, row = a === 2 ? [m, x, m] : b === 2 ? [x, m, x] : [m, x], G = 186, X = (i) => 280 + (i - (row.length - 1) / 2) * G, y = 128, lose = OUTER[m], gain = 8 - OUTER[x], done = at >= 4, moving = at === 3;
  row.forEach((e, i) => {
    const metal = e === m, cx = X(i), own = OUTER[e];
    shell(c, cx, y, 50); text(c, e, cx, y, { size: 25, bold: true, align: 'center' });
    if (metal) { if (!done) place(own).forEach((t) => electron(c, cx + 50 * Math.cos(t), y + 50 * Math.sin(t), false, moving)); } else { const l = place(done ? 8 : own), old = done ? [0, 1, 2, 3, 4, 5, 6, 7].filter((k) => k < own) : null; l.forEach((t, k) => electron(c, cx + 50 * Math.cos(t), y + 50 * Math.sin(t), done ? old.includes(k) : true)); }
    if (done) bracket(c, cx - 61, y - 62, cx + 61, y + 62, (metal ? lose : gain) > 1 ? `${metal ? lose : gain}${metal ? '+' : '−'}` : metal ? '+' : '−');
  });
  if (moving) for (let i = 0; i < row.length - 1; i++) { const right = row[i] === m, k = a === 2 || b === 2 ? 1 : lose; for (let j = 0; j < k; j++) { const h = 72 + j * 14, p = X(i) + 24, q = X(i + 1) - 24, y0 = y - (row.length > 2 && !right ? h : h); c.beginPath(); c.moveTo(p, y0 + 18); c.quadraticCurveTo((p + q) / 2, y0 - 26, q, y0 + 18); c.strokeStyle = GREEN; c.lineWidth = 2; c.stroke(); const e = right ? [q, y0 + 18, 0.75] : [p, y0 + 18, Math.PI - 0.75]; arrow(c, e[0] - 9 * Math.cos(e[2]), e[1] - 9 * Math.sin(e[2]), e[0], e[1], GREEN, 2, 9); } }
  if (done) text(c, 'Only the outer shell is drawn. The metal’s outer shell is now empty.', 280, 232, { size: 12, color: SOFT, align: 'center' });
}
const names = Object.fromEntries(Object.entries(DOTS).map(([k, d]) => [k, `${pretty(k)}  ${d.name}`]));
const sheet = stepSheet({
  kit: 'chemistry', label: 'Dot and cross diagram', hint: 'Sharing or giving electrons, one step at a time', H: 506, TOP: 246, params: { m: 'H2O', key: true }, tip: 'How many outer electrons does each atom have? Press Next step.',
  controls: () => [select('m', 'Shows', names), check('key', 'Say whose electrons are whose')], lines: (p) => steps(p.m in DOTS ? p.m : 'H2O'),
  top(c, p, live, at) {
    const d = DOTS[p.m] || DOTS.H2O; text(c, `${d.name}`, 16, 22, { size: 17, bold: true, color: BLUE });
    if (d.ions) ionic(c, d, at); else covalent(c, d, at);
    if (p.key) { const [e, o] = d.ions ? [d.ions[0], d.ions[2]] : [d.at[0][0], d.at[1][0]], same = e === o; if (d.at?.length > 2 && same) text(c, 'Dots and crosses: from two different atoms', 544, 22, { size: 12, color: SOFT, align: 'right' }); else { electron(c, 470, 20, false); text(c, same ? 'first atom' : e, 482, 20, { size: 12, color: SOFT }); electron(c, 470, 38, true); text(c, same ? 'the other' : o, 482, 38, { size: 12, color: SOFT }); } }
  },
});
const draw = sheet.draw; sheet.draw = (c, p, t, live, r) => { if (r.m !== p.m) { if (r.m !== undefined) r.n = 0; r.m = p.m; } draw(c, p, t, live, r); }; // another molecule starts from the beginning
export const BONDS = { dotcross: sheet };
