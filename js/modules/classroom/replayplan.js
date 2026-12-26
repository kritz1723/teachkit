// Replay timing: when each object of a page appears. Pure, runs under node --test.
// Objects are kept in the order they were added, so the page itself is the record.
export const SPEEDS = [0.25, 0.5, 1, 2, 4, 8], DRAW_SPEEDS = [0.1, 0.25, 0.5, 0.75, 1, 2, 4];
const INK = 700, GAP = 0.12, STEP = 0.5; // ink speed (board units a second), pause between things, time for anything not drawn by pen

export function inkLength(p) { let l = 0; for (let i = 3; i < p.length; i += 3) l += Math.hypot(p[i] - p[i - 3], p[i + 1] - p[i - 2]); return l; }

export function planOf(objects) {
  const steps = []; let t = 0;
  for (const o of objects) {
    const ink = o.type === 'stroke', d = ink ? Math.min(2.5, Math.max(0.12, inkLength(o.pts) / INK)) : STEP;
    steps.push({ id: o.id, ink, at: t, d }); t += d + GAP;
  }
  return { steps, total: t };
}
// a long page starts faster, so a replay takes about a minute
export const speedFor = (total) => SPEEDS.find((s) => s >= 1 && total / s <= 60) || SPEEDS.at(-1);

// The first part (0..1) of a stroke by length, ending exactly there.
export function partOf(p, f) {
  if (f >= 1 || p.length <= 3) return p;
  const want = inkLength(p) * Math.max(0, f), out = p.slice(0, 3); let l = 0;
  for (let i = 3; i < p.length; i += 3) {
    const d = Math.hypot(p[i] - p[i - 3], p[i + 1] - p[i - 2]);
    if (l + d >= want) { const k = d ? (want - l) / d : 0; for (let j = 0; j < 3; j++) out.push(p[i - 3 + j] + (p[i + j] - p[i - 3 + j]) * k); return out; }
    l += d; out.push(p[i], p[i + 1], p[i + 2]);
  }
  return out;
}
// how many steps have started at time t
export const startedAt = (steps, t) => { let n = 0; while (n < steps.length && steps[n].at <= t) n++; return n; };
export const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
