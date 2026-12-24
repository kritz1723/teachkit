// More physics simulations: collisions, circular motion, electric and magnetic fields.
import { collide, meetTime, kinetic, eField, bField, follow, chargeLines, strengthE, orbit, orbitTime, chargePath } from './fieldmath.js';
import { INK, SOFT, BLUE, RED, GREEN, ORANGE, n, line, arrow, text, dot, grip } from './draw.js';
const range = (k, label, min, max, step, unit) => ({ type: 'range', k, label, min, max, step, unit }), clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// ---- collisions ----
const TX = 30, TK = 50, GY = 122; // 10 m of track, 50 px to the metre
const half = (m) => 0.28 + 0.13 * Math.cbrt(m), start = (p) => [1.6, 6]; // where they start, in metres
const gapOf = (p) => start(p)[1] - start(p)[0] - half(p.m1) - half(p.m2);
const collisionSim = {
  kit: 'physics', label: 'Collision', hint: 'Two carts meet: momentum and energy before and after', H: 372, params: { m1: 1, v1: 2, m2: 1, v2: 0, e: 1 },
  rows: [range('m1', 'Mass 1', 0.5, 10, 0.5, 'kg'), range('v1', 'Velocity 1', -3, 3, 0.1, 'm/s'), range('m2', 'Mass 2', 0.5, 10, 0.5, 'kg'), range('v2', 'Velocity 2', -3, 3, 0.1, 'm/s'), range('e', 'Bounciness', 0, 1, 0.05, ''), { type: 'acts', k: 'pre', list: [['set:e=1', 'Elastic'], ['set:e=0', 'Stick together']] }],
  end: (p) => { const T = meetTime(p, gapOf(p)); return Number.isFinite(T) ? T + 3 : 4; },
  draw(c, p, t) {
    const T = meetTime(p, gapOf(p)), { u1, u2 } = collide(p), hit = t >= T, [a, b] = start(p), at = (x, v, u) => x + v * Math.min(t, T) + (hit ? u * (t - T) : 0);
    const now = [[p.m1, hit ? u1 : p.v1, at(a, p.v1, u1), '#cfe0ff', BLUE], [p.m2, hit ? u2 : p.v2, at(b, p.v2, u2), '#ffe0cc', ORANGE]];
    line(c, [[TX - 12, GY], [TX + 512, GY]], INK, 2); for (let m = 0; m <= 10; m++) { line(c, [[TX + m * TK, GY], [TX + m * TK, GY + 6]], INK, 1.4); if (m % 2 === 0) text(c, m + (m === 10 ? ' m' : ''), TX + m * TK, GY + 17, { size: 12, color: SOFT, align: 'center' }); }
    now.forEach(([m, v, x, fill, col]) => {
      const w = half(m) * TK, h = 26 + 9 * Math.cbrt(m), X = TX + x * TK, y = GY - 9;
      c.fillStyle = fill; c.strokeStyle = col; c.lineWidth = 2; c.fillRect(X - w, y - h, 2 * w, h); c.strokeRect(X - w, y - h, 2 * w, h); for (const s of [-0.55, 0.55]) dot(c, X + w * s, GY - 6, 5.5, INK);
      text(c, `${n(m, 1)} kg`, X, y - h / 2, { size: 12, align: 'center' });
      if (Math.abs(v) > 0.01) arrow(c, X, y - h - 14, X + Math.sign(v) * (12 + Math.abs(v) * 20), y - h - 14, col, 3); text(c, `${n(v)} m/s`, X, y - h - 30, { size: 13, color: col, align: 'center', halo: true, bold: true });
    });
    // before and after: momentum and energy
    const P = [p.m1 * p.v1, p.m2 * p.v2], Q = [p.m1 * u1, p.m2 * u2], K = [kinetic(p.m1, p.v1), kinetic(p.m2, p.v2)], L = [kinetic(p.m1, u1), kinetic(p.m2, u2)], sum = (l) => l[0] + l[1], met = Number.isFinite(T);
    const bar = (y, label, [q, r], top, unit, zero) => {
      const k = (zero ? 180 : 360) / top, x0 = zero ? 300 : 120; text(c, label, 16, y, { size: 13 }); line(c, [[x0, y - 10], [x0, y + 10]], '#8a919b', 1.2); let pos = x0, neg = x0;
      for (const [v, col] of [[q, BLUE], [r, ORANGE]]) { const w = Math.abs(v) * k; c.fillStyle = col; c.globalAlpha = 0.75; if (v >= 0) { c.fillRect(pos, y - 7, w, 14); pos += w; } else { neg -= w; c.fillRect(neg, y - 7, w, 14); } c.globalAlpha = 1; }
      text(c, `${n(q + r)} ${unit}`, 548, y, { size: 13, bold: true, align: 'right' });
    };
    const mt = Math.max(0.1, ...[P, Q].map(([x, y]) => Math.max(Math.max(x, 0) + Math.max(y, 0), Math.max(-x, 0) + Math.max(-y, 0)))) * 1.02, kt = Math.max(0.1, sum(K), sum(L)) * 1.25;
    text(c, 'Momentum', 16, 162, { bold: true }); bar(184, 'before', P, mt * 1.3, 'kg m/s', true); if (hit) bar(208, 'after', Q, mt * 1.3, 'kg m/s', true);
    text(c, 'Kinetic energy', 16, 238, { bold: true }); bar(260, 'before', K, kt, 'J'); if (hit) bar(284, 'after', L, kt, 'J');
    const lost = sum(K) - sum(L);
    text(c, !met ? 'They never meet: 1 must move faster than 2.' : !hit ? 'Total momentum before the collision' : lost < 0.005 ? 'Momentum and kinetic energy are both unchanged.' : `Momentum is unchanged. ${n(lost)} J of kinetic energy became heat and sound.`, 104, 336, { bold: true, max: 446 });
    text(c, `t = ${n(t, 1)} s${met ? (hit ? '' : `     they meet at ${n(T, 1)} s`) : ''}`, 104, 356, { size: 13, color: SOFT });
  },
};

// ---- circular motion, seen from above ----
const CX = 200, CY = 158, CK = 40;
const circleSim = {
  kit: 'physics', label: 'Circular motion', hint: 'Spin a ball on a string, then cut the string', H: 372, params: { r: 2, v: 4, m: 1, arrows: true },
  rows: [range('r', 'Radius', 0.5, 3, 0.1, 'm'), range('v', 'Speed', 0.5, 10, 0.1, 'm/s'), range('m', 'Mass', 0.1, 5, 0.1, 'kg'), { type: 'check', k: 'arrows', label: 'Show velocity and force' }, { type: 'acts', k: 'cut', list: [['do:cut', 'Cut the string']] }, { type: 'html', k: 'tip', html: 'Cut the string while it moves: which way does the ball go?' }],
  act(r) { if (r.cut === undefined && r.t > 0) r.cut = r.t; },
  draw(c, p, t, live, rt) {
    const R = p.r * CK, w = p.v / p.r, ta = rt.cut === undefined ? t : Math.min(t, rt.cut), a = -w * ta, free = t - ta, dx = Math.sin(a), dy = -Math.cos(a), bx = CX + R * Math.cos(a), by = CY + R * Math.sin(a), x = bx + dx * p.v * free * CK, y = by + dy * p.v * free * CK, F = (p.m * p.v * p.v) / p.r, T = (2 * Math.PI) / w;
    c.save(); c.beginPath(); c.rect(0, 0, 560, 314); c.clip();
    c.beginPath(); c.arc(CX, CY, R, 0, Math.PI * 2); c.strokeStyle = '#c3cad4'; c.lineWidth = 1.5; c.setLineDash([5, 5]); c.stroke(); c.setLineDash([]);
    if (free) line(c, [[bx, by], [x, y]], '#f3b0b0', 2, [5, 5]);
    if (!free) line(c, [[CX, CY], [x, y]], INK, 1.8); dot(c, CX, CY, 4, INK);
    if (p.arrows) { const L = 24 + p.v * 7, f = Math.min(R * 0.9, 18 + Math.sqrt(F) * 9); arrow(c, x, y, x + dx * L, y + dy * L, RED, 3); text(c, 'velocity', x + dx * (L + 14), y + dy * (L + 14), { size: 13, color: RED, align: dx < -0.3 ? 'right' : dx > 0.3 ? 'left' : 'center', halo: true }); if (!free) { arrow(c, x, y, x - Math.cos(a) * f, y - Math.sin(a) * f, GREEN, 3); } }
    dot(c, x, y, 8 + 4 * Math.cbrt(p.m), BLUE); c.restore();
    const X = 392; text(c, 'Force to the centre', X, 60, { size: 13, color: GREEN, bold: true }); text(c, free ? '0 N' : `${n(F, 1)} N`, X, 86, { size: 24, bold: true }); text(c, 'F = m v² / r', X, 112, { size: 13, color: SOFT });
    text(c, 'Acceleration', X, 148, { size: 13, color: SOFT }); text(c, free ? '0 m/s²' : `${n(p.v * p.v / p.r, 1)} m/s²`, X, 170, { size: 18, bold: true }); text(c, 'Time for one turn', X, 206, { size: 13, color: SOFT }); text(c, `${n(T)} s`, X, 228, { size: 18, bold: true }); text(c, 'Turns per second', X, 260, { size: 13, color: SOFT }); text(c, `${n(1 / T)} Hz`, X, 282, { size: 18, bold: true });
    line(c, [[0, 314], [560, 314]], '#e5e7eb', 1);
    text(c, free ? 'No force now, so it goes straight on at the same speed.' : 'The speed stays the same; the direction keeps changing.', 104, 336, { bold: true }); text(c, `t = ${n(t, 1)} s     seen from above`, 104, 356, { size: 13, color: SOFT });
  },
};

// ---- fields: arrowheads part-way along a line ----
function fieldLine(c, pts, color, w = 1.7) {
  line(c, pts, color, w); const inBox = (q) => q[0] > 8 && q[0] < 552 && q[1] > 8 && q[1] < 306, seen = pts.map((q, i) => (inBox(q) ? i : -1)).filter((i) => i > 1);
  if (seen.length < 14) return; const i = seen[Math.floor(seen.length * 0.5)], [x, y] = pts[i], [a, b] = pts[i - 2], g = Math.atan2(y - b, x - a); arrow(c, x - 6 * Math.cos(g), y - 6 * Math.sin(g), x + 6 * Math.cos(g), y + 6 * Math.sin(g), color, w, 11);
}
const clipTop = (c) => { c.save(); c.beginPath(); c.rect(0, 0, 560, 314); c.clip(); }, inside = (x, y) => [clamp(Math.round(x), 20, 540), clamp(Math.round(y), 20, 294)];
const chargesOf = (p) => [1, 2, 3].map((i) => ({ q: p['q' + i], x: p['x' + i], y: p['y' + i], i })).filter((q) => q.q);
const efieldSim = {
  kit: 'physics', label: 'Electric field', hint: 'Drag charges and see the field lines change', H: 372, still: true, params: { q1: 1, x1: 190, y1: 157, q2: -1, x2: 370, y2: 157, q3: 0, x3: 280, y3: 70, probe: true, px: 280, py: 230 },
  rows: [{ type: 'acts', k: 'pre', list: [['set:q1=1,q2=-1,q3=0', '+ and −'], ['set:q1=1,q2=1,q3=0', '+ and +'], ['set:q1=1,q2=0,q3=0', 'One']] }, range('q1', 'Charge 1', -3, 3, 1, 'nC'), range('q2', 'Charge 2', -3, 3, 1, 'nC'), range('q3', 'Charge 3', -3, 3, 1, 'nC'), { type: 'check', k: 'probe', label: 'Measure at a point' }, { type: 'html', k: 'tip', html: 'Drag the charges and the measuring point.' }],
  draw(c, p, t, live) {
    const l = chargesOf(p); clipTop(c); for (const q of chargeLines(l)) fieldLine(c, q, '#6f8fd6');
    for (const q of l) { dot(c, q.x, q.y, 14, q.q > 0 ? RED : BLUE, '#fff', 2); text(c, `${q.q > 0 ? '+' : '−'}${Math.abs(q.q) > 1 ? Math.abs(q.q) : ''}`, q.x, q.y + 1, { size: 16, bold: true, color: '#fff', align: 'center' }); }
    const E = strengthE(l, p.px, p.py), near = l.some((q) => Math.hypot(q.x - p.px, q.y - p.py) < 16);
    if (p.probe) { const [a, b] = eField(l, p.px, p.py), L = Math.hypot(a, b), k = 22 + Math.min(50, Math.sqrt(E) * 0.8); if (live) grip(c, p.px, p.py); dot(c, p.px, p.py, 4, GREEN); if (L && !near) arrow(c, p.px, p.py, p.px + (a / L) * k, p.py + (b / L) * k, GREEN, 3.4, 12); }
    c.restore(); line(c, [[0, 314], [560, 314]], '#e5e7eb', 1);
    text(c, l.length ? 'Lines go from positive to negative. Closer lines mean a stronger field.' : 'No charges yet: use the sliders.', 16, 334, { bold: true, max: 530 });
    text(c, p.probe && l.length ? (near ? 'Move the measuring point away from the charge.' : `At the green point: ${n(E, E < 10 ? 1 : 0)} N/C, the way a positive charge would be pushed.`) : 'The arrow on a line shows the push on a positive charge.', 16, 355, { size: 13, color: SOFT });
  },
  grips: (p) => [...(p.probe ? [['p', p.px, p.py]] : []), ...chargesOf(p).map((q) => [String(q.i), q.x, q.y])],
  drag: (p, k, x, y) => { const [a, b] = inside(x, y); return k === 'p' ? { px: a, py: b } : { ['x' + k]: a, ['y' + k]: b }; },
};

const MID = [280, 157];
const BKIND = { magnet: 'Bar magnet', wire: 'Straight wire', same: 'Two wires, same way', opp: 'Two wires, opposite ways', coil: 'Coil (solenoid)' };
const poles = [{ q: 1, x: 345, y: 157 }, { q: -1, x: 215, y: 157 }];
function wiresOf(p) {
  const s = p.flip ? -1 : 1, [x, y] = MID;
  if (p.kind === 'wire') return [{ I: s, x, y }];
  if (p.kind === 'same' || p.kind === 'opp') return [{ I: s, x: x - 75, y }, { I: p.kind === 'same' ? s : -s, x: x + 75, y }];
  return Array.from({ length: 8 }, (_, i) => i).flatMap((i) => [{ I: s, x: x - 105 + i * 30, y: y - 42 }, { I: -s, x: x - 105 + i * 30, y: y + 42 }]);
}
const seeds = { wire: [22, 42, 68, 100, 138].map((r) => [280 + r, 157]), same: [[224, 157], [240, 157], [256, 157], [371, 157], [387, 157], [403, 157], [430, 157], [470, 157]].slice(3).concat([[189, 157], [173, 157], [157, 157]]), opp: [223, 240, 259, 337, 320, 301].map((x) => [x, 157]), coil: [-26, -15, -5, 5, 15, 26].map((d) => [280, 157 + d]) };
const magnetAt = (p, x, y) => { if (p.kind === 'magnet') { const [a, b] = eField(poles, x, y), s = p.flip ? -1 : 1; return [a * s, b * s]; } return bField(wiresOf(p), x, y); };
const bfieldSim = {
  kit: 'physics', label: 'Magnetic field', hint: 'Field lines of a magnet, a wire or two wires, with a compass', H: 372, still: true, params: { kind: 'magnet', flip: false, probe: true, px: 280, py: 60 },
  rows: [{ type: 'select', k: 'kind', label: 'Made by', options: Object.entries(BKIND) }, { type: 'check', k: 'flip', label: 'Turn it round' }, { type: 'check', k: 'probe', label: 'Compass' }, { type: 'html', k: 'tip', html: 'Drag the compass. Its red end points along the field.' }],
  draw(c, p, t, live) {
    const f = (x, y) => magnetAt(p, x, y), col = '#6f8fd6'; clipTop(c);
    if (p.kind === 'magnet') for (const q of chargeLines(poles.map((o) => ({ ...o, q: o.q * (p.flip ? -1 : 1) })), 18, 6)) fieldLine(c, q, col);
    else for (const [x, y] of seeds[p.kind]) { const a = follow(f, x, y); if (a.closed) fieldLine(c, a.pts, col); else { const b = follow(f, x, y, { dir: -1 }); fieldLine(c, [...b.pts.reverse(), ...a.pts.slice(1)], col); } }
    if (p.kind === 'magnet') { const [l, r] = p.flip ? [['N', RED], ['S', BLUE]] : [['S', BLUE], ['N', RED]]; for (const [[s, k], x] of [[l, 205], [r, 280]]) { c.fillStyle = k; c.fillRect(x, 135, 75, 44); text(c, s, x + 37, 158, { size: 22, bold: true, color: '#fff', align: 'center' }); } } else for (const w of wiresOf(p)) { const r = p.kind === 'coil' ? 9 : 13; dot(c, w.x, w.y, r, '#fff', INK, 2); if (w.I > 0) dot(c, w.x, w.y, r * 0.3, INK); else for (const s of [-1, 1]) line(c, [[w.x - r * 0.5, w.y - r * 0.5 * s], [w.x + r * 0.5, w.y + r * 0.5 * s]], INK, 1.8); }
    if (p.probe) { const [a, b] = f(p.px, p.py), g = Math.atan2(b, a), x = p.px, y = p.py, tip = (s) => [x + s * 17 * Math.cos(g), y + s * 17 * Math.sin(g)], w = [-Math.sin(g) * 5, Math.cos(g) * 5]; dot(c, x, y, 22, 'rgba(255,255,255,.92)', INK, 1.8); for (const [s, k] of [[1, RED], [-1, '#c9ced6']]) { c.beginPath(); c.moveTo(...tip(s)); c.lineTo(x + w[0], y + w[1]); c.lineTo(x - w[0], y - w[1]); c.closePath(); c.fillStyle = k; c.fill(); } dot(c, x, y, 2, INK); }
    c.restore(); line(c, [[0, 314], [560, 314]], '#e5e7eb', 1);
    text(c, { magnet: 'Outside a magnet, lines go from north to south.', wire: 'Circles round the wire. Right hand: thumb along the current, fingers curl with the field.', same: 'Currents the same way: the wires pull together.', opp: 'Currents opposite ways: the wires push apart.', coil: 'Inside a coil the field is strong and even; outside it is like a bar magnet.' }[p.kind], 16, 334, { bold: true, max: 530 });
    text(c, p.kind === 'magnet' ? 'Closer lines mean a stronger field.' : 'Dot: current comes towards you. Cross: current goes away from you.', 16, 355, { size: 13, color: SOFT });
  },
  grips: (p) => (p.probe ? [['p', p.px, p.py]] : []), drag: (p, k, x, y) => { const [px, py] = inside(x, y); return { px, py }; },
};

// ---- a charge crossing a magnetic field ----
const FX = 110, FW = 430, FY = 14, FH = 288, FK = 24; // px to the cm
const shape = { lead: FX / FK, w: FW / FK, h: FH / FK };
const forceSim = {
  kit: 'physics', label: 'Charge in a magnetic field', hint: 'See how a moving charge curves', H: 372, params: { q: 1, m: 1, v: 5, B: 0.15 },
  rows: [range('q', 'Charge', -2, 2, 1, 'e'), range('m', 'Mass', 1, 4, 1, 'u'), range('v', 'Speed', 1, 10, 0.5, '×10⁵ m/s'), range('B', 'Field (minus: out of the board)', -0.5, 0.5, 0.05, 'T'), { type: 'acts', k: 'pre', list: [['set:q=1,m=1', 'Proton'], ['set:q=2,m=4', 'Alpha']] }],
  end: () => 4, // seconds shown for the whole path
  draw(c, p, t) {
    const path = chargePath(p, shape), X = (x) => FX + x * FK, Y = (y) => FY + FH / 2 - y * FK, at = Math.min(path.pts.length - 1, Math.round((t / 4) * (path.pts.length - 1))), r = orbit(p);
    c.save(); c.beginPath(); c.rect(0, 0, 560, 314); c.clip();
    c.fillStyle = '#f3f6fd'; c.fillRect(FX, FY, FW, FH); c.strokeStyle = '#b9c6e6'; c.lineWidth = 1.2; c.strokeRect(FX, FY, FW, FH);
    if (p.B) for (let x = FX + 24; x < FX + FW; x += 48) for (let y = FY + 24; y < FY + FH; y += 48) if (p.B > 0) for (const s of [-1, 1]) line(c, [[x - 5, y - 5 * s], [x + 5, y + 5 * s]], '#a9b6d6', 1.4); else dot(c, x, y, 3, '#a9b6d6');
    const pts = path.pts.map(([x, y]) => [X(x), Y(y)]); line(c, pts, '#c3cad4', 1.6, [5, 5]); if (at) line(c, pts.slice(0, at + 1), BLUE, 3);
    const [x, y, a] = path.pts[at], px = X(x), py = Y(y), inF = x >= 0 && x <= shape.w && Math.abs(y) <= shape.h / 2, s = Math.sign(p.q * p.B);
    arrow(c, px, py, px + 46 * Math.cos(a), py - 46 * Math.sin(a), RED, 3); if (s && inF) arrow(c, px, py, px - 40 * Math.sin(a) * s, py - 40 * Math.cos(a) * s, GREEN, 3);
    dot(c, px, py, 9, p.q > 0 ? RED : p.q < 0 ? BLUE : '#9aa1ab', '#fff', 1.5); text(c, p.q > 0 ? '+' : p.q < 0 ? '−' : '', px, py + 0.5, { size: 13, bold: true, color: '#fff', align: 'center' }); c.restore();
    line(c, [[0, 314], [560, 314]], '#e5e7eb', 1);
    text(c, Number.isFinite(r) ? `Radius ${n(r, 1)} cm     Full circle in ${n(orbitTime(p), 2)} µs` : 'No force: it goes straight on.', 104, 336, { bold: true });
    text(c, p.B ? `Field ${p.B > 0 ? 'into the board (×)' : 'out of the board (•)'}. The force (green) is at right angles to the velocity (red).` : 'The field is switched off.', 104, 356, { size: 13, color: SOFT, max: 446 });
  },
};
export const FIELDS = { collision: collisionSim, circle: circleSim, efield: efieldSim, bfield: bfieldSim, bforce: forceSim };
