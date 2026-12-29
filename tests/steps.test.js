import test from 'node:test';
import assert from 'node:assert/strict';
import { STEPPED } from '../js/modules/physics/index.js';
import { maker } from '../js/modules/physics/steps.js';
import { s } from '../js/modules/physics/numbers.js';
const nums = Object.entries(STEPPED).filter(([, q]) => q.role === 'numerical'), last = (k, seed) => STEPPED[k].of(seed);
const ask = (k, seed) => last(k, seed).ask.join(' ').replaceAll('\u00a0', ' ');
// the number after the last "=" of a step
const val = (tex) => { const t = tex.split('=').at(-1).replace(/^\s*10\^/, '1\\times10^'), m = t.match(/(-?[\d.]+)(?:\\times10\^\{(-?\d+)\})?/); return +m[1] * 10 ** +(m[2] || 0); };
const near = (a, b, why, e = 0.012) => assert.ok(Math.abs(a - b) <= e * Math.abs(b), `${why}: ${a} is not ${b}`);

test('numbers in LaTeX', () => { assert.equal(s(0.0123456), '0.0123'); assert.equal(s(123456), '1.23\\times10^{5}'); assert.equal(s(12345.6), '12346'); assert.equal(s(9.999e-7), '10^{-6}'); assert.equal(s(-3e-5), '-3\\times10^{-5}'); assert.equal(s(0), '0'); });
test('the same seed gives the same numbers, another seed others', () => { const a = maker(7), b = maker(7); for (let i = 0; i < 9; i++) assert.equal(a.num(0, 1000), b.num(0, 1000)); assert.ok(new Set(Array.from({ length: 30 }, (_, i) => maker(i + 1).num(0, 1000))).size > 24); for (let i = 1; i < 300; i++) { const v = maker(i).num(2, 5, 0.5); assert.ok(v >= 2 && v <= 5 && Number.isInteger(v * 2)); } });
test('every numerical: whole question, the same number of steps, real values, many versions', () => {
  for (const [k, q] of nums) {
    const n = q.of(1).steps.length, asked = new Set();
    for (let seed = 1; seed <= 250; seed++) {
      const v = q.of(seed), all = v.ask.join(' ') + v.steps.flat().join(' '); asked.add(v.ask.join(' '));
      assert.ok(v.ask.length <= 4, `${k} ${seed}: ${v.ask.length} lines`); assert.equal(v.steps.length, n, k); assert.ok(!/NaN|undefined|Infinity|e[-+]\d/.test(all), `${k} ${seed}: ${all}`);
      for (const [why, tex] of v.steps) { assert.ok(why.length < 60); assert.ok(!/(\.\d{7,})/.test(tex), `${k}: ${tex}`); assert.equal((tex.match(/\{/g) || []).length, (tex.match(/\}/g) || []).length); }
    }
    assert.ok(asked.size >= 6, `${k}: only ${asked.size}`);
  }
});
test('derivations: every step has a reason, and there is at least one for most chapters', () => {
  const d = Object.values(STEPPED).filter((x) => x.role === 'derive'); assert.ok(d.length >= 40);
  for (const x of d) { assert.ok(x.steps.length >= 5 && x.steps.length <= 8, x.label); for (const [why, tex] of x.steps) { assert.ok(why && tex && why.length < 60, why); assert.equal((tex.match(/\{/g) || []).length, (tex.match(/\}/g) || []).length, tex); } }
});
test('answers agree with the question, worked out again from its words', () => {
  const G = 9.8, R = Math.PI / 180, find = (t, re) => re.exec(t).slice(1).map(Number);
  for (let seed = 1; seed <= 60; seed++) {
    let t = ask('nm_stop', seed), [k, r, a] = find(t, /at (\d+) km.*takes ([\d.]+) s.*at (\d+) m/); let u = k / 3.6; near(val(last('nm_stop', seed).steps.at(-1)[1]), u * r + u * u / 2 / a, 'stop');
    t = ask('nm_proj', seed); { const [v, q] = find(t, /at (\d+) m\/s, at (\d+)°/); near(val(last('nm_proj', seed).steps.at(-1)[1]), v * v * Math.sin(2 * q * R) / G, 'range'); }
    t = ask('nm_incline', seed); { const [q, mu] = find(t, /slope of (\d+)°.*is ([\d.]+)\./); near(val(last('nm_incline', seed).steps.at(-1)[1]), G * (Math.sin(q * R) - mu * Math.cos(q * R)), 'slope'); }
    t = ask('nm_sat', seed); { const [h] = find(t, /Earth (\d+) km/), q = 6400 + h, T = 2 * Math.PI * Math.sqrt(q ** 3 / (G / 1000 * 6400 ** 2)); near(val(last('nm_sat', seed).steps.at(-1)[1]), T / 60, 'satellite'); }
    t = ask('nm_mix', seed); { const [m, T, w, c0, c] = find(t, /(\d+) g of .*? at (\d+) °C .*? (\d+) g of water at (\d+) °C.*heats: (\d+)/), f = val(last('nm_mix', seed).steps.at(-1)[1]); near(m * c * (T - f), w * 4186 * (f - c0), 'heat', 0.06); }
    t = ask('nm_cell', seed); { const [E, r0, x, y] = find(t, /An? (\d+) V .* resistance ([\d.]+) Ω feeds (\d+) Ω and (\d+)/), V = E * (1 / r0) / (1 / r0 + 1 / x + 1 / y); near(val(last('nm_cell', seed).steps.at(-1)[1]), V / x, 'cell'); }
    t = ask('nm_lens', seed); { const [h, q, f0] = find(t, /object (\d+) cm tall is ([\d.]+) cm .*length (\d+) cm/), f = t.includes('convex') ? f0 : -f0; near(val(last('nm_lens', seed).steps.at(-1)[1]), h * f / (f - q), 'lens'); }
    t = ask('nm_lcr', seed); { const [x, L, C] = find(t, /R = (\d+) Ω, L = ([\d.]+) H and C = (\d+)/), w = 314.159, z = Math.sqrt(x * x + (w * L - 1e6 / w / C) ** 2); near(val(last('nm_lcr', seed).steps[3][1]), x / z, 'lcr'); }
    t = ask('nm_bohr', seed); { const [b, q] = find(t, /n = (\d) to n = (\d)/), l = 1 / (1.0974e-2 * (1 / q ** 2 - 1 / b ** 2)); near(val(last('nm_bohr', seed).steps[2][1]), l, 'hydrogen'); }
    t = ask('nm_error', seed); { const [m, dm, q, dr, l, dl] = find(t, /\(([\d.]+) ± ([\d.]+)\) g.*\(([\d.]+) ± ([\d.]+)\) mm.*\(([\d.]+) ± ([\d.]+)\) cm/), d = m / 1000 / (Math.PI * (q / 1000) ** 2 * l / 100); near(val(last('nm_error', seed).steps.at(-1)[1]), d * (dm / m + 2 * dr / q + dl / l), 'error'); }
    t = ask('nm_magnet', seed); { const [m, r] = find(t, /moment of ([\d.]+) A.*field (\d+) cm/); near(val(last('nm_magnet', seed).steps[1][1]), 2e-7 * m / (r / 100) ** 3, 'magnet'); }
    t = ask('nm_emwave', seed); { const [f] = find(t, /of (\d+) MHz/); near(val(last('nm_emwave', seed).steps.at(-1)[1]), 2 * Math.PI / (300 / f), 'wave'); }
    t = ask('nm_dope', seed); { const [q] = find(t, /with ([\d.]+) atom/); near(val(last('nm_dope', seed).steps.at(-1)[1]), 2.25e32 / (q * 5e22), 'doping'); assert.equal(/arsenic|phosphorus/.test(t), /n-type/.test(last('nm_dope', seed).steps.at(-1)[0])); }
    t = ask('nm_diode', seed); { const [V, R, d] = find(t, /An? (\d+) V .* a (\d+) Ω .*drops ([\d.]+) V/); near(val(last('nm_diode', seed).steps[1][1]), (V - d) / R * 1000, 'diode'); }
    assert.ok(val(last('nm_pipe', seed).steps.at(-1)[1]) > 90); assert.ok(Number.isInteger(val(last('nm_trans', seed).steps[0][1])));
    near(val(last('nm_bind', seed).steps.at(-1)[1]), { 'helium-4': 7.07, 'carbon-12': 7.68, 'nitrogen-14': 7.48, 'oxygen-16': 7.98, 'calcium-40': 8.55, 'iron-56': 8.79 }[/of ([a-z]+-\d+)/.exec(ask('nm_bind', seed))[1]], 'binding');
  }
});
