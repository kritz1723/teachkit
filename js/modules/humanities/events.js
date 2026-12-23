// Reading a list of dates. Pure, runnable under node --test.
const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'], Y = '(?:(AD)\\s*)?(\\d{1,6})\\s*(BCE|BC|CE|AD)?';
const RE = new RegExp(`^(c\\.?\\s*)?(?:(?:(\\d{1,2})\\s+)?([A-Za-z]{3,9})\\.?\\s+)?${Y}(?:\\s*(?:-|–|—|to)\\s*${Y})?(?=[\\s:,.–—-]|$)[\\s:,.–—-]*(.*)$`, 'i');
export const era = (y, bc = 'BC') => (y < 0 ? `${-y} ${bc}` : String(y));
// one event on each line: "1066 Battle of Hastings", "1939-45 Second World War", "44 BC Caesar is killed", "15 August 1947 India is independent"
export function readEvents(text) {
  const out = [], errors = []; let bc = 'BC';
  for (const raw of String(text || '').split(/\n/).map((s) => s.trim()).filter(Boolean).slice(0, 40)) {
    const m = RE.exec(raw), mon = m?.[3] ? MON.indexOf(m[3].slice(0, 3).toLowerCase()) : -1;
    if (!m || (m[3] && mon < 0)) { errors.push(raw); continue; }
    const [, circa, day, , , y1, e1, , y2, e2, what] = m, is = (e) => /^BC/i.test(e || ''); if (/BCE/i.test(raw)) bc = 'BCE';
    let a = +y1, b = y2 ? +y2 : null, neg = is(e1);
    if (b !== null) { if (!e1 && is(e2)) neg = true; if (!neg && !is(e2) && b < a && y2.length < y1.length) b = +(y1.slice(0, y1.length - y2.length) + y2); if (is(e2) || (neg && !e2 && b < a)) b = -b; }
    if (neg) a = -a; if (b !== null && b < a) [a, b] = [b, a];
    const part = mon >= 0 ? (mon + (day ? (Math.min(31, +day) - 1) / 31 : 0.5)) / 12 : 0;
    out.push({ t: a + part, end: b, circa: !!circa, when: (circa ? 'c. ' : '') + (mon >= 0 ? `${day ? +day + ' ' : ''}${MON[mon][0].toUpperCase()}${MON[mon].slice(1)} ` : '') + (b !== null ? (a < 0 && b < 0 ? `${-a}–${era(b, bc)}` : `${era(a, bc)}–${b}`) : era(a, bc)), what: what.trim() });
  }
  out.sort((p, q) => p.t - q.t); return { events: out, bc, error: errors.length ? `No date in "${errors[0].slice(0, 30)}". Start each line with a year.` : out.length ? '' : 'Write one event on each line, starting with the year.' };
}
// Cards above and below the line. xs: where each event is; -> [{ x: left edge, lane }], lanes 0 up, 1 down, 2 further up, ...
export function place(xs, w, x0, x1, lanes = 6, gap = 6) {
  const ends = Array(lanes).fill(-1e9); let last = 1;
  return xs.map((x) => {
    const want = Math.min(x1 - w, Math.max(x0, x - w / 2)), order = Array.from({ length: lanes }, (_, i) => i).sort((a, b) => (a >> 1) - (b >> 1) || ((a + last) % 2 === 1 ? -1 : 1));
    let k = order.find((i) => ends[i] + gap <= want), at = want; if (k === undefined) { k = order.reduce((p, i) => (ends[i] < ends[p] ? i : p)); at = Math.min(x1 - w, ends[k] + gap); }
    ends[k] = at + w; last = k % 2; return { x: at, lane: k };
  });
}
export function wrap(t, max, width, lines) { const out = ['']; for (const w of t.split(/\s+/)) { const q = out[out.length - 1]; if (q && width(`${q} ${w}`) > max) out.push(w); else out[out.length - 1] = q ? `${q} ${w}` : w; } if (out.length > lines) { out.length = lines; out[lines - 1] += '…'; } return out; }
