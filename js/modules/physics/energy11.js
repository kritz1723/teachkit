// Class 11, chapters 5 to 7: energy on a track, vertical circle, rolling, balance, spinning, orbits, g.
import { sim, range, check, select, acts, foot, graph, bar, ground, turned, clamp, snap, once, tex10, n, line, arrow, text, dot, grip, INK, SOFT, BLUE, RED, GREEN, ORANGE, PURPLE, RAD, G } from '../sims/simkit.js';
const PI = Math.PI;
const at = (path, t) => { const i = clamp(t / path.dt, 0, path.pts.length - 1), a = Math.floor(i), b = Math.min(a + 1, path.pts.length - 1), f = i - a, A = path.pts[a], B = path.pts[b]; return A.map((v, k) => v + (B[k] - v) * f); };

// ---- a cart on a track ----
export const track = { y: (x, p) => (x < 4 ? p.h * (1 - Math.sin((PI * x) / 8)) : (p.h2 * (1 - Math.cos((PI * (x - 4)) / 3))) / 2), d: (x, p) => (x < 4 ? (-p.h * PI * Math.cos((PI * x) / 8)) / 8 : (p.h2 * PI * Math.sin((PI * (x - 4)) / 3)) / 6) };
export const cartPath = (p) => once('cart', { h: p.h, h2: p.h2, mu: p.mu }, () => {
  let x = 0, v = 0; const dt = 1 / 1000, pts = [[0, 0]], acc = (x, v) => { const s = Math.atan(track.d(x, p)); return -G * Math.sin(s) - p.mu * G * Math.cos(s) * Math.sign(v || -track.d(x, p)); };
  for (let i = 1; i <= 16000; i++) {
    const s = Math.atan(track.d(x, p)), a = acc(x, v); if (Math.abs(v) < 0.004 && Math.abs(Math.tan(s)) <= p.mu && i > 5) { v = 0; if (i % 20 === 0) pts.push([x, v]); break; }
    const vm = v + (a * dt) / 2, xn = clamp(x + vm * Math.cos(s) * dt, 0, 10); v = vm + (acc(xn, vm) * dt) / 2; x = xn; if (i % 20 === 0) pts.push([x, v]); if (x >= 10) break;
  }
  return { dt: 0.02, pts };
});
const etrack = sim({
  label: 'Energy on a track', hint: 'A cart swaps height for speed. Add friction and watch the heat grow', H: 400, params: { m: 2, h: 5, h2: 3, mu: 0 },
  rows: [range('h', 'Start height', 1, 6, 0.5, 'm'), range('h2', 'Second hill', 0, 6, 0.5, 'm'), range('m', 'Mass', 0.5, 5, 0.5, 'kg'), range('mu', 'Friction', 0, 0.3, 0.01, '')],
  end: (p) => { const q = cartPath(p); return Math.max(0.5, (q.pts.length - 1) * q.dt); },
  draw(c, p, t) {
    const [x, v] = at(cartPath(p), t), y = track.y(x, p), X = (a) => 24 + a * 36, Y = (a) => 318 - a * 46, E = p.m * G * p.h, U = p.m * G * y, K = Math.min(0.5 * p.m * v * v, E - U), Q = Math.max(0, E - U - K), pts = Array.from({ length: 101 }, (_, i) => [X(i / 10), Y(track.y(i / 10, p))]);
    c.beginPath(); c.moveTo(X(0), Y(0) + 6); for (const q of pts) c.lineTo(...q); c.lineTo(X(10), Y(0) + 6); c.closePath(); c.fillStyle = '#e8f6ea'; c.fill(); line(c, pts, INK, 3); line(c, [[X(0), Y(p.h)], [X(10), Y(p.h)]], '#b9c0ca', 1.4, [5, 5]); text(c, `start height ${n(p.h, 1)} m`, X(10), Y(p.h) - 10, { size: 12, color: SOFT, align: 'right' });
    const s = Math.atan(track.d(x, p)); turned(c, X(x), Y(y), -s, () => { c.fillStyle = BLUE; c.beginPath(); c.roundRect(-15, -22, 30, 14, 4); c.fill(); dot(c, -9, -5, 5, INK); dot(c, 9, -5, 5, INK); if (Math.abs(v) > 0.1) arrow(c, 0, -32, clamp(v * 7, -80, 80), -32, GREEN, 3); });
    [['PE', U, ORANGE], ['KE', K, GREEN], ['Heat', Q, RED], ['Total', E, '#6b7480']].forEach(([l, e, col], i) => { bar(c, 408 + i * 37, 60, 26, 238, e / E, col, l); text(c, n(e, 0), 421 + i * 37, 50, { size: 12, align: 'center', bold: true }); }); text(c, 'energy (J)', 548, 28, { size: 12, color: SOFT, align: 'right' });
    foot(c, 400, `Height ${n(y, 1)} m     speed ${n(Math.abs(v), 1)} m/s`, p.mu ? 'Friction turns some energy into heat. The total still does not change.' : p.h2 >= p.h ? 'No friction, but the second hill is too high: it turns back.' : 'No friction: PE + KE stays the same everywhere.');
  },
});

// ---- ball on a string in a vertical circle (length 1 m) ----
export const loopPath = (p) => once('loop', { u: p.u, L: p.L }, () => {
  const L = p.L, dt = 1 / 1000, pts = []; let th = 0, w = p.u / L, off = null, taut = true, turns = 0, end = null;
  for (let i = 0; i <= 12000; i++) {
    if (taut) { const v = w * L, T = (v * v) / L + G * Math.cos(th); if (T < 0 && Math.abs(th) > PI / 2) { taut = false; off = { x: L * Math.sin(th), y: -L * Math.cos(th), vx: v * Math.cos(th), vy: v * Math.sin(th), i }; } if (i % 10 === 0) pts.push([L * Math.sin(th), -L * Math.cos(th), Math.abs(v), Math.max(T, 0), 1]); const wm = w - (G / L) * Math.sin(th) * dt * 0.5; th += wm * dt; w = wm - (G / L) * Math.sin(th) * dt * 0.5; if (th > 4 * PI || (p.u ** 2 <= 2 * G * L && i * dt > 4 * PI * Math.sqrt(L / G))) break; }
    else { const s = (i - off.i) * dt, x = off.x + off.vx * s, y = off.y + off.vy * s - 0.5 * G * s * s; if (i % 10 === 0) pts.push([x, y, Math.hypot(off.vx, off.vy - G * s), 0, 0]); if (s > 0.02 && Math.hypot(x, y) >= L) { end = 1; break; } }
  }
  return { dt: 0.01, pts, slack: !!end };
});
const vcircle = sim({
  label: 'Vertical circle', hint: 'How fast must it go at the bottom to get round?', H: 400, params: { u: 8, L: 1, m: 0.5 },
  rows: [range('u', 'Speed at the bottom', 1, 12, 0.1, 'm/s'), range('L', 'String', 0.5, 1.5, 0.1, 'm'), range('m', 'Mass', 0.1, 2, 0.1, 'kg'), acts('pre', [['set:u=7,L=1', 'Just enough'], ['set:u=5.5,L=1', 'Goes slack'], ['set:u=3,L=1', 'Swings']])],
  end: (p) => { const q = loopPath(p); return (q.pts.length - 1) * q.dt; }, rate: () => 0.4,
  draw(c, p, t) {
    const [x, y, v, T, k] = at(loopPath(p), t), cx = 170, cy = 156, S = 128 / p.L, bx = cx + x * S, by = cy - y * S, need = Math.sqrt(5 * G * p.L);
    c.beginPath(); c.arc(cx, cy, 128, 0, PI * 2); c.setLineDash([5, 6]); c.strokeStyle = '#c3cad4'; c.lineWidth = 1.6; c.stroke(); c.setLineDash([]);
    if (k > 0.5) line(c, [[cx, cy], [bx, by]], INK, 2); else { c.beginPath(); c.moveTo(cx, cy); c.quadraticCurveTo((cx + bx) / 2 + 26, (cy + by) / 2 + 30, bx, by); c.strokeStyle = RED; c.lineWidth = 2; c.stroke(); }
    dot(c, cx, cy, 4, INK); arrow(c, bx, by, bx, by + 42, ORANGE, 3); text(c, 'mg', bx + 9, by + 44, { size: 13, color: ORANGE, bold: true, halo: true }); if (k > 0.5 && T > 0.3) { const q = 14 + Math.min(70, T * 1.1); arrow(c, bx, by, bx - (x / p.L) * q, by + (y / p.L) * q, BLUE, 3); } dot(c, bx, by, 11, '#f3b36b', INK, 2);
    [['Speed now', n(v, 1) + ' m/s', GREEN], ['Tension now', n(T * p.m, 1) + ' N', BLUE], ['Tension at the bottom', n(p.m * ((p.u * p.u) / p.L + G), 1) + ' N', INK], ['Needed at the bottom, √(5gL)', n(need, 1) + ' m/s', PURPLE], ['Needed at the top, √(gL)', n(Math.sqrt(G * p.L), 1) + ' m/s', PURPLE]].forEach(([l, s, col], i) => { text(c, l, 344, 40 + i * 54, { size: 13, color: SOFT }); text(c, s, 344, 62 + i * 54, { size: 19, bold: true, color: col }); });
    foot(c, 400, p.u >= need - 1e-6 ? 'Fast enough: the string stays tight all the way round.' : p.u * p.u <= 2 * G * p.L ? 'Too slow to pass the side: it swings like a pendulum.' : k > 0.5 ? 'It passes the side, but not fast enough for the top.' : 'The string is slack: it falls as a projectile.', 'At the top, gravity alone must not be more than the pull it needs: mv²/L ≥ mg. Slow motion.');
  },
});

// ---- rolling race ----
export const ROLL = [['Block, no friction', 0], ['Solid sphere', 0.4], ['Solid cylinder', 0.5], ['Hollow sphere', 2 / 3], ['Ring', 1]];
export const rollA = (angle, k) => (G * Math.sin(angle * RAD)) / (1 + k);
const rolling = sim({
  label: 'Rolling race', hint: 'Sphere, cylinder, hollow sphere and ring down the same slope', H: 400, params: { angle: 20, L: 3, big: 1 },
  rows: [range('angle', 'Slope', 5, 40, 1, '°'), range('L', 'Length of the slope', 1, 5, 0.5, 'm'), range('big', 'Size and mass', 0.6, 1.4, 0.1, '×')],
  end: (p) => Math.sqrt((2 * p.L) / rollA(p.angle, 1)), rate: () => 0.5,
  draw(c, p, t) {
    const a = 9 * RAD, u = [Math.cos(a), Math.sin(a)], len = 372, order = ROLL.map(([, k], i) => [Math.sqrt((2 * p.L) / rollA(p.angle, k)), i]).sort((q, w) => q[0] - w[0]).map((q) => q[1]);
    ROLL.forEach(([name, k], i) => {
      const x0 = 22, y0 = 46 + i * 55, A = rollA(p.angle, k), s = Math.min(p.L, 0.5 * A * t * t), d = (s / p.L) * len, r = 12 * p.big, x = x0 + d * u[0] + r * u[1], y = y0 + d * u[1] - r * u[0], th = d / r, done = s >= p.L - 1e-9;
      line(c, [[x0, y0], [x0 + (len + 16) * u[0], y0 + (len + 16) * u[1]]], INK, 2); text(c, name, 430, y0 + 28, { size: 14, bold: true }); text(c, done ? `${['1st', '2nd', '3rd', '4th', '5th'][order.indexOf(i)]}: ${n(Math.sqrt((2 * p.L) / A))} s` : `v = ${n(A * t, 1)} m/s`, 430, y0 + 46, { size: 13, color: done ? GREEN : SOFT });
      turned(c, x, y, a, () => { if (!k) { c.fillStyle = '#cfe0ff'; c.strokeStyle = INK; c.lineWidth = 2; c.fillRect(-r, -r, 2 * r, 2 * r); c.strokeRect(-r, -r, 2 * r, 2 * r); return; } const solid = k <= 0.5; dot(c, 0, 0, r, solid ? (k < 0.45 ? '#f3b36b' : '#a9d8b0') : '#fff', INK, solid ? 2 : 4.5); line(c, [[0, 0], [r * Math.cos(th), r * Math.sin(th)]], INK, 2); });
    });
    foot(c, 400, 'a = g sin θ / (1 + k²/R²)', 'Try the size and mass: the order never changes. Only the shape matters. Slow motion.');
  },
});

// ---- beam balance ----
export const torques = (p) => ({ l: p.m1 * G * p.d1, r: p.m2 * G * p.d2 });
const balance = sim({
  label: 'Balance a beam', hint: 'Drag the weights until the turning effects match', still: true, params: { m1: 4, d1: 1, m2: 2, d2: 1.5 },
  rows: [range('m1', 'Left mass', 1, 10, 1, 'kg'), range('d1', 'Left distance', 0.25, 2.5, 0.25, 'm'), range('m2', 'Right mass', 1, 10, 1, 'kg'), range('d2', 'Right distance', 0.25, 2.5, 0.25, 'm')],
  draw(c, p, t, live) {
    const { l, r } = torques(p), tilt = clamp((r - l) / 60, -1, 1) * 0.2, cx = 280, cy = 190, S = 96;
    ground(c, 20, 540, 286); c.beginPath(); c.moveTo(cx, cy + 4); c.lineTo(cx - 34, 286); c.lineTo(cx + 34, 286); c.closePath(); c.fillStyle = '#cfe0ff'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
    turned(c, cx, cy, tilt, () => {
      c.fillStyle = '#e3c08e'; c.fillRect(-2.6 * S, -6, 5.2 * S, 12); c.strokeRect(-2.6 * S, -6, 5.2 * S, 12); for (let i = -10; i <= 10; i++) line(c, [[i * S * 0.25, -6], [i * S * 0.25, i % 4 ? -1 : 4]], INK, 1.2);
      for (const [m, d, s, col] of [[p.m1, p.d1, -1, '#8fb4ff'], [p.m2, p.d2, 1, '#f3b36b']]) { const w = 22 + m * 3; c.fillStyle = col; c.fillRect(s * d * S - w / 2, -6 - w, w, w); c.strokeRect(s * d * S - w / 2, -6 - w, w, w); text(c, m + ' kg', s * d * S, -6 - w / 2, { size: 12, align: 'center', bold: true }); arrow(c, s * d * S, 8, s * d * S, 14 + m * 6, RED, 3); }
    });
    text(c, `Left turning effect`, 30, 30, { size: 13, color: SOFT }); text(c, `${p.m1} × 9.8 × ${n(p.d1)} = ${n(l, 1)} N m`, 30, 52, { bold: true, color: BLUE }); text(c, `Right turning effect`, 530, 30, { size: 13, color: SOFT, align: 'right' }); text(c, `${p.m2} × 9.8 × ${n(p.d2)} = ${n(r, 1)} N m`, 530, 52, { bold: true, color: ORANGE, align: 'right' });
    if (live) for (const g of this.grips(p)) grip(c, g[1], g[2]);
    foot(c, 372, Math.abs(l - r) < 1e-9 ? 'Balanced: the two torques are equal and opposite.' : `It turns ${r > l ? 'clockwise: the right' : 'anticlockwise: the left'} torque is larger.`, `Force up from the support = ${n((p.m1 + p.m2) * G, 1)} N (beam taken as light). Torque = force × distance.`, 16);
  },
  grips: (p) => [['d1', 280 - p.d1 * 96, 222], ['d2', 280 + p.d2 * 96, 222]],
  drag: (p, k, x) => ({ [k]: clamp(snap(Math.abs(x - 280) / 96, 0.25), 0.25, 2.5) }),
});

// ---- spinning with the arms in or out ----
export const spinOf = (p) => { const I = (r) => 2 + 2 * p.m * r * r, L = I(0.9) * p.w0; return { I: I(p.r), L, w: L / I(p.r), E: (L * L) / (2 * I(p.r)) }; };
const spin = sim({
  label: 'Spinning: arms in, arms out', hint: 'Pull the weights in and the turning gets faster', params: { r: 0.9, m: 3, w0: 2 },
  rows: [range('r', 'Weights from the axis', 0.15, 0.9, 0.05, 'm'), range('m', 'Each weight', 1, 6, 0.5, 'kg'), range('w0', 'Speed with arms out', 1, 4, 0.5, 'rad/s')],
  end: () => 60, step(r, p, dt) { r.ang = (r.ang || 0) + (r.on ? spinOf(p).w * dt : 0); },
  draw(c, p, t, live, rt) {
    const s = spinOf(p), a = rt?.ang ?? s.w * t, cx = 160, cy = 160, S = 120;
    dot(c, cx, cy, 132, '#f4f6f9', '#d5dae1', 2); turned(c, cx, cy, a, () => { line(c, [[-p.r * S, 0], [p.r * S, 0]], '#e0a878', 11); for (const k of [-1, 1]) dot(c, k * p.r * S, 0, 9 + p.m * 1.6, '#5f6b7a', INK, 2); c.beginPath(); c.ellipse(0, 0, 34, 19, 0, 0, PI * 2); c.fillStyle = BLUE; c.fill(); dot(c, 0, 0, 14, '#7a4a2a'); dot(c, 0, -13, 3.5, '#e0a878'); });
    c.beginPath(); c.arc(cx, cy, 142, -2.4, -2.4 + clamp(s.w / 5, 0.2, 1.8)); c.strokeStyle = GREEN; c.lineWidth = 3; c.stroke(); text(c, 'seen from above', cx, 308, { size: 12, color: SOFT, align: 'center' });
    [['Moment of inertia, I', `${n(s.I)} kg m²`, ORANGE, s.I / 12], ['Turning speed, ω', `${n(s.w)} rad/s`, GREEN, s.w / 20], ['Angular momentum, L = Iω', `${n(s.L)} kg m²/s`, PURPLE, s.L / 48], ['Kinetic energy, ½Iω²', `${n(s.E, 1)} J`, RED, s.E / 480]].forEach(([l, v, col, q], i) => { const y = 34 + i * 70; text(c, l, 326, y, { size: 13, color: SOFT }); text(c, v, 326, y + 21, { size: 18, bold: true, color: col }); c.fillStyle = '#eef1f5'; c.fillRect(326, y + 36, 214, 8); c.fillStyle = col; c.fillRect(326, y + 36, clamp(q, 0.01, 1) * 214, 8); });
    foot(c, 372, 'No outside torque: L stays the same.', 'Pulling in makes I smaller, so ω grows. The extra energy is work done by the arms.');
  },
});

// ---- orbits ----
export const GM = 398600, RE = 6371; // km³/s², km
export const orbitOf = (p) => { const r = p.r0 * 1000, vc = Math.sqrt(GM / r), k = p.k, a = r / (2 - k * k), e = Math.abs(k * k - 1); return { r, vc, v: vc * k, esc: vc * Math.SQRT2, a, e, near: k < 1 ? a * (1 - e) : r, T: k < Math.SQRT2 - 1e-9 ? 2 * PI * Math.sqrt(a ** 3 / GM) : Infinity, T0: 2 * PI * Math.sqrt(r ** 3 / GM) }; };
export const orbitPath = (p) => once('orbit', p, () => {
  const o = orbitOf(p), dt = o.T0 / 4000, end = Math.min(o.T, 5 * o.T0), pts = []; let x = o.r, y = 0, vx = 0, vy = o.v, hit = false;
  for (let i = 0; i * dt <= end + dt; i++) { if (i % 8 === 0) pts.push([x, y, Math.hypot(vx, vy)]); const g = (a, b) => { const q = -GM / Math.hypot(a, b) ** 3; return [a * q, b * q]; }, [ax, ay] = g(x, y); vx += (ax * dt) / 2; vy += (ay * dt) / 2; x += vx * dt; y += vy * dt; const [bx, by] = g(x, y); vx += (bx * dt) / 2; vy += (by * dt) / 2; if (Math.hypot(x, y) < RE) { hit = true; pts.push([x, y, Math.hypot(vx, vy)]); break; } if (Math.hypot(x, y) > 9 * o.r) break; }
  return { dt: dt * 8, pts, hit };
});
const hours = (s) => (s >= 172800 ? n(s / 86400, 1) + ' days' : s >= 7200 ? n(s / 3600, 1) + ' h' : n(s / 60, 0) + ' min');
const orbit = sim({
  label: 'Orbits', hint: 'Launch a satellite sideways: crash, circle, ellipse or escape', H: 420, params: { r0: 10, k: 1, area: false },
  rows: [range('k', 'Launch speed ÷ circular speed', 0.6, 1.5, 0.01, '×'), range('r0', 'Distance from the centre', 7, 42, 1, 'thousand km'), check('area', 'Equal areas in equal times'), acts('pre', [['set:k=1', 'Circle'], ['set:k=1.2', 'Ellipse'], ['set:k=1.42', 'Escape'], ['set:k=0.75,r0=10', 'Crash']])],
  end: (p) => { const q = orbitPath(p); return (q.pts.length - 1) * q.dt; }, rate: (p) => { const q = orbitPath(p); return ((q.pts.length - 1) * q.dt) / 9; },
  draw(c, p, t) {
    const o = orbitOf(p), q = orbitPath(p), all = q.pts, far = Math.max(...all.map((a) => Math.hypot(a[0], a[1]))), xs = all.map((a) => a[0]), ys = all.map((a) => a[1]), x0 = Math.min(-RE, ...xs), x1 = Math.max(RE, ...xs), y0 = Math.min(-RE, ...ys), y1 = Math.max(RE, ...ys), S = Math.min(360 / (x1 - x0), 330 / (y1 - y0)), X = (x) => 196 + (x - (x0 + x1) / 2) * S, Y = (y) => 182 - (y - (y0 + y1) / 2) * S, [x, y, v] = at(q, t), r = Math.hypot(x, y);
    c.save(); c.beginPath(); c.rect(0, 0, 386, 366); c.clip(); line(c, all.map((a) => [X(a[0]), Y(a[1])]), '#b9c0ca', 1.6, [5, 5]);
    const full = (all.length - 1) * q.dt, piece = full / 12, fan = (from, to, col) => { c.beginPath(); c.moveTo(X(0), Y(0)); for (let i = 0; i <= 24; i++) { const z = at(q, from + ((to - from) * i) / 24); c.lineTo(X(z[0]), Y(z[1])); } c.closePath(); c.fillStyle = col; c.fill(); };
    if (p.area && !q.hit) { fan(0, piece, 'rgba(224,123,0,.35)'); fan(clamp(t - piece, 0, full - piece), clamp(t, piece, full), 'rgba(42,157,58,.35)'); }
    line(c, all.slice(0, Math.floor(t / q.dt) + 1).map((a) => [X(a[0]), Y(a[1])]).concat([[X(x), Y(y)]]), BLUE, 2.6); dot(c, X(0), Y(0), Math.max(RE * S, 3), '#7db3e8', '#2b6aa8', 2); if (RE * S > 14) text(c, 'Earth', X(0), Y(0), { size: 12, align: 'center', color: '#0d3a66', bold: true });
    arrow(c, X(x), Y(y), X(x) + (X(0) - X(x)) * 0.3, Y(y) + (Y(0) - Y(y)) * 0.3, RED, 2.4); dot(c, X(x), Y(y), 6, INK, '#fff', 2); c.restore();
    [['Distance from the centre', `${n(r / 1000, 1)} thousand km`], ['Speed now', `${n(v)} km/s`], ['Circular speed here, √(GM/r₀)', `${n(o.vc)} km/s`], ['Escape speed here, √(2GM/r₀)', `${n(o.esc)} km/s`], ['Time for one orbit', q.hit || o.T === Infinity ? 'none' : hours(o.T)], ['Energy per kg (KE + PE)', `${n(v * v / 2 - GM / r, 1)} MJ`]].forEach(([l, s], i) => { text(c, l, 392, 26 + i * 55, { size: 12, color: SOFT, max: 162 }); text(c, s, 392, 46 + i * 55, { size: 16, bold: true, max: 162 }); });
    foot(c, 420, q.hit ? 'Too slow: it falls back to the Earth.' : p.k >= Math.SQRT2 - 1e-3 ? 'It escapes: the total energy is not negative.' : Math.abs(p.k - 1) < 1e-9 ? 'A circle: gravity is just the pull it needs.' : 'An ellipse, with the Earth at one focus.', p.area && !q.hit ? 'The two coloured areas took the same time, and they are equal (Kepler’s second law).' : 'Red: the pull of the Earth. It is fastest where it is nearest.');
  },
});

// ---- g inside and outside the Earth ----
export const gAt = (r) => (r < 1 ? G * r : G / (r * r)), vAt = (r) => (r < 1 ? -62.6 * (1.5 - 0.5 * r * r) : -62.6 / r); // r in Earth radii; V in MJ/kg
const gdepth = sim({
  label: 'g above and below the ground', hint: 'Drag from the centre of the Earth out into space', still: true, params: { r: 1.5, what: 'g' },
  rows: [range('r', 'Distance from the centre', 0, 4, 0.05, '× R'), select('what', 'Graph', { g: 'Acceleration g', v: 'Potential V' })],
  draw(c, p, t, live) {
    const g = p.what === 'g', f = g ? gAt : vAt, k = graph(c, { x: 54, y: 20, w: 490, h: 196 }, [0, 4], g ? [0, 11] : [-100, 0], { yl: g ? 'g (m/s²)' : 'V (MJ/kg)', ticks: true });
    k.plot(f, { color: g ? BLUE : PURPLE, w: 3 }); line(c, [[k.X(1), 20], [k.X(1), 270]], '#8a919b', 1.4, [5, 4]); text(c, 'surface', k.X(1) + 5, 208, { size: 12, color: SOFT, halo: true });
    const y = 272; c.save(); c.beginPath(); c.rect(54, 236, 500, 74); c.clip(); dot(c, k.X(0), y, k.X(1) - k.X(0), '#a8cdf0', '#2b6aa8', 2); c.restore(); text(c, 'Earth', k.X(0) + 34, y + 24, { size: 12, color: '#0d3a66', bold: true }); const x = k.X(p.r); if (f(p.r) && g && p.r > 0.02) arrow(c, x, y, x - gAt(p.r) * 7 - 4, y, RED, 3.4); dot(c, x, y, 7, INK, '#fff', 2); dot(c, x, k.Y(f(p.r)), 6, RED, '#fff', 2); if (live) grip(c, x, y);
    foot(c, 372, g ? `At ${n(p.r)} R:  g = ${n(gAt(p.r))} m/s²  (${n((gAt(p.r) / G) * 100, 0)}% of the surface value)` : `At ${n(p.r)} R:  V = ${n(vAt(p.r), 1)} MJ/kg`, g ? 'Outside g falls as 1/r². Inside, if the density were even, g falls in a straight line to 0.' : 'To escape from here, each kg needs this much energy. V is zero very far away.', 16);
  },
  grips: (p) => [['r', 54 + p.r * 122.5, 272]], drag: (p, k, x) => ({ r: clamp(snap((x - 54) / 122.5, 0.05), 0, 4) }),
});
export const ENERGY11 = { etrack, vcircle, rolling, balance, spin }, SPACE11 = { orbit, gdepth };
