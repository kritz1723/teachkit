// Organic structures from their names: 'butan-2-ol', '2,2-dimethylpropane', 'ethyl ethanoate', 'aspirin'.
//   build(name) -> { atoms, bonds, note? }   Pure. Errors carry words for the teacher.
import { BOND, ring, spread, near, over } from './mol.js';
const STEMS = ['meth', 'eth', 'prop', 'but', 'pent', 'hex', 'hept', 'oct', 'non', 'dec'], MANY = { di: 2, tri: 3, tetra: 4, penta: 5, hexa: 6 };
// a group: [symbol, order of the bond to it, what hangs on it, charge]
const O2 = ['O', 2], OH = ['O', 1], alkyl = (n) => ['C', 1, n > 1 ? [alkyl(n - 1)] : []], C = alkyl(1), acid = ['C', 1, [O2, OH]];
const GROUPS = {
  ...Object.fromEntries(STEMS.map((s, i) => [s + 'yl', alkyl(i + 1)])), isopropyl: ['C', 1, [C, C]], 'tert-butyl': ['C', 1, [C, C, C]], ethenyl: ['C', 1, [['C', 2]]], phenyl: ['ring', 1],
  fluoro: ['F', 1], chloro: ['Cl', 1], bromo: ['Br', 1], iodo: ['I', 1], hydroxy: OH, oxo: O2, amino: ['N', 1], nitro: ['N', 1, [O2, ['O', 1, [], -1]], 1], methoxy: ['O', 1, [C]], ethoxy: ['O', 1, [alkyl(2)]], acetoxy: ['O', 1, [['C', 1, [O2, C]]]], cyano: ['C', 1, [['N', 3]]],
};
const RINGS = { phenol: OH, aniline: ['N', 1], toluene: C, 'benzoic acid': acid, benzaldehyde: ['C', 1, [O2]] };
export const COMMON = {
  'acetic acid': 'ethanoic acid', 'formic acid': 'methanoic acid', acetone: 'propanone', acetaldehyde: 'ethanal', formaldehyde: 'methanal', chloroform: 'trichloromethane', acetylene: 'ethyne', ethylene: 'ethene', isobutane: '2-methylpropane', isopentane: '2-methylbutane', neopentane: '2,2-dimethylpropane',
  glycerol: 'propane-1,2,3-triol', 'ethylene glycol': 'ethane-1,2-diol', 'lactic acid': '2-hydroxypropanoic acid', 'oxalic acid': 'ethanedioic acid', glycine: 'aminoethanoic acid', alanine: '2-aminopropanoic acid', acetamide: 'ethanamide', isoprene: '2-methylbuta-1,3-diene', styrene: 'ethenylbenzene', 'vinyl chloride': 'chloroethene',
  tnt: '2-methyl-1,3,5-trinitrobenzene', 'salicylic acid': '2-hydroxybenzoic acid', aspirin: '2-acetoxybenzoic acid', 'o-xylene': '1,2-dimethylbenzene', 'm-xylene': '1,3-dimethylbenzene', 'p-xylene': '1,4-dimethylbenzene', 'diethyl ether': 'ethoxyethane', 'dimethyl ether': 'methoxymethane', 'isopropyl alcohol': 'propan-2-ol', isopropanol: 'propan-2-ol', 'carbon tetrachloride': 'tetrachloromethane', acetonitrile: 'ethanenitrile',
};
const nums = (t) => (t ? t.split(',').map(Number) : null), fail = (t) => { throw new Error(t); };

// the name -> { n, cyclo, benzene, bonds: { at: order }, subs: [[carbon, group]] }
export function read(text) {
  let s = String(text || '').trim().toLowerCase().replace(/[‐-―−]/g, '-').replace(/\s*,\s*/g, ',').replace(/\s*-\s*/g, '-').replace(/\s+/g, ' ');
  if (!s) fail('Type a name, for example butan-2-ol.');
  let side = ''; const z = /^\(?(cis|trans|z|e)\)?-(?=.)/.exec(s); if (z) { side = { z: 'cis', e: 'trans' }[z[1]] || z[1]; s = s.slice(z[0].length); }
  s = COMMON[s] || s; s = s.replace(/acetate$/, 'ethanoate').replace(/formate$/, 'methanoate').replace(/^(\w+)yl alcohol$/, '$1anol').replace(/^(meth|eth)ylamine$/, '$1anamine');
  const lost = () => fail(`I could not read “${String(text).trim()}”. Try a name like 2-methylpropane, but-2-ene or propan-1-ol.`);
  let ester = null; const e = /^(.+yl) (.+)oate$/.exec(s);
  if (e) { ester = GROUPS[e[1]] || lost(); s = e[2] + 'oic acid'; }
  const pre = []; let m; const names = Object.keys(GROUPS).sort((a, b) => b.length - a.length).join('|'), re = new RegExp(`^(?:([\\d,]+)-)?(di|tri|tetra|penta|hexa)?(${names})-?`);
  // 'ethanol' starts with no group; 'ethylbenzene' does
  while ((m = re.exec(s))) { pre.push([nums(m[1]), MANY[m[2]] || 1, GROUPS[m[3]], m[3]]); s = s.slice(m[0].length); }
  let lead = null; if ((m = /^([\d,]+)-(?=[a-z])/.exec(s))) { lead = nums(m[1]); s = s.slice(m[0].length); } // the older way: 2-butanol
  const r = { n: 6, cyclo: true, benzene: true, bonds: {}, subs: [], note: '', side }; let first = null; // carbon 1 is taken by the main group
  if (s in RINGS) { r.subs.push([1, RINGS[s]]); first = 1; } else if (s !== 'benzene') {
    m = new RegExp(`^(cyclo)?(${STEMS.join('|')})(.*)$`).exec(s) || lost(); let t = m[3]; const n = STEMS.indexOf(m[2]) + 1; Object.assign(r, { n, cyclo: !!m[1], benzene: false }); if (r.cyclo && n < 3) lost();
    let many = 0;
    const link = (at, k, order, what) => { const l = at || (n < 4 || (r.cyclo && k === 1) ? [1] : what === 'only' ? null : lead) || fail(`Say where the ${order === 2 ? 'double' : 'triple'} bond is, for example ${STEMS[n - 1]}-1-${order === 2 ? 'ene' : 'yne'}.`); if (at === null && l === lead) lead = null; if (l.length !== k) fail(`There should be ${k} number${k > 1 ? 's' : ''} for the ${order === 2 ? 'double' : 'triple'} bond${k > 1 ? 's' : ''}.`); for (const q of l) { if (q < 1 || q > (r.cyclo ? n : n - 1)) fail(`There is no bond ${q} in a chain of ${n}.`); r.bonds[q] = order; } many++; };
    if (/^an(?=e|o|a|-|d|t)/.test(t)) t = t.slice(2); else {
      if ((m = /^a?(?:-([\d,]+)-)?(di|tri)?en/.exec(t))) { t = t.slice(m[0].length); link(nums(m[1]), MANY[m[2]] || 1, 2); }
      if ((m = /^a?(?:-([\d,]+)-)?(di|tri)?yn/.exec(t))) { t = t.slice(m[0].length); link(nums(m[1]), MANY[m[2]] || 1, 3); }
      if (!many) lost();
    }
    if (t !== 'e' && t !== '') {
      m = /^e?(?:-([\d,]+)-)?(di|tri)?(ol|al|one|oic acid|amine|amide|nitrile)$/.exec(t) || lost(); const k = MANY[m[2]] || 1, w = m[3], g = { ol: [OH], al: [O2], one: [O2], 'oic acid': [O2, ester ? ['O', 1, [ester]] : OH], amine: [['N', 1]], amide: [O2, ['N', 1]], nitrile: [['N', 3]] }[w];
      const end = ['al', 'oic acid', 'amide', 'nitrile'].includes(w); let l = nums(m[1]) || (end ? null : lead);
      if (end) { if (r.cyclo) lost(); if (k > 2 || (k === 2 && n < 2)) lost(); l = k === 2 ? [1, n] : [1]; first = 1; } else if (!l) {
        if (w === 'one') l = n === 3 || n === 4 || r.cyclo ? [r.cyclo ? 1 : 2] : null; else if (k === 1 && (n < 3 || r.cyclo)) l = [1];
        l ||= fail(`Say which carbon: for example ${STEMS[n - 1]}an-${w === 'one' ? 2 : 1}-${w}.`);
      }
      if (l.length !== k) fail(`There should be ${k} number${k > 1 ? 's' : ''} before “${m[2] || ''}${w}”.`); if (!end && l === lead) lead = null;
      for (const q of l) for (const x of g) r.subs.push([q, x]); if (!end && !nums(m[1])) first = l[0];
    } else if (t === '') lost();
  }
  if (ester && s !== 'benzoic acid' && !r.subs.length) lost(); if (ester && s === 'benzoic acid') r.subs = [[1, ['C', 1, [O2, ['O', 1, [ester]]]]]];
  if (lead) lost();
  if (side && (r.cyclo || !Object.entries(r.bonds).some(([q, o]) => o === 2 && q > 1 && q < r.n - 1))) fail('cis and trans need a double bond inside the chain, for example cis-but-2-ene.');
  for (const [at, k, g, name] of pre) {
    let l = at;
    if (!l) { l = r.n === 1 ? Array(k).fill(1) : r.n === 2 && first ? Array(k).fill(2) : k === 1 && (r.n === 2 || (r.cyclo && !first)) ? [1] : k === 1 && name === 'methyl' && (r.n === 3 || r.n === 4) && !first && !Object.keys(r.bonds).length ? [2] : k === 2 && name === 'methyl' && r.n === 3 ? [2, 2] : fail(`Say which carbon the ${name} is on, for example 2-${name}…`); }
    if (l.length !== k) { const word = Object.keys(MANY).find((q) => MANY[q] === l.length); fail(l.length > k && word ? `For ${l.length} of them, write ${l.join(',')}-${word}${name}.` : `“${name}” is there ${k} times, so it needs ${k} numbers.`); }
    const size = STEMS.indexOf(name.replace(/yl$/, '')) + 1;
    for (const q of l) { if (q < 1 || q > r.n) fail(`There is no carbon ${q}: the ${r.cyclo ? 'ring' : 'chain'} has ${r.n}.`); if (size && !r.cyclo && !first && (size >= q || size > r.n - q)) r.note = 'Drawn as typed, but the longest chain is longer than this name says.'; r.subs.push([q, g]); }
  }
  return r;
}

const B = (x, y, a) => [x + BOND * Math.cos(a), y + BOND * Math.sin(a)], r1 = (v) => Math.round(v * 10) / 10;
export function build(text) {
  const r = read(text), m = { atoms: [], bonds: [] }, ang = (i, j) => Math.atan2(m.atoms[j][2] - m.atoms[i][2], m.atoms[j][1] - m.atoms[i][1]);
  if (r.cyclo) { const g = ring(r.n, r.benzene); m.atoms = g.atoms.map((a) => a.slice()); m.bonds = g.bonds.map(([i, j, k]) => [i, j, r.bonds[i + 1] || k]); } else {
    let x = 0, y = 0, dir = -Math.PI / 6, turn = 1; const at = (i) => r.bonds[i] || 1; m.atoms.push(['C', 0, 0]);
    for (let i = 1; i < r.n; i++) { [x, y] = B(x, y, dir); m.atoms.push(['C', x, y]); m.bonds.push([i - 1, i, at(i)]); const straight = at(i) === 3 || at(i + 1) === 3 || (at(i) === 2 && at(i + 1) === 2 && i + 1 < r.n) || i === r.n - 1; if (!straight) { dir += (turn * Math.PI) / 3; if (!(r.side === 'cis' && at(i + 1) === 2)) turn = -turn; } }
  }
  function hang(i, list) { // put groups round atom i, then what hangs on them
    const [, x, y] = m.atoms[i], have = near(m, i).map((j) => ang(i, j)), sp = m.bonds.some((b) => (b[0] === i || b[1] === i) && b[2] === 3) || list.some((g) => g[1] === 3) || (m.bonds.some((b) => (b[0] === i || b[1] === i) && b[2] === 2) && list.some((g) => g[1] === 2) && have.length === 1 && list.length === 1);
    let as = spread(have, list.length);
    if (have.length === 1 && list.length === 1 && !sp) { const [p, q] = [have[0] + (Math.PI * 2) / 3, have[0] - (Math.PI * 2) / 3], mid = [1, 2].map((k) => m.atoms.reduce((t, a) => t + a[k], 0) / m.atoms.length), room = (a) => { const [u, v] = B(x, y, a); return Math.min(2 * BOND, ...m.atoms.map((z, k) => (k === i ? 999 : Math.hypot(z[1] - u, z[2] - v)))) + 0.5 * Math.hypot(u - mid[0], v - mid[1]); }; // into free space, stretched out
      as = [room(q) > room(p) + 0.5 ? q : p]; }
    if (!have.length && list.length === 1) as = [-Math.PI / 6]; if (!have.length && list.length === 2) as = [-Math.PI / 6, (-5 * Math.PI) / 6];
    const made = list.map((g, k) => {
      const a = as[k];
      if (g[0] === 'ring') { const R = ring(6, true), [cx, cy] = [x + 2 * BOND * Math.cos(a), y + 2 * BOND * Math.sin(a)], n0 = m.atoms.length, t = a + Math.PI; R.atoms.forEach((_, q) => m.atoms.push(['C', cx + BOND * Math.cos(t + (q * Math.PI) / 3), cy + BOND * Math.sin(t + (q * Math.PI) / 3)])); R.bonds.forEach(([p, q, o]) => m.bonds.push([n0 + p, n0 + q, o])); m.bonds.push([i, n0, 1]); return null; }
      m.atoms.push([g[0], ...B(x, y, a), ...(g[3] ? [g[3]] : [])]); m.bonds.push([i, m.atoms.length - 1, g[1]]); return [m.atoms.length - 1, g[2] || []];
    });
    for (const q of made) if (q?.[1].length) hang(...q);
  }
  const by = new Map(); for (const [q, g] of r.subs) by.set(q, [...(by.get(q) || []), g]);
  for (const [q, l] of by) hang(q - 1, l);
  const bad = over(m)[0]; if (bad !== undefined) fail(bad < r.n ? `Carbon ${bad + 1} would have more than 4 bonds.` : 'One atom would have too many bonds.');
  const xs = m.atoms.map((a) => a[1]), ys = m.atoms.map((a) => a[2]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  m.atoms.forEach((a) => { a[1] = r1(a[1] - cx); a[2] = r1(a[2] - cy); });
  return { atoms: m.atoms, bonds: m.bonds, note: r.note };
}
// longer bonds, so every hydrogen has room
export const roomy = (m) => ({ atoms: m.atoms.map(([e, x, y, ...q]) => [e, r1(x * 1.75), r1(y * 1.75), ...q]), bonds: m.bonds });
