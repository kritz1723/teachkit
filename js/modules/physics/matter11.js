// Class 11, chapters 8 to 10: stretching a wire, pressure, flow, falling in oil, capillaries, heating, cooling, glowing.
import { sim, range, check, select, acts, foot, graph, poly, ground, clamp, snap, once, n, line, arrow, text, dot, grip, tex10, INK, SOFT, BLUE, RED, GREEN, ORANGE, PURPLE, G } from '../sims/simkit.js';
const PI = Math.PI, CLIP = (c, x, y, w, h, fn) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); fn(); c.restore(); };

// ---- stretch a wire until it breaks. Y in GPa, stresses in MPa ----
export const WIRES = { steel: ['Steel', 200, 300, 450, 0.2], copper: ['Copper', 110, 200, 300, 0.3], aluminium: ['Aluminium', 70, 100, 150, 0.15] };
export function wireAt(p, u) { // u from 0 to 1: a quarter of the way is elastic
  const [, Y, sy, su, eb] = WIRES[p.mat], ey = sy / (Y * 1000), q = clamp((u - 0.25) / 0.75, 0, 1), strain = u <= 0.25 ? (ey * u) / 0.25 : ey + (eb - ey) * q;
  const stress = u <= 0.25 ? Y * 1000 * strain : q < 0.7 ? sy + (su - sy) * (1 - (1 - q / 0.7) ** 2) : su - (su - sy) * 0.35 * ((q - 0.7) / 0.3) ** 2;
  const A = (PI * p.d * p.d) / 4; return { strain, stress, F: stress * A, ext: strain * p.L * 1000, set: u <= 0.25 ? 0 : (strain - stress / (Y * 1000)) * p.L * 1000, ey, sy, su, Y, broken: u >= 1 };
}
const stretch = sim({
  label: 'Stretch a wire', hint: 'Load a wire until it breaks and read its stress and strain', H: 400, params: { mat: 'steel', L: 2, d: 1 },
  rows: [select('mat', 'Wire', { steel: 'Steel', copper: 'Copper', aluminium: 'Aluminium' }), range('L', 'Length', 0.5, 4, 0.5, 'm'), range('d', 'Diameter', 0.2, 2, 0.1, 'mm')],
  end: () => 14,
  draw(c, p, t) {
    const u = t / 14, w = wireAt(p, u), b = { x: 214, y: 24, w: 332, h: 260 }, top = w.su * 1.15, X = (v) => b.x + v * 0.94 * b.w, Y = (s) => b.y + b.h - (s / top) * b.h, P = (v) => [X(v), Y(wireAt(p, v).stress)];
    c.fillStyle = '#fafbfc'; c.fillRect(b.x, b.y, b.w, b.h); c.fillStyle = 'rgba(42,157,58,.10)'; c.fillRect(b.x, b.y, X(0.25) - b.x, b.h); line(c, [[b.x, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]], '#8a919b', 1.5);
    const curve = (a, z) => Array.from({ length: 81 }, (_, i) => P(a + ((z - a) * i) / 80)); line(c, curve(0, 1), '#c3cad4', 1.8, [5, 5]); if (u) line(c, curve(0, u), BLUE, 3.2); dot(c, ...P(u), 6, BLUE, '#fff', 2);
    text(c, 'stress (MPa)', b.x + 6, 12, { size: 12, color: SOFT }); text(c, 'strain (elastic part drawn wider)', b.x + b.w, b.y + b.h + 14, { size: 12, color: SOFT, align: 'right' }); for (const s of [w.sy, w.su]) { line(c, [[b.x - 4, Y(s)], [b.x, Y(s)]], INK, 1.5); text(c, String(s), b.x - 7, Y(s), { size: 12, align: 'right' }); }
    text(c, 'elastic', X(0.125), b.y + b.h - 12, { size: 12, color: GREEN, align: 'center' }); for (const [v, s, dy] of [[0.25, 'yield point', 18], [0.775, 'greatest stress', -12], [1, 'breaks', 16]]) { const [x, y] = P(v); dot(c, x, y, 4, INK); text(c, s, x + (v === 1 ? 0 : 6), y + dy, { size: 12, halo: true, align: v === 1 ? 'right' : v > 0.5 ? 'center' : 'left' }); }
    if (u > 0.27 && !w.broken) { const back = X(u) - (X(0.25) - b.x) * (w.stress / w.sy); line(c, [P(u), [back, Y(0)]], ORANGE, 2, [4, 4]); }
    // the wire
    line(c, [[30, 24], [150, 24]], INK, 6); const y1 = 150 + u * 66, neck = u > 0.78 ? (u - 0.78) / 0.22 : 0, wd = 3 + p.d * 2; if (w.broken) { line(c, [[90, 26], [90, 92]], '#b87333', wd); line(c, [[90, 236], [90, 250]], '#b87333', wd); } else { line(c, [[90, 26], [90, 88]], '#b87333', wd); line(c, [[90, 88], [90, 100 + u * 20]], '#b87333', wd * (1 - neck * 0.6)); line(c, [[90, 100 + u * 20], [90, y1]], '#b87333', wd); }
    const wy = w.broken ? 250 : y1, side = 30 + (w.stress / w.su) * 28; c.fillStyle = '#5f6b7a'; c.fillRect(90 - side / 2, wy, side, side * 0.7); text(c, w.broken ? '' : `${n(w.F / G, 1)} kg`, 90, wy + side * 0.7 + 12, { size: 13, align: 'center', bold: true });
    text(c, `F ${n(w.F, 0)} N`, 14, 300, { size: 13 }); text(c, `ΔL ${n(w.ext)} mm`, 14, 318, { size: 13 }); text(c, `strain ${w.strain ? w.strain.toPrecision(3) : 0}`, 214, 318, { size: 13 }); text(c, `stress ${n(w.stress, 0)} MPa`, 370, 318, { size: 13 }); if (w.ey) line(c, [], INK);
    foot(c, 400, w.broken ? 'It broke.' : u <= 0.25 ? `Elastic: stress ÷ strain = Y = ${w.Y} GPa` : 'Plastic: it no longer springs all the way back.', u <= 0.25 ? 'Take the load off here and it returns to its first length (Hooke’s law).' : w.broken ? 'A ductile wire stretches a lot before it breaks; a brittle one breaks near the yield point.' : `Let go now and it follows the orange line: ${n(w.set, 1)} mm longer for good.`);
  },
});

// ---- pressure with depth ----
const LIQ = { water: ['Water', 1000, 'rgba(90,150,235,.35)'], oil: ['Oil', 800, 'rgba(235,190,60,.40)'], sea: ['Sea water', 1030, 'rgba(60,130,190,.38)'], mercury: ['Mercury', 13600, 'rgba(140,150,160,.65)'] }, names = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v[0]]));
const pdepth = sim({
  label: 'Pressure in a liquid', hint: 'Drag the probe: depth matters, the shape of the vessel does not', still: true, params: { liq: 'water', h: 4, x: 1 },
  rows: [select('liq', 'Liquid', names(LIQ)), range('h', 'Depth', 0, 10, 0.1, 'm')],
  draw(c, p, t, live) {
    const [name, rho, col] = LIQ[p.liq], y0 = 60, S = 22, yb = y0 + 10 * S, shapes = [[[30, 40], [30, yb], [150, yb], [150, 40]], [[180, 40], [222, yb], [290, yb], [332, 40]], [[420, 40], [362, yb], [530, yb], [472, 40]]];
    for (const s of shapes) { const f = (y, k) => { const [a, b] = k ? [s[3], s[2]] : [s[0], s[1]]; return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]); }; poly(c, [[f(y0, 0), y0], [f(yb, 0), yb], [f(yb, 1), yb], [f(y0, 1), y0]], col, null); line(c, s, INK, 3); }
    for (let i = 0; i <= 10; i += 2) text(c, i + ' m', 12, y0 + i * S, { size: 11, color: SOFT, align: 'center' });
    const y = y0 + p.h * S; line(c, [[24, y], [540, y]], RED, 1.4, [6, 5]); const gauge = (rho * G * p.h) / 1000, X = [90, 256, 446]; X.forEach((x, i) => { dot(c, x, y, 7, i === p.x ? RED : '#fff', RED, 2); const q = 10 + clamp(p.h * 2.2, 2, 24); if (i === p.x) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) arrow(c, x + dx * (q + 12), y + dy * (q + 12), x + dx * 10, y + dy * 10, RED, 2.4, 8); }); if (live) grip(c, X[p.x], y);
    text(c, 'the same pressure in every vessel at this depth', 540, Math.min(y + 14, 300), { size: 12, color: RED, align: 'right', halo: true });
    foot(c, 372, `ρgh = ${n(rho, 0)} × 9.8 × ${n(p.h, 1)} = ${n(gauge, 1)} kPa    with air above: ${n(gauge + 101.3, 1)} kPa`, 'It pushes equally in every direction. The width and shape of the vessel make no difference.', 16);
  },
  grips: (p) => [['h', [90, 256, 446][p.x], 60 + p.h * 22]], drag: (p, k, x, y) => ({ h: clamp(snap((y - 60) / 22, 0.1), 0, 10), x: x < 165 ? 0 : x < 347 ? 1 : 2 }),
});

// ---- hydraulic lift ----
const lift = sim({
  label: 'Hydraulic lift', hint: 'A small push lifts a car', params: { F: 200, a1: 20, a2: 1000, m: 900 },
  rows: [range('F', 'Push on the small piston', 0, 600, 10, 'N'), range('a1', 'Small piston', 10, 100, 5, 'cm²'), range('a2', 'Large piston', 200, 2000, 50, 'cm²'), range('m', 'Load', 100, 2000, 50, 'kg')],
  end: () => 5,
  draw(c, p, t) {
    const F2 = (p.F * p.a2) / p.a1, W = p.m * G, up = F2 >= W - 1e-6, k = up ? t / 5 : 0, w1 = 14 + Math.sqrt(p.a1) * 3.4, w2 = 60 + Math.sqrt(p.a2) * 3, d1 = k * 66, d2 = Math.max(k * 66 * (p.a1 / p.a2), k * 1.4), x1 = 90, x2 = 390, yb = 296, y1 = 170 + d1, y2 = 206 - d2, col = 'rgba(224,150,40,.45)';
    c.fillStyle = col; c.fillRect(x1 - w1 / 2, y1, w1, yb - y1); c.fillRect(x2 - w2 / 2, y2, w2, yb - y2); c.fillRect(x1 + w1 / 2, yb - 26, x2 - x1 - w1 / 2 - w2 / 2, 26); line(c, [[x1 - w1 / 2, 110], [x1 - w1 / 2, yb], [x2 + w2 / 2, yb], [x2 + w2 / 2, 150]], INK, 3); line(c, [[x1 + w1 / 2, 110], [x1 + w1 / 2, yb - 26], [x2 - w2 / 2, yb - 26], [x2 - w2 / 2, 150]], INK, 3);
    c.fillStyle = '#5f6b7a'; c.fillRect(x1 - w1 / 2 + 2, y1 - 9, w1 - 4, 9); c.fillRect(x1 - 3, y1 - 60, 6, 52); c.fillRect(x2 - w2 / 2 + 2, y2 - 11, w2 - 4, 11);
    c.fillStyle = BLUE; c.beginPath(); c.roundRect(x2 - 62, y2 - 45, 124, 24, 7); c.fill(); c.beginPath(); c.roundRect(x2 - 34, y2 - 66, 72, 26, 9); c.fill(); dot(c, x2 - 36, y2 - 20, 9, INK); dot(c, x2 + 36, y2 - 20, 9, INK); if (p.F) { arrow(c, x1, y1 - 60 - 20 - p.F / 12, x1, y1 - 62, RED, 4, 12); text(c, `F₁ = ${p.F} N`, x1 + 14, y1 - 76, { color: RED, bold: true }); }
    arrow(c, x2 + w2 / 2 + 22, y2 + 30, x2 + w2 / 2 + 22, y2 + 30 - 20 - Math.min(F2 / 300, 90), GREEN, 4, 12); text(c, `F₂ = ${n(F2, 0)} N`, x2, y2 - 100, { color: GREEN, bold: true, align: 'center' }); text(c, `weight ${n(W, 0)} N`, x2, y2 - 80, { bold: true, align: 'center' });
    text(c, `pressure ${n((p.F / p.a1) * 10, 1)} kPa everywhere in the oil`, 208, yb + 13, { size: 12, color: '#8a5a00', align: 'center' });
    foot(c, 372, up ? 'It lifts the car.' : `Not enough: it needs F₁ = ${n((W * p.a1) / p.a2, 0)} N`, up && t ? `Work in = work out: F₁ goes down ${n((k * 50), 0)} cm, the car rises ${n((k * 50 * p.a1) / p.a2)} cm.` : `F₂ / F₁ = A₂ / A₁ = ${n(p.a2 / p.a1, 0)} (Pascal’s law)`);
  },
});

// ---- flow in a pipe ----
export function pipeFlow(p) { const v1 = p.Q / p.a1 / 0.1, v2 = p.Q / p.a2 / 0.1, P1 = 30; return { v1, v2, P1, P2: P1 + 0.5 * (v1 * v1 - v2 * v2) - G * p.dh }; } // litres/s, cm² → m/s; pressures in kPa above the air's
const bernoulli = sim({
  label: 'Flow in a pipe', hint: 'Water speeds up where the pipe narrows. In a level pipe its pressure drops there', H: 400, params: { Q: 4, a1: 20, a2: 10, dh: 0 },
  rows: [range('Q', 'Flow', 1, 8, 0.5, 'litres/s'), range('a1', 'Wide part', 15, 30, 1, 'cm²'), range('a2', 'Narrow part', 8, 30, 1, 'cm²'), range('dh', 'Second part higher by', 0, 1.5, 0.1, 'm')],
  end: () => 30, rate: () => 0.5,
  draw(c, p, t) {
    const f = pipeFlow(p), r1 = Math.sqrt(p.a1) * 7, r2 = Math.sqrt(p.a2) * 7, y1 = 252, y2 = 252 - p.dh * 50, s = (x) => { const q = clamp((x - 220) / 100, 0, 1); return q * q * (3 - 2 * q); }, R = (x) => r1 + (r2 - r1) * s(x), Yc = (x) => y1 + (y2 - y1) * s(x), xs = Array.from({ length: 57 }, (_, i) => i * 10);
    const tube = (x, P, label) => { const top = Yc(x) - R(x), h = clamp(P * 4.4, 0, top - 16); c.fillStyle = 'rgba(90,150,235,.45)'; c.fillRect(x - 8, top - h, 16, h + 3); line(c, [[x - 8, top + 2], [x - 8, 14]], INK, 2); line(c, [[x + 8, 14], [x + 8, top + 2]], INK, 2); text(c, `${label} = ${n(P, 1)} kPa`, x + 15, clamp(top - h, 24, top - 12), { size: 14, bold: true, color: P < 0 ? RED : BLUE, halo: true }); };
    tube(110, f.P1, 'P₁'); tube(420, f.P2, 'P₂');
    c.beginPath(); xs.forEach((x, i) => (i ? c.lineTo(x, Yc(x) - R(x)) : c.moveTo(x, Yc(x) - R(x)))); [...xs].reverse().forEach((x) => c.lineTo(x, Yc(x) + R(x))); c.closePath(); c.fillStyle = 'rgba(90,150,235,.30)'; c.fill(); for (const k of [-1, 1]) line(c, xs.map((x) => [x, Yc(x) + k * R(x)]), INK, 3);
    // drops: position from the volume that has gone past, so they really bunch and spread
    const vol = once('pipe', { a1: p.a1, a2: p.a2 }, () => { const o = [0]; for (let x = 0; x < 560; x++) o.push(o[x] + R(x) ** 2); return o; }), total = vol[560], per = total / 26, shift = (t * f.v1 * 60 * r1 * r1) % per;
    for (let i = 0; i < 26; i++) { const V = i * per + shift; let lo = 0, hi = 560; while (hi - lo > 1) { const m = (lo + hi) >> 1; vol[m] <= V ? (lo = m) : (hi = m); } const x = lo + (V - vol[lo]) / (vol[hi] - vol[lo]); for (const k of [-0.62, 0, 0.62]) dot(c, x, Yc(x) + k * R(x), 3, BLUE); }
    arrow(c, 60, y1 + r1 + 16, 60 + f.v1 * 14, y1 + r1 + 16, GREEN, 3); text(c, `v₁ = ${n(f.v1)} m/s`, 70 + f.v1 * 14, y1 + r1 + 17, { size: 14, color: GREEN, bold: true }); arrow(c, 370, y2 + r2 + 16, 370 + f.v2 * 14, y2 + r2 + 16, GREEN, 3); text(c, `v₂ = ${n(f.v2)} m/s`, Math.min(380 + f.v2 * 14, 446), y2 + r2 + 17, { size: 14, color: GREEN, bold: true, halo: true });
    foot(c, 400, `A₁v₁ = A₂v₂ = ${n(p.Q, 1)} litres each second`, f.P2 < 0 ? 'P₂ is below the pressure of the air: a side hole would suck air in, as in a sprayer.' : 'P + ½ρv² + ρgh is the same all along the pipe (Bernoulli). Pressures are above the air’s.');
  },
});

// ---- a ball falling in a thick liquid ----
const OIL = { glycerine: ['Glycerine', 1.4, 1260, 'rgba(235,205,120,.35)'], castor: ['Castor oil', 1.0, 960, 'rgba(235,190,60,.40)'], honey: ['Honey', 10, 1420, 'rgba(225,150,30,.5)'] }, BALL = { steel: ['Steel', 7800, '#8f9bab'], glass: ['Glass', 2500, '#bfe3ee'], alu: ['Aluminium', 2700, '#d5dae1'] };
export function stokes(p) { const [, eta, s] = OIL[p.liq], rho = BALL[p.ball][1], r = p.r / 1000, V = (4 / 3) * PI * r ** 3; return { vt: (2 * r * r * (rho - s) * G) / (9 * eta), tau: (2 * r * r * rho) / (9 * eta), W: V * rho * G, B: V * s * G, k: 6 * PI * eta * r }; }
const terminal = sim({
  label: 'Falling in thick oil', hint: 'Drag grows with speed until the ball stops speeding up', H: 400, params: { ball: 'steel', liq: 'glycerine', r: 2 },
  rows: [select('ball', 'Ball', names(BALL)), select('liq', 'Liquid', names(OIL)), range('r', 'Radius', 0.5, 3, 0.1, 'mm')],
  end: (p) => stokes(p).tau * 6, rate: (p) => stokes(p).tau * 0.75,
  draw(c, p, t) {
    const s = stokes(p), v = s.vt * (1 - Math.exp(-t / s.tau)), far = s.vt * (5 * s.tau + s.tau * Math.exp(-6)), d = s.vt * (t - s.tau * (1 - Math.exp(-t / s.tau))), y = 66 + (d / far) * 180, F = s.k * v, q = 74 / s.W, x = 104, rr = 9 + p.r * 4;
    c.fillStyle = OIL[p.liq][3]; c.fillRect(30, 40, 150, 290); line(c, [[30, 14], [30, 330], [180, 330], [180, 14]], INK, 3); text(c, 'close up', 36, 28, { size: 12, color: SOFT });
    dot(c, x, y, rr, BALL[p.ball][2], INK, 2); arrow(c, x, y, x, y + s.W * q, RED, 3.4); arrow(c, x - 7, y, x - 7, y - Math.max(s.B * q, 9), BLUE, 3.4); if (F * q > 5) arrow(c, x + 7, y, x + 7, y - F * q, ORANGE, 3.4);
    [['Weight', s.W, RED], ['Upthrust', s.B, BLUE], ['Drag 6πηrv', F, ORANGE]].forEach(([l, f, col], i) => { text(c, l, 204, 26 + i * 22, { size: 13, color: col, bold: true }); text(c, `${n(f * 1000, 3)} mN`, 390, 26 + i * 22, { size: 13, align: 'right' }); });
    const T = 6 * s.tau * 1000, vm = s.vt * 1000, g = graph(c, { x: 252, y: 108, w: 288, h: 204 }, [0, T], [0, vm * 1.2], { yl: 'speed (mm/s)', xl: 'time (ms)' }), f = (ms) => vm * (1 - Math.exp(-ms / 1000 / s.tau)); line(c, [[252, g.Y(vm)], [540, g.Y(vm)]], PURPLE, 1.6, [6, 5]); g.plot(f, { color: '#c3cad4', w: 1.6, dash: [5, 5] }); g.plot(f, { to: t * 1000, color: GREEN, w: 3 }); dot(c, g.X(t * 1000), g.Y(f(t * 1000)), 5, GREEN);
    foot(c, 400, `Terminal velocity = ${n(vm, vm < 10 ? 2 : 1)} mm/s     now ${n(v * 1000, vm < 10 ? 2 : 1)} mm/s`, t > 4.5 * s.tau ? 'Weight = upthrust + drag, so it no longer speeds up.' : 'Weight is larger than upthrust + drag, so it speeds up. Very slow motion.');
  },
});

// ---- capillary rise ----
const CAP = { water: ['Water in glass', 0.072, 0, 1000, 'rgba(90,150,235,.45)'], alcohol: ['Alcohol in glass', 0.022, 0, 790, 'rgba(190,130,220,.40)'], mercury: ['Mercury in glass', 0.465, 140, 13600, 'rgba(120,130,140,.75)'] };
export const rise = (liq, r) => { const [, S, a, rho] = CAP[liq]; return (2 * S * Math.cos((a * PI) / 180)) / (rho * G * (r / 1000)) * 1000; }; // mm, r in mm
const capillary = sim({
  label: 'Capillary rise', hint: 'Water climbs in a narrow tube; mercury goes down', still: true, params: { liq: 'water', r: 0.5 },
  rows: [select('liq', 'Liquid', names(CAP)), range('r', 'Radius of the thin tube', 0.2, 1, 0.05, 'mm')],
  draw(c, p) {
    const [, S, ang, , col] = CAP[p.liq], up = ang < 90, y0 = up ? 252 : 120, tubes = [p.r, p.r * 2, p.r * 4], big = Math.abs(rise(p.liq, p.r)), k = Math.min(p.liq === 'mercury' ? 8 : 200 / 75, 190 / big);
    c.fillStyle = col; c.fillRect(24, y0, 330, 310 - y0); line(c, [[24, 40], [24, 310], [354, 310], [354, 40]], INK, 3);
    tubes.forEach((r, i) => { const h = rise(p.liq, r), x = [90, 180, 290][i], w = 7 + r * 9, y = y0 - h * k; c.fillStyle = '#fff'; c.fillRect(x - w, up ? y - 2 : y0 - 1, 2 * w, up ? y0 - y : y - y0 + 2); c.fillStyle = col; const b = up ? w * 0.8 : -w * 0.55; c.beginPath(); c.moveTo(x - w, y - (up ? b : 0)); c.quadraticCurveTo(x, y + b * (up ? 1 : 1), x + w, y - (up ? b : 0)); c.lineTo(x + w, up ? y0 : 296); c.lineTo(x - w, up ? y0 : 296); c.closePath(); if (up) c.fill(); else { c.save(); c.clip(); c.restore(); c.fillStyle = '#fff'; c.fillRect(x - w, y0 - 1, 2 * w, Math.max(0, y - y0) + 1); c.fillStyle = 'rgba(120,130,140,.75)'; c.beginPath(); c.moveTo(x - w, y + 1); c.quadraticCurveTo(x, y - w * 0.9, x + w, y + 1); c.closePath(); c.fill(); } for (const q of [-w, w]) line(c, [[x + q, 26], [x + q, 296]], INK, 2.4); text(c, `${h > 0 ? '+' : '−'}${n(Math.abs(h), 1)} mm`, x, up ? y - 22 : y0 - 16, { size: 13, bold: true, align: 'center', halo: true }); text(c, `r = ${n(r)}`, x, 14, { size: 12, color: SOFT, align: 'center' }); });
    const X = 456, Y = 150, w = 56; text(c, 'close up of the edge', X, 22, { size: 12, color: SOFT, align: 'center' }); for (const q of [-w, w]) line(c, [[X + q, 40], [X + q, 260]], INK, 4); c.fillStyle = col; c.beginPath(); c.moveTo(X - w, up ? Y - 46 : Y + 34); c.quadraticCurveTo(X, up ? Y + 60 : Y - 46, X + w, up ? Y - 46 : Y + 34); c.lineTo(X + w, 260); c.lineTo(X - w, 260); c.closePath(); c.fill();
    const e = Y + (up ? -46 : 34), dir = up ? -1 : 1; for (const q of [-1, 1]) arrow(c, X + q * w, e, X + q * w, e + dir * 40, RED, 3.4); text(c, 'pull of the edge', X, e + dir * 40 + (up ? -10 : 14), { size: 12, color: RED, align: 'center', halo: true }); text(c, `angle of contact ${ang}°`, X, 276, { size: 13, align: 'center' }); text(c, `S = ${S} N/m`, X, 296, { size: 13, align: 'center' });
    foot(c, 372, `h = 2S cos θ / (ρ g r) = ${n(rise(p.liq, p.r), 1)} mm in the thin tube`, up ? 'Half the radius, twice the height.' : 'Angle of contact above 90°: cos θ is negative, so the level goes down.', 16);
  },
});

// ---- heat ice until it is steam ----
export function heatAt(p, t) { // c in kJ/kg K, L in kJ/kg
  let q = (p.P * t) / 1000 / p.m; const S = [['Ice warms up', 2.1 * 20, (e) => -20 + e / 2.1, 0], ['Ice melts', 335, () => 0, 1], ['Water warms up', 4.19 * 100, (e) => e / 4.19, 2], ['Water boils', 2256, () => 100, 3], ['Steam heats up', 2.0 * 20, (e) => 100 + e / 2, 4]];
  for (const [name, need, T, i] of S) { if (q <= need || i === 4) { const e = Math.min(q, need); return { name, T: T(e), i, part: e / need }; } q -= need; }
}
export const heatTotal = (p) => ((42 + 335 + 419 + 2256 + 40) * p.m * 1000) / p.P;
const heating = sim({
  label: 'Ice to steam', hint: 'Heat ice steadily. Why does the temperature stop twice?', H: 400, params: { m: 0.1, P: 500 },
  rows: [range('m', 'Mass of ice', 0.05, 0.5, 0.05, 'kg'), range('P', 'Heater', 100, 2000, 100, 'W')],
  end: heatTotal, rate: (p) => heatTotal(p) / 18,
  draw(c, p, t) {
    const s = heatAt(p, t), T = heatTotal(p), g = graph(c, { x: 236, y: 24, w: 308, h: 272 }, [0, T / 60], [-30, 130], { yl: 'temperature (°C)', xl: 'time (min)' }), f = (m) => heatAt(p, m * 60).T;
    const m1 = (42 * p.m * 1000) / p.P / 60, all = [0, m1, m1 + (335 * p.m * 1000) / p.P / 60, m1 + (754 * p.m * 1000) / p.P / 60, m1 + (3010 * p.m * 1000) / p.P / 60, T / 60], pts = (to) => [...all.filter((q) => q < to), to].map((q) => [g.X(q), g.Y(f(q))]); line(c, pts(T / 60), '#c3cad4', 1.8, [5, 5]); line(c, pts(t / 60), RED, 3.4); dot(c, g.X(t / 60), g.Y(s.T), 6, RED, '#fff', 2);
    text(c, 'melting', g.X((all[1] + all[2]) / 2), g.Y(0) + 14, { size: 12, color: SOFT, align: 'left', halo: true }); text(c, 'boiling', g.X((all[3] + all[4]) / 2), g.Y(100) - 12, { size: 12, color: SOFT, align: 'center', halo: true });
    // beaker
    line(c, [[40, 90], [40, 268], [190, 268], [190, 90]], INK, 3); const water = s.i === 0 ? 0 : s.i === 1 ? s.part : s.i === 2 ? 1 : s.i === 3 ? 1 - s.part : 0, ice = s.i === 0 ? 1 : s.i === 1 ? 1 - s.part : 0, h = 110 * (water + 0.0001); c.fillStyle = 'rgba(90,150,235,.45)'; c.fillRect(42, 266 - h, 146, h);
    for (let k = 0; k < 6; k++) { const w = 40 * Math.sqrt(ice); if (w < 5) continue; const x = 48 + (k % 3) * 46, y = Math.min(266 - w, 266 - h + (ice < 1 ? -w * 0.2 : 0) - (ice === 1 ? w : 0)) - Math.floor(k / 3) * (w + 3) * (ice > 0.5 ? 1 : 0); c.fillStyle = 'rgba(205,232,250,.95)'; c.strokeStyle = '#7fb2d8'; c.lineWidth = 1.6; c.fillRect(x, y, w, w); c.strokeRect(x, y, w, w); }
    if (s.i >= 3) for (let k = 0; k < 7; k++) { const ph = (t / (T / 18) * 0.8 + k * 0.37) % 1; if (s.i === 3) dot(c, 56 + ((k * 47) % 120), 262 - ph * h, 3 + ph * 4, 'rgba(255,255,255,.8)', '#8fb4e8', 1); dot(c, 70 + ((k * 31) % 90) + Math.sin(ph * 6 + k) * 8, 90 - ph * 70, 7 + ph * 8, `rgba(170,180,190,${0.35 * (1 - ph)})`); }
    for (let k = 0; k < 4; k++) { const x = 70 + k * 30; c.beginPath(); c.moveTo(x - 8, 300); c.quadraticCurveTo(x - 6, 284, x, 274); c.quadraticCurveTo(x + 6, 284, x + 8, 300); c.closePath(); c.fillStyle = '#ff9a3c'; c.fill(); } text(c, `${n(s.T, 0)} °C`, 115, 44, { size: 26, bold: true, align: 'center', color: RED });
    text(c, `heat given ${n((p.P * t) / 1000, 0)} kJ`, 115, 322, { size: 13, align: 'center' }); text(c, `${n(t / 60, 1)} min`, 540, 322, { size: 13, align: 'right' });
    foot(c, 400, s.name + (s.i % 2 ? ': the temperature does not change' : ''), s.i % 2 ? `The heat pulls the molecules apart: Q = mL, L = ${s.i === 1 ? '335' : '2256'} kJ/kg` : `The molecules move faster: Q = mcΔT, c = ${['2.1', '', '4.19', '', '2.0'][s.i]} kJ/kg K`);
  },
});

// ---- Newton's law of cooling ----
export const coolT = (p, t) => p.Ts + (p.T0 - p.Ts) * Math.exp(-p.k * t); // minutes
const cooling = sim({
  label: 'Cooling of hot water', hint: 'The hotter it is than the room, the faster it cools', params: { T0: 90, Ts: 25, k: 0.06, log: false },
  rows: [range('T0', 'Start temperature', 40, 100, 1, '°C'), range('Ts', 'Room', 0, 35, 1, '°C'), range('k', 'Cup lets heat out', 0.02, 0.15, 0.01, '/min'), check('log', 'Plot ln(T − Tₛ): a straight line')],
  end: () => 60, rate: () => 5,
  draw(c, p, t) {
    const T = coolT(p, t), g = p.log ? graph(c, { x: 236, y: 20, w: 308, h: 280 }, [0, 60], [-1, 5], { yl: 'ln(T − Tₛ)', xl: 'time (min)' }) : graph(c, { x: 236, y: 20, w: 308, h: 280 }, [0, 60], [0, 105], { yl: 'temperature (°C)', xl: 'time (min)' }), f = (q) => (p.log ? Math.log(coolT(p, q) - p.Ts) : coolT(p, q));
    if (!p.log) { line(c, [[236, g.Y(p.Ts)], [544, g.Y(p.Ts)]], BLUE, 1.6, [6, 5]); text(c, 'room', 540, g.Y(p.Ts) + 11, { size: 12, color: BLUE, align: 'right', halo: true }); } g.plot(f, { color: '#c3cad4', w: 1.6, dash: [5, 5] }); g.plot(f, { to: t, color: RED, w: 3.2 }); dot(c, g.X(t), g.Y(f(t)), 6, RED, '#fff', 2);
    const heat = clamp((T - p.Ts) / 75, 0, 1); c.fillStyle = `rgb(${120 + 110 * heat},${150 - 60 * heat},${220 - 160 * heat})`; c.fillRect(52, 140, 110, 128); line(c, [[50, 112], [50, 270], [164, 270], [164, 112]], INK, 3.4); c.beginPath(); c.arc(166, 190, 26, -1.3, 1.3); c.strokeStyle = INK; c.lineWidth = 6; c.stroke(); for (let k = 0; k < 3; k++) { c.beginPath(); for (let i = 0; i <= 20; i++) { const y = 104 - i * 3 * heat, x = 78 + k * 30 + Math.sin(i / 3 + t + k) * 6; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.strokeStyle = `rgba(120,130,140,${0.7 * heat})`; c.lineWidth = 3; c.stroke(); } text(c, `${n(T, 1)} °C`, 107, 204, { size: 22, bold: true, align: 'center', color: '#fff' });
    foot(c, 372, `Cooling by ${n(p.k * (T - p.Ts))} °C each minute`, `Rate = k (T − Tₛ) = ${n(p.k)} × ${n(T - p.Ts, 1)}. At ${n(t, 0)} min it has lost ${n(p.T0 - T, 1)} °C.`);
  },
});

// ---- light from a hot body ----
export const planck = (nm, T) => { const x = 1.4388e7 / (nm * T); return x > 600 ? 0 : 3.7418e29 / nm ** 5 / (Math.exp(x) - 1) / 1e15; }; // arbitrary but consistent units
const RGB = (nm) => { const s = nm < 440 ? [(440 - nm) / 60, 0, 1] : nm < 490 ? [0, (nm - 440) / 50, 1] : nm < 510 ? [0, 1, (510 - nm) / 20] : nm < 580 ? [(nm - 510) / 70, 1, 0] : nm < 645 ? [1, (645 - nm) / 65, 0] : [1, 0, 0]; return `rgb(${s.map((v) => Math.round(clamp(v, 0, 1) * 255))})`; };
export const glow = (T) => { const s = [650, 540, 450].map((l) => planck(l, T)), m = Math.max(...s), b = clamp((T - 700) / 1500, 0, 1); return `rgb(${s.map((v) => Math.round(255 * Math.pow(v / m, 0.45) * b + 40 * (1 - b)))})`; };
const blackbody = sim({
  label: 'Light from a hot body', hint: 'Heat it: brighter, and the peak moves to shorter waves', still: true, params: { T: 4000, same: true },
  rows: [range('T', 'Temperature', 1000, 8000, 100, 'K'), check('same', 'Compare with other temperatures'), acts('pre', [['set:T=1000', 'Hot coal'], ['set:T=2800', 'Lamp'], ['set:T=5800', 'Sun'], ['set:T=8000', 'Blue star']])],
  draw(c, p) {
    const peak = 2.898e6 / p.T, top = planck(peak, p.T) * 1.12, b = { x: 40, y: 20, w: 384, h: 270 }, X = (l) => b.x + (l / 3000) * b.w; for (let l = 380; l < 700; l += 4) { c.globalAlpha = 0.45; c.fillStyle = RGB(l); c.fillRect(X(l), b.y, X(l + 4) - X(l) + 0.5, b.h); } c.globalAlpha = 1;
    const curve = (T) => Array.from({ length: 150 }, (_, i) => { const l = 60 + i * 19.7; return [X(l), b.y + b.h - (planck(l, T) / top) * b.h]; }); if (p.same) for (const T of [3000, 4000, 5000, 6000]) if (T < p.T) { line(c, curve(T), '#8a919b', 1.5); const q = 2.898e6 / T, y = b.y + b.h - (planck(q, T) / top) * b.h; if (b.y + b.h - y > 14) text(c, T + ' K', X(q) + 16, y - 7, { size: 11, color: SOFT, halo: true }); }
    line(c, curve(p.T), RED, 3.2); if (peak < 3000) { line(c, [[X(peak), b.y], [X(peak), b.y + b.h]], INK, 1.4, [5, 4]); text(c, `peak ${n(peak, 0)} nm`, X(peak) + 6, b.y + 10, { size: 13, bold: true, halo: true, align: peak > 2300 ? 'right' : 'left' }); }
    line(c, [[b.x, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]], '#8a919b', 1.5); for (let l = 0; l <= 3000; l += 500) text(c, String(l), X(l), b.y + b.h + 11, { size: 11, color: SOFT, align: 'center' }); text(c, 'wavelength (nm)', b.x + b.w, b.y + b.h - 9, { size: 12, color: SOFT, align: 'right' }); text(c, 'visible', X(540), b.y + b.h - 9, { size: 11, align: 'center' });
    c.save(); c.shadowColor = glow(p.T); c.shadowBlur = 40 * clamp((p.T - 900) / 3000, 0, 1); dot(c, 490, 104, 44, glow(p.T), '#8a919b', 1); c.restore(); text(c, 'colour it glows', 490, 172, { size: 12, color: SOFT, align: 'center' }); text(c, 'Power from 1 m²', 490, 212, { size: 12, color: SOFT, align: 'center' }); text(c, `${tex10((5.67e-8 * p.T ** 4) / 1e6)} MW`, 490, 234, { size: 17, bold: true, align: 'center' }); text(c, 'σT⁴', 490, 254, { size: 13, color: SOFT, align: 'center' });
    foot(c, 372, `Wien: λ × T = 2.9 × 10⁻³ m K, so the peak is at ${n(peak, 0)} nm`, 'Stefan: twice the temperature gives 16 times the power.', 16);
  },
});
export const MATTER11 = { stretch, pdepth, lift, bernoulli, terminal, capillary }, HEAT11 = { heating, cooling, blackbody };
