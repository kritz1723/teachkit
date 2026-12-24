// Timer, name picker and teams: small windows that float over the board and can be dragged about.
import { icons } from '../../core/icons.js';
import { classes } from '../../shell/classes.js';
import { Roster, parseNames, pickName, makeTeams, clock } from './roster.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const s = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const ICONS = {
  timer: s('<circle cx="12" cy="13.500" r="7.500"/><path d="M12 9.500v4l2.500 2M9.500 2.500h5M12 2.500V6"/>'),
  picker: s('<circle cx="12" cy="8" r="3.500"/><path d="M5 20c.6-4 3.500-6 7-6s6.400 2 7 6M19 3.500l.6 1.400 1.400.6-1.400.6-.6 1.400-.6-1.400-1.400-.6 1.400-.6z"/>'),
  teams: s('<circle cx="8" cy="8.500" r="3"/><circle cx="16.500" cy="9.500" r="2.500"/><path d="M2.500 19c.4-3.300 2.600-5 5.500-5s5.100 1.700 5.500 5M15.500 14.200c3 0 5 1.500 5.500 4.300"/>'),
};
const CROSS = s('<path d="M6 6l12 12M18 6L6 18"/>');

// a movable window; where it was put is remembered until the page reloads
export class Float {
  constructor(app, id, title, icon = ICONS[id]) {
    this.app = app;
    const el = this.el = document.createElement('section');
    el.className = 'float'; el.id = 'float-' + id; el.hidden = true; el.setAttribute('aria-label', title);
    el.innerHTML = `<header>${icon}<h2>${title}</h2><button class="btn" data-x title="Close" aria-label="Close ${title}">${CROSS}</button></header><div class="float-b"></div>`;
    app.root.appendChild(el);
    this.body = el.querySelector('.float-b');
    const h = el.querySelector('header');
    h.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const r = el.getBoundingClientRect(); this.drag = { x: e.clientX - r.left, y: e.clientY - r.top }; h.setPointerCapture(e.pointerId); });
    h.addEventListener('pointermove', (e) => { if (this.drag) this.at(e.clientX - this.drag.x, e.clientY - this.drag.y); });
    for (const k of ['pointerup', 'pointercancel']) h.addEventListener(k, () => { this.drag = null; });
    addEventListener('resize', () => { if (!el.hidden && this.x != null) this.at(this.x, this.y); });
    el.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); this.close(); } else if (e.target.closest('input,textarea,select,button')) e.stopPropagation(); });
    el.addEventListener('click', (e) => { if (e.target.closest('[data-x]')) this.close(); else this.click(e); });
    el.addEventListener('change', (e) => this.change(e));
  }
  at(x, y) {
    const w = this.el.offsetWidth, h = this.el.offsetHeight; // the title bar always stays reachable
    this.x = Math.max(4, Math.min(innerWidth - w - 4, x)); this.y = Math.max(4, Math.min(innerHeight - Math.min(h, 60) - 4, y));
    Object.assign(this.el.style, { left: this.x + 'px', top: this.y + 'px', right: 'auto' });
  }
  toggle() { this.el.hidden ? this.show() : this.close(); }
  show() { this.el.hidden = false; this.render(); }
  close() { this.el.hidden = true; this.closed?.(); }
  click() {} change() {}
}

let audio;
function chime(times = 3) { // made in the browser, no sound file
  try {
    audio ||= new AudioContext(); audio.resume();
    for (let i = 0; i < times; i++) {
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.35;
      o.frequency.value = i % 2 ? 660 : 880; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.32);
    }
  } catch { /* no sound on this device */ }
}

export class Timer extends Float {
  constructor(app) { super(app, 'timer', 'Timer'); this.mode = 'down'; this.total = 5 * 60000; this.left = this.total; this.run = 0; }
  get value() { // ms left (countdown) or gone (stopwatch)
    const gone = this.run ? performance.now() - this.run : 0;
    return this.mode === 'down' ? this.left - gone : this.left + gone;
  }
  render() {
    const down = this.mode === 'down', on = !!this.run, sound = !!this.app.settings.get().classSound;
    this.body.innerHTML = `<div class="bk-seg"><button data-t="down" class="${down ? 'on' : ''}">Countdown</button><button data-t="up" class="${down ? '' : 'on'}">Stopwatch</button></div>
      <div class="tm-v" role="timer"></div>
      ${down ? `<div class="tm-q">${[1, 2, 5, 10].map((m) => `<button class="act" data-min="${m}">${m} min</button>`).join('')}<label title="Any number of minutes"><input type="number" min="0.1" max="600" step="any" value="${+(this.total / 60000).toFixed(2)}" aria-label="Minutes"> min</label></div>` : ''}
      <div class="fb-row"><button class="act" data-t="reset">Reset</button><button class="act primary" data-t="go">${on ? 'Pause' : 'Start'}</button></div>
      ${down ? `<label class="fl-c"><input type="checkbox" data-sound${sound ? ' checked' : ''}> Sound at the end</label>` : ''}`;
    this.tick();
  }
  tick() {
    clearTimeout(this.tm);
    const v = this.value, el = this.body.querySelector('.tm-v'), done = this.mode === 'down' && v <= 0;
    if (done && this.run) {
      this.run = 0; this.left = 0; this.el.hidden = false; this.render();
      if (this.app.settings.get().classSound) chime();
      this.app.toast('Time is up.', 4000);
      return;
    }
    if (el) { el.textContent = clock(v, this.mode === 'up'); el.classList.toggle('end', this.mode === 'down' && v <= 10000 && (this.run > 0 || done)); el.classList.toggle('done', done); }
    if (this.run) this.tm = setTimeout(() => this.tick(), 100);
  }
  set(ms) { this.total = this.left = ms; this.run = 0; }
  click(e) {
    const m = e.target.closest('[data-min]')?.dataset.min, k = e.target.closest('[data-t]')?.dataset.t;
    if (m) { this.set(m * 60000); this.start(); }
    if (k === 'down' || k === 'up') { if (k !== this.mode) { this.mode = k; this.run = 0; this.left = k === 'down' ? this.total : 0; } }
    if (k === 'reset') { this.run = 0; this.left = this.mode === 'down' ? this.total : 0; }
    if (k === 'go') { if (this.run) { this.left = this.value; this.run = 0; } else { if (this.mode === 'down' && this.left <= 0) this.left = this.total; this.start(); } }
    if (m || k) this.render();
  }
  start() { this.run = performance.now(); if (this.app.settings.get().classSound) chime(0); } // a tap lets the browser play sound later
  change(e) {
    if ('sound' in e.target.dataset) { this.app.settings.set('classSound', e.target.checked); if (e.target.checked) chime(1); }
    else if (e.target.type === 'number') { const v = +e.target.value; if (v > 0 && v <= 600) { this.set(v * 60000); this.render(); } }
  }
}

// Shared by the picker and teams: which class, and typing in its names.
class ClassFloat extends Float {
  constructor(app, id, title, roster) { super(app, id, title); this.roster = roster; this.cls = null; }
  show() { if (this.el.hidden && this.cls == null) this.cls = this.app.note.class || ''; super.show(); }
  get r() { return this.roster.get(this.cls || ''); }
  save(patch) { if (!this.roster.set(this.cls || '', patch)) this.app.toast('This browser does not let ChalkLab keep the names.', 5000); }
  async head() {
    const boards = await this.app.storage.listNotes().catch(() => []), names = classes.list(boards);
    for (const c of [this.cls, ...Object.keys(this.roster.mine())]) if (c && !names.includes(c)) names.push(c);
    const sel = this.body.querySelector('[data-cls]');
    if (sel) { sel.innerHTML = `<option value="">No class</option>${names.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}`; sel.value = this.cls || ''; }
  }
  bar(extra = '') { return `<div class="fl-h"><select data-cls aria-label="Class"><option>${esc(this.cls || 'No class')}</option></select><button class="act" data-k="names">Names</button>${extra}</div>`; }
  render() {
    const r = this.r;
    if (this.typing || !r.names.length) {
      this.body.innerHTML = `${this.bar()}<label class="fl-n">Names in ${esc(this.cls || 'this list')}, one on each line<textarea rows="7" placeholder="Asha&#10;Ben&#10;Chen">${esc(r.names.join('\n'))}</textarea></label>
        <p class="fb-sub">First names are enough. They stay in this browser: never in your boards, PDFs or Drive.</p>
        <div class="fb-row">${r.names.length ? '<button class="act" data-k="cancel">Cancel</button>' : ''}<button class="act primary" data-k="keep">Save names</button></div>`;
    } else this.main(r);
    this.head();
  }
  closed() { this.typing = false; }
  change(e) { if ('cls' in e.target.dataset) { this.cls = e.target.value; this.typing = false; this.shown = null; this.render(); } }
  click(e) {
    const k = e.target.closest('[data-k]')?.dataset.k;
    if (k === 'names') { this.typing = true; this.render(); this.body.querySelector('textarea').focus(); }
    if (k === 'cancel') { this.typing = false; this.render(); }
    if (k === 'keep') {
      const names = parseNames(this.body.querySelector('textarea').value), r = this.r;
      if (!names.length && !r.names.length) { this.body.querySelector('textarea').focus(); return; }
      this.typing = false; this.shown = null;
      this.save({ names, away: r.away.filter((n) => names.includes(n)), had: r.had.filter((n) => names.includes(n)), teams: [] });
      this.render();
    }
    this.act?.(k, e);
  }
}

export class Picker extends ClassFloat {
  constructor(app, roster) { super(app, 'picker', 'Pick a name', roster); }
  main(r) {
    const here = r.names.filter((n) => !r.away.includes(n)), left = here.filter((n) => !r.had.includes(n)).length;
    this.body.innerHTML = `${this.bar()}<div class="pk-v" aria-live="polite">${esc(this.shown || '?')}</div>
      <p class="fb-sub pk-s">${!here.length ? 'Everyone is marked absent.' : left ? `${left} of ${here.length} still to have a turn` : 'Everyone has had a turn. The next pick starts a new round.'}</p>
      <div class="fb-row"><button class="act" data-k="again"${r.had.length ? '' : ' disabled'}>New round</button><button class="act primary" data-k="pick"${here.length ? '' : ' disabled'}>Pick</button></div>
      <details${this.list ? ' open' : ''}><summary>Who is here (${here.length} of ${r.names.length})</summary><div class="pk-l">${r.names.map((n, i) => `<button class="${r.away.includes(n) ? 'away' : r.had.includes(n) ? 'had' : ''}" data-who="${i}" aria-pressed="${!r.away.includes(n)}" title="${r.away.includes(n) ? 'Absent: tap when they are here' : 'Tap if absent today'}">${esc(n)}</button>`).join('')}</div><p class="fb-sub">Tap a name to mark someone absent today. Grey = has had a turn.</p></details>`;
    this.body.querySelector('details').addEventListener('toggle', (e) => { this.list = e.target.open; });
  }
  act(k, e) {
    const who = e.target.closest('[data-who]')?.dataset.who, r = this.r;
    if (who != null) { const n = r.names[who]; this.save({ away: r.away.includes(n) ? r.away.filter((x) => x !== n) : [...r.away, n] }); if (this.shown === n) this.shown = null; this.render(); }
    if (k === 'again') { this.shown = null; this.save({ had: [] }); this.render(); }
    if (k === 'pick') {
      const p = pickName(r);
      if (!p) return;
      this.save({ had: p.had }); this.shown = p.name; this.render(); this.roll(p.name, r.names);
    }
  }
  roll(name, names) { // a quick shuffle, then the name
    clearInterval(this.ri);
    const el = this.body.querySelector('.pk-v'), end = () => { clearInterval(this.ri); el.textContent = name; el.classList.add('hit'); if (this.app.settings.get().classSound) chime(1); };
    if (names.length < 3 || matchMedia('(prefers-reduced-motion: reduce)').matches) { end(); return; }
    let i = 0; el.removeAttribute('aria-live');
    const step = () => { el.textContent = names[Math.floor(Math.random() * names.length)]; if (++i > 9) { el.setAttribute('aria-live', 'polite'); end(); } };
    step(); this.ri = setInterval(step, 70);
  }
}

const TEAM_COLORS = ['#1f5bd8', '#d62828', '#2a9d3a', '#b86a00', '#7b3fe4', '#0f7c86', '#b0307a', '#5b626c'];
export class Teams extends ClassFloat {
  constructor(app, roster) { super(app, 'teams', 'Teams and scores', roster); this.count = 2; }
  main(r) {
    const n = r.names.length - r.away.length, max = Math.min(8, Math.max(1, n)), t = r.teams;
    if (this.count > max) this.count = max;
    this.body.innerHTML = `${this.bar()}<div class="fl-h"><label>Teams <select data-count aria-label="Number of teams">${Array.from({ length: max }, (_, i) => i + 1).filter((v) => v > 1 || max === 1).map((v) => `<option${v === this.count ? ' selected' : ''}>${v}</option>`).join('')}</select></label><button class="act${t.length ? '' : ' primary'}" data-k="make"${n ? '' : ' disabled'}>${t.length ? 'Mix again' : 'Make teams'}</button>${t.length ? '<button class="act" data-k="zero">Scores to 0</button>' : ''}</div>
      ${t.length ? `<div class="tms">${t.map((q, i) => `<div class="tm" style="--c:${TEAM_COLORS[i]}"><div><b>Team ${i + 1}</b><span>${q.names.map(esc).join(', ')}</span></div><button class="btn" data-add="-1" data-i="${i}" aria-label="Team ${i + 1}: one point less">${icons.minus}</button><output>${q.score}</output><button class="btn" data-add="1" data-i="${i}" aria-label="Team ${i + 1}: one point more">${icons.plus}</button></div>`).join('')}</div>`
        : `<p class="fb-sub">${n ? `${n} ${n === 1 ? 'person' : 'people'} here today, split evenly.` : 'Everyone is marked absent.'} Mark who is absent in Pick a name.</p>`}`;
  }
  change(e) { if ('count' in e.target.dataset) this.count = +e.target.value; else super.change(e); }
  act(k, e) {
    const b = e.target.closest('[data-add]'), r = this.r;
    if (b) { const t = r.teams.map((q, i) => (i === +b.dataset.i ? { ...q, score: q.score + +b.dataset.add } : q)); this.save({ teams: t }); this.render(); }
    if (k === 'make') {
      if (r.teams.some((t) => t.score) && !confirm('Make new teams? The scores go back to 0.')) return;
      this.save({ teams: makeTeams(r.names.filter((n) => !r.away.includes(n)), this.count).map((names) => ({ names, score: 0 })) }); this.render();
    }
    if (k === 'zero') { this.save({ teams: r.teams.map((t) => ({ ...t, score: 0 })) }); this.render(); }
  }
}

export function installClassTools(app) {
  const roster = app.roster = new Roster(globalThis.localStorage, () => app.storage.profile?.id || '');
  const all = { timer: new Timer(app), picker: new Picker(app, roster), teams: new Teams(app, roster) };
  for (const [id, label, hint] of [['timer', 'Timer', 'Count down on the board'], ['picker', 'Pick a name', 'Choose a student at random from your list'], ['teams', 'Teams, scores', 'Make teams and keep the score']]) app.inserts.push({ id, group: 'In class', label, hint, icon: ICONS[id], run: () => all[id].toggle() });
  app.bus.on('note', () => { for (const f of [all.picker, all.teams]) if (f.el.hidden) { f.cls = null; f.shown = null; } });
  app.bus.on('class-renamed', ({ from, to }) => { roster.rename(from, to); for (const f of [all.picker, all.teams]) if (f.cls === from) f.cls = to; });
  app.bus.on('class-deleted', ({ name }) => { roster.remove(name); for (const f of [all.picker, all.teams]) if (f.cls === name) f.cls = ''; });
}
