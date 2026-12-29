// Tool kits: sets of subject tools. A teacher has a usual set (setting kitsOff: the ones left out), and a
// board may have its own (note.kits: a list of ids; missing = the usual set, as on older boards).
// Turning a kit off only hides its tools: what is already on a board stays and still draws.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const usualKits = (all, off) => all.filter((id) => !(off || []).includes(id));
export const boardKits = (all, off, own) => (Array.isArray(own) ? all.filter((id) => own.includes(id)) : usualKits(all, off));

// Ask which kits. Resolves with { ids, always } or null when put off.
export function pickKits(app, { title, sub, chosen, skip = 'Cancel', always = false }) {
  document.querySelector('.kits-back')?.shut?.();
  return new Promise((done) => {
    const back = document.activeElement, el = document.createElement('div'), on = new Set(chosen); el.className = 'fb-back kits-back';
    const count = (id) => app.inserts.filter((x) => x.kit === id).length + [...app.tools.values()].filter((t) => t.kit === id).length;
    el.innerHTML = `<div class="fb kits" role="dialog" aria-modal="true" aria-labelledby="kits-h"><h2 id="kits-h">${esc(title)}</h2><p class="fb-sub">${esc(sub)}</p>
      <div class="kits-grid">${app.kits.map((k) => `<button class="kit" data-kit-pick="${esc(k.id)}">${k.icon || ''}<span><b>${esc(k.label)}</b><small>${esc(k.about || '')}</small><small>${k.parts ? `${k.parts.length} ${(k.partName || 'part').toLowerCase()}s` : `${count(k.id)} tools`}</small></span></button>`).join('')}</div>
      <p class="tip">Pen, shapes, text, timer, name picker and measuring tools are always there. You can change kits at any time.</p>
      ${always ? '<label class="kits-always"><input type="checkbox" id="kits-always"><span>Use these for every new board, and stop asking</span></label>' : ''}
      <div class="fb-row"><button class="act" data-k="x">${esc(skip)}</button><button class="act" data-k="all"></button><button class="act primary" data-k="ok"></button></div></div>`;
    const show = () => {
      el.querySelectorAll('[data-kit-pick]').forEach((b) => { const y = on.has(b.dataset.kitPick); b.classList.toggle('on', y); b.setAttribute('aria-pressed', y); });
      el.querySelector('[data-k=all]').textContent = on.size === app.kits.length ? 'Clear all' : 'Pick all';
      el.querySelector('[data-k=ok]').textContent = !on.size ? 'Just the plain board' : on.size === 1 ? 'Use this kit' : `Use these ${on.size} kits`;
    };
    const shut = el.shut = (v = null) => { el.remove(); back?.focus?.(); done(v); };
    document.body.appendChild(el); show(); (el.querySelector('.kit.on') || el.querySelector('.kit')).focus();
    el.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') shut();
      if (e.key === 'Tab') { const f = [...el.querySelectorAll('button, input')], i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f.at(e.shiftKey ? -1 : 0).focus(); } }
    });
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const id = b.dataset.kitPick, k = b.dataset.k;
      if (id) on.has(id) ? on.delete(id) : on.add(id);
      else if (k === 'all') { if (on.size === app.kits.length) on.clear(); else app.kits.forEach((q) => on.add(q.id)); }
      else { shut(k === 'ok' ? { ids: app.kits.map((q) => q.id).filter((q) => on.has(q)), always: !!el.querySelector('#kits-always')?.checked } : null); return; }
      show();
    });
  });
}

// The first time ChalkLab is opened: which kits do you teach with?
export async function firstKits(app) {
  if (app.settings.get().kitsPicked || !app.kits.length) return;
  const used = !!app.settings.get().kitsOff || app.note.pages.some((p) => p.objects.length) || (await app.storage.listNotes()).length > 1;
  const r = await pickKits(app, { title: 'Choose your tool kits', sub: 'Pick what you teach. Only those tools show on your boards.', chosen: used ? app.usualKits : [], skip: 'Not now' });
  app.settings.set('kitsPicked', true);
  if (r) app.setUsualKits(r.ids);
}
export async function changeUsual(app) {
  const r = await pickKits(app, { title: 'My tool kits', sub: 'Your usual set, already chosen when you start a new board.', chosen: app.usualKits });
  if (!r) return;
  app.settings.set('kitsPicked', true); app.setUsualKits(r.ids);
  app.toast(app.note.kits ? 'Saved. The open board keeps its own kits; change them from Insert.' : 'Saved.', 4000);
}
export async function changeBoard(app) {
  const r = await pickKits(app, { title: 'Tool kits on this board', sub: 'Only for this board. What is already drawn stays.', chosen: app.activeKits });
  if (r) app.setBoardKits(r.ids);
}
// Start a board: say which kits it uses. Resolves false when cancelled.
export async function startBoard(app, opts = {}) {
  const s = app.settings.get();
  if (!opts.kits && s.askKits !== false && app.kits.length) {
    const r = await pickKits(app, { title: opts.cls ? `New lesson in ${opts.cls}` : 'New board', sub: 'Which tool kits will you use on it?', chosen: app.usualKits, always: true });
    if (!r) return false;
    app.settings.set('kitsPicked', true);
    if (r.always) { app.settings.set('askKits', false); app.setUsualKits(r.ids); }
    opts = { ...opts, kits: r.ids };
  }
  await app.newBoard(opts);
  return true;
}
export const kitNames = (app) => { const l = app.kits.filter((k) => app.activeKits.includes(k.id)).map((k) => k.label); return l.length === app.kits.length ? 'all' : l.length > 3 ? `${l.slice(0, 2).join(', ')} and ${l.length - 2} more` : l.join(', ') || 'none'; };
