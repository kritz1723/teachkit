// The 118 elements: symbol, name, relative atomic mass (IUPAC values, rounded; for elements with no
// stable form, the mass number of a long-lived isotope). The rest is worked out. Pure.
const RAW = `H hydrogen 1.008,He helium 4.003,Li lithium 6.94,Be beryllium 9.012,B boron 10.81,C carbon 12.011,N nitrogen 14.007,O oxygen 15.999,F fluorine 18.998,
Ne neon 20.18,Na sodium 22.99,Mg magnesium 24.305,Al aluminium 26.982,Si silicon 28.085,P phosphorus 30.974,S sulfur 32.06,Cl chlorine 35.45,
Ar argon 39.95,K potassium 39.098,Ca calcium 40.078,Sc scandium 44.956,Ti titanium 47.867,V vanadium 50.941,Cr chromium 51.996,Mn manganese 54.938,
Fe iron 55.845,Co cobalt 58.933,Ni nickel 58.693,Cu copper 63.546,Zn zinc 65.38,Ga gallium 69.723,Ge germanium 72.63,As arsenic 74.922,
Se selenium 78.971,Br bromine 79.904,Kr krypton 83.798,Rb rubidium 85.468,Sr strontium 87.62,Y yttrium 88.906,Zr zirconium 91.224,Nb niobium 92.906,
Mo molybdenum 95.95,Tc technetium 98,Ru ruthenium 101.07,Rh rhodium 102.91,Pd palladium 106.42,Ag silver 107.87,Cd cadmium 112.41,In indium 114.82,
Sn tin 118.71,Sb antimony 121.76,Te tellurium 127.6,I iodine 126.9,Xe xenon 131.29,Cs caesium 132.91,Ba barium 137.33,La lanthanum 138.91,
Ce cerium 140.12,Pr praseodymium 140.91,Nd neodymium 144.24,Pm promethium 145,Sm samarium 150.36,Eu europium 151.96,Gd gadolinium 157.25,
Tb terbium 158.93,Dy dysprosium 162.5,Ho holmium 164.93,Er erbium 167.26,Tm thulium 168.93,Yb ytterbium 173.04,Lu lutetium 174.97,Hf hafnium 178.49,
Ta tantalum 180.95,W tungsten 183.84,Re rhenium 186.21,Os osmium 190.23,Ir iridium 192.22,Pt platinum 195.08,Au gold 196.97,Hg mercury 200.59,
Tl thallium 204.38,Pb lead 207.2,Bi bismuth 208.98,Po polonium 209,At astatine 210,Rn radon 222,Fr francium 223,Ra radium 226,Ac actinium 227,
Th thorium 232.04,Pa protactinium 231.04,U uranium 238.03,Np neptunium 237,Pu plutonium 244,Am americium 243,Cm curium 247,Bk berkelium 247,
Cf californium 251,Es einsteinium 252,Fm fermium 257,Md mendelevium 258,No nobelium 259,Lr lawrencium 262,Rf rutherfordium 267,Db dubnium 268,
Sg seaborgium 271,Bh bohrium 274,Hs hassium 269,Mt meitnerium 276,Ds darmstadtium 281,Rg roentgenium 281,Cn copernicium 285,Nh nihonium 286,
Fl flerovium 289,Mc moscovium 288,Lv livermorium 293,Ts tennessine 294,Og oganesson 294`;
const NOBLE = { 2: 'He', 10: 'Ne', 18: 'Ar', 36: 'Kr', 54: 'Xe', 86: 'Rn' };
const ORDER = ['1s', '2s', '2p', '3s', '3p', '4s', '3d', '4p', '5s', '4d', '5p', '6s', '4f', '5d', '6p', '7s', '5f', '6d', '7p'];
const ROOM = { s: 2, p: 6, d: 10, f: 14 };
// ground states that do not follow the simple filling order: what they have beyond the noble gas
const ODD = {
  24: '3d5 4s1', 29: '3d10 4s1', 41: '4d4 5s1', 42: '4d5 5s1', 44: '4d7 5s1', 45: '4d8 5s1', 46: '4d10', 47: '4d10 5s1',
  57: '5d1 6s2', 58: '4f1 5d1 6s2', 64: '4f7 5d1 6s2', 78: '4f14 5d9 6s1', 79: '4f14 5d10 6s1',
  89: '6d1 7s2', 90: '6d2 7s2', 91: '5f2 6d1 7s2', 92: '5f3 6d1 7s2', 93: '5f4 6d1 7s2', 96: '5f7 6d1 7s2', 103: '5f14 7s2 7p1',
};
const UNSTABLE = (z) => z === 43 || z === 61 || (z >= 84 && ![90, 91, 92].includes(z));
const parts = (s) => s.split(' ').map((q) => [q.slice(0, 2), +q.slice(2)]);
const sorted = (list) => list.sort((a, b) => a[0][0] - b[0][0] || 'spdf'.indexOf(a[0][1]) - 'spdf'.indexOf(b[0][1]));

function configOf(z) { // [core symbol or '', [['3d', 5], ['4s', 1]]]
  const core = Object.keys(NOBLE).map(Number).filter((n) => n < z).pop() || 0;
  if (ODD[z]) return [NOBLE[core], parts(ODD[z])];
  let left = z - core, seen = 0; const out = [];
  for (const sub of ORDER) { const room = ROOM[sub[1]]; if (seen < core) { seen += room; continue; } if (left <= 0) break; const n = Math.min(room, left); out.push([sub, n]); left -= n; }
  return [NOBLE[core] || '', sorted(out)];
}
function place(z) { // [period, group]; group null in the two rows below the table
  const ends = [2, 10, 18, 36, 54, 86, 118], period = ends.findIndex((e) => z <= e) + 1, start = period === 1 ? 0 : ends[period - 2], i = z - start;
  if (period === 1) return [1, z === 1 ? 1 : 18];
  if (period <= 3) return [period, i <= 2 ? i : i + 10];
  if (period <= 5) return [period, i];
  return i <= 2 ? [period, i] : i <= 17 ? [period, null] : [period, i - 14];
}
function family(z, period, group) {
  if (z === 1 || [6, 7, 8, 15, 16, 34].includes(z)) return 'nonmetal';
  if ([5, 14, 32, 33, 51, 52].includes(z)) return 'metalloid';
  if (z >= 109 && z !== 112) return 'unknown';
  if (!group) return period === 6 ? 'lanthanide' : 'actinide';
  if (group === 1) return 'alkali'; if (group === 2) return 'alkaline'; if (group === 17) return 'halogen'; if (group === 18) return 'noble';
  return group <= 12 ? 'transition' : 'metal';
}
export const FAMILIES = {
  alkali: ['Alkali metals', '#ffd0c7'], alkaline: ['Alkaline earth metals', '#ffe3b8'], transition: ['Transition metals', '#fff0a6'], metal: ['Other metals', '#d6e4d0'], metalloid: ['Metalloids', '#bfe6da'],
  nonmetal: ['Non-metals', '#c4e3ff'], halogen: ['Halogens', '#d3d4ff'], noble: ['Noble gases', '#ecd0fa'], lanthanide: ['Lanthanides', '#f7d6e4'], actinide: ['Actinides', '#efcfcf'], unknown: ['Not well known', '#e6e8ec'],
};
export const ELEMENTS = RAW.replace(/\n/g, '').split(',').map((r, i) => {
  const [sym, name, mass] = r.split(' '), z = i + 1, [period, group] = place(z), [core, subs] = configOf(z);
  return { z, sym, name: name[0].toUpperCase() + name.slice(1), mass: +mass, stable: !UNSTABLE(z), period, group, core, subs, family: family(z, period, group), state: [1, 2, 7, 8, 9, 10, 17, 18, 36, 54, 86].includes(z) ? 'Gas' : z === 35 || z === 80 ? 'Liquid' : z >= 104 ? '' : 'Solid' };
});
export const BY_SYMBOL = new Map(ELEMENTS.map((e) => [e.sym, e]));
// electrons in each shell: 2, 8, 1 for sodium
export function shells(e) {
  const out = [], add = (el) => { if (el.core) add(BY_SYMBOL.get(el.core)); for (const [s, n] of el.subs) out[s[0] - 1] = (out[s[0] - 1] || 0) + n; };
  add(e); return out;
}
export const massText = (e) => (e.stable ? String(e.mass) : `[${Math.round(e.mass)}]`);
