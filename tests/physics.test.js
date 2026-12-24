import test from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS } from '../js/modules/physics/index.js';
import { THERMO_LESSON } from '../js/modules/sims/thermolesson.js';
import { SIMS } from '../js/modules/sims/index.js';
import physics from '../js/modules/physics/index.js';
import { EQ } from '../js/modules/physics/eqsizes.js';
import { CHAPTERS } from '../js/modules/physics/chapters.js';
import { vernierRead, screwRead, line1, slope, bend } from '../js/modules/physics/motion11.js';
physics.install({ inserts: [], templates: [], bookLinks: [] });
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e * Math.max(1, Math.abs(b)), `${a} is not ${b}`);

test('every lesson builds: known simulations and settings, measured equations, chapter names as in the book', () => {
  for (const l of [...LESSONS, THERMO_LESSON]) {
    const c = CHAPTERS.find((x) => x.cls === l.cls && x.ch === l.ch);
    assert.equal(l.title, `${c.title}, Class ${c.cls}`);
    const pages = l.build(); assert.ok(pages.length >= 7, l.title);
    assert.match(l.about, new RegExp(`${pages.length} pages`));
    for (const o of pages.flatMap((p) => p.objects)) {
      if (o.type === 'equation') { assert.ok(o.w > 0 && Number.isFinite(o.h)); if (l !== THERMO_LESSON) assert.ok(EQ[o.tex], 'not measured: ' + o.tex); }
      if (o.type === 'text') assert.ok(!/undefined|NaN/.test(o.text));
      if (o.type === 'sim') { assert.ok(SIMS[o.kind], o.kind); for (const k in o.params) assert.ok(k in SIMS[o.kind].params, `${o.kind}.${k}`); }
    }
  }
  assert.equal(new Set(LESSONS.map((l) => l.id)).size, LESSONS.length);
});
test('book links: 14 chapters in each class', () => { for (const c of [11, 12]) assert.equal(CHAPTERS.filter((x) => x.cls === c).length, 14); assert.match(CHAPTERS[10].links[0][1], /keph204\.pdf$/); });
test('scales read what the jaws measure', () => {
  for (let i = 0; i <= 270; i++) { const r = vernierRead(i / 10); near(r.main + r.div / 10, i / 10); }
  for (let i = 0; i < 1000; i++) { const r = screwRead(i / 100); near(r.main + r.div / 100, i / 100); }
});
test('straight line: v2 = u2 + 2a(x - x0)', () => { const p = { x0: 3, u: 7, a: -2 }; for (const t of [0, 2, 9]) { const q = line1(p, t); near(q.v ** 2, 49 - 4 * (q.x - 3)); } });
test('friction holds up to tan = mu, then slides', () => {
  const p = { m: 2, mus: 0.5, muk: 0.35, F: 0 };
  assert.ok(slope({ ...p, angle: 26 }).still); assert.ok(!slope({ ...p, angle: 27 }).still);
  near(slope({ ...p, angle: 30 }).a, -9.8 * (Math.sin(Math.PI / 6) - 0.35 * Math.cos(Math.PI / 6)));
});
test('bends: the greatest safe speed is where friction runs out', () => {
  near(bend({ v: 1, r: 40, mu: 0.4, bank: 0 }).max, Math.sqrt(0.4 * 40 * 9.8));
  for (const bank of [0, 10, 25]) { const q = { r: 50, mu: 0.3, bank }, m = bend({ ...q, v: 1 }).max; assert.ok(bend({ ...q, v: m - 0.01 }).ok); assert.ok(!bend({ ...q, v: m + 0.01 }).ok); }
});
