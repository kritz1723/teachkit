// Thermodynamics: internal energy, work done, isothermal and adiabatic processes, Carnot's engine.
import { GASES, energy, along, heatThenWork, carnot, gammaOf } from './thermomath.js';
import { INK, SOFT, BLUE, RED, GREEN, ORANGE, n, line, arrow, text, dot } from './draw.js';
const range = (k, label, min, max, step, unit) => ({ type: 'range', k, label, min, max, step, unit }), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const gasRow = { type: 'select', k: 'gas', label: 'Gas', options: Object.entries(GASES).map(([k, v]) => [k, v[0]]) };
const joules = (v) => (Math.abs(v) >= 1000 ? `${n(v / 1000)} kJ` : `${n(v, 0)} J`), ease = (s) => s * s * (3 - 2 * s);
const warm = (T, a = 1) => { const k = clamp((T - 150) / 550, 0, 1); return `rgba(${Math.round(70 + 170 * k)}, ${Math.round(130 - 20 * k)}, ${Math.round(225 - 185 * k)}, ${a})`; };
const base = (c, y) => line(c, [[0, y], [560, y]], '#e5e7eb', 1);

// ---- a cylinder of gas; the particles only show that hotter means faster ----
const COUNT = 26;
function particles(r) {
  if (r.q) return r.q;
  let s = 11; const f = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return r.q = Array.from({ length: COUNT }, () => { const a = f() * 6.283; return { x: f(), y: f(), u: Math.cos(a), v: Math.sin(a) }; });
}
function move(r, T, dt) {
  const k = dt * 0.032 * Math.sqrt(T);
  for (const q of particles(r)) for (const [x, u] of [['x', 'u'], ['y', 'v']]) { q[x] += q[u] * k; if (q[x] < 0 || q[x] > 1) { q[u] = -q[u]; q[x] = clamp(q[x], 0, 1); } }
}
// part: how full of gas (0 to 1), measured from the bottom
function cylinder(c, x, y, w, h, part, T, r, { load } = {}) {
  const top = y + h - h * part;
  c.fillStyle = warm(T, 0.22); c.fillRect(x, top, w, y + h - top);
  for (const q of particles(r)) dot(c, x + 6 + q.x * (w - 12), top + 6 + q.y * Math.max(1, y + h - top - 12), 3.6, warm(T));
  line(c, [[x, y - 8], [x, y + h], [x + w, y + h], [x + w, y - 8]], INK, 3);
  c.fillStyle = '#c3cad4'; c.strokeStyle = INK; c.lineWidth = 1.6; c.fillRect(x + 2, top - 13, w - 4, 13); c.strokeRect(x + 2, top - 13, w - 4, 13); line(c, [[x + w / 2, top - 13], [x + w / 2, Math.min(top - 24, y - 12)]], '#7a828d', 5);
  if (load) arrow(c, x + w / 2, load > 0 ? top + 28 : top - 48, x + w / 2, load > 0 ? top - 2 : top - 18, GREEN, 4, 13); // which way the push does work
  return top;
}
// ---- pressure and volume axes ----
function axes(c, b, Vm, pm) {
  const X = (V) => b.x + (V / Vm) * b.w, Y = (p) => b.y + b.h - (p / pm) * b.h, step = (m) => { const e = 10 ** Math.floor(Math.log10(m / 4)); return [1, 2, 5, 10].map((q) => q * e).find((q) => m / q <= 5.5); };
  c.fillStyle = '#fafbfc'; c.fillRect(b.x, b.y, b.w, b.h);
  for (let v = 0, s = step(Vm); v <= Vm * 0.999; v += s) { line(c, [[X(v), b.y], [X(v), b.y + b.h]], '#eceff3', 1); text(c, n(v, 0), X(v), b.y + b.h + 10, { size: 11, color: SOFT, align: 'center' }); }
  for (let v = step(pm), s = v; v <= pm * 0.999; v += s) { line(c, [[b.x, Y(v)], [b.x + b.w, Y(v)]], '#eceff3', 1); text(c, n(v, 0), b.x - 5, Y(v), { size: 11, color: SOFT, align: 'right' }); }
  line(c, [[b.x, b.y - 4], [b.x, b.y + b.h], [b.x + b.w + 4, b.y + b.h]], '#6b7480', 1.6);
  text(c, 'pressure (kPa)', b.x + 6, b.y + 7, { size: 12, color: SOFT, halo: true }); text(c, 'volume (L)', b.x + 6, b.y + b.h - 9, { size: 12, color: SOFT, halo: true });
  return { X, Y };
}
const curve = (f, a = 0, b = 1) => Array.from({ length: 61 }, (_, i) => f(a + ((b - a) * i) / 60));
function shade(c, pts, y0, fill) { if (pts.length < 2) return; c.beginPath(); c.moveTo(pts[0][0], y0); for (const q of pts) c.lineTo(...q); c.lineTo(pts[pts.length - 1][0], y0); c.closePath(); c.fillStyle = fill; c.fill(); }

// ---- internal energy: heat goes in first (piston fixed), then the gas does work (no heat) ----
const T0 = 300, V0 = 10;
const energySim = {
  kit: 'physics', label: 'Internal energy', hint: 'Add heat, let the gas do work, and see what happens to its energy', H: 372, params: { Q: 1500, W: 800, gas: 'mono' },
  rows: [range('Q', 'Heat put in, ΔQ', -1500, 3000, 100, 'J'), range('W', 'Work done by the gas, ΔW', -1500, 1500, 100, 'J'), gasRow, { type: 'acts', k: 'pre', list: [['set:Q=1500,W=0', 'Only heat'], ['set:Q=0,W=1000', 'Only work'], ['set:Q=1000,W=1000', 'Both the same']] }, { type: 'html', k: 'tip', html: 'Minus heat means heat taken out. Minus work means you push the piston in. 1 mole of gas, starting at 300 K.' }],
  end: () => 6,
  step(r, p, dt) { move(r, heatThenWork({ ...p, T1: T0, V1: V0 }, r.t / 3).T, dt); },
  draw(c, p, t, live, r) {
    const u = t / 3, s = u < 1 ? ease(u) : 1 + ease(u - 1), g = heatThenWork({ ...p, T1: T0, V1: V0 }, s), U1 = energy(T0, p.gas), U2 = U1 + p.Q - p.W, heating = t > 0 && u < 1 && p.Q, working = u > 1 && u < 2 && p.W;
    cylinder(c, 40, 46, 130, 206, clamp((g.V / V0) * 0.36, 0.06, 0.98), g.T, r, { load: working ? p.W : 0 });
    if (heating) for (const x of [60, 150]) p.Q > 0 ? arrow(c, x, 300, x, 262, RED, 4, 13) : arrow(c, x, 262, x, 300, BLUE, 4, 13);
    text(c, heating ? (p.Q > 0 ? 'heat in' : 'heat out') : working ? (p.W > 0 ? 'gas pushes the piston out' : 'you push the piston in') : `${n(g.T, 0)} K`, 105, heating ? 281 : 274, { size: 13, align: 'center', color: heating ? (p.Q > 0 ? RED : BLUE) : working ? GREEN : INK, bold: true, halo: true, max: 190 });
    if (heating || working) text(c, `${n(g.T, 0)} K`, 105, 14, { size: 14, align: 'center', bold: true });
    const top = Math.max(U1, U1 + p.Q, U2) * 1.05, X0 = 330, K = 150 / top, row = (y, label, from, to, col, val) => {
      text(c, label, 212, y, { size: 13 }); c.fillStyle = col; c.globalAlpha = 0.8; c.fillRect(X0 + Math.min(from, to) * K, y - 9, Math.max(1.5, Math.abs(to - from) * K), 18); c.globalAlpha = 1; text(c, val, 550, y, { size: 13, bold: true, align: 'right' });
    };
    text(c, 'Internal energy of the gas, U', 212, 28, { size: 14, color: SOFT }); text(c, joules(g.U), 212, 56, { size: 26, bold: true });
    row(100, 'At the start', 0, U1, '#8a94a3', joules(U1)); row(136, 'Heat put in, ΔQ', U1, U1 + g.q, p.Q < 0 ? BLUE : RED, `${g.q > 0 ? '+' : ''}${joules(g.q)}`); row(172, 'Work done, ΔW', U1 + g.q, U1 + g.q - g.w, GREEN, `${g.w < 0 ? '+' : g.w > 0 ? '−' : ''}${joules(Math.abs(g.w))}`); row(208, 'Now', 0, g.U, ORANGE, joules(g.U));
    line(c, [[X0 + U1 * K, 88], [X0 + U1 * K, 222]], '#8a94a3', 1.2, [4, 4]);
    text(c, 'ΔU = ΔQ − ΔW', 212, 256, { size: 18, bold: true }); text(c, `= ${n(p.Q, 0)} − ${p.W < 0 ? `(${n(p.W, 0)})` : n(p.W, 0)} = ${n(p.Q - p.W, 0)} J`, 346, 256, { size: 15, max: 204 }); text(c, `U depends only on temperature: U = ${GASES[p.gas][1] === 1.5 ? '3/2' : '5/2'} μ R T`, 212, 284, { size: 13, color: SOFT });
    base(c, 314); const d = p.Q - p.W;
    text(c, t < 6 ? (u < 1 ? '1. The piston is held still: all the heat stays in the gas.' : '2. No heat now: work done changes the energy.') : d === 0 ? 'As much out as in: the energy and temperature end the same.' : d > 0 ? 'More energy in than out: the particles move faster. Hotter.' : 'More energy out than in: the particles move slower. Colder.', 104, 336, { bold: true, max: 446 });
    text(c, 'Internal energy is the energy of all the moving particles together.', 104, 356, { size: 13, color: SOFT });
  },
};

// ---- work done: the area under the curve ----
const PROCS = { pressure: 'Same pressure', volume: 'Same volume', isothermal: 'Isothermal (same temperature)', adiabatic: 'Adiabatic (no heat)' };
const SAY = { pressure: 'Heat keeps the pressure up while the gas grows.', volume: 'The piston does not move, so no work is done.', isothermal: 'Slow, touching a big heat reservoir: heat in = work out.', adiabatic: 'Insulated: the work is paid for by internal energy.' };
const workSim = {
  kit: 'physics', label: 'Work done by a gas', hint: 'Work is the area under the pressure and volume curve', H: 372, params: { kind: 'pressure', V2: 20, T1: 300, T2: 450, gas: 'mono' },
  controls: (p) => [{ type: 'select', k: 'kind', label: 'Process', options: Object.entries(PROCS) }, p.kind === 'volume' ? range('T2', 'End temperature', 150, 600, 10, 'K') : range('V2', 'End volume', 5, 25, 1, 'L'), range('T1', 'Start temperature', 200, 500, 10, 'K'), gasRow, { type: 'html', k: 'tip', html: 'The gas starts at 10 L (1 mole). An end volume under 10 L squeezes it: the work is then minus.' }],
  end: () => 4,
  step(r, p, dt) { move(r, along(p.kind, { ...p, V1: V0 }, ease(r.t / 4)).T, dt); },
  draw(c, p, t, live, r) {
    const q = { ...p, V1: V0 }, s = ease(t / 4), g = along(p.kind, q, s), end = along(p.kind, q, 1), start = along(p.kind, q, 0), out = end.V - V0;
    cylinder(c, 30, 52, 120, 200, clamp((g.V / 25) * 0.95, 0.06, 0.96), g.T, r, { load: t > 0 && t < 4 ? out : 0 });
    const heat = p.kind !== 'adiabatic' && t > 0 && t < 4 ? end.Q : 0;
    if (heat) for (const x of [60, 90, 120]) heat > 0 ? arrow(c, x, 298, x, 262, RED, 4, 12) : arrow(c, x, 262, x, 298, BLUE, 4, 12);
    if (p.kind === 'adiabatic') { line(c, [[24, 48], [24, 259], [156, 259], [156, 48]], '#d9a441', 6); text(c, 'insulated', 90, 279, { size: 13, color: '#9a6b00', align: 'center' }); }
    text(c, `${n(g.T, 0)} K   ${n(g.p, 0)} kPa`, 90, 18, { size: 14, bold: true, align: 'center' });
    const b = { x: 212, y: 16, w: 332, h: 268 }, { X, Y } = axes(c, b, Math.max(V0, end.V) * 1.2, Math.max(start.p, end.p) * 1.18), P = (k) => { const z = along(p.kind, q, k); return [X(z.V), Y(z.p)]; };
    shade(c, curve(P, 0, s), b.y + b.h, out >= 0 ? 'rgba(42,157,58,.24)' : 'rgba(224,123,0,.24)');
    line(c, curve(P), '#b9c3d1', 2, [5, 5]); if (s) line(c, curve(P, 0, s), BLUE, 3); dot(c, ...P(0), 4.5, INK); dot(c, ...P(s), 6.5, BLUE, '#fff', 2);
    if (Math.abs(g.W) > 60) text(c, `ΔW = ${joules(g.W)}`, (X(V0) + X(g.V)) / 2, b.y + b.h - 34, { size: 15, bold: true, align: 'center', color: out >= 0 ? '#1c7a2a' : '#a85c00', halo: true });
    base(c, 314); text(c, SAY[p.kind], 104, 336, { bold: true, max: 446 });
    text(c, `ΔQ = ${joules(g.Q)}      ΔW = ${joules(g.W)}      ΔU = ΔQ − ΔW = ${joules(g.dU)}`, 104, 356, { size: 13, color: SOFT, max: 446 });
  },
};

// ---- isothermal beside adiabatic, from the same start ----
const PAIR = [['isothermal', 'Isothermal', RED], ['adiabatic', 'Adiabatic', BLUE]];
const compareSim = {
  kit: 'physics', label: 'Isothermal and adiabatic', hint: 'The same gas, with and without heat: which curve is steeper?', H: 400, params: { V2: 25, T1: 400, gas: 'mono' },
  rows: [range('V2', 'End volume', 5, 30, 1, 'L'), range('T1', 'Start temperature', 250, 500, 10, 'K'), gasRow, { type: 'html', k: 'tip', html: 'Both start at 10 L. Try an end volume of 5 L: which one gets harder to squeeze?' }],
  end: () => 4,
  step(r, p, dt) { r.pair ||= [{}, {}]; PAIR.forEach(([k], i) => move(r.pair[i], along(k, { ...p, V1: V0 }, ease(r.t / 4)).T, dt)); },
  draw(c, p, t, live, r) {
    r.pair ||= [{}, {}]; const q = { ...p, V1: V0 }, s = ease(t / 4), out = p.V2 - V0, at = PAIR.map(([k]) => along(k, q, s)), ends = PAIR.map(([k]) => along(k, q, 1)), go = t > 0 && t < 4 && out;
    PAIR.forEach(([k, name, col], i) => {
      const x = 18 + i * 104, g = at[i]; text(c, name, x + 44, 16, { size: 14, bold: true, color: col, align: 'center' });
      cylinder(c, x, 54, 88, 160, clamp((g.V / 30) * 0.95, 0.06, 0.96), g.T, r.pair[i]);
      if (k === 'adiabatic') line(c, [[x - 5, 50], [x - 5, 220], [x + 93, 220], [x + 93, 50]], '#d9a441', 5); else { c.fillStyle = '#ffd9d3'; c.fillRect(x - 4, 217, 96, 22); text(c, 'reservoir', x + 44, 228, { size: 12, color: '#a3271b', align: 'center' }); if (go) for (const d of [4, 84]) out > 0 ? arrow(c, x + d, 236, x + d, 204, RED, 3.500, 11) : arrow(c, x + d, 204, x + d, 236, BLUE, 3.500, 11); }
      if (k === 'adiabatic') text(c, 'insulated', x + 44, 232, { size: 12, color: '#9a6b00', align: 'center' });
      [['T', `${n(g.T, 0)} K`], ['P', `${n(g.p, 0)} kPa`], ['ΔQ', joules(g.Q)], ['ΔW', joules(g.W)], ['ΔU', joules(g.dU)]].forEach(([a, v], j) => { text(c, a, x + 2, 258 + j * 17, { size: 13, color: SOFT }); text(c, v, x + 88, 258 + j * 17, { size: 13, bold: true, align: 'right' }); });
    });
    const b = { x: 276, y: 16, w: 268, h: 292 }, { X, Y } = axes(c, b, Math.max(V0, p.V2) * 1.12, Math.max(at[0].p, ...ends.map((e) => e.p), along('isothermal', q, 0).p) * 1.12);
    PAIR.forEach(([k, name, col], i) => { const P = (u) => { const z = along(k, q, u); return [X(z.V), Y(z.p)]; }; line(c, curve(P), col === RED ? '#f0b4b4' : '#b3c6ee', 2, [5, 5]); if (s) line(c, curve(P, 0, s), col, 3); dot(c, ...P(s), 6, col, '#fff', 2); });
    dot(c, X(V0), Y(along('isothermal', q, 0).p), 4.5, INK); const mid = (k) => { const z = along(k, q, 0.6); return [X(z.V), Y(z.p)]; }, [m0, m1] = [mid('isothermal'), mid('adiabatic')];
    if (Math.abs(out) > 2) { text(c, 'isothermal', m0[0] + (out > 0 ? 6 : -8), m0[1] + (out > 0 ? -14 : 12), { size: 13, color: RED, halo: true, align: out > 0 ? 'left' : 'right' }); text(c, 'adiabatic', m1[0] + (out > 0 ? -6 : 10), m1[1] + (out > 0 ? 14 : -4), { size: 13, color: BLUE, halo: true, align: out > 0 ? 'right' : 'left' }); }
    base(c, 342); text(c, !out ? 'Choose an end volume other than 10 L.' : out > 0 ? 'Adiabatic falls faster: the gas also cools as it grows.' : 'Adiabatic rises faster: the gas also heats up as it is squeezed.', 104, 364, { bold: true, max: 446 });
    text(c, `Isothermal: PV is constant.   Adiabatic: PV with V to the power γ is constant, γ = ${n(gammaOf(p.gas))}.`, 104, 384, { size: 13, color: SOFT, max: 446 });
  },
};

// ---- Carnot's engine ----
const LEG = 3.2, COL = [RED, ORANGE, BLUE, '#7a4fc9'], NAMES = ['Isothermal expansion', 'Adiabatic expansion', 'Isothermal compression', 'Adiabatic compression'];
const FORE = ['On the hot reservoir. Heat goes in, and the gas pushes the piston out.', 'Insulated. The gas still pushes out, so it cools to the cold temperature.', 'On the cold reservoir. The piston is pushed in, and heat goes out.', 'Insulated. Pushing in warms the gas back to the hot temperature.'];
const BACK = ['On the hot reservoir. The piston is pushed in, and heat goes into the hot reservoir.', 'Insulated. Pushing in warms the gas to the hot temperature.', 'On the cold reservoir. The gas grows and takes heat from the cold reservoir.', 'Insulated. The gas grows, so it cools to the cold temperature.'];
const backName = (i) => NAMES[i].replace(/expansion|compression/, (w) => (w === 'expansion' ? 'compression' : 'expansion'));
const carnotSim = {
  kit: 'physics', label: "Carnot's engine", hint: 'Four stages, one full cycle, forwards or backwards', H: 452, params: { Th: 500, Tc: 300, r: 2, back: false },
  rows: [{ type: 'acts', k: 'st', list: [['do:stage', 'Next stage']] }, range('Th', 'Hot reservoir, T₁', 400, 700, 10, 'K'), range('Tc', 'Cold reservoir, T₂', 250, 380, 10, 'K'), range('r', 'Stage a grows the gas by', 1.5, 3, 0.1, '×'), { type: 'check', k: 'back', label: 'Run it backwards' }, { type: 'html', k: 'tip', html: 'Backwards it is a fridge: work goes in, and heat moves from cold to hot.' }],
  end: () => 4 * LEG,
  act(r) { if (r.t >= 4 * LEG - 1e-6) r.t = 0; r.until = (Math.floor(r.t / LEG + 1e-6) + 1) * LEG; r.on = true; },
  step(r, p, dt) { if (r.until && r.t >= r.until - 1e-9) { r.t = r.until; r.until = 0; r.on = false; } move(r, carnot(p).at(clamp(r.t / LEG, 0, 4), p.back).T, dt); },
  draw(c, p, t, live, r) {
    const e = carnot(p), u0 = clamp(t / LEG, 0, 4), u = Math.abs(u0 - Math.round(u0)) < 1e-6 ? Math.round(u0) : u0, g = e.at(u, p.back), done = u >= 4, begun = t > 0, between = begun && !done && Number.isInteger(u);
    const i = between && !r.on ? (p.back ? g.i + 1 : g.i - 1) : g.i, Vm = e.V[2], moving = begun && !done && !(between && !r.on), grow = p.back ? i > 1 : i < 2; // paused exactly between stages: still talk about the one just done
    // engine: cylinder on a store
    cylinder(c, 34, 46, 128, 196, clamp((g.V / Vm) * 0.93, 0.06, 0.96), g.T, r, { load: moving ? (grow ? 1 : -1) : 0 });
    text(c, `${n(g.T, 0)} K   ${n(g.p, 0)} kPa`, 98, 14, { size: 14, bold: true, align: 'center' });
    const iso = i % 2 === 0, [fill, ink, label] = !iso ? ['#f3dfb3', '#7a5600', 'Insulated: no heat'] : i === 0 ? ['#ffc9c0', '#a3271b', `Hot reservoir ${n(p.Th, 0)} K`] : ['#c9dcff', '#1b4ab0', `Cold reservoir ${n(p.Tc, 0)} K`];
    c.fillStyle = fill; c.fillRect(20, 247, 156, 40); text(c, label, 98, 276, { size: 13, bold: true, color: ink, align: 'center' });
    if (iso && moving) { const into = (i === 0) !== p.back; for (const x of [58, 98, 138]) into ? arrow(c, x, 263, x, 226, i === 0 ? RED : BLUE, 4, 13) : arrow(c, x, 226, x, 263, i === 0 ? RED : BLUE, 4, 13); }
    // pressure and volume
    const b = { x: 226, y: 14, w: 318, h: 246 }, pm = e.leg(0, 0).p, { X, Y } = axes(c, b, Vm * 1.08, pm * 1.2), P = (k, s) => { const z = e.leg(k, s); return [X(z.V), Y(z.p)]; };
    if (done) { c.beginPath(); for (let k = 0; k < 4; k++) for (const q of curve((s) => P(k, s))) c.lineTo(...q); c.closePath(); c.fillStyle = p.back ? 'rgba(224,123,0,.22)' : 'rgba(42,157,58,.24)'; c.fill(); }
    for (let k = 0; k < 4; k++) { line(c, curve((s) => P(k, s)), '#c3cad4', 1.8, [5, 5]); const f = p.back ? [clamp(4 - u - k, 0, 1), 1] : [0, clamp(u - k, 0, 1)]; if (f[1] > f[0]) line(c, curve((s) => P(k, s), ...f), COL[k], 3.2); }
    '1234'.split('').forEach((l, k) => { const [x, y] = P(k, 0); dot(c, x, y, 4, INK); text(c, l, x + [11, 11, 4, -11][k], y + [-7, -7, -14, 11][k], { size: 14, bold: true, align: 'center', halo: true }); });
    [0, 1, 2, 3].forEach((k) => { const [x, y] = P(k, 0.5), a0 = P(k, 0), a1 = P(k, 1); if (Math.hypot(a1[0] - a0[0], a1[1] - a0[1]) < 45) return; const [dx, dy] = [[12, -11], [13, -11], [0, 14], [-13, 6]][k]; text(c, 'abcd'[k], x + dx, Math.min(y + dy, b.y + b.h - 8), { size: 13, bold: true, color: COL[k], align: 'center', halo: true }); });
    dot(c, X(g.V), Y(g.p), 6.5, COL[i], '#fff', 2);
    // the account
    const cell = (x, label, v, col) => { text(c, label, x, 304, { size: 12, color: SOFT }); text(c, v, x, 324, { size: 17, bold: true, color: col }); };
    cell(20, p.back ? 'Q₁ to hot' : 'Q₁ from hot', joules(Math.abs(g.hot)), RED); cell(158, p.back ? 'Q₂ from cold' : 'Q₂ to cold', joules(Math.abs(g.cold)), BLUE);
    cell(300, 'Work W by the gas so far', joules(g.W), g.W < 0 ? '#a85c00' : '#1c7a2a'); cell(450, 'Efficiency η', `${n(e.eff * 100, 1)}%`, INK);
    text(c, done ? (p.back ? `Work put in ${joules(e.net)} = the area inside. ${joules(e.Qc)} from cold + ${joules(e.net)} work = ${joules(e.Qh)} to hot.` : `Work out ${joules(e.net)} = the area inside = ${joules(e.Qh)} in − ${joules(e.Qc)} out.   ΔU = 0.`) : `η = 1 − T₂ / T₁ = 1 − ${n(p.Tc, 0)} / ${n(p.Th, 0)}`, 20, 350, { size: 13, color: INK, max: 520 });
    text(c, done ? `Reversible: Q₁ / T₁ = Q₂ / T₂ = ${n(e.Qh / p.Th)} J/K, so nothing is wasted.` : 'A slow, frictionless engine: at every moment it could turn round.', 20, 370, { size: 13, color: SOFT, max: 520 });
    base(c, 390); const no = p.back ? 4 - i : i + 1;
    text(c, done ? (p.back ? 'Back at state 1: a fridge, with every flow turned round.' : 'Back at state 1: one full cycle.') : !begun ? 'One cycle has four stages. Press Play, or Next stage.' : `${no} of 4: ${p.back ? backName(i) : NAMES[i]}`, 104, 414, { bold: true, max: 446, color: done || !begun ? INK : COL[i] });
    text(c, done ? (p.back ? 'The same amounts of heat and work as forwards, the other way.' : 'The gas is as it was. Part of the heat became work; the rest went to the cold.') : !begun ? 'Two reservoirs, one gas, one piston.' : (p.back ? BACK : FORE)[i], 104, 434, { size: 13, color: SOFT, max: 446 });
  },
};
export const THERMO = { uenergy: energySim, pvwork: workSim, isoadia: compareSim, carnot: carnotSim };
// In a PDF or picture, one that has not been started shows its finished diagram, not an empty graph.
for (const s of Object.values(THERMO)) { const draw = s.draw; s.draw = (c, p, t, live, r) => draw(c, p, live || t ? t : s.end(p), live, r); }
