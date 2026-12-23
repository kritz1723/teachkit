// The physics behind the simulations. SI units, ideal textbook conditions. Pure, runnable under node --test.
const R = Math.PI / 180;

// thrown from height h at speed v, angle in degrees above level ground; no air resistance
export function projectile({ v, angle, h, g }) {
  const vx = v * Math.cos(angle * R), vy = v * Math.sin(angle * R), T = (vy + Math.sqrt(vy * vy + 2 * g * h)) / g;
  return { vx, vy, T, range: vx * T, top: h + (vy > 0 ? (vy * vy) / (2 * g) : 0), at: (t) => ({ x: vx * t, y: h + vy * t - (g * t * t) / 2, vx, vy: vy - g * t }) };
}

// Thin lens or mirror. f > 0 brings light together (convex lens, concave mirror). u, height > 0.
// Distances run along the light: v > 0 is a real image (beyond a lens, in front of a mirror).
export function image({ f, u, height }) {
  if (Math.abs(u - f) < 1e-9) return null;
  const v = (u * f) / (u - f), m = -v / u;
  return { v, m, height: m * height, real: v > 0, upright: m > 0 };
}
// Where the usual three rays meet the lens and the slope they leave with (rise per unit along the light)
export function rays({ f, u, height }) {
  const ys = [height, 0];
  if (Math.abs(u - f) > 1e-9) ys.push((-height * f) / (u - f)); // the one through (or towards) the focus
  return ys.map((y) => { const s = (y - height) / u; return { y, in: s, out: s - y / f }; });
}

const agm = (a, b) => { for (let i = 0; i < 20; i++) [a, b] = [(a + b) / 2, Math.sqrt(a * b)]; return a; };
export const pendulumT = ({ L, g, angle }) => (2 * Math.PI * Math.sqrt(L / g)) / agm(1, Math.cos((angle * R) / 2)); // exact, any size of swing
export const pendulumSmall = ({ L, g }) => 2 * Math.PI * Math.sqrt(L / g);
// angle (degrees) at time t, let go from rest
export function pendulum(p, t) {
  const T = pendulumT(p), k = p.g / p.L; t = ((t % T) + T) % T;
  if (t > T / 2) t = T - t; // the way back mirrors the way out
  const n = Math.max(1, Math.ceil(t / (T / 400))), h = t / n, acc = (q) => -k * Math.sin(q);
  let a = p.angle * R, w = 0;
  for (let i = 0; i < n; i++) {
    const a1 = w, w1 = acc(a), a2 = w + (h / 2) * w1, w2 = acc(a + (h / 2) * a1), a3 = w + (h / 2) * w2, w3 = acc(a + (h / 2) * a2), a4 = w + h * w3, w4 = acc(a + h * a3);
    a += (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4); w += (h / 6) * (w1 + 2 * w2 + 2 * w3 + w4);
  }
  return a / R;
}
export const springT = ({ m, k }) => 2 * Math.PI * Math.sqrt(m / k);
export const spring = (p, t) => p.A * Math.cos((2 * Math.PI * t) / springT(p));
export const wave = ({ A, L, f, dir = 1 }, x, t) => A * Math.sin(2 * Math.PI * (x / L - dir * f * t));

export const niceUp = (v) => { const p = 10 ** Math.floor(Math.log10(v)), m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 3 ? 3 : m <= 5 ? 5 : 10) * p; };
