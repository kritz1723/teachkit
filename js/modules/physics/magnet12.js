// Class 12, chapters 4 to 7: loop, parallel wires, motor, meters, magnetic materials, induction, AC.
import { sim, range, check, select, acts, foot, graph, bar, poly, turned, clamp, snap, once, tex10, n, line, arrow, text, dot, grip, INK, SOFT, BLUE, RED, GREEN, ORANGE, PURPLE, RAD } from '../sims/simkit.js';
const PI = Math.PI, MU = 4e-7 * PI, names = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
const out = (c, x, y, r = 11, col = INK) => { dot(c, x, y, r, '#fff', col, 2.4); dot(c, x, y, r * 0.28, col); }, into = (c, x, y, r = 11, col = INK) => { dot(c, x, y, r, '#fff', col, 2.4); const q = r * 0.62; line(c, [[x - q, y - q], [x + q, y + q]], col, 2.2); line(c, [[x - q, y + q], [x + q, y - q]], col, 2.2); };
const wire = (c, x, y, i, r) => (i > 0 ? out : i < 0 ? into : (cc, a, b, k) => dot(cc, a, b, k, '#fff', SOFT, 2))(c, x, y, r);
const poles = (c, x, y, h, gap) => { for (const [s, l, col] of [[-1, 'N', '#f08a80'], [1, 'S', '#8fb4ff']]) { c.fillStyle = col; c.beginPath(); const a = x + s * gap, b = x + s * (gap + 46); c.moveTo(b, y - h); c.lineTo(a, y - h); c.quadraticCurveTo(x + s * (gap + 26), y, a, y + h); c.lineTo(b, y + h); c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); text(c, l, x + s * (gap + 34), y, { size: 18, bold: true, align: 'center' }); } };
const needle = (c, x, y, v, r = 30) => { dot(c, x, y, r, '#fff', INK, 2.4); for (let i = -4; i <= 4; i++) { const a = (i * 13 - 90) * RAD; line(c, [[x + r * 0.7 * Math.cos(a), y + 8 + r * 0.7 * Math.sin(a)], [x + r * 0.86 * Math.cos(a), y + 8 + r * 0.86 * Math.sin(a)]], INK, 1.2); } const a = (clamp(v, -1, 1) * 52 - 90) * RAD; line(c, [[x, y + 11], [x + r * 0.8 * Math.cos(a), y + 11 + r * 0.8 * Math.sin(a)]], RED, 2.4); text(c, 'G', x, y + r * 0.68, { size: 11, align: 'center' }); };

// ---- field on the axis of a loop ----
export const loopB = (p, x) => (MU * p.N * p.I * (p.R / 100) ** 2) / 2 / ((p.R / 100) ** 2 + (x / 100) ** 2) ** 1.5; // cm, A → T
const loopfield = sim({
  label: 'Field of a current loop', hint: 'Move along the axis of a coil', still: true, params: { I: 2, R: 10, N: 50, x: 8 },
  rows: [range('x', 'Distance along the axis', -30, 30, 1, 'cm'), range('I', 'Current', -5, 5, 0.5, 'A'), range('R', 'Radius', 4, 16, 1, 'cm'), range('N', 'Turns', 1, 200, 1, '')],
  draw(c, p, t, live) {
    const cx = 280, cy = 108, S = 7.6, ry = p.R * 5.6, rx = 7 + p.R * 0.9, B0 = Math.abs(loopB(p, 0)) || 1e-9, B = loopB(p, p.x), s = Math.sign(p.I); line(c, [[16, cy], [544, cy]], '#b9c0ca', 1.4, [6, 5]);
    c.strokeStyle = '#b87333'; c.lineWidth = 5; c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, PI / 2, 1.5 * PI); c.stroke(); if (s) for (const k of [-1, 1]) for (const r of [1.5, 2.6]) { c.beginPath(); c.ellipse(cx, cy + k * ry, 11 * r, 6 * r, 0, 0, 2 * PI); c.strokeStyle = '#c9d6ee'; c.lineWidth = 1.6; c.stroke(); }
    if (s) for (const x of [-22, -11, 0, 11, 22]) { const L = 10 + 56 * Math.abs(loopB(p, x)) / B0; arrow(c, cx + x * S - (s * L) / 2, cy, cx + x * S + (s * L) / 2, cy, '#8fb4ff', 2.4, 9); }
    c.strokeStyle = '#b87333'; c.lineWidth = 6; c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, -PI / 2, PI / 2); c.stroke(); if (s) arrow(c, cx + rx, cy - s * 13, cx + rx, cy + s * 13, RED, 3, 11); const px = cx + p.x * S; if (s) arrow(c, px, cy, px + s * (12 + 70 * Math.abs(B) / B0), cy, GREEN, 4.4, 13); dot(c, px, cy, 6, INK, '#fff', 2); if (live) grip(c, px, cy); text(c, 'I', cx + rx + 10, cy + s * 22, { color: RED, bold: true });
    const g = graph(c, { x: 52, y: 216, w: 492, h: 86 }, [-30, 30], [0, B0 * 1e6 * 1.15], { ny: 2, yl: 'B (μT)', xl: 'cm' }); g.plot((x) => Math.abs(loopB(p, x)) * 1e6, { w: 3 }); dot(c, g.X(p.x), g.Y(Math.abs(B) * 1e6), 6, GREEN, '#fff', 2);
    foot(c, 372, `B here = ${tex10(Math.abs(B) * 1e6)} μT     at the centre μ₀NI / 2R = ${tex10(p.I ? B0 * 1e6 : 0)} μT`, 'Curl the fingers of the right hand with the current: the thumb gives B along the axis.', 16);
  },
  grips: (p) => [['x', 280 + p.x * 7.6, 108]], drag: (p, k, x) => ({ x: clamp(Math.round((x - 280) / 7.6), -30, 30) }),
});

// ---- two parallel wires ----
export const wiresF = (p) => (MU * p.i1 * p.i2) / (2 * PI * (p.d / 100)); // N for each metre; plus pulls together
const parwires = sim({
  label: 'Two parallel wires', hint: 'Same way: they pull together. Opposite: they push apart', still: true, params: { i1: 10, i2: 10, d: 10 },
  rows: [range('i1', 'Left current', -20, 20, 1, 'A'), range('i2', 'Right current', -20, 20, 1, 'A'), range('d', 'Distance', 4, 20, 1, 'cm')],
  draw(c, p, t, live) {
    const F = wiresF(p), S = 13, x1 = 280 - (p.d * S) / 2, x2 = 280 + (p.d * S) / 2, y = 158; const ring = (x, i, col) => { if (!i) return; for (const r of [34, 62, 96, 136]) { c.beginPath(); c.arc(x, y, r, 0, 2 * PI); c.strokeStyle = col; c.lineWidth = clamp(Math.abs(i) * 6 / r, 0.6, 3); c.stroke(); const s = i > 0 ? 1 : -1, a = -PI / 2; arrow(c, x + r * Math.cos(a) + s * 5, y + r * Math.sin(a), x + r * Math.cos(a) - s * 6, y + r * Math.sin(a), col, 1.4, 8); } };
    c.save(); c.beginPath(); c.rect(0, 0, 560, 316); c.clip(); ring(x1, p.i1, 'rgba(31,91,216,.35)'); ring(x2, p.i2, 'rgba(224,123,0,.38)'); c.restore();
    if (F) { const L = clamp(26 + 34 * Math.log10(1 + Math.abs(F) * 5000), 26, 92), s = Math.sign(F); arrow(c, x1 + s * 16, y, x1 + s * (16 + L * (s > 0 ? Math.min(1, (p.d * S / 2 - 18) / L) : 1)), y, RED, 4.4, 13); arrow(c, x2 - s * 16, y, x2 - s * (16 + L * (s > 0 ? Math.min(1, (p.d * S / 2 - 18) / L) : 1)), y, RED, 4.4, 13); }
    wire(c, x1, y, p.i1, 14); wire(c, x2, y, p.i2, 14); text(c, `I₁ = ${Math.abs(p.i1)} A`, x1, y + 34, { size: 14, bold: true, color: BLUE, align: 'center', halo: true }); text(c, `I₂ = ${Math.abs(p.i2)} A`, x2, y + 34, { size: 14, bold: true, color: ORANGE, align: 'center', halo: true }); text(c, '⊙ out of the page    ⊗ into the page', 16, 20, { size: 13, color: SOFT, halo: true }); if (live) grip(c, x2, y - 40);
    foot(c, 372, F ? `F / L = μ₀I₁I₂ / 2πd = ${tex10(Math.abs(F))} N on each metre: ${F > 0 ? 'they attract' : 'they repel'}` : 'No current in one wire: no force.', 'Each wire sits in the field of the other. The two forces are equal and opposite, whatever the currents.', 16);
  },
  grips: (p) => [['d', 280 + p.d * 6.5, 118]], drag: (p, k, x) => ({ d: clamp(Math.round((x - 280) / 6.5), 4, 20) }),
});

// ---- torque on a coil, and a motor ----
export const motorT = (p, a) => { const T = p.N * p.I * p.A * 1e-4 * p.B * Math.sin(a); return p.split ? Math.abs(T) : T; };
const motor = sim({
  label: 'Coil in a field: a motor', hint: 'The torque turns it. A split ring keeps it turning', H: 400, params: { I: 2, B: 0.5, A: 50, N: 20, split: true },
  rows: [range('I', 'Current', 0.5, 5, 0.5, 'A'), range('B', 'Field', 0.1, 1, 0.1, 'T'), range('A', 'Area of the coil', 10, 100, 10, 'cm²'), range('N', 'Turns', 1, 100, 1, ''), check('split', 'Split ring (commutator)')],
  end: () => 12,
  draw(c, p, t) {
    const w = 1.6, th = p.split ? 0.5 * PI - w * t : PI / 2 - (PI / 2) * (1 - Math.cos(1.3 * t) * Math.exp(-0.18 * t)), cx = 150, cy = 146, r = 58; poles(c, cx, cy, 74, 80); for (const y of [-44, -15, 15, 44]) arrow(c, cx - 74, cy + y, cx + 74, cy + y, '#d5deee', 1.6, 8);
    // th is the angle between the normal of the coil and B; the coil itself is at right angles to its normal
    const ux = Math.sin(th), uy = Math.cos(th), flip = p.split && Math.sin(th) < 0 ? -1 : 1, P = [cx + r * ux, cy + r * uy], Q = [cx - r * ux, cy - r * uy]; line(c, [P, Q], '#b87333', 7); const nx = Math.cos(th), ny = -Math.sin(th); arrow(c, cx, cy, cx + nx * 46 * flip, cy + ny * 46 * flip, PURPLE, 3); text(c, 'm', cx + nx * 58 * flip, cy + ny * 58 * flip, { color: PURPLE, bold: true, align: 'center', halo: true });
    const f = 16 + p.I * p.B * 14; if (Math.abs(Math.sin(th)) > 0.02 || !p.split) { arrow(c, ...P, P[0], P[1] + f * flip, RED, 3.6); arrow(c, ...Q, Q[0], Q[1] - f * flip, RED, 3.6); } wire(c, ...P, -flip, 10); wire(c, ...Q, flip, 10); dot(c, cx, cy, 4, INK);
    const top = p.N * p.I * p.A * 1e-4 * p.B * 1.2, g = graph(c, { x: 336, y: 30, w: 208, h: 200 }, p.split ? [0, 360] : [-180, 180], [-top, top], { nx: 4, yl: 'torque (N m)', xl: 'angle' }), d = p.split ? (90 + (w * t) / RAD) % 360 : th / RAD; g.plot((x) => motorT(p, x * RAD), { color: ORANGE, w: 3 }); dot(c, g.X(d), g.Y(motorT(p, d * RAD)), 6, RED, '#fff', 2);
    text(c, `m = NIA = ${n(p.N * p.I * p.A * 1e-4, 3)} A m²`, 336, 270, { size: 14 }); text(c, `greatest torque NIAB = ${n(top / 1.2, 3)} N m`, 336, 292, { size: 14 }); text(c, 'seen from the end of the axle', cx, 250, { size: 12, color: SOFT, align: 'center' }); text(c, 'red: force on each side, BIl', cx, 270, { size: 12, color: RED, align: 'center' });
    foot(c, 400, `θ = ${n(d, 0)}°     τ = NIAB sin θ = ${n(motorT(p, d * RAD), 3)} N m`, p.split ? 'The split ring turns the current round every half turn, so the torque is always the same way.' : 'With no split ring it only swings, and settles with m along B. A compass does the same.');
  },
});

// ---- galvanometer, ammeter, voltmeter ----
export const meterOf = (p) => { const Ig = p.Ig / 1000; return p.kind === 'a' ? { part: (Ig * p.G) / (p.Ia - Ig), total: 1 / (1 / p.G + (p.Ia - Ig) / (Ig * p.G)) } : p.kind === 'v' ? { part: p.Vv / Ig - p.G, total: p.Vv / Ig } : { part: 0, total: p.G }; };
const galvo = sim({
  label: 'Galvanometer to meter', hint: 'A shunt makes an ammeter; a series resistor makes a voltmeter', still: true, params: { kind: 'a', G: 50, Ig: 5, Ia: 2, Vv: 10, x: 0.6 },
  controls: (p) => [select('kind', 'Make it', { g: 'Galvanometer only', a: 'An ammeter', v: 'A voltmeter' }), range('G', 'Coil resistance, G', 10, 200, 5, 'Ω'), range('Ig', 'Full scale current, I_g', 1, 20, 1, 'mA'), p.kind === 'a' && range('Ia', 'Reads up to', 0.1, 10, 0.1, 'A'), p.kind === 'v' && range('Vv', 'Reads up to', 5, 200, 5, 'V'), range('x', 'What flows now (part of full scale)', 0, 1, 0.05, '')].filter(Boolean),
  draw(c, p) {
    const m = meterOf(p), y = p.kind === 'a' ? 120 : 150, full = p.kind === 'a' ? `${n(p.Ia, 1)} A` : p.kind === 'v' ? `${p.Vv} V` : `${p.Ig} mA`, now = p.kind === 'a' ? `${n(p.Ia * p.x)} A` : p.kind === 'v' ? `${n(p.Vv * p.x, 1)} V` : `${n(p.Ig * p.x, 1)} mA`;
    c.setLineDash([7, 5]); c.strokeStyle = '#9db7ea'; c.lineWidth = 2; c.fillStyle = '#f3f7ff'; c.beginPath(); c.roundRect(92, 40, 376, 232, 14); c.fill(); c.stroke(); c.setLineDash([]); text(c, { g: 'a galvanometer', a: 'the ammeter', v: 'the voltmeter' }[p.kind], 104, 56, { size: 13, color: BLUE });
    const res = (x, yy, w, label) => { c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 2.4; c.fillRect(x, yy - 12, w, 24); c.strokeRect(x, yy - 12, w, 24); text(c, label, x + w / 2, yy + 28, { size: 14, bold: true, align: 'center' }); }; line(c, [[30, 150], [530, 150]], p.kind === 'a' ? '#fff0' : INK, 2.4);
    const cx = p.kind === 'v' ? 200 : 280; if (p.kind === 'a') { line(c, [[30, 150], [140, 150], [140, y], [420, y], [420, 150], [530, 150]], INK, 2.4); line(c, [[140, 150], [140, 220], [420, 220], [420, 150]], INK, 2.4); res(238, 220, 84, `shunt S = ${m.part < 1 ? n(m.part, 4) : n(m.part)} Ω`); arrow(c, 160, 220, 214, 220, RED, 4); text(c, `I − I_g`.replace('_g', 'g'), 188, 238, { size: 12, color: RED, align: 'center' }); arrow(c, 160, y, 200, y, ORANGE, 2.4); text(c, 'Ig', 180, y - 14, { size: 12, color: ORANGE, align: 'center' }); } if (p.kind === 'v') res(300, 150, 110, `series R = ${n(m.part, 0)} Ω`); needle(c, cx, y, p.x * 2 - 1, 38); arrow(c, 38, 150, 78, 150, RED, 3);
    text(c, `now ${now}`, 280, 292, { size: 17, bold: true, align: 'center', color: RED }); text(c, `full scale ${full}`, 456, 56, { size: 13, align: 'right', color: SOFT });
    foot(c, 372, p.kind === 'a' ? `S = I_g G / (I − I_g) = ${m.part < 1 ? n(m.part, 4) : n(m.part)} Ω     the whole meter: ${n(m.total, 3)} Ω`.replaceAll('I_g', 'Ig') : p.kind === 'v' ? `R = V / Ig − G = ${n(m.part, 0)} Ω     the whole meter: ${n(m.total, 0)} Ω` : `Full scale at only ${p.Ig} mA: turn = (NAB / k) × I`, p.kind === 'a' ? 'Goes in series, so it must have a very small resistance. Most of the current takes the shunt.' : p.kind === 'v' ? 'Goes in parallel, so it must have a very large resistance and take little current.' : 'The coil turns against a spring until the torques balance.', 16);
  },
});

// ---- dia, para and ferromagnetic materials ----
const MAG = { dia: ['Diamagnetic (bismuth, copper)', 'Pushed weakly away. Its own field is against B. χ is small and negative.'], para: ['Paramagnetic (aluminium, oxygen)', 'Pulled weakly in. Heat shakes the atoms out of line: χ = C μ₀ / T.'], ferro: ['Ferromagnetic (iron)', 'Pulled strongly. Whole domains line up, and some stay lined up.'] };
export const lineUp = (p) => (p.kind === 'dia' ? 0 : p.kind === 'para' || p.T > 1043 ? Math.tanh((p.B * 220) / p.T) * 0.9 : p.B ? 0.55 + 0.45 * Math.tanh(p.B * 4) : 0);
const magmat = sim({
  label: 'Magnetic materials', hint: 'Dia, para and ferro: what the atoms do in a field', still: true, params: { kind: 'ferro', B: 0, T: 300 },
  rows: [select('kind', 'Material', names(MAG)), range('B', 'Outside field', 0, 2, 0.1, 'T'), range('T', 'Temperature', 50, 1400, 10, 'K'), acts('pre', [['set:T=300', 'Room'], ['set:T=1100', 'Above 1043 K']])],
  draw(c, p) {
    const x0 = 24, y0 = 46, W = 270, H = 210, k = lineUp(p), hot = p.kind === 'ferro' && p.T > 1043, dom = p.kind === 'ferro' && !hot, h = (i) => { const z = Math.sin(i * 91.7 + 3.1) * 43758.5; return z - Math.floor(z); }; c.fillStyle = '#f4f6f9'; c.fillRect(x0, y0, W, H); c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(x0, y0, W, H);
    // four domains; the one along the field grows
    const g = p.B ? 0.5 + 0.45 * Math.tanh(p.B * 2) : 0.5, bx = x0 + W * (dom ? g : 1), by = y0 + H * (dom ? g : 1), ang = [0, -PI / 2, PI / 2, PI]; if (dom) { [[x0, y0, bx, by, 'rgba(42,157,58,.16)'], [bx, y0, x0 + W, by, 'rgba(31,91,216,.10)'], [x0, by, bx, y0 + H, 'rgba(224,123,0,.12)'], [bx, by, x0 + W, y0 + H, 'rgba(122,79,201,.12)']].forEach(([a, b, d, e, col]) => { c.fillStyle = col; c.fillRect(a, b, d - a, e - b); }); line(c, [[bx, y0], [bx, y0 + H]], SOFT, 1.4); line(c, [[x0, by], [x0 + W, by]], SOFT, 1.4); }
    for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) { const x = x0 + 16 + i * 30, y = y0 + 16 + j * 30, q = i * 7 + j; let a = (h(q) * 2 - 1) * PI, L = 11; if (p.kind === 'dia') { a = PI; L = p.B * 3.4; } else if (dom) { const m = (x > bx ? 1 : 0) + (y > by ? 2 : 0); a = ang[m] * (1 - (p.B ? Math.tanh(p.B) * 0.5 : 0)) + (h(q) - 0.5) * 0.3 * (p.T / 1043); } else { a = a * (1 - k); if (Math.abs(a) > PI) a = PI; } dot(c, x, y, p.kind === 'dia' ? 5 : 3, p.kind === 'dia' ? '#c8d0da' : '#c0392b'); if (L > 1) arrow(c, x - L * Math.cos(a), y - L * Math.sin(a), x + L * Math.cos(a), y + L * Math.sin(a), p.kind === 'dia' ? BLUE : RED, 2, 6); }
    if (p.B) { arrow(c, x0 + 60, 28, x0 + 60 + 40 + p.B * 50, 28, GREEN, 4, 13); text(c, `B = ${n(p.B, 1)} T`, x0, 28, { size: 13, color: GREEN, bold: true }); } else text(c, 'no outside field', x0, 28, { size: 13, color: SOFT });
    // lines through a piece
    const cx = 432, cy = 122, sq = p.B ? (p.kind === 'dia' ? 1.12 : dom ? 0.35 : 0.88) : 0; c.fillStyle = '#e3e7ed'; c.strokeStyle = INK; c.lineWidth = 2; c.fillRect(cx - 42, cy - 40, 84, 80); c.strokeRect(cx - 42, cy - 40, 84, 80); if (p.B) for (let i = -3; i <= 3; i++) { const y = i * 24 + 0.001, inn = y * sq + (p.kind === 'dia' ? Math.sign(i) * 3 : 0); c.beginPath(); c.moveTo(cx - 118, cy + y); c.bezierCurveTo(cx - 78, cy + y, cx - 78, cy + inn, cx - 40, cy + inn); c.lineTo(cx + 40, cy + inn); c.bezierCurveTo(cx + 78, cy + inn, cx + 78, cy + y, cx + 116, cy + y); c.strokeStyle = GREEN; c.lineWidth = 1.8; c.stroke(); } text(c, 'field lines through a piece', cx, 226, { size: 12, color: SOFT, align: 'center' }); const chi = p.kind === 'dia' ? '−1.7 × 10⁻⁴ (bismuth)' : p.kind === 'para' ? `+${tex10(2.3e-5 * 300 / p.T)} (aluminium)` : hot ? 'small, like a paramagnet' : 'thousands'; text(c, `susceptibility χ: ${chi}`, 312, 250, { size: 13, max: 240 });
    text(c, dom ? 'domains: each patch is a small magnet' : p.kind === 'dia' ? 'atoms have no magnetism of their own' : 'each atom is a small magnet (lining up drawn too large)', x0, 278, { size: 13, color: SOFT }); if (p.kind === 'ferro') text(c, 'Curie temperature of iron 1043 K', x0, 298, { size: 13, color: hot ? RED : SOFT });
    foot(c, 372, hot ? 'Too hot: the domains are gone, and iron is only paramagnetic.' : MAG[p.kind][1], p.kind === 'dia' ? 'Every material has this, but in others a stronger effect hides it. Temperature makes no difference.' : 'M = χH,  B = μ₀(H + M),  μᵣ = 1 + χ', 16);
  },
});

// ---- a magnet and a coil ----
export const magPhi = (x) => 1 / (1 + x * x) ** 1.5; // as a part of the greatest flux; x in coil radii
export const magEmf = (x, v) => (3 * x * v) / (1 + x * x) ** 2.5; // −dΦ/dt
const induction = sim({
  label: 'Magnet and coil', hint: 'Move a magnet through a coil and watch the induced EMF', H: 412, params: { v: 1, N: 100, flip: false, mode: 'pass' },
  rows: [select('mode', 'The magnet', { pass: 'Goes right through', in: 'Goes in and stops', back: 'Goes in and comes out' }), range('v', 'Speed', 0.5, 3, 0.25, '×'), range('N', 'Turns', 50, 400, 50, ''), check('flip', 'Turn the magnet round')],
  end: (p) => (p.mode === 'in' ? 5 : 8) / p.v,
  draw(c, p, t) {
    const T = (s) => s * p.v, X = (s) => { const q = T(s); return p.mode === 'pass' ? -3.6 + q * 0.9 : p.mode === 'in' ? Math.min(-3.6 + q * 0.9, 0) : q < 4 ? -3.6 + q * 0.9 : -(q - 4) * 0.9; }, V = (s) => { const q = T(s); return 0.9 * p.v * (p.mode === 'pass' ? 1 : p.mode === 'in' ? (q < 4 ? 1 : 0) : q < 4 ? 1 : -1); }, g = p.flip ? -1 : 1, phi = (s) => g * magPhi(X(s)), emf = (s) => g * p.N * 0.01 * magEmf(X(s), V(s)), e = emf(t), x = X(t), S = 58, cx = 280, cy = 84;
    c.strokeStyle = '#b87333'; c.lineWidth = 3.4; for (let i = -3; i <= 3; i++) { c.beginPath(); c.ellipse(cx + i * 9, cy, 10, 46, 0, PI / 2, 1.5 * PI); c.stroke(); } const mx = cx + x * S; c.save(); for (const [a, l, col] of [[-1, p.flip ? 'N' : 'S', p.flip ? '#f08a80' : '#8fb4ff'], [1, p.flip ? 'S' : 'N', p.flip ? '#8fb4ff' : '#f08a80']]) { c.fillStyle = col; c.fillRect(mx + (a < 0 ? -44 : 0), cy - 15, 44, 30); text(c, l, mx + a * 22, cy, { bold: true, align: 'center' }); } c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(mx - 44, cy - 15, 88, 30); c.restore(); c.strokeStyle = '#b87333'; c.lineWidth = 4; for (let i = -3; i <= 3; i++) { c.beginPath(); c.ellipse(cx + i * 9, cy, 10, 46, 0, -PI / 2, PI / 2); c.stroke(); }
    if (V(t) && t) arrow(c, mx - 24 * Math.sign(V(t)), cy - 34 < 30 ? cy - 62 : cy - 62, mx + 24 * Math.sign(V(t)), cy - 62, GREEN, 3); line(c, [[cx - 27, cy + 46], [cx - 27, 168], [cx - 40, 168]], INK, 2); line(c, [[cx + 27, cy + 46], [cx + 27, 168], [cx + 40, 168]], INK, 2); line(c, [[cx - 40, 168], [cx + 40, 168]], INK, 2); needle(c, cx, 168, e / 2.2, 24);
    if (Math.abs(e) > 0.03) { text(c, `the coil’s own field: ${e < 0 ? '←' : '→'}`, 420, 150, { size: 14, color: PURPLE, bold: true, align: 'left', max: 134 }); }
    const end = this.end(p), G1 = graph(c, { x: 40, y: 218, w: 226, h: 110 }, [0, end], [-1.1, 1.1], { yl: 'flux through a turn', ticks: false, xl: 'time' }), m = p.N * 0.01 * 0.9 * p.v * 0.95, G2 = graph(c, { x: 306, y: 218, w: 238, h: 110 }, [0, end], [-m, m], { yl: 'induced EMF', ticks: false, xl: 'time' }); for (const [G, f, col] of [[G1, phi, BLUE], [G2, emf, RED]]) { G.plot(f, { color: '#c3cad4', w: 1.5, dash: [5, 5] }); G.plot(f, { to: t, color: col, w: 3 }); dot(c, G.X(t), G.Y(f(t)), 5, col); }
    const near = Math.abs(magEmf(x, V(t))) > 0.05; foot(c, 412, !V(t) ? 'The magnet is still: there is flux, but no EMF.' : !near ? (Math.abs(x) < 0.6 ? 'The flux is at its greatest and not changing: no EMF.' : 'Far away: the flux hardly changes.') : (x < 0) === (V(t) > 0) ? 'Coming closer: the coil pushes it away.' : 'Going away: the coil pulls it back.', 'EMF = −N dΦ/dt. Faster or more turns: a larger EMF. Lenz: the coil always fights the change.');
  },
});

// ---- rod on rails ----
export const railOf = (p) => { const e = p.B * (p.l / 100) * p.v, I = e / p.R; return { e, I, F: p.B * I * (p.l / 100), P: e * I }; };
const rails = sim({
  label: 'Rod on rails', hint: 'Motional EMF, and where the energy comes from', params: { B: 0.5, l: 40, v: 4, R: 0.5 },
  rows: [range('v', 'Speed', -8, 8, 0.5, 'm/s'), range('B', 'Field into the page', 0.1, 1, 0.1, 'T'), range('l', 'Between the rails', 20, 60, 5, 'cm'), range('R', 'Resistance', 0.1, 2, 0.1, 'Ω')],
  end: () => 6,
  draw(c, p, t) {
    const q = railOf(p), h = p.l * 2.8, y0 = 128 - h / 2 + 10, y1 = y0 + h, k = 46, x = p.v >= 0 ? 130 + t * p.v * k / 6.5 * 1.1 : 480 + t * p.v * k / 6.5 * 1.1, s = Math.sign(p.v); for (let i = 0; i < 13; i++) for (let j = 0; j < 6; j++) { const a = 28 + i * 42, b = 28 + j * 42; line(c, [[a - 4, b - 4], [a + 4, b + 4]], '#b9c9e8', 1.6); line(c, [[a - 4, b + 4], [a + 4, b - 4]], '#b9c9e8', 1.6); }
    c.fillStyle = 'rgba(31,91,216,.10)'; c.fillRect(70, y0, x - 70, h); line(c, [[540, y0], [70, y0], [70, y1], [540, y1]], INK, 4); c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 2.4; c.fillRect(60, (y0 + y1) / 2 - 24, 20, 48); c.strokeRect(60, (y0 + y1) / 2 - 24, 20, 48); text(c, 'R', 46, (y0 + y1) / 2, { bold: true, align: 'center' }); line(c, [[x, y0 - 8], [x, y1 + 8]], '#b87333', 9);
    if (s) { const m = (y0 + y1) / 2; arrow(c, x + s * 8, m, x + s * (20 + Math.abs(p.v) * 7), m, GREEN, 4, 12); text(c, 'v', x + s * (32 + Math.abs(p.v) * 7), m, { color: GREEN, bold: true, align: 'center', halo: true }); arrow(c, x - s * 8, m, x - s * (18 + clamp(q.F * 30, 4, 80)), m, ORANGE, 4, 12); text(c, 'BIl', x - s * (34 + clamp(q.F * 30, 4, 80)), m, { color: ORANGE, bold: true, align: 'center', halo: true }); arrow(c, x + 14 * s, s > 0 ? y1 - 14 : y0 + 14, x + 14 * s, s > 0 ? y1 - 44 : y0 + 44, RED, 3); text(c, 'I', x + 28 * s, s > 0 ? y1 - 26 : y0 + 26, { color: RED, bold: true, align: 'center', halo: true }); arrow(c, s > 0 ? x - 30 : 90, y0 - 13, s > 0 ? x - 62 : 122, y0 - 13, RED, 2.6); }
    text(c, `EMF = Blv = ${n(Math.abs(q.e))} V`, 24, 278, { size: 15, bold: true }); text(c, `I = ${n(Math.abs(q.I))} A`, 210, 278, { size: 15, bold: true, color: RED }); text(c, `pull needed ${n(Math.abs(q.F), 3)} N`, 316, 278, { size: 15, bold: true, color: ORANGE }); text(c, `your power Fv = ${n(q.P, 2)} W = heat in R, I²R = ${n(q.I * q.I * p.R, 2)} W`, 24, 302, { size: 14 });
    foot(c, 372, s ? `The area is ${s > 0 ? 'growing: more flux into the page. The current flows anticlockwise.' : 'shrinking: less flux into the page. The current flows clockwise.'}` : 'At rest: the flux does not change, so no EMF.', 'The current makes a force against the motion. The work you do becomes heat.');
  },
});

// ---- AC generator ----
const generator = sim({
  label: 'AC generator', hint: 'Turn a coil in a field and get a sine wave', H: 400, params: { f: 50, B: 0.5, A: 100, N: 100 },
  rows: [range('f', 'Turns each second', 10, 60, 5, 'Hz'), range('B', 'Field', 0.1, 1, 0.1, 'T'), range('A', 'Area of the coil', 50, 200, 10, 'cm²'), range('N', 'Turns of wire', 20, 200, 10, '')],
  end: (p) => 3 / p.f, rate: (p) => 0.012 * (50 / p.f) ** 0.4,
  draw(c, p, t) {
    const w = 2 * PI * p.f, th = w * t, E0 = p.N * p.B * p.A * 1e-4 * w, cx = 136, cy = 130, r = 56, e = E0 * Math.sin(th); poles(c, cx, cy, 74, 78); for (const y of [-44, -15, 15, 44]) arrow(c, cx - 72, cy + y, cx + 72, cy + y, '#d5deee', 1.6, 8); const ux = Math.sin(th), uy = Math.cos(th), P = [cx + r * ux, cy + r * uy], Q = [cx - r * ux, cy - r * uy]; line(c, [P, Q], '#b87333', 7); const s = Math.abs(Math.sin(th)) < 0.03 ? 0 : Math.sign(Math.sin(th)); wire(c, ...P, -s, 10); wire(c, ...Q, s, 10); dot(c, cx, cy, 5, INK); arrow(c, cx, cy, cx + 44 * Math.cos(th), cy - 44 * Math.sin(th), PURPLE, 2.6); text(c, 'seen from the end of the axle', cx, 226, { size: 12, color: SOFT, align: 'center' }); text(c, 'purple: at right angles to the coil', cx, 244, { size: 12, color: PURPLE, align: 'center' });
    const g = graph(c, { x: 306, y: 26, w: 238, h: 220 }, [0, (3 / p.f) * 1000], [-E0 * 1.15, E0 * 1.15], { yl: 'EMF (V)', xl: 'time (ms)' }), f = (ms) => E0 * Math.sin((w * ms) / 1000); line(c, [[306, g.Y(E0 / Math.SQRT2)], [544, g.Y(E0 / Math.SQRT2)]], ORANGE, 1.6, [6, 5]); text(c, 'rms', 540, g.Y(E0 / Math.SQRT2) - 9, { size: 12, color: ORANGE, align: 'right', halo: true }); g.plot(f, { color: '#c3cad4', w: 1.5, dash: [5, 5] }); g.plot(f, { to: t * 1000, color: RED, w: 3 }); dot(c, g.X(t * 1000), g.Y(e), 6, RED, '#fff', 2);
    text(c, `flux NBA cos ωt = ${n(p.N * p.B * p.A * 1e-4 * Math.cos(th))} Wb`, 306, 284, { size: 14, color: BLUE }); text(c, `EMF now ${n(e, 0)} V`, 306, 306, { size: 14, color: RED }); text(c, `peak ${n(E0, 0)} V    rms ${n(E0 / Math.SQRT2, 0)} V`, 20, 306, { size: 14, bold: true });
    foot(c, 400, 'EMF = NBAω sin ωt', Math.abs(Math.sin(th)) < 0.3 ? 'The coil faces the field: the most flux, but it is hardly changing. Little EMF.' : Math.abs(Math.sin(th)) > 0.92 ? 'The coil is along the field: no flux, but it is changing fastest. The most EMF.' : 'The EMF follows how fast the flux changes, not how much there is. Very slow motion.');
  },
});

// ---- series LCR ----
export function lcrOf(p, f = p.f) { const w = 2 * PI * f, R = p.kind === 'l' || p.kind === 'c' ? 0 : p.R, XL = p.kind === 'r' || p.kind === 'c' ? 0 : w * p.L / 1000, XC = p.kind === 'r' || p.kind === 'l' ? 0 : 1 / (w * p.C * 1e-6), Z = Math.hypot(R, XL - XC) || 1e-9, I = p.V / Z; return { w, R, XL, XC, Z, I, phi: Math.atan2(XL - XC, R), f0: 1 / (2 * PI * Math.sqrt(p.L * p.C * 1e-9)) }; }
const lcr = sim({
  label: 'AC circuits and resonance', hint: 'R, L, C on their own and together: phasors, waves, resonance', H: 412, params: { kind: 'lcr', V: 100, R: 40, L: 100, C: 50, f: 50, res: false },
  controls: (p) => [select('kind', 'Circuit', { lcr: 'R, L and C in a line', r: 'Resistor only', l: 'Inductor only', c: 'Capacitor only' }), range('f', 'Frequency', 10, 200, 1, 'Hz'), 'lcr r'.includes(p.kind) && range('R', 'R', 5, 100, 5, 'Ω'), (p.kind === 'lcr' || p.kind === 'l') && range('L', 'L', 20, 300, 10, 'mH'), (p.kind === 'lcr' || p.kind === 'c') && range('C', 'C', 10, 200, 5, 'μF'), range('V', 'Supply (rms)', 10, 230, 10, 'V'), p.kind === 'lcr' && check('res', 'Show the resonance curve')].filter(Boolean),
  end: (p) => 3 / p.f, rate: (p) => 0.35 / p.f,
  draw(c, p, t) {
    const q = lcrOf(p), th = q.w * t, cx = 140, cy = 158, VR = q.I * q.R, VL = q.I * q.XL, VC = q.I * q.XC, k = 112 / Math.max(p.V, VR, VL, VC), ph = (a, L, col, name) => { if (L < 0.5) return; const x = cx + L * k * Math.cos(a), y = cy - L * k * Math.sin(a); arrow(c, cx, cy, x, y, col, 3.6, 12); text(c, name, x + 13 * Math.cos(a), y - 13 * Math.sin(a), { bold: true, color: col, align: 'center', halo: true }); }; dot(c, cx, cy, 122, '#fafbfc', '#e1e5ea', 1.4); line(c, [[cx - 122, cy], [cx + 122, cy]], '#e1e5ea', 1.2); line(c, [[cx, cy - 122], [cx, cy + 122]], '#e1e5ea', 1.2);
    if (p.kind === 'lcr') { ph(th, VR, GREEN, 'VR'); ph(th + PI / 2, VL, ORANGE, 'VL'); ph(th - PI / 2, VC, PURPLE, 'VC'); } ph(th + q.phi, p.V, BLUE, 'V'); { const L = 44, x = cx + L * Math.cos(th), y = cy - L * Math.sin(th); arrow(c, cx, cy, x, y, RED, 2.6, 10); if (p.kind !== 'lcr') text(c, 'I', x + 12 * Math.cos(th - 0.4), y - 12 * Math.sin(th - 0.4), { bold: true, color: RED, align: 'center', halo: true }); } text(c, 'phasors: all turn together', cx, 14, { size: 12, color: SOFT, align: 'center' });
    if (p.res && p.kind === 'lcr') { const top = p.V / p.R, g = graph(c, { x: 316, y: 30, w: 228, h: 220 }, [10, 200], [0, top * 1.12], { yl: 'current (A)', xl: 'frequency (Hz)' }); g.plot((f) => lcrOf(p, f).I, { color: RED, w: 3 }); if (q.f0 > 10 && q.f0 < 200) { line(c, [[g.X(q.f0), 30], [g.X(q.f0), 250]], SOFT, 1.4, [5, 4]); text(c, 'f₀', g.X(q.f0) + 5, 240, { size: 13, color: SOFT, halo: true }); } dot(c, g.X(p.f), g.Y(q.I), 6, RED, '#fff', 2); }
    else { const T = 2000 / p.f, g = graph(c, { x: 316, y: 30, w: 228, h: 220 }, [0, T], [-1.15, 1.6], { xl: 'time (ms)', ny: 2, ticks: false }), a = (ms) => (q.w * ms) / 1000; g.plot((ms) => Math.sin(a(ms) + q.phi), { color: BLUE, w: 2.6 }); g.plot((ms) => 0.7 * Math.sin(a(ms)), { color: RED, w: 2.6 }); const s = (t * 1000) % T; line(c, [[g.X(s), 30], [g.X(s), 250]], SOFT, 1.2); text(c, 'voltage', 324, 40, { size: 13, color: BLUE, bold: true, halo: true }); text(c, 'current', 388, 40, { size: 13, color: RED, bold: true, halo: true }); }
    const row = [p.kind === 'lcr' || p.kind === 'l' ? `XL = ωL = ${n(q.XL, 1)} Ω` : '', p.kind === 'lcr' || p.kind === 'c' ? `XC = 1/ωC = ${n(q.XC, 1)} Ω` : '', `Z = ${n(q.Z, 1)} Ω`].filter(Boolean); text(c, row.join('     '), 16, 304, { size: 14 }); text(c, `I = V/Z = ${n(q.I)} A     power factor cos φ = ${n(Math.abs(Math.cos(q.phi)))}     power = ${n(p.V * q.I * Math.abs(Math.cos(q.phi)), 0)} W`, 16, 328, { size: 14, max: 530 });
    const d = q.phi / RAD, near = p.kind === 'lcr' && Math.abs(q.XL - q.XC) < 0.04 * q.R; foot(c, 412, near ? 'Resonance: XL = XC, the least Z and the most current.' : Math.abs(d) < 0.5 ? 'Voltage and current are in step.' : `The current is ${d > 0 ? 'behind' : 'ahead of'} the voltage by ${n(Math.abs(d), 0)}°`, p.kind === 'lcr' ? `Resonance at f₀ = 1 / 2π√(LC) = ${n(q.f0, 1)} Hz. Quality factor Q = ω₀L/R = ${n((2 * PI * q.f0 * p.L) / 1000 / p.R, 1)}` : p.kind === 'r' ? 'It turns all the power into heat.' : 'Over a full cycle it takes in and gives back the same energy: a wattless current.');
  },
});

// ---- transformer ----
export const transOf = (p) => { const Vs = (p.V * p.Ns) / p.Np, Is = Vs / p.RL, Po = Vs * Is; return { Vs, Is, Po, Ip: Po / (p.eff / 100) / p.V }; };
const transformer = sim({
  label: 'Transformer', hint: 'Change the turns to step the voltage up or down', still: true, params: { V: 230, Np: 500, Ns: 100, RL: 23, eff: 95 },
  rows: [range('Np', 'Primary turns', 50, 1000, 50, ''), range('Ns', 'Secondary turns', 50, 1000, 50, ''), range('V', 'Voltage in (rms)', 10, 230, 10, 'V'), range('RL', 'Load', 5, 200, 1, 'Ω'), range('eff', 'Efficiency', 70, 100, 1, '%')],
  draw(c, p) {
    const q = transOf(p), x0 = 180, x1 = 380, y0 = 40, y1 = 250; c.fillStyle = '#c9ced6'; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.rect(x0, y0, x1 - x0, y1 - y0); c.rect(x0 + 40, y0 + 40, x1 - x0 - 80, y1 - y0 - 80); c.fill('evenodd'); c.stroke(); for (let i = 1; i < 5; i++) { c.strokeStyle = '#aab1bc'; c.lineWidth = 1; c.strokeRect(x0 + i * 8, y0 + i * 8, x1 - x0 - i * 16, y1 - y0 - i * 16); }
    c.setLineDash([9, 6]); c.strokeStyle = GREEN; c.lineWidth = 2.6; c.beginPath(); c.roundRect(x0 + 20, y0 + 20, x1 - x0 - 40, y1 - y0 - 40, 12); c.stroke(); c.setLineDash([]); text(c, 'changing flux', 280, y0 + 56, { size: 12, color: GREEN, align: 'center' }); const coil = (x, N, col) => { const k = clamp(Math.round(N / 50), 2, 20), h = 118, a = y0 + 46; for (let i = 0; i < k; i++) { const y = a + (i * h) / (k - 1 || 1); line(c, [[x - 5, y + 3], [x + 45, y - 3]], col, k > 12 ? 3 : 4); } return [a, a + h]; };
    const [a, b] = coil(x0, p.Np, '#b8562f'), [d, e] = coil(x1 - 40, p.Ns, '#3565c4'); line(c, [[x0 - 5, a + 3], [70, a + 3], [70, 122]], INK, 2.4); line(c, [[x0 - 5, b + 3], [70, b + 3], [70, 166]], INK, 2.4); dot(c, 70, 144, 22, '#fff', INK, 2.4); c.beginPath(); c.moveTo(58, 144); c.quadraticCurveTo(64, 130, 70, 144); c.quadraticCurveTo(76, 158, 82, 144); c.strokeStyle = INK; c.lineWidth = 2.2; c.stroke(); line(c, [[x1 + 5, d - 3], [490, d - 3], [490, 120]], INK, 2.4); line(c, [[x1 + 5, e - 3], [490, e - 3], [490, 168]], INK, 2.4); c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 2.4; c.fillRect(479, 120, 22, 48); c.strokeRect(479, 120, 22, 48);
    text(c, `${p.V} V`, 70, 62, { bold: true, size: 17, align: 'center' }); text(c, `${n(q.Ip, 2)} A`, 70, 226, { bold: true, color: RED, align: 'center' }); text(c, `${n(q.Vs, 1)} V`, 490, 62, { bold: true, size: 17, align: 'center' }); text(c, `${n(q.Is, 2)} A`, 490, 226, { bold: true, color: RED, align: 'center' }); text(c, `${p.Np} turns`, x0 + 20, 266, { size: 13, align: 'center' }); text(c, `${p.Ns} turns`, x1 - 20, 266, { size: 13, align: 'center' }); text(c, `power in ${n(q.Ip * p.V, 0)} W`, 70, 296, { size: 14, align: 'center' }); text(c, `power out ${n(q.Po, 0)} W`, 490, 296, { size: 14, align: 'center' });
    foot(c, 372, `Vs / Vp = Ns / Np = ${n(p.Ns / p.Np, 2)}: ${p.Ns > p.Np ? 'steps up' : p.Ns < p.Np ? 'steps down' : 'no change'}`, 'More volts means fewer amps. It needs AC: a steady current makes no changing flux. Losses: wires, eddy currents, core.', 16);
  },
});
export const MAGNET12 = { loopfield, parwires, motor, galvo, magmat }, INDUCT12 = { induction, rails, generator, lcr, transformer };
