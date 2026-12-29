import test from 'node:test';
import assert from 'node:assert/strict';
import { DARK_COLORS, COLOR_NAMES, inkOn, readColor, darkInk } from '../js/core/ink.js';
const lum = ([r, g, b]) => { const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const contrast = (a, b) => { const [x, y] = [lum(readColor(a)), lum(readColor(b))].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
test('dark colours read on white paper, and writing reads on them', () => {
  for (const c of DARK_COLORS) { assert.ok(COLOR_NAMES[c], c); assert.ok(contrast(c, '#fbfbf8') > 7, c); assert.equal(inkOn(c), '#ffffff', c); assert.ok(contrast(c, inkOn(c)) > 7, c); }
  for (const c of ['#fff3a3', '#ffd6e0', '#cfe8ff', '#d4f5c9', '#ffe0b8']) assert.equal(inkOn(c), '#1d1d1f', c);
});
test('on a dark board each dark colour turns light, and all pen colours differ', () => {
  for (const c of DARK_COLORS) assert.ok(+/([\d.]+)%\)$/.exec(darkInk(c))[1] >= 70, c);
  const all = Object.keys(COLOR_NAMES).map(darkInk); assert.equal(new Set(all).size, all.length);
});
