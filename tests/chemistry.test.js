import test from 'node:test';
import assert from 'node:assert/strict';
import { parseFormula, balance, toTex, molarMass, pretty } from '../js/modules/chemistry/formula.js';
import { ELEMENTS, BY_SYMBOL, shells } from '../js/modules/chemistry/elements.js';
const count = (s) => Object.fromEntries(parseFormula(s).counts), n = (s) => balance(s).n.join(' ');

test('formulas', () => {
  assert.deepEqual(count('Ca(OH)2'), { Ca: 1, O: 2, H: 2 }); assert.deepEqual(count('Al₂(SO₄)₃'), { Al: 2, S: 3, O: 12 }); assert.deepEqual(count('CuSO4·5H2O'), { Cu: 1, S: 1, O: 9, H: 10 }); assert.deepEqual(count('K4[Fe(CN)6]'), { K: 4, Fe: 1, C: 6, N: 6 });
  for (const [s, c] of [['Fe3+', 3], ['Fe^3+', 3], ['Cl-', -1], ['O2-', -2], ['SO4^2-', -2], ['SO₄²⁻', -2], ['NH4+', 1], ['e-', -1], ['MnO4-', -1], ['H2O', 0], ['Na+(aq)', 1]]) assert.equal(parseFormula(s).charge, c, s);
  assert.deepEqual(count('NH4+'), { N: 1, H: 4 }); assert.equal(pretty(parseFormula('SO4^2-').src), 'SO₄²⁻'); assert.equal(pretty('CuSO4*5H2O'), 'CuSO₄·5H₂O');
  for (const s of ['', 'h2o', 'Xx2', 'Ca(OH', 'CaOH)2', 'H0', '2', '()']) assert.throws(() => parseFormula(s), (e) => e.message.length > 5, s);
});
test('balancing', () => {
  for (const [s, w] of [['H2 + O2 -> H2O', '2 1 2'], ['H2+O2=H2O', '2 1 2'], ['4 H2 + 9O2 → H2O', '2 1 2'], ['C3H8 + O2 -> CO2 + H2O', '1 5 3 4'], ['Fe + O2 -> Fe2O3', '4 3 2'], ['Al + HCl -> AlCl3 + H2', '2 6 2 3'], ['KMnO4 + HCl -> KCl + MnCl2 + H2O + Cl2', '2 16 2 2 8 5'],
    ['MnO4^- + Fe^2+ + H^+ -> Mn^2+ + Fe^3+ + H2O', '1 5 8 1 5 4'], ['Fe^3+ + e- -> Fe^2+', '1 1 1'], ['Ag+(aq) + Cl-(aq) -> AgCl(s)', '1 1 1'], ['N2 + H2 <=> NH3', '1 3 2'], ['K4Fe(CN)6 + KMnO4 + H2SO4 -> KHSO4 + Fe2(SO4)3 + MnSO4 + HNO3 + CO2 + H2O', '10 122 299 162 5 122 60 60 188'], ['CuSO4·5H2O -> CuSO4 + H2O', '1 1 5'], ['H2O -> H2 + O2', '2 2 1']]) assert.equal(n(s), w, s);
  for (const [s, re] of [['H2 + O2', /arrow/], ['H2 + O2 -> ', /nothing/], ['H2 + O2 -> CO2', /Hydrogen/], ['H2O2 -> H2O + O2 + H2', /more than one/], ['Fe^2+ -> Fe^3+', /cannot/], ['CO + CO2 -> CO', /cannot|more/]]) assert.throws(() => balance(s), re, s);
  const b = balance('N2(g) + H2(g) ⇌ NH3(g)'); assert.equal(toTex(b), '\\ce{N2 (g) + 3 H2 (g) <=> 2 NH3 (g)}'); assert.equal(toTex(b, false), '\\ce{N2 (g) + H2 (g) <=> NH3 (g)}');
});
test('molar mass', () => { assert.equal(molarMass('H2SO4').total, 98.07); assert.equal(molarMass('Ca(OH)2').total, 74.09); assert.equal(molarMass('CuSO4·5H2O').total, 249.68); assert.equal(molarMass('NaCl').total, 58.44); });
test('the table', () => {
  assert.equal(ELEMENTS.length, 118); assert.ok(ELEMENTS.every((e) => shells(e).reduce((a, b) => a + b) === e.z));
  assert.deepEqual(shells(BY_SYMBOL.get('Na')), [2, 8, 1]); assert.deepEqual(shells(BY_SYMBOL.get('Fe')), [2, 8, 14, 2]); assert.deepEqual(shells(BY_SYMBOL.get('Au')), [2, 8, 18, 32, 18, 1]);
  const at = (s) => { const e = BY_SYMBOL.get(s); return [e.period, e.group]; }; assert.deepEqual(at('He'), [1, 18]); assert.deepEqual(at('B'), [2, 13]); assert.deepEqual(at('Hf'), [6, 4]); assert.deepEqual(at('Lu'), [6, null]); assert.deepEqual(at('Og'), [7, 18]);
  const spots = ELEMENTS.filter((e) => e.group).map((e) => e.period + ',' + e.group); assert.equal(new Set(spots).size, 88);
});
test('no diagram part hides another', async () => {
  globalThis.Path2D ||= class {}; const { readFileSync } = await import('node:fs');
  const keys = ['index', 'glassware'].flatMap((f) => [...readFileSync(new URL(`../js/modules/diagrams/${f}.js`, import.meta.url), 'utf8').matchAll(/^ {2}(\w+): (?:\{ kit|part\()/gm)].map((m) => m[1]));
  assert.ok(keys.length > 40); assert.equal(new Set(keys).size, keys.length);
});
