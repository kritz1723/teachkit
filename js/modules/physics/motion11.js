// Class 11, chapters 1 to 4: measuring, motion graphs, vectors, friction on a slope, bends in a road.
import { sim, range, check, select, acts, foot, graph, poly, ground, turned, clamp, snap, n, line, arrow, text, dot, grip, INK, SOFT, BLUE, RED, GREEN, ORANGE, PURPLE, RAD, G } from '../sims/simkit.js';

// ---- vernier callipers and screw gauge ----
const VX = 40, VK = 13; // px per mm on the drawing
export const vernierRead = (d) => { const t = Math.round(d * 10); return { main: Math.floor(t / 10), div: t % 10, total: t / 10 }; };
export const screwRead = (d) => { const t = Math.round(d * 100); return { main: Math.floor(t / 100), div: t % 100, total: t / 100 }; };
const gauge = sim({
  label: 'Vernier and screw gauge', hint: 'Drag the jaw and read the scales to 0.1 mm or 0.01 mm', H: 400, still: true, params: { kind: 'vernier', d: 12.4, s: 3.47, show: true },
  controls: (p) => [select('kind', 'Tool', { vernier: 'Vernier callipers', screw: 'Screw gauge' }), p.kind === 'vernier' ? range('d', 'Gap', 0, 27, 0.1, 'mm') : range('s', 'Gap', 0, 9.99, 0.01, 'mm'), check('show', 'Show the reading')],
  draw(c, p, t, live) {
    if (p.kind === 'vernier') {
      const r = vernierRead(p.d), X = (v) => VX + v * VK, xj = X(p.d);
      poly(c, [[14, 60], [546, 60], [546, 98], [VX, 98], [VX, 196], [22, 176], [14, 98]], '#e9edf2');
      for (let i = 0; i <= 38; i++) { const h = i % 10 === 0 ? 20 : i % 5 === 0 ? 15 : 10; line(c, [[X(i), 98], [X(i), 98 - h]], INK, 1.2); if (i % 10 === 0) text(c, String(i), X(i), 70, { size: 12, align: 'center' }); }
      poly(c, [[xj, 98], [xj + 11 * VK, 98], [xj + 11 * VK, 126], [xj + 26, 126], [xj + 18, 176], [xj, 196]], '#cfe0ff');
      for (let i = 0; i <= 10; i++) line(c, [[X(p.d + i * 0.9), 98], [X(p.d + i * 0.9), 98 + (i % 5 ? 9 : 14)]], i === r.div ? RED : INK, i === r.div ? 2.4 : 1.2);
      if (p.d > 0.3) { c.fillStyle = '#f3b36b'; c.fillRect(VX, 142, xj - VX, 40); c.strokeStyle = INK; c.lineWidth = 1.4; c.strokeRect(VX, 142, xj - VX, 40); }
      if (live) grip(c, xj + 60, 112);
      // the scales close up
      const Z = 42, x0 = 30, L = (v) => x0 + (v - r.main + 0.4) * Z; c.save(); c.beginPath(); c.roundRect(14, 212, 532, 118, 8); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = BLUE; c.lineWidth = 1.6; c.stroke(); c.clip();
      c.fillStyle = '#e9edf2'; c.fillRect(14, 212, 532, 60); c.fillStyle = '#cfe0ff'; c.fillRect(L(p.d), 272, 10.6 * 0.9 * Z, 60);
      for (let i = r.main - 1; i < r.main + 14; i++) if (i >= 0) { line(c, [[L(i), 272], [L(i), i % 5 ? 252 : 244]], INK, 1.8); text(c, String(i), L(i), 233, { size: 13, align: 'center' }); }
      for (let i = 0; i <= 10; i++) { const on = i === r.div; line(c, [[L(p.d + i * 0.9), 272], [L(p.d + i * 0.9), i % 5 ? 290 : 296]], on ? RED : INK, on ? 3 : 1.8); text(c, String(i), L(p.d + i * 0.9), 310, { size: 13, align: 'center', color: on ? RED : INK, bold: on }); }
      c.restore(); text(c, 'close up', 536, 321, { size: 11, color: BLUE, align: 'right' });
      if (p.show) foot(c, 400, `Reading = ${r.main} mm + ${r.div} × 0.1 mm = ${r.total.toFixed(1)} mm`, 'Main scale before the vernier zero, plus the vernier line that meets a main line (red).', 16);
      else foot(c, 400, 'What is the reading?', 'Least count = 1 main division − 1 vernier division = 0.1 mm', 16);
    } else {
      const r = screwRead(p.s), k = 17, sx = 250, ex = sx + p.s * k + 8, y = 130;
      c.lineWidth = 16; c.strokeStyle = '#b9c2ce'; c.lineCap = 'butt'; c.beginPath(); c.moveTo(58, y); c.lineTo(58, 180); c.quadraticCurveTo(58, 236, 120, 236); c.quadraticCurveTo(196, 236, 196, 180); c.lineTo(196, y); c.stroke();
      const face = 72 + p.s * 8; c.fillStyle = '#8f9bab'; c.fillRect(58, y - 9, 14, 18); c.fillRect(face, y - 9, sx - face, 18); if (p.s > 0.05) { dot(c, (72 + face) / 2, y, Math.max(2, (face - 72) / 2), '#f3b36b', INK, 1.4); }
      c.fillStyle = '#e9edf2'; c.strokeStyle = INK; c.lineWidth = 1.6; c.fillRect(188, y - 26, 270, 52); c.strokeRect(188, y - 26, 270, 52); line(c, [[sx - 6, y], [458, y]], INK, 1.4);
      for (let i = 0; i <= 10; i++) { line(c, [[sx + i * k, y], [sx + i * k, y - (i % 5 ? 9 : 14)]], INK, 1.4); if (i % 5 === 0) text(c, String(i), sx + i * k, y - 20, { size: 11, align: 'center' }); }
      poly(c, [[ex - 8, y - 32], [ex + 34, y - 46], [540, y - 46], [540, y + 46], [ex + 34, y + 46], [ex - 8, y + 32]], '#cfe0ff');
      for (let j = -4; j <= 4; j++) { const m = r.div + j, q = (m + 100) % 100, yy = y - j * 7; line(c, [[ex - 7, yy], [ex + (q % 5 ? 4 : 12), yy]], j ? INK : RED, j ? 1.1 : 2.6); if (q % 5 === 0) text(c, String(q), ex + 18, yy, { size: 11, color: j ? INK : RED }); }
      c.save(); c.beginPath(); c.roundRect(300, 206, 246, 124, 8); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = BLUE; c.lineWidth = 1.6; c.stroke(); c.clip(); c.fillStyle = '#e9edf2'; c.fillRect(300, 206, 90, 124); c.fillStyle = '#cfe0ff'; c.fillRect(390, 206, 160, 124); line(c, [[300, 268], [390, 268]], INK, 2);
      for (let i = 0; i <= r.main; i++) { const xx = 390 - (p.s - i) * 34 - 3; line(c, [[xx, 268], [xx, 250]], INK, 2); text(c, String(i), xx, 240, { size: 13, align: 'center' }); }
      for (let j = -4; j <= 4; j++) { const q = (r.div + j + 100) % 100, yy = 268 - j * 16; line(c, [[390, yy], [j ? 410 : 420, yy]], j ? INK : RED, j ? 1.6 : 3); text(c, String(q), 428, yy, { size: 14, color: j ? INK : RED, bold: !j }); }
      c.restore(); text(c, 'close up', 536, 216, { size: 11, color: BLUE, align: 'right' }); if (live) grip(c, 500, y);
      if (p.show) foot(c, 400, `Reading = ${r.main} mm + ${r.div} × 0.01 mm = ${r.total.toFixed(2)} mm`, 'Marks showing on the sleeve, then the thimble line that meets the long line (red).', 16);
      else foot(c, 400, 'What is the reading?', 'One turn moves the screw 1 mm. 100 divisions on the thimble, so least count = 0.01 mm', 16);
    }
  },
  grips: (p) => (p.kind === 'vernier' ? [['d', VX + p.d * VK + 60, 112]] : [['s', 500, 130]]),
  drag: (p, k, x, y) => (k === 'd' ? { d: clamp(snap((x - 60 - VX) / VK, 0.1), 0, 27) } : { s: clamp(snap(p.s + (x - 500) / 400, 0.01), 0, 9.99) }),
});

// ---- motion in a straight line: car, x-t, v-t and a-t together ----
export const line1 = ({ x0, u, a }, t) => ({ x: x0 + u * t + 0.5 * a * t * t, v: u + a * t });
const GRAPHS = [['x', 'position (m)', BLUE], ['v', 'velocity (m/s)', GREEN], ['a', 'acceleration (m/s²)', ORANGE]];
const spread = (l) => { let lo = Math.min(0, ...l), hi = Math.max(0, ...l); if (hi - lo < 1e-6) hi = lo + 1; const e = (hi - lo) * 0.1; return [lo < 0 ? lo - e : 0, hi > 0 ? hi + e : 0]; };
const motion1d = sim({
  label: 'Motion graphs', hint: 'A car with its position, velocity and acceleration graphs', H: 400, params: { x0: 0, u: 10, a: -2, T: 8, area: true },
  rows: [range('x0', 'Start position', -20, 20, 1, 'm'), range('u', 'Start velocity', -20, 20, 1, 'm/s'), range('a', 'Acceleration', -5, 5, 0.5, 'm/s²'), range('T', 'Time', 2, 12, 1, 's'), acts('pre', [['set:u=10,a=0', 'Steady'], ['set:u=0,a=2', 'Speeding up'], ['set:u=16,a=-2', 'Slows, turns back']]), check('area', 'Shade displacement')],
  end: (p) => p.T,
  draw(c, p, t) {
    const all = Array.from({ length: 41 }, (_, i) => line1(p, (p.T * i) / 40)), rx = spread(all.map((q) => q.x)), now = line1(p, t);
    const X = (x) => 30 + ((x - rx[0]) / (rx[1] - rx[0])) * 500, y = 74; ground(c, 14, 546, y);
    const st = Math.max(1, Math.round((rx[1] - rx[0]) / 8 / 5) * 5); for (let v = Math.ceil(rx[0] / st) * st; v <= rx[1]; v += st) { line(c, [[X(v), y], [X(v), y + 10]], INK, 1.4); text(c, n(v, 0) + (v ? '' : ' m'), X(v), y + 19, { size: 12, color: SOFT, align: 'center' }); }
    const cx = X(now.x), s = now.v < 0 ? -1 : 1; poly(c, [[cx - 20, y - 5], [cx - 20, y - 16], [cx - 10 * s - 2, y - 17], [cx - 5 * s, y - 27], [cx + 8 * s, y - 27], [cx + 13 * s, y - 17], [cx + 20, y - 15], [cx + 20, y - 5]].sort(() => 0), '#8fb4ff'); dot(c, cx - 11, y - 5, 5, INK); dot(c, cx + 11, y - 5, 5, INK);
    if (Math.abs(now.v) > 0.05) arrow(c, cx, y - 38, cx + clamp(now.v * 4, -90, 90), y - 38, GREEN, 3); if (p.a) arrow(c, cx, y - 50, cx + p.a * 10, y - 50, ORANGE, 3);
    GRAPHS.forEach(([k, yl, col], i) => {
      const f = (q) => (k === 'a' ? p.a : line1(p, q)[k]), r = k === 'x' ? rx : k === 'v' ? spread(all.map((q) => q.v)) : [Math.min(0, p.a * 1.3) || (p.a ? 0 : -1), Math.max(0, p.a * 1.3) || (p.a ? 0 : 1)], g = graph(c, { x: 40 + i * 180, y: 116, w: 142, h: 192 }, [0, p.T], r, { nx: 4 });
      if (k === 'v' && p.area) g.fill(f, 0, t, 'rgba(42,157,58,.18)');
      g.plot(f, { color: '#c3cad4', w: 1.6, dash: [5, 5] }); g.plot(f, { to: t, color: col, w: 3 }); dot(c, g.X(t), g.Y(f(t)), 5, col); text(c, yl, 40 + i * 180, 106, { size: 12, color: col, bold: true });
    });
    text(c, 'time (s)', 542, 332, { size: 12, color: SOFT, align: 'right' });
    foot(c, 400, `t = ${n(t, 1)} s     x = ${n(now.x, 1)} m     v = ${n(now.v, 1)} m/s     a = ${n(p.a, 1)} m/s²`, p.area ? `Area under v–t so far = displacement = ${n(now.x - p.x0, 1)} m. Slope of x–t = velocity.` : 'Slope of x–t = velocity. Slope of v–t = acceleration.');
  },
});

// ---- vectors ----
const VC = [250, 170], VS = 22, MODES = { add: 'Add: A + B', sub: 'Subtract: A − B', parts: 'Parts of A', dot: 'Scalar product A · B', cross: 'Vector product A × B' };
const vectors = sim({
  label: 'Vectors', hint: 'Drag two arrows: add, subtract, resolve and multiply', H: 400, still: true, params: { mode: 'add', ax: 5, ay: 1, bx: 2, by: 4 },
  rows: [select('mode', 'Show', MODES), range('ax', 'A along x', -8, 8, 1, ''), range('ay', 'A along y', -7, 7, 1, ''), range('bx', 'B along x', -8, 8, 1, ''), range('by', 'B along y', -7, 7, 1, '')],
  draw(c, p, t, live) {
    const P = (x, y) => [VC[0] + x * VS, VC[1] - y * VS], O = P(0, 0), A = P(p.ax, p.ay), B = P(p.bx, p.by), la = Math.hypot(p.ax, p.ay), lb = Math.hypot(p.bx, p.by), ang = Math.atan2(p.ax * p.by - p.ay * p.bx, p.ax * p.bx + p.ay * p.by) / RAD;
    for (let i = -11; i <= 13; i++) line(c, [[VC[0] + i * VS, 8], [VC[0] + i * VS, 336]], '#eef0f3', 1); for (let i = -7; i <= 7; i++) line(c, [[8, VC[1] + i * VS], [552, VC[1] + i * VS]], '#eef0f3', 1);
    line(c, [[8, VC[1]], [552, VC[1]]], '#b9c0ca', 1.4); line(c, [[VC[0], 8], [VC[0], 336]], '#b9c0ca', 1.4);
    const name = (s, q, col) => text(c, s, q[0] + (q[0] < VC[0] ? -14 : 14), q[1] - 10, { bold: true, color: col, align: 'center', halo: true, size: 16 }), m = p.mode, sg = m === 'sub' ? -1 : 1, R = [p.ax + sg * p.bx, p.ay + sg * p.by], Q = P(...R); let f, d;
    if (m === 'cross') { poly(c, [O, A, P(p.ax + p.bx, p.ay + p.by), B], 'rgba(122,79,201,.16)', '#b9a4e6', 1.4); const z = p.ax * p.by - p.ay * p.bx; f = `|A × B| = AB sin θ = ${n(Math.abs(z))}`; d = `θ = ${n(Math.abs(ang), 0)}°. Shaded area = the size. Direction: ${z > 0 ? 'out of the page' : z < 0 ? 'into the page' : 'none, they are in one line'}.`; }
    if (m === 'add' || m === 'sub') { c.save(); c.setLineDash([6, 5]); arrow(c, ...A, ...Q, ORANGE, 2); c.restore(); if (m === 'add') line(c, [B, Q], '#c3cad4', 1.6, [6, 5]); arrow(c, ...O, ...Q, PURPLE, 4, 13); name(m === 'add' ? 'A + B' : 'A − B', Q, PURPLE); f = `${m === 'add' ? 'A + B' : 'A − B'} = (${n(R[0])}, ${n(R[1])}),  size ${n(Math.hypot(...R))},  angle ${n(Math.atan2(R[1], R[0]) / RAD, 0)}°`; d = m === 'add' ? 'Put the tail of B on the tip of A (dashed), or draw the diagonal of the parallelogram.' : 'Turn B round to get −B (dashed), then add it to A.'; }
    if (m === 'parts') { arrow(c, ...O, A[0], O[1], GREEN, 3); arrow(c, A[0], O[1], ...A, ORANGE, 3); text(c, `A cos θ = ${n(p.ax)}`, (O[0] + A[0]) / 2, O[1] + (p.ay < 0 ? -12 : 14), { color: GREEN, align: 'center', halo: true }); text(c, `A sin θ = ${n(p.ay)}`, A[0] + 8, (O[1] + A[1]) / 2, { color: ORANGE, halo: true }); f = `A = ${n(p.ax)} î + ${n(p.ay)} ĵ,  size ${n(la)},  θ = ${n(Math.atan2(p.ay, p.ax) / RAD, 0)}°`; d = 'Size = √(Aₓ² + A_y²) and tan θ = A_y / Aₓ'.replace(/A_y/g, 'Aᵧ'); }
    if (m === 'dot') { const v = p.ax * p.bx + p.ay * p.by, k = la ? v / la / la : 0, F = P(p.ax * k, p.ay * k); line(c, [B, F], '#8a919b', 1.6, [5, 4]); line(c, [O, F], PURPLE, 7); f = `A · B = AB cos θ = ${n(v)}`; d = `θ = ${n(Math.abs(ang), 0)}°. Purple: the part of B along A. ${v === 0 ? 'Zero: they are at right angles.' : v < 0 ? 'Negative: the angle is more than 90°.' : ''}`; }
    arrow(c, ...O, ...A, BLUE, 3.4, 12); name('A', A, BLUE); if (m !== 'parts') { arrow(c, ...O, ...B, ORANGE, 3.4, 12); name('B', B, ORANGE); }
    if (live) { grip(c, ...A); if (m !== 'parts') grip(c, ...B); }
    foot(c, 400, f, d, 16);
  },
  grips: (p) => [['a', VC[0] + p.ax * VS, VC[1] - p.ay * VS], ...(p.mode === 'parts' ? [] : [['b', VC[0] + p.bx * VS, VC[1] - p.by * VS]])],
  drag: (p, k, x, y) => ({ [k + 'x']: clamp(Math.round((x - VC[0]) / VS), -8, 8), [k + 'y']: clamp(Math.round((VC[1] - y) / VS), -7, 7) }),
});

// ---- block on a slope with friction and a push ----
export function slope({ m, angle, mus, muk, F }) { // up the slope is plus
  const N = m * G * Math.cos(angle * RAD), D = F - m * G * Math.sin(angle * RAD), max = mus * N, k = Math.min(muk, mus) * N;
  if (Math.abs(D) <= max + 1e-9) return { N, f: -D, a: 0, max, still: true };
  const f = -Math.sign(D) * k; return { N, f, a: (D + f) / m, max, still: false };
}
const friction = sim({
  label: 'Friction on a slope', hint: 'Tilt the slope or push the block until it slips', H: 400, params: { m: 2, angle: 20, mus: 0.5, muk: 0.35, F: 0, parts: false },
  rows: [range('angle', 'Slope', 0, 40, 1, '°'), range('m', 'Mass', 0.5, 10, 0.5, 'kg'), range('F', 'Push up the slope', 0, 80, 1, 'N'), range('mus', 'Static friction, μₛ', 0, 1, 0.05, ''), range('muk', 'Kinetic friction, μₖ', 0, 1, 0.05, ''), check('parts', 'Split the weight')],
  fix: (p) => (p.muk > p.mus ? { muk: p.mus } : {}),
  end: (p) => { const r = slope(p); return r.still ? 2 : Math.min(8, Math.sqrt((2 * 2.6) / Math.abs(r.a))); },
  draw(c, p, t) {
    const r = slope(p), a = p.angle * RAD, ox = 90, oy = 306, len = 430, k = 60, s = 215 + 0.5 * r.a * t * t * k, U = [Math.cos(a), -Math.sin(a)], V = [-Math.sin(a), -Math.cos(a)];
    ground(c, 20, 546, oy); poly(c, [[ox, oy], [ox + len * U[0], oy], [ox + len * U[0], oy + len * U[1]]], '#eef1f5'); if (p.angle > 3) text(c, p.angle + '°', ox + 46, oy - 11, { size: 13, color: SOFT });
    const bx = ox + s * U[0] + 20 * V[0], by = oy + s * U[1] + 20 * V[1]; turned(c, bx, by, -a, () => { c.fillStyle = '#f3b36b'; c.strokeStyle = INK; c.lineWidth = 2; c.fillRect(-28, -20, 56, 40); c.strokeRect(-28, -20, 56, 40); text(c, p.m + ' kg', 0, 0, { size: 13, align: 'center' }); });
    const w = p.m * G, q = 78 / Math.max(w, p.F, 1), go = (dx, dy, L, col, name, at = [bx, by]) => { if (Math.abs(L) * q < 4) return; const e = [at[0] + dx * L * q, at[1] + dy * L * q]; arrow(c, ...at, ...e, col, 3, 11); text(c, name, e[0] + dx * Math.sign(L) * 15, e[1] + dy * Math.sign(L) * 12, { color: col, bold: true, align: 'center', halo: true }); };
    go(0, 1, w, INK, 'mg'); go(...V, r.N, BLUE, 'N'); go(...U, p.F, GREEN, 'F', [bx + 28 * U[0], by + 28 * U[1]]); go(...U, r.f, RED, 'f', [bx - 20 * V[0] + (r.f > 0 ? 28 : -28) * U[0], by - 20 * V[1] + (r.f > 0 ? 28 : -28) * U[1]]);
    if (p.parts) { go(-U[0], -U[1], w * Math.sin(a), '#8a919b', 'mg sin θ'); go(-V[0], -V[1], w * Math.cos(a), '#8a919b', 'mg cos θ'); }
    [['Normal force, N', r.N], ['Friction now, f', Math.abs(r.f)], ['Most static friction, μₛN', r.max]].forEach(([l, v], i) => { text(c, l, 16, 20 + i * 19, { size: 13, color: SOFT }); text(c, n(v, 1) + ' N', 232, 20 + i * 19, { size: 13, bold: true, align: 'right' }); });
    foot(c, 400, r.still ? 'It stays still: static friction balances the rest.' : `It slides ${r.a > 0 ? 'up' : 'down'}: a = ${n(Math.abs(r.a))} m/s²`, r.still ? `It can give up to ${n(r.max, 1)} N. With no push it slips past ${n(Math.atan(p.mus) / RAD, 0)}° (tan θ = μₛ).` : `Kinetic friction μₖN = ${n(Math.abs(r.f), 1)} N acts against the sliding.`);
  },
});

// ---- a car on a bend, level or banked ----
export function bend({ v, r, mu, bank }) { // per kg
  const a = bank * RAD, f = (v * v * Math.cos(a)) / r - G * Math.sin(a), N = G * Math.cos(a) + (v * v * Math.sin(a)) / r, T = Math.tan(a), d = 1 - mu * T;
  return { f, N, ok: Math.abs(f) <= mu * N + 1e-9, out: f > 0, max: d > 0 ? Math.sqrt((r * G * (mu + T)) / d) : Infinity, min: T > mu ? Math.sqrt((r * G * (T - mu)) / (1 + mu * T)) : 0, best: Math.sqrt(r * G * T) };
}
const road = sim({
  label: 'Car on a bend', hint: 'Find the safe speed on a level or banked road', params: { v: 12, r: 40, mu: 0.4, bank: 0 },
  rows: [range('v', 'Speed', 2, 40, 1, 'm/s'), range('r', 'Radius of the bend', 20, 200, 5, 'm'), range('mu', 'Friction, μₛ', 0, 1, 0.05, ''), range('bank', 'Banking', 0, 30, 1, '°')],
  end: (p) => (2 * Math.PI * p.r) / p.v, rate: (p) => (2 * Math.PI * p.r) / p.v / 5,
  draw(c, p, t) {
    const q = bend(p), a = p.bank * RAD, cx = 420, cy = 160, R = 105, s = (p.v * t) / p.r;
    text(c, 'From behind (centre of the bend is on the right)', 14, 18, { size: 12, color: SOFT }); text(c, 'From above', cx, 18, { size: 12, color: SOFT, align: 'center' });
    turned(c, 140, 230, a, () => { c.fillStyle = '#c9ced6'; c.fillRect(-112, 0, 224, 12); c.fillStyle = '#8fb4ff'; c.strokeStyle = INK; c.lineWidth = 2; for (const f of ['fill', 'stroke']) { c.beginPath(); c.roundRect(-34, -44, 68, 34, 7); c[f](); c.beginPath(); c.roundRect(-24, -64, 48, 22, 6); c[f](); } c.fillStyle = INK; c.fillRect(-32, -12, 12, 12); c.fillRect(20, -12, 12, 12); });
    if (p.bank) { line(c, [[36, 230 + 112 * Math.sin(a) + 14], [250, 230 + 112 * Math.sin(a) + 14]], '#8a919b', 1.4, [5, 4]); text(c, `banked ${p.bank}°`, 16, 292, { size: 13, color: SOFT }); }
    const o = [140 + 30 * Math.sin(a), 230 - 30 * Math.cos(a)], k = 62 / G, w = (dx, dy, L, col, nm) => { const e = [o[0] + dx * L * k, o[1] + dy * L * k]; if (Math.abs(L) * k > 4) { arrow(c, ...o, ...e, col, 3); text(c, nm, e[0] + (dx * L > 0 ? 12 : -12) * (Math.abs(dx) > 0.5 ? 1 : 1), e[1] + (dy * L > 0 ? 9 : -9), { color: col, bold: true, align: 'center', halo: true }); } };
    const f = q.ok ? q.f : Math.sign(q.f) * p.mu * q.N; w(0, 1, G, INK, 'mg'); w(Math.sin(a), -Math.cos(a), Math.min(q.N, 26), BLUE, 'N'); w(Math.cos(a), Math.sin(a), clamp(f, -20, 20), RED, 'f');
    c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.strokeStyle = '#d5dae1'; c.lineWidth = 26; c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.setLineDash([8, 8]); c.stroke(); c.setLineDash([]); dot(c, cx, cy, 3, SOFT);
    let x, y, h; if (q.ok || !q.out) { const rr = q.ok ? R : Math.max(R - 13 - s * 30, 40); x = cx + rr * Math.cos(s); y = cy + rr * Math.sin(s); h = s + Math.PI / 2; } else { // not enough grip: a wider curve
      const big = R * Math.max(1.15, (q.f + G * Math.tan(a)) / Math.max(0.01, f + G * Math.tan(a))), g = Math.min((s * R) / big, 1.6); x = cx + R - big + big * Math.cos(g); y = cy + big * Math.sin(g); h = g + Math.PI / 2; }
    c.save(); c.beginPath(); c.rect(284, 28, 270, 280); c.clip(); turned(c, x, y, h, () => { c.fillStyle = q.ok ? BLUE : RED; c.beginPath(); c.roundRect(-13, -7, 26, 14, 4); c.fill(); }); if (q.ok) arrow(c, x, y, x + (cx - x) * 0.45, y + (cy - y) * 0.45, PURPLE, 2.4); c.restore();
    foot(c, 372, q.ok ? 'It holds the bend.' : q.out ? 'Too fast: it skids outwards.' : 'Too slow for this banking and grip: it slides down.', `Greatest safe speed ${q.max === Infinity ? 'has no limit here' : n(q.max, 1) + ' m/s'}${p.bank ? `. No friction needed at ${n(q.best, 1)} m/s.` : ' = √(μₛ r g). Mass does not matter.'}`);
  },
});
export const MOTION11 = { gauge, motion1d, vectors, friction, road };
