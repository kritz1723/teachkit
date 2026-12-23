// Collisions, circular motion and fields. Pure, runnable under node --test. SI units unless said.
// ---- two trolleys on a straight track ----  e: 1 = bounce back fully, 0 = stick together
export function collide({ m1, v1, m2, v2, e }) { const M = m1 + m2, vc = (m1 * v1 + m2 * v2) / M; return { u1: vc - (e * m2 * (v1 - v2)) / M, u2: vc + (e * m1 * (v1 - v2)) / M }; }
export function meetTime({ v1, v2 }, gap) { return v1 > v2 ? gap / (v1 - v2) : Infinity; }
export const kinetic = (m, v) => 0.5 * m * v * v;

// ---- field lines, in sheet pixels ----
// charges [{ q, x, y }]: field of point charges in the plane (screen y points down, which changes nothing here)
export function eField(charges, x, y) { let ex = 0, ey = 0; for (const { q, x: a, y: b } of charges) { const dx = x - a, dy = y - b, r2 = Math.max(dx * dx + dy * dy, 1), k = q / (r2 * Math.sqrt(r2)); ex += k * dx; ey += k * dy; } return [ex, ey]; }
// wires [{ I, x, y }] at right angles to the sheet, I > 0 out of it: circles, anticlockwise as seen
export function bField(wires, x, y) { let bx = 0, by = 0; for (const { I, x: a, y: b } of wires) { const dx = x - a, dy = y - b, r2 = Math.max(dx * dx + dy * dy, 1); bx += (I * dy) / r2; by -= (I * dx) / r2; } return [bx, by]; }
// Follow a field from a point. Stops off the sheet, back at the start (closed: true), or where stop(x, y) says.
export function follow(field, x, y, { dir = 1, step = 3, max = 900, box = [-60, -60, 620, 380], stop } = {}) {
  const pts = [[x, y]], unit = (a, b) => { const [u, v] = field(a, b), L = Math.hypot(u, v); return L > 1e-12 ? [(dir * u) / L, (dir * v) / L] : null; }, x0 = x, y0 = y;
  for (let i = 0; i < max; i++) {
    const k1 = unit(x, y); if (!k1) break;
    const k2 = unit(x + (k1[0] * step) / 2, y + (k1[1] * step) / 2); if (!k2) break;
    const k3 = unit(x + (k2[0] * step) / 2, y + (k2[1] * step) / 2); if (!k3) break;
    x += k3[0] * step; y += k3[1] * step; pts.push([x, y]);
    if (x < box[0] || y < box[1] || x > box[2] || y > box[3] || stop?.(x, y)) break;
    if (i > 5 && Math.hypot(x - x0, y - y0) < step) { pts.push([x0, y0]); return { pts, closed: true }; }
  }
  return { pts, closed: false };
}
// Lines start at the kind of charge there is more of, so every line is drawn once; then the ones
// that reach the other kind from beyond the sheet. `per` for each unit of charge.
export function chargeLines(charges, per = 8, r = 13) {
  const list = charges.filter((c) => c.q), sum = (s) => list.reduce((a, c) => a + (c.q * s > 0 ? Math.abs(c.q) : 0), 0), s = sum(1) >= sum(-1) ? 1 : -1, out = [];
  const stop = (x, y) => list.some((c) => c.q * s < 0 && Math.hypot(x - c.x, y - c.y) < r);
  for (const c of list) if (c.q * s > 0) for (let n = Math.round(Math.abs(c.q) * per), i = 0; i < n; i++) { const a = ((i + 0.5) / n) * Math.PI * 2, l = follow((x, y) => eField(list, x, y), c.x + r * Math.cos(a), c.y + r * Math.sin(a), { dir: s, stop }); out.push(s > 0 ? l.pts : l.pts.reverse()); }
  const home = (x, y) => list.some((c) => c.q * s > 0 && Math.hypot(x - c.x, y - c.y) < r);
  for (const c of list) if (c.q * s < 0) for (let n = Math.round(Math.abs(c.q) * per), i = 0; i < n; i++) { const a = Math.PI - ((i + 0.5) / n) * Math.PI * 2, l = follow((x, y) => eField(list, x, y), c.x + r * Math.cos(a), c.y + r * Math.sin(a), { dir: -s, stop: home }), [x, y] = l.pts.at(-1); if (!home(x, y)) out.push(s > 0 ? l.pts.reverse() : l.pts); }
  return out;
}
// strength at a point in N/C: charges in nC, 1000 px to the metre
export const strengthE = (charges, x, y) => { const [a, b] = eField(charges, x, y); return Math.hypot(a, b) * 1e6 * 8.99; };

// ---- a charge in a uniform magnetic field ----  q in e, m in u, v in 100 km/s, B in T (+ = into the sheet); lengths cm, time microseconds
export const orbit = ({ q, m, v, B }) => (q && B ? (m * 1.66054e-27 * v * 1e5) / (Math.abs(q) * 1.60218e-19 * Math.abs(B)) * 100 : Infinity);
export const orbitTime = ({ q, m, B }) => (q && B ? (2 * Math.PI * m * 1.66054e-27) / (Math.abs(q) * 1.60218e-19 * Math.abs(B)) * 1e6 : Infinity);
// path from x = -lead (cm) into a field region 0..w, -h/2..h/2 (y up), as equal time steps
export function chargePath(p, { lead, w, h, n = 600 }) {
  const u = p.v * 10, r = orbit(p), turn = Math.sign(p.q * p.B), total = lead + (Number.isFinite(r) ? Math.min(2.2 * w, Math.PI * r) : w) + lead, dt = total / u / n, da = Number.isFinite(r) ? (turn * u * dt) / r : 0; // u in cm per microsecond
  let x = -lead, y = 0, a = 0; const pts = [[x, y, a]];
  for (let i = 0; i < n; i++) { const inside = (q) => q >= 0 && q <= w && Math.abs(y) <= h / 2, mid = a + (inside(x + (Math.cos(a) * u * dt) / 2) ? da / 2 : 0); if (mid !== a) a += da; x += Math.cos(mid) * u * dt; y += Math.sin(mid) * u * dt; pts.push([x, y, a]); }
  return { pts, dt, T: dt * n };
}
