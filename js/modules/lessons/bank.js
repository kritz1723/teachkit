// The Question bank window: find, add and change questions, pick some, and put them on the board as
// an exit quiz (answers under covers).
import { questions } from './store.js';
import { LEVELS, parseOptions, optionsText, filterQuestions, topicsOf, pickQuestions, layQuestions, bankFile, readBank } from './quiz.js';
import { newPage, uuid } from '../../core/scene.js';
import { migrate } from '../../core/format.js';
import { wrap } from '../../core/editor.js';
import { icons } from '../../core/icons.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const levels = (sel, any) => `${any ? '<option value="0">Any level</option>' : ''}${[1, 2, 3].map((l) => `<option value="${l}"${l === sel ? ' selected' : ''}>${LEVELS[l]}</option>`).join('')}`;

export class Bank {
  constructor(app) { this.app = app; this.picked = []; this.topic = ''; this.level = 0; this.find = ''; }

  async load() { try { this.list = (await questions.list()).sort((a, b) => b.created - a.created); } catch (e) { this.list = []; this.app.toast('The question bank cannot be opened in this browser.', 5000); } this.picked = this.picked.filter((id) => this.list.some((q) => q.id === id)); }

  frame(html, cls = '') {
    this.close();
    const el = this.el = document.createElement('div');
    el.className = 'fb-back'; el.innerHTML = `<div class="fb qb ${cls}" role="dialog" aria-modal="true" aria-labelledby="qb-h">${html}</div>`;
    document.body.appendChild(el);
    el.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') this.close(); });
    el.addEventListener('click', (e) => { if (e.target === el && !el.querySelector('form')) this.close(); });
    return el;
  }
  close() { this.el?.remove(); this.el = null; }

  async open() {
    await this.load();
    const n = this.list.length, topics = topicsOf(this.list);
    if (this.topic && !topics.includes(this.topic)) this.topic = '';
    const el = this.frame(`<h2 id="qb-h">Question bank</h2>
      <p class="fb-sub">Tick questions, or let ChalkLab pick, then make an exit quiz. Answers go under covers.</p>
      ${n ? `<div class="qb-bar"><input type="search" data-q="find" placeholder="Find a question" aria-label="Find a question" value="${esc(this.find)}">
        <select data-q="topic" aria-label="Topic"><option value="">All topics</option>${topics.map((t) => `<option${t === this.topic ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select><select data-q="level" aria-label="Level">${levels(this.level, true)}</select></div>
      <div class="qb-bar"><span>Pick</span><input type="number" data-q="n" min="1" max="20" value="${this.n || 3}" aria-label="How many"><button class="act" data-b="pick">Pick for me</button><button class="act" data-b="none">Untick all</button><span class="grow"></span><button class="act" data-b="add">New question</button></div>
      <div class="bk-list qb-list"></div>
      <label class="bk-check"><input type="checkbox" data-q="one"${this.one ? ' checked' : ''}> One question per page</label>`
        : '<p class="qb-none">No questions yet. Type one here, or on the board select a problem (from a book, or your own drawing) and choose <b>Save as a question</b>.</p>'}
      <p class="fb-status" role="status"></p>
      <div class="fb-row wrap"><button class="act" data-b="in">Open bank file</button><button class="act" data-b="ready">Load CBSE Physics</button>${n ? '<button class="act" data-b="out">Save bank to file</button>' : ''}<span class="grow"></span><button class="act" data-b="close">Close</button>${n ? '<button class="act primary" data-b="quiz">Make exit quiz</button>' : '<button class="act primary" data-b="add">New question</button>'}</div>
      <input type="file" accept=".json,application/json" hidden>`);
    const file = el.querySelector('input[type=file]');
    file.addEventListener('change', () => this.bring(file.files[0]));
    el.addEventListener('input', (e) => {
      const k = e.target.dataset.q; if (!k) return;
      if (k === 'one') this.one = e.target.checked; else if (k === 'n') this.n = Math.max(1, Math.min(20, +e.target.value || 1)); else { this[k] = k === 'level' ? +e.target.value : e.target.value; this.rows(); }
    });
    el.addEventListener('change', (e) => { const id = e.target.dataset.tick; if (!id) return; if (e.target.checked) this.picked.push(id); else this.picked = this.picked.filter((x) => x !== id); this.count(); });
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-b]'); if (b) this.act(b.dataset.b, b.dataset.id); });
    if (n) this.rows();
    el.querySelector('.primary').focus();
  }
  rows() {
    const l = filterQuestions(this.list, this);
    this.el.querySelector('.qb-list').innerHTML = l.map((q) => `<div class="bk-item qb-item"><label><input type="checkbox" data-tick="${q.id}"${this.picked.includes(q.id) ? ' checked' : ''}>
      ${q.kind === 'board' ? `<img src="${esc(q.thumb)}" alt="${esc(q.text || 'Question from the board')}">` : `<span>${esc(q.text)}</span>`}<em>${esc([q.topic, LEVELS[q.level], q.options.length ? 'choices' : ''].filter(Boolean).join(' · '))}</em></label>
      <button class="card-act" data-b="edit" data-id="${q.id}" title="Change" aria-label="Change this question">${icons.edit}</button><button class="card-act" data-b="del" data-id="${q.id}" title="Delete" aria-label="Delete this question">${icons.trash}</button></div>`).join('') || '<p class="tip qb-none">No question matches.</p>';
    this.count();
  }
  count() { const n = this.picked.length, b = this.el.querySelector('[data-b=quiz]'); b.disabled = !n; b.textContent = n ? `Make exit quiz (${n})` : 'Make exit quiz'; }
  say(t) { const s = this.el?.querySelector('.fb-status'); if (s) s.textContent = t; }

  async act(k, id) {
    const q = this.list.find((x) => x.id === id);
    if (k === 'close') this.close();
    if (k === 'add') this.edit();
    if (k === 'edit') this.edit(q);
    if (k === 'none') { this.picked = []; this.rows(); }
    if (k === 'pick') { const from = filterQuestions(this.list, this), want = this.n || 3; this.picked = pickQuestions(from, want).map((x) => x.id); this.rows(); this.say(from.length < want ? `Only ${from.length} question${from.length === 1 ? '' : 's'} to pick from.` : 'Picked the ones you have not used for longest.'); }
    if (k === 'del' && confirm('Delete this question from the bank? Boards that already use it keep it.')) { await questions.remove(id); await this.open(); }
    if (k === 'in') this.el.querySelector('input[type=file]').click();
    if (k === 'ready') this.ready();
    if (k === 'back') this.open();
    if (k.startsWith('load:')) await this.loadReady(k.slice(5));
    if (k === 'out') this.app.download(new Blob([bankFile(this.list)], { type: 'application/json' }), 'question-bank.chalklab-questions.json');
    if (k === 'quiz') this.quiz(this.picked.map((x) => this.list.find((y) => y.id === x)).filter(Boolean));
  }
  async bring(f) {
    if (!f) return;
    try { await this.take(await f.text()); } catch (e) { this.say(e.message); }
  }
  // Add the questions in a bank file's text; ones already here are left as they are.
  async take(text) {
    const l = readBank(text), have = new Set(this.list.map((q) => q.id)), more = l.filter((q) => !have.has(q.id));
    await questions.put(...more); await this.open();
    this.say(`Added ${more.length} question${more.length === 1 ? '' : 's'}.${l.length > more.length ? ` ${l.length - more.length} were already here.` : ''}`);
  }
  // The question sets that come with the app.
  ready() {
    const el = this.frame(`<h2 id="qb-h">CBSE Physics</h2>
      <p class="fb-sub">Written for ChalkLab, not taken from NCERT or CBSE papers. Check them before class.</p>
      <div class="fb-row wrap">${[11, 12].map((c) => `<button class="act" data-b="load:${c}-questions">Class ${c}: multiple choice</button><button class="act" data-b="load:${c}-problems">Class ${c}: problems</button>`).join('')}</div>
      <p class="fb-status" role="status"></p>
      <div class="fb-row"><button class="act" data-b="back">Back</button></div>`);
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-b]'); if (b) this.act(b.dataset.b); });
    el.querySelector('[data-b]').focus();
  }
  async loadReady(name) {
    this.say('Loading\u2026');
    try {
      const res = await fetch(new URL(`./banks/cbse-${name}.json`, import.meta.url));
      if (!res.ok) throw new Error();
      await this.take(await res.text());
    } catch { this.say('Could not load these questions. Check your connection and try again.'); }
  }

  // add or change one; `seed` is a question being made from the board
  async edit(q, seed) {
    if (!this.list) await this.load();
    const c = q || seed || { kind: 'text', topic: this.topic, level: 2, text: '', options: [], right: null, answer: '' }, board = c.kind === 'board';
    const el = this.frame(`<form><h2 id="qb-h">${q ? 'Change question' : board ? 'Save as a question' : 'New question'}</h2>
      ${board ? `<img class="qb-pic" src="${esc(c.thumb)}" alt="The question"><p class="fb-sub">Covers you selected with it stay with it. Or type the answer below.</p><label class="qb-f">Words to find it by<input type="text" name="text" maxlength="300" value="${esc(c.text)}"></label>`
        : `<label class="qb-f">Question<textarea name="text" rows="3" maxlength="4000" required>${esc(c.text)}</textarea></label><label class="qb-f">Choices, one per line, with * before the right one (optional)<textarea name="options" rows="4" placeholder="Paris&#10;*Rome&#10;Berlin">${esc(optionsText(c))}</textarea></label>`}
      <label class="qb-f">Answer or explanation (optional)<textarea name="answer" rows="2" maxlength="4000">${esc(c.answer)}</textarea></label>
      <div class="qb-bar"><input type="text" name="topic" list="qb-topics" maxlength="80" placeholder="Topic" aria-label="Topic" value="${esc(c.topic)}"><datalist id="qb-topics">${topicsOf(this.list).map((t) => `<option value="${esc(t)}">`).join('')}</datalist><select name="level" aria-label="Level">${levels(c.level)}</select></div>
      <p class="fb-status bad" role="alert"></p><div class="fb-row"><button type="button" class="act" data-x>Cancel</button>${q || board ? '' : '<button class="act" value="more">Save and add another</button>'}<button class="act primary" value="save">Save</button></div></form>`);
    const f = el.querySelector('form');
    el.querySelector('[data-x]').addEventListener('click', () => (seed ? this.close() : this.open()));
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const text = f.elements.text.value.trim();
      if (!board && !text) return;
      const out = { id: uuid(), v: 1, objs: [], assets: {}, w: 1, h: 1, thumb: '', created: Date.now(), used: 0, ...c, text, ...(board ? { options: [], right: null } : parseOptions(f.elements.options.value)), answer: f.elements.answer.value.trim(), topic: f.elements.topic.value.trim(), level: +f.elements.level.value };
      try { await questions.put(out); } catch (err) { el.querySelector('.fb-status').textContent = 'Could not save: ' + err.message; return; }
      this.topic = seed ? this.topic : out.topic && this.topic ? out.topic : this.topic;
      if (e.submitter?.value === 'more') { await this.load(); this.edit(null, null, this.seedTopic = out.topic); this.el.querySelector('[name=topic]').value = out.topic; return; }
      if (seed) { this.close(); this.app.toast('Saved in your question bank (Insert > Question bank).', 4000); } else this.open();
    });
    f.elements[board ? 'answer' : 'text'].focus();
  }

  // Make a question from what is selected on the board, with the covers and pictures it uses.
  async fromSelection(objs) {
    const app = this.app, pgObjs = app.page.objects, ids = new Set(objs.map((o) => o.id));
    const box = (l) => l.reduce((b, o) => { const c = app.prep(o)?.bounds; return c ? { x0: Math.min(b.x0, c.x0), y0: Math.min(b.y0, c.y0), x1: Math.max(b.x1, c.x1), y1: Math.max(b.y1, c.y1) } : b; }, { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity });
    let b = box(objs);
    for (const o of pgObjs) { const c = o.type === 'cover' && app.prep(o).bounds; if (c && c.x0 >= b.x0 - 12 && c.y0 >= b.y0 - 12 && c.x1 <= b.x1 + 12 && c.y1 <= b.y1 + 12) ids.add(o.id); }
    const away = new Set(pgObjs.map((o) => o.id).filter((id) => !ids.has(id))), keep = [];
    for (const o of pgObjs) { // links to things that stay behind are cut, as if those had been deleted
      if (!ids.has(o.id)) continue;
      const r = app.types.get(o.type)?.onDeleted?.(o, away, app);
      if (r !== 'remove') keep.push({ ...structuredClone(o), ...(r || {}) });
    }
    if (!keep.length) { app.toast('Select the whole question first.'); return; }
    b = box(keep); await app.ready();
    const at = keep.map((o) => ({ ...o, ...this.move(o, -b.x0, -b.y0) })), assets = {}, w = b.x1 - b.x0, h = b.y1 - b.y0, k = Math.min(2, 520 / w, 320 / h);
    for (const o of keep) if (o.asset && app.note.assets[o.asset]) assets[o.asset] = app.note.assets[o.asset];
    const cv = document.createElement('canvas'), only = new Set(keep.map((o) => o.id)), hid = app.hidden; cv.width = Math.max(1, Math.ceil(w * k)); cv.height = Math.max(1, Math.ceil(h * k));
    const ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.setTransform(k, 0, 0, k, -b.x0 * k, -b.y0 * k);
    app.hidden = new Set(pgObjs.filter((o) => !only.has(o.id)).map((o) => o.id));
    app.covers.as('closed', () => app.drawObjects(ctx, b, true)); app.hidden = hid;
    await this.load();
    const words = keep.map((o) => o.text || o.title || '').filter(Boolean).join(' ').slice(0, 200);
    this.edit(null, { kind: 'board', topic: this.topic, level: 2, text: words, options: [], right: null, answer: '', objs: at, assets, w, h, thumb: cv.toDataURL('image/png') });
  }
  move(o, dx, dy) { return this.app.types.get(o.type)?.translate?.(o, dx, dy) || {}; }

  // Put questions on new pages after this one (or on this one if it is empty): one undo step.
  async quiz(qs) {
    const app = this.app, note = app.note, env = { wrap, move: (o, x, y) => this.move(o, x, y), cover: app.style.cover.color };
    const types = app.types, ready = qs.map((q) => (q.kind === 'board' ? { ...q, objs: migrate({ v: q.v || 1, pages: [{ objects: structuredClone(q.objs) }] }, types).pages[0].objects } : q));
    const title = (t) => ({ id: uuid(), type: 'text', x: 0, y: 0, text: t, size: 40, color: '#1f5bd8' });
    const groups = this.one ? ready.map((q, i) => ({ qs: [q], first: i + 1 })) : [{ qs: ready, first: 1 }];
    const pages = groups.map((g) => { const p = newPage(app.page.bg); p.objects = [title('Exit quiz'), ...layQuestions(g.qs, env, { y: 84, first: g.first }).objs]; return p; });
    for (const q of ready) for (const [id, a] of Object.entries(q.assets || {})) app.addAsset(id, a);
    const here = !app.page.objects.length, at = app.pageIndex, cmds = pages.map((p, i) => (here && !i ? null : { op: 'addPage', pageObj: p, index: at + i + (here ? 0 : 1) })).filter(Boolean);
    if (here) cmds.unshift(...pages[0].objects.map((obj) => ({ op: 'add', page: app.page.id, obj })));
    this.close(); this.picked = [];
    app.exec({ op: 'batch', cmds });
    const start = here ? at : at + 1;
    for (let i = pages.length - 1; i >= 0; i--) { app.goToPage(start + i); app.fitToContent(); }
    app.setTool('pen');
    const now = Date.now(); questions.put(...qs.map((q) => ({ ...q, used: now }))).catch(() => {});
    app.toast(app.covers.list().length ? 'Quiz ready. Press Reveal next to show each answer.' : 'Quiz ready.', 5000);
    return note;
  }
}
