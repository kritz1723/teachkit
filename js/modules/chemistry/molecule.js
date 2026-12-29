// Drawing molecules. 'mol' type { x, y, s, atoms, bonds, look: 'letters' | 'balls' | 'lines' | 'groups', color }.
// Atom positions are measured from (x, y), times s (groups are drawn further apart, so the letters fit).
import { FONT } from '../../core/editor.js';
import { distToSeg } from '../../core/geom.js';
import { uuid } from '../../core/scene.js';
import { turn } from '../../core/xform.js';
import { BOND, over, warning, formula, fillH, stripH, removeAtoms, join, READY, near, missing, sign } from './mol.js';
import { build, roomy } from './organic.js';
import { molarMass, pretty } from './formula.js';

const BALL = { H: '#f4f5f7', C: '#4a4f57', N: '#3a6fe0', O: '#e0393e', F: '#7ccf5a', Cl: '#3fae49', Br: '#a5432a', I: '#7b3fa0', S: '#f0c419', P: '#ef8a2b' }, DARK = ['C', 'N', 'O', 'Br', 'I', 'Cl'];
const sc = (o) => o.s * (o.look === 'groups' ? 1.5 : 1), W = (o, a) => [o.x + a[1] * sc(o), o.y + a[2] * sc(o)], radius = (e) => (e === 'H' ? 11 : 15);
const pick = (m) => ({ atoms: m.atoms, bonds: m.bonds });

// lines: carbons are the corners, their hydrogens are not drawn. groups: CH3, CH2, OH as one label.
function drawShort(ctx, o, bad) {
  const s = o.s, lines = o.look === 'lines', H = o.atoms.map(() => 0), hide = new Set();
  o.atoms.forEach(([e], i) => { if (e === 'H') { const j = near(o, i)[0]; if (j !== undefined && o.atoms[j][0] !== 'H') { hide.add(i); H[j]++; } } else H[i] += missing(o, i); });
  const kin = o.atoms.map((_, i) => near(o, i).filter((j) => !hide.has(j))), named = o.atoms.map(([e, , , q], i) => !hide.has(i) && !(lines && e === 'C' && !q && kin[i].length)), P = o.atoms.map((a) => W(o, a));
  ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = ctx.fillStyle = o.color; ctx.lineWidth = 2.6 * s;
  for (const [i, j, k] of o.bonds) {
    if (hide.has(i) || hide.has(j)) continue;
    const [ax, ay] = P[i], [bx, by] = P[j], L = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / L, uy = (by - ay) / L, cut = (q) => (named[q] ? (o.atoms[q][0].length > 1 ? 15 : 12.5) * s : 0), a = cut(i), b = L - cut(j), gap = 6.5 * s;
    if (b <= a) continue;
    const bar = (d, p = a, q = b) => { ctx.beginPath(); ctx.moveTo(ax + ux * p - uy * d, ay + uy * p + ux * d); ctx.lineTo(ax + ux * q - uy * d, ay + uy * q + ux * d); ctx.stroke(); };
    // a double bond inside a chain or ring: the second line on the crowded side, a little shorter
    const by1 = [...kin[i].filter((q) => q !== j), ...kin[j].filter((q) => q !== i)], lean = by1.reduce((t, q) => t + Math.sign(-uy * (P[q][0] - ax) + ux * (P[q][1] - ay)), 0);
    if (k === 2 && kin[i].length > 1 && kin[j].length > 1) { const d = lean < 0 ? -1 : 1; bar(0); bar(d * gap, Math.max(a, 7 * s), Math.min(b, L - 7 * s)); } else for (let q = 0; q < k; q++) bar((q - (k - 1) / 2) * gap);
  }
  ctx.textBaseline = 'middle';
  o.atoms.forEach(([e, , , q], i) => {
    const [x, y] = P[i];
    if (named[i]) {
      const f = (z) => { ctx.font = `600 ${z * s}px ${FONT}`; }, near1 = kin[i].map((j) => [(P[j][0] - x) / s, (P[j][1] - y) / s]), rt = near1.some((v) => v[0] > 12), lt = near1.some((v) => v[0] < -12);
      f(20); ctx.textAlign = 'center'; ctx.fillText(e, x, y + s); const half = ctx.measureText(e).width / 2; let end = x + half;
      if (H[i]) {
        const wH = ctx.measureText('H').width; f(13); const num = H[i] > 1 ? String(H[i]) : '', wn = num ? ctx.measureText(num).width : 0; ctx.textAlign = 'left';
        let hx, hy = y; if (rt && lt) { hx = x - wH / 2; const post = near1.find((v) => Math.abs(v[0]) < 12); hy = y + ((post ? post[1] : near1.reduce((t, v) => t + v[1], 0)) > 0 ? -21 : 21) * s; } else if (rt) hx = x - half - wH - wn - s; else { hx = x + half; end = hx + wH + wn; }
        f(20); ctx.fillText('H', hx, hy + s); f(13); if (num) ctx.fillText(num, hx + wH, hy + 7 * s);
      }
      if (q && H[i]) { f(15); ctx.textAlign = 'left'; ctx.fillText(sign(q), end + s, y - 9 * s); } else if (q) charge(ctx, q, x, y, 17, s, near1);
    }
    if (bad.includes(i)) ring(ctx, x, y, s);
  });
  ctx.restore();
}
// a charge sign goes in the emptiest corner, top right when that is free
function charge(ctx, q, x, y, r, s, bonds) {
  let best = -9, at = 0; for (const d of [-40, -140, 0, 180, -90, 40, 140, 90]) { const a = (d * Math.PI) / 180, g = Math.min(1.2, ...bonds.map(([u, v]) => { const t = Math.abs(Math.atan2(v, u) - a) % (2 * Math.PI); return Math.min(t, 2 * Math.PI - t); })); if (g > best + 0.15) { best = g; at = a; } }
  ctx.font = `600 ${15 * s}px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(sign(q), x + r * s * Math.cos(at), y + r * s * Math.sin(at));
}
function ring(ctx, x, y, s) { ctx.beginPath(); ctx.arc(x, y, 19 * s, 0, Math.PI * 2); ctx.strokeStyle = '#d62828'; ctx.lineWidth = 2.4 * s; ctx.setLineDash([5 * s, 4 * s]); ctx.stroke(); ctx.setLineDash([]); }
export function drawMol(ctx, o, bad = []) {
  if (o.look === 'lines' || o.look === 'groups') return drawShort(ctx, o, bad);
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
    if (a[3]) { ctx.fillStyle = balls ? '#1d1d1f' : o.color; charge(ctx, a[3], x, y, balls ? 24 : 17, s, near(o, i).map((j) => [o.atoms[j][1] - a[1], o.atoms[j][2] - a[2]])); }
    if (bad.includes(i)) ring(ctx, x, y, s);
  });
  ctx.restore();
}
export const molType = {
  tapPick: true,
  prepare(o) {
    const p = o.atoms.map((a) => W(o, a)), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), g = (o.look === 'lines' || o.look === 'groups' ? 36 : 20) * o.s;
    return { bad: over(o), bounds: { x0: Math.min(...xs) - g, y0: Math.min(...ys) - g, x1: Math.max(...xs) + g, y1: Math.max(...ys) + g } };
  },
  render: (ctx, o, c, app) => drawMol(ctx, o, app.printing ? [] : c.bad),
  hitTest(o, x, y, r) { return !!(atomAt(o, x, y, r + 14 * o.s) >= 0 || bondAt(o, x, y, r + 5) >= 0); },
  translate: (o, dx, dy) => ({ x: o.x + dx, y: o.y + dy }),
  scale: (o, f, _, ax, ay) => ({ x: ax + (o.x - ax) * f, y: ay + (o.y - ay) * f, s: +(o.s * f).toFixed(4) }),
  rotate(o, ang, cx, cy) { const [x, y] = turn(o.x, o.y, cx, cy, ang); return { x, y, atoms: o.atoms.map(([e, a, b, ...c]) => { const [p, q] = turn(a, b, 0, 0, ang); return [e, +p.toFixed(2), +q.toFixed(2), ...c]; }) }; },
  controls(o) {
    const all = fillH(o), short = o.look === 'lines' || o.look === 'groups', left = all.atoms.length - o.atoms.length, bare = !short && left > 0;
    let f = '', mass = '', more = ''; try { f = formula(short ? all : o); mass = `${molarMass(f).total.toFixed(2)} g/mol`; if (bare) more = `<br>${left} hydrogen${left > 1 ? 's are' : ' is'} not drawn. With ${left > 1 ? 'them' : 'it'}: <b>${pretty(formula(all))}</b>, ${molarMass(formula(all)).total.toFixed(2)} g/mol`; } catch { /* unusual atom */ }
    return { title: 'Molecule', rows: [
      { type: 'html', k: 'f', html: `<b style="font-size:20px;color:#1d1d1f">${pretty(f)}</b> &nbsp; ${mass}${more}${warning(o) ? `<br><span style="color:#b3261e">${warning(o)}</span>` : ''}` },
      { type: 'select', k: 'look', label: 'Shown as', value: o.look, options: [['letters', 'Every atom as a letter'], ['groups', 'Groups: CH₃, CH₂, OH'], ['lines', 'Lines only (skeletal)'], ['balls', 'Balls and sticks']] },
      ...(short ? [] : [{ type: 'acts', k: 'h', list: [['fill', 'Fill in hydrogens'], ['strip', 'Take them away']] }]), { type: 'acts', k: 'd', list: [['draw', 'Change atoms and bonds']] }] };
  },
  control: (o, k, v) => (k === 'look' ? { look: v, s: +((sc(o) / (v === 'groups' ? 1.5 : 1)).toFixed(4)) } : null), // stays the same size on the board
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
    this.kinds = [...['C', 'H', 'O', 'N', 'S', 'Cl', 'F', 'Br', 'P'].map((e) => ({ id: e, label: e, icon: letter(e) })), { id: '+', label: 'More positive: makes an ion', icon: letter('+') }, { id: '-', label: 'More negative: makes an ion', icon: letter('−') }, { id: 'del', label: 'Remove an atom or bond', icon: def.eraser }];
  }
  options() { return { kinds: this.kinds, hint: 'Drag from an atom to add one, onto an atom to join. Tap a bond: single, double, triple. For an ion, tap an atom with + or −.' }; }
  get el() { return this.app.style.molecule.kind; }
  get adds() { return !['del', '+', '-'].includes(this.el); }
  mols() { return this.app.page.objects.filter((o) => o.type === 'mol' && !this.app.hidden.has(o.id)).reverse(); }
  find(pt) { const z = this.app.view.v.zoom; for (const o of this.mols()) { const i = atomAt(o, pt.x, pt.y, Math.max(17 * o.s, 14 / z)); if (i >= 0) return { o, i }; } return null; }
  begin(pt) { this.a = this.b = pt; this.from = this.find(pt); }
  add(l) {
    this.b = l[l.length - 1] || this.b; const { a, b } = this, z = this.app.view.v.zoom;
    this.moved = this.moved || Math.hypot(a.x - b.x, a.y - b.y) > 9 / z;
    if (!this.moved || !this.adds) return;
    const g = this.goal();
    this.app.setLive((ctx) => { ctx.save(); ctx.globalAlpha = 0.65; ctx.strokeStyle = '#1f5bd8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(...g.p); ctx.lineTo(...g.q); ctx.stroke(); if (g.hit) { ctx.beginPath(); ctx.arc(...g.q, 18 * g.s, 0, Math.PI * 2); ctx.stroke(); } else { ctx.fillStyle = '#1f5bd8'; ctx.font = `600 ${20 * g.s}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(this.el, g.q[0] + (g.q[0] - g.p[0]) * 0.28, g.q[1] + (g.q[1] - g.p[1]) * 0.28); } ctx.restore(); });
  }
  goal() { // where a drag would put the other end: an atom, or one bond away at a multiple of 30 degrees
    const { from, a, b } = this, s = from ? sc(from.o) : 1, p = from ? W(from.o, from.o.atoms[from.i]) : [a.x, a.y], hit = this.find(b);
    if (hit && !(from && hit.o === from.o && hit.i === from.i)) return { p, q: W(hit.o, hit.o.atoms[hit.i]), hit, s };
    const st = Math.PI / 6, an = Math.round(Math.atan2(b.y - p[1], b.x - p[0]) / st) * st;
    return { p, q: [p[0] + BOND * s * Math.cos(an), p[1] + BOND * s * Math.sin(an)], s };
  }
  set(o, m) { const a = this.app; if (!m.atoms.length) a.deleteObjects([o.id]); else { a.updateObjects([{ id: o.id, patch: pick(m) }]); const w = warning(a.byId(o.id)); if (w && w !== this.said) a.toast(w, 4500); this.said = w; } }
  end() {
    const { from, a: pt, moved, el } = this, app = this.app, g = moved && this.adds ? this.goal() : null;
    app.setLive(null); this.moved = false; this.from = null;
    if (el === '+' || el === '-') {
      if (!from) { app.toast('Tap an atom to change its charge.'); return; }
      this.set(from.o, { atoms: from.o.atoms.map((a, i) => { if (i !== from.i) return a; const q = Math.max(-4, Math.min(4, (a[3] || 0) + (el === '+' ? 1 : -1))); return q ? [a[0], a[1], a[2], q] : a.slice(0, 3); }), bonds: from.o.bonds }); return;
    }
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
    const local = (o, [x, y]) => [+((x - o.x) / sc(o)).toFixed(2), +((y - o.y) / sc(o)).toFixed(2)];
    if (from && g.hit?.o === from.o) this.set(from.o, join(from.o, from.i, g.hit.i));
    else if (from && g.hit) { // two molecules become one
      const A = from.o, B = g.hit.o, n = A.atoms.length, atoms = [...A.atoms, ...B.atoms.map((q) => [q[0], ...local(A, W(B, q)), ...q.slice(3)])], bonds = [...A.bonds, ...B.bonds.map(([i, j, k]) => [i + n, j + n, k]), [from.i, g.hit.i + n, 1]], page = app.page.id;
      app.exec({ op: 'batch', cmds: [{ op: 'update', page, id: A.id, before: structuredClone(pick(A)), after: { atoms, bonds } }, { op: 'remove', page, obj: structuredClone(B), index: app.page.objects.indexOf(B) }] });
    } else if (from) this.set(from.o, { atoms: [...from.o.atoms, [el, ...local(from.o, g.q)]], bonds: [...from.o.bonds, [from.i, from.o.atoms.length, 1]] });
    else if (g.hit) this.set(g.hit.o, { atoms: [...g.hit.o.atoms, [el, ...local(g.hit.o, g.p)]], bonds: [...g.hit.o.bonds, [g.hit.i, g.hit.o.atoms.length, 1]] });
    else this.make({ atoms: [[el, 0, 0], [el, +(g.q[0] - g.p[0]).toFixed(2), +(g.q[1] - g.p[1]).toFixed(2)]], bonds: [[0, 1, 1]] }, ...g.p);
  }
  make(m, x, y) { const a = this.app; a.exec({ op: 'add', page: a.page.id, obj: { id: uuid(), type: 'mol', x, y, s: 1, ...m, look: 'letters', color: a.style.pen.color } }); }
  cancel() { this.moved = false; this.from = null; this.app.setLive(null); }
}

// Type a name, see the structure, put it on the board.
const TRY = ['butan-2-ol', '2-methylpropane', 'cis-but-2-ene', 'ethyl ethanoate', 'propanone', '4-nitrophenol', 'aspirin'];
export function openName(app) {
  const el = document.createElement('div'); el.className = 'fb-back';
  el.innerHTML = `<div class="fb chem" role="dialog" aria-modal="true" aria-labelledby="or-h"><h2 id="or-h">Structure from a name</h2><p class="fb-sub">Chains, rings, double and triple bonds, alcohols, acids, esters, amines and more. Common names such as acetone work too.</p>
    <input type="text" id="or-in" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Name" placeholder="butan-2-ol">
    <div class="or-try">${TRY.map((t) => `<button type="button" class="act" data-t="${t}">${t}</button>`).join('')}</div>
    <canvas id="or-pic" role="img" aria-label="The structure"></canvas><p class="fb-sub" id="or-f" aria-live="polite"></p><p class="err" id="or-err" role="alert"></p>
    <label class="row"><span>Shown as</span><select id="or-look"><option value="lines">Lines only (skeletal)</option><option value="groups">Groups: CH₃, CH₂, OH</option><option value="letters">Every atom</option></select></label>
    <label class="row"><span>Write its name below</span><input type="checkbox" id="or-n" checked></label>
    <label class="row"><span>Cover the name<small>So the class can name it first</small></span><input type="checkbox" id="or-c"></label>
    <div class="fb-row"><button class="act" data-x>Cancel</button><button class="act primary" id="or-go" disabled>Put on board</button></div></div>`;
  document.body.appendChild(el);
  const $ = (id) => el.querySelector('#' + id), cv = $('or-pic'), S = 2; let o = null;
  $('or-look').value = app.style.molecule.look || 'lines';
  const run = () => {
    const t = $('or-in').value.trim(), look = $('or-look').value, box = cv.getBoundingClientRect(), w = box.width || 380, h = box.height || 170, c = cv.getContext('2d'); o = null; cv.width = w * S; cv.height = h * S; $('or-err').textContent = $('or-f').textContent = '';
    if (t) try {
      const { note, ...m } = build(t); o = { type: 'mol', x: 0, y: 0, s: 1, ...(look === 'letters' ? fillH(roomy(m)) : m), look, color: '#1d1d1f' };
      const b = molType.prepare(o).bounds, k = Math.min(1, (w - 12) / (b.x1 - b.x0), (h - 8) / (b.y1 - b.y0)); c.scale(S * k, S * k); c.translate((w / k - b.x1 - b.x0) / 2, (h / k - b.y1 - b.y0) / 2); drawMol(c, o);
      const f = formula(fillH(m)); $('or-f').textContent = `${pretty(f)}, ${molarMass(f).total.toFixed(2)} g/mol${note ? `. ${note}` : ''}`;
    } catch (e) { o = null; $('or-err').textContent = e.message; }
    $('or-go').disabled = !o;
  };
  const go = () => {
    run(); if (!o) { $('or-in').focus(); return; }
    const name = $('or-in').value.trim(), withName = $('or-n').checked, cover = withName && $('or-c').checked; app.style.molecule.look = o.look; el.remove();
    const b = molType.prepare(o).bounds, v = app.view.visible(), vw = v.x1 - v.x0, vh = v.y1 - v.y0, big = Math.min(1.6, (vw * 0.7) / (b.x1 - b.x0), (vh * 0.6) / (b.y1 - b.y0)), cx = (v.x0 + v.x1) / 2, cy = (v.y0 + v.y1) / 2 - (withName ? 24 : 0);
    Object.assign(o, { id: uuid(), s: +big.toFixed(3), color: app.style.pen.color }); o.x = cx - ((b.x0 + b.x1) / 2) * big; o.y = cy - ((b.y0 + b.y1) / 2) * big;
    const objs = [o], y = cy + ((b.y1 - b.y0) / 2) * big + 10;
    if (withName) { const c = document.createElement('canvas').getContext('2d'); c.font = `28px ${FONT}`; const w = c.measureText(name).width; objs.push({ id: uuid(), type: 'text', x: cx - w / 2, y, text: name, size: 28, color: app.style.pen.color }); if (cover) objs.push({ id: uuid(), type: 'cover', x: cx - w / 2 - 12, y: y - 6, w: Math.ceil(w) + 24, h: 48, color: app.style.cover?.color || '#d9dee6' }); }
    app.exec({ op: 'batch', cmds: objs.map((obj) => ({ op: 'add', page: app.page.id, obj })) }); app.setTool('select'); app.select(objs.map((q) => q.id));
  };
  el.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') el.remove(); });
  el.addEventListener('click', (e) => { const t = e.target.closest('[data-t]'); if (t) { $('or-in').value = t.dataset.t; run(); } if (e.target === el || e.target.closest('[data-x]')) el.remove(); });
  $('or-in').addEventListener('input', run); $('or-look').addEventListener('change', run); $('or-in').addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); }); $('or-go').addEventListener('click', go);
  $('or-in').focus();
}

export function installMolecules(app, eraser) {
  app.registerType('mol', molType);
  app.style.molecule = { kind: 'C' };
  app.registerTool(new MolTool(app, { id: 'molecule', kit: 'chemistry', label: 'Draw a molecule', icon: letter('C'), eraser }));
  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7.500 4.300v8.700L12 20.500 4.500 16V7.300zM8 9v6"/></svg>';
  app.inserts.push({ id: 'molecule', group: 'Molecules', kit: 'chemistry', label: 'Draw a molecule', hint: 'Join atoms with single, double and triple bonds', icon: ICON, run: () => app.setTool('molecule') });
  app.inserts.push({ id: 'organic', group: 'Organic chemistry', kit: 'chemistry', label: 'Structure from a name', hint: 'Type butan-2-ol or ethyl ethanoate and get the structure', icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 14l5-4 5 4 5-4 3 2.500M4.700 13.600l3-2.400"/><path d="M4 20h16"/></svg>', run: () => openName(app) });
  for (const [id, [label, build, look = 'letters']] of Object.entries(READY)) {
    let pic;
    const obj = () => ({ type: 'mol', x: 0, y: 0, s: 1, ...build(), look, color: '#1d1d1f' });
    app.inserts.push({ id: 'mol:' + id, group: 'Molecules', kit: 'chemistry', label, make: obj, get icon() {
      if (pic) return pic;
      const o = obj(), b = molType.prepare(o).bounds, S = 2, cv = document.createElement('canvas'), k = Math.min(52 / (b.x1 - b.x0), 34 / (b.y1 - b.y0)); cv.width = 52 * S; cv.height = 34 * S;
      const c = cv.getContext('2d'); c.scale(S * k, S * k); c.translate((52 / k - b.x1 - b.x0) / 2, (34 / k - b.y1 - b.y0) / 2); drawMol(c, look === 'lines' ? o : { ...o, look: 'balls' });
      return pic = `<img src="${cv.toDataURL()}" width="52" height="34" alt="">`;
    }, run: () => app.place(obj()) });
  }
}
