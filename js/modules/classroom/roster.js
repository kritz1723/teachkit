// Names, turns, teams and time. Pure, runnable under node --test.
export function parseNames(text) {
  const seen = new Set(), out = [];
  for (const raw of String(text || '').split(/[\n,;\t]+/)) {
    const n = raw.replace(/^\s*\d+[.)]\s+/, '').replace(/\s+/g, ' ').trim().slice(0, 60), k = n.toLowerCase(); // "1. Asha" from a pasted list
    if (n && !seen.has(k)) { seen.add(k); out.push(n); }
  }
  return out.slice(0, 200);
}
export function shuffle(list, rnd = Math.random) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// r: { names, away:[], had:[] }. Picks someone present who has not had a turn; when all have, a new
// round starts (and does not begin with the person who was just picked).
export function pickName(r, rnd = Math.random) {
  const here = r.names.filter((n) => !r.away.includes(n));
  if (!here.length) return null;
  let left = here.filter((n) => !r.had.includes(n)), had = r.had, fresh = false;
  if (!left.length) {
    const last = r.had[r.had.length - 1];
    left = here.length > 1 ? here.filter((n) => n !== last) : here; had = []; fresh = true;
  }
  const name = left[Math.floor(rnd() * left.length)];
  return { name, had: [...had, name], fresh, left: here.filter((n) => n !== name && !had.includes(n)).length };
}
// Even teams: sizes differ by one at most.
export function makeTeams(names, count, rnd = Math.random) {
  const n = Math.max(1, Math.min(count, names.length)), out = Array.from({ length: n }, () => []);
  shuffle(names, rnd).forEach((x, i) => out[i % n].push(x));
  return out;
}
export function clock(ms, up = false) {
  const s = Math.max(0, up ? Math.floor(ms / 1000) : Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), p = (v) => String(v).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(s % 60)}` : `${m}:${p(s % 60)}`;
}

// Class lists, kept in this browser only (never in boards, files or Drive), one set per signed-in
// teacher. away, had and teams are for today: another day starts fresh.
const KEY = 'chalklab.names.v1';
export class Roster {
  constructor(store = globalThis.localStorage, who = () => '', today = () => new Date().toDateString()) { this.store = store; this.who = who; this.today = today; }
  all() { try { const v = JSON.parse(this.store.getItem(KEY) || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } }
  mine() { return this.all()[this.who()] || {}; }
  put(fn) { const a = this.all(), me = this.who(); a[me] = a[me] || {}; fn(a[me]); try { this.store.setItem(KEY, JSON.stringify(a)); return true; } catch { return false; } }
  get(cls) {
    const e = this.mine()[cls] || {}, now = e.day === this.today();
    return { names: e.names || [], away: now ? e.away || [] : [], had: now ? e.had || [] : [], teams: now ? e.teams || [] : [] };
  }
  set(cls, patch) { const v = { ...this.get(cls), ...patch, day: this.today() }; return this.put((m) => { m[cls] = v; }); }
  rename(from, to) { this.put((m) => { if (m[from]) { m[to] = m[from]; delete m[from]; } }); }
  remove(cls) { this.put((m) => { delete m[cls]; }); }
}
