// Turns an equation into lines to draw, and finds roots and crossings. Pure, runnable under node --test.
const fin = Number.isFinite;

// y = f(x) over [x0, x1] as separate runs of points: gaps where f has no value, no line across a jump.
export function sample(f, x0, x1, n, tall) {
  const runs = []; let run = [], px = null, py = NaN;
  const cut = () => { if (run.length > 1) runs.push(run); run = []; };
  const edge = (a, b, okA) => { for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (fin(f(m)) === okA) a = m; else b = m; } return okA ? a : b; };
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n, y = f(x);
    if (px != null) {
      if (fin(py) && !fin(y)) { const e = edge(px, x, true); if (e > px) run.push([e, f(e)]); cut(); } else if (!fin(py) && fin(y)) { const e = edge(px, x, false); if (e < x) run.push([e, f(e)]); } else if (fin(y) && Math.abs(y - py) > tall * 0.25) {
        // steep or a jump? close in on it: a jump stays as big however near you look
        let a = px, b = x, fa = py, fb = y, d = Math.abs(fb - fa);
        for (let k = 0; k < 30; k++) { const m = (a + b) / 2, fm = f(m); if (!fin(fm)) { a = b = m; break; } if (Math.abs(fm - fa) > Math.abs(fb - fm)) { b = m; fb = fm; } else { a = m; fa = fm; } }
        if (a === b || Math.abs(fb - fa) > d * 0.5) { if (a !== b) { run.push([a, fa]); cut(); run.push([b, fb]); } else cut(); }
      }
    }
    if (fin(y)) run.push([x, y]);
    px = x; py = y;
  }
  cut();
  return runs;
}

// Where f crosses or touches zero in [x0, x1].
export function zeros(f, x0, x1, n = 800, max = 40) {
  const out = [], step = (x1 - x0) / n, add = (x) => { if (Math.abs(x) < step * 1e-6) x = 0; if (!out.length || x - out[out.length - 1] > step * 0.01) out.push(x); };
  let big = 0, flat = 0; const ys = [];
  for (let i = 0; i <= n; i++) { const y = f(x0 + step * i); ys.push(y); if (fin(y)) { big = Math.max(big, Math.min(Math.abs(y), 1e6)); if (Math.abs(y) < 1e-12) flat++; } }
  if (flat > n / 10 || !big) return []; // the same curve, not a crossing
  for (let i = 1; i <= n && out.length < max; i++) {
    const a = x0 + step * (i - 1), b = a + step, ya = ys[i - 1], yb = ys[i];
    if (!fin(ya) || !fin(yb)) { if (yb === 0) add(b); continue; }
    if (ya === 0) { add(a); continue; }
    if (ya * yb < 0) {
      let p = a, q = b, yp = ya;
      for (let k = 0; k < 60; k++) { const m = (p + q) / 2, ym = f(m); if (!fin(ym)) { p = NaN; break; } if (yp * ym <= 0) q = m; else { p = m; yp = ym; } }
      const x = (p + q) / 2;
      if (fin(x) && Math.abs(f(x)) <= Math.max(Math.abs(ya), Math.abs(yb)) * 1e-3 + 1e-9) add(x); // not a jump such as 1/x
    } else if (i < n && fin(ys[i + 1]) && Math.abs(yb) <= Math.abs(ya) && Math.abs(yb) < Math.abs(ys[i + 1]) && ya * ys[i + 1] > 0) {
      let p = a, q = b + step; // touches without crossing, like x²
      for (let k = 0; k < 80; k++) { const m1 = p + (q - p) * 0.382, m2 = p + (q - p) * 0.618; if (Math.abs(f(m1)) < Math.abs(f(m2))) q = m2; else p = m1; }
      const x = (p + q) / 2;
      if (Math.abs(f(x)) < Math.max(Math.abs(ya), Math.abs(ys[i + 1])) * 1e-7 + 1e-12) add(x);
    }
  }
  if (ys[n] === 0) add(x1);
  return out;
}

// F(x, y) = 0 as short segments (marching squares)
export function contour(F, v, nx, ny) {
  const dx = (v.x1 - v.x0) / nx, dy = (v.y1 - v.y0) / ny, segs = [];
  // half a hair off the grid, so circles through whole numbers have no gaps
  const X = (i) => v.x0 + dx * (i + 1e-4), Y = (j) => v.y0 + dy * (j + 1.3e-4), rows = [];
  for (let j = 0; j <= ny; j++) { const r = new Float64Array(nx + 1); for (let i = 0; i <= nx; i++) r[i] = F(X(i), Y(j)); rows.push(r); }
  const root = (xa, ya, xb, yb, fa) => { let a = 0, b = 1; for (let k = 0; k < 12; k++) { const m = (a + b) / 2, fm = F(xa + (xb - xa) * m, ya + (yb - ya) * m); if (fa * fm <= 0) b = m; else a = m; } const t = (a + b) / 2; return [xa + (xb - xa) * t, ya + (yb - ya) * t]; };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = rows[j][i], b = rows[j][i + 1], c = rows[j + 1][i + 1], d = rows[j + 1][i];
    if (!(fin(a) && fin(b) && fin(c) && fin(d)) || (a > 0 === b > 0 && b > 0 === c > 0 && c > 0 === d > 0)) continue;
    const p = [];
    if (a > 0 !== b > 0) p.push(root(X(i), Y(j), X(i + 1), Y(j), a));
    if (b > 0 !== c > 0) p.push(root(X(i + 1), Y(j), X(i + 1), Y(j + 1), b));
    if (d > 0 !== c > 0) p.push(root(X(i), Y(j + 1), X(i + 1), Y(j + 1), d));
    if (a > 0 !== d > 0) p.push(root(X(i), Y(j), X(i), Y(j + 1), a));
    if (p.length >= 2) segs.push([p[0], p[1]]);
    if (p.length === 4) segs.push([p[2], p[3]]);
  }
  return segs;
}

// 1, 2 or 5 × a power of ten, about `count` steps across the span
export function niceStep(span, count) { const raw = span / count, p = 10 ** Math.floor(Math.log10(raw)), m = raw / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; }
export function degStep(span, count) { const raw = span / count; return raw >= 1 ? [1, 2, 5, 10, 15, 30, 45, 90, 180, 360, 720].find((s) => s >= raw * 0.8) || niceStep(span, count) : niceStep(span, count); }
export const show = (v, digits = 3) => { const r = +v.toFixed(digits); return String(r === 0 ? (Math.abs(v) > 1e-9 && digits < 6 ? +v.toPrecision(2) : 0) : Math.abs(r) >= 1e6 ? +v.toPrecision(4) : r).replace('-', '−'); };
