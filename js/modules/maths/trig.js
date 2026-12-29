// Trigonometry: the unit circle, and heights and distances worked one line at a time.
import { text, line, arrow, dot, grip, poly, INK, SOFT, BLUE, RED, GREEN, ORANGE, PURPLE, RAD, n, sim, range, select, check, acts, rich } from '../sims/simkit.js';
import { stepSheet } from '../sims/stepsheet.js';

// ---- exact values ----
const SIN = { 0: '0', 30: '1/2', 45: '1/√2', 60: '√3/2', 90: '1' }, TAN = { 0: '0', 30: '1/√3', 45: '1', 60: '√3', 90: '' };
const signed = (s, neg) => (s === '0' || s === '' ? s : neg ? '−' + s : s);
// 'sin' | 'cos' | 'tan' of a whole number of degrees: exact where there is a simple form ('' = no value), else null
export function exact(f, deg) {
  const a = ((deg % 360) + 360) % 360, q = Math.floor(a / 90), ref = q === 0 ? a : q === 1 ? 180 - a : q === 2 ? a - 180 : 360 - a;
  if (!(ref in SIN)) return null;
  return f === 'sin' ? signed(SIN[ref], a > 180) : f === 'cos' ? signed(SIN[90 - ref], a > 90 && a < 270) : signed(TAN[ref], a % 180 > 90);
}
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
export function radians(deg) { if (!deg) return '0'; const g = gcd(deg, 180), a = deg / g, b = 180 / g; return `${a === 1 ? '' : a}π${b === 1 ? '' : '/' + b}`; }
const stack = (s) => (s.includes('/') ? (s[0] === '−' ? `−{${s.slice(1)}}` : `{${s}}`) : s);
const val = (f, deg) => { const e = exact(f, deg), v = { sin: Math.sin, cos: Math.cos, tan: Math.tan }[f](deg * RAD); return e === '' ? 'no value' : e === null ? n(v, 3) : `${stack(e)}${/[√/]/.test(e) ? ` = ${n(v, 3)}` : ''}`; };

// ---- unit circle ----
const O = [142, 172], R = 100, G = { x: 312, y: 72, w: 232, h: 200 }, COL = { sin: RED, cos: BLUE, tan: GREEN };
const QUAD = ['All three are positive', 'Only sin is positive', 'Only tan is positive', 'Only cos is positive'];
const now = (p, t) => Math.round((((p.a + t * 15) % 360) + 360) % 360);
const same = (p, r) => { const k = p.a + p.f; if (r.key !== k) { if (r.key !== undefined && r.a !== p.a) r.t = 0; r.key = k; r.a = p.a; r.show = false; } };
const unit = sim({
  kit: 'maths', label: 'Unit circle', hint: 'Drag the point round: sin, cos and tan as lengths, with exact values and the graph', H: 452, params: { a: 30, f: 'sin', snap: false, ask: false },
  controls: () => [range('a', 'Angle', 0, 360, 1, '°'), select('f', 'Graph of', { sin: 'sin', cos: 'cos', tan: 'tan' }), check('snap', 'Stop only at 30°, 45°, 60°, 90° …'), check('ask', 'Hide the values until I tap them'), acts('go', [0, 30, 45, 60, 90].map((a) => [`set:a=${a}`, a + '°']))],
  draw(c, p, t0, live, r) {
    same(p, r); const a = now(p, r.t ?? t0), x = Math.cos(a * RAD), y = Math.sin(a * RAD), P = [O[0] + R * x, O[1] - R * y], T = Math.tan(a * RAD), flat = a % 180 === 90, col = COL[p.f], hide = p.ask && !r.show && r.cover !== 'open';
    text(c, `θ = ${a}°`, 16, 24, { size: 20, bold: true, color: PURPLE }); rich(c, `= ${stack(radians(a))} radians`, 114, 25, { size: 15, color: SOFT, max: 170 });
    line(c, [[O[0] - R - 24, O[1]], [O[0] + R + 26, O[1]]], '#8a919b', 1.4); line(c, [[O[0], O[1] - R - 18], [O[0], O[1] + R + 18]], '#8a919b', 1.4);
    c.beginPath(); c.arc(...O, R, 0, 7); c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
    for (let d = 0; d < 360; d += 15) if (d % 30 === 0 || d % 45 === 0) dot(c, O[0] + R * Math.cos(d * RAD), O[1] - R * Math.sin(d * RAD), 2.4, '#8a919b');
    if (a) { c.beginPath(); c.moveTo(...O); c.arc(...O, 26, 0, -a * RAD, true); c.closePath(); c.fillStyle = 'rgba(122,79,201,.16)'; c.fill(); c.strokeStyle = PURPLE; c.lineWidth = 1.6; c.stroke(); }
    if (!flat && Math.abs(T) < 1.62) { line(c, [[O[0] + R, O[1]], [O[0] + R, O[1] - R * T]], GREEN, p.f === 'tan' ? 5 : 2.4); line(c, [x < 0 ? P : O, [O[0] + R, O[1] - R * T]], '#9aa1ab', 1.2, [4, 4]); }
    line(c, [O, P], INK, 2.4); line(c, [O, [P[0], O[1]]], BLUE, p.f === 'cos' ? 5 : 2.4); line(c, [[P[0], O[1]], P], RED, p.f === 'sin' ? 5 : 2.4);
    if (Math.abs(y) > 0.25) text(c, 'sin', P[0] + (x < 0 || x > 0.75 ? -8 : 8), O[1] - (R * y) / 2, { size: 13, bold: true, color: RED, halo: true, align: x < 0 || x > 0.75 ? 'right' : 'left' });
    if (Math.abs(x) > 0.3) text(c, 'cos', O[0] + (R * x) / 2, O[1] + (y < 0 ? -10 : 12), { size: 13, bold: true, color: BLUE, halo: true, align: 'center' });
    text(c, '1', O[0] + (R * x) / 2 + 10 * y * (x < 0 ? 1 : -1), O[1] - (R * y) / 2 - 10 * Math.abs(x), { size: 13, bold: true, halo: true, align: 'center' });
    // the graph; for sin its height matches the circle, so the point can be followed across
    const top = p.f === 'tan' ? 3 : 1, X = (d) => G.x + (d / 360) * G.w, Y = (v) => O[1] - (v / top) * R, fn = { sin: Math.sin, cos: Math.cos, tan: Math.tan }[p.f];
    c.fillStyle = '#fafbfc'; c.fillRect(G.x, G.y, G.w, G.h); for (const d of [0, 90, 180, 270, 360]) { line(c, [[X(d), G.y], [X(d), G.y + G.h]], '#e4e8ee', 1); text(c, d + '°', X(d), G.y + G.h + 12, { size: 11, color: SOFT, align: 'center' }); }
    for (const v of [-top, 0, top]) { line(c, [[G.x, Y(v)], [G.x + G.w, Y(v)]], v ? '#e4e8ee' : '#8a919b', v ? 1 : 1.4); text(c, n(v), G.x - 6, Y(v), { size: 11, color: SOFT, align: 'right' }); }
    text(c, `y = ${p.f} θ`, G.x + G.w, G.y - 14, { size: 16, bold: true, color: col, align: 'right' });
    c.save(); c.beginPath(); c.rect(G.x, G.y - 2, G.w, G.h + 4); c.clip(); for (const [u, w] of p.f === 'tan' ? [[0, 89], [91, 269], [271, 360]] : [[0, 360]]) { const l = []; for (let d = u; d <= w; d += 2) l.push([X(d), Y(fn(d * RAD))]); line(c, l, '#b9c0ca', 2); const m = l.slice(0, Math.max(0, Math.floor((a - u) / 2) + 1)); if (m.length > 1) line(c, m, col, 3.2); } c.restore();
    const v = fn(a * RAD); if (!(p.f === 'tan' && (flat || Math.abs(v) > 3))) { if (p.f === 'sin') line(c, [P, [X(a), Y(v)]], RED, 1.2, [4, 4]); line(c, [[X(a), Y(0)], [X(a), Y(v)]], col, 2); dot(c, X(a), Y(v), 5, col, '#fff'); }
    if (live) grip(c, ...P); dot(c, ...P, 5, PURPLE);
    // values
    line(c, [[0, 300], [560, 300]], '#e5e7eb', 1);
    ['sin', 'cos', 'tan'].forEach((f, i) => { const bx = 12 + i * 181; c.beginPath(); c.roundRect(bx, 308, 174, 52, 8); c.fillStyle = hide ? '#fff3cf' : f === p.f ? '#eef4ff' : '#f6f7f9'; c.fill(); text(c, `${f} θ`, bx + 10, 334, { bold: true, size: 15, color: COL[f] }); if (hide) text(c, '?', bx + 100, 334, { bold: true, size: 18, color: '#7a5a00', align: 'center' }); else rich(c, val(f, a), bx + 58, 334, { size: 16, bold: true, max: 108 }); });
    const q = a % 90 ? Math.floor(a / 90) : -1; text(c, q < 0 ? 'On an axis' : `Quadrant ${q + 1}: ${QUAD[q].toLowerCase()}`, 16, 382, { bold: true });
    text(c, `P is (cos θ, sin θ)${hide ? '' : ` = (${n(x, 3)}, ${n(y, 3)})`}, and cos²θ + sin²θ = 1`, 104, 427, { size: 14, color: SOFT, max: 440 });
  },
  grips: (p, t) => { const a = now(p, t); return [['a', O[0] + R * Math.cos(a * RAD), O[1] - R * Math.sin(a * RAD)]]; },
  drag(p, k, x, y) { const d = (Math.atan2(O[1] - y, x - O[0]) / RAD + 360) % 360, near = [0, 30, 45, 60, 90].flatMap((q) => [q, 180 - q, 180 + q, 360 - q]).map((q) => [Math.abs(d - q), q % 360]).sort((a, b) => a[0] - b[0])[0]; return { a: p.snap || near[0] < 2.5 ? near[1] : Math.round(d) % 360 }; },
  tap(p, x, y, r) { if (p.ask && y >= 306 && y <= 362) { r.show = !r.show; return true; } return false; },
  next(p, r) { if (!p.ask || r.show) return false; r.show = true; return true; },
});

// ---- heights and distances ----
const KIND = { up: 'Height of a tower', down: 'Looking down at a boat', two: 'Walking towards a tower', flag: 'Flagstaff on a tower', sun: 'Angle of the sun' };
const T = (d) => { const e = exact('tan', d); return e && e.includes('/') ? `{${e}}` : e || n(Math.tan(d * RAD), 3); }, tn = (d) => Math.tan(d * RAD), m = (v) => n(v, 2);
export function solve(p) {
  if (p.kind === 'up') { const x = p.d * tn(p.a); return { x, h: x + p.e }; }
  if (p.kind === 'down') return { d: p.h / tn(p.a) };
  if (p.kind === 'two') { const h = p.w / (1 / tn(p.a) - 1 / tn(p.b)); return { h, d: h / tn(p.b) }; }
  if (p.kind === 'flag') { const h = (p.f * tn(p.a)) / (tn(p.b) - tn(p.a)); return { h, d: h / tn(p.a) }; }
  return { a: Math.atan(p.h / p.s) / RAD };
}
function working(p) {
  const q = solve(p), a = p.a, b = p.b;
  if (p.kind === 'up') return [['In the right triangle', `tan ${a}° = {x/${m(p.d)}}`], [`tan ${a}° = ${exact('tan', a) ?? n(tn(a), 3)}`, `x = ${m(p.d)} × ${T(a)} = ${m(q.x)} m`], p.e ? ['Add the height of the eye', `h = x + ${m(p.e)} = ${m(q.x)} + ${m(p.e)}`] : ['Measured from the ground', 'h = x'], ['Height of the tower', `h = ${m(q.h)} m`]];
  if (p.kind === 'down') return [['Alternate angles are equal', `angle at the boat = ${a}°`], ['In the right triangle', `tan ${a}° = {${m(p.h)}/d}`], ['Turn it round', `d = ${m(p.h)} ÷ ${T(a)}`], ['Distance of the boat', `d = ${m(q.d)} m`]];
  if (p.kind === 'two') return [['Near point', `tan ${b}° = {h/d}   so   d = h ÷ ${T(b)}`], ['Far point', `tan ${a}° = {h/d + ${m(p.w)}}   so   d + ${m(p.w)} = h ÷ ${T(a)}`], ['Take one from the other', `${m(p.w)} = h ÷ ${T(a)} − h ÷ ${T(b)} = ${n(1 / tn(a) - 1 / tn(b), 3)} h`], ['Height of the tower', `h = ${m(q.h)} m`], ['Distance from the near point', `d = ${m(q.h)} ÷ ${T(b)} = ${m(q.d)} m`]];
  if (p.kind === 'flag') return [['Foot of the flagstaff', `tan ${a}° = {h/d}   so   d = h ÷ ${T(a)}`], ['Top of the flagstaff', `tan ${b}° = {h + ${m(p.f)}/d}   so   h + ${m(p.f)} = d × ${T(b)}`], ['Put d in', `h + ${m(p.f)} = ${n(tn(b) / tn(a), 3)} h`], ['Height of the tower', `h = ${m(p.f)} ÷ ${n(tn(b) / tn(a) - 1, 3)} = ${m(q.h)} m`], ['Distance', `d = ${m(q.h)} ÷ ${T(a)} = ${m(q.d)} m`]];
  const nice = [30, 45, 60].find((d) => Math.abs(q.a - d) < 0.05); return [['In the right triangle', `tan θ = {height/shadow} = {${m(p.h)}/${m(p.s)}} = ${n(p.h / p.s, 3)}`], ['Which angle has this tan?', nice ? `tan ${nice}° = ${T(nice)}` : `θ = tan⁻¹ ${n(p.h / p.s, 3)}`], ['Angle of the sun', `θ = ${n(q.a, 1)}°`]];
}
const BY = 226; // the ground
function tower(c, x, top, w = 34) { poly(c, [[x, BY], [x, top], [x + w, top], [x + w, BY]], '#f3dcb8', INK, 2); for (let y = top + 14; y < BY - 6; y += 18) for (const q of [0.25, 0.62]) { c.fillStyle = '#c99b5a'; c.fillRect(x + w * q, y, 5, 7); } }
function person(c, x, top) { const h = Math.max(16, BY - top), y = BY - h, r = Math.min(6, h * 0.16); dot(c, x, y + r, r, INK); line(c, [[x, y + 2 * r], [x, BY - h * 0.38]], INK, 2.4); line(c, [[x - h * 0.13, BY], [x, BY - h * 0.38], [x + h * 0.13, BY]], INK, 2.4); }
const arc = (c, x, y, r, from, to, label, color) => { c.beginPath(); c.arc(x, y, r, -from * RAD, -to * RAD, to > from); c.strokeStyle = color; c.lineWidth = 2; c.stroke(); const q = ((from + to) / 2) * RAD; text(c, label, x + (r + 20) * Math.cos(q), y - (r + 13) * Math.sin(q), { size: 14, bold: true, color, halo: true, align: 'center' }); };
const span = (c, x0, x1, y, label, color = INK) => { arrow(c, (x0 + x1) / 2, y, x0, y, color, 1.4, 8); arrow(c, (x0 + x1) / 2, y, x1, y, color, 1.4, 8); text(c, label, (x0 + x1) / 2, y, { size: 14, bold: true, color, halo: true, align: 'center' }); };
const rise = (c, y0, y1, x, label, color = INK) => { arrow(c, x, (y0 + y1) / 2, x, y0, color, 1.4, 8); arrow(c, x, (y0 + y1) / 2, x, y1, color, 1.4, 8); text(c, label, x + 8, (y0 + y1) / 2, { size: 14, bold: true, color, halo: true, max: 552 - x }); };
const heights = stepSheet({
  kit: 'maths', label: 'Heights and distances', hint: 'Angles of elevation and depression: draw it, then work it out line by line', H: 496, TOP: 268, tip: 'What do we know, and what do we want? Mark the right triangle first.', params: { kind: 'up', d: 20, a: 30, b: 60, e: 1.5, h: 30, w: 20, f: 5, s: 30 },
  controls: (p) => [select('kind', 'Question', KIND), ...{ up: [range('d', 'Distance', 5, 100, 1, 'm'), range('a', 'Angle of elevation', 10, 75, 1, '°'), range('e', 'Height of the eye', 0, 2, 0.1, 'm')], down: [range('h', 'Height of the lighthouse', 10, 100, 1, 'm'), range('a', 'Angle of depression', 10, 75, 1, '°')], two: [range('w', 'Walked', 5, 100, 1, 'm'), range('a', 'First angle', 10, 65, 1, '°'), range('b', 'Second angle', 15, 75, 1, '°')], flag: [range('f', 'Flagstaff', 1, 20, 0.5, 'm'), range('a', 'Angle to its foot', 10, 65, 1, '°'), range('b', 'Angle to its top', 15, 75, 1, '°')], sun: [range('h', 'Height of the tower', 10, 100, 1, 'm'), range('s', 'Shadow', 5, 150, 1, 'm')] }[p.kind]],
  fix: (p, k) => (p.kind !== 'two' && p.kind !== 'flag' ? {} : k === 'b' ? { a: Math.max(10, Math.min(p.a, p.b - 5)) } : { b: Math.min(75, Math.max(p.b, p.a + 5)), a: Math.min(p.a, 70) }),
  lines: working,
  top(c, p, live, at, all) {
    const q = solve(p), done = at === all, k = p.kind, known = (v) => (done ? `${m(v)} m` : '?');
    const wide = { up: p.d, down: q.d, two: (q.d || 0) + p.w, flag: q.d, sun: p.s }[k], tall = { up: q.h, down: p.h, two: q.h, flag: (q.h || 0) + p.f, sun: p.h }[k], s = Math.min(350 / wide, 176 / tall), X = 418, top = BY - tall * s, x0 = X - wide * s;
    line(c, [[10, BY], [550, BY]], k === 'down' ? '#5aa0d8' : '#5b8c4a', 3);
    if (k === 'up') { const eye = BY - p.e * s; tower(c, X, top); person(c, x0 - 3, eye - 4); line(c, [[x0, eye], [X, eye]], SOFT, 1.4, [5, 5]); line(c, [[x0, eye], [X, top]], ORANGE, 2.6); arc(c, x0, eye, 42, 0, p.a, `${p.a}°`, BLUE); span(c, x0, X, 246, `${m(p.d)} m`); rise(c, top, BY, X + 48, `h = ${known(q.h)}`, GREEN); if ((eye - top) > 40) text(c, 'x', X - 10, (eye + top) / 2, { size: 16, bold: true, italic: true, color: RED, halo: true, align: 'center' }); } else if (k === 'down') {
      tower(c, X, top); line(c, [[X, top], [x0 - 10, top]], SOFT, 1.4, [5, 5]); line(c, [[X, top], [x0, BY]], ORANGE, 2.6); arc(c, X, top, 46, 180, 180 + p.a, `${p.a}°`, BLUE); if (at) arc(c, x0, BY, 40, 0, p.a, `${p.a}°`, BLUE); poly(c, [[x0 - 20, BY - 4], [x0 + 16, BY - 4], [x0 + 9, BY + 7], [x0 - 14, BY + 7]], '#fff', INK, 2); span(c, x0, X, 248, `d = ${known(q.d)}`, GREEN); rise(c, top, BY, X + 48, `${m(p.h)} m`); } else if (k === 'two') {
      const xn = X - q.d * s; tower(c, X, top); person(c, x0, BY - 18); person(c, xn, BY - 18); line(c, [[x0, BY], [X, top]], ORANGE, 2.4); line(c, [[xn, BY], [X, top]], ORANGE, 2.4); arc(c, x0, BY, 48, 0, p.a, `${p.a}°`, BLUE); arc(c, xn, BY, 34, 0, p.b, `${p.b}°`, PURPLE); span(c, x0, xn, 246, `${m(p.w)} m`); span(c, xn, X, 246, done ? `${m(q.d)} m` : 'd', GREEN); rise(c, top, BY, X + 48, `h = ${at >= 4 ? m(q.h) + ' m' : '?'}`, GREEN); } else if (k === 'flag') {
      const roof = BY - q.h * s; tower(c, X, roof); line(c, [[X + 2, roof], [X + 2, top]], INK, 3); poly(c, [[X + 3, top], [X + 28, top + 8], [X + 3, top + 16]], RED, null); line(c, [[x0, BY], [X, roof]], ORANGE, 2.4); line(c, [[x0, BY], [X, top]], ORANGE, 2.4); arc(c, x0, BY, 62, 0, p.a, `${p.a}°`, BLUE); arc(c, x0, BY, 36, 0, p.b, `${p.b}°`, PURPLE); span(c, x0, X, 246, done ? `${m(q.d)} m` : 'd', GREEN); rise(c, top, roof, X + 48, `${m(p.f)} m`); rise(c, roof, BY, X + 48, `h = ${at >= 4 ? m(q.h) + ' m' : '?'}`, GREEN); } else {
      tower(c, X, top); line(c, [[x0, BY], [X, BY]], '#3a3f47', 7); line(c, [[x0, BY], [X, top]], ORANGE, 2.4, [7, 5]); const u = Math.hypot(p.s, p.h), sx = Math.min(536, X + (p.s / u) * 70), sy = Math.max(18, top - (p.h / u) * 70); dot(c, sx, sy, 13, '#ffc933', ORANGE, 2); arc(c, x0, BY, 42, 0, q.a, done ? `${n(q.a, 1)}°` : 'θ', BLUE); span(c, x0, X, 248, `shadow ${m(p.s)} m`); rise(c, top, BY, X + 48, `${m(p.h)} m`); }
    line(c, [[X - 9, BY - 2], [X - 9, BY - 11], [X, BY - 11]], INK, 1.4);
  },
});
export const TRIG = { unit, heights };
