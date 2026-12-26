// Draw anything on the board line by line. A type's own render() runs as usual, but through a stand-in
// for the canvas context that lets the first `n` paints through (a line, a fill, a word), draws part `f`
// of the next one, and leaves out the rest. So every type can be drawn step by step without knowing it.
import { readColor } from '../../core/ink.js';
const TAU = Math.PI * 2;
const PATH = ['moveTo', 'lineTo', 'closePath', 'rect', 'roundRect', 'arc', 'arcTo', 'ellipse', 'quadraticCurveTo', 'bezierCurveTo'];
const PAINT = new Set(['stroke', 'fill', 'fillRect', 'strokeRect', 'fillText', 'strokeText', 'drawImage']);

// ---- paths as plain lines: [[x, y, x, y, ...], ...] ----
export function flatten(calls) {
  const subs = []; let s = null, x = 0, y = 0;
  const to = (a, b) => { if (!s) subs.push(s = [a, b]); else s.push(a, b); x = a; y = b; }, move = (a, b) => { subs.push(s = [a, b]); x = a; y = b; };
  const curve = (at, n) => { for (let i = 1; i <= n; i++) to(...at(i / n)); };
  const ell = (cx, cy, rx, ry, rot, a0, a1, ccw) => {
    let d = a1 - a0;
    if (!ccw) d = d >= TAU ? TAU : ((d % TAU) + TAU) % TAU; else d = -d >= TAU ? -TAU : -(((-d % TAU) + TAU) % TAU);
    const c = Math.cos(rot), q = Math.sin(rot), at = (k) => { const a = a0 + d * k, u = rx * Math.cos(a), v = ry * Math.sin(a); return [cx + u * c - v * q, cy + u * q + v * c]; };
    to(...at(0)); curve(at, Math.max(2, Math.ceil((Math.abs(d) / TAU) * 40)));
  };
  const F = {
    moveTo: move, lineTo: to,
    closePath: () => { if (s) { const [a, b] = s; to(a, b); s = null; x = a; y = b; } },
    rect: (a, b, w, h) => { move(a, b); to(a + w, b); to(a + w, b + h); to(a, b + h); to(a, b); s = null; },
    roundRect: (a, b, w, h) => F.rect(a, b, w, h),
    arc: (cx, cy, r, a0, a1, ccw) => ell(cx, cy, r, r, 0, a0, a1, ccw),
    ellipse: (cx, cy, rx, ry, rot, a0, a1, ccw) => ell(cx, cy, rx, ry, rot, a0, a1, ccw),
    arcTo: (a, b, c, d) => { to(a, b); void c; void d; },
    quadraticCurveTo: (a, b, c, d) => { const p = x, q = y; if (!s) move(p, q); curve((k) => { const m = 1 - k; return [m * m * p + 2 * m * k * a + k * k * c, m * m * q + 2 * m * k * b + k * k * d]; }, 14); },
    bezierCurveTo: (a, b, c, d, e, g) => { const p = x, q = y; if (!s) move(p, q); curve((k) => { const m = 1 - k; return [m ** 3 * p + 3 * m * m * k * a + 3 * m * k * k * c + k ** 3 * e, m ** 3 * q + 3 * m * m * k * b + 3 * m * k * k * d + k ** 3 * g]; }, 18); },
  };
  for (const [k, a] of calls) F[k](...a);
  return subs.filter((q) => q.length > 2);
}
export const lengthOf = (subs) => { let l = 0; for (const s of subs) for (let i = 2; i < s.length; i += 2) l += Math.hypot(s[i] - s[i - 2], s[i + 1] - s[i - 1]); return l; };
export function firstPart(subs, f) {
  let left = lengthOf(subs) * f; const out = [];
  for (const s of subs) {
    if (left <= 0) break;
    const q = [s[0], s[1]]; out.push(q);
    for (let i = 2; i < s.length && left > 0; i += 2) {
      const d = Math.hypot(s[i] - s[i - 2], s[i + 1] - s[i - 1]), k = d > left ? left / d : 1;
      q.push(s[i - 2] + (s[i] - s[i - 2]) * k, s[i - 1] + (s[i + 1] - s[i - 1]) * k); left -= d;
    }
  }
  return out;
}
const mul = (m, x, y) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f];
const through = (subs, m) => subs.map((s) => { const o = []; for (let i = 0; i < s.length; i += 2) o.push(...mul(m, s[i], s[i + 1])); return o; });

// Shapes built as a Path2D while fn runs remember how they were made, so they can be drawn in part too.
function remembering(fn) {
  const Real = globalThis.Path2D;
  class Noted extends Real { constructor(p) { super(p); this.calls = p === undefined ? [] : null; } addPath(...a) { this.calls = null; super.addPath(...a); } }
  for (const k of PATH) Noted.prototype[k] = function (...a) { this.calls?.push([k, a]); return Real.prototype[k].apply(this, a); };
  globalThis.Path2D = Noted;
  try { return fn(); } finally { globalThis.Path2D = Real; }
}

// ops: a list to fill in (then nothing is painted), or null to paint. pairs: fills whose outline comes next.
function standIn(ctx, { n = 0, f = 0, ops = null, pairs }) {
  let i = 0, path = [], shape = {}; // path: the lines so far in canvas pixels; shape: which path this is
  const note = () => ops || i === n; // only the path about to be drawn has to be worked out
  let run = [], runM = null;
  const same = (a, b) => a.a === b.a && a.b === b.b && a.c === b.c && a.d === b.d && a.e === b.e && a.f === b.f;
  const flush = () => { if (run.length) path.push(...through(flatten(run), runM)); run = []; };
  const lines = (p) => { if (p) return p.calls ? through(flatten(p.calls), ctx.getTransform()) : null; flush(); return path; };
  const pale = (a, paint) => { if (a <= 0) return; const g = ctx.globalAlpha; ctx.globalAlpha = g * Math.min(1, a); paint(); ctx.globalAlpha = g; };
  const trace = (subs) => {
    const m = ctx.getTransform().inverse(); ctx.beginPath();
    for (const s of through(subs, m)) { ctx.moveTo(s[0], s[1]); for (let j = 2; j < s.length; j += 2) ctx.lineTo(s[j], s[j + 1]); }
    ctx.stroke();
  };
  const word = (k, [t, x, y, max]) => {
    const all = [...String(t)], w = ctx.measureText(t).width, part = all.slice(0, Math.ceil(all.length * f)).join('');
    if (max !== undefined && w > max) { pale(f, () => ctx[k](t, x, y, max)); return; }
    const al = ctx.textAlign, left = al === 'center' ? x - w / 2 : al === 'right' || al === 'end' ? x - w : x;
    ctx.textAlign = 'left'; ctx[k](part, left, y); ctx.textAlign = al;
  };
  const paint = (k, a) => {
    const at = i++, p = (k === 'stroke' || k === 'fill') && typeof a[0] === 'object' ? a[0] : null;
    if (ops) {
      const rect = k === 'fillRect' || k === 'strokeRect', subs = rect ? through(flatten([['rect', a]]), ctx.getTransform()) : k === 'stroke' || k === 'fill' ? lines(p) : null;
      const m = ctx.getTransform(); let q = subs?.[0] && [subs[0][0], subs[0][1]];
      if (!q && (k === 'fillText' || k === 'strokeText')) q = mul(m, a[1], a[2]);
      ops.push({ k, len: subs ? lengthOf(subs) : 0, chars: /Text/.test(k) ? String(a[0]).trim().length : 0, look: `${/stroke/.test(k) ? ctx.strokeStyle : ctx.fillStyle}`, at: q, on: rect || !(k === 'stroke' || k === 'fill') ? null : p || shape });
      return;
    }
    const real = () => ctx[k](...a);
    if (pairs?.has(at)) { pale(at + 1 < n ? 1 : at + 1 === n ? (f - 0.6) / 0.4 : 0, real); return; } // colour comes in once the outline is round
    if (at < n || (at === n && f >= 1)) { real(); return; }
    if (at > n || f <= 0) return;
    if (k === 'stroke' || k === 'strokeRect') { const s = k === 'stroke' ? lines(p) : through(flatten([['rect', a]]), ctx.getTransform()); if (s) trace(firstPart(s, f)); else pale(f, real); } else if (/Text/.test(k)) word(k, a); else pale(f, real);
  };
  const made = {};
  for (const k of PAINT) made[k] = (...a) => paint(k, a);
  for (const k of PATH) made[k] = (...a) => { if (note()) { const m = ctx.getTransform(); if (runM && run.length && !same(m, runM)) flush(); runM = m; run.push([k, a]); } return ctx[k](...a); };
  made.beginPath = () => { path = []; run = []; shape = {}; ctx.beginPath(); };
  return new Proxy(ctx, {
    get(c, k) { if (made[k]) return made[k]; const v = c[k]; return typeof v === 'function' ? (made[k] = v.bind(c)) : v; },
    set(c, k, v) { c[k] = v; return true; },
  });
}

// ---- timing ----
const SPEED = 420, LONGEST = 60, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const faint = (look) => { const c = readColor(look); return !!c && Math.min(c[0], c[1], c[2]) > 195; }; // grid and table lines: nobody needs to watch those
const timeOf = (o) => (o.k === 'stroke' || o.k === 'strokeRect' ? (o.len < 1 ? 0 : clamp(o.len / SPEED, 0.05, 1.6) * (faint(o.look) ? 0.2 : 1)) : o.chars ? clamp(o.chars * 0.035, 0.12, 1) : /Text/.test(o.k) ? 0 : o.k === 'drawImage' ? 0.6 : o.len < 60 ? 0.05 : 0.18);
// ops -> { d: seconds, ends: [when each paint is finished], pairs, stops: [when each step is finished] }
export function timing(ops) {
  const pairs = new Set(), t = ops.map(timeOf), ends = [], stops = [];
  ops.forEach((o, i) => { const b = ops[i + 1]; if (o.k === 'fill' && b?.k === 'stroke' && o.on && o.on === b.on) { pairs.add(i); t[i] = 0; } });
  const sum = t.reduce((a, b) => a + b, 0), k = sum > LONGEST ? LONGEST / sum : 1;
  let at = 0, from = 0;
  ops.forEach((o, i) => {
    at += t[i] * k; ends.push(at);
    // a step ends where the drawing moves on: another colour or another place, once there is enough to talk about
    const b = ops[i + 1], far = b?.at && o.at && Math.hypot(b.at[0] - o.at[0], b.at[1] - o.at[1]) > 60, long = at - from;
    if (b && !pairs.has(i) && ((long >= 0.9 && (b.look !== o.look || far)) || long >= 2.6)) { stops.push(at); from = at; }
  });
  if (stops.length && at - from < 0.35) stops.pop(); // no crumb at the end
  return { d: Math.max(0.05, at), ends, pairs, stops: [...stops, Math.max(0.05, at)] };
}

// How to draw one object. Returns timing plus draw(ctx, seconds since it began).
let pad;
export function sketch(o, type, app) {
  pad ||= document.createElement('canvas').getContext('2d');
  const ops = []; let cache;
  pad.save(); pad.setTransform(1, 0, 0, 1, 0, 0);
  try { remembering(() => { cache = type.prepare(o, app); type.render(standIn(pad, { ops }), o, cache, app); }); } finally { pad.restore(); }
  const plan = timing(ops);
  return {
    ...plan,
    draw(ctx, s) {
      let n = 0; while (n < ops.length && plan.ends[n] <= s) n++;
      const from = n ? plan.ends[n - 1] : 0, f = n < ops.length ? (s - from) / (plan.ends[n] - from || 1) : 1;
      remembering(() => type.render(standIn(ctx, { n, f, pairs: plan.pairs }), o, cache, app));
    },
  };
}
