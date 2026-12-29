// History and geography kit: a timeline from typed dates, and maps of the world.
import { kitIcons } from '../../core/toolicons.js';
import { addSims, insertSims } from '../sims/index.js';
import { isOpen, flip, openNext, inside, box, HIDDEN, revealRow } from '../sims/labels.js';
import { INK, SOFT, BLUE, RED, GREEN, line, text, dot } from '../sims/draw.js';
import { FONT } from '../../core/editor.js';
import { niceStep } from '../graphs/curves.js';
import { readEvents, place, wrap, era } from './events.js';
import { readTopo, equalEarth, around, unwrap, area, middle } from './geo.js';
import { COUNTRIES, shownName, findCountry } from './countries.js';

const kit = 'humanities'; let probe; const ink = () => (probe ||= document.createElement('canvas').getContext('2d'));

// ---- timeline ----
const TW = 118, TH = 44, TM = 158, seenAt = (lane) => (lane % 2 === 0 ? TM - 12 - TH - (lane >> 1) * (TH + 4) : TM + 26 + (lane >> 1) * (TH + 4));
const arranged = new Map();
function arrange(p) {
  const key = `${p.even}|${p.data}`; if (arranged.has(key)) return arranged.get(key); if (arranged.size > 60) arranged.clear();
  const r = readEvents(p.data), l = r.events, lo = l[0]?.t ?? 0, hi = Math.max(lo + 1, ...l.map((e) => e.end ?? e.t)), st = Math.max(1, niceStep(hi - lo, 6)), a = Math.floor(lo / st) * st, b = Math.ceil(hi / st) * st, X = (v) => 30 + ((v - a) / (b - a || 1)) * 500, xs = l.map((e, i) => (p.even ? 40 + ((i + 0.5) / l.length) * 480 : X(e.t)));
  const out = { ...r, st, a, b, X, xs, cards: place(xs, TW, 6, 554).map((q) => [q.x, seenAt(q.lane), TW, TH]) }; arranged.set(key, out); return out;
}
const timeline = {
  kit, label: 'Timeline', hint: 'Type your events and dates, hide some for a quiz', H: 372, still: true, params: { title: 'The space race', data: '1957 First satellite, Sputnik\n1961 First person in space, Gagarin\n1963 First woman in space, Tereshkova\n1965 First spacewalk\n20 July 1969 People land on the Moon\n1971 First space station', hide: 'none', even: false },
  controls: (p) => [{ type: 'text', k: 'title', label: 'Title', placeholder: 'Title' }, { type: 'area', k: 'data', label: 'Events, one on each line', error: readEvents(p.data).error }, { type: 'select', k: 'hide', label: 'Hide until tapped', options: [['none', 'Nothing'], ['what', 'Events'], ['when', 'Dates']] }, ...(p.hide === 'none' ? [] : [revealRow]), { type: 'check', k: 'even', label: 'Same space between events' }, { type: 'html', k: 'tip', html: 'Start each line with the date: 1066, 44 BC, 1939-45 or 15 August 1947.' }],
  tap(p, x, y, rt) { if (p.hide === 'none') return false; const k = arrange(p).cards.findLastIndex((b) => inside(b, x, y)); if (k < 0) return false; flip(rt, k); return true; },
  next: (p, rt) => p.hide !== 'none' && openNext(rt, arrange(p).cards.map((_, i) => i)),
  act(rt, p, a) { if (a === 'next') this.next(p, rt); else rt.open?.clear(); },
  draw(c, p, t, live, rt) {
    const A = arrange(p); line(c, [[14, TM], [546, TM]], INK, 3); if (!A.events.length) { text(c, A.error, 280, 120, { size: 15, color: SOFT, align: 'center', max: 520 }); } else {
      if (!p.even) for (let v = A.a; v <= A.b + A.st / 1e6; v += A.st) { line(c, [[A.X(v), TM - 5], [A.X(v), TM + 5]], INK, 1.8); text(c, Math.round(v) ? era(Math.round(v), A.bc) : A.bc === 'BC' ? 'AD 1' : '1 CE', A.X(v), TM + 16, { size: 12, color: SOFT, align: 'center', halo: true }); }
      A.events.forEach((e, i) => { const b = A.cards[i], up = b[1] < TM; line(c, [[A.xs[i], TM], [Math.min(b[0] + TW - 8, Math.max(b[0] + 8, A.xs[i])), up ? b[1] + TH : b[1]]], '#9db4e6', 1.6); });
      A.events.forEach((e, i) => { if (e.end !== null && !p.even) line(c, [[A.X(e.t), TM], [A.X(e.end), TM]], '#e07b00', 7); dot(c, A.xs[i], TM, 5.5, BLUE, '#fff'); });
      A.events.forEach((e, i) => {
        const b = A.cards[i], hid = p.hide !== 'none' && !isOpen(rt, i); box(c, b, hid ? HIDDEN : undefined); text(c, hid && p.hide === 'when' ? '?' : e.when, b[0] + TW / 2, b[1] + 11, { size: 13, bold: true, color: INK, align: 'center', max: TW - 8 });
        if (hid && p.hide === 'what') { text(c, '?', b[0] + TW / 2, b[1] + 30, { size: 17, bold: true, color: SOFT, align: 'center' }); return; }
        c.font = `11.5px ${FONT}`; wrap(e.what, TW - 10, (s) => c.measureText(s).width, 2).forEach((s, j, all) => text(c, s, b[0] + TW / 2, b[1] + (all.length > 1 ? 23.5 : 29) + j * 13, { size: 11.5, align: 'center', max: TW - 6 }));
      });
    }
    line(c, [[0, 332], [560, 332]], '#e5e7eb', 1); text(c, p.title || 'Timeline', 16, 353, { bold: true, size: 16, max: 380 }); const left = p.hide === 'none' ? 0 : A.events.filter((_, i) => !isOpen(rt, i)).length; text(c, left ? `Tap a card to show it. ${left} left.` : `${A.events.length} events`, 546, 353, { size: 13, color: SOFT, align: 'right' });
  },
};

// ---- maps ----
const MH = 326, FILE = new URL('../../../vendor/world-atlas-2.0.2/countries.json', import.meta.url);
const VIEWS = { World: null, Africa: [17, 2, 132], Asia: [88, 30, 150], Europe: [16, 54, 78], 'North America': [-92, 44, 132], 'South America': [-60, -22, 128], Oceania: [152, -23, 112] };
const FILLS = { yellow: '#ffd84d', orange: '#f9a15c', pink: '#f59ac0', red: '#ef7d78', purple: '#b79bea', blue: '#7fb0f2', green: '#8fd08a' };
let world = null, loading = null, failed = false; const drawn = new Map();
export function loadWorld() { return (loading ||= fetch(FILE).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((t) => { world = readTopo(t); failed = false; }).catch(() => { loading = null; failed = true; })); }
function view(p) {
  const one = p.view === 'one' ? findCountry(p.country, world.map((q) => q.name)) : null, key = p.view === 'one' ? `1:${one}` : p.view; if (drawn.has(key)) return drawn.get(key);
  let proj, k, dx = 280, dy = MH / 2, edge = null; const whole = !one && !VIEWS[p.view];
  if (whole) { k = Math.min(552 / (2 * equalEarth(180, 0)[0]), (MH - 6) / (2 * -equalEarth(0, 90)[1])); proj = equalEarth; edge = new Path2D(); for (let i = 0; i <= 72; i++) { const [x, y] = proj(180, -90 + i * 2.5); edge.lineTo(dx + x * k, dy + y * k); } for (let i = 72; i >= 0; i--) { const [x, y] = proj(-180, -90 + i * 2.5); edge.lineTo(dx + x * k, dy + y * k); } edge.closePath(); } else if (one) {
    const polys = world.find((q) => q.name === one).polys.map((q) => unwrap(q[0])), big = Math.max(...polys.map(area)), main = polys.filter((q) => area(q) > big * 0.04), first = polys.find((q) => area(q) === big), mean = (l, i) => (Math.min(...l.map((q) => q[i])) + Math.max(...l.map((q) => q[i]))) / 2;
    proj = around(mean(first, 0), mean(first, 1)); const pts = main.flat().map((q) => proj(...q)).filter(Boolean), xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); k = Math.min(500 / (x1 - x0), (MH - 36) / (y1 - y0)); dx -= ((x0 + x1) / 2) * k; dy -= ((y0 + y1) / 2) * k;
  } else { const [lon, lat, deg] = VIEWS[p.view]; proj = around(lon, lat); k = 560 / (4 * Math.sin((deg * Math.PI) / 720)); }
  const win = [4, 4, 556, MH - 4], shapes = [], at = (q) => [dx + q[0] * k, dy + q[1] * k];
  for (const { name, polys } of world) {
    const path = new Path2D(); let main = null, size = 0, seen = false;
    for (const rings of polys) rings.forEach((r) => {
      for (const off of whole ? [0, -360, 360] : [0]) {
        const flat = (whole ? unwrap(r).map(([x, y]) => proj(x + off, y)) : r.map((q) => proj(...q))); if (flat.includes(null)) return; const pts = flat.map(at); if (!pts.some(([x, y]) => x > -40 && x < 600 && y > -40 && y < MH + 40)) continue;
        pts.forEach((q, i) => (i ? path.lineTo(...q) : path.moveTo(...q))); path.closePath(); seen = true; const s = area(pts); if (s > size) { size = s; main = pts; }
      }
    });
    if (seen) { const m = main && middle(main, win); shapes.push({ name, path, size, at: m?.at || null, w: m?.w || 0 }); }
  }
  shapes.sort((a, b) => b.size - a.size); if (drawn.size > 12) drawn.clear(); const out = { shapes, edge, one }; drawn.set(key, out); return out;
}
function under(p, x, y) {
  if (!world || y > MH) return null; const v = view(p), c = ink(); if (v.edge && !c.isPointInPath(v.edge, x, y)) return null;
  const tiny = v.shapes.filter((s) => s.at && s.size < 60).map((s) => [Math.hypot(s.at[0] - x, s.at[1] - y), s]).sort((a, b) => a[0] - b[0])[0], hit = v.shapes.find((s) => c.isPointInPath(s.path, x, y, 'evenodd'));
  return hit && (!tiny || tiny[0] > 4) ? hit : tiny && tiny[0] < 9 ? tiny[1] : hit || null;
}
const askable = (p) => view(p).shapes.filter((s) => s.at && s.size > 25 && COUNTRIES.has(s.name) && (p.view === 'World' || COUNTRIES.get(s.name).continent === p.view)).map((s) => s.name);
function ask(p, rt) { rt.asked ||= []; let l = askable(p).filter((k) => !rt.asked.includes(k)); if (!l.length) { rt.ask = null; rt.done = rt.asked.length > 0; return; } if (p.view === 'World') l = l.slice(0, 60); rt.ask = l[Math.floor(Math.random() * l.length)]; rt.missed = false; rt.say = ''; }
const keyOf = (p) => `${p.view}|${p.names}`, fresh = (p, rt) => { if (rt.key !== keyOf(p)) { rt.key = keyOf(p); rt.open?.clear(); Object.assign(rt, { ask: null, asked: null, done: false, right: 0, last: null, say: '' }); } };
const map = {
  kit, label: 'Map', hint: 'World, continent or country: names, capitals, a quiz', H: 384, still: true, params: { view: 'World', country: 'India', names: 'tap', color: 'yellow', fill: {} }, ready: loadWorld,
  controls: (p) => [{ type: 'select', k: 'view', label: 'Show', options: [...Object.keys(VIEWS).map((k) => [k, k]), ['one', 'One country']] }, ...(p.view === 'one' ? [{ type: 'text', k: 'country', label: 'Country', placeholder: 'Country', error: world && !findCountry(p.country, world.map((q) => q.name)) ? 'No country with that name.' : '' }] : []),
    { type: 'select', k: 'names', label: 'Names', options: [['tap', 'Tap to show'], ['show', 'Show all that fit'], ['none', 'None'], ...(p.view === 'one' ? [] : [['find', 'Quiz: find the country']]), ['paint', 'Tap to colour in']] }, ...(p.names === 'paint' ? [{ type: 'select', k: 'color', label: 'Colour', options: Object.keys(FILLS).map((k) => [k, k[0].toUpperCase() + k.slice(1)]) }] : []),
    ...(p.names === 'tap' ? [{ type: 'acts', k: 'rv', list: [['do:hide', 'Hide names again']] }] : p.names === 'find' ? [{ type: 'acts', k: 'rv', list: [['do:next', 'Show the answer'], ['do:hide', 'Start again']] }] : []), ...(Object.keys(p.fill).length ? [{ type: 'acts', k: 'wipe', list: [['do:wipe', 'Clear the colours']] }] : []), { type: 'html', k: 'tip', html: 'Outlines from Natural Earth. Some borders are disputed: check the official map for your country before you print.' }],
  fix: (p, k) => (k === 'view' && p.view === 'one' && p.names === 'find' ? { names: 'tap' } : null),
  act(rt, p, a) { if (a === 'hide') { rt.key = null; fresh(p, rt); } if (a === 'next') this.next(p, rt); return a === 'wipe' ? { fill: {} } : null; },
  next(p, rt) { if (p.names !== 'find' || !rt.ask) return false; if (rt.shown) { rt.shown = false; ask(p, rt); return true; } rt.asked.push(rt.ask); rt.shown = true; rt.last = [rt.ask, false]; rt.say = 'Here it is. Tap the map to go on.'; return true; },
  tap(p, x, y, rt) {
    if (p.names === 'none' || p.names === 'show') return false; fresh(p, rt); if (p.names === 'find' && rt.shown && y < MH) { rt.shown = false; ask(p, rt); return true; }
    const s = under(p, x, y); if (!s) return false;
    if (p.names === 'paint') { const fill = { ...p.fill }; if (fill[s.name] === p.color) delete fill[s.name]; else fill[s.name] = p.color; rt.last = [s.name, true]; return { fill }; }
    if (p.names === 'tap') { flip(rt, s.name); rt.last = rt.open.has(s.name) ? [s.name, true] : null; return true; }
    if (!rt.ask) return true;
    if (s.name === rt.ask) { rt.asked.push(s.name); if (!rt.missed) rt.right = (rt.right || 0) + 1; rt.last = [s.name, true]; ask(p, rt); rt.say = `Yes, that was ${shownName(s.name)}.`; } else { rt.missed = true; rt.last = [s.name, false]; rt.say = `You tapped ${shownName(s.name)}. Look again.`; }
    return true;
  },
  draw(c, p, t, live, rt) {
    c.fillStyle = '#e4eff9'; c.fillRect(0, 0, 560, MH); if (!world) { if (!failed) loadWorld().then(() => this.redraw?.()); text(c, failed ? 'The map could not be loaded. Go online once, then open this board again.' : 'Loading the map…', 280, 160, { align: 'center', color: SOFT, max: 520 }); return; }
    fresh(p, rt); if (p.names === 'find' && !rt.ask && !rt.done && !rt.shown) ask(p, rt);
    const v = view(p); c.save(); c.beginPath(); c.rect(0, 0, 560, MH); c.clip(); if (v.edge) { c.fillStyle = '#fff'; c.fillRect(0, 0, 560, MH); c.fillStyle = '#e4eff9'; c.fill(v.edge); c.clip(v.edge); }
    const names = p.names === 'tap' ? v.shapes.filter((s) => isOpen(rt, s.name)) : p.names === 'show' ? v.shapes : p.names === 'find' && rt.last ? v.shapes.filter((s) => s.name === rt.last[0]) : [];
    for (const s of v.shapes) { const mark = p.names === 'find' && rt.last?.[0] === s.name ? (rt.last[1] ? '#8fd08a' : rt.shown ? '#ffd84d' : '#f3b0ac') : null; c.fillStyle = mark || FILLS[p.fill[s.name]] || (p.names === 'tap' && isOpen(rt, s.name) ? '#cfe0ff' : v.one && s.name !== v.one ? '#eceae4' : '#f7f1df'); c.fill(s.path, 'evenodd'); c.strokeStyle = v.one === s.name ? INK : '#8f978f'; c.lineWidth = v.one === s.name ? 1.8 : 0.8; c.lineJoin = 'round'; c.stroke(s.path); }
    if (!v.edge) for (const s of v.shapes) if (s.at && s.size < 12) { c.beginPath(); c.arc(...s.at, 4, 0, Math.PI * 2); c.strokeStyle = '#6b7280'; c.lineWidth = 1; c.stroke(); }
    const put = []; for (const s of names) { if (!s.at) continue; const t2 = shownName(s.name).replace(/ \(.*/, ''), size = p.names === 'show' ? 10.5 : 13; c.font = `600 ${size}px ${FONT}`; const w = c.measureText(t2).width, x = Math.min(556 - w / 2, Math.max(4 + w / 2, s.at[0])), b = [x - w / 2, s.at[1] - size * 0.6, w, size * 1.2]; if (p.names === 'show' && (w > s.w * 1.25 || put.some((q) => b[0] < q[0] + q[2] && b[0] + b[2] > q[0] && b[1] < q[1] + q[3] && b[1] + b[3] > q[1]))) continue; put.push(b); text(c, t2, x, s.at[1], { size, bold: true, align: 'center', halo: true }); }
    c.restore(); line(c, [[0, MH], [560, MH]], '#c9d3e4', 1);
    if (p.names === 'find') { const all = rt.asked?.length || 0; text(c, rt.done ? `Finished: ${rt.right || 0} of ${all} right first time.` : rt.shown ? shownName(rt.last[0]) : rt.ask ? `Find: ${shownName(rt.ask)}` : 'Nothing to find here.', 16, 346, { bold: true, size: 17 }); text(c, rt.say || 'Tap it on the map.', 16, 368, { size: 13, color: rt.last && rt.say && !rt.shown ? (rt.last[1] ? GREEN : RED) : SOFT }); text(c, all ? `${rt.right || 0} / ${all}` : '', 546, 346, { size: 16, bold: true, align: 'right' }); return; }
    const k = p.names === 'show' || p.names === 'none' ? null : rt.last?.[0], q = COUNTRIES.get(k); text(c, k ? shownName(k) : v.one ? (p.names === 'none' ? 'Which country is this?' : shownName(v.one)) : p.view === 'one' ? 'Type a country in the panel.' : p.view, 16, 346, { bold: true, size: 16 }); text(c, q ? `Capital: ${q.capital}` : k ? '' : p.names === 'tap' ? 'Tap a country to see its name and capital.' : p.names === 'paint' ? 'Tap a country to colour it in.' : 'Outlines: Natural Earth', 16, 367, { size: 13, color: SOFT, max: 530 });
  },
};
export const HUMANITIES = { timeline, map };
const i = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export default {
  id: 'humanities',
  install(app) {
    app.registerKit({ id: kit, label: 'History and geography', icon: kitIcons.humanities, about: 'Timelines from your dates, maps with names to hide and a find-the-country quiz' });
    map.redraw = () => app.invalidate('objects'); addSims(HUMANITIES);
    insertSims(app, 'History and geography', HUMANITIES, { timeline: i('<path d="M2 12h20M6 12V7M12 12v5M18 12V7"/><circle cx="6" cy="5.500" r="1.600"/><circle cx="12" cy="18.500" r="1.600"/><circle cx="18" cy="5.500" r="1.600"/>'), map: i('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3.500 3 3.500 15 0 18M12 3c-3.500 3-3.500 15 0 18"/>') });
  },
};
