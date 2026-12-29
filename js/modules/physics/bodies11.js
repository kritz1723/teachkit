// Free-body diagrams, centre of mass and moment of inertia (Class 11, chapters 4 and 6).
import { text, line, arrow, dot, grip, n, INK, SOFT, BLUE, RED, GREEN, ORANGE, sim, range, check, select, acts, foot, clamp, snap, RAD, G, PURPLE, poly, ground, turned } from '../sims/simkit.js';
import { button, press } from '../sims/steps.js';

// ---- free-body diagram ----
const CASES = { slope: 'Block on a slope', rope: 'Pulled by a rope', hang: 'Hung by two strings', lift: 'Person in a lift', wall: 'Pressed on a wall', own: 'Your own forces' };
// Forces in newtons as [key, name, x, y], x to the right and y up; also those students often add by mistake.
export function bodyForces(p) {
  const w = p.m * G, mg = ['w', 'Weight', 0, -w], out = (l, wrong, ax = 0) => { const net = l.reduce((s, f) => [s[0] + f[2], s[1] + f[3]], [0, 0]).map((v) => (Math.abs(v) < 1e-9 ? 0 : v)); return { l, wrong, ax, net, a: Math.hypot(...net) / p.m }; }, a = p.angle * RAD;
  if (p.kind === 'slope') { const N = w * Math.cos(a), D = w * Math.sin(a), f = Math.min(D, p.mu * N); return out([mg, ['n', 'Normal force', -N * Math.sin(a), N * Math.cos(a)], ...(f > 1e-9 ? [['f', 'Friction', f * Math.cos(a), f * Math.sin(a)]] : [])], [['x', 'Force down the slope', 'That is part of the weight, mg sin θ. Do not count it twice.']], p.angle); }
  if (p.kind === 'rope') { const F = Math.min(p.F, a > 0.01 ? w / Math.sin(a) : 1e9), N = Math.max(0, w - F * Math.sin(a)), f = Math.min(F * Math.cos(a), p.mu * N); return out([mg, ...(N > 1e-9 ? [['n', 'Normal force', 0, N]] : []), ['t', 'Tension', F * Math.cos(a), F * Math.sin(a)], ...(f > 1e-9 ? [['f', 'Friction', -f, 0]] : [])], [['x', 'Force of motion', 'Nothing gives this push. Moving needs no force; only a change of motion does.']]); }
  if (p.kind === 'hang') { const T = w / (2 * Math.sin(a)); return out([mg, ['t', 'Tension, left', -T * Math.cos(a), T * Math.sin(a)], ['s', 'Tension, right', T * Math.cos(a), T * Math.sin(a)]], [['x', 'Normal force', 'It touches no surface, so nothing can push on it like that.']]); }
  if (p.kind === 'lift') return out([mg, ['n', 'Normal force', 0, p.m * Math.max(0, G + p.acc)]], [['x', 'Pull of the cable', 'The cable pulls the lift, not the person. The person feels only the floor.']]);
  if (p.kind === 'wall') { const f = Math.min(w, p.mu * p.F); return out([mg, ['p', 'Push', p.F, 0], ['n', 'Normal force', -p.F, 0], ...(f > 1e-9 ? [['f', 'Friction', 0, f]] : [])], [['x', 'Pull of the wall', 'A wall cannot pull. It pushes straight back, and it rubs: that is the friction holding the block up.']]); }
  return out(p.own.slice(0, p.count).map(([x, y], i) => ['o' + i, `F${'₁₂₃₄₅'[i]}`, x, y]), []);
}
const FC = { w: INK, n: BLUE, f: RED, t: GREEN, s: GREEN, p: GREEN, o0: BLUE, o1: ORANGE, o2: GREEN, o3: RED, o4: PURPLE }, SYM = { w: 'mg', n: 'N', f: 'f', t: 'T', s: 'T', p: 'F' };
const FX = 176, FY = 176, FB = [['all', 'Show all', 366, 82], ['none', 'Start again', 456, 90]], OWN = 2; // OWN: sheet units for a newton
const chipsOf = (R) => { const l = [...R.l.map((f) => [f[0], f[1]]), ...R.wrong.map((q) => [q[0], q[1]])]; if (R.wrong.length) l.splice(1, 0, l.pop()); return l.map(([k, name], i) => [k, name, 366, 34 + i * 36]); };
function place(c, p) { // what the body is standing on or hung from
  const a = p.angle * RAD, box = (w = 56, h = 44) => { c.fillStyle = '#f3dcb8'; c.strokeStyle = INK; c.lineWidth = 2; c.fillRect(-w / 2, -h / 2, w, h); c.strokeRect(-w / 2, -h / 2, w, h); };
  if (p.kind === 'slope') { const y = (x) => FY + 22 / Math.cos(a) - (x - FX) * Math.tan(a), x0 = 40, x1 = 320; poly(c, [[x0, y(x0)], [x1, y(x1)], [x1, y(x0)]], '#eef1f5', '#b9c0ca', 2); text(c, `${p.angle}°`, x0 + 44, y(x0) - 9, { size: 12, color: SOFT }); turned(c, FX, FY, -a, box); return; }
  if (p.kind === 'rope') { ground(c, 20, 336, FY + 22); line(c, [[FX + 28, FY], [FX + 28 + 90 * Math.cos(a), FY - 90 * Math.sin(a)]], '#a0855b', 3); }
  if (p.kind === 'hang') { const up = Math.min(150 * Math.tan(a), FY - 26), dx = up / Math.tan(a); if (up > FY - 27) line(c, [[20, 26], [336, 26]], INK, 3); for (const q of [-1, 1]) { line(c, [[FX, FY], [FX + q * dx, FY - up]], '#a0855b', 2.4); dot(c, FX + q * dx, FY - up, 5, INK); } }
  if (p.kind === 'lift') { c.strokeStyle = '#8a919b'; c.lineWidth = 3; c.strokeRect(100, 60, 152, 222); line(c, [[176, 8], [176, 60]], '#8a919b', 4); line(c, [[100, 278], [252, 278]], INK, 4); const m = p.acc; if (m) arrow(c, 286, 170 + 26 * Math.sign(m), 286, 170 - 26 * Math.sign(m), PURPLE, 3); text(c, m ? `a = ${n(Math.abs(m))}` : 'steady', 286, 212, { size: 12, color: SOFT, align: 'center' }); dot(c, FX, 216, 9, '#f3dcb8', INK); line(c, [[FX, 225], [FX, 252], [FX - 10, 276]], INK, 3); line(c, [[FX, 252], [FX + 10, 276]], INK, 3); line(c, [[FX - 13, 238], [FX, 232], [FX + 13, 238]], INK, 3); return; }
  if (p.kind === 'wall') { c.fillStyle = '#eef1f5'; c.fillRect(FX + 28, 40, 26, 262); line(c, [[FX + 28, 40], [FX + 28, 302]], INK, 2); }
  c.save(); c.translate(FX, FY); if (p.kind === 'own') dot(c, 0, 0, 22, '#f3dcb8', INK); else box(); c.restore();
}
const fbd = sim({
  label: 'Free-body diagram', hint: 'Choose the forces on a body, then see the net force', H: 420, still: true,
  params: { kind: 'slope', m: 5, angle: 30, mu: 0.4, F: 30, acc: 2, parts: false, net: false, count: 3, own: [[30, 0], [-20, 25], [0, -35], [20, 20], [-20, -20]] },
  controls: (p) => [select('kind', 'Situation', CASES), range('m', 'Mass', 1, 20, 0.5, 'kg'), ...(p.kind === 'slope' ? [range('angle', 'Slope', 0, 60, 1, '°')] : p.kind === 'rope' ? [range('F', 'Pull', 5, 100, 5, 'N'), range('angle', 'Rope above level', 0, 80, 5, '°')] : p.kind === 'hang' ? [range('angle', 'Strings above level', 15, 80, 5, '°')] : p.kind === 'lift' ? [range('acc', 'Lift speeds up by', -9.8, 6, 0.2, 'm/s²')] : p.kind === 'wall' ? [range('F', 'Push', 10, 200, 5, 'N')] : [range('count', 'Number of forces', 1, 5, 1, '')]),
    ...(['slope', 'rope', 'wall'].includes(p.kind) ? [range('mu', 'Friction, μ', 0, 1, 0.05, '')] : []), check('parts', 'Split into components'), check('net', 'Show the net force'), ...(p.kind === 'own' ? [] : [acts('fb', [['do:next', 'Next force'], ['do:all', 'Show all'], ['do:none', 'Start again']])])],
  fix: (p) => ({ ...(p.kind === 'hang' && p.angle < 15 ? { angle: 15 } : {}), ...(p.kind === 'slope' && p.angle > 60 ? { angle: 60 } : {}) }),
  draw(c, p, t, live, r) {
    const R = bodyForces(p), own = p.kind === 'own', every = own || r.cover === 'open', on = (k) => every || r.on2?.has(k), show = R.l.filter((f) => on(f[0])), done = show.length === R.l.length;
    place(c, p); line(c, [[350, 14], [350, 352]], '#e5e7eb', 1);
    const y0 = p.kind === 'lift' ? 240 : FY, big = Math.max(...R.l.map((f) => Math.hypot(f[2], f[3])), 1), k = own ? OWN : 110 / big, up = k;
    const go = ([key, , x, y], i) => {
      const L = Math.hypot(x, y); if (L * k < 3) return; const ux = x / L, uy = -y / L, e = [FX + x * up, y0 - y * up], col = FC[key], s = own ? `F${'₁₂₃₄₅'[i]}` : SYM[key];
      if (p.parts) { // dashed parts along and across the slope (or level and upright)
        const ax = R.ax * RAD, A = [Math.cos(ax), Math.sin(ax)], along = x * A[0] + y * A[1], m = [FX + along * A[0] * up, y0 - along * A[1] * up], across = -x * A[1] + y * A[0];
        if (Math.abs(along) * k > 4 && Math.abs(across) * k > 4) { line(c, [[FX, y0], m], col, 1.8, [5, 4]); line(c, [m, e], col, 1.8, [5, 4]); text(c, `${n(Math.abs(along), 0)} N`, (FX + m[0]) / 2, (y0 + m[1]) / 2 + 12, { size: 12, color: col, halo: true, align: 'center' }); text(c, `${n(Math.abs(across), 0)} N`, (m[0] + e[0]) / 2 + 6, (m[1] + e[1]) / 2, { size: 12, color: col, halo: true }); }
      }
      arrow(c, FX, y0, ...e, col, 3.4, 12); text(c, s, clamp(e[0] + ux * 16, 14, 338), clamp(e[1] + uy * 14, 12, 344), { color: col, bold: true, align: 'center', halo: true, size: 15 });
    };
    show.forEach(go);
    const net = Math.hypot(...R.net), nk = Math.min(100, net * up) / (net || 1); if (p.net && done && net > 0.05) arrow(c, FX, y0, FX + R.net[0] * nk, y0 - R.net[1] * nk, PURPLE, 6, 16); dot(c, FX, y0, 4, INK);
    if (own) { text(c, 'Drag the arrow tips', 366, 20, { size: 13, color: SOFT }); R.l.forEach((f, i) => { text(c, `${f[1]} = ${n(Math.hypot(f[2], f[3]), 0)} N`, 366, 50 + i * 30, { bold: true, color: FC[f[0]] }); text(c, `at ${n(Math.atan2(f[3], f[2]) / RAD, 0)}°`, 470, 50 + i * 30, { color: SOFT }); }); if (live) for (const g of this.grips(p)) grip(c, g[1], g[2]); }
    else {
      text(c, 'Which forces act on it?', 366, 18, { size: 13, color: SOFT });
      for (const [key, name, x, y] of chipsOf(R)) { const f = R.l.find((q) => q[0] === key), yes = f && on(key), no = !f && r.bad && live; if (!f && !live) continue; c.beginPath(); c.roundRect(x, y, 182, 30, 8); c.fillStyle = yes ? '#eaf1ff' : no ? '#fdecec' : '#fff'; c.fill(); c.strokeStyle = yes ? FC[key] : no ? RED : '#c3cad4'; c.lineWidth = 1.5; c.stroke(); text(c, name, x + 10, y + 15.5, { size: 13, bold: yes, color: no ? RED : INK, max: yes ? 108 : 164 }); if (yes) text(c, `${n(Math.hypot(f[2], f[3]), 1)} N`, x + 174, y + 15.5, { size: 13, bold: true, color: FC[key], align: 'right' }); else if (no) text(c, '✗', x + 172, y + 15.5, { color: RED, align: 'right' }); }
      if (live) for (const b of FB) button(c, b, 322, b[0] === 'all' && !done, b[0] === 'all' ? done : !show.length);
    }
    const dir = net < 0.05 ? '' : R.ax ? ' down the slope' : Math.abs(R.net[0]) < 0.05 ? (R.net[1] > 0 ? ' upwards' : ' downwards') : Math.abs(R.net[1]) < 0.05 ? (R.net[0] > 0 ? ' to the right' : ' to the left') : ` at ${n(Math.atan2(R.net[1], R.net[0]) / RAD, 0)}°`;
    if (r.bad && live) foot(c, 420, `Not on this body: ${R.wrong[0]?.[1].toLowerCase()}`, R.wrong[0]?.[2], 16);
    else if (!done) foot(c, 420, `${show.length} of ${R.l.length} forces found`, 'Ask what touches the body, then what pulls it from a distance.', 16);
    else foot(c, 420, net < 0.05 ? 'The forces balance: net force 0, so a = 0' : `Net force ${n(net, 1)} N${dir}, a = F/m = ${n(R.a)} m/s²`, p.kind === 'lift' ? `The floor pushes with ${n(R.l[1][3], 0)} N: ${Math.abs(p.acc) < 0.05 ? 'as much as the weight' : p.acc > 0 ? 'the person feels heavier' : R.l[1][3] < 0.05 ? 'nothing, so the person floats' : 'the person feels lighter'}.` : p.kind === 'hang' ? `T = mg / (2 sin θ). Flatter strings pull harder.` : net < 0.05 ? 'It stays at rest, or keeps moving steadily.' : 'Newton’s second law: the net force decides the acceleration.', 16);
  },
  tap(p, x, y, r) {
    if (p.kind === 'own') return false;
    const R = bodyForces(p), b = press(FB, 322, x, y); if (b) { this.act(r, p, b); return true; }
    const q = chipsOf(R).find((k) => x >= k[2] && x <= k[2] + 182 && y >= k[3] && y <= k[3] + 30); if (!q) return false;
    if (!R.l.some((f) => f[0] === q[0])) { r.bad = !r.bad; return true; }
    r.bad = false; r.on2 ??= new Set(); if (!r.on2.delete(q[0])) r.on2.add(q[0]); return true;
  },
  next(p, r) { if (p.kind === 'own') return false; const f = bodyForces(p).l.find((q) => !r.on2?.has(q[0])); if (!f) return false; r.bad = false; (r.on2 ??= new Set()).add(f[0]); return true; },
  act(r, p, k) { if (k === 'next') this.next(p, r); else { r.bad = false; r.on2 = new Set(k === 'all' ? bodyForces(p).l.map((f) => f[0]) : []); } },
  grips: (p) => (p.kind === 'own' ? p.own.slice(0, p.count).map(([x, y], i) => ['g' + i, FX + x * OWN, FY - y * OWN]) : []),
  drag: (p, k, x, y) => ({ own: p.own.map((q, i) => (i === +k.slice(1) ? [clamp(Math.round((x - FX) / OWN), -80, 80), clamp(Math.round((FY - y) / OWN), -80, 80)] : q)) }),
});

// ---- centre of mass of a few weights ----
export const centre = (p) => { const l = p.pts.slice(0, p.count), M = l.reduce((s, q) => s + q[2], 0); return { M, x: l.reduce((s, q) => s + q[2] * q[0], 0) / M, y: l.reduce((s, q) => s + q[2] * q[1], 0) / M }; };
const CX = 190, CY = 270, CS = 38, COL = [BLUE, ORANGE, GREEN, PURPLE], SUB = '₁₂₃₄';
const commass = sim({
  label: 'Centre of mass', hint: 'Drag the weights: where does the balance point go?', H: 392, still: true,
  params: { count: 3, hide: false, pts: [[-3, 1, 2], [3, 1, 4], [1, 5, 2], [-2, 4, 3]] },
  controls: (p) => [range('count', 'How many weights', 2, 4, 1, ''), ...p.pts.slice(0, p.count).map((q, i) => ({ ...range('m' + i, `Mass ${i + 1}`, 0.5, 10, 0.5, 'kg'), value: q[2] })), check('hide', 'Hide it: let the class guess')],
  fix: (p, k) => (/^m\d$/.test(k) ? { pts: p.pts.map((q, i) => (i === +k[1] ? [q[0], q[1], p[k]] : q)), [k]: undefined } : {}),
  draw(c, p, t, live, r) {
    const q = centre(p), P = (x, y) => [CX + x * CS, CY - y * CS], l = p.pts.slice(0, p.count), open = !p.hide || r.open1 || r.cover === 'open';
    for (let i = -4; i <= 4; i++) line(c, [P(i, -1), P(i, 6)], '#eef0f3', 1); for (let i = -1; i <= 6; i++) line(c, [P(-4, i), P(4, i)], '#eef0f3', 1); line(c, [P(-4, 0), P(4, 0)], '#b9c0ca', 1.4); line(c, [P(0, -1), P(0, 6)], '#b9c0ca', 1.4);
    if (open) for (const a of l) line(c, [P(a[0], a[1]), P(q.x, q.y)], '#c3cad4', 1.4, [5, 4]);
    l.forEach((a, i) => { const [x, y] = P(a[0], a[1]); dot(c, x, y, 8 + 3 * Math.sqrt(a[2]), COL[i], '#fff', 1.5); text(c, n(a[2], 1), x, y + 0.5, { size: 12, bold: true, color: '#fff', align: 'center' }); if (live) { c.beginPath(); c.arc(x, y, 12 + 3 * Math.sqrt(a[2]), 0, 7); c.strokeStyle = 'rgba(31,91,216,.35)'; c.lineWidth = 1.5; c.stroke(); } });
    if (open) { const [x, y] = P(q.x, q.y); dot(c, x, y, 10, '#fff', RED, 2.5); line(c, [[x - 15, y], [x + 15, y]], RED, 2); line(c, [[x, y - 15], [x, y + 15]], RED, 2); text(c, 'CM', x + 16, y - 14, { bold: true, color: RED, halo: true }); }
    text(c, 'Weights (kg) at (x, y) in metres', 364, 20, { size: 12, color: SOFT }); l.forEach((a, i) => text(c, `m${SUB[i]} = ${n(a[2], 1)} at (${n(a[0], 1)}, ${n(a[1], 1)})`, 364, 44 + i * 24, { color: COL[i], bold: true }));
    if (open) { const y = 160, t1 = (j) => l.map((a) => `${n(a[2], 1)}×${a[j] < 0 ? `(${n(a[j], 1)})` : n(a[j], 1)}`).join(' + '); text(c, 'x = Σmx / Σm', 364, y, { bold: true }); text(c, `(${t1(0)}) / ${n(q.M, 1)}`, 364, y + 22, { size: 12, max: 186 }); text(c, `= ${n(q.x)} m`, 364, y + 44, { bold: true, color: RED }); text(c, 'y = Σmy / Σm', 364, y + 78, { bold: true }); text(c, `(${t1(1)}) / ${n(q.M, 1)}`, 364, y + 100, { size: 12, max: 186 }); text(c, `= ${n(q.y)} m`, 364, y + 122, { bold: true, color: RED }); }
    else { c.beginPath(); c.roundRect(364, 150, 180, 40, 8); c.fillStyle = '#ffe08a'; c.fill(); text(c, 'Tap to show it', 454, 170, { bold: true, align: 'center' }); }
    foot(c, 392, open ? `Centre of mass at (${n(q.x)}, ${n(q.y)}) m` : 'Where would it balance?', 'It lies nearer the heavier weights, and need not be on any of them.', 16);
  },
  tap: (p, x, y, r) => { if (!p.hide || x < 360 || y < 145 || y > 195) return false; r.open1 = !r.open1; return true; },
  next: (p, r) => { if (!p.hide || r.open1) return false; r.open1 = true; return true; },
  grips: (p) => p.pts.slice(0, p.count).map((q, i) => ['g' + i, CX + q[0] * CS, CY - q[1] * CS]),
  drag: (p, k, x, y) => ({ pts: p.pts.map((q, i) => (i === +k.slice(1) ? [clamp(snap((x - CX) / CS, 0.5), -4, 4), clamp(snap((CY - y) / CS, 0.5), -1, 6), q[2]] : q)) }),
});

// ---- moment of inertia: a shape, an axis, and how hard it is to turn ----
const SH = { ring: ['Ring', 1, 'MR²'], disc: ['Disc', 1 / 2, '½MR²'], rod: ['Rod', 1 / 12, 'ML²/12'], ball: ['Solid sphere', 2 / 5, '⅖MR²'], shell: ['Hollow sphere', 2 / 3, '⅔MR²'] };
export function inertiaOf({ kind, axis, M, R, d }) { // R: the radius, or the length of a rod; d: the axis moved from the centre
  const flat = kind === 'ring' || kind === 'disc', diam = flat && axis === 'diam', c0 = SH[kind][1] / (diam ? 2 : 1), I0 = c0 * M * R * R, I = I0 + M * d * d; return { I0, I, k: Math.sqrt(I / M), diam, f: diam ? (kind === 'ring' ? '½MR²' : '¼MR²') : SH[kind][2] };
}
const inertia = sim({
  label: 'Moment of inertia', hint: 'Pick a shape and an axis: the same torque turns it faster or slower', H: 392,
  params: { kind: 'disc', axis: 'centre', M: 2, R: 0.5, d: 0, tau: 1 },
  controls: (p) => [select('kind', 'Shape', Object.fromEntries(Object.entries(SH).map(([k, v]) => [k, v[0]]))), ...(p.kind === 'ring' || p.kind === 'disc' ? [select('axis', 'Axis', { centre: 'Through the centre, square to it', diam: 'Along a diameter' })] : []), range('d', 'Move the axis from the centre', 0, 0.5, 0.05, 'm'), range('M', 'Mass', 0.5, 5, 0.5, 'kg'), range('R', p.kind === 'rod' ? 'Length' : 'Radius', 0.2, 1, 0.05, 'm'), range('tau', 'Torque', 0.2, 3, 0.2, 'N m')],
  end: (p) => Math.sqrt((2 * 8 * Math.PI * inertiaOf(p).I) / p.tau),
  draw(c, p, t) {
    const q = inertiaOf(p), al = p.tau / q.I, th = 0.5 * al * t * t, cx = 180, cy = 170, S = 125, R = p.R * S * (p.kind === 'rod' ? 0.9 : 0.9), d = p.d * S * 0.9;
    const col = '#cfe0ff'; c.save(); c.beginPath(); c.rect(0, 0, 352, 336); c.clip();
    if (q.diam) { // the axis stands upright and the flat shape swings round it
      line(c, [[cx, 14], [cx, 326]], RED, 2, [10, 5]); const w = Math.cos(th); c.save(); c.translate(cx + d * Math.cos(th), cy); c.scale(Math.max(0.03, Math.abs(w)), 1); c.beginPath(); c.arc(0, 0, R, 0, 7); if (p.kind === 'disc') { c.fillStyle = col; c.fill(); } c.strokeStyle = p.kind === 'ring' ? BLUE : INK; c.lineWidth = p.kind === 'ring' ? 8 : 2; c.stroke(); dot(c, R * 0.7, 0, 5, ORANGE); c.restore();
    } else turned(c, cx, cy, -th, () => {
      c.translate(d, 0); c.strokeStyle = INK; c.lineWidth = 2;
      if (p.kind === 'rod') { c.fillStyle = '#e3c08e'; c.fillRect(-R / 2, -7, R, 14); c.strokeRect(-R / 2, -7, R, 14); dot(c, R / 2 - 6, 0, 4, ORANGE); }
      else { c.beginPath(); c.arc(0, 0, R, 0, 7); if (p.kind === 'ring') { c.strokeStyle = BLUE; c.lineWidth = 8; c.stroke(); } else { if (p.kind === 'ball' || p.kind === 'shell') { const g = c.createRadialGradient(-R * 0.3, -R * 0.3, R * 0.1, 0, 0, R); g.addColorStop(0, '#fff'); g.addColorStop(1, p.kind === 'ball' ? '#7ba4ee' : '#c9d9f7'); c.fillStyle = g; } else c.fillStyle = col; c.fill(); if (p.kind === 'shell') c.setLineDash([6, 4]); c.stroke(); c.setLineDash([]); } line(c, [[0, 0], [R * 0.86, 0]], '#8a919b', 1.4); dot(c, R * 0.86, 0, 5, ORANGE); }
      dot(c, 0, 0, 3, SOFT);
    });
    if (!q.diam) { dot(c, cx, cy, 6, '#fff', RED, 3); text(c, p.kind === 'ball' || p.kind === 'shell' ? 'axis, seen end on' : 'axis, out of the board', 16, 18, { size: 12, color: RED }); } else text(c, 'axis', cx + 8, 22, { size: 12, color: RED });
    c.restore(); line(c, [[352, 14], [352, 326]], '#e5e7eb', 1);
    const X = 366; text(c, SH[p.kind][0], X, 24, { bold: true, size: 16 }); text(c, `Through the centre: ${q.f}`, X, 52, { size: 13 }); text(c, `= ${n(q.I0, 3)} kg m²`, X, 74, { bold: true, color: BLUE });
    if (p.d > 0) { text(c, 'Axis moved by d: add Md²', X, 104, { size: 13 }); text(c, `+ ${n(p.M, 1)} × ${n(p.d)}² = ${n(p.M * p.d * p.d, 3)}`, X, 126, { bold: true, color: ORANGE }); text(c, 'Parallel axis theorem', X, 146, { size: 12, color: SOFT }); } else if (q.diam) { text(c, 'Half of the other axis:', X, 104, { size: 13 }); text(c, 'perpendicular axes, Iz = Ix + Iy', X, 126, { size: 12, color: SOFT, max: 186 }); }
    text(c, `I = ${n(q.I, 3)} kg m²`, X, 180, { bold: true, size: 17, color: RED }); text(c, `Radius of gyration ${n(q.k, 3)} m`, X, 204, { size: 13, max: 184 }); text(c, `Torque ${n(p.tau, 1)} N m`, X, 240, { size: 13, color: SOFT }); text(c, `α = τ / I = ${n(al)} rad/s²`, X, 262, { bold: true }); text(c, `Turning at ${n(al * t)} rad/s`, X, 284, { size: 13 }); text(c, `after ${n(t, 1)} s, ${n(th / 2 / Math.PI, 1)} turns`, X, 304, { size: 13, color: SOFT });
    foot(c, 392, 'Mass far from the axis is harder to turn', 'Press Play, then change the shape: same mass, same torque.');
  },
});
export const BODIES11 = { fbd, commass, inertia };
