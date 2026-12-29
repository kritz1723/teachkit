// Chemistry kit: the periodic table, element tiles, balancing, molar mass. (Lab equipment is in
// diagrams/glassware.js.)   'element' type { x, y, w, h, z }
import { FONT } from '../../core/editor.js';
import { boxBounds, inBox, scaleBox } from '../../core/xform.js';
import { uuid } from '../../core/scene.js';
import { ELEMENTS, BY_SYMBOL, FAMILIES, shells, massText } from './elements.js';
import { balance, toTex, molarMass, pretty } from './formula.js';
import { installMolecules } from './molecule.js';
import { CHEM_SIMS } from './sims.js';
import { BONDS } from './dotcross.js';
import { CHEM_NUMS } from './numericals.js';
import { installSetups } from './setups.js';
import { SHAPES } from './shapes3d.js';
import { addSims, insertSims } from '../sims/index.js';
import { icons } from '../../core/icons.js';
import { texToSvg } from '../whiteboard/equation.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const i = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const ICONS = {
  table: i('<path d="M3 5v14h18V5h-4v4H7V5zM7 9v10M12 9v10M17 9v10M3 9h4M17 9h4M3 14h18"/>'),
  balance: i('<path d="M12 4v16M8 20h8M4 7h16M4 7l-2.500 6h5zM20 7l-2.500 6h5z"/>'),
  mass: i('<path d="M6 9h12l2.500 11h-17z"/><circle cx="12" cy="6" r="2.500"/><path d="M9 15h6"/>'),
};

export const elementType = {
  tapPick: true,
  prepare: (o) => ({ bounds: boxBounds(o, 1) }),
  render(ctx, o) {
    const e = ELEMENTS[o.z - 1], k = o.w / 100;
    if (!e) return;
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(k, k);
    ctx.fillStyle = FAMILIES[e.family][1]; ctx.strokeStyle = '#3a3f47'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.roundRect(0, 0, 100, 116, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1d1d1f'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.font = `600 16px ${FONT}`; ctx.fillText(e.z, 8, 15);
    ctx.textAlign = 'center'; ctx.font = `700 42px ${FONT}`; ctx.fillText(e.sym, 50, 50); ctx.font = `13px ${FONT}`; ctx.fillText(e.name, 50, 82, 92); ctx.fillText(massText(e), 50, 101);
    ctx.restore();
  },
  hitTest: (o, x, y, r) => inBox(o, x, y, r),
  translate: (o, dx, dy) => ({ x: o.x + dx, y: o.y + dy }),
  scale: scaleBox, zIndex: () => 0, erasable: false,
  ports: (o) => [['n', 0.5, 0], ['e', 1, 0.5], ['s', 0.5, 1], ['w', 0, 0.5]].map(([name, u, v]) => ({ name, x: o.x + o.w * u, y: o.y + o.h * v, kind: 'side' })),
  edit: (o, app) => openTable(app, o.z),
};

function dialog(html, cls = '') {
  const el = document.createElement('div');
  el.className = 'fb-back'; el.innerHTML = `<div class="fb ${cls}" role="dialog" aria-modal="true" aria-labelledby="ch-h">${html}</div>`;
  document.body.appendChild(el);
  el.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') el.remove(); });
  el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('[data-x]')) el.remove(); });
  return el;
}

export function openTable(app, z = 1) {
  const cell = (e) => { const col = e.group || e.z - (e.period === 6 ? 57 : 89) + 3, row = e.group ? e.period : e.period + 3; return `<button data-z="${e.z}" style="grid-area:${row}/${col};background:${FAMILIES[e.family][1]}" aria-label="${e.name}"><small>${e.z}</small><b>${e.sym}</b></button>`; };
  const el = dialog(`<div class="pt-top"><h2 id="ch-h">Periodic table</h2><button class="act" data-x>Close</button></div><div class="pt-i" aria-live="polite"></div>
    <div class="pt-s"><div class="pt">${ELEMENTS.map(cell).join('')}<i style="grid-area:6/3">57–71</i><i style="grid-area:7/3">89–103</i></div></div>
    <div class="pt-k">${Object.entries(FAMILIES).map(([k, [n, c]]) => `<button data-f="${k}" aria-pressed="false"><i style="background:${c}"></i>${n}</button>`).join('')}</div>`, 'ptable');
  const show = (n) => {
    z = n; const e = ELEMENTS[n - 1];
    el.querySelectorAll('[data-z]').forEach((b) => b.classList.toggle('on', +b.dataset.z === n));
    el.querySelector('.pt-i').innerHTML = `<div class="pt-tile" style="background:${FAMILIES[e.family][1]}"><small>${e.z}</small><b>${e.sym}</b></div>
      <dl><div><dt>${e.name}</dt><dd>${FAMILIES[e.family][0]}${e.state ? `, ${e.state.toLowerCase()} at room temperature` : ''}</dd></div><div><dt>Relative atomic mass</dt><dd>${massText(e)}${e.stable ? '' : ' (longest-lived known form, about)'}</dd></div>
      <div><dt>Place</dt><dd>Period ${e.period}, ${e.group ? `group ${e.group}` : FAMILIES[e.family][0].toLowerCase()}</dd></div><div><dt>Electrons</dt><dd>${shells(e).join(', ')}</dd></div><div><dt>Arrangement</dt><dd>${e.core ? `[${e.core}] ` : ''}${e.subs.map(([s, k]) => `${s}<sup>${k}</sup>`).join(' ')}</dd></div></dl>
      <button class="act primary" data-put>Put on board</button>`;
  };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-z]'), f = e.target.closest('[data-f]');
    if (b) show(+b.dataset.z);
    if (f) { const on = f.getAttribute('aria-pressed') !== 'true'; el.querySelectorAll('[data-f]').forEach((q) => q.setAttribute('aria-pressed', q === f && on)); el.querySelectorAll('[data-z]').forEach((q) => q.classList.toggle('dim', on && ELEMENTS[q.dataset.z - 1].family !== f.dataset.f)); }
    if (e.target.closest('[data-put]')) { el.remove(); app.place({ type: 'element', x: 0, y: 0, w: 100, h: 116, z }); }
  });
  show(z); el.querySelector(`[data-z="${z}"]`).focus();
}

// Put an equation on the board; with an answer, the answer goes below it under a cover.
async function putEquations(app, texs, cover) {
  const size = 34, color = app.style.pen.color, objs = []; let y = 0;
  for (const [k, tex] of texs.entries()) {
    const r = await texToSvg(tex); if (r.error) throw new Error(r.error);
    const o = { id: uuid(), type: 'equation', x: 0, y, w: +(r.w * size).toFixed(2), h: +(r.h * size).toFixed(2), tex, size, color }; objs.push(o);
    if (cover && k === texs.length - 1) objs.push({ id: uuid(), type: 'cover', x: -10, y: y - 10, w: Math.ceil(o.w) + 20, h: Math.ceil(o.h) + 20, color: app.style.cover?.color || '#d9dee6' });
    y += o.h + 34;
  }
  const v = app.view.visible(), w = Math.max(...objs.map((o) => o.w)), dx = Math.round((v.x0 + v.x1 - w) / 2), dy = Math.round((v.y0 + v.y1 - y) / 2);
  for (const o of objs) { o.x += dx; o.y += dy; }
  app.exec({ op: 'batch', cmds: objs.map((obj) => ({ op: 'add', page: app.page.id, obj })) });
  app.setTool('select'); app.select(objs.map((o) => o.id));
}

export function openBalance(app) {
  const el = dialog(`<h2 id="ch-h">Balance an equation</h2><p class="fb-sub">Type it without the numbers. Charges: Fe^3+, SO4^2-. States: (s), (l), (g), (aq).</p>
    <input type="text" id="bal-in" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Equation" placeholder="C3H8 + O2 -> CO2 + H2O">
    <div class="eq-view" id="bal-out" aria-live="polite"></div><p class="err" id="bal-err" role="alert"></p>
    <label class="row"><span>Ask first, then reveal<small>Puts it on the board unbalanced, with the answer under a cover</small></span><input type="checkbox" id="bal-hide" checked></label>
    <div class="fb-row"><button class="act" data-x>Cancel</button><button class="act primary" id="bal-go">Put on board</button></div>`, 'chem');
  const $ = (id) => el.querySelector('#' + id); let b = null, n = 0, t;
  const run = async () => {
    const s = $('bal-in').value.trim(), me = ++n; b = null; $('bal-err').textContent = '';
    if (!s) { $('bal-out').textContent = ''; return; }
    try {
      const r = balance(s), pic = await texToSvg(toTex(r));
      if (me !== n) return;
      b = r; const img = Object.assign(new Image(), { alt: toTex(r), src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(pic.svg.replaceAll('currentColor', '#1d1d1f')) }); img.style.width = pic.w * 26 + 'px'; $('bal-out').replaceChildren(img);
    } catch (e) { if (me === n) { $('bal-out').textContent = ''; $('bal-err').textContent = e.message; } }
  };
  $('bal-in').addEventListener('input', () => { clearTimeout(t); t = setTimeout(run, 250); });
  const go = async () => {
    clearTimeout(t); await run(); if (!b) { $('bal-in').focus(); return; }
    const hide = $('bal-hide').checked;
    try { await putEquations(app, hide ? [toTex(b, false), toTex(b)] : [toTex(b)], hide); el.remove(); if (hide) app.toast('The balanced equation is under the cover. Press Reveal next to show it.', 5000); } catch (e) { $('bal-err').textContent = e.message; }
  };
  $('bal-go').addEventListener('click', go); $('bal-in').addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  $('bal-in').focus();
}

export function openMass(app) {
  const el = dialog(`<h2 id="ch-h">Molar mass</h2><input type="text" id="mm-in" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Formula" placeholder="Ca(OH)2 or CuSO4·5H2O"><div id="mm-out" aria-live="polite"></div><p class="err" id="mm-err" role="alert"></p>
    <div class="fb-row"><button class="act" data-x>Cancel</button><button class="act primary" id="mm-go" disabled>Put on board</button></div>`, 'chem');
  const $ = (id) => el.querySelector('#' + id); let r = null; const f = (v) => String(+v.toFixed(3));
  const run = () => {
    r = null; $('mm-err').textContent = ''; $('mm-out').innerHTML = '';
    if ($('mm-in').value.trim()) try { r = molarMass($('mm-in').value); $('mm-out').innerHTML = `<table><tbody>${r.rows.map((q) => `<tr><th>${q.name}</th><td>${q.n} × ${f(q.mass)}</td><td>${f(q.sum)}</td></tr>`).join('')}</tbody><tfoot><tr><th>${esc(pretty(r.src))}</th><td></td><td>${r.total.toFixed(2)} g/mol</td></tr></tfoot></table>`; } catch (e) { $('mm-err').textContent = e.message; }
    $('mm-go').disabled = !r;
  };
  const go = () => {
    if (!r) return; el.remove();
    app.place({ type: 'text', x: 0, y: 0, text: [`Molar mass of ${pretty(r.src)}`, ...r.rows.map((q) => `${q.sym}:  ${q.n} × ${f(q.mass)} = ${f(q.sum)}`), `Total = ${r.total.toFixed(2)} g/mol`].join('\n'), size: 26, color: app.style.pen.color });
  };
  $('mm-in').addEventListener('input', run); $('mm-go').addEventListener('click', go); $('mm-in').addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  $('mm-in').focus();
}

export default {
  id: 'chemistry',
  install(app) {
    app.registerType('element', elementType);
    const add = (id, label, icon, run, hint) => app.inserts.push({ id, group: 'Chemistry', kit: 'chemistry', label, hint, icon, run: () => run(app) });
    add('ptable', 'Periodic table', ICONS.table, () => openTable(app), 'All 118 elements: tap one for its facts, or put it on the board'); add('balance', 'Balance an equation', ICONS.balance, openBalance, 'Type an equation and get it balanced'); add('molar', 'Molar mass', ICONS.mass, openMass, 'Type a formula and see the working');
    installMolecules(app, icons.eraser);
    installSetups(app);
    addSims({ ...CHEM_SIMS, ...BONDS, ...SHAPES, ...CHEM_NUMS });
    const steps = i('<path d="M4 5h9M4 10h13M4 15h7"/><path d="m14 18 2.500 2.500L21 15"/>'); insertSims(app, 'Chemistry numericals', CHEM_NUMS, Object.fromEntries(Object.keys(CHEM_NUMS).map((k) => [k, steps])));
    insertSims(app, 'Bonding and shapes', { ...BONDS, ...SHAPES }, {
      dotcross: i('<circle cx="8.500" cy="12" r="6"/><circle cx="15.500" cy="12" r="6"/><circle cx="12" cy="10" r="1" fill="currentColor"/><path d="m11 13 2 2M13 13l-2 2"/>'), shapes3d: i('<circle cx="12" cy="11" r="3"/><circle cx="12" cy="3.500" r="1.800"/><circle cx="4.500" cy="16" r="1.800"/><circle cx="19.500" cy="16" r="1.800"/><circle cx="13" cy="20" r="1.800"/><path d="M12 8V5.300M9.400 12.600 6 15M14.600 12.600 18 15M12.400 14l.4 4.200"/>'),
    });
    insertSims(app, 'Chemistry simulations', CHEM_SIMS, {
      particles: i('<rect x="3" y="4" width="18" height="16" rx="1"/><circle cx="7" cy="16" r="2"/><circle cx="12" cy="16" r="2"/><circle cx="17" cy="16" r="2"/><circle cx="9.500" cy="11.500" r="2"/><circle cx="16" cy="8" r="2"/>'),
      titration: i('<path d="M10.500 2v7l1.500 2 1.500-2V2M12 11v2M10 13h4l4 8H6zM8 18h8"/>'), atom: i('<circle cx="12" cy="12" r="2.500"/><circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="3.500" r="1.200"/><circle cx="12" cy="20.500" r="1.200"/>'),
    });
  },
};
