// An ideal gas, worked slowly (reversibly). Pure. Volumes in litres and pressures in kPa, so p x V is in joules.
// W is the work done BY the gas, so dU = Q - W.
export const R = 8.314;
export const GASES = { mono: ['One-atom gas (helium, argon)', 1.5], di: ['Two-atom gas (air, nitrogen)', 2.5] }; // Cv / R
export const cvOf = (gas) => GASES[gas][1] * R, gammaOf = (gas) => 1 + 1 / GASES[gas][1];
export const energy = (T, gas, n = 1) => n * cvOf(gas) * T;
export const pressure = (T, V, n = 1) => (n * R * T) / V;

// One process from (T1, V1), a part s of the way (0 to 1) to volume V2 (or temperature T2 for a fixed volume).
export function along(kind, { T1, V1, V2, T2, gas, n = 1 }, s) {
  const V = kind === 'volume' ? V1 : V1 + (V2 - V1) * s, cv = n * cvOf(gas);
  const T = kind === 'volume' ? T1 + (T2 - T1) * s : kind === 'pressure' ? (T1 * V) / V1 : kind === 'adiabatic' ? T1 * (V1 / V) ** (gammaOf(gas) - 1) : T1;
  const dU = cv * (T - T1), W = kind === 'volume' ? 0 : kind === 'pressure' ? pressure(T1, V1, n) * (V - V1) : kind === 'adiabatic' ? -dU : n * R * T1 * Math.log(V / V1);
  return { V, T, p: pressure(T, V, n), W, dU, Q: kind === 'adiabatic' ? 0 : dU + W };
}

// Heat Q at a fixed volume, then work W with no heat: where the gas is after s of the two steps (0 to 2).
export function heatThenWork({ T1, V1, Q, W, gas }, s) {
  const cv = cvOf(gas), q = Q * Math.min(1, s), w = W * Math.max(0, s - 1), Ta = T1 + q / cv, T = Ta - w / cv;
  return { q, w, T, V: V1 * (Ta / T) ** GASES[gas][1], U: cv * T };
}

// Carnot's engine: 1 hot expansion, 2 cooling expansion, 3 cold compression, 4 warming compression.
export function carnot({ Th, Tc, r, V1 = 10, gas = 'mono' }) {
  const k = (Th / Tc) ** GASES[gas][1], V = [V1, V1 * r, V1 * r * k, V1 * k, V1], T = [Th, Th, Tc, Tc, Th], kinds = ['isothermal', 'adiabatic', 'isothermal', 'adiabatic'];
  const leg = (i, s) => along(kinds[i], { T1: T[i], V1: V[i], V2: V[i + 1], gas }, s), all = kinds.map((_, i) => leg(i, 1));
  const Qh = all[0].Q, Qc = -all[2].Q, net = Qh - Qc;
  // totals since the start of the cycle; u from 0 to 4
  const forward = (u) => {
    const i = Math.min(3, Math.floor(u)), q = leg(i, u - i), sum = (f) => all.slice(0, i).reduce((a, x) => a + f(x), 0) + f(q);
    return { i, V: q.V, T: q.T, p: q.p, W: sum((x) => x.W), dU: sum((x) => x.dU), hot: i === 0 ? q.Q : Qh, cold: i < 2 ? 0 : i === 2 ? -q.Q : Qc }; // hot: taken from the hot store; cold: given to the cold store
  };
  const at = (u, back) => {
    if (!back) return forward(u);
    const f = forward(4 - u), i = Math.max(0, Math.ceil(4 - u) - 1); // the same path the other way: every flow turns round
    return { ...f, i, W: f.W - net, dU: f.dU, hot: f.hot - Qh, cold: f.cold - Qc };
  };
  return { V, T, leg, at, Qh, Qc, net, eff: 1 - Tc / Th };
}
