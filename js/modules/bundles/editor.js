// The bundle window: what is in it on one side, everything that can be added on the other. Saves as you go.
import { subjects, sections, matches } from '../../core/catalog.js';
import { classes, askNewClass } from '../../shell/classes.js';
import { icons } from '../../core/icons.js';
import { uuid } from '../../core/scene.js';
import { item, blank, move, headOf, minutesOf } from './model.js';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const s = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, UP = s('<path d="M12 19V5M6 11l6-6 6 6"/>'), DOWN = s('<path d="M12 5v14M6 13l6 6 6-6"/>'), CROSS = s('<path d="M6 6l12 12M18 6L6 18"/>'), NOTE = s('<path d="M5 3h10l4 4v14H5zM8.500 11h7M8.500 15h5"/>');

export class Editor {
  constructor(app, all) { this.app = app; this.all = all; this.find = ''; }

  async open(b) {
    this.b = b ? structuredClone(b) : blank({ cls: this.app.settings.get().homeClass || '' }); this.fresh = !b; this.notes = new Set(b?.items.filter((x) => x.note).map((x) => x.uid));
    this.names = classes.list(await this.app.storage.listNotes().catch(() => []));
    if (this.b.cls && !this.names.includes(this.b.cls)) this.names.push(this.b.cls);
    const el = this.el = document.createElement('div'); el.className = 'fb-back';
    el.innerHTML = `<div class="fb bd" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="bd-h">
      <div class="bd-top"><h2 id="bd-h">${b ? 'Bundle' : 'New bundle'}</h2><span class="fb-status" role="status"></span><button class="btn" data-bd="close" title="Close" aria-label="Close">${CROSS}</button></div>
      <div class="bd-head"><label><span>Name</span><input type="text" data-f="title" maxlength="80" placeholder="For example: Ohm's law, first lesson"></label>
        <label><span>Class</span><select data-f="cls"></select></label><label><span>Day</span><input type="date" data-f="date"></label></div>
      <div class="bd-cols"><section class="bd-list" aria-label="In this bundle"><h3></h3><ol></ol></section>
        <section class="bd-add"><h3>Add to it</h3>
          <div class="bd-quick"><button class="act" data-bd="page">Empty page</button><button class="act" data-bd="own">This page of my open board</button></div>
          <select data-f="from" aria-label="Subject or chapter"></select><input type="search" class="find" data-f="find" placeholder="Search everything" aria-label="Search everything">
          <div class="bd-from"></div></section></div>
      <div class="fb-row wrap">${b ? '<button class="act" data-bd="copy">Make a copy</button><button class="act" data-bd="del">Delete</button>' : ''}<span class="grow"></span><button class="act" data-bd="panel">Use on the open board</button><button class="act primary" data-bd="make">Make the lesson board</button></div></div>`;
    document.body.appendChild(el);
    const f = (k) => el.querySelector(`[data-f=${k}]`); f('title').value = this.b.title; f('date').value = this.b.date; this.classList();
    el.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') this.close(); });
    el.addEventListener('click', (e) => { const q = e.target.closest('[data-bd]'); if (q) this.act(q.dataset.bd, q.dataset.i); });
    el.addEventListener('input', (e) => this.input(e)); el.addEventListener('change', (e) => this.change(e));
    this.sources(); this.list(); if (!b) f('title').focus();
  }
  classList() { this.el.querySelector('[data-f=cls]').innerHTML = `<option value="">No class</option>${this.names.map((c) => `<option${c === this.b.cls ? ' selected' : ''}>${esc(c)}</option>`).join('')}<option value="\u0001new">New class…</option>`; }

  // ---- what can be added ----
  sources() {
    this.subs = subjects(this.app).filter((x) => x.id !== 'bundles'); const last = this.app.settings.get(), sel = this.el.querySelector('[data-f=from]');
    const plain = this.subs.filter((x) => !x.parts), byPart = this.subs.filter((x) => x.parts), opts = [];
    for (const x of byPart) for (const g of new Set(sections(x).map((p) => p.group))) opts.push(`<optgroup label="${esc([x.label, g].filter(Boolean).join(', '))}">${sections(x).filter((p) => p.group === g).map((p) => `<option value="${esc(x.id)}|${esc(p.id)}">${esc(p.label)}</option>`).join('')}</optgroup>`);
    sel.innerHTML = `${opts.join('')}<optgroup label="Other tools">${plain.map((x) => `<option value="${esc(x.id)}|">${esc(x.label)}</option>`).join('')}</optgroup>`;
    if (last.insPart) sel.value = `physics|${last.insPart}`;
    if (sel.selectedIndex < 0) sel.selectedIndex = 0;
    this.from();
  }
  from() {
    const [sid, pid] = this.el.querySelector('[data-f=from]').value.split('|'), q = this.find.trim(), box = this.el.querySelector('.bd-from'); this.rows = [];
    const row = (kind, o, icon, sub) => { this.rows.push({ kind, ...o }); return `<button data-bd="add" data-i="${this.rows.length - 1}"><i>${icon}</i><span><b>${esc(o.title)}</b><small>${esc(sub)}</small></span>${icons.plus}</button>`; };
    const tool = (x, more = '') => row('tool', { ref: x.id, title: x.label }, x.icon, [more, x.tag, x.hint].filter(Boolean).join('. '));
    if (q) { // every subject, each tool once
      const hits = this.subs.flatMap((x) => x.items.filter((t) => matches(t, x.label, q)).map((t) => [t, x.label]));
      box.innerHTML = hits.slice(0, 60).map(([t, l]) => tool(t, l)).join('') || '<p class="tip">Nothing found.</p>'; return;
    }
    const sub = this.subs.find((x) => x.id === sid), items = !sub ? [] : pid ? sections(sub).find((p) => p.id === pid)?.items || [] : sub.items;
    const lesson = pid && this.app.visibleTemplates.find((t) => t.ready && t.kit === sid && `${t.cls}-${t.ch}` === pid), pages = lesson ? this.all.lessonPages(lesson.id) : [];
    // pages that are only one simulation are left out: the tool itself is in the list
    const ready = pages.map((p, page) => ({ p, page })).filter(({ p }) => !(p.objects.length === 3 && p.objects[2].type === 'sim'));
    box.innerHTML = `${items.map((x) => tool(x)).join('')}${ready.length ? `<h4>Pages of the ready-made lesson</h4>${ready.map(({ p, page }) => row('lesson', { ref: lesson.id, page, head: headOf(p), title: headOf(p) }, icons.board, p.objects.some((o) => o.type === 'sim') ? 'Page with a simulation, notes and a question' : 'Page of notes or questions')).join('')}` : ''}`;
  }

  // ---- what is in it ----
  list() {
    const l = this.b.items, ol = this.el.querySelector('.bd-list ol');
    ol.innerHTML = l.map((x, i) => {
      const draws = x.kind === 'tool' && !!this.all.maker(x.ref), can = draws && i && l[i - 1].kind === 'tool' && this.all.maker(l[i - 1].ref), missing = x.kind === 'tool' && !this.app.inserts.some((t) => t.id === x.ref);
      return `<li><div class="bd-row"><b>${i + 1}</b><input type="text" data-it="title" data-i="${i}" value="${esc(x.title)}" maxlength="120" aria-label="Name of item ${i + 1}"><label class="bd-min"><input type="number" data-it="min" data-i="${i}" min="0" max="240" value="${x.min || ''}" placeholder="–" aria-label="Minutes for item ${i + 1}">min</label></div>
        <div class="bd-tools"><small>${missing ? 'Not in this version of ChalkLab' : { page: 'Empty page', own: 'My page', lesson: 'Ready-made page', tool: draws ? (can && x.join ? '' : 'On its own page') : 'Opens in class, no page' }[x.kind]}</small>${can ? `<label><input type="checkbox" data-it="join" data-i="${i}"${x.join ? ' checked' : ''}> Same page as ${i}</label>` : ''}<span class="grow"></span>
        ${[['note', NOTE, 'Private note', false], ['up', UP, 'Move up', !i], ['down', DOWN, 'Move down', i === l.length - 1], ['out', icons.trash, 'Take out', false]].map(([k, ic, t, off]) => `<button class="card-act" data-bd="${k}" data-i="${i}" title="${t}" aria-label="${t}: ${esc(x.title)}"${off ? ' disabled' : ''}>${ic}</button>`).join('')}</div>
        ${this.notes.has(x.uid) ? `<textarea data-it="note" data-i="${i}" rows="2" maxlength="2000" placeholder="Only you see this: what to ask, what to watch for" aria-label="Private note for item ${i + 1}">${esc(x.note)}</textarea>` : ''}</li>`;
    }).join('') || '<li class="bd-none">Nothing here yet. Pick a chapter and press + on what you need. It goes in teaching order; you can move things later.</li>';
    this.sum(); if (!this.el.contains(document.activeElement)) this.el.firstElementChild.focus({ preventScroll: true }); // Esc keeps working
  }
  sum() {
    const m = minutesOf(this.b), n = this.b.items.length; this.el.querySelector('.bd-list h3').textContent = `In this bundle${n ? ` · ${n}` : ''}${m ? ` · ${m} min` : ''}`;
    for (const k of ['make', 'panel']) this.el.querySelector(`[data-bd=${k}]`).disabled = !n;
  }
  touch() { this.dirty = true; this.b.updated = Date.now(); clearTimeout(this.tm); this.tm = setTimeout(() => this.save(), 400); this.say(''); }
  say(t) { const q = this.el?.querySelector('.fb-status'); if (q) q.textContent = t; }
  async save() {
    clearTimeout(this.tm); if (!this.dirty) return true;
    this.dirty = false; const b = { ...this.b, title: this.b.title.trim() || 'My bundle' };
    if (await this.all.put(b)) { this.fresh = false; this.say('Saved'); return true; }
    this.dirty = true; this.say('Could not save in this browser.'); return false;
  }

  input(e) {
    const d = e.target.dataset, v = e.target.value;
    if (d.f === 'find') { this.find = v; this.from(); }
    if (d.f === 'title') { this.b.title = v; this.touch(); }
    if (d.it && d.it !== 'join') { this.b.items[+d.i][d.it] = d.it === 'min' ? Math.max(0, Math.min(240, Math.round(+v) || 0)) : v; if (d.it === 'min') this.sum(); this.touch(); }
  }
  change(e) {
    const d = e.target.dataset, v = e.target.value;
    if (d.f === 'from') { this.find = this.el.querySelector('[data-f=find]').value = ''; const [sid, pid] = v.split('|'); if (sid === 'physics' && pid) this.app.settings.set('insPart', pid); this.from(); this.el.querySelector('.bd-from').scrollTop = 0; }
    if (d.f === 'date') { this.b.date = v; this.touch(); }
    if (d.f === 'cls') { let c = v; if (v === '\u0001new') { c = askNewClass(this.app); if (c && !this.names.includes(c)) this.names.push(c); if (!c) c = this.b.cls; } this.b.cls = c; this.classList(); this.touch(); }
    if (d.it === 'join') { this.b.items[+d.i].join = e.target.checked; this.list(); this.el.querySelector(`[data-it=join][data-i="${d.i}"]`)?.focus(); this.touch(); }
  }
  async act(k, i) {
    const l = this.b.items; i = +i;
    const put = (x) => { l.push(item(x)); this.list(); this.touch(); this.say(`Added: ${x.title}`); const li = this.el.querySelector('.bd-list ol'); li.scrollTop = li.scrollHeight; };
    if (k === 'close') return this.close();
    if (k === 'add') { const r = this.rows[i]; put({ ...r }); }
    if (k === 'page') put({ kind: 'page', title: 'Board work' });
    if (k === 'own') { const o = this.all.takePage(); if (o) put(o); else this.say('The page open on your board is empty.'); }
    if (k === 'up' || k === 'down') { this.b.items = move(l, i, k === 'up' ? -1 : 1); this.list(); this.touch(); const at = i + (k === 'up' ? -1 : 1), q = this.el.querySelector(`[data-bd=${k}][data-i="${at}"]`); (q?.disabled ? this.el.querySelector(`[data-bd=${k === 'up' ? 'down' : 'up'}][data-i="${at}"]`) : q)?.focus(); }
    if (k === 'out') { l.splice(i, 1); this.list(); this.touch(); }
    if (k === 'note') { const u = l[i].uid; if (this.notes.has(u) && !l[i].note) this.notes.delete(u); else this.notes.add(u); this.list(); this.el.querySelector(`textarea[data-i="${i}"]`)?.focus(); }
    if (k === 'del' && confirm(`Delete the bundle "${this.b.title || 'My bundle'}"? Boards already made from it stay.`)) { clearTimeout(this.tm); this.dirty = false; await this.all.remove(this.b.id); this.close(); }
    if (k === 'copy') { await this.save(); const b = { ...structuredClone(this.b), id: uuid(), title: `${this.b.title || 'My bundle'} (copy)`.slice(0, 80), date: '', created: Date.now(), updated: Date.now() }; await this.all.put(b); await this.close(); this.app.toast('Copied. Change its class and day here.'); this.open(b); }
    if (k === 'make' || k === 'panel') { if (this.fresh) this.dirty = true; await this.save(); const b = { ...this.b, title: this.b.title.trim() || 'My bundle' }; await this.close(); if (k === 'make') this.all.make(b); else this.all.use(b.id); }
  }
  async close() { const el = this.el; if (!el) return; await this.save(); el.remove(); if (this.el === el) this.el = null; }
}
