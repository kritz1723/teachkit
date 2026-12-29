// Class 11, chapters 12 to 14: gas in a box, the reference circle, standing waves, beats, pulses.
import { sim, range, check, select, acts, foot, graph, ground, clamp, coil, n, line, arrow, text, dot, INK, SOFT, BLUE, RED, GREEN, ORANGE, PURPLE } from '../sims/simkit.js';
const PI = Math.PI, R = 8.314;

// ---- a gas in a box ----
const GAS = { He: ['Helium', 4], N2: ['Nitrogen', 28], O2: ['Oxygen', 32], CO2: ['Carbon dioxide', 44] };
export const speeds = (T, M) => ({ rms: Math.sqrt((3000 * R * T) / M), mean: Math.sqrt((8000 * R * T) / (PI * M)), top: Math.sqrt((2000 * R * T) / M) });
export const maxwell = (v, T, M) => { const a = M / (2000 * R * T); return 4 * PI * (a / PI) ** 1.5 * v * v * Math.exp(-a * v * v); };
// the same molecules every time: speed (as a part of the most likely speed), direction and place
const MOL = (() => { let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, nor = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * PI * rnd()); return Array.from({ length: 160 }, () => { const v = [nor(), nor(), nor()], a = rnd() * 2 * PI; return { u: Math.hypot(...v) / Math.SQRT2, a, x: rnd(), y: rnd() }; }); })();
const back = (q, L) => { const m = ((q % (2 * L)) + 2 * L) % (2 * L); return m > L ? 2 * L - m : m; };
const gasbox = sim({
  label: 'Gas in a box', hint: 'Heat it, squeeze it, and see the pressure and the spread of speeds', H: 400, params: { gas: 'N2', T: 300, V: 25, N: 1 },
  rows: [select('gas', 'Gas', Object.fromEntries(Object.entries(GAS).map(([k, v]) => [k, v[0]]))), range('T', 'Temperature', 100, 1000, 10, 'K'), range('V', 'Volume', 10, 40, 1, 'litres'), range('N', 'Amount', 0.25, 2, 0.25, 'mol')],
  end: () => 60,
  draw(c, p, t) {
    const M = GAS[p.gas][1], s = speeds(p.T, M), P = (p.N * R * p.T) / p.V, w = p.V * 6, h = 220, x0 = 18, y0 = 34, k = 0.11;
    c.fillStyle = '#f4f7fb'; c.fillRect(x0, y0, w, h); line(c, [[x0 + w, y0], [x0, y0], [x0, y0 + h], [x0 + w, y0 + h]], INK, 3); c.fillStyle = '#8f9bab'; c.fillRect(x0 + w, y0 + 1, 9, h - 2); c.fillRect(x0 + w + 9, y0 + h / 2 - 4, Math.max(0, 282 - x0 - w - 9), 8);
    for (let i = 0; i < Math.round(p.N * 40); i++) { const m = MOL[i], v = m.u * s.top * k, x = x0 + 5 + back(m.x * (w - 10) + v * Math.cos(m.a) * t, w - 10), y = y0 + 5 + back(m.y * (h - 10) + v * Math.sin(m.a) * t, h - 10), q = clamp(m.u * s.top / 1400, 0, 1); dot(c, x, y, 2.6 + Math.sqrt(M) * 0.28, `rgb(${Math.round(40 + 200 * q)},${Math.round(110 - 40 * q)},${Math.round(230 - 180 * q)})`); }
    text(c, 'red is fast, blue is slow', x0, y0 + h + 14, { size: 12, color: SOFT }); text(c, `P = ${n(P, 0)} kPa`, x0, 16, { bold: true, size: 17, color: RED }); text(c, `PV = μRT`, 160, 17, { size: 14, color: SOFT });
    const top = Math.max(2000, s.top * 2.6), hi = maxwell(s.top, p.T, M) * 1.2, g = graph(c, { x: 318, y: 36, w: 226, h: 214 }, [0, top], [0, hi], { nx: 4, ticks: false, xl: 'speed (m/s)' }), f = (v) => maxwell(v, p.T, M); g.fill(f, 0, top, 'rgba(31,91,216,.14)'); g.plot(f, { w: 3 }); text(c, 'how many molecules', 318, 26, { size: 12, color: SOFT });
    for (let v = 0; v <= top; v += top > 3500 ? 1000 : 500) text(c, String(v), g.X(v), 260, { size: 11, color: SOFT, align: 'center' });
    [['most likely', s.top, GREEN], ['mean', s.mean, ORANGE], ['rms', s.rms, RED]].forEach(([l, v, col], i) => { line(c, [[g.X(v), g.Y(f(v))], [g.X(v), 250]], col, 2); text(c, `${l}  ${n(v, 0)} m/s`, 322, 278 + i * 17, { size: 13, color: col, bold: true }); });
    text(c, `mean energy of one molecule = ³⁄₂ kT = ${n(2.0706 * (p.T / 100), 2)} × 10⁻²¹ J`, x0, 326, { size: 13 });
    foot(c, 400, 'Pressure is the push of molecules hitting the walls.', 'Hotter: they hit harder and more often. Smaller box: they hit more often.');
  },
});

// ---- SHM and the reference circle ----
export const shm = (p, t) => { const w = (2 * PI) / p.T, a = w * t + (p.phi * PI) / 180; return { w, a, x: p.A * Math.cos(a), v: -p.A * w * Math.sin(a), acc: -p.A * w * w * Math.cos(a) }; };
const refcircle = sim({
  label: 'Reference circle', hint: 'SHM is the shadow of a point going round a circle', H: 412, params: { A: 5, T: 4, phi: 0, show: 'x' },
  rows: [select('show', 'Graph', { x: 'Displacement', v: 'Velocity', a: 'Acceleration', e: 'Energy' }), range('A', 'Amplitude', 1, 6, 0.5, 'cm'), range('T', 'Period', 1, 8, 0.5, 's'), range('phi', 'Phase at the start', -180, 180, 15, '°')],
  end: (p) => p.T * 3,
  draw(c, p, t) {
    const q = shm(p, t), cx = 146, cy = 104, S = 14, r = p.A * S, px = cx + r * Math.cos(q.a), py = cy - r * Math.sin(q.a), y1 = 214;
    c.beginPath(); c.arc(cx, cy, r, 0, 2 * PI); c.strokeStyle = '#b9c0ca'; c.lineWidth = 1.8; c.stroke(); line(c, [[cx - 96, cy], [cx + 96, cy]], '#d5dae1', 1.2); line(c, [[cx, cy], [px, py]], BLUE, 2); line(c, [[px, py], [px, y1]], '#8a919b', 1.4, [5, 4]); if (r > 20) { c.beginPath(); const a = ((q.a % (2 * PI)) + 2 * PI) % (2 * PI); c.arc(cx, cy, 17, 0, -a, true); c.strokeStyle = ORANGE; c.lineWidth = 2; c.stroke(); } dot(c, px, py, 7, BLUE); text(c, 'ωt + φ', cx + 24, cy + 12, { size: 12, color: ORANGE, halo: true });
    line(c, [[cx - 100, y1 + 12], [cx + 100, y1 + 12]], INK, 1.6); for (const k of [-1, 0, 1]) { line(c, [[cx + k * r, y1 + 8], [cx + k * r, y1 + 16]], INK, 1.6); text(c, k ? (k > 0 ? 'A' : '−A') : '0', cx + k * r, y1 + 28, { size: 12, color: SOFT, align: 'center' }); } dot(c, px, y1, 9, '#f3b36b', INK, 2); if (Math.abs(q.v) > 0.05) arrow(c, px, y1 - 16, px + clamp(q.v * 5, -70, 70), y1 - 16, GREEN, 3); if (Math.abs(q.acc) > 0.05) arrow(c, px, y1 + 44, px + clamp(q.acc * 4, -80, 80), y1 + 44, RED, 3); text(c, 'v', cx - 124, y1 - 16, { color: GREEN, bold: true }); text(c, 'a', cx - 124, y1 + 44, { color: RED, bold: true });
    const end = p.T * 3, b = { x: 316, y: 24, w: 228, h: 250 };
    if (p.show === 'e') { const g = graph(c, b, [0, end], [0, 1.15], { ticks: false, yl: 'energy', xl: 'time (s)' }), K = (s) => Math.sin(shm(p, s).a) ** 2, U = (s) => 1 - K(s); for (const [f, col] of [[K, GREEN], [U, ORANGE], [() => 1, INK]]) { g.plot(f, { color: '#d5dae1', w: 1.4 }); g.plot(f, { to: t, color: col, w: 2.8 }); } text(c, 'kinetic', 330, 288, { size: 13, color: GREEN, bold: true }); text(c, 'potential', 396, 288, { size: 13, color: ORANGE, bold: true }); text(c, 'total', 474, 288, { size: 13, bold: true }); }
    else { const k = { x: 'x', v: 'v', a: 'acc' }[p.show], m = { x: p.A, v: p.A * q.w, a: p.A * q.w * q.w }[p.show], col = { x: BLUE, v: GREEN, a: RED }[p.show], g = graph(c, b, [0, end], [-m * 1.15, m * 1.15], { yl: { x: 'x (cm)', v: 'v (cm/s)', a: 'a (cm/s²)' }[p.show], xl: 'time (s)' }), f = (s) => shm(p, s)[k]; g.plot(f, { color: '#c3cad4', w: 1.6, dash: [5, 5] }); g.plot(f, { to: t, color: col, w: 3 }); dot(c, g.X(t), g.Y(f(t)), 6, col, '#fff', 2); }
    text(c, `x = ${n(q.x)} cm    v = ${n(q.v)} cm/s    a = ${n(q.acc)} cm/s²`, 540, 320, { size: 13, align: 'right' });
    foot(c, 412, `x = A cos(ωt + φ)     ω = 2π/T = ${n(q.w)} rad/s`, p.show === 'e' ? 'The total ½mω²A² never changes. Each part peaks twice in every period.' : 'a = −ω²x: always towards the middle, and largest at the ends, where v = 0.');
  },
});

// ---- standing waves on strings and in pipes ----
export const modeOf = (p) => { const m = p.kind === 'closed' ? 2 * p.n - 1 : p.n, lam = p.kind === 'closed' ? (4 * p.L) / m : (2 * p.L) / m; return { m, lam, f: p.v / lam }; };
const NM = { string: 'String, both ends fixed', open: 'Pipe, both ends open', closed: 'Pipe, one end closed' };
const standing = sim({
  label: 'Standing waves', hint: 'Harmonics on a string, and in open and closed pipes', params: { kind: 'string', n: 1, L: 0.5, v: 200 },
  controls: (p) => [select('kind', 'In a', NM), range('n', p.kind === 'closed' ? 'Mode' : 'Harmonic', 1, 6, 1, ''), range('L', 'Length', 0.2, 2, 0.05, 'm'), range('v', 'Speed of the wave', 100, 600, 10, 'm/s')],
  end: () => 40,
  draw(c, p, t) {
    const { m, lam, f } = modeOf(p), x0 = 50, w = 460, cy = 120, A = 58, k = (2 * PI * w) / ((lam / p.L) * w) / w, shape = (x) => (p.kind === 'string' ? Math.sin(k * x) : p.kind === 'open' ? Math.cos(k * x) : Math.sin(k * x)), q = Math.cos(2 * PI * 0.6 * t), run = (s) => Array.from({ length: 161 }, (_, i) => [x0 + (i / 160) * w, cy - s * A * shape((i / 160) * w)]);
    if (p.kind !== 'string') { c.fillStyle = '#f4f7fb'; c.fillRect(x0, cy - 72, w, 144); line(c, [[x0, cy - 72], [x0 + w, cy - 72]], INK, 4); line(c, [[x0, cy + 72], [x0 + w, cy + 72]], INK, 4); if (p.kind === 'closed') line(c, [[x0, cy - 74], [x0, cy + 74]], INK, 6); } else for (const s of [-1, 1]) { const x = s < 0 ? x0 : x0 + w; c.fillStyle = '#5f6b7a'; c.fillRect(x - 5, cy - 34, 10, 68); }
    line(c, run(1), '#b9c9ee', 1.6, [5, 5]); line(c, run(-1), '#b9c9ee', 1.6, [5, 5]); line(c, [[x0, cy], [x0 + w, cy]], '#d5dae1', 1.2); line(c, run(q), BLUE, 3.4);
    // nodes every half wave
    const half = w / m * (p.kind === 'closed' ? 2 : 1), n0 = p.kind === 'open' ? half / 2 : 0; for (let x = n0; x <= w + 1; x += half) { dot(c, x0 + x, cy, 5, RED); text(c, 'N', x0 + x, cy + 88, { size: 13, color: RED, bold: true, align: 'center' }); } for (let x = p.kind === 'open' ? 0 : half / 2; x <= w + 1; x += half) text(c, 'A', x0 + x, cy + 88, { size: 13, color: GREEN, bold: true, align: 'center' });
    if (p.kind !== 'string') { for (let i = 0; i <= 92; i++) { const u = (i / 92) * w, x = x0 + u + q * 13 * shape(u); line(c, [[x, 232], [x, 264]], '#6d8fd6', 1.6); } text(c, 'air layers: they bunch and spread most at N', x0, 278, { size: 12, color: SOFT }); text(c, 'N: still    A: moves most', x0 + w, 278, { size: 12, color: SOFT, align: 'right' }); }
    else { text(c, 'N: node, never moves', x0, 250, { size: 14, color: RED }); text(c, 'A: antinode, moves most', x0 + w, 250, { size: 14, color: GREEN, align: 'right' }); }
    const name = p.kind === 'closed' ? `harmonic ${m} (odd ones only)` : `harmonic ${m}`; text(c, `λ = ${p.kind === 'closed' ? `4L / ${m}` : `2L / ${m}`} = ${n(lam, 3)} m`, x0, 302, { size: 14 });
    foot(c, 372, `f = v / λ = ${n(f, 0)} Hz:  ${m === 1 ? 'the fundamental' : name}`, p.kind === 'closed' ? 'A closed end is always a node, an open end always an antinode, so only odd harmonics fit.' : 'All harmonics fit. Two waves going opposite ways make it. The motion here is slowed down.');
  },
});

// ---- beats ----
const beats = sim({
  label: 'Beats', hint: 'Two notes that are nearly the same: see it and hear it', H: 412, params: { f1: 256, f2: 260 },
  rows: [range('f1', 'First fork', 200, 300, 1, 'Hz'), range('f2', 'Second fork', 200, 300, 1, 'Hz'), acts('go', [['do:listen', '♪ Listen'], ['set:f1=256,f2=256', 'In tune']])],
  end: () => 1, rate: () => 0.08,
  act(r, p) { try { const C = window.AudioContext || window.webkitAudioContext, a = new C(), g = a.createGain(), T = a.currentTime; g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(0.18, T + 0.05); g.gain.setValueAtTime(0.18, T + 3.8); g.gain.linearRampToValueAtTime(0, T + 4); g.connect(a.destination); for (const f of [p.f1, p.f2]) { const o = a.createOscillator(); o.frequency.value = f; o.connect(g); o.start(T); o.stop(T + 4); } setTimeout(() => a.close(), 4300); } catch { /* no sound here */ } },
  draw(c, p, t) {
    const d = Math.abs(p.f1 - p.f2), y = (s, f) => Math.sin(2 * PI * f * s), X = (s) => 30 + s * 510, sum = 72; text(c, 'both together, for one second', 30, 14, { size: 12, color: SOFT });
    c.beginPath(); for (let i = 0; i <= 510; i++) { const e = 2 * Math.abs(Math.cos(PI * d * (i / 510))) * 26; c[i ? 'lineTo' : 'moveTo'](30 + i, sum - e); } for (let i = 510; i >= 0; i--) c.lineTo(30 + i, sum + 2 * Math.abs(Math.cos(PI * d * (i / 510))) * 26); c.closePath(); c.fillStyle = '#cdb9ee'; c.fill(); c.strokeStyle = PURPLE; c.lineWidth = 1.6; c.stroke(); line(c, [[30, sum], [540, sum]], '#8a919b', 1);
    if (d) for (let i = 0; i <= d; i++) if (d <= 14) text(c, 'loud', X(i / d), 134, { size: 11, color: PURPLE, align: i === 0 ? 'left' : i === d ? 'right' : 'center' }); const s0 = clamp(t, 0, 0.97); c.fillStyle = 'rgba(224,123,0,.35)'; c.fillRect(X(s0), 16, Math.max(3, 0.03 * 510), 110); text(c, 'close up of the orange part (0.03 s)', 30, 156, { size: 12, color: ORANGE });
    const Z = (f, cy, A, col, w) => line(c, Array.from({ length: 401 }, (_, i) => [62 + (i / 400) * 478, cy - A * f(s0 + (i / 400) * 0.03)]), col, w); Z((s) => Math.cos(2 * PI * p.f1 * s), 192, 20, BLUE, 2); Z((s) => Math.cos(2 * PI * p.f2 * s), 240, 20, ORANGE, 2); Z((s) => Math.cos(2 * PI * p.f1 * s) + Math.cos(2 * PI * p.f2 * s), 310, 19, PURPLE, 2.6);
    text(c, `${p.f1} Hz`, 8, 192, { size: 11, color: BLUE }); text(c, `${p.f2} Hz`, 8, 240, { size: 11, color: ORANGE }); text(c, 'sum', 8, 310, { size: 11, color: PURPLE });
    foot(c, 412, d ? `Beats = |f₁ − f₂| = ${d} each second` : 'The same frequency: no beats.', d > 10 ? 'More than about 10 each second: the ear no longer hears them one by one.' : 'Loud when the waves are in step, quiet when they are opposite. Musicians tune by this.');
  },
});

// ---- pulses on a rope ----
export function pulseAt(p, x, t) { const L = 10, w = 0.55, g = (q) => Math.exp(-(q * q) / (2 * w * w)), a = g(x - (1.5 + p.v * t)); return p.mode === 'two' ? a + p.h2 * g(x - (L - 1.5 - p.v * t)) : a + (p.mode === 'free' ? 1 : -1) * g(2 * L - x - (1.5 + p.v * t)); }
const pulse = sim({
  label: 'Pulses on a rope', hint: 'Reflection at a fixed or free end, and two pulses passing', params: { mode: 'fixed', v: 2, h2: 1 },
  controls: (p) => [select('mode', 'Show', { fixed: 'End tied to a wall', free: 'End free to slide', two: 'Two pulses meet' }), range('v', 'Speed', 1, 4, 0.5, 'm/s'), p.mode === 'two' && range('h2', 'Height of the second', -1.5, 1.5, 0.25, '×')].filter(Boolean),
  end: (p) => (p.mode === 'two' ? 7 : 16) / p.v,
  draw(c, p, t) {
    const X = (x) => 36 + x * 48, cy = 178, A = 72, pts = Array.from({ length: 241 }, (_, i) => [X(i / 24), cy - A * pulseAt(p, i / 24, t)]); line(c, [[36, cy], [516, cy]], '#d5dae1', 1.2, [5, 5]);
    if (p.mode === 'two') { const one = (f) => Array.from({ length: 241 }, (_, i) => [X(i / 24), cy - A * f(i / 24)]), g = (q) => Math.exp(-(q * q) / 0.605); line(c, one((x) => g(x - (1.5 + 2 * 0 + p.v * t))), '#8fb4ff', 2, [6, 5]); line(c, one((x) => p.h2 * g(x - (8.5 - p.v * t))), '#f0b77a', 2, [6, 5]); }
    line(c, pts, INK, 4); if (p.mode === 'fixed') { c.fillStyle = '#5f6b7a'; c.fillRect(516, 60, 16, 236); } if (p.mode === 'free') { line(c, [[516, 40], [516, 306]], '#8a919b', 5); c.beginPath(); c.arc(516, pts[240][1], 9, 0, 2 * PI); c.strokeStyle = RED; c.lineWidth = 4; c.stroke(); }
    const pos = 1.5 + p.v * t, dir = p.mode !== 'two' && pos > 10 ? -1 : 1, xx = dir > 0 ? pos : 20 - pos; if (Math.abs(xx - 10) > 0.8 || p.mode === 'two') { const up = p.mode === 'fixed' && dir < 0 ? 1 : -1; arrow(c, X(xx) - 20 * dir, cy + up * 100, X(xx) + 24 * dir, cy + up * 100, GREEN, 3); }
    if (p.mode === 'two') arrow(c, X(10 - pos) + 20, cy - (p.h2 < 0 ? -1 : 1) * 118, X(10 - pos) - 24, cy - (p.h2 < 0 ? -1 : 1) * 118, ORANGE, 3);
    const done = pos > 10.6; foot(c, 372, p.mode === 'two' ? 'The rope’s height is the sum of the two pulses.' : p.mode === 'fixed' ? (done ? 'It comes back upside down: a phase change of π.' : 'The pulse runs to the wall.') : done ? 'It comes back the same way up: no phase change.' : 'The pulse runs to the free end.', p.mode === 'two' ? 'They pass through each other unchanged. Dashed: each pulse alone.' : p.mode === 'fixed' ? 'The wall cannot move, so it pulls the rope the other way.' : 'The ring overshoots to twice the height, and sends the pulse back.');
  },
});
export const WAVES11 = { gasbox, refcircle, standing, beats, pulse };
