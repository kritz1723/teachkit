// Two looks for the same tools, kept in settings (look):
//   'side'  tools down the left, their options beside them
//   'bar'   tools along the bottom, options above them; pen, marker, highlighter, brush and eraser
//           share one button and stand in a tray
export const DRAW = ['pen', 'marker', 'highlighter', 'brush', 'eraser'];
export const isBar = (app) => app.settings.get().look === 'bar';

const s = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const LINE_ICONS = {
  select: s('<path d="M5 4l14 6-6 2.200L10.500 19z"/>'),
  hand: s('<path d="M8 12.500V6a1.500 1.500 0 0 1 3 0v5V4.500a1.500 1.500 0 0 1 3 0V11V6a1.500 1.500 0 0 1 3 0v8a6.500 6.500 0 0 1-6.500 6.500c-2.500 0-3.700-1-4.900-2.900L3.400 14a1.500 1.500 0 0 1 2.500-1.600L8 14.500"/>'),
  draw: s('<path d="M4 20l1-4.500L16.500 4a2 2 0 0 1 2.800 0l.7.700a2 2 0 0 1 0 2.800L8.500 19z"/><path d="M14.500 6l3.500 3.500"/>'),
  text: s('<path d="M5 7V5h14v2M12 5v14M9.500 19h5"/>'),
  sticky: s('<path d="M4 4h16v10l-6 6H4z"/><path d="M20 14h-6v6"/>'),
  shapes: s('<rect x="3.500" y="11" width="9.500" height="9.500" rx="1"/><circle cx="16" cy="8" r="4.800"/>'),
  fill: s('<path d="M4 13l8.500-8.500L20 12l-7.500 7.500a1.500 1.500 0 0 1-2.100 0L4 13zM4.500 13H19"/><path d="M21 16c1 1.400 1.300 2.200 1.300 2.900a1.300 1.300 0 0 1-2.600 0c0-.7.3-1.500 1.300-2.900z"/>'),
  connector: s('<rect x="3" y="4" width="7" height="6" rx="1"/><rect x="14" y="14" width="7" height="6" rx="1"/><path d="M10 7h4a3.500 3.500 0 0 1 3.500 3.500V14"/>'),
  laser: s('<path d="M4 20l8-8M10 10l4 4"/><circle cx="17" cy="7" r="1.500" fill="currentColor"/><path d="M17 2.500v1.500M21.500 7H20M20.200 3.800l-1 1"/>'),
};
export const LOOK_ICON = s('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 4v16"/><path d="M12 16.500h6" stroke-width="3"/>');

// What the bar shows: Select, Hand, then the pinned things, with everything that draws as one button.
export function barItems(items) {
  const out = ['select', 'hand'];
  for (const id of items) { const k = DRAW.includes(id) ? 'draw' : id; if (!out.includes(k)) out.push(k); }
  if (!out.includes('draw')) out.splice(2, 0, 'draw');
  return out;
}

// The tray. Each one is drawn standing up, tip at the top; --tc is the colour it writes in.
const EDGE = 'stroke="#4a4f57" stroke-width="1.2" stroke-linejoin="round"', t = (d) => `<svg viewBox="0 0 44 92" aria-hidden="true">${d}</svg>`;
const SHINE = '<path d="M14 46h5v50h-5z" fill="#fff" opacity=".45"/>';
export const TRAY = {
  pen: t(`<path d="M20 12h4l1.500 12h-7z" fill="#c9ced6" ${EDGE}/><path d="M22 2l2 10h-4z" fill="var(--tc)" ${EDGE}/><path d="M18.500 24h7l4.500 18H14z" fill="#2f343c" ${EDGE}/><path d="M13 42h18v52H13z" fill="var(--tc)" ${EDGE}/><path d="M13 42h18v6H13z" fill="#e9ecf0" ${EDGE}/>${SHINE}<path d="M27 52h3v42h-3z" fill="#1b1e23" opacity=".25"/>`),
  marker: t(`<path d="M15 26L18 10c4-4 8-2 9 1l2 15z" fill="var(--tc)" ${EDGE}/><path d="M12 26h20v11H12z" fill="#eef0f3" ${EDGE}/><path d="M9 37h26v57H9z" fill="#fafafa" ${EDGE}/><path d="M9 45h26v9H9z" fill="var(--tc)" ${EDGE}/><path d="M29 37h6v57h-6z" fill="#1b1e23" opacity=".1"/>`),
  highlighter: t(`<path d="M16 24V14l13-8v18z" fill="var(--tc)" ${EDGE}/><path d="M13 24h18v10H13z" fill="#fff" ${EDGE}/><path d="M13 34h18c4 3 6 6 6 11v49H7V45c0-5 2-8 6-11z" fill="var(--tc)" ${EDGE}/><path d="M7 56h30v22H7z" fill="#fff" opacity=".75"/><path d="M30 37c4 3 6 5 6 9v48h-6z" fill="#1b1e23" opacity=".12"/>`),
  brush: t(`<path d="M22 2c2 8 10 13 9 23-.6 6-4 9-9 9s-8.400-3-9-9c-1-9 7-14 9-23z" fill="var(--tc)" ${EDGE}/><path d="M18 14c-2 4-3 7-2 11" stroke="#fff" stroke-width="2" fill="none" opacity=".6" stroke-linecap="round"/><path d="M14.500 33h15l-2 20h-11z" fill="#cfd4db" ${EDGE}/><path d="M15.500 39h13M16 45h12" stroke="#878e99" stroke-width="1.200"/><path d="M16.500 53h11l2 41h-15z" fill="#c98f4e" ${EDGE}/><path d="M18 55h3v39h-3z" fill="#fff" opacity=".35"/>`),
  eraser: t(`<path d="M9 34V18a8 8 0 0 1 8-8h10a8 8 0 0 1 8 8v16z" fill="#f49aa6" ${EDGE}/><path d="M13 32V19a5 5 0 0 1 4-5" stroke="#fff" stroke-width="2.200" fill="none" opacity=".7" stroke-linecap="round"/><path d="M7 34h30v60H7z" fill="#4f78c4" ${EDGE}/><path d="M7 41h30M7 46h30" stroke="#fff" stroke-width="2"/><path d="M31 34h6v60h-6z" fill="#1b1e23" opacity=".14"/>`),
};
export function trayHtml(app) {
  return DRAW.filter((id) => app.tools.has(id)).map((id) => {
    const x = app.tools.get(id), on = app.toolId === id, c = app.style[id]?.color;
    return `<button class="tr${on ? ' on' : ''}" data-act="tray" data-arg="${id}" style="--tc:${c || '#888'}" title="${x.name} (${x.key?.toUpperCase() || ''})" aria-label="${x.name}" aria-pressed="${on}">${TRAY[id]}</button>`;
  }).join('');
}

export function setLook(app, look) {
  app.settings.set('look', look);
  app.root.classList.toggle('look-bar', look === 'bar');
  app.bus.emit('ui'); app.bus.emit('look', look);
}

// Hand: drag the board about.
export class HandTool {
  constructor(app, def) { Object.assign(this, def); this.app = app; this.cursor = 'grab'; }
  begin(pt) { this.at = pt; this.app.setCursor('grabbing'); }
  add(list) { const q = list[list.length - 1]; if (!q || !this.at) return; this.app.view.panBy(q.sx - this.at.sx, q.sy - this.at.sy); this.at = q; }
  end() { this.at = null; this.app.setCursor(null); }
  cancel() { this.end(); }
}
