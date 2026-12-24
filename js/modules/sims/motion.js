// Physics simulations: projectile, lenses and mirrors, pendulum, spring, waves.
import { projectile, image, rays, pendulum, pendulumT, pendulumSmall, spring, springT, wave, niceUp } from './physics.js';
import { INK, SOFT, BLUE, RED, GREEN, ORANGE, n, line, arrow, text, dot, grip, trace } from './draw.js';
import { niceStep } from '../graphs/curves.js';
const R = Math.PI / 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), round = (v, s) => +(Math.round(v / s) * s).toFixed(4);
const range = (k, label, min, max, step, unit) => ({ type: 'range', k, label, min, max, step, unit });
const floor = (c, x0, x1, y) => { line(c, [[x0, y], [x1, y]], INK, 2); for (let x = x0 + 8; x <= x1; x += 13) line(c, [[x, y], [x - 7, y + 7]], '#8a919b', 1.2); };

// ---- projectile ----
const PB = { x: 44, y: 16, w: 500, h: 268 };
function fitP(p) {
  const q = projectile(p), xs = niceUp(Math.max(q.range, 2) * 1.02), ys = niceUp(Math.max(q.top, 2) * 1.05), k = Math.min(PB.w / xs, PB.h / ys);
  return { q, k, X: (x) => PB.x + x * k, Y: (y) => PB.y + PB.h - y * k };
}
const tip = (p, s) => { const L = 30 + p.v * 1.6; return [s.X(0) + L * Math.cos(p.angle * R), s.Y(p.h) - L * Math.sin(p.angle * R)]; };
const projectileSim = {
  kit: 'physics', label: 'Projectile', hint: 'Set speed and angle, press play, read range and height', H: 372, params: { v: 20, angle: 45, h: 0, g: 9.8, arrows: true, others: false },
  rows: [range('v', 'Speed', 1, 60, 1, 'm/s'), range('angle', 'Angle', 0, 90, 1, '°'), range('h', 'Starting height', 0, 50, 1, 'm'), range('g', 'Gravity', 1, 25, 0.1, 'm/s²'), { type: 'acts', k: 'g3', list: [['set:g=9.8', 'Earth'], ['set:g=1.6', 'Moon'], ['set:g=3.7', 'Mars']] }, { type: 'check', k: 'arrows', label: 'Velocity arrows' }, { type: 'check', k: 'others', label: 'Compare 15°, 30° … 75°' }],
  end: (p) => projectile(p).T, rate: (p) => { const T = projectile(p).T; return T > 6 ? T / 6 : 1; }, // long flights are sped up
  draw(c, p, t, live) {
    const s = fitP(p), { q, k, X, Y } = s, T = q.T, W = PB.w / k, Hh = PB.h / k, st = niceStep(W, 9), sy = niceStep(Hh, 6);
    for (let i = 1; i * st <= W; i++) { line(c, [[X(i * st), PB.y], [X(i * st), Y(0)]], '#eef0f3', 1); text(c, n(i * st, 1), X(i * st), Y(0) + 18, { size: 12, color: SOFT, align: 'center' }); }
    for (let i = 1; i * sy <= Hh; i++) { line(c, [[PB.x, Y(i * sy)], [PB.x + PB.w, Y(i * sy)]], '#eef0f3', 1); text(c, n(i * sy, 1), PB.x - 8, Y(i * sy), { size: 12, color: SOFT, align: 'right' }); }
    text(c, 'm', PB.x - 8, Y(0) + 18, { size: 12, color: SOFT, align: 'right' });
    floor(c, PB.x - 10, PB.x + PB.w, Y(0));
    if (p.h > 0) { c.fillStyle = '#d5dae1'; c.fillRect(X(0) - 26, Y(p.h), 26, p.h * k); }
    const path = (o, to, m = 80) => Array.from({ length: m + 1 }, (_, i) => { const a = o.at((to * i) / m); return [X(a.x), Y(a.y)]; });
    c.save(); c.beginPath(); c.rect(PB.x - 40, 0, PB.w + 60, PB.y + PB.h + 1); c.clip();
    if (p.others) for (const a of [15, 30, 45, 60, 75]) if (a !== p.angle) { const o = projectile({ ...p, angle: a }), pts = path(o, o.T); line(c, pts, '#b8c0cb', 1.6); const m = pts[40]; if (m[1] > 12) text(c, a + '°', m[0], m[1] - 9, { size: 12, color: SOFT, align: 'center', halo: true }); }
    line(c, path(q, T), '#9db8ee', 2, [5, 6]); if (t > 0) line(c, path(q, Math.min(t, T)), BLUE, 3);
    c.restore();
    const [ax, ay] = tip(p, s), now = q.at(Math.min(t, T)), bx = X(now.x), by = Y(now.y);
    if (!t) { arrow(c, X(0), Y(p.h), ax, ay, RED, 3, 12); if (live) grip(c, ax, ay); if (p.angle > 4) { c.beginPath(); c.arc(X(0), Y(p.h), 26, -p.angle * R, 0); c.strokeStyle = SOFT; c.lineWidth = 1.3; c.stroke(); text(c, p.angle + '°', X(0) + 32, Y(p.h) - 9, { size: 13, color: SOFT, halo: true }); } } else if (p.arrows) {
      const f = 60 / Math.max(p.v, 5); arrow(c, bx, by, bx + now.vx * f, by, GREEN); arrow(c, bx, by, bx, by - now.vy * f, ORANGE); arrow(c, bx, by, bx + now.vx * f, by - now.vy * f, RED);
    }
    dot(c, bx, by, 7, INK);
    const rate = projectileSim.rate(p);
    text(c, `Range ${n(q.range, 1)} m     Highest ${n(q.top, 1)} m     Time ${n(T)} s`, 104, 336, { bold: true });
    text(c, `t = ${n(Math.min(t, T))} s   x = ${n(now.x, 1)} m   y = ${n(Math.max(0, now.y), 1)} m   speed ${n(Math.hypot(now.vx, now.vy), 1)} m/s${rate > 1 ? `   (shown ${n(rate, 1)}× faster)` : ''}`, 104, 356, { size: 13, color: SOFT });
  },
  grips: (p, t) => (t ? [] : [['aim', ...tip(p, fitP(p))]]),
  drag(p, k, x, y) { const s = fitP(p), dx = x - s.X(0), dy = s.Y(p.h) - y; return { angle: clamp(Math.round(Math.atan2(Math.max(0, dy), Math.max(0, dx)) / R), 0, 90), v: clamp(Math.round((Math.hypot(dx, dy) - 30) / 1.6), 1, 60) }; },
};

// ---- lenses and mirrors ----
const KINDS = { convex: ['Convex lens', 1, 1], concave: ['Concave lens', -1, 1], mirrorIn: ['Concave mirror', 1, -1], mirrorOut: ['Convex mirror', -1, -1] };
const OC = (p) => (KINDS[p.kind][2] > 0 ? 280 : 360), OY = 158, OK = 4; // 4 px to the cm
const opticsSim = {
  kit: 'physics', label: 'Lens and mirror rays', hint: 'Drag the object and watch the rays and the image move', H: 372, still: true, params: { kind: 'convex', f: 15, u: 35, height: 10 },
  rows: [{ type: 'select', k: 'kind', label: 'Type', options: Object.entries(KINDS).map(([k, v]) => [k, v[0]]) }, range('f', 'Focal length', 5, 30, 1, 'cm'), range('u', 'Object distance', 3, 65, 1, 'cm'), range('height', 'Object height', 2, 25, 1, 'cm')],
  draw(c, p, t, live) {
    const [name, sg, side] = KINDS[p.kind], f = p.f * sg, X0 = OC(p), X = (d) => X0 + d * OK, Y = (h) => OY - h * OK, s = { f, u: p.u, height: p.height }, im = image(s), far = 200;
    c.save(); c.beginPath(); c.rect(0, 0, 560, 314); c.clip();
    line(c, [[0, OY], [560, OY]], '#8a919b', 1.4);
    for (const [m, l] of [[1, 'F'], [2, '2F']]) for (const q of [-1, 1]) { if (side < 0 && q !== (sg > 0 ? -1 : 1)) continue; const x = X(q * m * p.f); line(c, [[x, OY - 5], [x, OY + 5]], INK, 1.6); text(c, side < 0 && m === 2 ? 'C' : l, x, OY + 18, { size: 13, color: SOFT, align: 'center', halo: true }); }
    // the lens or mirror
    const T = 34, w = 13;
    c.strokeStyle = BLUE; c.lineWidth = 2.4; c.fillStyle = 'rgba(120,170,240,.18)'; c.beginPath();
    if (side > 0) { const y0 = Y(T), y1 = Y(-T); if (sg > 0) { c.moveTo(X0, y0); c.quadraticCurveTo(X0 + 2 * w, OY, X0, y1); c.quadraticCurveTo(X0 - 2 * w, OY, X0, y0); } else { c.moveTo(X0 - w, y0); c.lineTo(X0 + w, y0); c.quadraticCurveTo(X0 - w * 0.6, OY, X0 + w, y1); c.lineTo(X0 - w, y1); c.quadraticCurveTo(X0 + w * 0.6, OY, X0 - w, y0); } c.fill(); c.stroke(); } else {
      const e = -sg * 14, at = (q) => X0 + e * q * q; for (let i = 0; i <= 24; i++) { const q = i / 12 - 1; i ? c.lineTo(at(q), Y(-q * T)) : c.moveTo(at(q), Y(-q * T)); } c.stroke();
      for (let i = 0; i <= 18; i++) { const q = i / 9 - 1; line(c, [[at(q), Y(-q * T)], [at(q) + 9, Y(-q * T) - 6]], '#7d9ad8', 1.2); }
    }
    line(c, [[X0, Y(T)], [X0, Y(-T)]], '#c3d2f2', 1, [3, 4]);
    // rays: solid where light goes, dashed where it only seems to come from
    const cols = [RED, GREEN, ORANGE];
    rays(s).forEach((r, i) => {
      if (Math.abs(r.y) > T) return; // misses the lens
      line(c, [[X(-p.u), Y(p.height)], [X0, Y(r.y)]], cols[i], 2); const mx = X(-p.u * 0.45), my = Y(r.y + r.in * -p.u * 0.45), a = Math.atan2(-r.in, 1); arrow(c, mx - 7 * Math.cos(a), my - 7 * Math.sin(a), mx + 7 * Math.cos(a), my + 7 * Math.sin(a), cols[i], 2, 11);
      const out = (d) => [X(side * d), Y(r.y + r.out * d)]; line(c, [[X0, Y(r.y)], out(far)], cols[i], 2);
      if (im && !im.real) line(c, [[X0, Y(r.y)], out(im.v)], cols[i], 1.4, [5, 5]);
      const [p1, p2] = [out(20), out(24)]; arrow(c, ...p1, ...p2, cols[i], 2, 11);
    });
    arrow(c, X(-p.u), OY, X(-p.u), Y(p.height), INK, 4, 13); if (live) grip(c, X(-p.u), Y(p.height));
    text(c, 'object', X(-p.u), OY + 34, { size: 13, align: 'center', halo: true });
    if (im && Math.abs(im.v) < 200) { const x = X(side * im.v); c.globalAlpha = im.real ? 1 : 0.6; arrow(c, x, OY, x, Y(im.height), '#7b3fe4', 4, 13); c.globalAlpha = 1; if (x > 0 && x < 560) text(c, 'image', x, im.upright ? Math.max(12, Y(im.height) - 11) : OY - 14, { size: 13, color: '#7b3fe4', align: 'center', halo: true }); }
    c.restore();
    line(c, [[0, 314], [560, 314]], '#e5e7eb', 1);
    const big = im && Math.abs(Math.abs(im.m) - 1) < 0.005 ? 'same size' : im && Math.abs(im.m) > 1 ? 'larger' : 'smaller';
    text(c, im ? `${name}: ${im.real ? 'real' : 'virtual'}, ${im.upright ? 'upright' : 'upside down'}, ${big} (× ${n(Math.abs(im.m))})` : `${name}: no image. The rays leave parallel.`, 16, 334, { bold: true });
    text(c, `Focal length ${n(p.f, 1)} cm    Object ${n(p.u, 1)} cm away    ${im ? `Image ${n(Math.abs(im.v), 1)} cm ${side > 0 ? (im.real ? 'beyond the lens' : 'on the object\'s side') : im.real ? 'in front of the mirror' : 'behind the mirror'}` : 'Object at the focus'}`, 16, 355, { size: 13, color: SOFT });
  },
  grips: (p) => [['obj', OC(p) - p.u * OK, OY - p.height * OK]],
  drag: (p, k, x, y) => ({ u: clamp(Math.round((OC(p) - x) / OK), 3, 65), height: clamp(Math.round((OY - y) / OK), 2, 25) }),
};

// ---- pendulum ----
const PX = 130, PY = 34, PK = 78;
const pendulumSim = {
  kit: 'physics', label: 'Pendulum', hint: 'Change length and gravity, and see the time of a swing', H: 372, params: { L: 1, angle: 20, g: 9.8, m: 0.5 },
  rows: [range('L', 'Length', 0.5, 3, 0.05, 'm'), range('angle', 'Starting angle', 2, 60, 1, '°'), range('g', 'Gravity', 1, 25, 0.1, 'm/s²'), { type: 'acts', k: 'g3', list: [['set:g=9.8', 'Earth'], ['set:g=1.6', 'Moon'], ['set:g=3.7', 'Mars']] }, range('m', 'Mass', 0.1, 5, 0.1, 'kg'), { type: 'html', k: 'tip', html: 'Try changing the mass: the period stays the same.' }],
  draw(c, p, t, live) {
    const a = pendulum(p, t), x = PX + p.L * PK * Math.sin(a * R), y = PY + p.L * PK * Math.cos(a * R), r = 8 + 5 * Math.cbrt(p.m), T = pendulumT(p), T0 = pendulumSmall(p);
    line(c, [[PX - 50, PY], [PX + 50, PY]], INK, 2.4); for (let q = PX - 42; q <= PX + 50; q += 12) line(c, [[q, PY], [q + 7, PY - 7]], '#8a919b', 1.2);
    line(c, [[PX, PY], [PX, PY + p.L * PK + 18]], '#b8c0cb', 1.3, [5, 5]);
    c.beginPath(); c.arc(PX, PY, p.L * PK, Math.PI / 2 - p.angle * R, Math.PI / 2 + p.angle * R); c.strokeStyle = '#cfd6df'; c.lineWidth = 1.3; c.stroke();
    line(c, [[PX, PY], [x, y]], INK, 2); dot(c, x, y, r, RED); if (live && !t) grip(c, x, y);
    text(c, `${n(a, 0)}°`, PX + (a < 0 ? -10 : 10), PY + 40, { size: 13, color: SOFT, align: a < 0 ? 'right' : 'left', halo: true });
    trace(c, { x: 290, y: 20, w: 256, h: 262 }, (q) => pendulum(p, q), t, Math.max(4, T * 2.5), p.angle, { y: 'angle' });
    text(c, `Period ${n(T)} s     Frequency ${n(1 / T)} Hz`, 104, 336, { bold: true });
    text(c, `t = ${n(t, 1)} s     2π√(L/g) = ${n(T0)} s${(T - T0) / T0 > 0.01 ? `, true for small swings; this one is ${n(((T - T0) / T0) * 100, 1)}% slower` : ''}`, 104, 356, { size: 13, color: SOFT });
  },
  grips: (p, t) => (t ? [] : [['bob', PX + p.L * PK * Math.sin(p.angle * R), PY + p.L * PK * Math.cos(p.angle * R)]]),
  drag: (p, k, x, y) => ({ angle: clamp(Math.round(Math.atan2(Math.abs(x - PX), Math.max(1, y - PY)) / R), 2, 60) }),
};

// ---- spring ----
const SX = 270, SK = 480; // px to the metre
const springSim = {
  kit: 'physics', label: 'Mass on a spring', hint: 'Bounce a mass and watch its graph, pull and period', H: 372, params: { m: 1, k: 20, A: 0.15 },
  rows: [range('m', 'Mass', 0.1, 5, 0.1, 'kg'), range('k', 'Spring stiffness', 5, 100, 1, 'N/m'), range('A', 'Pulled out by', 0.02, 0.25, 0.01, 'm'), { type: 'html', k: 'tip', html: 'Try pulling it out further: the period stays the same.' }],
  draw(c, p, t, live) {
    const q = spring(p, t), T = springT(p), s = 34 + 9 * Math.cbrt(p.m), x = SX + q * SK, y = 112;
    floor(c, 24, 540, y); line(c, [[24, 30], [24, y]], INK, 2.4); for (let v = 36; v <= y; v += 12) line(c, [[24, v], [16, v + 7]], '#8a919b', 1.2);
    const cy = y - s / 2, w = 1.4 + p.k / 45, m = 12, a = 24 + 14, b = x - 14, pts = [[24, cy], [a, cy]]; for (let i = 0; i < m; i++) pts.push([a + ((b - a) * (i + 0.5)) / m, cy + (i % 2 ? 11 : -11)]); pts.push([b, cy], [x, cy]); line(c, pts, SOFT, w);
    c.fillStyle = '#cfe0ff'; c.strokeStyle = BLUE; c.lineWidth = 2; c.fillRect(x, y - s, s, s); c.strokeRect(x, y - s, s, s); text(c, `${n(p.m, 1)} kg`, x + s / 2, cy, { size: 12, align: 'center' });
    line(c, [[SX, 22], [SX, y]], '#b8c0cb', 1.3, [5, 5]); text(c, 'rest', SX, 14, { size: 12, color: SOFT, align: 'center' });
    if (live && !t) grip(c, x, cy);
    if (Math.abs(q) > 0.012) { const F = -p.k * q; arrow(c, x + s / 2, y - s - 12, x + s / 2 + Math.sign(F) * (14 + Math.min(80, Math.abs(F) * 6)), y - s - 12, RED); }
    trace(c, { x: 44, y: 146, w: 500, h: 140 }, (v) => spring(p, v) * 100, t, Math.max(2, T * 3), p.A * 100, { y: 'distance from rest' });
    text(c, `Period ${n(T)} s     Frequency ${n(1 / T)} Hz     2π√(m/k)`, 104, 336, { bold: true });
    text(c, `t = ${n(t, 1)} s     ${n(q * 100, 1)} cm from rest     pull of the spring ${n(Math.abs(p.k * q), 1)} N`, 104, 356, { size: 13, color: SOFT });
  },
  grips: (p, t) => (t ? [] : [['mass', SX + p.A * SK, 112 - (34 + 9 * Math.cbrt(p.m)) / 2]]),
  drag: (p, k, x) => ({ A: clamp(round((x - SX) / SK, 0.01), 0.02, 0.25) }),
};

// ---- waves ----
const WX = 34, WW = 510, WM = 10; // 10 m across
const wavesSim = {
  kit: 'physics', label: 'Waves', hint: 'Amplitude, wavelength and two waves adding up', H: 400, params: { A: 1, L: 4, f: 0.5, two: true, A2: 1, L2: 4, f2: 0.5, back: false },
  controls: (p) => [range('A', 'Amplitude', 0, 2, 0.1, 'cm'), range('L', 'Wavelength', 1, 10, 0.1, 'm'), range('f', 'Frequency', 0.1, 2, 0.05, 'Hz'), { type: 'check', k: 'two', label: 'Add a second wave' },
    ...(p.two ? [range('A2', 'Amplitude 2', 0, 2, 0.1, 'cm'), range('L2', 'Wavelength 2', 1, 10, 0.1, 'm'), range('f2', 'Frequency 2', 0.1, 2, 0.05, 'Hz'), { type: 'check', k: 'back', label: 'Second wave goes the other way' }, { type: 'acts', k: 'pre', list: [['set:A2=A,L2=L,f2=f,back=1', 'Standing wave'], ['set:A2=A,L2=L,f2=f,back=0', 'Same wave']] }] : [])],
  draw(c, p, t) {
    const w1 = { A: p.A, L: p.L, f: p.f }, w2 = { A: p.A2, L: p.L2, f: p.f2, dir: p.back ? -1 : 1 }, X = (m) => WX + (m / WM) * WW;
    const strip = (y, h, top, f, color, label, w) => {
      for (let m = 0; m <= WM; m++) line(c, [[X(m), y], [X(m), y + h]], '#eef0f3', 1);
      line(c, [[WX, y + h / 2], [WX + WW, y + h / 2]], '#9aa1ab', 1.2);
      line(c, Array.from({ length: 301 }, (_, i) => { const m = (WM * i) / 300; return [X(m), y + h / 2 - (f(m) / top) * (h / 2 - 5)]; }), color, 2.8);
      const m0 = WM * 0.25; dot(c, X(m0), y + h / 2 - (f(m0) / top) * (h / 2 - 5), 5.5, INK);
      text(c, label, WX + 4, y + 8, { size: 13, color, bold: true, halo: true });
      if (w && w.A) arrow(c, X(WM) - (w.dir < 0 ? 0 : 34), y + 9, X(WM) - (w.dir < 0 ? 34 : 0), y + 9, color, 2.2, 9);
    };
    if (p.two) {
      strip(8, 84, 2, (x) => wave(w1, x, t), BLUE, 'Wave 1', w1); strip(100, 84, 2, (x) => wave(w2, x, t), GREEN, 'Wave 2', w2);
      strip(192, 128, 4, (x) => wave(w1, x, t) + wave(w2, x, t), RED, 'Both together');
    } else {
      strip(20, 290, 2.6, (x) => wave(w1, x, t), BLUE, 'Wave', w1);
      if (p.A > 0.1 && p.L < 9) { const y = 165 - (p.A / 2.6) * 140 - 12, x0 = (((p.L / 4 + p.f * p.L * t) % p.L) + p.L) % p.L; if (x0 + p.L <= WM) { arrow(c, X(x0 + p.L / 2), y, X(x0), y, SOFT, 1.4, 8); arrow(c, X(x0 + p.L / 2), y, X(x0 + p.L), y, SOFT, 1.4, 8); text(c, 'wavelength', X(x0 + p.L / 2), y - 10, { size: 12, color: SOFT, align: 'center', halo: true }); } }
    }
    for (const m of [0, 2, 4, 6, 8, 10]) text(c, m + (m === 10 ? ' m' : ''), X(m) - (m === 10 ? 8 : 0), 332, { size: 12, color: SOFT, align: 'center' });
    text(c, `Speed = frequency × wavelength = ${n(p.f)} × ${n(p.L, 1)} = ${n(p.f * p.L)} m/s`, 104, 362, { bold: true });
    text(c, `t = ${n(t, 1)} s${p.two ? `     wave 2: ${n(p.f2 * p.L2)} m/s ${p.back ? 'to the left' : 'to the right'}` : ''}     Dots only move up and down.`, 104, 382, { size: 13, color: SOFT });
  },
};

export const PHYSICS = { projectile: projectileSim, optics: opticsSim, pendulum: pendulumSim, spring: springSim, waves: wavesSim };
