import test from 'node:test';
import assert from 'node:assert/strict';
import { collide, meetTime, kinetic, chargeLines, follow, bField, strengthE, orbit, orbitTime, chargePath } from '../js/modules/sims/fieldmath.js';
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);
test('collisions', () => {
  let r = collide({ m1: 1, v1: 2, m2: 1, v2: 0, e: 1 }); near(r.u1, 0); near(r.u2, 2); r = collide({ m1: 2, v1: 3, m2: 1, v2: 0, e: 0 }); near(r.u1, 2); near(r.u2, 2);
  for (const e of [0, 0.4, 1]) { const p = { m1: 3, v1: 2.5, m2: 7, v2: -1, e }, q = collide(p); near(3 * q.u1 + 7 * q.u2, 3 * 2.5 - 7); near(q.u2 - q.u1, e * 3.5); const lost = kinetic(3, 2.5) + kinetic(7, -1) - kinetic(3, q.u1) - kinetic(7, q.u2); near(lost, 0.5 * 2.1 * 3.5 ** 2 * (1 - e * e), 1e-9); }
  assert.equal(meetTime({ v1: 1, v2: 1 }, 3), Infinity); near(meetTime({ v1: 2, v2: -1 }, 3), 1);
});
test('electric field lines', () => {
  const pair = [{ q: 1, x: 190, y: 157 }, { q: -1, x: 370, y: 157 }], l = chargeLines(pair); assert.equal(l.filter((p) => Math.hypot(p[0][0] - 190, p[0][1] - 157) < 14).length, 8); assert.equal(l.filter((p) => Math.hypot(p.at(-1)[0] - 370, p.at(-1)[1] - 157) < 14).length, 8); assert.ok(l.slice(0, 8).every((p) => Math.hypot(p[0][0] - 190, p[0][1] - 157) < 14));
  assert.ok(l.filter((p) => Math.hypot(p.at(-1)[0] - 370, p.at(-1)[1] - 157) < 14).length >= 4); // the rest leave the sheet
  const neg = chargeLines([{ q: -2, x: 280, y: 157 }]); assert.equal(neg.length, 16); assert.ok(neg.every((p) => Math.hypot(p.at(-1)[0] - 280, p.at(-1)[1] - 157) < 14)); assert.equal(chargeLines([{ q: 0, x: 1, y: 1 }]).length, 0);
  near(strengthE([{ q: 1, x: 0, y: 0 }], 100, 0), 899, 0.01); // 1 nC at 10 cm
});
test('magnetic field of wires', () => {
  const w = [{ I: 1, x: 280, y: 157 }], c = follow((x, y) => bField(w, x, y), 330, 157); assert.ok(c.closed); assert.ok(c.pts.every((p) => Math.abs(Math.hypot(p[0] - 280, p[1] - 157) - 50) < 0.5)); assert.ok(c.pts[1][1] < 157); // out of the sheet: anticlockwise, so up on the right
});
test('a charge in a magnetic field', () => {
  const p = { q: 1, m: 1.00728, v: 5, B: 0.15 }; near(orbit(p), 3.48, 0.01); near(orbitTime(p), 0.437, 0.001); assert.equal(orbit({ ...p, B: 0 }), Infinity);
  const s = { lead: 4, w: 18, h: 20, n: 2000 }, up = chargePath(p, s).pts; assert.ok(up.at(-1)[1] > 0); near(Math.max(...up.map((q) => q[0])), orbit(p), 0.05); near(up.at(-1)[1], 2 * orbit(p), 0.05); // half a circle, then back out
  assert.ok(chargePath({ ...p, q: -1 }, s).pts.at(-1)[1] < 0); near(chargePath({ ...p, q: 0 }, s).pts.at(-1)[1], 0);
});
