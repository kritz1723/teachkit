// Molecules as atoms and bonds. Pure, runnable under node --test.
//   { atoms: [[symbol, x, y]], bonds: [[i, j, order]] }   one bond is BOND units long
import { BY_SYMBOL } from './elements.js';
export const BOND = 46, HB = 36;
// how many bonds an atom usually makes; more than one number = any of them
export const VALENCE = { H: [1], C: [4], N: [3], O: [2], F: [1], Cl: [1], Br: [1], I: [1], S: [2, 4, 6], P: [3, 5], Si: [4], B: [3] };
const TAU = Math.PI * 2, r1 = (v) => Math.round(v * 10) / 10;

export const used = (m, i) => m.bonds.reduce((a, b) => a + (b[0] === i || b[1] === i ? b[2] : 0), 0);
export const over = (m) => m.atoms.map((_, i) => i).filter((i) => { const v = VALENCE[m.atoms[i][0]]; return v && used(m, i) > v[v.length - 1]; });
export function warning(m) {
  const i = over(m)[0]; if (i === undefined) return '';
  const e = m.atoms[i][0], v = VALENCE[e], name = BY_SYMBOL.get(e).name;
  return `${name} usually makes ${v.length > 1 ? `${v.slice(0, -1).join(', ')} or ${v[v.length - 1]}` : v[0]} bond${v.length === 1 && v[0] === 1 ? '' : 's'}; one here has ${used(m, i)}.`;
}
export function formula(m) {
  const n = {}; for (const [e] of m.atoms) n[e] = (n[e] || 0) + 1;
  const rest = Object.keys(n).sort(), order = n.C ? ['C', ...(n.H ? ['H'] : []), ...rest.filter((e) => e !== 'C' && e !== 'H')] : [...rest.filter((e) => e === 'H'), ...rest.filter((e) => e !== 'H')];
  return order.map((e) => e + (n[e] > 1 ? n[e] : '')).join('');
}
const near = (m, i) => m.bonds.flatMap((b) => (b[0] === i ? [b[1]] : b[1] === i ? [b[0]] : []));
// add the missing hydrogens, each in the widest gap round its atom
export function fillH(m) {
  const atoms = m.atoms.map((a) => a.slice()), bonds = m.bonds.map((b) => b.slice());
  m.atoms.forEach(([e, x, y], i) => {
    const v = VALENCE[e], have = used(m, i); if (!v || e === 'H') return;
    let k = (v.find((q) => q >= have) ?? have) - have; if (!k) return;
    const angs = near(m, i).map((j) => Math.atan2(m.atoms[j][2] - y, m.atoms[j][1] - x)), bent = e === 'O' || e === 'S', put = (a) => { atoms.push(['H', r1(x + HB * Math.cos(a)), r1(y + HB * Math.sin(a))]); bonds.push([i, atoms.length - 1, 1]); angs.push(a); };
    if (!angs.length) { const step = bent && k === 2 ? (104.5 * Math.PI) / 180 : TAU / k, a0 = bent && k === 2 ? Math.PI / 2 - step / 2 : -Math.PI / 2; for (let q = 0; q < k; q++) put(a0 + step * q); return; }
    if (bent && k === 1 && angs.length === 1) { put(angs[0] + (Math.cos(angs[0]) > 0 ? -1 : 1) * (Math.PI * 0.62)); return; }
    while (k--) {
      const s = angs.map((a) => ((a % TAU) + TAU) % TAU).sort((a, b) => a - b); let best = 0, at = 0;
      s.forEach((a, q) => { const g = (q + 1 < s.length ? s[q + 1] : s[0] + TAU) - a; if (g > best + 1e-6) { best = g; at = a + g / 2; } });
      put(at);
    }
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
const ring = (n, alt) => { const R = BOND / (2 * Math.sin(Math.PI / n)); return { atoms: Array.from({ length: n }, (_, i) => ['C', r1(R * Math.sin((TAU * i) / n)), r1(-R * Math.cos((TAU * i) / n))]), bonds: Array.from({ length: n }, (_, i) => [i, (i + 1) % n, alt && i % 2 === 0 ? 2 : 1]) }; };
const branch = (m, i, e, deg, order = 1) => { const [, x, y] = m.atoms[i], a = (deg * Math.PI) / 180; return { atoms: [...m.atoms, [e, r1(x + BOND * Math.cos(a)), r1(y + BOND * Math.sin(a))]], bonds: [...m.bonds, [i, m.atoms.length, order]] }; };
const y3 = (a, b) => branch(branch({ atoms: a, bonds: b }, a.length - 1, 'O', -60, 2), a.length - 1, 'O', 60);
export const READY = {
  water: ['Water', () => fillH(chain(['O']))], co2: ['Carbon dioxide', () => chain(['O', 'C', 'O'], [2, 2])], ammonia: ['Ammonia', () => fillH(chain(['N']))], methane: ['Methane', () => fillH(chain(['C']))],
  ethane: ['Ethane', () => fillH(chain(['C', 'C']))], ethene: ['Ethene', () => { let m = chain(['C', 'C'], [2]); for (const [i, a] of [[0, 120], [0, 240], [1, 60], [1, 300]]) { m = branch(m, i, 'H', a); const h = m.atoms[m.atoms.length - 1], c = m.atoms[i]; h[1] = r1(c[1] + (h[1] - c[1]) * (HB / BOND)); h[2] = r1(c[2] + (h[2] - c[2]) * (HB / BOND)); } return m; }], ethyne: ['Ethyne', () => fillH(chain(['C', 'C'], [3]))],
  ethanol: ['Ethanol', () => fillH(chain(['C', 'C', 'O']))], acid: ['Ethanoic acid', () => fillH(y3([['C', 0, 0], ['C', BOND, 0]], [[0, 1, 1]]))], benzene: ['Benzene', () => fillH(ring(6, true))], hexane6: ['Cyclohexane ring', () => ring(6)], pentane5: ['Five-carbon ring', () => ring(5)],
};
