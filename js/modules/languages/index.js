// Languages kit: mark the words and parts of a sentence, and vocabulary cards to flip.
import { kitIcons } from '../../core/toolicons.js';
import { addSims, insertSims } from '../sims/index.js';
import { isOpen, flip, openNext, inside, box, HIDDEN, revealRow } from '../sims/labels.js';
import { INK, SOFT, BLUE, line, text } from '../sims/draw.js';
import { FONT } from '../../core/editor.js';
import { wrap } from '../humanities/events.js';
import { splitWords, TYPES, PARTS, SHORT, tagOf, setTag, groups, readCards, shuffled } from './words.js';
const kit = 'languages'; let probe; const ink = () => (probe ||= document.createElement('canvas').getContext('2d'));

// ---- sentence ----
function rows(p) { // word places: the largest size at which the sentence fits
  const words = splitWords(p.text), c = ink(); let out;
  for (const size of [27, 23, 19, 16, 13]) { c.font = `600 ${size}px ${FONT}`; const gap = 12, rh = size * 1.3 + 62; let x = 0, r = 0; const l = words.map((w) => { const b = Math.min(520, Math.max(c.measureText(w).width + 6, 52)); if (x && x + b > 520) { x = 0; r++; } const q = { r, x, w: b }; x += b + gap; return q; }), n = r + 1; out = { size, rh, l, n, words }; if (n * rh <= 304) break; }
  const wide = Array(out.n).fill(0); out.l.forEach((q) => (wide[q.r] = Math.max(wide[q.r], q.x + q.w))); const top = Math.max(4, (308 - out.n * out.rh) / 2);
  out.l.forEach((q) => { q.x += (560 - wide[q.r]) / 2; q.y = top + q.r * out.rh + 34 + out.size * 0.65; }); return out;
}
const secrets = (p, R) => (p.quiz ? [...R.words.map((_, i) => (tagOf(p.tags, R.words, i) ? 'w' + i : null)).filter(Boolean), ...groups(R.words, p.parts).map((g) => 'p' + g.from)] : []);
const T = (l) => Object.fromEntries(l.map(([w, t], i) => [i, [w, t]]));
const sentence = {
  kit, label: 'Sentence diagram', hint: 'Mark each word as noun, verb, subject and so on', H: 372, still: true,
  params: { text: 'The young girl reads a book in the park.', quiz: false, tags: T([['The', 'det'], ['young', 'adj'], ['girl', 'noun'], ['reads', 'verb'], ['a', 'det'], ['book', 'noun'], ['in', 'prep'], ['the', 'det'], ['park.', 'noun']]), parts: T([['The', 'subj'], ['young', 'subj'], ['girl', 'subj'], ['reads', 'verb'], ['a', 'obj'], ['book', 'obj'], ['in', 'advl'], ['the', 'advl'], ['park.', 'advl']]) },
  controls(p, rt) {
    const words = splitWords(p.text), w = words[rt?.sel];
    return [{ type: 'area', k: 'text', label: 'Sentence' }, { type: 'check', k: 'quiz', label: 'Hide the answers until tapped' }, ...(p.quiz ? [revealRow] : w ? [{ type: 'html', k: 'h1', html: `Kind of word: <b>${w.replace(/[&<>]/g, '')}</b>` }, { type: 'acts', k: 'ty', list: [...Object.entries(TYPES).map(([k, v]) => ['do:w:' + k, v[0]]), ['do:w:', 'Clear']] }, { type: 'html', k: 'h2', html: 'Part of the sentence' }, { type: 'acts', k: 'pa', list: [...Object.entries(PARTS).map(([k, v]) => ['do:p:' + k, v[0]]), ['do:p:', 'Clear']] }] : []), { type: 'html', k: 'tip', html: p.quiz ? 'Tap a yellow box to show the answer.' : 'Tap a word, then choose what it is.' }];
  },
  tap(p, x, y, rt) {
    const R = rows(p);
    if (p.quiz) { const k = secrets(p, R).find((q) => inside(spot(R, p, q), x, y)); if (!k) return false; flip(rt, k); return true; }
    const i = R.l.findIndex((q) => inside([q.x - 4, q.y - R.size * 0.8, q.w + 8, R.size * 1.6 + 22], x, y)); if (i < 0) { if (rt.sel == null) return false; rt.sel = null; return true; } rt.sel = rt.sel === i ? null : i; return true;
  },
  next: (p, rt) => p.quiz && openNext(rt, secrets(p, rows(p))),
  act(rt, p, a) { if (a === 'next') { this.next(p, rt); return null; } if (a === 'hide') { rt.open?.clear(); return null; } const [, k, v] = /^(w|p):(.*)$/.exec(a), words = splitWords(p.text), i = rt.sel; if (words[i] === undefined) return null; if (k === 'w' && v && i + 1 < words.length) rt.sel = i + 1; return k === 'w' ? { tags: setTag(p.tags, words, i, v) } : { parts: setTag(p.parts, words, i, v) }; },
  draw(c, p, t, live, rt) {
    const R = rows(p); if (!R.words.length) { text(c, 'Type a sentence in the panel.', 280, 150, { align: 'center', color: SOFT, size: 16 }); return; }
    R.words.forEach((w, i) => {
      const q = R.l[i], k = tagOf(p.tags, R.words, i), hid = p.quiz && !isOpen(rt, 'w' + i); if (live && !p.quiz && rt.sel === i) box(c, [q.x - 3, q.y - R.size * 0.75, q.w + 6, R.size * 1.5], { fill: '#e4edff', stroke: BLUE });
      text(c, w, q.x + q.w / 2, q.y, { size: R.size, bold: true, align: 'center', max: q.w }); if (!k) return; const b = spot(R, p, 'w' + i); box(c, b, hid ? { ...HIDDEN, r: 5 } : { fill: TYPES[k][1], stroke: 'rgba(0,0,0,.12)', r: 5 }); text(c, hid ? '?' : SHORT[k] || TYPES[k][0], b[0] + b[2] / 2, b[1] + 9.5, { size: 12, align: 'center', max: b[2] - 4 });
    });
    for (const g of groups(R.words, p.parts)) { // a bracket over each part, one piece for each row
      const hid = p.quiz && !isOpen(rt, 'p' + g.from), col = hid ? '#d9b23c' : PARTS[g.type][1]; for (let r = R.l[g.from].r; r <= R.l[g.to].r; r++) { const l = R.l.filter((q, i) => i >= g.from && i <= g.to && q.r === r), x0 = l[0].x + 2, z = l[l.length - 1], x1 = z.x + z.w - 2, y = z.y - R.size * 0.75 - 6; line(c, [[x0, y + 5], [x0, y], [x1, y], [x1, y + 5]], col, 2); }
      const b = spot(R, p, 'p' + g.from); if (hid) { box(c, b, { ...HIDDEN, r: 5 }); text(c, '?', b[0] + b[2] / 2, b[1] + 9, { size: 13, bold: true, align: 'center' }); } else text(c, PARTS[g.type][0], b[0] + b[2] / 2, b[1] + 9, { size: 13, bold: true, color: col, align: 'center', max: b[2] + 14 });
    }
    line(c, [[0, 326], [560, 326]], '#e5e7eb', 1); const s = secrets(p, R), left = s.filter((k) => !isOpen(rt, k)).length; text(c, p.quiz ? (left ? `${s.length - left} of ${s.length} showing` : 'All showing') : 'Above: parts of the sentence. Below: kinds of word.', 16, 349, { size: 13, color: SOFT });
  },
};
function spot(R, p, key) { const i = +key.slice(1), q = R.l[i]; if (key[0] === 'w') return [q.x, q.y + R.size * 0.75, q.w, 18]; const g = groups(R.words, p.parts).find((k) => k.from === i), l = R.l.filter((w, k) => k >= g.from && k <= g.to && w.r === q.r), z = l[l.length - 1], w = z.x + z.w - q.x; return [q.x + 2, q.y - R.size * 0.75 - 27, w - 4, 18]; }

// ---- vocabulary cards ----
function cardsOf(p, rt) { const { cards, error } = readCards(p.data), n = cards.length, cols = n <= 4 ? 2 : n <= 9 ? 3 : n <= 12 ? 4 : 5, rws = Math.max(1, Math.ceil(n / cols)), g = 10, w = (548 - g * (cols + 1)) / cols, h = Math.min(100, (314 - g * (rws + 1)) / rws), order = rt?.order?.length === n ? rt.order : cards.map((_, i) => i), y0 = (318 - rws * (h + g) + g) / 2; return { cards, error, order, box: order.map((_, k) => [6 + g + (k % cols) * (w + g), y0 + Math.floor(k / cols) * (h + g), w, h]) }; }
const vocab = {
  kit, label: 'Vocabulary cards', hint: 'Type word pairs, then flip and shuffle the cards', H: 372, still: true, params: { title: 'Greetings', data: 'hello = hola\ngoodbye = adiós\nplease = por favor\nthank you = gracias\ngood morning = buenos días\ngood night = buenas noches', side: 'first' },
  controls: (p) => [{ type: 'text', k: 'title', label: 'Title', placeholder: 'Title' }, { type: 'area', k: 'data', label: 'Cards, one on each line', error: readCards(p.data).error }, { type: 'select', k: 'side', label: 'Show', options: [['first', 'First word, tap to flip'], ['second', 'Second word, tap to flip'], ['both', 'Both words']] }, ...(p.side === 'both' ? [] : [{ type: 'acts', k: 'rv', list: [['do:next', 'Flip next'], ['do:hide', 'Flip all back']] }]), { type: 'acts', k: 'mix', list: [['do:mix', 'Shuffle']] }, { type: 'html', k: 'tip', html: 'Works for any subject: a word and its meaning, a date and an event, a symbol and its name.' }],
  tap(p, x, y, rt) { if (p.side === 'both') return false; const v = cardsOf(p, rt), k = v.box.findIndex((b) => inside(b, x, y)); if (k < 0) return false; flip(rt, v.order[k]); return true; },
  next: (p, rt) => p.side !== 'both' && openNext(rt, cardsOf(p, rt).order),
  act(rt, p, a) { if (a === 'next') this.next(p, rt); else { rt.open?.clear(); if (a === 'mix') rt.order = shuffled(readCards(p.data).cards.length); } },
  draw(c, p, t, live, rt) {
    const v = cardsOf(p, rt); if (!v.cards.length) text(c, v.error, 280, 150, { align: 'center', color: SOFT, size: 15, max: 520 });
    const put = (s, b, y, size, o) => { let z = size, l; do { c.font = `600 ${z}px ${FONT}`; l = wrap(s, b[2] - 12, (q) => c.measureText(q).width, 9); z -= 1.5; } while (z > 9 && (l.length * z * 1.25 > o.room || l.some((q) => c.measureText(q).width > b[2] - 8))); l = l.slice(0, 4); l.forEach((q, i) => text(c, q, b[0] + b[2] / 2, y + (i - (l.length - 1) / 2) * (z + 1.5) * 1.2, { size: z + 1.5, bold: true, align: 'center', color: o.color, max: b[2] - 8 })); };
    v.order.forEach((k, i) => { const b = v.box[i], [f, s] = v.cards[k], up = isOpen(rt, k), flipped = p.side !== 'both' && up; box(c, b, flipped ? { fill: '#e6f6e2', stroke: '#8cc56f', r: 9 } : { fill: '#fff', stroke: '#9db4e6', r: 9 });
      if (p.side === 'both') { put(f, b, b[1] + b[3] * 0.28, 17, { room: b[3] * 0.42, color: INK }); line(c, [[b[0] + 12, b[1] + b[3] / 2], [b[0] + b[2] - 12, b[1] + b[3] / 2]], '#dfe3e9', 1); put(s, b, b[1] + b[3] * 0.74, 17, { room: b[3] * 0.42, color: BLUE }); } else put((p.side === 'first') === flipped ? s : f, b, b[1] + b[3] / 2, 20, { room: b[3] - 10, color: flipped ? '#1f6b2a' : INK }); });
    line(c, [[0, 326], [560, 326]], '#e5e7eb', 1); text(c, p.title || 'Vocabulary', 16, 349, { bold: true, size: 16, max: 380 }); if (p.side !== 'both') text(c, `${v.order.filter((k) => isOpen(rt, k)).length} of ${v.cards.length} flipped`, 546, 349, { size: 13, color: SOFT, align: 'right' });
  },
};
export const LANGUAGES = { sentence, vocab };
const i = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export default {
  id: 'languages',
  install(app) {
    app.registerKit({ id: kit, label: 'Languages', icon: kitIcons.languages, about: 'Sentence diagrams and vocabulary cards' }); addSims(LANGUAGES);
    insertSims(app, 'Languages', LANGUAGES, { sentence: i('<path d="M3 8V5h8v3M13 8V5h8v3M3 13h8M13 13h8"/><rect x="3" y="16.500" width="8" height="4" rx="1"/><rect x="13" y="16.500" width="8" height="4" rx="1"/>'), vocab: i('<rect x="3" y="7" width="13" height="13" rx="2"/><path d="M8 4h11a2 2 0 0 1 2 2v10M6.500 16l3-6 3 6M7.500 14h4"/>') });
  },
};
