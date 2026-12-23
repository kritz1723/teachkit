// Words, tags and card lists for the languages kit. Pure, runnable under node --test.
export const splitWords = (s) => String(s || '').trim().split(/\s+/).filter(Boolean).slice(0, 40);
export const TYPES = { noun: ['Noun', '#cfe0ff'], pronoun: ['Pronoun', '#dcd0f5'], verb: ['Verb', '#ffd0cc'], adj: ['Adjective', '#cdeec6'], adv: ['Adverb', '#ffe2bd'], det: ['Article or determiner', '#e3e6ea'], prep: ['Preposition', '#c6ecec'], conj: ['Conjunction', '#eddcc9'], other: ['Other', '#fbd3e4'] };
export const PARTS = { subj: ['Subject', '#1f5bd8'], verb: ['Verb', '#d62828'], obj: ['Object', '#2a9d3a'], iobj: ['Indirect object', '#0f7c86'], comp: ['Complement', '#7b3fe4'], advl: ['Adverbial', '#c26a00'] };
export const SHORT = { det: 'Article', prep: 'Prep.', conj: 'Conj.', pronoun: 'Pronoun' };
// a tag belongs to a word, not a place: change the sentence and tags of words that stayed in place are kept
export const tagOf = (tags, words, i) => (tags?.[i]?.[0] === words[i] ? tags[i][1] : null);
export function setTag(tags, words, i, v) { const out = {}; words.forEach((w, k) => { const t = k === i ? v : tagOf(tags, words, k); if (t) out[k] = [w, t]; }); return out; }
export function groups(words, parts) { const out = []; words.forEach((_, i) => { const t = tagOf(parts, words, i), q = out[out.length - 1]; if (!t) return; if (q && q.type === t && q.to === i - 1) q.to = i; else out.push({ type: t, from: i, to: i }); }); return out; }
// "hello = hola" on each line -> pairs
export function readCards(text) { const cards = [], bad = []; for (const s of String(text || '').split('\n').map((q) => q.trim()).filter(Boolean)) { const m = /^(.+?)\s*(?:=|\t|:|\s[-–—]\s)\s*(.+)$/.exec(s); if (m) cards.push([m[1].trim(), m[2].trim()]); else bad.push(s); } return { cards: cards.slice(0, 20), error: bad.length ? `Write "${bad[0].slice(0, 24)} = meaning".` : cards.length > 20 ? 'Only the first 20 cards fit. Add a second set for the rest.' : cards.length ? '' : 'Write one card on each line, like hello = hola.' }; }
export function shuffled(n, rnd = Math.random) { const l = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }
