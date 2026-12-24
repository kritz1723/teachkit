// Chemistry simulations: solid, liquid and gas; titration; atoms and ions.
import { INK, SOFT, BLUE, RED, GREEN, n, line, text, dot } from '../sims/draw.js';
import { ELEMENTS } from './elements.js';
import { pH, endPoint, PAIRS, INDICATORS, colour, fillShells, commonIon } from './ph.js';
import { pretty } from './formula.js';
const range = (k, label, min, max, step, unit) => ({ type: 'range', k, label, min, max, step, unit });

// ---- particles: discs that attract a little and push apart when close (Lennard-Jones), kept at a temperature ----
const BW = 23, BH = 12.4, N = 64, SC = 23;
export const heat = (s) => (s <= 35 ? 0.03 + (0.21 * s) / 35 : s <= 65 ? 0.42 + (0.16 * (s - 35)) / 30 : 1 + (2 * (s - 65)) / 35);
export const phase = (s) => (s <= 35 ? 'Solid' : s <= 65 ? 'Liquid' : 'Gas');
export function startParticles(s) {
  const p = [], gas = phase(s) === 'Gas', row = 16, d = 1.12;
  for (let i = 0; i < N; i++) { const r = Math.floor(i / row), c = i % row; p.push(gas ? { x: 1 + ((i % 11) + 0.5) * (BW - 2) / 11, y: 1 + (Math.floor(i / 11) + 0.5) * (BH - 2) / 6 } : { x: (BW - row * d) / 2 + (c + (r % 2 ? 0.5 : 0) + 0.25) * d, y: BH - 0.6 - r * d * 0.87 }); }
  const v = Math.sqrt(heat(s)); for (const q of p) { const a = Math.random() * 6.283; q.vx = v * Math.SQRT2 * Math.cos(a) * 0.9; q.vy = v * Math.SQRT2 * Math.sin(a) * 0.9; q.fx = q.fy = 0; }
  forces(p, gas); return p;
}
function forces(p, gas) {
  const g = gas ? 0.01 : 0.12;
  for (const q of p) { q.fx = 0; q.fy = g; const wall = (d) => (d < 0.6 ? 60 * (0.6 - d) : 0); q.fx += wall(q.x) - wall(BW - q.x); q.fy += wall(q.y) - wall(BH - q.y); }
  for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) {
    const a = p[i], b = p[j], dx = a.x - b.x, dy = a.y - b.y, r2 = Math.max(dx * dx + dy * dy, 0.64);
    if (r2 > 6.25) continue;
    const k = 1 / (r2 * r2 * r2), f = (24 * k * (2 * k - 1)) / r2; a.fx += f * dx; a.fy += f * dy; b.fx -= f * dx; b.fy -= f * dy;
  }
}
export function moveParticles(p, s, steps = 10, dt = 0.006) {
  const gas = phase(s) === 'Gas', T = heat(s);
  for (let k = 0; k < steps; k++) {
    for (const q of p) { q.vx += (q.fx * dt) / 2; q.vy += (q.fy * dt) / 2; q.x += q.vx * dt; q.y += q.vy * dt; }
    forces(p, gas); for (const q of p) { q.vx += (q.fx * dt) / 2; q.vy += (q.fy * dt) / 2; }
  }
  let e = 0; for (const q of p) e += (q.vx * q.vx + q.vy * q.vy) / 2; const now = e / p.length, c = Math.sqrt(1 + 0.15 * (T / Math.max(now, 1e-3) - 1)); // drawn gently to the temperature chosen
  if (phase(s) === 'Solid') { const m = p.reduce((a, q) => a + q.vx, 0) / p.length; for (const q of p) q.vx -= m; } // a solid does not glide along the floor
  for (const q of p) { q.vx *= Math.min(c, 1.5); q.vy *= Math.min(c, 1.5); }
}
const particlesSim = {
  kit: 'chemistry', label: 'Solid, liquid, gas', hint: 'Heat the particles and watch the state change', H: 372, params: { heat: 20 },
  rows: [range('heat', 'Temperature', 0, 100, 1, ''), { type: 'acts', k: 'p3', list: [['set:heat=20', 'Solid'], ['set:heat=50', 'Liquid'], ['set:heat=85', 'Gas']] }, { type: 'html', k: 'tip', html: 'A picture of how particles behave. The temperature has no units and the sizes are not to scale.' }],
  step(r, p) { r.p ||= startParticles(p.heat); r.h = p.heat; moveParticles(r.p, p.heat); },
  draw(c, p, t, live, r) {
    if (!r.p) { r.p = startParticles(p.heat); r.h = p.heat; }
    if (r.h !== p.heat) { r.h = p.heat; for (let i = 0; i < 60; i++) moveParticles(r.p, p.heat); } // paused: settle at the new temperature at once
    const X = 16, Y = 12, w = BW * SC, h = BH * SC, s = phase(p.heat), k = p.heat / 100;
    c.fillStyle = '#f7f9fb'; c.fillRect(X, Y, w, h); c.strokeStyle = INK; c.lineWidth = 2.4; c.strokeRect(X, Y, w, h);
    c.save(); c.beginPath(); c.rect(X, Y, w, h); c.clip(); for (const q of r.p) dot(c, X + q.x * SC, Y + q.y * SC, SC * 0.5, `rgb(${Math.round(60 + 170 * k)}, ${Math.round(120 - 50 * k)}, ${Math.round(220 - 160 * k)})`, 'rgba(0,0,0,.35)', 1.2); c.restore();
    text(c, s, 104, 332, { bold: true, size: 18 });
    text(c, { Solid: 'Particles stay in place and only shake.', Liquid: 'Particles stay close together but slide past each other.', Gas: 'Particles are far apart and move fast in all directions.' }[s], 104, 354, { size: 13, color: SOFT });
  },
};

// ---- titration: time is the volume run in, in mL ----
const CX = 258, CY = 22, CW = 286, CH = 256, MAX = 50;
const titrationSim = {
  kit: 'chemistry', label: 'Titration', hint: 'Add drops from the burette and follow the pH curve', H: 372, params: { pair: 'ss', ca: 0.1, va: 25, cb: 0.1, ind: 'phph', all: false },
  rows: [{ type: 'acts', k: 'more', list: [['do:1', '+ 1 mL'], ['do:0.1', '+ 0.1 mL'], ['do:-1', '− 1 mL']] }, { type: 'select', k: 'pair', label: 'Type', options: Object.entries(PAIRS).map(([k, v]) => [k, v[0]]) }, { type: 'select', k: 'ind', label: 'Indicator', options: Object.entries(INDICATORS).map(([k, v]) => [k, v[0]]) },
    range('ca', 'Acid in the flask', 0.02, 0.5, 0.01, 'mol/L'), range('va', 'Volume of acid', 5, 50, 1, 'mL'), range('cb', 'Base in the burette', 0.02, 0.5, 0.01, 'mol/L'), { type: 'check', k: 'all', label: 'Show the whole curve and end point' }],
  end: () => MAX, rate: () => 2, act: (r, p, a) => { r.t = Math.min(MAX, Math.max(0, Math.round((r.t + +a) * 10) / 10)); },
  draw(c, p, t) {
    const now = pH(p, t), [, acid, base] = PAIRS[p.pair], [ind] = INDICATORS[p.ind], col = colour(p.ind, now), q = endPoint(p);
    // burette
    const bx = 86, by = 14, bh = 142, lv = by + 8 + (bh - 14) * (t / MAX); c.fillStyle = '#d6e6fa'; c.fillRect(bx - 8, lv, 16, by + bh - lv);
    line(c, [[bx - 8, by], [bx - 8, by + bh], [bx - 2, by + bh + 8], [bx - 2, by + bh + 26]], INK, 2); line(c, [[bx + 8, by], [bx + 8, by + bh], [bx + 2, by + bh + 8], [bx + 2, by + bh + 26]], INK, 2); line(c, [[bx - 8, lv], [bx + 8, lv]], INK, 1.2); line(c, [[bx - 11, by + bh + 14], [bx + 11, by + bh + 14]], INK, 3);
    for (let i = 0; i <= 5; i++) { const y = by + 8 + ((bh - 14) * i) / 5; line(c, [[bx + 8, y], [bx + 1, y]], INK, 1.2); text(c, i * 10, bx + 13, y, { size: 11, color: SOFT }); }
    text(c, `${pretty(base)}`, bx - 14, by + 40, { size: 13, align: 'right' }); text(c, `${n(p.cb)} mol/L`, bx - 14, by + 56, { size: 11, color: SOFT, align: 'right' });
    if (t > 0 && t < MAX) dot(c, bx, 198 + ((t * 31) % 22), 2.6, '#8ab4ea');
    // flask
    const fy = 188, fh = 100, o = () => { c.beginPath(); c.moveTo(bx - 13, fy); c.lineTo(bx - 13, fy + 26); c.lineTo(bx - 56, fy + fh - 6); c.quadraticCurveTo(bx - 58, fy + fh, bx - 50, fy + fh); c.lineTo(bx + 50, fy + fh); c.quadraticCurveTo(bx + 58, fy + fh, bx + 56, fy + fh - 6); c.lineTo(bx + 13, fy + 26); c.lineTo(bx + 13, fy); };
    c.save(); o(); c.clip(); const ly = fy + fh - 14 - Math.min(56, (p.va + t) * 0.56); c.fillStyle = col; c.fillRect(0, ly, 200, 200); line(c, [[0, ly], [200, ly]], 'rgba(0,0,0,.4)', 1.2); c.restore(); o(); c.strokeStyle = INK; c.lineWidth = 2.2; c.stroke();
    text(c, pretty(acid), bx, fy + fh - 12, { size: 13, align: 'center', halo: true });
    // curve
    const X = (v) => CX + (v / MAX) * CW, Y = (v) => CY + CH - (Math.max(0, Math.min(14, v)) / 14) * CH, [, a, b] = INDICATORS[p.ind], curve = (to) => { const pts = []; for (let v = 0; v < to; v += Math.abs(v - q) < 1 ? 0.02 : 0.25) pts.push([X(v), Y(pH(p, v))]); pts.push([X(to), Y(pH(p, to))]); return pts; };
    c.fillStyle = colour(p.ind, (a + b) / 2); c.globalAlpha = 0.25; c.fillRect(CX, Y(b), CW, Y(a) - Y(b)); c.globalAlpha = 1; text(c, `${ind.toLowerCase()} changes`, CX + CW - 4, (Y(a) + Y(b)) / 2, { size: 11, color: SOFT, align: 'right' });
    for (let v = 0; v <= 14; v += 2) { line(c, [[CX, Y(v)], [CX + CW, Y(v)]], '#eceff3', 1); text(c, v, CX - 7, Y(v), { size: 12, color: SOFT, align: 'right' }); } for (let v = 0; v <= MAX; v += 10) { line(c, [[X(v), CY], [X(v), CY + CH]], '#eceff3', 1); text(c, v, X(v), CY + CH + 11, { size: 12, color: SOFT, align: 'center' }); }
    line(c, [[CX, CY], [CX, CY + CH], [CX + CW, CY + CH]], INK, 1.6); text(c, 'pH', CX - 7, CY - 13, { size: 13, bold: true, align: 'right' }); text(c, 'mL of base added', CX + CW, CY + CH + 25, { size: 12, color: SOFT, align: 'right' });
    if (p.all) { line(c, curve(MAX), '#b8c0cb', 1.8, [5, 5]); if (q <= MAX) { const e = pH(p, q); line(c, [[X(q), CY], [X(q), CY + CH]], GREEN, 1.3, [4, 4]); dot(c, X(q), Y(e), 4.5, '#fff', GREEN); text(c, `${n(q, 1)} mL, pH ${n(e, 1)}`, X(q) + (q > 32 ? -8 : 8), CY + 10, { size: 12, color: GREEN, align: q > 32 ? 'right' : 'left', halo: true, bold: true }); } }
    if (t > 0) line(c, curve(t), BLUE, 3); dot(c, X(t), Y(now), 6, RED, '#fff');
    text(c, `pH ${n(now, 2)}     ${n(t, 1)} mL added`, 104, 336, { bold: true, size: 16 }); text(c, `${pretty(acid)} (${p.pair === 'ws' ? 'weak' : 'strong'} acid) with ${pretty(base)} (${p.pair === 'sw' ? 'weak' : 'strong'} base)`, 104, 357, { size: 13, color: SOFT });
  },
};

// ---- atoms and ions ----
const atomSim = {
  kit: 'chemistry', label: 'Atom and ion model', hint: 'Electrons in shells for an atom or its ion', H: 372, params: { z: '11', q: 0 },
  controls(p) {
    const e = ELEMENTS[p.z - 1], ion = commonIon(e), sg = (v) => `${Math.abs(v)}${v > 0 ? '+' : '−'}`;
    return [{ type: 'select', k: 'z', label: 'Element', options: ELEMENTS.slice(0, 20).map((x) => [String(x.z), `${x.z}  ${x.name}`]) }, range('q', 'Charge', Math.max(-3, e.z - 18), Math.min(3, e.z), 1, ''),
      { type: 'acts', k: 'i', list: [['set:q=0', 'Neutral atom'], ...(ion ? [[`set:q=${ion}`, `Usual ion (${sg(ion)})`]] : [])] }, { type: 'html', k: 'tip', html: 'The shell model used in school. Real electrons do not travel in circles.' }];
  },
  fix: (p, k) => (k === 'z' ? { q: 0 } : null),
  draw(c, p, t) {
    const e = ELEMENTS[p.z - 1], ne = Math.max(0, e.z - p.q), sh = fillShells(ne), nn = Math.round(e.mass) - e.z, cx = 170, cy = 158, R = (i) => 52 + i * 31;
    sh.forEach((k, i) => {
      c.beginPath(); c.arc(cx, cy, R(i), 0, Math.PI * 2); c.strokeStyle = '#aab2bd'; c.lineWidth = 1.5; c.stroke();
      // in pairs, as teachers draw them
      for (let j = 0; j < k; j++) { const pairs = i === 0 || k === 2 && i === 3 ? 1 : 4, slot = j % pairs, second = j >= pairs, a = -Math.PI / 2 + (slot * Math.PI * 2) / pairs + (pairs === 1 ? j * Math.PI : (second ? 0.5 : k > pairs + slot ? -0.5 : 0) * (15 / R(i))) + t * (0.5 / (i + 1)); dot(c, cx + R(i) * Math.cos(a), cy + R(i) * Math.sin(a), 6, BLUE, '#fff', 1.5); }
    });
    dot(c, cx, cy, 34, '#ffe3df', RED, 2); text(c, `${e.z} p⁺`, cx, cy - 9, { size: 15, color: '#a31919', align: 'center', bold: true }); text(c, `${nn} n`, cx, cy + 10, { size: 15, color: SOFT, align: 'center', bold: true });
    const ch = p.q ? pretty(`^${Math.abs(p.q) > 1 ? Math.abs(p.q) : ''}${p.q > 0 ? '+' : '-'}`) : '', x = 352;
    text(c, e.sym + ch, x, 58, { size: 46, bold: true }); text(c, `${e.name}${p.q ? (p.q > 0 ? ' ion (positive)' : ' ion (negative)') : ' atom'}`, x, 100, { size: 17, max: 196 });
    [['Protons', e.z, '#a31919'], ['Neutrons', nn, SOFT], ['Electrons', ne, BLUE]].forEach(([l, v, col], i) => { text(c, l, x, 138 + i * 25, { color: col, bold: true }); text(c, v, x + 110, 138 + i * 25, { bold: true, align: 'right' }); });
    text(c, 'Arrangement', x, 222, { size: 13, color: SOFT }); text(c, sh.join(', ') || 'none', x, 245, { size: 22, bold: true });
    text(c, p.q ? `${Math.abs(p.q)} electron${Math.abs(p.q) > 1 ? 's' : ''} ${p.q > 0 ? 'lost' : 'gained'}` : `Protons and electrons are equal, so there is no charge.`, 104, 345, { size: 14, color: SOFT });
  },
};
export const CHEM_SIMS = { particles: particlesSim, titration: titrationSim, atom: atomSim };
