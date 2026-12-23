// Map shapes: reading TopoJSON and flattening the globe. Pure, runnable under node --test.
const R = Math.PI / 180;
// -> [{ name, polys: [[ring, hole, ...], ...] }], rings of [lon, lat]
export function readTopo(t) {
  const [kx, ky] = t.transform.scale, [tx, ty] = t.transform.translate;
  const arcs = t.arcs.map((a) => { let x = 0, y = 0; return a.map(([p, q]) => [(x += p) * kx + tx, (y += q) * ky + ty]); });
  const ring = (l) => { const out = []; for (const i of l) { const a = i < 0 ? [...arcs[~i]].reverse() : arcs[i]; out.push(...(out.length ? a.slice(1) : a)); } return out; };
  return t.objects.countries.geometries.filter((g) => g.arcs?.length).map((g) => ({ name: g.properties.name, polys: (g.type === 'Polygon' ? [g.arcs] : g.arcs).map((p) => p.map(ring)) }));
}
// Equal Earth, for the whole world
export function equalEarth(lon, lat) {
  const M = Math.sqrt(3) / 2, q = Math.asin(M * Math.sin(lat * R)), q2 = q * q, q6 = q2 ** 3;
  return [(lon * R * Math.cos(q)) / (M * (1.340264 - 3 * 0.081106 * q2 + q6 * (7 * 0.000893 + 9 * 0.003796 * q2))), -q * (1.340264 - 0.081106 * q2 + q6 * (0.000893 + 0.003796 * q2))];
}
// Lambert equal-area round a point, for one region; null for the far side of the globe
export function around(lon0, lat0) {
  const s0 = Math.sin(lat0 * R), c0 = Math.cos(lat0 * R);
  return (lon, lat) => { const l = (lon - lon0) * R, s = Math.sin(lat * R), c = Math.cos(lat * R), d = s0 * s + c0 * c * Math.cos(l); if (d < -0.75) return null; const k = Math.sqrt(2 / (1 + d)); return [k * c * Math.sin(l), -k * (c0 * s - s0 * c * Math.cos(l))]; };
}
// no jumps at the date line: longitudes run on past 180; a ring round the pole is closed along the edge of the map
export function unwrap(ring) {
  const out = []; let add = 0, last = null;
  for (const [x, y] of ring) { if (last !== null) { if (x - last > 180) add -= 360; else if (last - x > 180) add += 360; } last = x; out.push([x + add, y]); }
  const a = out[0], b = out[out.length - 1]; if (Math.abs(b[0] - a[0]) > 180) { const pole = a[1] < 0 ? -90 : 90; out.push([b[0], pole], [a[0], pole]); }
  return out;
}
export const area = (r) => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += (r[j][0] - r[i][0]) * (r[j][1] + r[i][1]); return Math.abs(s / 2); };
const inRing = (r, x, y) => { let k = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) k = !k; return k; };
const far = (r, x, y) => { let m = 1e18; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[j], dx = r[i][0] - a, dy = r[i][1] - b, t = Math.min(1, Math.max(0, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1))); m = Math.min(m, (a + t * dx - x) ** 2 + (b + t * dy - y) ** 2); } return m; };
// a good place for a name: well inside the shape, and inside the window
export function middle(r, win) {
  const xs = r.map((p) => p[0]), ys = r.map((p) => p[1]), x0 = Math.max(Math.min(...xs), win[0]), x1 = Math.min(Math.max(...xs), win[2]), y0 = Math.max(Math.min(...ys), win[1]), y1 = Math.min(Math.max(...ys), win[3]);
  if (x1 <= x0 || y1 <= y0) return null; let best = null, top = 0;
  for (let i = 1; i < 14; i++) for (let j = 1; j < 14; j++) { const x = x0 + ((x1 - x0) * i) / 14, y = y0 + ((y1 - y0) * j) / 14; if (!inRing(r, x, y)) continue; const d = Math.min(far(r, x, y), (x - win[0]) ** 2, (win[2] - x) ** 2, (y - win[1]) ** 2, (win[3] - y) ** 2); if (d > top) { top = d; best = [x, y]; } }
  return best && { at: best, w: x1 - x0 };
}
