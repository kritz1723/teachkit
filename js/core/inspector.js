// Controls for the one thing that is selected (a graph, a simulation, an atom...). A type opts in with
//   controls(o, app) -> null or { title, rows: [...] }   rows: { type, k, label, ... }
//       range  { value, min, max, step, unit }   select { value, options: [[value, label]] }
//       check  { value }                         text   { value, color?, error?, remove?, placeholder }
//       pair   { value: [a, b] }  two numbers    acts   { list: [[act, label]] }     html { html }
//   control(o, k, value, app) -> patch or null   (o is the object as it was before the drag began)
//   action(o, act, app)
// A slider drag is one undo step.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const num = (v) => (String(v).trim() === '' ? NaN : Number(String(v).replace('−', '-').replace(',', '.')));

export class Inspector {
  constructor(app) {
    this.app = app;
    const el = this.el = document.createElement('section');
    el.id = 'inspect'; el.hidden = true; el.setAttribute('aria-label', 'Controls');
    app.root.appendChild(el);
    for (const n of ['ui', 'change']) app.bus.on(n, () => this.refresh());
    app.bus.on('used', (o) => this.used(o));
    el.addEventListener('input', (e) => this.input(e));
    el.addEventListener('change', (e) => this.commit(e));
    el.addEventListener('focusout', () => setTimeout(() => this.refresh(), 0));
    el.addEventListener('pointerup', (e) => { if (e.target.type === 'range') e.target.blur(); }); // keys go back to the board
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target.matches('input')) { e.target.blur(); }
      if (e.key === 'Escape') { e.stopPropagation(); e.target.blur(); app.board.focus?.(); }
    });
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-in]'), o = this.o;
      if (!b || !o) return;
      this.finish();
      if (b.dataset.in === 'fold') { this.auto = false; this.setFold(!this.fold); return; }
      this.type.action?.(this.app.byId(o.id), b.dataset.in, this.app, this);
      b.blur(); this.refresh();
    });
  }
  get o() { const s = this.app.selectedObjects(); return s.length === 1 && this.app.hasControls(s[0]) ? s[0] : null; }
  get type() { return this.app.types.get(this.o?.type); }

  setFold(f) { this.fold = f; this.el.classList.toggle('fold', f); this.el.querySelector('[data-in=fold]')?.setAttribute('aria-expanded', !f); }
  // The buttons drawn on a thing were pressed (o), or it was tapped elsewhere (null): fold while covering it.
  used(o) {
    if (!o) { if (this.auto) { this.auto = false; this.setFold(false); } return; }
    if (this.fold || this.el.hidden) return;
    const v = this.app.view, a = v.toScreen(o.x, o.y), z = v.toScreen(o.x + (o.w || 0), o.y + (o.h || 0)), q = this.app.board.getBoundingClientRect(), r = this.el.getBoundingClientRect();
    if (a.sx + q.left < r.right && z.sx + q.left > r.left && a.sy + q.top < r.bottom && z.sy + q.top > r.top) { this.auto = o.id; this.setFold(true); }
  }

  refresh() {
    const o = this.o;
    if (this.auto && this.auto !== o?.id) { this.auto = false; this.setFold(false); }
    if (!o) { if (!this.el.hidden) { this.finish(); this.el.hidden = true; this.sig = null; } return; }
    const c = this.type.controls(o, this.app), sig = JSON.stringify([o.id, c.title, c.rows.map((r) => [r.type, r.k, r.label, r.options, r.list, r.min, r.max, r.unit, r.color, !!r.remove])]);
    this.el.hidden = false;
    if (sig !== this.sig) this.build(c, sig); else this.update(c);
  }
  build(c, sig) {
    const act = this.el.contains(document.activeElement) ? document.activeElement.dataset.k : null, at = act != null ? document.activeElement.selectionStart : 0;
    this.sig = sig;
    const row = (r, i) => {
      const id = `in-${i}`, k = `data-k="${esc(r.k)}"`;
      switch (r.type) {
        case 'range': return `<div class="in-r"><label for="${id}">${esc(r.label)}</label><input type="text" inputmode="decimal" ${k} data-num aria-label="${esc(r.label)}, exact value">${r.unit ? `<span>${esc(r.unit)}</span>` : ''}<input type="range" id="${id}" ${k} min="${r.min}" max="${r.max}" step="${r.step}"></div>`;
        case 'select': return `<label class="row"><span>${esc(r.label)}</span><select ${k}>${r.options.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('')}</select></label>`;
        case 'check': return `<label class="row"><span>${esc(r.label)}</span><input type="checkbox" ${k}></label>`;
        case 'text': return `<div class="in-t">${r.color ? `<i style="background:${esc(r.color)}"></i>` : ''}<input type="text" ${k} aria-label="${esc(r.label)}" placeholder="${esc(r.placeholder)}" spellcheck="false" autocapitalize="off" autocomplete="off">${r.remove ? `<button class="btn" data-in="${esc(r.remove)}" aria-label="Remove ${esc(r.label)}" title="Remove"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg></button>` : ''}<p class="err" data-err="${esc(r.k)}" role="alert"></p></div>`;
        case 'area': return `<div class="in-t"><textarea ${k} rows="4" aria-label="${esc(r.label)}" placeholder="${esc(r.label)}" spellcheck="false"></textarea><p class="err" data-err="${esc(r.k)}" role="alert"></p></div>`;
        case 'pair': return `<div class="in-p"><span>${esc(r.label)}</span><input type="text" inputmode="text" ${k} data-p="0" aria-label="${esc(r.label)} from"><span>to</span><input type="text" inputmode="text" ${k} data-p="1" aria-label="${esc(r.label)} to"></div>`;
        case 'acts': return `<div class="in-a">${r.list.map(([a, l]) => `<button class="act" data-in="${esc(a)}">${esc(l)}</button>`).join('')}</div>`;
        default: return `<div class="in-h" data-h="${esc(r.k)}"></div>`;
      }
    };
    this.el.innerHTML = `<header><h2>${esc(c.title)}</h2><button class="btn" data-in="fold" aria-expanded="${!this.fold}" aria-label="Fold or unfold the controls" title="Fold or unfold"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button></header><div class="in-b">${c.rows.map(row).join('')}</div>`;
    this.update(c);
    if (act != null) { const q = [...this.el.querySelectorAll('[data-k]')].find((x) => x.dataset.k === act); q?.focus(); try { q?.setSelectionRange?.(at, at); } catch { /* not a text field */ } }
  }
  update(c) {
    for (const r of c.rows) {
      if (r.type === 'html') { const h = this.el.querySelector(`[data-h="${CSS.escape(r.k)}"]`); if (h && h._was !== r.html) h.innerHTML = h._was = r.html; continue; }
      if (r.type === 'text' || r.type === 'area') { const q = this.el.querySelector(`[data-err="${CSS.escape(r.k)}"]`); if (q) q.textContent = r.error || ''; }
      for (const i of this.el.querySelectorAll(`[data-k="${CSS.escape(r.k)}"]`)) {
        if (i === document.activeElement && i.type !== 'checkbox' && i.tagName !== 'SELECT') continue; // never under someone's fingers
        if (i.type === 'checkbox') i.checked = !!r.value;
        else i.value = r.type === 'pair' ? +r.value[+i.dataset.p].toPrecision(6) : r.type === 'range' ? +(+r.value).toPrecision(6) : r.value;
      }
    }
  }
  live(k, v) {
    const o = this.o;
    if (!o) return false;
    if (this.busy !== k) { this.finish(); this.busy = k; this.app.beginTransform([o.id]); }
    this.app.transformLive((orig, t) => t.control(orig, k, v, this.app));
    this.update(this.type.controls(this.o, this.app));
    return true;
  }
  finish() { if (this.busy != null) { this.busy = null; this.app.endTransform(); this.app.bus.emit('ui'); } }
  value(t) {
    if (t.type === 'checkbox') return t.checked;
    if (t.dataset.p != null) return [...this.el.querySelectorAll(`[data-k="${CSS.escape(t.dataset.k)}"]`)].map((q) => num(q.value));
    return t.type === 'range' || 'num' in t.dataset ? num(t.value) : t.value;
  }
  input(e) { const t = e.target; if (t.dataset.k == null || t.dataset.p != null || 'num' in t.dataset || t.type === 'checkbox' || t.tagName === 'SELECT') return; this.live(t.dataset.k, this.value(t)); }
  commit(e) {
    const t = e.target;
    if (t.dataset.k == null) return;
    const v = this.value(t);
    if (!(typeof v === 'number' && !Number.isFinite(v)) && !(Array.isArray(v) && !v.every(Number.isFinite))) this.live(t.dataset.k, v);
    this.finish();
    if (document.activeElement === t && t.type !== 'range') t.blur(); // show the tidied value
  }
}
