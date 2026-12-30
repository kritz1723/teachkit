// Favourite pens: up to four colour-and-thickness pairs, one tap or keys 1 to 4. Kept in the settings
// of this browser: settings.pens = [{ tool: 'pen' | 'highlighter', color, w }].
export const MAX_PENS = 4;
const INKS = ['pen', 'marker', 'highlighter', 'brush'];
const FIRST = [{ tool: 'pen', color: '#1d1d1f', w: 3 }, { tool: 'pen', color: '#d62828', w: 3 }, { tool: 'highlighter', color: '#ffd60a', w: 22 }];
export const samePen = (a, b) => !!a && !!b && a.tool === b.tool && a.color === b.color && a.w === b.w;
export const cleanPens = (l) => (Array.isArray(l) ? l.filter((p) => INKS.includes(p?.tool) && /^#[0-9a-f]{3,8}$/i.test(p.color) && p.w > 0).slice(0, MAX_PENS) : FIRST);
// The star: keeps this pen, or lets it go if it is already kept. null = there is no room.
export function togglePen(list, pen) {
  if (list.some((p) => samePen(p, pen))) return list.filter((p) => !samePen(p, pen));
  return list.length < MAX_PENS ? [...list, pen] : null;
}

const s = (d, f) => `<svg viewBox="0 0 24 24" aria-hidden="true"${f ? ' style="fill:currentColor"' : ''}>${d}</svg>`;
const STAR = '<path d="M12 3.500l2.600 5.300 5.900.9-4.200 4.100 1 5.800-5.300-2.800-5.300 2.800 1-5.800-4.200-4.100 5.900-.9z"/>';

export function installPens(app) {
  const P = app.pens = {
    get list() { return cleanPens(app.settings.get().pens); },
    get now() { const id = app.toolId; return INKS.includes(id) ? { tool: id, color: app.style[id].color, w: app.style[id].w } : null; },
    use(i) { const p = P.list[i]; if (!p) return false; app.style[p.tool].color = p.color; app.style[p.tool].w = p.w; app.setTool(p.tool); return true; },
    star() {
      if (!P.now) return;
      const next = togglePen(P.list, P.now);
      if (!next) { app.toast(`You have ${MAX_PENS} favourites. Tap one, then tap the star to let it go.`, 4500); return; }
      app.toast(next.length > P.list.length ? `Kept as favourite ${next.length}. Tap it, or press ${next.length}.` : 'No longer a favourite.', 3000);
      app.settings.set('pens', next); app.bus.emit('ui');
    },
    chip: (p, i, attr) => `<button class="fav${p.tool === 'highlighter' ? ' hl' : ''}${samePen(p, P.now) ? ' on' : ''}" ${attr} title="Favourite ${p.tool} ${i + 1} (${i + 1})" aria-label="Favourite ${p.tool} ${i + 1}" style="--c:${p.tool === 'highlighter' ? p.color : app.ink(p.color)};--d:${Math.round(p.tool === 'pen' ? 5 + p.w * 1.7 : 8 + p.w / 3)}px"><i></i></button>`,
    html() { // for the options of the pen and the highlighter
      const kept = P.list.some((p) => samePen(p, P.now));
      return P.list.map((p, i) => P.chip(p, i, `data-act="fav" data-arg="${i}"`)).join('') + `<button class="btn${kept ? ' on' : ''}" data-act="star" title="${kept ? 'Let this favourite go' : 'Keep this pen as a favourite'}" aria-label="${kept ? 'Let this favourite go' : 'Keep this pen as a favourite'}" aria-pressed="${kept}">${s(STAR, kept)}</button>`;
    },
  };
  for (let i = 0; i < MAX_PENS; i++) app.keys.set(String(i + 1), () => P.use(i));
}
