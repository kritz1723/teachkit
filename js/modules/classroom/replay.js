// Replay a page: everything on it appears again in the order it was added, ink drawn stroke by stroke.
// It only hides and shows; the board is not changed. Anything rubbed out is gone from the page, so it
// is not shown. Changing the board (or Esc) ends it; going to another page replays that page.
// draw(ids) is the slower form for showing how something is made: diagrams, graphs, circuits and simulations
// are drawn line by line (sketch.js), one step at a time if wanted, and a simulation then starts.
import { icons } from '../../core/icons.js';
import { sketch } from './sketch.js';
import { planOf, partOf, startedAt, speedFor, SPEEDS, DRAW_SPEEDS, mmss } from './replayplan.js';

const s = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const REPLAY_ICON = s('<path d="M4 12a8 8 0 1 0 2.600-5.900"/><path d="M4 4v5h5M10.500 9l5 3-5 3z"/>');
const PAUSE = s('<path d="M8 5v14M16 5v14"/>'), CROSS = s('<path d="M6 6l12 12M18 6L6 18"/>'), NEXT = s('<path d="M6 5l9 7-9 7zM19 5v14"/>'), AGAIN = s('<path d="M6 5v14M19 5L9 12l10 7z"/>');

export const DRAW_ICON = s('<path d="M4 20l1-4L15.500 5.500l3 3L8 19z"/><path d="M12 20h2.500M17 20h.5M20 20h.5"/>');

export class Replay {
  constructor(app) {
    this.app = app; this.plan = null;
    const b = this.bar = Object.assign(document.createElement('div'), { id: 'replaybar', className: 'pill classbar', hidden: true });
    b.setAttribute('role', 'group'); b.setAttribute('aria-label', 'Replay');
    b.innerHTML = `<button class="btn" data-rp="play"></button><button class="btn" data-rp="again" title="From the start" aria-label="From the start">${AGAIN}</button>
      <input type="range" min="0" max="1" step="0.001" value="0" aria-label="Place in the replay"><span class="pg"></span><button class="btn txt" data-rp="next" title="Draw one more step, then wait">${NEXT}<span>Next step</span></button>
      <button class="btn" data-rp="slower" title="Slower" aria-label="Slower">${icons.minus}</button><span class="pg" data-speed></span><button class="btn" data-rp="faster" title="Faster" aria-label="Faster">${icons.plus}</button><button class="btn" data-rp="close" title="End the replay (Esc)" aria-label="End the replay">${CROSS}</button>`;
    app.root.appendChild(b);
    this.range = b.querySelector('input');
    b.addEventListener('click', (e) => { const q = e.target.closest('[data-rp]'); if (q) { this.act(q.dataset.rp); q.blur(); } });
    this.range.addEventListener('input', () => { this.playing = false; this.seek(+this.range.value * this.plan.total); });
    this.range.addEventListener('change', () => this.range.blur());
    app.taps.unshift(() => { if (!this.plan || (this.ids && !this.playing && app.toolId !== 'select')) return false; // waiting between steps: the pen writes
      this.act('play'); return true; }); // a tap on the board pauses, it does not draw
    app.bus.on('escape', () => this.close());
    app.bus.on('note', () => this.close(true));
    app.bus.on('change', () => { if (this.kept?.() !== true) this.close(); });
    app.bus.on('ui', () => { if (this.plan && this.page !== app.page) { const again = !this.ids; this.close(); if (again && app.page.objects.length) this.start(); } });
  }

  // Draw these (or the whole page) line by line. Writing beside it meanwhile is fine; changing what is being drawn ends it.
  draw(ids) {
    const app = this.app; this.close();
    const list = app.page.objects.filter((o) => (!ids || ids.includes(o.id)) && o.type !== 'cover' && app.types.get(o.type));
    if (!list.length) { app.toast('There is nothing on this page to draw yet.'); return; }
    const page = app.page, was = JSON.stringify(list);
    app.ready([{ objects: list }]).catch(() => {}).then(() => { // equations and pictures first
      if (app.page !== page || this.plan || list.some((o) => app.byId(o.id) !== o)) return;
      for (const o of list) if (o.type === 'sim') app.sims.rt(o).on = false;
      let t = 0; const steps = [];
      for (const o of list) {
        const ink = o.type === 'stroke', how = ink ? null : sketch(o, app.types.get(o.type), app), d = ink ? planOf([o]).steps[0].d : how.d;
        steps.push({ id: o.id, ink, how, at: t, d, stops: (how ? how.stops : [d]).map((q) => t + q) }); t += d + (list.length > 1 ? 0.12 : 0);
      }
      // several small things in a row (a wire, a label) are one step
      const stops = []; for (const q of steps.flatMap((x) => x.stops)) { if (stops.length && q - (stops.at(-2) ?? 0) < 0.9) stops[stops.length - 1] = q; else stops.push(q); }
      app.select([]); this.ids = list.map((o) => o.id); this.kept = () => JSON.stringify(this.ids.map((id) => app.byId(id))) === was;
      const bs = list.map((o) => app.prep(o).bounds), b = { x0: Math.min(...bs.map((q) => q.x0)), y0: Math.min(...bs.map((q) => q.y0)), x1: Math.max(...bs.map((q) => q.x1)), y1: Math.max(...bs.map((q) => q.y1)) };
      this.begin({ steps, stops, total: steps.at(-1).at + steps.at(-1).d }, b, DRAW_SPEEDS.includes(app.settings.get().drawSpeed) ? app.settings.get().drawSpeed : 0.5);
    });
  }

  start() {
    const app = this.app;
    this.close();
    if (!app.page.objects.length) { app.toast('There is nothing on this page to replay yet.'); return; }
    app.select([]);
    const plan = planOf(app.page.objects);
    this.begin(plan, app.contentBounds(), speedFor(plan.total));
  }

  begin(plan, c, speed) {
    const app = this.app;
    this.page = app.page; this.plan = plan; this.speed = speed; this.n = -1; this.until = null;
    // the whole page has to be in sight; the view goes back afterwards
    const v = app.view.visible();
    this.view = null;
    if (this.ids) { // the top bar and this one must not lie over it
      const p = app.view.toScreen(c.x0, c.y0), q = app.view.toScreen(c.x1, c.y1), { w, h } = app.layers, small = w <= 900;
      if (p.sx < 66 || p.sy < (small ? 90 : 112) || q.sx > w || q.sy > h - (small ? 215 : 115)) { this.view = { ...this.page.view }; app.fitTo(c, { pad: 10, below: small ? 40 : 35 }); }
    } else if (c && (c.x0 < v.x0 || c.y0 < v.y0 || c.x1 > v.x1 || c.y1 > v.y1)) { this.view = { ...this.page.view }; app.fitToContent(); }
    this.bar.hidden = false; this.bar.classList.toggle('drawing', !!this.ids); this.playing = true; this.seek(0); this.tick();
  }

  close(gone = false) {
    if (!this.plan) return;
    cancelAnimationFrame(this.raf); this.raf = 0;
    for (const st of this.plan.steps) this.app.hidden.delete(st.id);
    if (this.view && !gone) Object.assign(this.page.view, this.view);
    this.plan = null; this.playing = false; this.bar.hidden = true; this.ids = this.kept = null; this.app.partly.clear();
    this.app.setLive(null); this.app.invalidate('bg', 'objects', 'overlay');
    if (this.view && !gone) this.app.bus.emit('view');
  }

  get speeds() { return this.ids ? DRAW_SPEEDS : SPEEDS; }

  act(a) {
    if (a === 'close') { this.close(); return; }
    if (a === 'slower' || a === 'faster') {
      const l = this.speeds; this.speed = l[Math.min(l.length - 1, Math.max(0, l.indexOf(this.speed) + (a === 'faster' ? 1 : -1)))];
      if (this.ids) this.app.settings.set('drawSpeed', this.speed); // the next drawing goes at this speed too
      this.label(); return;
    }
    if (a === 'next') { this.until = this.plan.stops.find((q) => q > this.t + 0.02) ?? this.plan.total; if (!this.playing) { this.playing = true; this.tick(); } this.label(); return; }
    this.until = null;
    if (a === 'again' || this.t >= this.plan.total) { this.seek(0); this.playing = true; } else this.playing = !this.playing;
    this.label(); if (this.playing) this.tick();
  }

  tick() {
    cancelAnimationFrame(this.raf); let last = performance.now();
    const step = (now) => {
      if (!this.plan || !this.playing) return;
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now; // a hidden tab does not skip ahead
      const to = this.t + dt * this.speed, stop = this.until !== null && to >= this.until;
      this.seek(stop ? this.until : to);
      if (this.t >= this.plan.total && this.ids) { this.finish(); return; }
      if (stop) { this.until = null; this.playing = false; this.label(); return; }
      if (this.t >= this.plan.total) { this.playing = false; this.label(); return; }
      this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }

  // all drawn: hand it back as it was, and set a simulation going
  finish() {
    const app = this.app, ids = this.ids; this.close();
    const o = ids.length === 1 && app.byId(ids[0]);
    if (!o) return;
    app.setTool('select'); app.select(ids);
    if (o.type === 'sim') app.sims.start(o);
  }

  seek(t) {
    const { steps, total } = this.plan, app = this.app;
    this.t = Math.min(total, Math.max(0, t));
    const n = t >= total ? steps.length : startedAt(steps, this.t), cur = steps[n - 1], f = cur ? (this.t - cur.at) / cur.d : 1;
    const whole = cur?.ink && f < 1 ? n - 1 : n; // the stroke being drawn is on the live layer
    if (whole !== this.n) { this.n = whole; steps.forEach((s, i) => (i < whole ? app.hidden.delete(s.id) : app.hidden.add(s.id))); app.invalidate('objects'); }
    if (cur?.how) { // drawn in its own place among the rest, so writing on top stays on top
      app.partly.clear(); if (f < 1) app.partly.set(cur.id, (ctx) => cur.how.draw(ctx, this.t - cur.at));
      if (this.wasPart || f < 1) app.invalidate('objects');
      this.wasPart = f < 1;
    }
    if (whole < n) {
      const o = app.byId(cur.id), type = app.types.get('stroke'), part = { ...o, pts: partOf(o.pts, f) }, c = type.prepare(part, app);
      app.setLive((ctx) => type.render(ctx, part, c, app));
    } else if (!this.ids || this.inkOn) app.setLive(null);
    this.inkOn = whole < n;
    this.label();
  }

  label() {
    const p = this.bar.querySelector('[data-rp=play]'), on = this.playing, name = on ? 'Pause' : 'Play';
    if (p.title !== name) { p.innerHTML = on ? PAUSE : icons.play; p.title = name; p.setAttribute('aria-label', name); }
    this.range.value = this.t / this.plan.total;
    this.bar.querySelector('.pg').textContent = `${mmss(this.t / this.speed)} / ${mmss(this.plan.total / this.speed)}`;
    this.bar.querySelector('[data-speed]').textContent = this.speed + '×';
    const at = this.speeds.indexOf(this.speed); this.bar.querySelector('[data-rp=slower]').disabled = at === 0; this.bar.querySelector('[data-rp=faster]').disabled = at === this.speeds.length - 1;
  }
}
