// Class 12, chapters 1 to 3: Coulomb, dipole, Gauss, potential, capacitor, drift, V–I, cell, bridge.
import { sim, range, check, select, acts, foot, graph, ground, turned, clamp, snap, once, tex10, n, line, arrow, text, dot, grip, INK, SOFT, BLUE, RED, GREEN, ORANGE, PURPLE, RAD } from '../sims/simkit.js';
const PI = Math.PI, K = 8.99e9, charge = (c, x, y, q, r = 16) => { dot(c, x, y, r, q > 0 ? '#f08a80' : q < 0 ? '#8fb4ff' : '#d5dae1', INK, 2); text(c, q > 0 ? '+' : q < 0 ? '−' : '0', x, y, { size: r * 1.35, bold: true, align: 'center' }); };

// ---- Coulomb's law with three charges on a line ----
const MED = { air: ['Air', 1], oil: ['Oil', 2.2], glass: ['Glass', 6], water: ['Water', 80] };
export function coulombNet(p) { const q = [p.q1, p.q2, p.q3], x = [0, p.d, p.x3], k = (K * 1e-12) / MED[p.med][1], f = (i, j) => (!q[i] || !q[j] || Math.abs(x[i] - x[j]) < 1e-6 ? 0 : (k * q[i] * q[j] * Math.sign(x[i] - x[j])) / (x[i] - x[j]) ** 2); return { f, net: [f(0, 1) + f(0, 2), f(1, 0) + f(1, 2), f(2, 0) + f(2, 1)] }; } // μC, m → N, + to the right
const coulomb = sim({
  label: "Coulomb's law", hint: 'Forces between two or three charges on a line', still: true, params: { q1: 4, q2: 1, q3: 0, d: 0.6, x3: 0.4, med: 'air' },
  rows: [range('q1', 'q₁', -9, 9, 1, 'μC'), range('q2', 'q₂', -9, 9, 1, 'μC'), range('q3', 'q₃ (0 for none)', -9, 9, 1, 'μC'), range('d', 'q₁ to q₂', 0.2, 1, 0.05, 'm'), range('x3', 'q₁ to q₃', 0.05, 1.1, 0.05, 'm'), select('med', 'In', Object.fromEntries(Object.entries(MED).map(([k, v]) => [k, v[0]])))],
  fix: (p) => (p.q3 && Math.abs(p.x3 - p.d) < 0.04 ? { x3: +(p.d > 0.25 ? p.d - 0.05 : p.d + 0.05).toFixed(2) } : {}),
  draw(c, p, t, live) {
    const { net } = coulombNet(p), X = (m) => 110 + m * 300, y = 150, len = (F) => (F ? Math.sign(F) * clamp(24 + 26 * Math.log10(1 + Math.abs(F) * 40), 24, 98) : 0); line(c, [[20, y], [540, y]], '#d5dae1', 1.4);
    for (let m = 0; m <= 11; m++) { line(c, [[X(m / 10), 232], [X(m / 10), m % 5 ? 238 : 243]], SOFT, 1.3); if (m % 5 === 0) text(c, n(m / 10) + ' m', X(m / 10), 255, { size: 12, color: SOFT, align: 'center' }); } line(c, [[X(0), 232], [X(1.1), 232]], SOFT, 1.3);
    [[0, p.q1, 'q₁', BLUE], [p.d, p.q2, 'q₂', ORANGE], [p.x3, p.q3, 'q₃', GREEN]].forEach(([m, q, name, col], i) => { if (i === 2 && !q) return; const yy = i === 2 ? y : y, x = X(m), L = len(net[i]), up = 72 - i * 24; charge(c, x, yy, q); text(c, `${name} = ${q} μC`, x, yy + 32, { size: 12, align: 'center', halo: true }); if (Math.abs(net[i]) > 1e-9) { arrow(c, x, yy - 24 - i * 22, x + L, yy - 24 - i * 22, col, 4, 12); text(c, `${tex10(Math.abs(net[i]))} N`, x + L / 2, yy - 38 - i * 22, { size: 13, bold: true, color: col, align: 'center', halo: true }); } });
    if (live) { grip(c, X(p.d), 200); if (p.q3) grip(c, X(p.x3), 214); } const f = Math.abs(K * 1e-12 * p.q1 * p.q2) / MED[p.med][1] / p.d ** 2;
    text(c, 'k = 9 × 10⁹ N m²/C²', 20, 290, { size: 13, color: SOFT }); text(c, `between q₁ and q₂ alone: ${tex10(f)} N`, 540, 290, { size: 13, align: 'right' });
    foot(c, 372, p.q3 ? 'The force on each charge is the sum of the forces from the others.' : p.q1 * p.q2 > 0 ? 'Like charges push each other away.' : p.q1 * p.q2 < 0 ? 'Unlike charges pull each other.' : 'No charge, no force.', p.q3 ? 'Superposition: work out each pair as if the others were not there, then add.' : `The two forces are equal and opposite. Half the distance: 4 times the force. ${p.med === 'air' ? '' : `In ${MED[p.med][0].toLowerCase()} it is ${MED[p.med][1]} times weaker.`}`, 16);
  },
  grips: (p) => [['d', 110 + p.d * 300, 200], ...(p.q3 ? [['x3', 110 + p.x3 * 300, 214]] : [])], drag(p, k, x) { const v = clamp(snap((x - 110) / 300, 0.05), k === 'd' ? 0.2 : 0.05, k === 'd' ? 1 : 1.1), q = { ...p, [k]: v }; return { [k]: v, ...this.fix(q) }; },
});

// ---- dipole in a uniform field ----
export const dipoleAt = (p, a = p.a) => ({ tau: p.p * p.E * Math.sin(a * RAD), U: -p.p * p.E * Math.cos(a * RAD) });
const dipole = sim({
  label: 'Dipole in a field', hint: 'Turn it and watch the torque and the energy', H: 392, params: { a: 60, p: 4, E: 5 },
  rows: [range('a', 'Angle', 0, 180, 5, '°'), range('p', 'Dipole moment', 1, 8, 1, '× 10⁻⁹ C m'), range('E', 'Field', 1, 10, 1, '× 10⁴ N/C')],
  end: () => 20,
  draw(c, p, t, live) {
    const w = Math.sqrt(p.p * p.E) * 0.5, path = once('dip', { a: p.a, w: +w.toFixed(3) }, () => { let a = p.a * RAD, v = 0; const o = [a]; for (let i = 1; i <= 4000; i++) { v -= w * w * Math.sin(a) * 0.005; a += v * 0.005; o.push(a); } return o; }), a = path[Math.min(4000, Math.round(t / 0.005))], q = dipoleAt(p, a / RAD), cx = 150, cy = 158, L = 66;
    for (let i = 0; i < 6; i++) arrow(c, 14, 46 + i * 46, 290, 46 + i * 46, '#c9d6ee', 2, 9); text(c, 'E', 296, 158, { color: '#7f9fd6', bold: true });
    const e = [Math.cos(a), -Math.sin(a)], P = [cx + L * e[0], cy + L * e[1]], M = [cx - L * e[0], cy - L * e[1]], f = 24 + p.E * 4; line(c, [M, P], INK, 5); arrow(c, ...P, P[0] + f, P[1], RED, 4); arrow(c, ...M, M[0] - f, M[1], BLUE, 4); charge(c, ...P, 1, 13); charge(c, ...M, -1, 13); if (Math.abs(Math.sin(a)) > 0.12) { c.beginPath(); c.arc(cx, cy, 30, 0, -a, a > 0); c.strokeStyle = ORANGE; c.lineWidth = 2; c.stroke(); text(c, 'θ', cx + 38 * Math.cos(a / 2), cy - 38 * Math.sin(a / 2), { color: ORANGE, bold: true, align: 'center' }); }
    if (live && !t) grip(c, P[0], P[1]);
    const u = p.p * p.E, g = graph(c, { x: 330, y: 22, w: 214, h: 134 }, [0, 180], [0, u * 1.15], { yl: 'torque', ticks: false }), h = graph(c, { x: 330, y: 176, w: 214, h: 134 }, [0, 180], [-u * 1.15, u * 1.15], { yl: 'energy U', ticks: false }), d = Math.abs(a / RAD); g.plot((x) => dipoleAt(p, x).tau, { color: ORANGE }); h.plot((x) => dipoleAt(p, x).U, { color: PURPLE }); dot(c, g.X(d), g.Y(Math.abs(q.tau)), 6, ORANGE, '#fff', 2); dot(c, h.X(d), h.Y(q.U), 6, PURPLE, '#fff', 2); for (const x of [0, 90, 180]) text(c, x + '°', h.X(x), 321, { size: 11, color: SOFT, align: x ? (x > 90 ? 'right' : 'center') : 'left' });
    foot(c, 392, `θ = ${n(d, 0)}°   τ = pE sin θ = ${n(Math.abs(q.tau) * 10, 1)} × 10⁻⁶ N m   U = ${n(q.U * 10, 1)} × 10⁻⁶ J`, d < 3 && p.a === 0 ? 'In line with the field: no torque, and the least energy. Stable.' : p.a === 180 ? 'No torque, but the most energy. The smallest nudge turns it round.' : 'The two forces cancel, but they turn it. Press Play to let it go.');
  },
  grips: (p) => [['a', 150 + 66 * Math.cos(p.a * RAD), 158 - 66 * Math.sin(p.a * RAD)]], drag: (p, k, x, y) => ({ a: clamp(snap(Math.abs(Math.atan2(158 - y, x - 150)) / RAD, 5), 0, 180) }),
});

// ---- Gauss's law: field from distance ----
const GS = { shell: 'Charged shell', solid: 'Charge spread through a ball', wire: 'Long straight wire', sheet: 'Large flat sheet' };
export const gaussE = (kind, r) => (kind === 'shell' ? (r < 1 ? 0 : 1 / (r * r)) : kind === 'solid' ? (r < 1 ? r : 1 / (r * r)) : kind === 'wire' ? 0.45 / Math.max(r, 0.05) : 0.6); // as a part of the field at the surface of the ball
const gauss = sim({
  label: "Gauss's law", hint: 'A closed surface, the charge inside it, and the field on it', H: 392, still: true, params: { kind: 'shell', r: 1.6 },
  rows: [select('kind', 'Charge on', GS), range('r', 'Size of the surface', 0.2, 3, 0.05, '')],
  draw(c, p, t, live) {
    const cx = 148, cy = 164, S = 44, r = p.r * S, E = gaussE(p.kind, p.r), rnd = p.kind === 'shell' || p.kind === 'solid', dash = () => { c.setLineDash([7, 5]); c.strokeStyle = PURPLE; c.lineWidth = 2.6; };
    if (rnd) { dot(c, cx, cy, S, p.kind === 'solid' ? '#f9c9c3' : '#fff', INK, 2); const m = p.kind === 'solid' ? [[0, 0], ...[0, 1, 2, 3, 4, 5].map((i) => [0.62 * Math.cos(i * 1.047), 0.62 * Math.sin(i * 1.047)])] : Array.from({ length: 12 }, (_, i) => [Math.cos((i * PI) / 6), Math.sin((i * PI) / 6)]); for (const [a, b] of m) text(c, '+', cx + a * S, cy + b * S, { size: 16, bold: true, color: RED, align: 'center', halo: true }); dash(); c.beginPath(); c.arc(cx, cy, r, 0, 2 * PI); c.stroke(); c.setLineDash([]); if (E > 0) for (let i = 0; i < 8; i++) { const a = (i * PI) / 4 + 0.2, L = 8 + E * 42; arrow(c, cx + r * Math.cos(a), cy + r * Math.sin(a), cx + (r + L) * Math.cos(a), cy + (r + L) * Math.sin(a), GREEN, 2.6, 9); } }
    else if (p.kind === 'wire') { line(c, [[16, cy], [284, cy]], INK, 6); for (let x = 28; x < 284; x += 26) text(c, '+', x, cy, { size: 15, bold: true, color: '#ffb3aa', align: 'center' }); const h = 70; dash(); c.beginPath(); c.ellipse(cx - h, cy, 7 + r * 0.16, r, 0, 0, 2 * PI); c.stroke(); c.beginPath(); c.ellipse(cx + h, cy, 7 + r * 0.16, r, 0, 0, 2 * PI); c.stroke(); line(c, [[cx - h, cy - r], [cx + h, cy - r]], PURPLE, 2.6, [7, 5]); line(c, [[cx - h, cy + r], [cx + h, cy + r]], PURPLE, 2.6, [7, 5]); c.setLineDash([]); const L = 10 + Math.min(1.2, E) * 34; for (const x of [-46, 0, 46]) for (const s of [-1, 1]) arrow(c, cx + x, cy + s * r, cx + x, cy + s * (r + L), GREEN, 2.6, 9); }
    else { c.fillStyle = '#f9c9c3'; c.fillRect(cx - 5, 26, 10, 276); c.strokeStyle = INK; c.lineWidth = 1.6; c.strokeRect(cx - 5, 26, 10, 276); for (let y = 40; y < 300; y += 26) text(c, '+', cx, y, { size: 15, bold: true, color: RED, align: 'center' }); const w = Math.min(r, 96); dash(); c.strokeRect(cx - w, cy - 36, 2 * w, 72); c.setLineDash([]); for (const y of [-22, 0, 22]) for (const s of [-1, 1]) arrow(c, cx + s * w, cy + y, cx + s * (w + 34), cy + y, GREEN, 2.6, 9); }
    if (live) grip(c, rnd ? cx + r : cx + (p.kind === 'sheet' ? Math.min(r, 96) : 0), rnd || p.kind === 'sheet' ? cy : cy - r);
    const g = graph(c, { x: 324, y: 30, w: 220, h: 210 }, [0, 3], [0, 1.25], { ticks: false, yl: 'field E', xl: 'distance r' }); if (rnd) { line(c, [[g.X(1), 30], [g.X(1), 240]], '#8a919b', 1.2, [5, 4]); text(c, 'surface', g.X(1), 250, { size: 11, color: SOFT, align: 'center' }); } if (p.kind === 'shell') { g.plot(() => 0, { to: 1 }); g.plot((r) => 1 / r / r, { from: 1 }); line(c, [[g.X(1), g.Y(0)], [g.X(1), g.Y(1)]], BLUE, 1.6, [3, 3]); } else g.plot((r) => gaussE(p.kind, r), { from: 0.02 }); dot(c, g.X(p.r), g.Y(Math.min(E, 1.25)), 6, RED, '#fff', 2);
    const law = { shell: p.r < 1 ? 'E = 0 inside' : 'E = q / (4πε₀r²)', solid: p.r < 1 ? 'E grows with r' : 'E = q / (4πε₀r²)', wire: 'E = λ / (2πε₀r)', sheet: 'E = σ / (2ε₀)' }[p.kind]; text(c, law, 434, 280, { size: 18, bold: true, align: 'center', color: GREEN });
    foot(c, 392, 'Flux through a closed surface = charge inside ÷ ε₀', { shell: p.r < 1 ? 'No charge inside the dashed surface, so no flux and no field.' : 'All the charge is inside. From outside it acts as if it were at the centre.', solid: p.r < 1 ? 'Only the charge within the dashed surface counts: r³ of charge over r² of area.' : 'From outside it acts like a point charge at the centre.', wire: 'The field leaves only through the curved side: E × 2πrl = λl / ε₀.', sheet: 'It leaves through the two ends only: 2EA = σA / ε₀. Distance does not matter.' }[p.kind], 16);
  },
  grips(p) { const r = p.r * 44, w = Math.min(r, 96); return [['r', p.kind === 'wire' ? 148 : 148 + (p.kind === 'sheet' ? w : r), p.kind === 'wire' ? 164 - r : 164]]; }, drag: (p, k, x, y) => ({ r: clamp(snap((p.kind === 'wire' ? Math.abs(164 - y) : Math.abs(x - 148)) / 44, 0.05), 0.2, 3) }),
});

// ---- potential and equipotential lines ----
export const potAt = (p, x, y) => (K * 1e-9 * p.qa) / Math.max(0.04, Math.hypot(x + 0.5, y)) + (K * 1e-9 * p.qb) / Math.max(0.04, Math.hypot(x - 0.5, y)); // nC, m → V
const contours = (p) => once('pot', { a: p.qa, b: p.qb }, () => {
  const NX = 92, NY = 52, gx = (i) => -1.38 + (2.76 * i) / NX, gy = (j) => -0.78 + (1.56 * j) / NY, V = Array.from({ length: NX + 1 }, (_, i) => Array.from({ length: NY + 1 }, (_, j) => potAt(p, gx(i), gy(j)))), out = [];
  for (const L of [-160, -80, -40, -20, -10, 0, 10, 20, 40, 80, 160]) { if (!L && !(p.qa * p.qb < 0)) continue; const seg = []; for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) { const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], hit = []; for (let k = 0; k < 4; k++) { const A = q[k], B = q[(k + 1) % 4], a = V[A[0]][A[1]] - L, b = V[B[0]][B[1]] - L; if ((a < 0) !== (b < 0)) { const s = a / (a - b); hit.push([gx(A[0] + (B[0] - A[0]) * s), gy(A[1] + (B[1] - A[1]) * s)]); } } if (hit.length === 2) seg.push(hit); else if (hit.length === 4) seg.push([hit[0], hit[1]], [hit[2], hit[3]]); } out.push([L, seg]); }
  return out;
});
const potential = sim({
  label: 'Potential map', hint: 'Lines of equal potential round one or two charges', H: 392, still: true, params: { qa: 5, qb: -5, x: 0.2, y: 0.4, lines: true },
  rows: [range('qa', 'Left charge', -10, 10, 1, 'nC'), range('qb', 'Right charge', -10, 10, 1, 'nC'), check('lines', 'Show the field at the probe'), acts('pre', [['set:qa=5,qb=0', 'One charge'], ['set:qa=5,qb=-5', 'Dipole'], ['set:qa=5,qb=5', 'Two alike']])],
  draw(c, p, t, live) {
    const X = (x) => 280 + x * 200, Y = (y) => 164 - y * 200; c.save(); c.beginPath(); c.rect(0, 0, 560, 336); c.clip(); for (const [L, seg] of contours(p)) { c.strokeStyle = L > 0 ? '#e58a80' : L < 0 ? '#86a9ee' : '#8a919b'; c.lineWidth = L ? 1.6 : 2; c.beginPath(); for (const [a, b] of seg) { c.moveTo(X(a[0]), Y(a[1])); c.lineTo(X(b[0]), Y(b[1])); } c.stroke(); const top = seg.reduce((m, s) => (s[0][1] > (m?.[1] ?? -9) && s[0][1] < 0.72 ? s[0] : m), null); if (top && Math.abs(L) < 100) text(c, L + ' V', X(top[0]), Y(top[1]), { size: 11, color: SOFT, align: 'center', halo: true }); }
    if (p.qa) charge(c, X(-0.5), Y(0), p.qa, 13); if (p.qb) charge(c, X(0.5), Y(0), p.qb, 13); const V = potAt(p, p.x, p.y), e = 1e-4, Ex = -(potAt(p, p.x + e, p.y) - potAt(p, p.x - e, p.y)) / 2 / e, Ey = -(potAt(p, p.x, p.y + e) - potAt(p, p.x, p.y - e)) / 2 / e, E = Math.hypot(Ex, Ey), q = [X(p.x), Y(p.y)]; if (p.lines && E > 0.5) { const L = clamp(22 + 20 * Math.log10(E / 5 + 1), 20, 90); arrow(c, ...q, q[0] + (Ex / E) * L, q[1] - (Ey / E) * L, GREEN, 3.4); } dot(c, ...q, 7, INK, '#fff', 2); text(c, `${n(V, 1)} V`, q[0] + 12, q[1] + 16, { size: 15, bold: true, halo: true }); c.restore(); if (live) grip(c, ...q);
    foot(c, 392, `At the probe  V = ${n(V, 1)} V     E = ${n(E, 0)} V/m`, 'The field crosses each line at 90° and points to lower potential. Closer lines: stronger field.', 16);
  },
  grips: (p) => [['x', 280 + p.x * 200, 164 - p.y * 200]], drag: (p, k, x, y) => ({ x: clamp((x - 280) / 200, -1.35, 1.35), y: clamp((164 - y) / 200, -0.76, 0.76) }),
});

// ---- parallel plate capacitor ----
const E0 = 8.854e-12;
export function capOf(p) { const c = (k, d) => (k * E0 * p.A * 1e-4) / (d * 1e-3), C0 = c(1, 2), C = c(p.K, p.d), Q = p.on ? C * p.V : C0 * p.V, V = Q / C; return { C, Q, V, E: V / (p.d * 1e-3), U: 0.5 * Q * V }; } // charged at 2 mm with air, then changed
const capacitor = sim({
  label: 'Parallel plate capacitor', hint: 'Move the plates or slide in a slab, with the battery on or off', H: 400, still: true, params: { A: 200, d: 2, K: 1, V: 12, on: true },
  rows: [check('on', 'Battery connected'), range('V', 'Battery', 1, 24, 1, 'V'), range('d', 'Gap', 1, 6, 0.5, 'mm'), range('A', 'Area of a plate', 100, 400, 20, 'cm²'), range('K', 'Slab between them, K', 1, 8, 0.5, '')],
  draw(c, p, t, live) {
    const q = capOf(p), cy = 150, g = p.d * 17, w = 60 + p.A * 0.36, x = 176, y1 = cy - g / 2, y2 = cy + g / 2; if (p.K > 1) { c.fillStyle = '#d9ecd9'; c.fillRect(x - w / 2 + 3, y1 + 6, w - 6, Math.max(2, g - 12)); text(c, `K = ${n(p.K, 1)}`, x + w / 2 + 6, cy, { size: 12, color: GREEN }); } c.fillStyle = '#8f9bab'; c.fillRect(x - w / 2, y1 - 8, w, 8); c.fillRect(x - w / 2, y2, w, 8);
    const m = clamp(Math.round(q.Q * 1e12 / 110), 1, 15); for (let i = 0; i < m; i++) { const xx = x - w / 2 + ((i + 0.5) * w) / m; text(c, '+', xx, y1 - 15, { size: 14, bold: true, color: RED, align: 'center' }); text(c, '−', xx, y2 + 15, { size: 14, bold: true, color: BLUE, align: 'center' }); } const k = clamp(Math.round(q.E / 900), 1, 12); for (let i = 0; i < k; i++) { const xx = x - w / 2 + ((i + 0.5) * w) / k; if (g > 24) arrow(c, xx, y1 + 3, xx, y2 - 3, '#3aa655', 1.8, 7); }
    const bx = 30; line(c, [[x, y1 - 8], [x, 26], [bx, 26], [bx, cy - 12]], INK, 2); line(c, [[bx, cy + 2], [bx, 290], [x, 290], [x, y2 + 8]], INK, 2); line(c, [[bx - 15, cy - 12], [bx + 15, cy - 12]], INK, 2.4); line(c, [[bx - 8, cy + 2], [bx + 8, cy + 2]], INK, 5); if (!p.on) { c.fillStyle = '#fff'; c.fillRect(76, 18, 36, 16); dot(c, 76, 26, 4, INK); dot(c, 112, 26, 4, INK); line(c, [[76, 26], [106, 8]], RED, 2.4); } text(c, `${p.V} V`, bx + 22, cy - 5, { size: 13 }); if (live) grip(c, x + w / 2, y2 + 4);
    [['Capacitance, C = Kε₀A/d', `${n(q.C * 1e12, 0)} pF`, INK, 0], ['Charge, Q = CV', `${n(q.Q * 1e9)} nC`, RED, p.on ? 0 : 1], ['Voltage, V', `${n(q.V, 1)} V`, BLUE, p.on ? 1 : 0], ['Field, E = V/d', `${n(q.E / 1000, 1)} kV/m`, GREEN, 0], ['Energy, ½QV', `${n(q.U * 1e9, 1)} nJ`, PURPLE, 0]].forEach(([l, s, col, fix], i) => { text(c, l + (fix ? '  (cannot change)' : ''), 336, 30 + i * 58, { size: 13, color: SOFT }); text(c, s, 336, 52 + i * 58, { size: 19, bold: true, color: col }); });
    foot(c, 400, p.on ? 'Battery on: the voltage is fixed. Charge flows as C changes.' : 'Battery off: the charge is trapped. The voltage changes instead.', p.on ? 'Slab in: more charge at the same voltage, so more energy.' : 'Charged at 2 mm with air. Pull the plates apart: V and the energy grow, by the work you do.', 16);
  },
  grips: (p) => [['d', 176 + (60 + p.A * 0.36) / 2, 154 + p.d * 8.5]], drag: (p, k, x, y) => ({ d: clamp(snap((y - 154) / 8.5, 0.5), 1, 6) }),
});

// ---- electrons drifting in a wire ----
export const driftOf = (p) => { const A = (PI * p.d * p.d) / 4 * 1e-6, I = p.I; return { A, I, vd: I / (8.5e28 * 1.602e-19 * A), J: I / A, R: (p.rho * 1e-8 * p.L) / A }; };
const drift = sim({
  label: 'Drift of electrons', hint: 'Fast and random, with a slow drift against the field', params: { I: 1.5, d: 1, rho: 1.7, L: 2, on: true },
  rows: [check('on', 'Switch on'), range('I', 'Current', 0.5, 10, 0.5, 'A'), range('d', 'Diameter of the wire', 0.5, 3, 0.1, 'mm'), range('L', 'Length', 0.5, 10, 0.5, 'm')],
  end: () => 60, step(r, p, dt) { if (r.on) r.walk = (r.walk || 0) + dt; },
  draw(c, p, t) {
    const q = driftOf(p), h = 46 + p.d * 48, y0 = 134 - h / 2, w = 500, x0 = 30, v = p.on ? clamp(q.vd * 4e4, 3, 90) : 0; c.fillStyle = '#fbe7d3'; c.fillRect(x0, y0, w, h); line(c, [[x0, y0], [x0 + w, y0]], INK, 3); line(c, [[x0, y0 + h], [x0 + w, y0 + h]], INK, 3);
    for (let i = 0; i < 13; i++) for (let j = 0; j < Math.round(h / 34); j++) dot(c, x0 + 20 + i * 38 + (j % 2) * 18, y0 + 18 + j * 34 + Math.sin(t * 9 + i * 2 + j) * 1.2, 8, '#eeb98a', '#c98a52', 1); c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip();
    for (let i = 0; i < 26; i++) { const T = 0.42, s = t / T + i * 0.377, k = Math.floor(s), f = s - k, rnd = (a) => { const z = Math.sin(a * 127.1 + i * 311.7) * 43758.5453; return z - Math.floor(z); }, P = (m) => [(rnd(m) - 0.5) * 46, rnd(m + 0.5)], [ax, ay] = P(k), [bx, by] = P(k + 1), x = (((i * 71 + ax + (bx - ax) * f - v * t) % w) + w) % w, y = y0 + 8 + (ay + (by - ay) * f) * (h - 16); dot(c, x0 + x, y, 4.5, BLUE, '#fff', 1); } c.restore();
    if (p.on) { arrow(c, 200, y0 - 16, 360, y0 - 16, RED, 3); text(c, 'field E and current I', 372, y0 - 16, { size: 13, color: RED }); arrow(c, 360, y0 + h + 16, 290, y0 + h + 16, BLUE, 3); text(c, 'electrons drift', 372, y0 + h + 16, { size: 13, color: BLUE }); }
    text(c, `drift speed v = I / (neA)`, 30, 258, { size: 13, color: SOFT }); text(c, p.on ? `${n(q.vd * 1000, 3)} mm/s` : '0', 30, 280, { size: 19, bold: true, color: BLUE }); text(c, 'current density I / A', 224, 258, { size: 13, color: SOFT }); text(c, p.on ? `${n(q.J / 1e6)} A/mm²` : '0', 224, 280, { size: 19, bold: true }); text(c, 'resistance ρL / A (copper)', 382, 258, { size: 13, color: SOFT }); text(c, `${tex10(q.R)} Ω`, 382, 280, { size: 19, bold: true });
    foot(c, 372, p.on ? `At this speed an electron needs ${n(p.L / q.vd / 3600, 1)} hours to cross ${n(p.L, 1)} m.` : 'No field: they dash about, but go nowhere on average.', p.on ? 'The lamp still lights at once: the field is set up along the whole wire almost instantly.' : 'Their random speed is about 10⁵ to 10⁶ m/s, in all directions.');
  },
});

// ---- V–I curves ----
const DEV = { ohm: ['Resistor (Ohm’s law)', 'A straight line through 0: V/I is the same everywhere.'], lamp: ['Filament lamp', 'It heats up, so its resistance grows and the line bends over.'], diode: ['Diode', 'It lets current through one way only.'], therm: ['Thermistor', 'It heats up and its resistance falls, so the line bends upwards.'] };
export const viAt = (k, V, R) => { const s = Math.sign(V), a = Math.abs(V); return k === 'ohm' ? V / R : k === 'lamp' ? (s * 1.9 * Math.pow(a, 0.55)) / Math.sqrt(R) / 1.6 : k === 'diode' ? (V > 0 ? 1e-9 * (Math.exp(Math.min(V, 0.86) / 0.0395) - 1) : 0) : (V / R) * (1 + 0.012 * V * V); };
const vicurve = sim({
  label: 'V–I curves', hint: 'Resistor, lamp, diode and thermistor', H: 392, still: true, params: { kind: 'ohm', V: 4, R: 5, Vd: 0.7 },
  controls: (p) => [select('kind', 'Part', Object.fromEntries(Object.entries(DEV).map(([k, v]) => [k, v[0]]))), p.kind === 'diode' ? range('Vd', 'Voltage', -1, 0.85, 0.01, 'V') : range('V', 'Voltage', -10, 10, 0.5, 'V'), p.kind !== 'diode' && range('R', 'Cold resistance', 2, 20, 1, 'Ω')].filter(Boolean),
  draw(c, p) {
    const d = p.kind === 'diode', V = d ? p.Vd : p.V, I = viAt(p.kind, V, p.R), sh = d ? 1000 : 1, top = d ? 2.6 : Math.max(0.6, viAt(p.kind, 10, p.R) * 1.12), g = graph(c, { x: 236, y: 24, w: 308, h: 284 }, d ? [-1, 1] : [-10, 10], d ? [-0.4, 2.6] : [-top, top], { xl: 'V (volt)', yl: 'I (ampere)' }); g.plot((v) => viAt(p.kind, v, p.R), { w: 3 }); if (V && !d) line(c, [[g.X(0), g.Y(0)], [g.X(V), g.Y(I)]], ORANGE, 1.6, [5, 4]); dot(c, g.X(V), g.Y(clamp(I, -9, d ? 2.6 : 99)), 7, RED, '#fff', 2);
    line(c, [[40, 90], [40, 230], [190, 230], [190, 90], [130, 90]], INK, 2.4); line(c, [[100, 90], [40, 90]], INK, 2.4); line(c, [[100, 74], [100, 106]], INK, 2.4); line(c, [[108, 82], [108, 98]], INK, 5); line(c, [[108, 90], [130, 90]], INK, 2.4); const lit = clamp(Math.abs(I) / 2.2, 0, 1); if (p.kind === 'lamp') { c.save(); c.shadowColor = '#ffb300'; c.shadowBlur = 40 * lit; dot(c, 115, 230, 18, `rgba(255,214,90,${lit})`, INK, 2.4); c.restore(); line(c, [[102, 217], [128, 243]], INK, 1.8); line(c, [[128, 217], [102, 243]], INK, 1.8); } else if (d) { c.fillStyle = '#fff'; c.fillRect(100, 212, 32, 36); c.beginPath(); c.moveTo(102, 214); c.lineTo(102, 246); c.lineTo(128, 230); c.closePath(); c.fillStyle = INK; c.fill(); line(c, [[129, 214], [129, 246]], INK, 3); line(c, [[92, 230], [102, 230]], INK, 2.4); } else { c.fillStyle = '#fff'; c.fillRect(88, 219, 54, 22); c.strokeStyle = INK; c.lineWidth = 2.4; c.strokeRect(88, 219, 54, 22); if (p.kind === 'therm') line(c, [[84, 250], [96, 250], [140, 208]], INK, 1.8); }
    if (Math.abs(I) > 0.002) arrow(c, I > 0 ? 40 : 190, 130, I > 0 ? 40 : 190, 176, RED, 3); text(c, `V = ${n(V)} V`, 115, 24, { size: 17, bold: true, align: 'center' }); text(c, `I = ${n(I, 3)} A`, 115, 48, { size: 17, bold: true, align: 'center', color: RED }); text(c, V && Math.abs(I) > 1e-6 ? `V / I = ${n(V / I, 1)} Ω` : 'V / I: very large', 115, 284, { size: 14, align: 'center' });
    foot(c, 392, p.kind === 'ohm' ? 'Ohmic: I is proportional to V.' : 'Not ohmic: V/I changes with V.', DEV[p.kind][1], 16);
  },
});

// ---- a cell with internal resistance ----
export const cellOf = (p) => { const I = p.E / (p.r + p.R); return { I, V: p.E - I * p.r, P: I * I * p.R, lost: I * I * p.r }; };
const cell = sim({
  label: 'Cell and internal resistance', hint: 'The voltage at the terminals falls as the current grows', H: 392, still: true, params: { E: 12, r: 2, R: 4, power: false },
  rows: [range('E', 'EMF', 1, 24, 1, 'V'), range('r', 'Internal resistance', 0.5, 6, 0.5, 'Ω'), range('R', 'Resistor outside', 0, 20, 0.5, 'Ω'), check('power', 'Graph the power in R')],
  draw(c, p) {
    const q = cellOf(p), g = p.power ? graph(c, { x: 284, y: 26, w: 260, h: 250 }, [0, 20], [0, (p.E * p.E) / 4 / p.r * 1.15], { xl: 'R (Ω)', yl: 'power in R (W)' }) : graph(c, { x: 284, y: 26, w: 260, h: 250 }, [0, (p.E / p.r) * 1.05], [0, p.E * 1.15], { xl: 'I (A)', yl: 'V (volt)' }); if (p.power) { g.plot((R) => cellOf({ ...p, R }).P, { w: 3, color: PURPLE }); line(c, [[g.X(p.r), 26], [g.X(p.r), 276]], SOFT, 1.4, [5, 4]); text(c, 'R = r', g.X(p.r) + 5, 266, { size: 12, color: SOFT, halo: true }); dot(c, g.X(p.R), g.Y(q.P), 7, RED, '#fff', 2); } else { g.plot((I) => p.E - I * p.r, { to: p.E / p.r, w: 3 }); dot(c, g.X(q.I), g.Y(q.V), 7, RED, '#fff', 2); }
    c.fillStyle = '#eef4ff'; c.strokeStyle = '#9db7ea'; c.lineWidth = 1.6; c.setLineDash([6, 4]); c.fillRect(36, 30, 196, 74); c.strokeRect(36, 30, 196, 74); c.setLineDash([]); text(c, 'the cell', 42, 42, { size: 12, color: BLUE }); line(c, [[86, 72], [20, 72], [20, 230], [100, 230]], INK, 2.4); line(c, [[86, 54], [86, 90]], INK, 2.4); line(c, [[95, 62], [95, 82]], INK, 5); line(c, [[95, 72], [138, 72]], INK, 2.4); c.strokeStyle = INK; c.lineWidth = 2.4; c.fillStyle = '#fff'; c.fillRect(138, 62, 50, 20); c.strokeRect(138, 62, 50, 20); line(c, [[188, 72], [250, 72], [250, 230], [170, 230]], INK, 2.4); c.fillRect(100, 218, 70, 24); c.strokeRect(100, 218, 70, 24); text(c, `E ${p.E} V`, 90, 98, { size: 12, align: 'center' }); text(c, `r ${n(p.r, 1)} Ω`, 163, 96, { size: 12, align: 'center' }); text(c, `R ${n(p.R, 1)} Ω`, 135, 256, { size: 13, align: 'center' }); arrow(c, 20, 130, 20, 176, RED, 3); text(c, `I = ${n(q.I)} A`, 32, 154, { bold: true, color: RED }); text(c, `V = ${n(q.V)} V`, 135, 200, { bold: true, color: BLUE, align: 'center' });
    text(c, `lost inside: Ir = ${n(q.I * p.r)} V, ${n(q.lost, 1)} W`, 20, 292, { size: 13 }); text(c, `in R: ${n(q.P, 1)} W`, 20, 312, { size: 13 });
    foot(c, 392, p.power ? `Most power reaches R when R = r: ${n((p.E * p.E) / 4 / p.r, 1)} W` : `V = E − Ir = ${p.E} − ${n(q.I)} × ${n(p.r, 1)} = ${n(q.V)} V`, p.R === 0 ? 'Short circuit: the largest current, and no voltage at the terminals. Dangerous.' : p.power ? 'But then half of the energy is wasted inside the cell.' : 'The line meets the V axis at the EMF (no current). Its slope is −r.', 16);
  },
});

// ---- Wheatstone bridge ----
export function bridge(p) { const G = 50, E = 6; // A at E, C at 0; B between P and Q, D between R and S
  const a = 1 / p.P + 1 / p.Q + 1 / G, b = 1 / p.R + 1 / p.S + 1 / G, g = 1 / G, d = a * b - g * g, VB = ((E / p.P) * b + (E / p.R) * g) / d, VD = ((E / p.R) * a + (E / p.P) * g) / d; return { VB, VD, Ig: (VB - VD) / G, need: (p.Q * p.R) / p.P, I1: (E - VB) / p.P, I2: (E - VD) / p.R }; }
const wheat = sim({
  label: 'Wheatstone bridge', hint: 'Balance four resistors to find an unknown one', H: 400, still: true, params: { P: 10, Q: 20, R: 15, S: 40 },
  rows: [range('P', 'P', 5, 100, 5, 'Ω'), range('Q', 'Q', 5, 100, 5, 'Ω'), range('R', 'R', 5, 100, 1, 'Ω'), range('S', 'S', 5, 100, 1, 'Ω')],
  draw(c, p) {
    const q = bridge(p), A = [90, 156], B = [250, 44], C = [410, 156], D = [250, 268], arm = (u, v, name, val, side) => { const m = [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2], a = Math.atan2(v[1] - u[1], v[0] - u[0]); line(c, [u, v], INK, 2.4); turned(c, ...m, a, () => { c.fillStyle = '#fff'; c.fillRect(-28, -10, 56, 20); c.strokeStyle = INK; c.lineWidth = 2.4; c.strokeRect(-28, -10, 56, 20); }); text(c, `${name} = ${val} Ω`, m[0] + side[0], m[1] + side[1], { size: 15, bold: true, align: 'center', halo: true }); };
    arm(A, B, 'P', p.P, [-44, -24]); arm(B, C, 'Q', p.Q, [44, -24]); arm(A, D, 'R', p.R, [-44, 26]); arm(D, C, 'S', p.S, [44, 26]); line(c, [B, D], INK, 2.4); const mA = q.Ig * 1000, bal = Math.abs(mA) < 0.02; dot(c, 250, 156, 30, '#fff', INK, 2.4); for (let i = -4; i <= 4; i++) { const a = (i * 13 - 90) * RAD; line(c, [[250 + 21 * Math.cos(a), 164 + 21 * Math.sin(a)], [250 + 26 * Math.cos(a), 164 + 26 * Math.sin(a)]], INK, 1.2); } const a = (clamp(mA * 2.6, -52, 52) - 90) * RAD; line(c, [[250, 168], [250 + 24 * Math.cos(a), 168 + 24 * Math.sin(a)]], RED, 2.4); text(c, 'G', 250, 176, { size: 12, align: 'center' }); if (!bal) arrow(c, 250, mA > 0 ? 200 : 112, 250, mA > 0 ? 226 : 86, RED, 3);
    line(c, [A, [40, 156], [40, 318], [240, 318]], INK, 2.4); line(c, [[250, 318], [460, 318], [460, 156], C], INK, 2.4); line(c, [[240, 302], [240, 334]], INK, 2.4); line(c, [[250, 310], [250, 326]], INK, 5); text(c, '6 V', 262, 332, { size: 12 }); for (const [z, l, s] of [[A, 'A', [-2, -14]], [B, 'B', [0, -13]], [C, 'C', [2, -14]], [D, 'D', [0, 14]]]) { dot(c, ...z, 4.5, INK); text(c, l, z[0] + s[0], z[1] + s[1], { bold: true, align: 'center' }); }
    text(c, `V at B`, 476, 60, { size: 12, color: SOFT }); text(c, `${n(q.VB)} V`, 476, 78, { bold: true }); text(c, `V at D`, 476, 106, { size: 12, color: SOFT }); text(c, `${n(q.VD)} V`, 476, 124, { bold: true }); text(c, 'through G', 476, 194, { size: 12, color: SOFT }); text(c, `${n(Math.abs(mA), 2)} mA`, 476, 212, { bold: true, color: RED });
    foot(c, 400, bal ? 'Balanced: P/Q = R/S, and no current through G.' : `Not balanced. S must be QR/P = ${n(q.need, 1)} Ω`, bal ? 'B and D are at the same potential. The battery and G do not affect the balance.' : 'If S is unknown, change R until G reads zero. Then S = QR/P. A metre bridge works this way.', 16);
  },
});
export const ELECTRO12 = { coulomb, dipole, gauss, potential, capacitor }, CURRENT12 = { drift, vicurve, cell, wheat };
