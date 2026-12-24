// The board's colour and its lines, for this page or all of them, and what new boards start with.
import { PAPERS } from '../../core/ink.js';
import { BACKGROUNDS } from '../../core/app.js';
import { pop } from './pop.js';

export function installPaper(app) {
  app.openPaper = (near) => {
    let all = app.note.pages.length > 1 && app.note.pages.every((p) => (p.paper || '') === (app.page.paper || ''));
    const body = () => {
      const pg = app.page, chip = (k, arg, label, on, style) => `<button class="pp" data-pop="${k}:${arg}" aria-pressed="${on}"><i class="bg-${k === 'bg' ? arg : pg.bg}" style="${style}"></i><span>${label}</span></button>`;
      return `<div class="pp-g">${Object.entries(PAPERS).map(([k, p]) => chip('paper', k, p.label, (pg.paper || '') === k, `--p:${p.color}`)).join('')}</div>
        <h3>Lines</h3><div class="pp-g four">${Object.entries(BACKGROUNDS).map(([k, l]) => chip('bg', k, l, pg.bg === k, `--p:${PAPERS[pg.paper || '']?.color || '#fff'}`)).join('')}</div>
        ${app.note.pages.length > 1 ? `<label class="row"><span>Every page of this board</span><input type="checkbox" data-all${all ? ' checked' : ''}></label>` : ''}
        <label class="row"><span>Start new boards with this colour</span><input type="checkbox" data-start${(app.settings.get().paper || '') === (pg.paper || '') ? ' checked' : ''}></label>`;
    };
    const draw = (el) => { const q = document.createElement('div'); q.innerHTML = body(); el.querySelector('.pp-body').replaceChildren(...q.childNodes); el.classList.toggle('dk', !!app.page.paper); };
    const el = pop(app, 'paper', { title: 'Board colour', near, html: '<div class="pp-body"></div>',
      onClick: (a, b, el2) => { const [k, v] = a.split(':'); app.setPageProps({ [k]: v }, all); draw(el2); },
      onInput: (t) => { if ('all' in t.dataset) { all = t.checked; if (all) app.setPageProps({ paper: app.page.paper || '', bg: app.page.bg }, true); } if ('start' in t.dataset) app.settings.set('paper', t.checked ? app.page.paper || '' : ''); } });
    if (el) { draw(el); el.place(); }
  };
}
