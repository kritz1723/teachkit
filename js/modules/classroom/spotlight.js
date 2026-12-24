// Spotlight: darkens the board except for one lit area. Write inside it with any tool as usual;
// press and drag in the dark part to move the light. Never saved, never in exports.
const s = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const SPOT_ICON = s('<circle cx="12" cy="12" r="4.500"/><path d="M12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300L7 7M17 17l1.700 1.700M5.300 18.700L7 17M17 7l1.700-1.700"/>');
const ROUND = s('<circle cx="12" cy="12" r="8"/>'), WIDE = s('<rect x="3" y="7" width="18" height="10" rx="1.500"/>');
const CROSS = s('<path d="M6 6l12 12M18 6L6 18"/>'), PLUS = s('<path d="M12 5v14M5 12h14"/>'), MINUS = s('<path d="M5 12h14"/>');

// is a point in the dark? light: { x, y, rx, ry, box }
export const inDark = (l, x, y) => { const u = (x - l.x) / l.rx, v = (y - l.y) / l.ry; return l.box ? Math.abs(u) > 1 || Math.abs(v) > 1 : u * u + v * v > 1; };

export class Spotlight {
  constructor(app) {
    this.app = app; this.light = null; this.box = false;
    this.bar = Object.assign(document.createElement('div'), { id: 'spotbar', className: 'pill classbar', hidden: true });
    this.bar.setAttribute('role', 'group'); this.bar.setAttribute('aria-label', 'Spotlight');
    app.root.appendChild(this.bar);
    this.bar.addEventListener('click', (e) => { const b = e.target.closest('[data-spot]'); if (b) { this.act(b.dataset.spot); b.blur(); } });
    app.overlays.push((ctx) => this.draw(ctx));
    app.shades.push((pt) => this.dark(pt)); // a tap in the dark moves the light, it never opens a cover there
    app.grabs.unshift((pt) => (this.dark(pt) ? this : null));
    app.bus.on('escape', () => this.off());
    app.bus.on('note', () => this.off());
    app.bus.on('ui', () => { if (this.light && this.page !== app.page.id) this.centre(); });
  }
  dark(pt) { return !!this.light && inDark(this.light, pt.x, pt.y); }
  toggle() { this.light ? this.off() : this.on(); }
  on() { this.k = 0.24; this.centre(); this.app.toast('Drag in the dark part to move the light. Write inside it as usual. Esc turns it off.', 5000); }
  off() { if (!this.light) return; this.light = null; this.bar.hidden = true; this.app.invalidate('overlay'); }
  centre() { const { w, h } = this.app.layers, c = this.app.view.toWorld(w / 2, h / 2); this.light = { x: c.x, y: c.y }; this.page = this.app.page.id; this.fit(); }
  // k = the light's half height as a part of the screen
  fit() {
    const { w, h } = this.app.layers, z = this.app.view.v.zoom, r = this.k * Math.min(w, h);
    Object.assign(this.light, { box: this.box, rx: (this.box ? Math.min(r * 2, w * 0.48) : r) / z, ry: r / z });
    this.app.invalidate('overlay'); this.show();
  }
  act(a) {
    if (a === 'off') return this.off();
    if (a === 'shape') this.box = !this.box;
    if (a === 'big') this.k = Math.min(0.5, this.k * 1.25);
    if (a === 'small') this.k = Math.max(0.08, this.k / 1.25);
    this.fit();
  }
  show() {
    const b = (k, icon, label, text) => `<button class="btn${text ? ' txt' : ''}" data-spot="${k}" title="${label}" aria-label="${label}">${icon}${text ? `<span>${text}</span>` : ''}</button>`;
    this.bar.innerHTML = b('shape', this.box ? ROUND : WIDE, this.box ? 'Make it round' : 'Make it a wide box') + b('small', MINUS, 'Smaller light') + b('big', PLUS, 'Bigger light') + b('off', CROSS, 'Turn the spotlight off (Esc)', 'Off');
    this.bar.hidden = false;
  }
  // dragging in the dark: the light comes to the pointer, then follows it
  begin(pt) { this.add([pt]); }
  add(l) { const p = l.at(-1); if (!p || !this.light) return; const w = this.app.view.toWorld(p.sx, p.sy); this.light.x = w.x; this.light.y = w.y; this.app.invalidate('overlay'); }
  end() {} cancel() {}

  draw(ctx) {
    const l = this.light;
    if (!l) return;
    const { w, h } = this.app.layers, z = this.app.view.v.zoom, c = this.app.view.toScreen(l.x, l.y), rx = l.rx * z, ry = l.ry * z;
    const hole = () => { if (l.box) ctx.roundRect(c.sx - rx, c.sy - ry, rx * 2, ry * 2, 10); else ctx.ellipse(c.sx, c.sy, rx, ry, 0, 0, Math.PI * 2); };
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.moveTo(c.sx + rx, c.sy); hole();
    ctx.fillStyle = 'rgba(12, 16, 24, .8)'; ctx.fill('evenodd');
    ctx.beginPath(); hole(); ctx.strokeStyle = 'rgba(255, 255, 255, .85)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  }
}
