// 3D shapes, worked out from their box { x, y, w, h }. Each gives lists of points:
//   edge: the outline   lines: other edges in front   back: edges behind (drawn dashed)
//   faces: [[points, shade]] shade > 0 darker, < 0 lighter   round: shaded from side to side
const arc = (cx, cy, rx, ry, a, b, n = Math.max(8, Math.round(Math.abs(b - a) * 14))) => Array.from({ length: n + 1 }, (_, i) => { const t = a + ((b - a) * i) / n; return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)]; });
const PI = Math.PI, rim = (w, h) => Math.min(w * 0.17, h * 0.3); // half-height of a round end seen at a slant

const MAKE = {
  cuboid({ x, y, w, h }) {
    const d = Math.min(w, h) * 0.28, X = x + w, Y = y + h, a = [x, y + d], b = [X - d, y + d], c = [X - d, Y], e = [x, Y], a2 = [x + d, y], b2 = [X, y], c2 = [X, Y - d], e2 = [x + d, Y - d];
    return { edge: [a, a2, b2, c2, c, e], lines: [[a, b, c], [b, b2]], back: [[a2, e2, c2], [e2, e]], faces: [[[a, a2, b2, b], -0.35], [[b, b2, c2, c], 0.18]] };
  },
  cylinder({ x, y, w, h }) {
    const e = rim(w, h), m = x + w / 2, r = w / 2, t = y + e, b = y + h - e;
    return { edge: [...arc(m, t, r, e, PI, 2 * PI), ...arc(m, b, r, e, 0, PI)], lines: [arc(m, t, r, e, 0, PI)], back: [arc(m, b, r, e, PI, 2 * PI)], faces: [[arc(m, t, r, e, 0, 2 * PI), -0.35]], round: true };
  },
  cone({ x, y, w, h }) {
    const e = rim(w, h), m = x + w / 2, r = w / 2, b = y + h - e, t = Math.asin(-e / (h - e || 1)); // where the sides touch the base
    return { edge: [[m, y], ...arc(m, b, r, e, t, PI - t)], lines: [], back: [arc(m, b, r, e, PI - t, 2 * PI + t)], faces: [], round: true };
  },
  frustum({ x, y, w, h }) {
    const e = rim(w, h), m = x + w / 2, r = w / 2, k = 0.55, t = y + e * k, b = y + h - e;
    return { edge: [...arc(m, t, r * k, e * k, PI, 2 * PI), ...arc(m, b, r, e, 0, PI)], lines: [arc(m, t, r * k, e * k, 0, PI)], back: [arc(m, b, r, e, PI, 2 * PI)], faces: [[arc(m, t, r * k, e * k, 0, 2 * PI), -0.35]], round: true };
  },
  sphere({ x, y, w, h }) {
    const m = x + w / 2, c = y + h / 2, r = w / 2, e = h * 0.14;
    return { edge: arc(m, c, r, h / 2, 0, 2 * PI), lines: [arc(m, c, r, e, 0, PI)], back: [arc(m, c, r, e, PI, 2 * PI)], faces: [], round: true };
  },
  hemisphere({ x, y, w, h }) {
    const e = rim(w, h), m = x + w / 2, r = w / 2, b = y + h - e;
    return { edge: [...arc(m, b, r, h - e, PI, 2 * PI), ...arc(m, b, r, e, 0, PI)], lines: [], back: [arc(m, b, r, e, PI, 2 * PI)], faces: [], round: true };
  },
  pyramid({ x, y, w, h }) {
    const t = [x + w / 2, y], fl = [x, y + h], fr = [x + w * 0.72, y + h], br = [x + w, y + h * 0.76], bl = [x + w * 0.28, y + h * 0.76];
    return { edge: [t, br, fr, fl], lines: [[t, fr]], back: [[t, bl, fl], [bl, br]], faces: [[[t, br, fr], 0.18]] };
  },
  tetrahedron({ x, y, w, h }) {
    const t = [x + w * 0.48, y], l = [x, y + h * 0.8], f = [x + w * 0.6, y + h], r = [x + w, y + h * 0.72];
    return { edge: [t, r, f, l], lines: [[t, f]], back: [[l, r]], faces: [[[t, r, f], 0.18]] };
  },
  prism({ x, y, w, h }) {
    const dx = w * 0.35, d = Math.min(h * 0.25, dx * 0.6), f = w - dx, l = [x, y + h], r = [x + f, y + h], t = [x + f / 2, y + d], go = ([a, b]) => [a + dx, b - d];
    return { edge: [l, t, go(t), go(r), r], lines: [[t, r]], back: [[l, go(l), go(r)], [go(l), go(t)]], faces: [[[t, go(t), go(r), r], 0.18]] };
  },
};
const NAMES = { cuboid: 'Cube or box', cylinder: 'Cylinder', cone: 'Cone', sphere: 'Sphere', hemisphere: 'Half sphere', frustum: 'Cone with its top cut off', pyramid: 'Pyramid', tetrahedron: 'Triangular pyramid', prism: 'Triangular prism' };
export const isSolid = (o) => Object.hasOwn(MAKE, o.kind);
export const solid = (o) => MAKE[o.kind](o);

const d = (p, shut) => 'M' + p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L') + (shut ? 'z' : '');
export const SOLID_KINDS = Object.entries(NAMES).map(([id, label]) => {
  const flat = id === 'hemisphere' ? { y: 6, h: 12 } : { y: 3, h: 18 }, s = solid({ kind: id, x: 3, w: 18, ...flat });
  return { id, label, group: '3D', icon: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d(s.edge, true)}${s.lines.map((l) => d(l)).join('')}" style="fill:currentColor;fill-opacity:.12"/></svg>` };
});
