// Drawing molecules. 'mol' type { x, y, s, atoms, bonds, look: 'letters' | 'balls', color }.
// Atom positions are measured from (x, y), times s.
import { FONT } from '../../core/editor.js';
import { distToSeg } from '../../core/geom.js';
import { uuid } from '../../core/scene.js';
import { turn } from '../../core/xform.js';
import { BOND, over, warning, formula, fillH, stripH, removeAtoms, join, READY } from './mol.js';
import { molarMass, pretty } from './formula.js';

const BALL = { H: '#f4f5f7', C: '#4a4f57', N: '#3a6fe0', O: '#e0393e', F: '#7ccf5a', Cl: '#3fae49', Br: '#a5432a', I: '#7b3fa0', S: '#f0c419', P: '#ef8a2b' }, DARK = ['C', 'N', 'O', 'Br', 'I', 'Cl'];
const W = (o, a) => [o.x + a[1] * o.s, o.y + a[2] * o.s], radius = (e) => (e === 'H' ? 11 : 15);
const pick = (m) => ({ atoms: m.atoms, bonds: m.bonds });

export function drawMol(ctx, o, bad = []) {
  const balls = o.look === 'balls', s = o.s;
  ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = balls ? '#7b828d' : o.color; ctx.lineWidth = (balls ? 5 : 2.6) * s;
  for (const [i, j, n] of o.bonds) {
    const [ax, ay] = W(o, o.atoms[i]), [bx, by] = W(o, o.atoms[j]), L = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / L, uy = (by - ay) / L, cut = (e) => (balls ? 0 : (e.length > 1 ? 14 : 11.5) * s);
    const a = cut(o.atoms[i][0]), b = L - cut(o.atoms[j][0]), gap = (balls ? 7 : 5.5) * s;
    if (b <= a) continue;
    for (let q = 0; q < n; q++) { const d = (q - (n - 1) / 2) * gap; ctx.beginPath(); ctx.moveTo(ax + ux * a - uy * d, ay + uy * a + ux * d); ctx.lineTo(ax + ux * b - uy * d, ay + uy * b + ux * d); ctx.stroke(); }
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  o.atoms.forEach((a, i) => {
    const [x, y] = W(o, a), e = a[0];
    if (balls) { ctx.beginPath(); ctx.arc(x, y, radius(e) * s, 0, Math.PI * 2); ctx.fillStyle = BALL[e] || '#b9c0ca'; ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 1.3 * s; ctx.stroke(); }
    ctx.fillStyle = balls ? (DARK.includes(e) ? '#fff' : '#1d1d1f') : o.color; ctx.font = `600 ${(balls ? 14 : 20) * s}px ${FONT}`; ctx.fillText(e, x, y + s);
    if (bad.includes(i)) { ctx.beginPath(); ctx.arc(x, y, 19 * s, 0, Math.PI * 2); ctx.strokeStyle = '#d62828'; ctx.lineWidth = 2.4 * s; ctx.setLineDash([5 * s, 4 * s]); ctx.stroke(); ctx.setLineDash([]); }
  });
  ctx.restore();
}
export const molType = {
  tapPick: true,
  prepare(o) {
    const p = o.atoms.map((a) => W(o, a)), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), g = 20 * o.s;
    return { bad: over(o), bounds: { x0: Math.min(...xs) - g, y0: Math.min(...ys) - g, x1: Math.max(...xs) + g, y1: Math.max(...ys) + g } };
  },
  render: (ctx, o, c, app) => drawMol(ctx, o, app.printing ? [] : c.bad),
  hitTest(o, x, y, r) { return !!(atomAt(o, x, y, r + 14 * o.s) >= 0 || bondAt(o, x, y, r + 5) >= 0); },
  translate: (o, dx, dy) => ({ x: o.x + dx, y: o.y + dy }),
  scale: (o, f, _, ax, ay) => ({ x: ax + (o.x - ax) * f, y: ay + (o.y - ay) * f, s: +(o.s * f).toFixed(4) }),
  rotate(o, ang, cx, cy) { const [x, y] = turn(o.x, o.y, cx, cy, ang); return { x, y, atoms: o.atoms.map(([e, a, b]) => { const [p, q] = turn(a, b, 0, 0, ang); return [e, +p.toFixed(2), +q.toFixed(2)]; }) }; },
  controls(o) {
    let f = '', mass = ''; try { f = formula(o); mass = `${molarMass(f).total.toFixed(2)} g/mol`; } catch { /* unusual atom */ }
    return { title: 'Molecule', rows: [
      { type: 'html', k: 'f', html: `<b style="font-size:20px;color:#1d1d1f">${pretty(f)}</b> &nbsp; ${mass}${warning(o) ? `<br><span style="color:#b3261e">${warning(o)}</span>` : ''}` },
      { type: 'select', k: 'look', label: 'Shown as', value: o.look, options: [['letters', 'Letters and lines'], ['balls', 'Balls and sticks']] },
      { type: 'acts', k: 'h', list: [['fill', 'Fill in hydrogens'], ['strip', 'Take them away']] }, { type: 'acts', k: 'd', list: [['draw', 'Change atoms and bonds']] }] };
  },
  control: (o, k, v) => (k === 'look' ? { look: v } : null),
  action(o, act, app) {
    if (act === 'draw') { app.setTool('molecule'); return; }
    const m = act === 'fill' ? fillH(o) : stripH(o);
    if (m.atoms.length === o.atoms.length) app.toast(act === 'fill' ? 'Every atom already has its bonds.' : 'There are no hydrogens to take away.'); else app.updateObjects([{ id: o.id, patch: pick(m) }]);
  },
  edit: (o, app) => app.setTool('molecule'),
};
function atomAt(o, x, y, r) { let best = -1, bd = r; o.atoms.forEach((a, i) => { const [p, q] = W(o, a), d = Math.hypot(p - x, q - y); if (d <= bd) { bd = d; best = i; } }); return best; }
const bondAt = (o, x, y, r) => o.bonds.findIndex(([i, j]) => distToSeg(x, y, ...W(o, o.atoms[i]), ...W(o, o.atoms[j])) <= r);

const letter = (t) => `<svg viewBox="0 0 24 24" aria-hidden="true"><text x="12" y="17" text-anchor="middle" font-size="15" font-weight="700" fill="currentColor" stroke="none">${t}</text></svg>`;
export class MolTool {
  constructor(app, def) {
    Object.assign(this, def); this.app = app; this.cursor = 'crosshair'; this.inToolbar = false;
    this.kinds = [...['C', 'H', 'O', 'N', 'S', 'Cl', 'F', 'Br', 'P'].map((e) => ({ id: e, label: e, icon: letter(e) })), { id: 'del', label: 'Remove an atom or bond', icon: def.eraser }];
  }
  options() { return { kinds: this.kinds, hint: 'Drag from an atom to add one, onto an atom to join. Tap a bond: single, double, triple.' }; }
  get el() { return this.app.style.molecule.kind; }
  mols() { return this.app.page.objects.filter((o) => o.type === 'mol' && !this.app.hidden.has(o.id)).reverse(); }
  find(pt) { const z = this.app.view.v.zoom; for (const o of this.mols()) { const i = atomAt(o, pt.x, pt.y, Math.max(17 * o.s, 14 / z)); if (i >= 0) return { o, i }; } return null; }
  begin(pt) { this.a = this.b = pt; this.from = this.find(pt); }
  add(l) {
    this.b = l[l.length - 1] || this.b; const { a, b } = this, z = this.app.view.v.zoom;
    this.moved = this.moved || Math.hypot(a.x - b.x, a.y - b.y) > 9 / z;
    if (!this.moved || this.el === 'del') return;
    const g = this.goal();
    this.app.setLive((ctx) => { ctx.save(); ctx.globalAlpha = 0.65; ctx.strokeStyle = '#1f5bd8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(...g.p); ctx.lineTo(...g.q); ctx.stroke(); if (g.hit) { ctx.beginPath(); ctx.arc(...g.q, 18 * g.s, 0, Math.PI * 2); ctx.stroke(); } else { ctx.fillStyle = '#1f5bd8'; ctx.font = `600 ${20 * g.s}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(this.el, g.q[0] + (g.q[0] - g.p[0]) * 0.28, g.q[1] + (g.q[1] - g.p[1]) * 0.28); } ctx.restore(); });
  }
  goal() { // where a drag would put the other end: an atom, or one bond away at a multiple of 30 degrees
    const { from, a, b } = this, s = from?.o.s || 1, p = from ? W(from.o, from.o.atoms[from.i]) : [a.x, a.y], hit = this.find(b);
    if (hit && !(from && hit.o === from.o && hit.i === from.i)) return { p, q: W(hit.o, hit.o.atoms[hit.i]), hit, s };
    const st = Math.PI / 6, an = Math.round(Math.atan2(b.y - p[1], b.x - p[0]) / st) * st;
    return { p, q: [p[0] + BOND * s * Math.cos(an), p[1] + BOND * s * Math.sin(an)], s };
  }
  set(o, m) { const a = this.app; if (!m.atoms.length) a.deleteObjects([o.id]); else { a.updateObjects([{ id: o.id, patch: pick(m) }]); const w = warning(a.byId(o.id)); if (w && w !== this.said) a.toast(w, 4500); this.said = w; } }
  end() {
    const { from, a: pt, moved, el } = this, app = this.app, g = moved && el !== 'del' ? this.goal() : null;
    app.setLive(null); this.moved = false; this.from = null;
    if (el === 'del') {
      if (from) this.set(from.o, removeAtoms(from.o, new Set([from.i])));
      else { const o = this.mols().find((q) => bondAt(q, pt.x, pt.y, 9 / app.view.v.zoom) >= 0); if (o) { const k = bondAt(o, pt.x, pt.y, 9 / app.view.v.zoom); this.set(o, { atoms: o.atoms, bonds: o.bonds.filter((_, i) => i !== k) }); } }
      return;
    }
    if (!g) {
      if (from) { if (from.o.atoms[from.i][0] !== el) this.set(from.o, { atoms: from.o.atoms.map((q, i) => (i === from.i ? [el, q[1], q[2]] : q)), bonds: from.o.bonds }); return; }
      const o = this.mols().find((q) => bondAt(q, pt.x, pt.y, 9 / app.view.v.zoom) >= 0);
      if (o) { const [i, j] = o.bonds[bondAt(o, pt.x, pt.y, 9 / app.view.v.zoom)]; this.set(o, join(o, i, j)); return; }
      this.make({ atoms: [[el, 0, 0]], bonds: [] }, pt.x, pt.y); return;
    }
    const local = (o, [x, y]) => [+((x - o.x) / o.s).toFixed(2), +((y - o.y) / o.s).toFixed(2)];
    if (from && g.hit?.o === from.o) this.set(from.o, join(from.o, from.i, g.hit.i));
    else if (from && g.hit) { // two molecules become one
      const A = from.o, B = g.hit.o, n = A.atoms.length, atoms = [...A.atoms, ...B.atoms.map((q) => [q[0], ...local(A, W(B, q))])], bonds = [...A.bonds, ...B.bonds.map(([i, j, k]) => [i + n, j + n, k]), [from.i, g.hit.i + n, 1]], page = app.page.id;
      app.exec({ op: 'batch', cmds: [{ op: 'update', page, id: A.id, before: structuredClone(pick(A)), after: { atoms, bonds } }, { op: 'remove', page, obj: structuredClone(B), index: app.page.objects.indexOf(B) }] });
    } else if (from) this.set(from.o, { atoms: [...from.o.atoms, [el, ...local(from.o, g.q)]], bonds: [...from.o.bonds, [from.i, from.o.atoms.length, 1]] });
    else if (g.hit) this.set(g.hit.o, { atoms: [...g.hit.o.atoms, [el, ...local(g.hit.o, g.p)]], bonds: [...g.hit.o.bonds, [g.hit.i, g.hit.o.atoms.length, 1]] });
    else this.make({ atoms: [[el, 0, 0], [el, +(g.q[0] - g.p[0]).toFixed(2), +(g.q[1] - g.p[1]).toFixed(2)]], bonds: [[0, 1, 1]] }, ...g.p);
  }
  make(m, x, y) { const a = this.app; a.exec({ op: 'add', page: a.page.id, obj: { id: uuid(), type: 'mol', x, y, s: 1, ...m, look: 'letters', color: a.style.pen.color } }); }
  cancel() { this.moved = false; this.from = null; this.app.setLive(null); }
}

export function installMolecules(app, eraser) {
  app.registerType('mol', molType);
  app.style.molecule = { kind: 'C' };
  app.registerTool(new MolTool(app, { id: 'molecule', kit: 'chemistry', label: 'Draw a molecule', icon: letter('C'), eraser }));
  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7.500 4.300v8.700L12 20.500 4.500 16V7.300zM8 9v6"/></svg>';
  app.inserts.push({ id: 'molecule', group: 'Molecules', kit: 'chemistry', label: 'Draw a molecule', hint: 'Join atoms with single, double and triple bonds', icon: ICON, run: () => app.setTool('molecule') });
  for (const [id, [label, build]] of Object.entries(READY)) {
    let pic;
    const obj = () => ({ type: 'mol', x: 0, y: 0, s: 1, ...build(), look: 'letters', color: '#1d1d1f' });
    app.inserts.push({ id: 'mol:' + id, group: 'Molecules', kit: 'chemistry', label, make: obj, get icon() {
      if (pic) return pic;
      const o = obj(), b = molType.prepare(o).bounds, S = 2, cv = document.createElement('canvas'), k = Math.min(52 / (b.x1 - b.x0), 34 / (b.y1 - b.y0)); cv.width = 52 * S; cv.height = 34 * S;
      const c = cv.getContext('2d'); c.scale(S * k, S * k); c.translate((52 / k - b.x1 - b.x0) / 2, (34 / k - b.y1 - b.y0) / 2); drawMol(c, { ...o, look: 'balls' });
      return pic = `<img src="${cv.toDataURL()}" width="52" height="34" alt="">`;
    }, run: () => app.place(obj()) });
  }
}
