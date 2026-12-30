// In-place text editor: a textarea laid over the board at an object's position.
export function editText(app, { x, y, text = '', size, color, w, h, bg, pad = 0, hideId, center, onKey, onCommit }) {
  const ta = document.createElement('textarea');
  ta.className = 'ted' + (w ? ' boxed' : '');
  ta.value = text;
  ta.spellcheck = true; if (center) ta.style.textAlign = 'center';
  ta.setAttribute('aria-label', 'Text');
  app.root.appendChild(ta);
  const place = () => {
    const z = app.view.v.zoom, s = app.view.toScreen(x, y), r = app.layers.rect;
    Object.assign(ta.style, {
      left: r.left + s.sx + 'px', top: r.top + s.sy + 'px', fontSize: size * z + 'px', color: bg ? color : app.ink(color),
      padding: pad * z + 'px', background: bg || 'transparent',
      width: w ? w * z + 'px' : '', height: h ? h * z + 'px' : '',
    });
    if (!w) { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; }
  };
  place();
  const off = app.bus.on('view', place);
  if (hideId) { app.hidden.add(hideId); app.invalidate('objects'); }
  let done = false;
  const finish = () => {
    if (done) return;
    done = true; off();
    if (hideId) { app.hidden.delete(hideId); app.invalidate('objects'); }
    const v = ta.value;
    ta.remove();
    onCommit(v);
  };
  ta.addEventListener('input', place);
  ta.addEventListener('blur', finish);
  ta.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (onKey?.(e, finish)) return;
    if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); ta.blur(); }
  });
  ta.addEventListener('pointerdown', (e) => e.stopPropagation());
  setTimeout(() => { ta.focus(); if (text) ta.select(); }, 0);
  return { finish };
}

// Shared text helpers (canvas measuring + wrapping).
let mctx;
export const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
export function measure(text, size) {
  mctx ||= document.createElement('canvas').getContext('2d');
  mctx.font = `${size}px ${FONT}`;
  return mctx.measureText(text).width;
}
export function wrap(text, size, maxW) {
  const out = [];
  for (const para of String(text).split('\n')) {
    let line = '';
    for (const word of para.split(/(\s+)/)) {
      const t = line + word;
      if (line && measure(t.trimEnd(), size) > maxW) { out.push(line.trimEnd()); line = word.trimStart(); }
      else line = t;
    }
    out.push(line);
  }
  return out;
}
