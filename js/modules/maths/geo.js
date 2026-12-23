// Plane geometry for the maths simulations. Pure, runnable under node --test. Points are [x, y].
const D = 180 / Math.PI;
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
export function angleAt(v, a, b) { const c = Math.acos(Math.min(1, Math.max(-1, ((a[0] - v[0]) * (b[0] - v[0]) + (a[1] - v[1]) * (b[1] - v[1])) / (dist(v, a) * dist(v, b) || 1)))); return c * D; }
export function foot(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1); return [a[0] + t * dx, a[1] + t * dy]; }
// where the lines a-b and c-d cross, or null
export function meet(a, b, c, d) { const p = (a[0] - b[0]) * (c[1] - d[1]) - (a[1] - b[1]) * (c[0] - d[0]); if (Math.abs(p) < 1e-9) return null; const q = a[0] * b[1] - a[1] * b[0], r = c[0] * d[1] - c[1] * d[0]; return [(q * (c[0] - d[0]) - (a[0] - b[0]) * r) / p, (q * (c[1] - d[1]) - (a[1] - b[1]) * r) / p]; }
// where two circles cross: [upper on the sheet, lower], or null
export function circles(a, r, b, s) { const d = dist(a, b); if (!d || d > r + s || d < Math.abs(r - s)) return null; const k = (r * r - s * s + d * d) / (2 * d), h = Math.sqrt(Math.max(0, r * r - k * k)), ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d, x = a[0] + k * ux, y = a[1] + k * uy; return [[x + h * uy, y - h * ux], [x - h * uy, y + h * ux]].sort((p, q) => p[1] - q[1]); }
// whole-number angles that still add up to 180
export function wholeAngles(l) { const f = l.map(Math.floor), left = Math.round(l.reduce((a, b) => a + b, 0)) - f.reduce((a, b) => a + b, 0); l.map((v, i) => [v - f[i], i]).sort((a, b) => b[0] - a[0]).slice(0, left).forEach(([, i]) => f[i]++); return f; }
export function triangle(A, B, C) {
  const a = dist(B, C), b = dist(A, C), c = dist(A, B), area = Math.abs((B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1])) / 2, P = a + b + c;
  const angles = [angleAt(A, B, C), angleAt(B, A, C), angleAt(C, A, B)], flat = area < 1;
  const G = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3], I = [(a * A[0] + b * B[0] + c * C[0]) / P, (a * A[1] + b * B[1] + c * C[1]) / P];
  const H = flat ? null : meet(A, foot(A, B, C), B, foot(B, A, C)) || A, perp = (p, q) => { const m = mid(p, q); return [m, [m[0] - (q[1] - p[1]), m[1] + (q[0] - p[0])]]; };
  // a right angle makes one height a point: use the right-angled corner itself
  const right = angles.findIndex((v) => Math.abs(v - 90) < 1e-6), h = right >= 0 ? [A, B, C][right] : H, O = flat ? null : meet(...perp(A, B), ...perp(B, C));
  return { sides: [a, b, c], angles, area, flat, G, I, r: (2 * area) / P, H: h, O, R: O && dist(O, A) };
}
export const triangleName = (t) => { const s = [...t.sides].sort((a, b) => a - b), eq = (p, q) => Math.abs(p - q) < 0.012 * s[2], big = Math.max(...t.angles); return `${eq(s[0], s[2]) ? 'Equilateral' : eq(s[0], s[1]) || eq(s[1], s[2]) ? 'Isosceles' : 'Scalene'}, ${Math.abs(big - 90) < 0.5 ? 'right-angled' : big > 90 ? 'one obtuse angle' : 'all angles acute'}`; };

// ---- compass and straightedge ----  each step: { say, arcs: [[centre, radius, from, to]], lines: [[p, q, style]], dots: [[p, name]] } (angles in radians)
const dirOf = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
const near = (c, r, p, s = 0.38) => { const g = dirOf(c, p); return [c, r, g - s, g + s]; }; // a short arc round where it matters
const along = (a, b, over = 0) => { const d = dist(a, b) || 1, u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; return [[a[0] - u[0] * over, a[1] - u[1] * over], [b[0] + u[0] * over, b[1] + u[1] * over]]; };
export const BUILDS = {
  perp: ['Perpendicular bisector', 2, ([A, B]) => { const r = dist(A, B) * 0.62, [P, Q] = circles(A, r, B, r), M = mid(A, B); return { base: [[A, B]], steps: [
    { say: 'Open the compass to more than half of AB. Draw arcs from A.', arcs: [near(A, r, P), near(A, r, Q)] }, { say: 'Keep the same opening. Draw arcs from B.', arcs: [near(B, r, P), near(B, r, Q)], dots: [[P, 'P'], [Q, 'Q']] }, { say: 'Join P and Q. This line cuts AB in half at a right angle.', lines: [[...along(P, Q, 20), 'new']], dots: [[M, 'M']], right: [M, B, Q] }] }; }],
  half: ['Bisect an angle', 3, ([A, B, C]) => { const r = Math.min(dist(A, B), dist(A, C)) * 0.6, a = dirOf(A, B), b = dirOf(A, C), D1 = [A[0] + r * Math.cos(a), A[1] + r * Math.sin(a)], E = [A[0] + r * Math.cos(b), A[1] + r * Math.sin(b)], s = Math.max(r * 0.8, dist(D1, E) * 0.65), two = circles(D1, s, E, s) || [D1, E], F = dist(two[0], A) > dist(two[1], A) ? two[0] : two[1]; return { base: [[A, B], [A, C]], steps: [
    { say: 'From A, draw an arc that cuts both arms.', arcs: [near(A, r, D1, 0.2), near(A, r, E, 0.2)], dots: [[D1, 'D'], [E, 'E']] }, { say: 'From D, draw an arc inside the angle.', arcs: [near(D1, s, F)] }, { say: 'Same opening from E, to cross it at F.', arcs: [near(E, s, F)], dots: [[F, 'F']] }, { say: 'Join A and F. The two angles are equal.', lines: [[A, along(A, F, 40)[1], 'new']], same: [A, B, C, F] }] }; }],
  drop: ['Perpendicular from a point', 3, ([A, B, C]) => { const M = foot(C, A, B), h = dist(C, M), r = Math.max(h * 1.3, h + 14), w = Math.sqrt(r * r - h * h), g = dirOf(A, B), E1 = [M[0] - w * Math.cos(g), M[1] - w * Math.sin(g)], E2 = [M[0] + w * Math.cos(g), M[1] + w * Math.sin(g)], s = w * 1.35, two = circles(E1, s, E2, s) || [M, M], F = dist(two[0], C) > dist(two[1], C) ? two[0] : two[1]; return { base: [along(A, B, 400)], steps: [
    { say: 'From C, draw an arc that cuts the line twice.', arcs: [near(C, r, E1, 0.22), near(C, r, E2, 0.22)], dots: [[E1, 'D'], [E2, 'E']] }, { say: 'From D, draw an arc on the other side of the line.', arcs: [near(E1, s, F)] }, { say: 'Same opening from E, to cross it at F.', arcs: [near(E2, s, F)], dots: [[F, 'F']] }, { say: 'Join C and F. It meets the line at a right angle.', lines: [[C, F, 'new']], dots: [[M, 'M']], right: [M, B, F] }] }; }],
  sixty: ['60° and equilateral triangle', 2, ([A, B]) => { const r = dist(A, B), C = circles(A, r, B, r)[0]; return { base: [[A, B]], steps: [
    { say: 'Open the compass to AB. Draw an arc from A.', arcs: [near(A, r, C)] }, { say: 'Same opening: draw an arc from B to cross it at C.', arcs: [near(B, r, C)], dots: [[C, 'C']] }, { say: 'Join them up. All sides are equal, so every angle is 60°.', lines: [[A, C, 'new'], [B, C, 'new']], sixty: [A, B, C] }] }; }],
  para: ['Parallel line through a point', 3, ([A, B, C]) => { const r = dist(A, B), s = dist(A, C), E = [B[0] + C[0] - A[0], B[1] + C[1] - A[1]]; return { base: [along(A, B, 400)], steps: [
    { say: 'Open the compass to AB. Draw an arc from C.', arcs: [near(C, r, E)] }, { say: 'Open it to AC. Draw an arc from B to cross it at D.', arcs: [near(B, s, E)], dots: [[E, 'D']] }, { say: 'Join C and D. ABDC is a parallelogram, so CD is parallel to AB.', lines: [[...along(C, E, 400), 'new'], [A, C, 'faint'], [B, E, 'faint']] }] }; }],
};
