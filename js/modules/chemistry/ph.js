// pH during a titration, from the balance of charges (no shortcuts, so it is right at every point).
// Pure, runnable under node --test.   A monoprotic acid in the flask, a base from the burette, at 25 °C.
const KW = 1e-14;
export const PAIRS = { ss: ['Strong + strong', 'HCl', 'NaOH', 0, 0], ws: ['Weak acid', 'CH3COOH', 'NaOH', 1.8e-5, 0], sw: ['Weak base', 'HCl', 'NH3', 0, 1.8e-5] };
export function pH({ pair, ca, va, cb }, added) {
  const [, , , Ka, Kb] = PAIRS[pair], V = va + added, A = (ca * va) / V, B = (cb * added) / V;
  const f = (p) => { const h = 10 ** -p; return h + B * (Kb ? h / (h + KW / Kb) : 1) - KW / h - A * (Ka ? Ka / (Ka + h) : 1); };
  let lo = -2, hi = 16; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (f(m) > 0) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
export const endPoint = ({ ca, va, cb }) => (ca * va) / cb;
export const INDICATORS = { phph: ['Phenolphthalein', 8.2, 10, [240, 244, 250], [233, 70, 160]], mo: ['Methyl orange', 3.1, 4.4, [226, 60, 50], [248, 205, 60]], btb: ['Bromothymol blue', 6, 7.6, [245, 214, 70], [50, 110, 220]] };
export function colour(ind, p) { const [, a, b, c0, c1] = INDICATORS[ind], t = Math.min(1, Math.max(0, (p - a) / (b - a))); return `rgb(${c0.map((v, i) => Math.round(v + (c1[i] - v) * t)).join(', ')})`; }

// electrons shell by shell for the first 20 elements and their ions
export function fillShells(n) { const out = []; for (const room of [2, 8, 8, 2]) { if (n <= 0) break; out.push(Math.min(room, n)); n -= room; } return out; }
export const commonIon = (e) => ({ 1: 1, 2: 2, 13: e.sym === 'Al' ? 3 : 0, 15: -3, 16: -2, 17: -1 })[e.group] || 0;
