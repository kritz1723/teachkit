// Student view: a second window that shows only the board. Share that window or tab in the call; the
// toolbar, covered answers and notes stay on the teacher's screen. The teacher's page draws into it.
import { adapt, isDark, paperColor } from '../../core/ink.js';
const s = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const VIEW_ICON = s('<rect x="3" y="4" width="18" height="12" rx="1.500"/><path d="M8 20h8M12 16v4"/><circle cx="12" cy="8.500" r="1.800"/><path d="M8.500 13.500c.5-1.700 1.800-2.500 3.500-2.500s3 .8 3.500 2.500"/>');
// the teacher's w x h board inside a W x H window, as large as it goes
export const fitIn = (w, h, W, H) => { const k = Math.min(W / w, H / h) || 1; return { k, x: (W - w * k) / 2, y: (H - h * k) / 2 }; };

export class StudentView {
  constructor(app) {
    this.app = app; this.win = null;
    this.bar = Object.assign(document.createElement('div'), { id: 'studbar', className: 'pill', hidden: true });
    this.bar.setAttribute('role', 'group'); this.bar.setAttribute('aria-label', 'Student view');
    this.bar.innerHTML = `<span class="sv-dot"></span><span class="sv-t">Student view is on</span><button class="btn txt" data-sv="show">Show it</button><button class="btn txt" data-sv="off">Close</button>`;
    app.root.appendChild(this.bar);
    this.bar.addEventListener('click', (e) => { const k = e.target.closest('[data-sv]')?.dataset.sv; if (k === 'show') this.win?.focus(); if (k === 'off') this.close(); });
    addEventListener('pagehide', () => this.win?.close());
  }
  get on() { return !!this.win && !this.win.closed; }
  open() {
    if (this.on) { this.win.focus(); return; }
    if (matchMedia('(max-width: 900px) and (pointer: coarse)').matches) { this.app.toast('Student view needs a computer: a phone shows only one window at a time.', 5000); return; }
    const w = this.win = window.open('', 'chalklab-students', `popup,width=${Math.min(1280, screen.availWidth - 80)},height=${Math.min(760, screen.availHeight - 80)}`);
    if (!w) { this.app.toast('The browser blocked the new window. Allow pop-ups for ChalkLab (at the end of the address bar), then try again.', 8000); return; }
    const d = w.document;
    d.title = 'ChalkLab: student view'; d.documentElement.lang = 'en';
    d.head.innerHTML = '<meta charset="utf-8"><title>ChalkLab: student view</title><style>html,body{margin:0;height:100%;overflow:hidden;background:#fbfbf8}canvas{position:fixed;inset:0;width:100%;height:100%;display:block}p{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);margin:0;padding:8px 14px;border-radius:10px;background:rgba(29,29,31,.88);color:#fff;font:14px system-ui,sans-serif;transition:opacity .5s}</style>';
    d.body.innerHTML = '<canvas role="img" aria-label="The board, as your students see it"></canvas><p>Share this window in your call. Double-click for full screen.</p>';
    this.cv = d.querySelector('canvas'); this.ctx = this.cv.getContext('2d'); this.base = document.createElement('canvas'); this.bctx = this.base.getContext('2d');
    setTimeout(() => { try { d.querySelector('p').style.opacity = 0; } catch { /* closed */ } }, 7000);
    d.addEventListener('dblclick', () => (d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen()).catch(() => {}));
    w.addEventListener('resize', () => this.all());
    clearInterval(this.watch); this.watch = setInterval(() => { if (!this.on) this.gone(); }, 700);
    this.app.mirror = (dirty) => this.draw(dirty);
    this.bar.hidden = false; this.app.root.classList.add('has-students'); this.app.invalidate('objects'); this.all();
    this.app.toast('In your call, share the window or tab called "ChalkLab: student view". You see through covers; your students do not.', 9000);
  }
  close() { this.win?.close(); this.gone(); }
  gone() { clearInterval(this.watch); this.win = null; this.app.mirror = null; this.bar.hidden = true; this.app.root.classList.remove('has-students'); this.app.invalidate('objects'); }
  toggle() { this.on ? this.close() : this.open(); }
  all() { this.draw(new Set(['bg', 'objects', 'live', 'overlay'])); }

  draw(dirty) {
    if (!this.on) return;
    const { app, win, cv, ctx, base, bctx } = this, dpr = Math.min(win.devicePixelRatio || 1, 2), W = Math.round(win.innerWidth * dpr), H = Math.round(win.innerHeight * dpr);
    if (!W || !H) return;
    const { w, h } = app.layers, v = app.page.view, f = fitIn(w, h, W, H), z = f.k * v.zoom;
    if (cv.width !== W || cv.height !== H) { cv.width = base.width = W; cv.height = base.height = H; dirty = new Set(['objects']); }
    const inside = (c) => { c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); c.rect(f.x, f.y, w * f.k, h * f.k); c.clip(); }, world = (c) => c.setTransform(z, 0, 0, z, f.x - v.x * z, f.y - v.y * z);
    if (dirty.has('bg') || dirty.has('objects') || dirty.has('area')) {
      bctx.setTransform(1, 0, 0, 1, 0, 0); adapt(bctx, false); bctx.fillStyle = paperColor(app.page); bctx.fillRect(0, 0, W, H);
      bctx.save(); inside(bctx); world(bctx);
      app.drawBackground(bctx, app.page, app.view.visible(), z);
      app.forStudents = true; try { app.drawObjects(bctx, app.view.visible()); } finally { app.forStudents = false; }
      bctx.restore();
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(base, 0, 0);
    ctx.save(); inside(ctx);
    if (app.live) { world(ctx); adapt(ctx, isDark(app.page)); app.live(ctx); adapt(ctx, false); }
    ctx.setTransform(f.k, 0, 0, f.k, f.x, f.y); // what lies over the board: ruler, spotlight, magic ink, laser
    for (const fn of app.overlays) fn(ctx);
    if (app.toolId === 'laser') app.tool.drawOverlay(ctx);
    ctx.restore();
  }
}
