// Questions, picking them, and laying them out. Pure, runnable under node --test.
//   question { id, v, topic, level: 1|2|3, kind: 'text'|'board', text, options: [], right: index|null,
//              answer, objs: [], assets: {}, w, h, thumb, created, used }
// 'text' questions are typed; 'board' ones keep the board objects they were saved from.
import { uuid } from '../../core/scene.js';

export const LEVELS = ['', 'Easy', 'Medium', 'Hard'];
export const LETTERS = 'ABCDEFGH';
const INK = '#1d1d1f', SOFT = '#5b6470', GREEN = '#1b7a35';

// "Paris / *Rome / Berlin", one per line; a * marks the right one
export function parseOptions(s) {
  const lines = String(s || '').split('\n').map((l) => l.trim()).filter((l) => l && l !== '*').slice(0, 8), at = lines.findIndex((l) => l.startsWith('*'));
  return { options: lines.map((l) => l.replace(/^\*\s*/, '')), right: at < 0 ? null : at };
}
export const optionsText = (q) => q.options.map((o, i) => (i === q.right ? '*' : '') + o).join('\n');
export function answerOf(q) {
  const pick = q.right !== null && q.right !== undefined && q.options?.[q.right] !== undefined ? `${LETTERS[q.right]}. ${q.options[q.right]}` : '';
  return [pick, q.answer].filter(Boolean).join('\n');
}
export function filterQuestions(list, { topic = '', level = 0, find = '' } = {}) {
  const words = find.toLowerCase().split(/\s+/).filter(Boolean);
  return list.filter((q) => (!topic || q.topic === topic) && (!level || q.level === level) && words.every((w) => `${q.topic} ${q.text} ${(q.options || []).join(' ')} ${q.answer}`.toLowerCase().includes(w)));
}
export const topicsOf = (list) => [...new Set(list.map((q) => q.topic).filter(Boolean))].sort((a, b) => a.localeCompare(b));
// n questions, the ones not used for longest first, in a mixed order
export function pickQuestions(list, n, rnd = Math.random) {
  return list.map((q) => [q.used || 0, rnd(), q]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, n).map((x) => [rnd(), x[2]]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
}
// New ids everywhere, also where one object names another (wires, connectors)
export function freshIds(objs) {
  let s = JSON.stringify(objs);
  for (const o of objs) s = s.replaceAll(JSON.stringify(o.id), JSON.stringify(uuid()));
  return JSON.parse(s);
}

// Questions one under another from (0, y). env: { wrap(text, size, width) -> [lines], move(obj, dx, dy) -> patch, cover: colour }
export function layQuestions(qs, env, { y = 0, first = 1, width = 760, size = 28, answers = true } = {}) {
  const objs = [], add = (o) => { objs.push({ id: uuid(), ...o }); return o; }, IN = 52;
  const say = (text, x, w, color, sz = size) => { const lines = env.wrap(text, sz, w); add({ type: 'text', x, y, text: lines.join('\n'), size: sz, color }); y += lines.length * sz * 1.25; };
  qs.forEach((q, i) => {
    add({ type: 'text', x: 0, y, text: `${first + i}.`, size, color: INK });
    if (q.kind === 'board') { for (const o of freshIds(q.objs)) objs.push({ ...o, ...env.move(o, IN, y) }); y += q.h; } else {
      say(q.text, IN, width - IN, INK);
      q.options.forEach((o, k) => { y += 8; add({ type: 'text', x: IN + 6, y, text: `${LETTERS[k]}.`, size: size - 2, color: SOFT }); say(o, IN + 46, width - IN - 46, INK, size - 2); });
    }
    const ans = answers && answerOf(q);
    if (ans) {
      y += 18; const lines = env.wrap(ans, size - 2, width - IN - 24), h = Math.ceil(lines.length * (size - 2) * 1.25);
      add({ type: 'text', x: IN + 12, y: y + 8, text: lines.join('\n'), size: size - 2, color: GREEN }); add({ type: 'cover', x: IN, y, w: width - IN, h: h + 16, color: env.cover }); y += h + 16;
    }
    y += 44;
  });
  return { objs, y };
}

// ---- moving a bank between devices ----
export const BANK_KIND = 'chalklab-questions';
export const bankFile = (list) => JSON.stringify({ kind: BANK_KIND, v: 1, questions: list });
export function readBank(text) {
  let d; try { d = JSON.parse(text); } catch { throw new Error('This file cannot be read.'); }
  if (d?.kind !== BANK_KIND || !Array.isArray(d.questions)) throw new Error('This is not a ChalkLab question bank file.');
  return d.questions.map(clean).filter(Boolean);
}
export function clean(q) {
  if (!q || typeof q !== 'object') return null;
  const kind = q.kind === 'board' ? 'board' : 'text', s = (v, n) => String(v ?? '').slice(0, n), options = kind === 'text' && Array.isArray(q.options) ? q.options.map((o) => s(o, 400)).slice(0, 8) : [];
  if (kind === 'text' ? !s(q.text, 4000).trim() : !(Array.isArray(q.objs) && q.objs.length && q.objs.every((o) => o && o.type && o.id))) return null;
  return { id: s(q.id, 60).replace(/[^\w-]/g, '') || uuid(), v: 1, topic: s(q.topic, 80).trim(), level: [1, 2, 3].includes(q.level) ? q.level : 2, kind, text: s(q.text, 4000), options, right: Number.isInteger(q.right) && q.right >= 0 && q.right < options.length ? q.right : null, answer: s(q.answer, 4000),
    objs: kind === 'board' ? q.objs : [], assets: kind === 'board' && q.assets && typeof q.assets === 'object' ? q.assets : {}, w: Math.max(1, +q.w || 1), h: Math.max(1, +q.h || 1), thumb: /^data:image\/png;base64,[\w+/=]+$/.test(q.thumb) ? q.thumb : '', created: +q.created || Date.now(), used: +q.used || 0 };
}
