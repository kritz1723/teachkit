// Replay a page: everything on it appears again in the order it was added, ink drawn stroke by stroke.
// It only hides and shows; the board is not changed. Anything rubbed out is gone from the page, so it
// is not shown. Changing the board (or Esc) ends it; going to another page replays that page.
import { icons } from '../../core/icons.js';
import { planOf, partOf, startedAt, speedFor, SPEEDS, mmss } from './replayplan.js';

const s = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const REPLAY_ICON = s('<path d="M4 12a8 8 0 1 0 2.600-5.900"/><path d="M4 4v5h5M10.500 9l5 3-5 3z"/>');
const PAUSE = s('<path d="M8 5v14M16 5v14"/>'), CROSS = s('<path d="M6 6l12 12M18 6L6 18"/>'), AGAIN = s('<path d="M6 5v14M19 5L9 12l10 7z"/>');

export class Replay {
  constructor(app) {
    this.app = app; this.plan = null;
    const b = this.bar = Object.assign(document.createElement('div'), { id: 'replaybar', className: 'pill classbar', hidden: true });
    b.setAttribute('role', 'group'); b.setAttribute('aria-label', 'Replay');
    b.innerHTML = `<button class="btn" data-rp="play"></button><button class="btn" data-rp="again" title="From the start" aria-label="From the start">${AGAIN}</button>
      <input type="range" min="0" max="1" step="0.001" value="0" aria-label="Place in the replay"><span class="pg"></span>
      <button class="btn txt" data-rp="speed" title="Speed"></button><button class="btn" data-rp="close" title="End the replay (Esc)" aria-label="End the replay">${CROSS}</button>`;
    app.root.appendChild(b);
    this.range = b.querySelector('input');
    b.addEventListener('click', (e) => { const q = e.target.closest('[data-rp]'); if (q) { this.act(q.dataset.rp); q.blur(); } });
    this.range.addEventListener('input', () => { this.playing = false; this.seek(+this.range.value * this.plan.total); });
    this.range.addEventListener('change', () => this.range.blur());
    app.taps.unshift(() => { if (!this.plan) return false; this.act('play'); return true; }); // a tap on the board pauses, it does not draw
    app.bus.on('escape', () => this.close());
    app.bus.on('note', () => this.close(true));
    app.bus.on('change', () => this.close());
    app.bus.on('ui', () => { if (this.plan && this.page !== app.page) { this.close(); if (app.page.objects.length) this.start(); } });
  }

  start() {
    const app = this.app;
    this.close();
    if (!app.page.objects.length) { app.toast('There is nothing on this page to replay yet.'); return; }
    app.select([]);
    this.page = app.page; this.plan = planOf(this.page.objects); this.speed = speedFor(this.plan.total); this.n = -1;
    // the whole page has to be in sight; the view goes back afterwards
    const c = app.contentBounds(), v = app.view.visible();
    this.view = null;
    if (c && (c.x0 < v.x0 || c.y0 < v.y0 || c.x1 > v.x1 || c.y1 > v.y1)) { this.view = { ...this.page.view }; app.fitToContent(); }
    this.bar.hidden = false; this.playing = true; this.seek(0); this.tick();
  }

  close(gone = false) {
    if (!this.plan) return;
    cancelAnimationFrame(this.raf); this.raf = 0;
    for (const st of this.plan.steps) this.app.hidden.delete(st.id);
    if (this.view && !gone) Object.assign(this.page.view, this.view);
    this.plan = null; this.playing = false; this.bar.hidden = true;
    this.app.setLive(null); this.app.invalidate('bg', 'objects', 'overlay');
    if (this.view && !gone) this.app.bus.emit('view');
  }

  act(a) {
    if (a === 'close') { this.close(); return; }
    if (a === 'speed') { this.speed = SPEEDS[(SPEEDS.indexOf(this.speed) + 1) % SPEEDS.length]; this.label(); return; }
    if (a === 'again' || this.t >= this.plan.total) { this.seek(0); this.playing = true; } else this.playing = !this.playing;
    this.label(); if (this.playing) this.tick();
  }

  tick() {
    cancelAnimationFrame(this.raf); let last = performance.now();
    const step = (now) => {
      if (!this.plan || !this.playing) return;
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now; // a hidden tab does not skip ahead
      this.seek(this.t + dt * this.speed);
      if (this.t >= this.plan.total) { this.playing = false; this.label(); return; }
      this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }

  seek(t) {
    const { steps, total } = this.plan, app = this.app;
    this.t = Math.min(total, Math.max(0, t));
    const n = t >= total ? steps.length : startedAt(steps, this.t), cur = steps[n - 1], f = cur ? (this.t - cur.at) / cur.d : 1;
    const whole = cur?.ink && f < 1 ? n - 1 : n; // the stroke being drawn is on the live layer
    if (whole !== this.n) { this.n = whole; steps.forEach((s, i) => (i < whole ? app.hidden.delete(s.id) : app.hidden.add(s.id))); app.invalidate('objects'); }
    if (whole < n) {
      const o = app.byId(cur.id), type = app.types.get('stroke'), part = { ...o, pts: partOf(o.pts, f) }, c = type.prepare(part, app);
      app.setLive((ctx) => type.render(ctx, part, c, app));
    } else app.setLive(null);
    this.label();
  }

  label() {
    const p = this.bar.querySelector('[data-rp=play]'), on = this.playing, name = on ? 'Pause' : 'Play';
    if (p.title !== name) { p.innerHTML = on ? PAUSE : icons.play; p.title = name; p.setAttribute('aria-label', name); }
    this.range.value = this.t / this.plan.total;
    this.bar.querySelector('.pg').textContent = `${mmss(this.t / this.speed)} / ${mmss(this.plan.total / this.speed)}`;
    this.bar.querySelector('[data-rp=speed]').textContent = this.speed + '×';
  }
}
