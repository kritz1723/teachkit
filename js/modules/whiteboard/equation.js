// 'equation' type { x, y, w, h, tex, size, color, rot? }: LaTeX typed in a dialog with a live preview,
// drawn as shapes by MathJax (vendored, loaded the first time a board has an equation).
// Chemistry works too: \ce{2H2 + O2 -> 2H2O}.
import { loadPicture } from '../../core/pictures.js';
import { boxBounds, inBox, drawTurned, scaleBox, rotateBox } from '../../core/xform.js';
import { darkInk, isDark } from '../../core/ink.js';
import { FONT } from '../../core/editor.js';

const MATHJAX = 'vendor/mathjax-3.2.2/tex-svg-full.js';
export const SIZES = [24, 36, 56];
let loading = null;

export function loadMath() {
  return loading ||= new Promise((res, rej) => {
    globalThis.MathJax = {
      startup: { typeset: false, ready() { globalThis.MathJax.startup.defaultReady(); res(globalThis.MathJax); } },
      options: { enableMenu: false, enableAssistiveMml: false },
      svg: { fontCache: 'none' },
    };
    const s = Object.assign(document.createElement('script'), { src: MATHJAX });
    s.onerror = () => { loading = null; s.remove(); rej(new Error('Could not load the equation writer. Check the connection and try again.')); };
    document.head.appendChild(s);
  });
}

// LaTeX -> { svg, w, h (in em), error }
export async function texToSvg(tex) {
  const MJ = await loadMath();
  const el = MJ.tex2svg(tex, { display: true }).querySelector('svg');
  const error = el.querySelector('[data-mjx-error]')?.getAttribute('data-mjx-error') || '';
  const [, , vw, vh] = el.getAttribute('viewBox').split(/\s+/).map(Number);
  el.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  el.setAttribute('width', vw / 5); el.setAttribute('height', vh / 5); // drawn from outlines, so any size stays sharp
  el.removeAttribute('style');
  return { svg: new XMLSerializer().serializeToString(el), w: vw / 1000, h: vh / 1000, error };
}

const key = (o) => `tex|${o.color}|${o.tex}`;
const started = new Map(); // key -> promise of the picture entry
function picture(app, o, dark) {
  if (dark) o = { ...o, color: darkInk(o.color) };
  const k = key(o), e = loadPicture(app, k);
  if (e) return e;
  if (!started.has(k)) {
    started.set(k, texToSvg(o.tex).then(({ svg }) => {
      const src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replaceAll('currentColor', o.color));
      return loadPicture(app, k, src).done;
    }).catch((err) => { console.warn(err); started.delete(k); }));
  }
  return null;
}

export const equationType = {
  tapPick: true,
  prepare: (o) => ({ bounds: boxBounds(o, 2) }),
  render(ctx, o, c, app) {
    const e = picture(app, o, ctx.dark);
    drawTurned(ctx, o, () => {
      if (e?.ok) { ctx.drawImage(e.img, o.x, o.y, o.w, o.h); return; }
      ctx.save(); ctx.fillStyle = o.color; ctx.globalAlpha = 0.6; ctx.font = `${Math.max(10, o.size * 0.5)}px ${FONT}`; ctx.textBaseline = 'middle';
      ctx.fillText(o.tex, o.x, o.y + o.h / 2); ctx.restore();
    });
  },
  hitTest: (o, x, y, r) => inBox(o, x, y, r),
  translate: (o, dx, dy) => ({ x: o.x + dx, y: o.y + dy }),
  scale: (o, fx, fy, ax, ay) => ({ ...scaleBox(o, fx, fy, ax, ay), size: +(o.size * fx).toFixed(2) }),
  rotate: rotateBox,
  ready: async (o, app) => {
    for (const dark of [false, ...(app.note.pages.some(isDark) ? [true] : [])]) { const q = dark ? { ...o, color: darkInk(o.color) } : o; picture(app, q); await started.get(key(q)); await loadPicture(app, key(q))?.done; }
  },
  edit: (o, app) => openEquation(app, o),
};

// Buttons that type the LaTeX for you; '|' is where the cursor lands.
const PARTS = [
  ['a⁄b', '\\frac{|}{}', 'Fraction'], ['x²', '^{|}', 'Power'], ['x₂', '_{|}', 'Subscript'], ['√', '\\sqrt{|}', 'Square root'], ['ⁿ√', '\\sqrt[n]{|}', 'nth root'],
  ['( )', '\\left(|\\right)', 'Brackets that grow'], ['×', '\\times ', 'Times'], ['÷', '\\div ', 'Divide'], ['±', '\\pm ', 'Plus or minus'], ['≤', '\\le ', 'Less than or equal'], ['≥', '\\ge ', 'Greater than or equal'], ['≠', '\\ne ', 'Not equal'], ['≈', '\\approx ', 'About equal'],
  ['∫', '\\int_{|}^{} ', 'Integral'], ['∑', '\\sum_{|}^{} ', 'Sum'], ['lim', '\\lim_{| \\to 0} ', 'Limit'], ['d⁄dx', '\\frac{d}{dx} ', 'Derivative'],
  ['π', '\\pi ', 'pi'], ['θ', '\\theta ', 'theta'], ['α', '\\alpha ', 'alpha'], ['β', '\\beta ', 'beta'], ['λ', '\\lambda ', 'lambda'], ['μ', '\\mu ', 'mu'], ['Ω', '\\Omega ', 'ohm'], ['Δ', '\\Delta ', 'Delta'], ['∞', '\\infty ', 'Infinity'], ['°', '^\\circ ', 'Degree'],
  ['→', '\\to ', 'Arrow'], ['vec', '\\vec{|}', 'Vector'], ['matrix', '\\begin{pmatrix} | & b \\\\ c & d \\end{pmatrix}', 'Matrix'], ['cases', '\\begin{cases} | & x > 0 \\\\ 0 & x \\le 0 \\end{cases}', 'Cases'], ['H₂O', '\\ce{|}', 'Chemistry: write 2H2 + O2 -> 2H2O inside'], ['text', '\\text{|}', 'Plain words'],
];

export function openEquation(app, o = null) {
  document.querySelector('.eq-back')?.remove();
  const color = o?.color || app.style.pen.color, el = document.createElement('div');
  let size = o?.size || app.settings.get().eqSize || SIZES[1], last = null, n = 0;
  el.className = 'fb-back eq-back';
  el.innerHTML = `<div class="fb eq" role="dialog" aria-modal="true" aria-labelledby="eq-h">
    <h2 id="eq-h">${o ? 'Edit equation' : 'Equation'}</h2>
    <div class="eq-view" id="eq-view" aria-live="polite"></div>
    <p class="err" id="eq-err" role="alert"></p>
    <div class="eq-parts">${PARTS.map((p, i) => `<button type="button" data-part="${i}" title="${p[2]}" aria-label="${p[2]}">${p[0]}</button>`).join('')}</div>
    <textarea id="eq-tex" rows="3" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Equation in LaTeX" placeholder="E = mc^2   or press the buttons above"></textarea>
    ${o ? '' : `<div class="bk-seg" role="group" aria-label="Size">${['Small', 'Medium', 'Large'].map((l, i) => `<button type="button" data-size="${SIZES[i]}">${l}</button>`).join('')}</div>`}
    <div class="fb-row"><button class="act" data-eq="close">Cancel</button><button class="act primary" data-eq="ok">${o ? 'Update' : 'Put on board'}</button></div></div>`;
  document.body.appendChild(el);
  const $ = (id) => el.querySelector('#' + id), ta = $('eq-tex');
  ta.value = o?.tex || '';
  const sizes = () => el.querySelectorAll('[data-size]').forEach((b) => b.classList.toggle('on', +b.dataset.size === size));
  const close = () => el.remove();
  const draw = async () => {
    const tex = ta.value.trim(), me = ++n;
    if (!tex) { last = null; $('eq-view').innerHTML = '<span class="fb-sub">The equation shows here as you type.</span>'; $('eq-err').textContent = ''; return null; }
    try {
      const r = await texToSvg(tex);
      if (me !== n) return null;
      last = { ...r, tex };
      $('eq-err').textContent = r.error;
      if (!r.error) {
        const img = Object.assign(new Image(), { alt: tex, src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(r.svg.replaceAll('currentColor', color)) });
        img.style.width = r.w * 30 + 'px';
        $('eq-view').replaceChildren(img);
      }
    } catch (e) { $('eq-err').textContent = e.message; }
    return last;
  };
  const ok = async () => {
    const r = await draw();
    if (!ta.value.trim()) { ta.focus(); return; }
    if (!r || r.error || !el.isConnected) return;
    const box = { tex: r.tex, w: +(r.w * size).toFixed(2), h: +(r.h * size).toFixed(2) };
    close();
    if (o) { if (app.byId(o.id) && r.tex !== o.tex) app.updateObjects([{ id: o.id, patch: box }]); } else app.place({ type: 'equation', x: 0, y: 0, ...box, size, color });
  };
  el.addEventListener('click', (e) => {
    if (e.target === el || e.target.closest('[data-eq=close]')) { close(); return; }
    if (e.target.closest('[data-eq=ok]')) { ok(); return; }
    const s = e.target.closest('[data-size]'), p = e.target.closest('[data-part]');
    if (s) { size = +s.dataset.size; app.settings.set('eqSize', size); sizes(); }
    if (p) {
      const t = PARTS[+p.dataset.part][1], a = ta.selectionStart, b = ta.selectionEnd, picked = ta.value.slice(a, b);
      const txt = t.includes('|') ? t.replace('|', () => picked) : t; // selected text goes inside the part
      ta.setRangeText(txt, a, b, 'end');
      if (t.includes('|')) { const at = a + t.indexOf('|') + picked.length; ta.setSelectionRange(at, at); }
      ta.focus(); draw();
    }
  });
  el.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') close();
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); ok(); }
  });
  let t; ta.addEventListener('input', () => { clearTimeout(t); t = setTimeout(draw, 120); });
  sizes(); draw(); ta.focus();
}
