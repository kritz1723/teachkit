// Molecules as atoms and bonds. Pure, runnable under node --test.
//   { atoms: [[symbol, x, y, charge?]], bonds: [[i, j, order]] }   one bond is BOND units long
import { BY_SYMBOL } from './elements.js';
export const BOND = 46, HB = 36;
// how many bonds an atom usually makes; more than one number = any of them
export const VALENCE = { H: [1], C: [4], N: [3], O: [2], F: [1], Cl: [1], Br: [1], I: [1], S: [2, 4, 6], P: [3, 5], Si: [4], B: [3] };
const TAU = Math.PI * 2, r1 = (v) => Math.round(v * 10) / 10;

export const used = (m, i) => m.bonds.reduce((a, b) => a + (b[0] === i || b[1] === i ? b[2] : 0), 0);
export const chargeOf = (m) => m.atoms.reduce((a, q) => a + (q[3] || 0), 0);
export const sign = (q) => (q ? `${Math.abs(q) > 1 ? Math.abs(q) : ''}${q > 0 ? '+' : '−'}` : '');
// a charge changes how many: N+ makes 4 like carbon, O- makes 1 like fluorine
export function valence(e, q = 0) {
  const v = VALENCE[e]; if (!v || !q) return v;
  return v.map((n) => (e === 'H' ? 0 : e === 'C' || e === 'Si' ? 4 - Math.abs(q) : e === 'B' ? 3 - q : n + q)).filter((n) => n >= 0);
}
const most = (v) => (v.length ? v[v.length - 1] : 0);
export const over = (m) => m.atoms.map((_, i) => i).filter((i) => { const [e, , , q] = m.atoms[i], v = valence(e, q); return v && used(m, i) > most(v); });
export function warning(m) {
  const i = over(m)[0]; if (i === undefined) return '';
  const [e, , , q] = m.atoms[i], v = valence(e, q), name = BY_SYMBOL.get(e).name, more = !q && ['N', 'O', 'S', 'P'].includes(e) ? ' For an ion, tap it with +.' : '';
  return `${name}${q ? ` with charge ${sign(q)}` : ''} usually makes ${v.length > 1 ? `${v.slice(0, -1).join(', ')} or ${most(v)}` : most(v)} bond${v.length === 1 && v[0] === 1 ? '' : 's'}; one here has ${used(m, i)}.${more}`;
}
// written the usual way: carbon first, then hydrogen; without carbon, NH3 and H2O, SO4 and HNO3
const ORDER = ['B', 'Si', 'P', 'N', 'H', 'S', 'I', 'Br', 'Cl', 'O', 'F'];
export function formula(m) {
  const n = {}; for (const [e] of m.atoms) n[e] = (n[e] || 0) + 1;
  const k = Object.keys(n), rank = (e) => (ORDER.includes(e) ? ORDER.indexOf(e) : -1), q = chargeOf(m);
  let order;
  if (n.C && !(n.C === 1 && n.O === 3 && k.length <= 3)) order = ['C', ...(n.H ? ['H'] : []), ...k.filter((e) => e !== 'C' && e !== 'H').sort()];
  else if (n.C) order = ['H', 'C', 'O'].filter((e) => n[e]);
  else if (n.O === 1 && n.H === 1 && k.length === 2) order = ['O', 'H'];
  else { order = k.sort((a, b) => rank(a) - rank(b)); if (n.H && n.O && k.length > 2) order = ['H', ...order.filter((e) => e !== 'H')]; }
  return order.map((e) => e + (n[e] > 1 ? n[e] : '')).join('') + (q ? `^${sign(q).replace('−', '-')}` : '');
}
export const near = (m, i) => m.bonds.flatMap((b) => (b[0] === i ? [b[1]] : b[1] === i ? [b[0]] : []));
// hydrogens an atom still has room for
export function missing(m, i) { const [e, , , q] = m.atoms[i], v = valence(e, q), have = used(m, i); return !v || e === 'H' ? 0 : (v.find((n) => n >= have) ?? have) - have; }
export const whole = (m) => formula(fillH(m));
// k directions round an atom, away from the ones already there
export function spread(angs, k) {
  if (!angs.length) return Array.from({ length: k }, (_, q) => -Math.PI / 2 + (TAU * q) / k);
  const all = angs.slice(), out = [];
  const gaps = () => { const s = all.map((a) => ((a % TAU) + TAU) % TAU).sort((a, b) => a - b); return s.map((a, q) => [(q + 1 < s.length ? s[q + 1] : s[0] + TAU) - a, a]).sort((a, b) => (Math.abs(a[0] - b[0]) < 1e-6 ? a[1] - b[1] : b[0] - a[0])); };
  const g = gaps(); if (g.length === 1 || g[0][0] > g[1][0] * 1.5) return Array.from({ length: k }, (_, q) => g[0][1] + (g[0][0] * (q + 1)) / (k + 1));
  while (k--) { const [w, a] = gaps()[0]; all.push(a + w / 2); out.push(a + w / 2); }
  return out;
}
// add the missing hydrogens
export function fillH(m) {
  const atoms = m.atoms.map((a) => a.slice()), bonds = m.bonds.map((b) => b.slice());
  m.atoms.forEach(([e, x, y, q], i) => {
    const k = missing(m, i); if (!k) return;
    const angs = near(m, i).map((j) => Math.atan2(m.atoms[j][2] - y, m.atoms[j][1] - x)), bent = (e === 'O' || e === 'S') && !q, put = (a) => { atoms.push(['H', r1(x + HB * Math.cos(a)), r1(y + HB * Math.sin(a))]); bonds.push([i, atoms.length - 1, 1]); };
    if (!angs.length && bent && k === 2) { const st = (104.5 * Math.PI) / 180; put(Math.PI / 2 - st / 2); put(Math.PI / 2 + st / 2); return; }
    if (angs.length === 1 && k === 1 && (bent || e === 'N')) { put(angs[0] + (Math.cos(angs[0]) > 0 ? -1 : 1) * (Math.PI * 0.62)); return; }
    spread(angs, k).forEach(put);
  });
  return { atoms, bonds };
}
export function removeAtoms(m, gone) {
  const map = new Map(); let n = 0; m.atoms.forEach((_, i) => { if (!gone.has(i)) map.set(i, n++); });
  return { atoms: m.atoms.filter((_, i) => !gone.has(i)), bonds: m.bonds.filter((b) => map.has(b[0]) && map.has(b[1])).map((b) => [map.get(b[0]), map.get(b[1]), b[2]]) };
}
export const stripH = (m) => removeAtoms(m, new Set(m.atoms.flatMap(([e], i) => (e === 'H' && near(m, i).some((j) => m.atoms[j][0] !== 'H') ? [i] : []))));
export function join(m, i, j) { // a new bond, or one stronger
  if (i === j) return m;
  const at = m.bonds.findIndex((b) => (b[0] === i && b[1] === j) || (b[0] === j && b[1] === i));
  return { atoms: m.atoms, bonds: at < 0 ? [...m.bonds, [i, j, 1]] : m.bonds.map((b, q) => (q === at ? [b[0], b[1], (b[2] % 3) + 1] : b)) };
}

const chain = (els, orders = []) => ({ atoms: els.map((e, i) => [e, i * BOND, 0]), bonds: els.slice(1).map((_, i) => [i, i + 1, orders[i] || 1]) });
export const ring = (n, alt) => { const R = BOND / (2 * Math.sin(Math.PI / n)); return { atoms: Array.from({ length: n }, (_, i) => ['C', r1(R * Math.sin((TAU * i) / n)), r1(-R * Math.cos((TAU * i) / n))]), bonds: Array.from({ length: n }, (_, i) => [i, (i + 1) % n, alt && i % 2 === 0 ? 2 : 1]) }; };
const branch = (m, i, e, deg, order = 1) => { const [, x, y] = m.atoms[i], a = (deg * Math.PI) / 180; return { atoms: [...m.atoms, [e, r1(x + BOND * Math.cos(a)), r1(y + BOND * Math.sin(a))]], bonds: [...m.bonds, [i, m.atoms.length, order]] }; };
const y3 = (a, b) => branch(branch({ atoms: a, bonds: b }, a.length - 1, 'O', -60, 2), a.length - 1, 'O', 60);
const star = (e, arms) => arms.reduce((m, [o, deg, order]) => branch(m, 0, o, deg, order), { atoms: [[e, 0, 0]], bonds: [] }), ion = (m, q) => ({ atoms: m.atoms.map((a, i) => (q[i] ? [a[0], a[1], a[2], q[i]] : a)), bonds: m.bonds });
// id: [label, make, how it is shown]
export const READY = {
  water: ['Water', () => fillH(chain(['O']))], co2: ['Carbon dioxide', () => chain(['O', 'C', 'O'], [2, 2])], ammonia: ['Ammonia', () => fillH(chain(['N']))], methane: ['Methane', () => fillH(chain(['C']))],
  ethane: ['Ethane', () => fillH(chain(['C', 'C']))], ethene: ['Ethene', () => { let m = chain(['C', 'C'], [2]); for (const [i, a] of [[0, 120], [0, 240], [1, 60], [1, 300]]) { m = branch(m, i, 'H', a); const h = m.atoms[m.atoms.length - 1], c = m.atoms[i]; h[1] = r1(c[1] + (h[1] - c[1]) * (HB / BOND)); h[2] = r1(c[2] + (h[2] - c[2]) * (HB / BOND)); } return m; }], ethyne: ['Ethyne', () => fillH(chain(['C', 'C'], [3]))],
  ethanol: ['Ethanol', () => fillH(chain(['C', 'C', 'O']))], acid: ['Ethanoic acid', () => fillH(y3([['C', 0, 0], ['C', BOND, 0]], [[0, 1, 1]]))], benzene: ['Benzene', () => fillH(ring(6, true))], hexane6: ['Cyclohexane', () => ring(6), 'lines'], pentane5: ['Cyclopentane', () => ring(5), 'lines'],
  ammonium: ['Ammonium ion', () => fillH(ion(chain(['N']), { 0: 1 }))], hydronium: ['Hydronium ion', () => fillH(ion(chain(['O']), { 0: 1 }))], hydroxide: ['Hydroxide ion', () => fillH(ion(chain(['O']), { 0: -1 }))],
  nitrate: ['Nitrate ion', () => ion(star('N', [['O', -90, 2], ['O', 30], ['O', 150]]), { 0: 1, 2: -1, 3: -1 })], carbonate: ['Carbonate ion', () => ion(star('C', [['O', -90, 2], ['O', 30], ['O', 150]]), { 2: -1, 3: -1 })], sulfate: ['Sulfate ion', () => ion(star('S', [['O', -90, 2], ['O', 90, 2], ['O', 0], ['O', 180]]), { 3: -1, 4: -1 })], ethanoate: ['Ethanoate ion', () => fillH(ion(y3([['C', 0, 0], ['C', BOND, 0]], [[0, 1, 1]]), { 3: -1 }))],
};
