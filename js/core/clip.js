// Copying board objects: fresh ids, and the text form that travels through the system clipboard.
// Pure, runnable under node --test.
import { uuid, FORMAT_VERSION } from './scene.js';

export const CLIP_KIND = 'chalklab-clip';

// New ids everywhere, also where one object names another (wires, connectors) and for groups
export function freshIds(objs) {
  let s = JSON.stringify(objs);
  const ids = new Set(objs.map((o) => o.id)); for (const o of objs) if (o.group) ids.add(o.group);
  for (const id of ids) s = s.replaceAll(JSON.stringify(id), JSON.stringify(uuid()));
  return JSON.parse(s);
}
export const clipText = (clip) => JSON.stringify({ kind: CLIP_KIND, v: FORMAT_VERSION, ...clip });
export function readClip(text) {
  if (typeof text !== 'string' || !text.startsWith(`{"kind":"${CLIP_KIND}"`)) return null;
  let d; try { d = JSON.parse(text); } catch { return null; }
  if (d.v > FORMAT_VERSION || !Array.isArray(d.objs)) return null;
  const objs = d.objs.filter((o) => o && typeof o === 'object' && typeof o.type === 'string' && o.id), assets = {};
  for (const [k, a] of Object.entries(d.assets || {})) if (/^data:image\//.test(a?.data || '')) assets[k] = a;
  return objs.length ? { key: d.key, v: d.v, objs, assets } : null;
}

// Things picked by a loop drawn round them: most of the thing has to be inside.
export function insidePoly(poly, x, y) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
export function samplePoints(o, b) {
  const pts = [];
  if (o.type === 'stroke' && Array.isArray(o.pts)) {
    const n = o.pts.length / 3, step = Math.max(1, Math.floor(n / 40));
    for (let i = 0; i < n; i += step) pts.push([o.pts[3 * i], o.pts[3 * i + 1]]);
    return pts;
  }
  for (const u of [0.1, 0.5, 0.9]) for (const v of [0.1, 0.5, 0.9]) pts.push([b.x0 + (b.x1 - b.x0) * u, b.y0 + (b.y1 - b.y0) * v]);
  return pts;
}
export function inLoop(poly, o, b) {
  const p = samplePoints(o, b);
  return p.filter(([x, y]) => insidePoly(poly, x, y)).length >= p.length * 0.6;
}

// ---- lining things up ----
// units: [{ ids, b }] (a group counts as one) -> Map(id -> [dx, dy])
export function lineUp(units, how) {
  const out = new Map(), put = (u, dx, dy) => { for (const id of u.ids) if (dx || dy) out.set(id, [dx, dy]); };
  const x0 = Math.min(...units.map((u) => u.b.x0)), x1 = Math.max(...units.map((u) => u.b.x1)), y0 = Math.min(...units.map((u) => u.b.y0)), y1 = Math.max(...units.map((u) => u.b.y1));
  if (how === 'spreadx' || how === 'spready') { // equal gaps between the first and the last
    const [a, z] = how === 'spreadx' ? ['x0', 'x1'] : ['y0', 'y1'], l = [...units].sort((p, q) => p.b[a] + p.b[z] - q.b[a] - q.b[z]);
    const gap = ((a === 'x0' ? x1 - x0 : y1 - y0) - l.reduce((t, u) => t + u.b[z] - u.b[a], 0)) / (l.length - 1);
    let at = a === 'x0' ? x0 : y0;
    for (const u of l) { const d = at - u.b[a]; put(u, a === 'x0' ? d : 0, a === 'x0' ? 0 : d); at += u.b[z] - u.b[a] + gap; }
    return out;
  }
  for (const u of units) {
    const b = u.b;
    if (how === 'left') put(u, x0 - b.x0, 0);
    if (how === 'right') put(u, x1 - b.x1, 0);
    if (how === 'centre') put(u, (x0 + x1 - b.x0 - b.x1) / 2, 0);
    if (how === 'top') put(u, 0, y0 - b.y0);
    if (how === 'bottom') put(u, 0, y1 - b.y1);
    if (how === 'middle') put(u, 0, (y0 + y1 - b.y0 - b.y1) / 2);
  }
  return out;
}
