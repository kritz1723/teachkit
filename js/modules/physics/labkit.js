// Virtual practicals: apparatus to set by hand, a table of readings, a graph and the result with its error.
//   lab({ cls, ch, title, aim, truth(R) -> hidden real values, knobs: [{ k, label, min, max, step, unit, show? }],
//         picture(c, s), take(s) -> row or a message, cols: [[heading, (row, s) -> text, worked out?]],
//         graph(rows, s) -> { x, y, xl, yl, pts, fit?(X) }, need, result(rows, s) -> [lines], auto(s) -> [settings] })
//   s = { ...params, real: hidden values, e(k): a small steady error for these settings, -1 to 1, t, live, n: rows so far }
// Readings are saved in params.rows, so they undo, save and print. `seed` fixes the hidden values and the errors.
import { text, line, dot, SOFT, BLUE, INK, RED, GREEN, sim, range, check, acts, graph, clamp, snap } from '../sims/simkit.js';
import { maker, button, press } from '../sims/steps.js';

export const MAX = 8, newSeed = () => 1 + Math.floor(Math.random() * 99999);
const PIC = 56, KY = 271, TY = 322, RY = 552, H = 652, SX = 196, SW = 262;
// straight line through points by least squares: slope m, intercept b, and the error in the slope
export function fitLine(pts) {
  const n = pts.length, mx = pts.reduce((a, p) => a + p[0], 0) / n, my = pts.reduce((a, p) => a + p[1], 0) / n;
  let sxx = 0, sxy = 0; for (const [x, y] of pts) { sxx += (x - mx) ** 2; sxy += (x - mx) * (y - my); }
  const m = sxy / sxx, b = my - m * mx, left = pts.reduce((a, [x, y]) => a + (y - m * x - b) ** 2, 0);
  return { m, b, dm: n > 2 ? Math.sqrt(left / (n - 2) / sxx) : 0 };
}
export const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length;
export const meanDev = (l) => { const m = mean(l); return mean(l.map((v) => Math.abs(v - m))); };
export const off = (v, real) => `${Math.abs((v / real - 1) * 100).toFixed(1)}%`;

export function lab(d) {
  const params = { seed: 1, rows: [], hide: false, ...Object.fromEntries(d.knobs.map((k) => [k.k, k.start])), ...d.params }, still = !d.end;
  const X0 = still ? 16 : 104, B = [['take', 'Take reading', 0, 104], ['fill', 'Fill table', 111, 78], ['undo', 'Remove last', 196, 92], ['new', 'New set', 295, 66], ['show', 'Result', 368, 64]].map(([k, l, x, w]) => [k, l, X0 + x, w]);
  const facts = new Map(), real = (seed) => { if (!facts.has(seed)) { if (facts.size > 60) facts.clear(); facts.set(seed, d.truth(maker(seed))); } return facts.get(seed); };
  const tag = (p) => (d.tag ? d.tag(p) : undefined), mine = (p) => p.rows.filter((r) => r.tag === tag(p)).map((r) => r.v);
  const scene = (p, t = 0, live = false) => { const n = mine(p).length, set = d.byRow ? n : d.knobs.reduce((a, k) => a * 131 + Math.round(p[k.k] / k.step), 7); return { ...p, t, live, n, real: real(p.seed), e: (k = 0) => { const m = maker(((p.seed * 1009 + set * 9176 + k * 7919) % 999983) + 1); return (m.num(0, 1000) + m.num(0, 1000)) / 1000 - 1; } }; };
  const enough = (p) => mine(p).length >= d.need;
  // one more reading, or why not
  const take = (p, t) => {
    const s = scene(p, t); if (s.n >= MAX) return `The table is full. Press New set to start again.`;
    const v = d.take(s, mine(p)); if (typeof v === 'string') return v;
    if (d.merge) { const at = p.rows.findIndex((r) => r.tag === tag(p) && d.merge(r.v, v)); if (at >= 0) return { rows: p.rows.map((r, i) => (i === at ? { ...r, v: r.v.map((q, j) => v[j] ?? q) } : r)) }; } else if (!d.byRow && mine(p).some((r) => d.same(r, v))) return 'You have this one already. Change the setting first.';
    return { rows: [...p.rows, { v, ...(d.tag ? { tag: tag(p) } : {}) }] };
  };
  const fill = (p) => { let q = { ...p, rows: p.rows.filter((r) => r.tag !== tag(p)) }; for (const set of d.auto(scene(q))) { const got = take({ ...q, ...set }, Infinity); if (typeof got === 'object') q = { ...q, ...set, ...got }; } return q; };
  const act = (k, p, r) => {
    r.msg = ''; const l = mine(p);
    if (k === 'take') { const got = take(p, r.t || 0); if (typeof got === 'string') { r.msg = got; return true; } return got; }
    if (k === 'fill') { const { rows, ...q } = fill(p); return { rows, ...Object.fromEntries(d.knobs.map((x) => [x.k, q[x.k]])) }; }
    if (k === 'undo') { if (!l.length) return true; let at = -1; p.rows.forEach((x, i) => { if (x.tag === tag(p)) at = i; }); return { rows: p.rows.filter((_, i) => i !== at) }; }
    if (k === 'new') { r.show = false; r.t = 0; r.on = false; return { seed: newSeed(), rows: [] }; }
    if (k === 'show') { if (!enough(p)) r.msg = `Take at least ${d.need} readings first.`; else r.show = !r.show; return true; }
    return false;
  };
  const knobX = (k, v) => SX + ((v - k.min) / (k.max - k.min)) * SW, value = (k, p) => (k.show ? k.show(p[k.k]) : `${+(+p[k.k]).toFixed(3)}${!k.unit ? '' : /[°%]/.test(k.unit) ? k.unit : ' ' + k.unit}`), kn = (p) => (d.active ? d.active(p) : d.knobs), ky = (l, i) => (l.length === 1 ? KY + 14 : KY + i * 28);
  return sim({
    H, still, label: d.title, hint: `Class ${d.cls} practical: readings, graph and result`, params, cls: d.cls, ch: d.ch, role: 'lab', fresh: () => ({ seed: newSeed() }), end: d.end ? (p) => d.end(scene(p)) : undefined, rate: d.rate ? () => d.rate : undefined,
    controls: (p) => [...(d.extra || []), ...kn(p).map((k) => range(k.k, k.label, k.min, k.max, k.step, k.unit || '')), check('hide', 'Hide worked-out columns'), acts('lab', B.slice(0, 3).map(([k, l]) => ['do:' + k, l])), acts('lab2', B.slice(3).map(([k, l]) => ['do:' + k, l]))],
    draw(c, p, t, live, r) {
      const s = scene(p, t, live), rows = mine(p), key = d.knobs.map((k) => p[k.k]).join() + p.seed;
      if (!still && r.key !== undefined && r.key !== key) { r.t = t = s.t = 0; r.on = false; } r.key = key;
      text(c, d.title, 16, 22, { size: 18, bold: true, color: BLUE }); text(c, d.aim, 16, 43, { size: 13, color: SOFT, max: 530 });
      c.save(); c.beginPath(); c.rect(8, PIC, 544, 206); c.clip(); c.translate(0, PIC); d.picture(c, s); c.restore();
      if (r.msg && live) { c.beginPath(); c.roundRect(60, PIC + 164, 440, 30, 8); c.fillStyle = '#7a3b00'; c.fill(); text(c, r.msg, 280, PIC + 179.500, { size: 14, color: '#fff', align: 'center', max: 424 }); }
      const l = kn(p); l.forEach((k, i) => { const y = ky(l, i), x = knobX(k, p[k.k]); text(c, k.label, 16, y, { size: 13.500, max: 136 }); line(c, [[SX, y], [SX + SW, y]], '#cfd6df', 5); line(c, [[SX, y], [x, y]], BLUE, 5); dot(c, x, y, 9, '#fff', BLUE, 3); text(c, value(k, p), 498, y, { size: 14, bold: true, max: 54 });
        if (live) for (const [q, m] of [[SX - 28, '−'], [SX + SW + 26, '+']]) { dot(c, q, y, 11, '#e4ecfb'); text(c, m, q, y + 0.5, { size: 17, color: BLUE, align: 'center', bold: true }); } });
      if (!l.length) text(c, d.how[2](s), 16, KY + 14, { size: 14, max: 530 });
      line(c, [[0, 314], [560, 314]], '#e5e7eb', 1);
      const cols = d.columns ? d.columns(p) : d.cols, W = 276 / (cols.length + 0.5); text(c, '#', 24, TY + 12, { size: 12, color: SOFT, align: 'center' });
      const cx = (j) => 16 + W * (j + 1); cols.forEach(([h], j) => h.split('\n').forEach((q, a, all) => text(c, q, cx(j), TY + 12 + (a - (all.length - 1) / 2) * 13, { size: 12, color: SOFT, align: 'center', max: W - 3 })));
      for (let i = 0; i <= MAX; i++) { const y = TY + 27 + i * 23; line(c, [[12, y], [288, y]], i ? '#eceff3' : '#9aa4b2', 1); if (i === MAX) break; text(c, String(i + 1), 24, y + 12, { size: 12, color: rows[i] ? SOFT : '#c5cbd4', align: 'center' }); if (rows[i]) cols.forEach(([, f, work], j) => { const v = f(rows[i], s); text(c, p.hide && work && !r.show ? '?' : v, cx(j), y + 12, { size: 13, align: 'center', color: work ? BLUE : INK, max: W - 3 }); }); }
      const g = d.graph(rows, s), G = graph(c, { x: 340, y: TY + 6, w: 206, h: 186 }, g.x, g.y, { xl: g.xl, yl: g.yl, nx: 4, ny: 4 });
      if (r.show && enough(p) && g.fit) G.plot(g.fit(rows), { color: GREEN });
      for (const [x, y] of g.pts) { const X = G.X(x), Y = G.Y(y); line(c, [[X - 4, Y - 4], [X + 4, Y + 4]], RED, 2); line(c, [[X - 4, Y + 4], [X + 4, Y - 4]], RED, 2); }
      line(c, [[0, RY - 14], [560, RY - 14]], '#e5e7eb', 1);
      if (r.show && enough(p)) d.result(rows, s).slice(0, 3).forEach((q, i) => text(c, q, 16, RY + i * 20, { size: i === 1 ? 15 : 13.500, bold: i === 1, color: i === 1 ? '#1c7a2a' : i ? SOFT : INK, max: 530 }));
      else { text(c, d.how[0], 16, RY, { size: 13.500, color: SOFT, max: 530 }); if (d.how[1]) text(c, d.how[1], 16, RY + 20, { size: 13.500, color: SOFT, max: 530 }); }
      if (live) for (const b of B) button(c, b[0] === 'show' && r.show ? ['', 'Hide', b[2], b[3]] : b, H - 41, b[0] === 'take', b[0] === 'undo' ? !rows.length : b[0] === 'show' && !enough(p));
    },
    grips: (p) => { const l = kn(p); return l.map((k, i) => [k.k, knobX(k, p[k.k]), ky(l, i)]); },
    drag: (p, k, x) => { const q = d.knobs.find((z) => z.k === k); return { [k]: clamp(+(q.min + snap(((x - SX) / SW) * (q.max - q.min), q.step)).toFixed(4), q.min, q.max) }; },
    tap(p, x, y, r) {
      const b = press(B, H - 41, x, y); if (b) return act(b, p, r);
      if (y > PIC && y < PIC + 206 && d.tapPicture) { const got = d.tapPicture(p, x, y - PIC); if (got) { r.show = false; r.msg = ''; return got; } }
      const l = kn(p), i = l.findIndex((_, j) => Math.abs(y - ky(l, j)) < 14), k = l[i]; if (!k) return false;
      const go = Math.abs(x - SX + 28) < 14 ? -1 : Math.abs(x - SX - SW - 26) < 14 ? 1 : 0; if (!go) return false;
      r.msg = ''; return { [k.k]: clamp(+(p[k.k] + go * k.step).toFixed(4), k.min, k.max) };
    },
    act: (r, p, k) => act(k, p, r),
    next(p, r) { if (r.show || !enough(p)) return false; r.show = true; return true; },
    lab: { take, fill, rows: mine, scene, need: d.need, result: (p) => d.result(mine(p), scene(p)) },
  });
}
