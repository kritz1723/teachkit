// Maths on the simulation sheet: triangles, constructions, circle theorems, charts, chance.
import { INK, SOFT, BLUE, RED, GREEN, ORANGE, n, line, text, dot, grip } from '../sims/draw.js';
import { niceStep } from '../graphs/curves.js';
import { triangle, triangleName, wholeAngles, dist, mid, foot, BUILDS } from './geo.js';
import { readData, summary, bins, bestFit, CHANCE, roll } from './stats.js';
const range = (k, label, min, max, step, unit = '') => ({ type: 'range', k, label, min, max, step, unit }), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), TAU = Math.PI * 2, R = Math.PI / 180;
const VIOLET = '#7b3fe4', put = (x, y, b = 296) => [clamp(Math.round(x), 16, 544), clamp(Math.round(y), 16, b)];
function wedge(c, v, a, b, r, color, square) { // the angle at v between a and b, the smaller way round
  let s = Math.atan2(a[1] - v[1], a[0] - v[0]), e = Math.atan2(b[1] - v[1], b[0] - v[0]), d = ((e - s) % TAU + TAU) % TAU; if (d > Math.PI) { s = e; d = TAU - d; }
  if (square) { const q = r * 0.6, p = (g, k = 1) => [q * k * Math.cos(g), q * k * Math.sin(g)], [x1, y1] = p(s), [x2, y2] = p(s + d); line(c, [[v[0] + x1, v[1] + y1], [v[0] + x1 + x2, v[1] + y1 + y2], [v[0] + x2, v[1] + y2]], color, 1.8); } else { c.beginPath(); c.arc(v[0], v[1], r, s, s + d); c.strokeStyle = color; c.lineWidth = 2; c.stroke(); }
  return s + d / 2;
}
const label = (c, v, g, r, t, o = {}) => text(c, t, v[0] + r * Math.cos(g), v[1] + r * Math.sin(g), { size: 14, align: 'center', halo: true, bold: true, ...o });
const name = (c, p, from, t, color = INK) => { const d = dist(p, from) || 1; text(c, t, p[0] + ((p[0] - from[0]) / d) * 19, p[1] + ((p[1] - from[1]) / d) * 19, { size: 17, italic: true, bold: true, align: 'center', halo: true, color }); };

// ---- triangles ---- 40 px to the cm
const tri = (p) => [[p.ax, p.ay], [p.bx, p.by], [p.cx, p.cy]];
const SHOW = { angles: 'Angles', medians: 'Medians (centroid)', heights: 'Heights (orthocentre)', perps: 'Perpendicular bisectors (outer circle)', halves: 'Angle bisectors (inner circle)' };
const triangleSim = {
  kit: 'maths', label: 'Triangle', hint: 'Drag the corners: angles, sides and special lines', H: 372, still: true, params: { ax: 150, ay: 260, bx: 430, by: 260, cx: 230, cy: 70, show: 'angles' },
  rows: [{ type: 'select', k: 'show', label: 'Show', options: Object.entries(SHOW) }, { type: 'acts', k: 'pre', list: [['set:ax=170,ay=270,bx=410,by=270,cx=290,cy=62', 'Equal sides'], ['set:ax=170,ay=270,bx=410,by=270,cx=170,cy=90', 'Right angle']] }, { type: 'html', k: 'tip', html: 'Drag the corners.' }],
  draw(c, p, t, live) {
    const P = tri(p), [A, B, C] = P, f = triangle(A, B, C), G = f.G; c.save(); c.beginPath(); c.rect(0, 0, 560, 314); c.clip();
    c.beginPath(); P.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.closePath(); c.fillStyle = 'rgba(31,91,216,.08)'; c.fill();
    const legs = (ends, col) => ends.forEach(([q, w]) => line(c, [q, w], col, 1.8, [6, 5])), op = [[B, C], [A, C], [A, B]];
    let say = `Angles add up to 180°.`;
    if (!f.flat) {
      if (p.show === 'medians') { legs(P.map((q, i) => [q, mid(...op[i])]), GREEN); op.forEach((o) => dot(c, ...mid(...o), 3.5, GREEN)); dot(c, ...G, 6, GREEN, '#fff'); say = 'Medians go to the middle of each side. They meet at the balance point.'; }
      if (p.show === 'heights') { P.forEach((q, i) => { const h = foot(q, ...op[i]); line(c, [op[i][0], h], '#c3cad4', 1.3, [3, 4]); legs([[q, h], [h, f.H]], ORANGE); if (dist(q, h) > 14) wedge(c, h, q, dist(h, op[i][0]) > dist(h, op[i][1]) ? op[i][0] : op[i][1], 15, ORANGE, true); }); dot(c, ...f.H, 6, ORANGE, '#fff'); say = 'Heights meet the other side at a right angle. They all pass through the orthocentre.'; }
      if (p.show === 'perps') { op.forEach((o) => { const m = mid(...o); legs([[m, f.O]], VIOLET); dot(c, ...m, 3.5, VIOLET); if (dist(m, f.O) > 14) wedge(c, m, f.O, o[1], 14, VIOLET, true); }); c.beginPath(); c.arc(...f.O, f.R, 0, TAU); c.strokeStyle = VIOLET; c.lineWidth = 1.8; c.stroke(); dot(c, ...f.O, 6, VIOLET, '#fff'); say = `The circle through all three corners has radius ${n(f.R / 40, 1)} cm.`; }
      if (p.show === 'halves') { legs(P.map((q) => [q, f.I]), RED); c.beginPath(); c.arc(...f.I, f.r, 0, TAU); c.strokeStyle = RED; c.lineWidth = 1.8; c.stroke(); dot(c, ...f.I, 6, RED, '#fff'); say = `The circle that touches all three sides has radius ${n(f.r / 40, 1)} cm.`; }
    }
    line(c, [A, B, C, A], INK, 2.6);
    const w = wholeAngles(f.angles), room = p.show === 'angles' && !f.flat; if (room) P.forEach((q, i) => { const o = op[i], g = wedge(c, q, ...o, 24, BLUE, Math.abs(f.angles[i] - 90) < 0.05); label(c, q, g, w[i] < 25 ? 62 : 44, w[i] + '°', { color: BLUE }); });
    if (p.show === 'angles') op.forEach((o, i) => { const m = mid(...o), d = dist(m, G) || 1; text(c, `${n(f.sides[i] / 40, 1)} cm`, m[0] + ((m[0] - G[0]) / d) * 32, m[1] + ((m[1] - G[1]) / d) * 17, { size: 13, color: SOFT, align: 'center', halo: true }); });
    P.forEach((q, i) => { if (live) grip(c, ...q); dot(c, ...q, 4, INK); name(c, q, G, 'ABC'[i]); }); c.restore(); line(c, [[0, 314], [560, 314]], '#e5e7eb', 1);
    text(c, f.flat ? 'The corners are in a line: drag one away.' : p.show === 'angles' ? `${w.join('° + ')}° = 180°     Area ${n(f.area / 1600, 1)} cm²` : say, 16, 334, { bold: true, max: 530 }); text(c, f.flat ? '' : triangleName(f), 16, 355, { size: 13, color: SOFT });
  },
  grips: (p) => tri(p).map((q, i) => ['abc'[i], ...q]), drag: (p, k, x, y) => { const [a, b] = put(x, y); return { [k + 'x']: a, [k + 'y']: b }; },
};

// ---- constructions: time is the step ----
const pts3 = (p) => [[p.ax, p.ay], [p.bx, p.by], [p.cx, p.cy]];
const PLACE = { perp: { ax: 180, ay: 160, bx: 380, by: 160 }, half: { ax: 130, ay: 230, bx: 400, by: 270, cx: 300, cy: 60 }, drop: { ax: 120, ay: 190, bx: 440, by: 170, cx: 270, cy: 66 }, sixty: { ax: 190, ay: 250, bx: 390, by: 250 }, para: { ax: 150, ay: 236, bx: 330, by: 250, cx: 200, cy: 110 } };
const buildOf = (p) => BUILDS[p.what][2](pts3(p));
const constructSim = {
  kit: 'maths', label: 'Compass construction', hint: 'Bisectors and more, drawn one step at a time', H: 372, params: { what: 'perp', ax: 180, ay: 160, bx: 380, by: 160, cx: 270, cy: 60 },
  rows: [{ type: 'select', k: 'what', label: 'Draw', options: Object.entries(BUILDS).map(([k, v]) => [k, v[0]]) }, { type: 'acts', k: 'st', list: [['do:-1', 'Back'], ['do:1', 'Next step']] }, { type: 'html', k: 'tip', html: 'Drag the named points: the construction still works.' }],
  fix: (p, k) => (k === 'what' ? PLACE[p.what] : null), end: (p) => buildOf(p).steps.length, rate: () => 0.55,
  act(r, p, a) { r.on = false; r.t = clamp((+a > 0 ? Math.floor(r.t + 1e-6) : Math.ceil(r.t - 1e-6)) + +a, 0, buildOf(p).steps.length); },
  draw(c, p, t, live) {
    const b = buildOf(p), k = BUILDS[p.what][1], P = pts3(p).slice(0, k), T = b.steps.length, cur = Math.min(T - 1, Math.ceil(t - 1e-6) - 1); c.save(); c.beginPath(); c.rect(0, 0, 560, 314); c.clip();
    for (const q of b.base) line(c, q, INK, 2.4);
    b.steps.forEach((s, i) => {
      const f = clamp(t - i, 0, 1), old = i < cur; if (f <= 0) return; const all = s.arcs?.length || 1;
      (s.arcs || []).forEach(([o, r, a0, a1], j) => { const g = clamp(f * all - j, 0, 1); if (!g) return; const end = a0 + (a1 - a0) * g; c.beginPath(); c.arc(o[0], o[1], r, a0, end); c.strokeStyle = old ? '#9db4e6' : BLUE; c.lineWidth = 2; c.stroke(); if (g < 1) { line(c, [o, [o[0] + r * Math.cos(end), o[1] + r * Math.sin(end)]], '#e7a33a', 2); dot(c, ...o, 4, '#e7a33a'); } });
      for (const [q, w, style] of s.lines || []) line(c, [q, [q[0] + (w[0] - q[0]) * f, q[1] + (w[1] - q[1]) * f]], style === 'new' ? RED : '#b8c0cb', style === 'new' ? 2.8 : 1.6, style === 'new' ? undefined : [5, 5]);
      if (f < 1) return;
      if (s.right) wedge(c, ...s.right, 18, RED, true);
      if (s.same) { const [v, q, w, m] = s.same; for (const e of [q, w]) { const g = wedge(c, v, e, m, 42, GREEN); line(c, [[v[0] + 36 * Math.cos(g), v[1] + 36 * Math.sin(g)], [v[0] + 48 * Math.cos(g), v[1] + 48 * Math.sin(g)]], GREEN, 2); } }
      if (s.sixty) { const [x, y, z] = s.sixty; for (const [v, q, w] of [[x, y, z], [y, x, z], [z, x, y]]) label(c, v, wedge(c, v, q, w, 24, GREEN), 44, '60°', { color: GREEN }); }
      for (const [q, l] of s.dots || []) { dot(c, ...q, 3.5, RED); text(c, l, q[0] + 13, q[1] - 11, { size: 15, italic: true, bold: true, color: RED, halo: true, align: 'center' }); }
    });
    P.forEach((q, i) => { if (live) grip(c, ...q); dot(c, ...q, 4, INK); text(c, 'ABC'[i], q[0] - 15, q[1] + (p.what === 'sixty' ? 14 : -13), { size: 17, italic: true, bold: true, align: 'center', halo: true }); }); c.restore(); line(c, [[0, 314], [560, 314]], '#e5e7eb', 1);
    text(c, t > 0 ? b.steps[cur].say : BUILDS[p.what][0], 104, 336, { bold: true, max: 446 }); text(c, t > 0 ? `Step ${cur + 1} of ${T}` : `${T} steps. Press Play, or go one step at a time.`, 104, 356, { size: 13, color: SOFT });
  },
  grips: (p) => pts3(p).slice(0, BUILDS[p.what][1]).map((q, i) => ['abc'[i], ...q]), drag: (p, k, x, y) => { const [a, b] = put(x, y), v = { ...p, [k + 'x']: a, [k + 'y']: b }, P = pts3(v), d = BUILDS[p.what][1] < 3 ? dist(P[0], P[1]) : Math.min(dist(P[0], P[1]), p.what === 'drop' ? dist(P[2], foot(P[2], P[0], P[1])) + 40 : dist(P[0], P[2])); return d < 60 ? {} : { [k + 'x']: a, [k + 'y']: b }; },
};

// ---- circle theorems: points sit at whole even degrees, so halves are whole too ----
const O = [205, 157], CR = 128, on = (d) => [O[0] + CR * Math.cos(d * R), O[1] - CR * Math.sin(d * R)], turnTo = (a, b) => ((b - a) % 360 + 360) % 360;
const THM = { centre: ['Angle at the centre', 3], semi: ['Angle in a semicircle', 2], same: ['Same segment', 4], cyclic: ['Cyclic quadrilateral', 4], tangent: ['Tangents from a point', 0] };
const START = { centre: { a: 210, b: 330, c: 80 }, semi: { a: 180, c: 70 }, same: { a: 210, b: 330, c: 50, d: 120 }, cyclic: { a: 206, b: 320, c: 30, d: 110 }, tangent: { px: 460, py: 130 } };
const seen = (a, b, c) => { const s = turnTo(a, b); return (turnTo(a, c) < s ? 360 - s : s) / 2; }; // the angle a-c-b, for c on the circle
const circleSim = {
  kit: 'maths', label: 'Circle theorems', hint: 'Drag points on the circle and watch the angles', H: 372, still: true, params: { what: 'centre', a: 210, b: 330, c: 80, d: 120, px: 460, py: 130 },
  rows: [{ type: 'select', k: 'what', label: 'Theorem', options: Object.entries(THM).map(([k, v]) => [k, v[0]]) }, { type: 'html', k: 'tip', html: 'Drag the points round the circle.' }],
  fix: (p, k) => (k === 'what' ? START[p.what] : null),
  draw(c, p, t, live) {
    c.save(); c.beginPath(); c.rect(0, 0, 560, 314); c.clip(); c.beginPath(); c.arc(...O, CR, 0, TAU); c.strokeStyle = INK; c.lineWidth = 2.4; c.stroke();
    const A = on(p.a), B = on(p.what === 'semi' ? p.a + 180 : p.b), C = on(p.c), D = on(p.d), at = (v, q, w, deg, col, r = 26) => { const g = wedge(c, v, q, w, r, col, deg === 90); label(c, v, g, r + (deg < 25 ? 34 : 20), deg + '°', { color: col }); }; let say = '', sub = ''; const show = [];
    if (p.what === 'centre') {
      const x = seen(p.a, p.b, p.c), m = 2 * x; line(c, [A, C, B], BLUE, 2.4); line(c, [A, O, B], RED, 2.4); at(C, A, B, x, BLUE);
      const s = turnTo(p.a, p.b) === m ? p.a : p.b; c.beginPath(); c.arc(...O, 22, -s * R, -(s + m) * R, true); c.strokeStyle = RED; c.lineWidth = 2; c.stroke(); label(c, O, -(s + m / 2) * R, 42, m + '°', { color: RED }); show.push([A, 'A'], [B, 'B'], [C, 'C']); say = 'The angle at the centre is twice the angle at the circle.'; sub = `${m}° = 2 × ${x}°`;
    } else if (p.what === 'semi') { line(c, [A, B], INK, 2); line(c, [A, C, B], BLUE, 2.4); at(C, A, B, 90, RED); const q = turnTo(p.a, p.c) / 2, x = q > 90 ? 180 - q : q; at(B, A, C, x, SOFT, 30); at(A, B, C, 90 - x, SOFT, 30); show.push([A, 'A'], [B, 'B'], [C, 'C']); say = 'The angle in a semicircle is always 90°.'; sub = 'AB is a diameter.'; } else if (p.what === 'same') {
      const x = seen(p.a, p.b, p.c), y = seen(p.a, p.b, p.d); line(c, [A, B], '#b8c0cb', 2); line(c, [A, C, B], BLUE, 2.4); line(c, [A, D, B], GREEN, 2.4); at(C, A, B, x, BLUE); at(D, A, B, y, GREEN); show.push([A, 'A'], [B, 'B'], [C, 'C'], [D, 'D']); say = x === y ? 'Angles on the same side of AB are equal.' : 'C and D are on opposite sides now: the angles add up to 180°.'; sub = x === y ? `${x}° = ${y}°` : `${x}° + ${y}° = 180°`;
    } else if (p.what === 'cyclic') {
      const l = [p.a, p.b, p.c, p.d].sort((x, y) => x - y), Q = l.map(on), v = l.map((d, i) => seen(l[(i + 3) % 4], l[(i + 1) % 4], d)); line(c, [...Q, Q[0]], INK, 2.4); Q.forEach((q, i) => at(q, Q[(i + 3) % 4], Q[(i + 1) % 4], v[i], i % 2 ? BLUE : RED)); Q.forEach((q, i) => show.push([q, 'ABCD'[i]])); say = 'Opposite angles add up to 180°.'; sub = `${v[0]}° + ${v[2]}° = 180°     ${v[1]}° + ${v[3]}° = 180°`;
    } else {
      const T = [p.px, p.py], d = dist(O, T), g = Math.atan2(T[1] - O[1], T[0] - O[0]), h = Math.acos(CR / d), [q, w] = [g - h, g + h].map((e) => [O[0] + CR * Math.cos(e), O[1] + CR * Math.sin(e)]); line(c, [O, T], '#b8c0cb', 1.6, [5, 5]); for (const e of [q, w]) { line(c, [T, e], BLUE, 2.6); line(c, [O, e], RED, 2); wedge(c, e, O, T, 20, RED, true); const m = mid(T, e), k = dist(m, O); text(c, `${n(dist(T, e) / 40, 1)} cm`, m[0] + ((m[0] - O[0]) / k) * 14 + 14, m[1] + (e === q ? -16 : 16), { size: 13, color: BLUE, align: 'center', halo: true, bold: true }); }
      show.push([q, 'A'], [w, 'B'], [T, 'P']); say = 'The two tangents from a point are equal.'; sub = 'Each tangent meets its radius at a right angle.';
    }
    dot(c, ...O, 3.5, INK); text(c, 'O', O[0] - 12, O[1] + (p.what === 'centre' ? -14 : 13), { size: 15, italic: true, bold: true, halo: true, align: 'center' });
    for (const [q, l] of show) { if (live && !(p.what === 'tangent' && l !== 'P')) grip(c, ...q); dot(c, ...q, 4, INK); name(c, q, O, l); }
    if (p.what !== 'tangent') { text(c, THM[p.what][0], 380, 60, { size: 19, bold: true, max: 170 }); text(c, sub.split('     ')[0], 380, 96, { size: 20, bold: true, color: BLUE, max: 170 }); if (sub.includes('     ')) text(c, sub.split('     ')[1], 380, 126, { size: 20, bold: true, color: BLUE, max: 170 }); }
    c.restore(); line(c, [[0, 314], [560, 314]], '#e5e7eb', 1); text(c, say, 16, 334, { bold: true, max: 530 }); text(c, sub, 16, 355, { size: 13, color: SOFT });
  },
  grips: (p) => (p.what === 'tangent' ? [['p', p.px, p.py]] : (p.what === 'centre' ? 'abc' : p.what === 'semi' ? 'ac' : 'abcd').split('').map((k) => [k, ...on(p[k])]).concat(p.what === 'semi' ? [['b', ...on(p.a + 180)]] : [])),
  drag(p, k, x, y) {
    if (k === 'p') { const g = Math.atan2(y - O[1], x - O[0]), d = Math.max(CR + 40, Math.hypot(x - O[0], y - O[1])), [a, b] = put(O[0] + d * Math.cos(g), O[1] + d * Math.sin(g)); return Math.hypot(a - O[0], b - O[1]) < CR + 25 ? {} : { px: a, py: b }; }
    let d = turnTo(0, 2 * Math.round(Math.atan2(O[1] - y, x - O[0]) / R / 2)); if (p.what === 'semi' && k === 'b') { k = 'a'; d = turnTo(180, d); }
    const others = (p.what === 'semi' ? [k === 'a' ? p.c : p.a, k === 'a' ? p.c + 180 : p.a + 180] : (p.what === 'centre' ? 'abc' : 'abcd').split('').filter((q) => q !== k).map((q) => p[q])); // never on top of each other
    return others.some((o) => Math.min(turnTo(o, d), turnTo(d, o)) < 14) ? {} : { [k]: d };
  },
};

// ---- charts of typed data ----
const SLOTS = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17'], GREY = '#9aa1ab', FILL = '#257de0';
const TYPES = { named: [['bar', 'Bar chart'], ['pie', 'Pie chart'], ['line', 'Line graph']], values: [['dots', 'Dot plot'], ['hist', 'Histogram'], ['box', 'Box plot']], pairs: [['scatter', 'Scatter graph']] };
const SAMPLE = { named: 'Football 12, Tennis 5, Swimming 8, Running 7', values: '3, 5, 5, 6, 7, 7, 7, 8, 9, 12', pairs: '1 2, 2 3, 3 5, 4 4, 5 7, 6 8' };
const typeOf = (p, d) => (TYPES[d.kind].some((q) => q[0] === p.type) ? p.type : TYPES[d.kind][0][0]);
const axis = (lo, hi, count) => { const s = niceStep(hi - lo || 1, count), a = Math.floor(lo / s + 1e-9) * s, b = Math.ceil(hi / s - 1e-9) * s; return { s, a, b: b > a ? b : a + s }; };
const statSim = {
  kit: 'maths', label: 'Chart of your data', hint: 'Type your data and pick a chart; number lists show mean and median', H: 400, still: true, params: { title: 'Favourite sports', data: SAMPLE.named, type: 'bar', fit: true, xl: '', yl: '' },
  controls(p) {
    const d = readData(p.data);
    return [{ type: 'text', k: 'title', label: 'Title', placeholder: 'Title' }, { type: 'text', k: 'data', label: 'Data', placeholder: 'Football 12, Tennis 5', error: d.error }, ...(d.error ? [] : [{ type: 'select', k: 'type', label: 'Chart', value: typeOf(p, d), options: TYPES[d.kind] }]), ...(d.kind === 'pairs' ? [{ type: 'check', k: 'fit', label: 'Line of best fit' }] : []),
      { type: 'text', k: 'xl', label: 'Words along the bottom', placeholder: 'Words along the bottom' }, { type: 'text', k: 'yl', label: 'Words up the side', placeholder: 'Words up the side' }, { type: 'acts', k: 'ex', list: [['do:named', 'Names'], ['do:values', 'Numbers'], ['do:pairs', 'Pairs']] }, { type: 'html', k: 'tip', html: 'Three kinds of data: names with numbers (Football 12), plain numbers (3, 5, 5, 8), or pairs (1 2, 2 4). Commas in between.' }];
  },
  act: (r, p, a) => ({ data: SAMPLE[a], title: { named: 'Favourite sports', values: 'Marks out of 12', pairs: 'Hours of study and marks' }[a], type: '', xl: a === 'pairs' ? 'Hours' : '', yl: a === 'pairs' ? 'Marks' : '' }),
  draw(c, p) {
    text(c, p.title, 280, 24, { size: 18, bold: true, align: 'center', max: 520 }); const d = readData(p.data);
    if (d.error) { text(c, d.error, 280, 190, { size: 15, color: SOFT, align: 'center', max: 500 }); return; }
    const type = typeOf(p, d), X0 = 62, X1 = 540, Y0 = 50, Y1 = 306, words = () => { if (p.xl) text(c, p.xl, (X0 + X1) / 2, 342, { size: 13, color: SOFT, align: 'center', max: 460 }); if (p.yl) { c.save(); c.translate(16, (Y0 + Y1) / 2); c.rotate(-Math.PI / 2); text(c, p.yl, 0, 0, { size: 13, color: SOFT, align: 'center', max: 250 }); c.restore(); } };
    const yAxis = (a) => { const Y = (v) => Y1 - ((v - a.a) / (a.b - a.a)) * (Y1 - Y0); for (let i = 0, v = a.a; v <= a.b + a.s / 1e6; v = a.a + ++i * a.s) { line(c, [[X0, Y(v)], [X1, Y(v)]], '#eceff3', 1); text(c, n(v, 6), X0 - 8, Y(v), { size: 12, color: SOFT, align: 'right' }); } return Y; };
    const xAxis = (a, y = Y1) => { const X = (v) => X0 + 10 + ((v - a.a) / (a.b - a.a)) * (X1 - X0 - 20); line(c, [[X0, y], [X1, y]], '#8a919b', 1.4); for (let i = 0, v = a.a; v <= a.b + a.s / 1e6; v = a.a + ++i * a.s) { line(c, [[X(v), y], [X(v), y + 5]], '#8a919b', 1.2); text(c, n(v, 6), X(v), y + 17, { size: 12, color: SOFT, align: 'center' }); } return X; };
    const foot2 = (a, b) => { line(c, [[0, 354], [560, 354]], '#e5e7eb', 1); text(c, a, 16, 368, { size: 14, bold: true, max: 530 }); text(c, b, 16, 387, { size: 13, color: SOFT, max: 530 }); };
    if (d.kind === 'named') {
      const l = d.named.slice(0, 24), vals = l.map((q) => q[1]), sum = vals.reduce((a, b) => a + b, 0), big = l.reduce((a, b) => (b[1] > a[1] ? b : a));
      if (type === 'pie') {
        if (vals.some((v) => v < 0) || !sum) { text(c, 'A pie chart needs numbers above 0.', 280, 190, { size: 15, color: SOFT, align: 'center' }); return; }
        const parts = l.length > 6 ? [...l.slice(0, 5).map((q, i) => [...q, SLOTS[i]]), ['Others', l.slice(5).reduce((a, q) => a + q[1], 0), GREY]] : l.map((q, i) => [...q, SLOTS[i]]); let a = -Math.PI / 2; const pct = wholeAngles(parts.map((q) => (q[1] / sum) * 100));
        parts.forEach(([, v, col]) => { const b = a + (v / sum) * TAU; if (v) { c.beginPath(); c.moveTo(180, 190); c.arc(180, 190, 126, a, b); c.closePath(); c.fillStyle = col; c.fill(); if (v < sum) { c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.stroke(); } } a = b; });
        parts.forEach(([k, v, col], i) => { const y = 190 - (parts.length - 1) * 17 + i * 34; c.fillStyle = col; c.beginPath(); c.roundRect(340, y - 8, 16, 16, 4); c.fill(); text(c, k, 364, y, { size: 15, max: 100 }); text(c, `${n(v, 2)}  (${pct[i]}%)`, 546, y, { size: 14, color: SOFT, align: 'right' }); });
      } else {
        const Y = yAxis(axis(Math.min(0, ...vals), Math.max(0, ...vals), 6)), w = (X1 - X0) / l.length, at = (i) => X0 + (i + 0.5) * w, base = Y(0);
        if (type === 'bar') l.forEach(([, v], i) => { const b = Math.min(56, w * 0.7), y = Y(v), h = Math.abs(base - y); c.beginPath(); c.roundRect(at(i) - b / 2, Math.min(y, base), b, h, v >= 0 ? [Math.min(4, h), Math.min(4, h), 0, 0] : [0, 0, Math.min(4, h), Math.min(4, h)]); c.fillStyle = FILL; c.fill(); if (l.length <= 12) text(c, n(v, 2), at(i), v >= 0 ? y - 10 : y + 11, { size: 13, align: 'center', bold: true, halo: true }); });
        else { line(c, l.map((q, i) => [at(i), Y(q[1])]), FILL, 2.4); l.forEach((q, i) => dot(c, at(i), Y(q[1]), 4.5, FILL, '#fff')); }
        line(c, [[X0, base], [X1, base]], '#8a919b', 1.4); l.forEach(([k], i) => { if (l.length <= 12 || i % 2 === 0) text(c, k, at(i), Y1 + 16, { size: 13, align: 'center', max: Math.max(20, w * (l.length > 12 ? 1.9 : 0.96)) }); }); words();
      }
      foot2(`Total ${n(sum, 2)}     Largest: ${big[0]} (${n(big[1], 2)})`, `${l.length} groups`); return;
    }
    if (d.kind === 'values') {
      const s = summary(d.values), pad = s.max === s.min ? 1 : 0;
      if (type === 'hist') { const w = niceStep(s.max - s.min || 1, Math.max(4, Math.min(12, Math.sqrt(s.n) * 1.6))), b = bins(d.values, w), top = Math.max(...b.out), Y = yAxis(axis(0, top, Math.min(6, top))), a = { s: w, a: b.lo, b: b.lo + w * b.out.length }, big = a.b - a.a, X = xAxis({ ...a, s: big / w > 12 ? w * 2 : w }); b.out.forEach((v, i) => { if (!v) return; const x = X(b.lo + i * w), e = X(b.lo + (i + 1) * w), y = Y(v); c.fillStyle = FILL; c.fillRect(x + 1, y, e - x - 2, Y1 - y); }); } else {
        const X = xAxis(axis(s.min - pad, s.max + pad, 10));
        if (type === 'dots') { const top = Math.max(...s.count.values()), r = clamp(Math.min(248 / top / 2, 9), 1.5, 9); for (const [v, k] of s.count) for (let i = 0; i < k; i++) dot(c, X(v), Y1 - r - 3 - i * 2 * r * 1.08, r * 0.94, FILL); line(c, [[X(s.mean), Y0 + 6], [X(s.mean), Y1]], ORANGE, 2, [6, 4]); text(c, 'mean', X(s.mean) + 6, Y0 + 12, { size: 13, color: SOFT, halo: true }); } else { const y = 175, h = 78; line(c, [[X(s.min), y], [X(s.q1), y]], INK, 2); line(c, [[X(s.q3), y], [X(s.max), y]], INK, 2); for (const v of [s.min, s.max]) line(c, [[X(v), y - 18], [X(v), y + 18]], INK, 2); c.fillStyle = '#cce3fd'; c.fillRect(X(s.q1), y - h / 2, X(s.q3) - X(s.q1), h); c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(X(s.q1), y - h / 2, X(s.q3) - X(s.q1), h); line(c, [[X(s.median), y - h / 2], [X(s.median), y + h / 2]], INK, 3.4); const tags = [[s.min, 'lowest', 1], [s.q1, 'lower quartile', -1], [s.median, 'median', 1], [s.q3, 'upper quartile', -1], [s.max, 'highest', 1]]; for (const [v, k, up] of tags) { const e = y + up * (up > 0 ? 58 : 62); text(c, k, X(v), e, { size: 12, color: SOFT, align: 'center', halo: true }); text(c, n(v, 2), X(v), e + (up > 0 ? 16 : -16), { size: 14, bold: true, align: 'center', halo: true }); } }
      }
      words(); foot2(`Mean ${n(s.mean, 2)}     Median ${n(s.median, 2)}     Mode ${s.mode.length ? s.mode.slice(0, 3).map((v) => n(v, 2)).join(', ') : 'none'}     Range ${n(s.max - s.min, 2)}`, `${s.n} values     Quartiles ${n(s.q1, 2)} and ${n(s.q3, 2)}     Standard deviation ${n(s.sd, 2)}`); return;
    }
    const xs = d.pairs.map((q) => q[0]), ys = d.pairs.map((q) => q[1]), Y = yAxis(axis(Math.min(0, ...ys), Math.max(...ys, 0), 6)), ax = axis(Math.min(0, ...xs), Math.max(...xs, 0), 9), X = xAxis(ax), f = d.pairs.length > 1 && bestFit(d.pairs);
    if (p.fit && f) { c.save(); c.beginPath(); c.rect(X0, Y0, X1 - X0, Y1 - Y0); c.clip(); line(c, [ax.a, ax.b].map((v) => [X(v), Y(f.m * v + f.c)]), ORANGE, 2); c.restore(); } for (const q of d.pairs) dot(c, X(q[0]), Y(q[1]), 5, FILL, '#fff'); words();
    foot2(p.fit && f ? `Best fit: y = ${n(f.m, 2)}x ${f.c < 0 ? '−' : '+'} ${n(Math.abs(f.c), 2)}` : `${d.pairs.length} points`, f ? `Correlation r = ${n(f.r, 2)}: ${Math.abs(f.r) < 0.3 ? 'little or none' : `${Math.abs(f.r) > 0.7 ? 'strong' : 'some'}, ${f.r > 0 ? 'both go up together' : 'one goes up as the other goes down'}`}` : 'All the x values are the same.');
  },
};

// ---- chance: rolls are not saved, like a simulation's time ----
const SPIN = ['#257de0', '#f47230', '#00b894', '#f2a600'];
const add = (r, p, k) => { const l = CHANCE[p.what][1](p); r.c ||= l.map(() => 0); for (let i = 0; i < k; i++) r.c[r.last = roll(l)]++; r.n = (r.n || 0) + k; r.key = keyOf(p); };
const keyOf = (p) => `${p.what},${p.a},${p.b},${p.c},${p.d}`;
const chanceSim = {
  kit: 'maths', label: 'Chance experiment', hint: 'Coins, dice and a spinner, tried hundreds of times', H: 372, params: { what: 'die', a: 1, b: 1, c: 1, d: 1 },
  controls: (p) => [{ type: 'acts', k: 'go', list: [['do:1', '1'], ['do:10', '10'], ['do:100', '100'], ['do:1000', '1000']] }, { type: 'select', k: 'what', label: 'With', options: Object.entries(CHANCE).map(([k, v]) => [k, v[0]]) }, ...(p.what === 'spin' ? [['a', 'Blue parts'], ['b', 'Orange parts'], ['c', 'Green parts'], ['d', 'Yellow parts']].map(([k, l]) => range(k, l, 0, 8, 1)) : []), { type: 'html', k: 'tip', html: 'Try 10, then 1000. The more you do, the closer the bars get to the dashes.' }],
  act: (r, p, a) => { if (r.key !== keyOf(p)) { r.c = null; r.n = 0; } add(r, p, +a); },
  step(r, p, dt) { if (r.key !== keyOf(p)) { r.c = null; r.n = 0; } r.w = (r.w || 0) + dt * 5; while (r.w >= 1) { r.w--; add(r, p, 1); } },
  draw(c, p, t, live, r) {
    const l = CHANCE[p.what][1](p), fresh = r.key === keyOf(p) && r.c, cnt = fresh ? r.c : l.map(() => 0), N = fresh ? r.n : 0, last = fresh ? r.last : -1, cx = 92, cy = 130;
    if (!l.length) { text(c, 'Give the spinner at least one part.', 280, 150, { align: 'center', color: SOFT }); return; }
    // the thing itself, showing the last result
    if (p.what === 'spin') { let a = -Math.PI / 2; const cols = { Blue: 0, Orange: 1, Green: 2, Yellow: 3 }; let to = null; l.forEach(([k, q], i) => { const b = a + q * TAU; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, 62, a, b); c.closePath(); c.fillStyle = SPIN[cols[k]]; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); if (i === last) to = a + (b - a) * (0.2 + 0.6 * ((N * 0.618) % 1)); a = b; }); to ??= -Math.PI / 2; line(c, [[cx, cy], [cx + 50 * Math.cos(to), cy + 50 * Math.sin(to)]], INK, 4); dot(c, cx, cy, 6, INK); } else if (p.what === 'die') die(c, cx - 36, cy - 36, 72, last < 0 ? 1 : last + 1); else if (p.what === 'dice') { const s = last < 0 ? 2 : last + 2, lo = Math.max(1, s - 6), hi = Math.min(6, s - 1), a = lo + ((N * 7) % (hi - lo + 1)); die(c, cx - 62, cy - 28, 56, a); die(c, cx + 6, cy - 28, 56, s - a); } else { const heads = p.what === 'coin' ? [last === 0] : [last === 2 || (last === 1 && N % 2 === 0), last === 2 || (last === 1 && N % 2 === 1)]; heads.forEach((h, i) => { const x = cx + (heads.length > 1 ? (i ? 34 : -34) : 0), q = heads.length > 1 ? 30 : 42; dot(c, x, cy, q, '#f3d27a', '#b98a1d', 3); text(c, last < 0 ? '?' : h ? 'H' : 'T', x, cy + 1, { size: q, bold: true, align: 'center', color: '#6d4c06' }); }); }
    text(c, last < 0 ? 'Not started' : l[last][0], cx, 226, { size: 18, bold: true, align: 'center', max: 150 });
    // share of each result, with the expected share as a dash
    const X0 = 220, X1 = 546, Y0 = 26, Y1 = 262, share = cnt.map((v) => (N ? v / N : 0)), a = Math.min(1, Math.max(...share, ...l.map((q) => q[1])) * 1.15), st = niceStep(a, 5), Y = (v) => Y1 - (v / a) * (Y1 - Y0), w = (X1 - X0) / l.length, b = Math.min(54, w * 0.72);
    for (let i = 0; i * st <= a + 1e-9; i++) { line(c, [[X0, Y(i * st)], [X1, Y(i * st)]], '#eceff3', 1); text(c, `${n(i * st * 100, 1)}%`, X0 - 6, Y(i * st), { size: 12, color: SOFT, align: 'right' }); }
    l.forEach(([k, q], i) => { const x = X0 + (i + 0.5) * w, h = Y1 - Y(share[i]); if (h > 0) { c.beginPath(); c.roundRect(x - b / 2, Y1 - h, b, h, [Math.min(4, h), Math.min(4, h), 0, 0]); c.fillStyle = FILL; c.fill(); } line(c, [[x - b / 2 - 3, Y(q)], [x + b / 2 + 3, Y(q)]], '#fff', 5); line(c, [[x - b / 2 - 3, Y(q)], [x + b / 2 + 3, Y(q)]], INK, 2.4, [6, 4]); text(c, k, x, Y1 + 14, { size: 13, align: 'center', max: w - 2 }); text(c, cnt[i], x, Y1 + 32, { size: 13, color: SOFT, align: 'center', max: w - 2 }); });
    line(c, [[X0, Y1], [X1, Y1]], '#8a919b', 1.4);
    text(c, N ? `${N.toLocaleString('en')} time${N === 1 ? '' : 's'}` : 'Press Play, or do 1, 10, 100 or 1000 at once.', 104, 336, { bold: true }); text(c, 'Bars: what happened. Dashes: what we expect in the long run.', 104, 356, { size: 13, color: SOFT });
  },
};
function die(c, x, y, s, v) { c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 2.4; c.beginPath(); c.roundRect(x, y, s, s, s * 0.17); c.fill(); c.stroke(); const q = [0.25, 0.5, 0.75], on = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [0, 2], [2, 0], [2, 2]], 5: [[0, 0], [0, 2], [1, 1], [2, 0], [2, 2]], 6: [[0, 0], [0, 1], [0, 2], [2, 0], [2, 1], [2, 2]] }; for (const [i, j] of on[v]) dot(c, x + s * q[i], y + s * q[j], s * 0.085, INK); }

export const MATHS = { triangle: triangleSim, construct: constructSim, circles: circleSim, chart: statSim, chance: chanceSim };
