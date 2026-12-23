import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readEvents, place, wrap } from '../js/modules/humanities/events.js';
import { readTopo, equalEarth, around, unwrap, area, middle } from '../js/modules/humanities/geo.js';
import { COUNTRIES, shownName, findCountry } from '../js/modules/humanities/countries.js';
import { splitWords, setTag, tagOf, groups, readCards, shuffled } from '../js/modules/languages/words.js';
const one = (s) => { const e = readEvents(s); assert.equal(e.error, '', s); return e.events[0]; };
test('dates', () => {
  for (const [s, when, what, t, end] of [['1066 Battle of Hastings', '1066', 'Battle of Hastings', 1066, null], ['1939-45 Second World War', '1939–1945', 'Second World War', 1939, 1945], ['44 BC Caesar is killed', '44 BC', 'Caesar is killed', -44, null], ['500-323 BCE Classical Greece', '500–323 BCE', 'Classical Greece', -500, -323], ['27 BC - 476 AD: Roman Empire', '27 BC–476', 'Roman Empire', -27, 476], ['AD 79 Vesuvius erupts', '79', 'Vesuvius erupts', 79, null], ['c. 1450 Printing press', 'c. 1450', 'Printing press', 1450, null], ['1789: French Revolution', '1789', 'French Revolution', 1789, null], ['1914 28 nations meet', '1914', '28 nations meet', 1914, null]]) { const e = one(s); assert.deepEqual([e.when, e.what, e.t, e.end], [when, what, t, end], s); }
  const d = one('15 August 1947 India is independent'); assert.equal(d.when, '15 Aug 1947'); assert.ok(d.t > 1947.6 && d.t < 1947.65); assert.equal(one('March 1917 Revolution').when, 'Mar 1917');
  assert.ok(readEvents('Battle of Hastings').error); assert.ok(readEvents('').error); assert.deepEqual(readEvents('1500 b\n1200 a').events.map((e) => e.what), ['a', 'b']);
});
test('timeline cards never overlap', () => {
  for (const xs of [[30, 40, 50, 60, 70, 80, 90, 100], [30, 280, 530], Array.from({ length: 20 }, (_, i) => 30 + i * 26)]) { const c = place(xs, 118, 6, 554); c.forEach((a, i) => { assert.ok(a.x >= 6 && a.x <= 436); c.slice(i + 1).forEach((b) => assert.ok(a.lane !== b.lane || Math.abs(a.x - b.x) >= 118)); }); }
  assert.deepEqual(wrap('aa bb cc dd', 5, (s) => s.length, 2), ['aa bb', 'cc dd']); assert.equal(wrap('aa bb cc dd ee', 5, (s) => s.length, 2)[1], 'cc dd…');
});
test('the world', () => {
  const w = readTopo(JSON.parse(readFileSync(new URL('../vendor/world-atlas-2.0.2/countries.json', import.meta.url)))), names = w.map((q) => q.name); assert.ok(w.length > 230);
  const missing = [...COUNTRIES.keys()].filter((k) => !names.includes(k)); assert.deepEqual(missing, ['Tuvalu']); assert.equal(COUNTRIES.size, 195);
  assert.equal(findCountry('usa', names), 'United States of America'); assert.equal(findCountry('cote d’ivoire', names), "Côte d'Ivoire"); assert.equal(findCountry('turkiye', names), 'Turkey'); assert.equal(findCountry('zzz', names), null); assert.equal(shownName('Cayman Is.'), 'Cayman Islands');
  const india = w.find((q) => q.name === 'India').polys.map((p) => p[0]), big = india.sort((a, b) => area(b) - area(a))[0], m = middle(big, [-180, -90, 180, 90]).at; assert.ok(m[0] > 74 && m[0] < 84 && m[1] > 15 && m[1] < 27, m);
  const south = w.find((q) => q.name === 'Antarctica').polys.flat().map(unwrap).sort((a, b) => area(b) - area(a))[0]; assert.equal(Math.min(...south.map((q) => q[1])), -90);
  for (const c of w) for (const p of c.polys.flat()) { const r = unwrap(p); for (let i = 1; i < r.length; i++) assert.ok(Math.abs(r[i][0] - r[i - 1][0]) < 180 || Math.abs(r[i][1]) === 90, c.name); }
  assert.ok(Math.abs(equalEarth(180, 0)[0] - 2.7066) < 1e-3 && Math.abs(equalEarth(0, 90)[1] + 1.3173) < 1e-3); assert.deepEqual(around(20, 0)(20, 0).map(Math.abs), [0, 0]); assert.equal(around(0, 0)(180, 0), null);
});
test('sentences and cards', () => {
  const w = splitWords(' The cat  sat '); let t = setTag({}, w, 1, 'noun'); t = setTag(t, w, 0, 'det'); assert.equal(tagOf(t, w, 1), 'noun'); const w2 = splitWords('The dog sat'); assert.equal(tagOf(t, w2, 1), null); assert.equal(tagOf(t, w2, 0), 'det'); assert.deepEqual(setTag(t, w, 1, ''), { 0: ['The', 'det'] });
  assert.deepEqual(groups(['a', 'b', 'c', 'd'], { 0: ['a', 'subj'], 1: ['b', 'subj'], 3: ['d', 'subj'] }), [{ type: 'subj', from: 0, to: 1 }, { type: 'subj', from: 3, to: 3 }]);
  assert.deepEqual(readCards('hello = hola\nwell-known: famous\nred - rojo').cards, [['hello', 'hola'], ['well-known', 'famous'], ['red', 'rojo']]); assert.ok(readCards('hello').error); assert.deepEqual([...shuffled(9)].sort(), [0, 1, 2, 3, 4, 5, 6, 7, 8]);
});
