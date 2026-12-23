import test from 'node:test';
import assert from 'node:assert/strict';
import { projectile, image, rays, pendulum, pendulumT, pendulumSmall, spring, springT, wave, niceUp } from '../js/modules/sims/physics.js';
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);
test('projectile: level ground, from a height, straight up', () => {
  const p = projectile({ v: 20, angle: 45, h: 0, g: 10 }); near(p.range, 40); near(p.T, 2 * Math.SQRT2); near(p.top, 10); near(p.at(p.T).y, 0);
  const q = projectile({ v: 10, angle: 0, h: 20, g: 10 }); near(q.T, 2); near(q.range, 20); near(q.top, 20);
  near(projectile({ v: 30, angle: 90, h: 0, g: 10 }).range, 0); near(projectile({ v: 20, angle: 30, h: 0, g: 9.8 }).range, projectile({ v: 20, angle: 60, h: 0, g: 9.8 }).range);
});
test('images: the standard cases', () => {
  let i = image({ f: 10, u: 20, height: 5 }); near(i.v, 20); near(i.m, -1); assert.ok(i.real && !i.upright);
  i = image({ f: 10, u: 30, height: 5 }); near(i.v, 15); near(i.m, -0.5);
  i = image({ f: 10, u: 5, height: 5 }); near(i.v, -10); near(i.m, 2); assert.ok(!i.real && i.upright);
  i = image({ f: -10, u: 10, height: 5 }); near(i.v, -5); near(i.m, 0.5); assert.ok(!i.real && i.upright);
  assert.equal(image({ f: 10, u: 10, height: 5 }), null);
});
test('all three rays go through the image', () => {
  for (const f of [10, 18, -10, -22]) for (const u of [4, 12, 25, 60]) { const s = { f, u, height: 6 }, i = image(s), r = rays(s); assert.equal(r.length, 3); for (const q of r) near(q.y + q.out * i.v, i.height, 1e-6); }
  const [a, b] = rays({ f: 10, u: 10, height: 6 }); near(a.out, b.out); // object at the focus: parallel
});
test('pendulum: period, energy, symmetry', () => {
  near(pendulumT({ L: 1, g: 9.8, angle: 0.01 }), pendulumSmall({ L: 1, g: 9.8 }), 1e-7); near(pendulumT({ L: 1, g: 9.8, angle: 60 }) / pendulumSmall({ L: 1, g: 9.8 }), 1.0732, 1e-4);
  const p = { L: 1.3, g: 9.8, angle: 60 }, T = pendulumT(p); near(pendulum(p, 0), 60); near(pendulum(p, T / 4), 0, 1e-5); near(pendulum(p, T / 2), -60, 1e-5); near(pendulum(p, T), 60, 1e-5); near(pendulum(p, T * 0.9), pendulum(p, T * 0.1), 1e-6);
});
test('spring and waves', () => {
  const s = { m: 1, k: 4 * Math.PI ** 2, A: 0.1 }; near(springT(s), 1); near(spring(s, 0.5), -0.1); near(spring(s, 0.25), 0);
  near(wave({ A: 2, L: 4, f: 1 }, 1, 0), 2); near(wave({ A: 2, L: 4, f: 0.5 }, 1 + 4 * 0.5 * 0.3, 0.3), 2); // the crest moves at f × wavelength
  near(wave({ A: 1, L: 2, f: 1 }, 1, 0.37) + wave({ A: 1, L: 2, f: 1, dir: -1 }, 1, 0.37), 0); // a node
  assert.deepEqual([1.2, 3, 7, 40.8].map(niceUp), [2, 3, 10, 50]);
});
