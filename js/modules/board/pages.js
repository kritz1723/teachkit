// All pages at a glance: tap one to go there, drag to change the order, duplicate, delete, add.
import { freshIds } from '../../core/clip.js';
import { newPage, uuid } from '../../core/scene.js';
import { icons } from '../../core/icons.js';

const W = 300, H = 188;

export function installPages(app) {
  app.openPages = () => {
    const note = app.note, el = document.createElement('div');
    el.className = 'fb-back pg-back';
    el.innerHTML = `<div class="fb pgs" role="dialog" aria-modal="true" aria-labelledby="pgs-h"><header><h2 id="pgs-h">Pages</h2><button class="act" data-p="undo">${icons.undo}<span>Undo</span></button><button class="act primary" data-p="close">Done</button></header>
      <p class="fb-sub">Tap a page to open it. Drag one, or use the arrows, to change the order.</p><div class="pgs-g"></div></div>`;
    document.body.appendChild(el);
    const grid = el.querySelector('.pgs-g'), pics = new Map();
    const picture = (i) => app.withPage(i, () => app.drawThumb(W, H));
    const draw = () => {
      grid.innerHTML = note.pages.map((p, i) => `<div class="pgs-c${i === app.pageIndex ? ' on' : ''}" data-i="${i}">
        <button class="pgs-t" data-p="go" aria-label="Open page ${i + 1}"${i === app.pageIndex ? ' aria-current="page"' : ''}></button>
        <div class="pgs-b"><b>${i + 1}</b>${p.notes ? '<em title="Has your notes">notes</em>' : ''}<span></span>
          <button class="card-act" data-p="left" title="Move earlier" aria-label="Move page ${i + 1} earlier"${i ? '' : ' disabled'}>${icons.prev}</button><button class="card-act" data-p="right" title="Move later" aria-label="Move page ${i + 1} later"${i < note.pages.length - 1 ? '' : ' disabled'}>${icons.next}</button>
          <button class="card-act" data-p="dup" title="Duplicate" aria-label="Duplicate page ${i + 1}">${icons.copy}</button><button class="card-act" data-p="del" title="Delete" aria-label="Delete page ${i + 1}"${note.pages.length > 1 ? '' : ' disabled'}>${icons.trash}</button></div></div>`).join('')
        + `<div class="pgs-c"><button class="pgs-t pgs-new" data-p="new">${icons.plus}<span>New page</span></button></div>`;
      note.pages.forEach((p, i) => { const q = grid.children[i].firstElementChild; if (!pics.has(p)) pics.set(p, picture(i)); q.appendChild(pics.get(p)); });
      el.querySelector('[data-p=undo]').disabled = !app.history.canUndo;
    };
    const close = () => { off(); el.remove(); };
    const off = app.bus.on('change', () => { pics.clear(); draw(); });
    const go = (i) => { app.goToPage(i); app.bus.emit('ui'); app.bus.emit('view'); };
    const stay = (fn) => { const cur = app.page; fn(); const i = note.pages.indexOf(cur); if (i >= 0 && i !== app.pageIndex) { app.pageIndex = i; app._index = null; } go(app.pageIndex); draw(); };
    const move = (from, to) => { if (from === to || to < 0 || to >= note.pages.length) return; stay(() => app.exec({ op: 'movePage', page: note.pages[from].id, from, to })); };
    const act = (a, i) => {
      if (a === 'close') close();
      if (a === 'go') { go(i); close(); }
      if (a === 'left') move(i, i - 1);
      if (a === 'right') move(i, i + 1);
      if (a === 'undo') { app.undo(); go(app.pageIndex); draw(); }
      if (a === 'dup') stay(() => { const p = structuredClone(note.pages[i]); app.exec({ op: 'addPage', pageObj: { ...p, id: uuid(), objects: freshIds(p.objects) }, index: i + 1 }); });
      if (a === 'del') {
        const p = note.pages[i], here = i === app.pageIndex, k = app.pageIndex;
        app.exec({ op: 'removePage', pageObj: p, index: i }); app._index = null;
        app.pageIndex = Math.min(note.pages.length - 1, here ? i : k > i ? k - 1 : k); app.selection.clear(); go(app.pageIndex); draw();
      }
      if (a === 'new') { app.exec({ op: 'addPage', pageObj: newPage(app.page.bg, app.page.paper), index: note.pages.length }); app.goToPage(note.pages.length - 1); close(); }
    };
    // drag to reorder; a press without moving is a tap
    let d = null;
    grid.addEventListener('pointerdown', (e) => {
      const c = e.target.closest('.pgs-t')?.closest('[data-i]');
      if (c && e.button === 0) d = { c, id: e.pointerId, x: e.clientX, y: e.clientY, on: false, touch: e.pointerType === 'touch', t: performance.now() };
    });
    const at = (e) => { const q = document.elementFromPoint(e.clientX, e.clientY)?.closest('.pgs-c[data-i]'); return q && grid.contains(q) ? +q.dataset.i : null; };
    addEventListener('pointermove', function mv(e) {
      if (!el.isConnected) { removeEventListener('pointermove', mv); return; }
      if (!d || e.pointerId !== d.id) return;
      if (!d.on) { if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8 || d.touch) return; d.on = true; d.c.classList.add('drag'); }
      d.c.style.transform = `translate(${e.clientX - d.x}px, ${e.clientY - d.y}px)`;
      grid.querySelectorAll('.over').forEach((q) => q.classList.remove('over'));
      const i = at(e); if (i != null && i !== +d.c.dataset.i) grid.children[i].classList.add('over');
    });
    addEventListener('pointerup', function up(e) {
      if (!el.isConnected) { removeEventListener('pointerup', up); return; }
      if (!d || e.pointerId !== d.id) return;
      const was = d; d = null;
      if (!was.on) return;
      el.quiet = performance.now(); const to = at(e);
      was.c.classList.remove('drag'); was.c.style.transform = ''; grid.querySelectorAll('.over').forEach((q) => q.classList.remove('over'));
      if (to != null) move(+was.c.dataset.i, to);
    });
    el.addEventListener('click', (e) => {
      if (performance.now() - (el.quiet || -1e4) < 80) return; // the click that ends a drag
      if (e.target === el) { close(); return; }
      const b = e.target.closest('[data-p]'); if (b) act(b.dataset.p, +b.closest('[data-i]')?.dataset.i);
    });
    el.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') close(); });
    draw();
    app.ready(note.pages).then(() => { if (el.isConnected) { pics.clear(); draw(); } });
    (grid.querySelector('.on .pgs-t') || grid.querySelector('.pgs-t')).focus();
    grid.querySelector('.on')?.scrollIntoView({ block: 'nearest' });
  };
}
