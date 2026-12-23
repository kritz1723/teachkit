// "Read drawing": a drawn circuit -> real parts and wires. Three ways in: Claude reads the selected
// drawing, or the teacher lists the parts by hand (no key, no cost). Either way the result is shown
// first and can be corrected; accepting it is one undo step.
import { DEFS, symbolPorts } from './symbols.js';
import { KINDS, G, build, compareCircuits } from './graph.js';
import { extractNetlist } from './netlist.js';
import { MODELS, modelOf, fitSize, estimate, money, readCircuit, loadLedger, saveLedger, charge, judge, spent, monthOf } from './reader.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const CIRCUIT = new Set(['symbol', 'wire', 'junction']);
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const endName = (kind, e) => (kind === 'cell' || kind === 'battery' ? (e === 'a' ? '+' : '−') : kind === 'diode' ? (e === 'a' ? 'Anode' : 'Cathode') : e === 'a' ? 'End 1' : 'End 2');

// What to read: the selection, or everything on the page that is not already circuit parts.
function drawing(app) {
  const sel = app.selectedObjects().filter((o) => !CIRCUIT.has(o.type));
  return sel.length ? sel : app.page.objects.filter((o) => !CIRCUIT.has(o.type) && o.type !== 'sticky');
}
async function snapshot(app, objs) {
  await Promise.all(objs.map((o) => app.types.get(o.type)?.ready?.(o, app)));
  const bs = objs.map((o) => app.prep(o)?.bounds).filter(Boolean);
  if (!bs.length) return null;
  const x0 = Math.min(...bs.map((b) => b.x0)) - 16, y0 = Math.min(...bs.map((b) => b.y0)) - 16, bw = Math.max(...bs.map((b) => b.x1)) + 16 - x0, bh = Math.max(...bs.map((b) => b.y1)) + 16 - y0;
  const s = fitSize(bw, bh), cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.floor(bw * s)); cv.height = Math.max(1, Math.floor(bh * s));
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.setTransform(s, 0, 0, s, -x0 * s, -y0 * s);
  for (const o of objs) { const c = app.prep(o); if (c) { ctx.save(); app.types.get(o.type).render(ctx, o, c, app); ctx.restore(); } }
  return { ids: objs.map((o) => o.id), w: cv.width, h: cv.height, url: cv.toDataURL('image/png'), box: { x0, y0, x1: x0 + bw, y1: y0 + bh }, toBoard: (g) => ({ ...g, parts: g.parts.map((p) => ({ ...p, ax: x0 + p.ax / s, ay: y0 + p.ay / s, bx: x0 + p.bx / s, by: y0 + p.by / s })) }) };
}

// ---------- the list the teacher edits: one row a part, a letter for each joined point ----------
const toRows = (g) => g.parts.map((p) => { const at = (e) => { const i = g.nets.findIndex((n) => n.includes(`${p.id}.${e}`)); return i < 0 ? '' : LETTERS[i] || ''; }; return { ...p, a: at('a'), b: at('b') }; });
function toGraph(rows) {
  const nets = {}, parts = placeRows(rows).map((r, i) => ({ ...r, id: 'P' + (i + 1) }));
  parts.forEach((p) => { for (const e of p.kind === 'ground' ? ['a'] : ['a', 'b']) if (p[e]) (nets[p[e]] ??= []).push(`${p.id}.${e}`); });
  return { parts, nets: Object.values(nets) };
}
// Parts added by hand have no place yet: round a loop if none has, else beside the others.
function placeRows(rows) {
  const free = rows.filter((r) => r.ax == null), set = rows.filter((r) => r.ax != null);
  if (!free.length) return rows;
  if (set.length) {
    const x = Math.max(...set.flatMap((r) => [r.ax, r.bx])) + 160, y = Math.min(...set.flatMap((r) => [r.ay, r.by]));
    return rows.map((r) => (r.ax != null ? r : { ...r, ax: x + 160 * free.indexOf(r), bx: x + 160 * free.indexOf(r), ay: y, by: y + 80 }));
  }
  const n = rows.length, side = [1, 0, 0, 0]; // the first part on the left, the rest clockwise from the top
  for (let i = 1; i < n; i++) side[[1, 2, 3, 0][(i - 1) % 4]]++;
  const W = Math.max(side[1], side[3], 1) * 160 + 80, H = Math.max(side[0], side[2], 1) * 160;
  return rows.map((r, i) => {
    if (i === 0) { const y = H / (side[0] + 1); return { ...r, ax: 0, bx: 0, ay: y - 40, by: y + 40 }; }
    let s = 1, j = i - 1;
    while (s < 4 && j >= side[s]) { j -= side[s]; s++; }
    if (s === 4) { const y = (H * (j + 2)) / (side[0] + 1); return { ...r, ax: 0, bx: 0, ay: y + 40, by: y - 40 }; }
    const t = (j + 1) / (side[s] + 1);
    return s === 1 ? { ...r, ax: W * t - 40, bx: W * t + 40, ay: 0, by: 0 } : s === 2 ? { ...r, ax: W, bx: W, ay: H * t - 40, by: H * t + 40 } : { ...r, ax: W * (1 - t) + 40, bx: W * (1 - t) - 40, ay: H, by: H };
  });
}
const STARTER = () => [{ kind: 'cell', a: 'A', b: 'C' }, { kind: 'switch', a: 'A', b: 'B' }, { kind: 'bulb', a: 'B', b: 'C' }].map((r) => ({ value: '', label: '', closed: false, ...r }));

function preview(cv, app, objects, rows) {
  const box = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1;
  cv.width = box.width * d; cv.height = box.height * d;
  const ctx = cv.getContext('2d'), syms = objects.filter((o) => o.type === 'symbol'), type = app.types.get('symbol');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
  if (!syms.length) return;
  const bs = [...syms.map((o) => type.prepare(o).bounds), ...objects.filter((o) => o.type === 'wire').map((w) => ({ x0: Math.min(...w.pts.map((p) => p[0])), y0: Math.min(...w.pts.map((p) => p[1])), x1: Math.max(...w.pts.map((p) => p[0])), y1: Math.max(...w.pts.map((p) => p[1])) }))];
  const x0 = Math.min(...bs.map((b) => b.x0)) - 24, y0 = Math.min(...bs.map((b) => b.y0)) - 24, x1 = Math.max(...bs.map((b) => b.x1)) + 24, y1 = Math.max(...bs.map((b) => b.y1)) + 24;
  const s = Math.min(box.width / (x1 - x0), box.height / (y1 - y0), 1.3) * d;
  ctx.setTransform(s, 0, 0, s, cv.width / 2 - ((x0 + x1) / 2) * s, cv.height / 2 - ((y0 + y1) / 2) * s);
  ctx.strokeStyle = '#1d1d1f'; ctx.lineWidth = 2.5; ctx.lineJoin = ctx.lineCap = 'round';
  const meet = new Map();
  for (const w of objects) if (w.type === 'wire') { ctx.beginPath(); w.pts.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](...p)); ctx.stroke(); for (const r of [w.from, w.to]) meet.set(r.id, (meet.get(r.id) || 0) + 1); }
  ctx.fillStyle = '#1d1d1f';
  for (const j of objects) if (j.type === 'junction' && meet.get(j.id) > 2) { ctx.beginPath(); ctx.arc(j.x, j.y, 4.5, 0, 7); ctx.fill(); }
  for (const o of syms) type.render(ctx, o, type.prepare(o), { sim: null });
  const done = new Set(); // one letter for each joined point, matching the list
  syms.forEach((o, i) => symbolPorts(o).forEach((p, e) => {
    const l = rows[i][e ? 'b' : 'a'];
    if (!l || done.has(l)) return;
    done.add(l);
    ctx.fillStyle = '#1f5bd8'; ctx.beginPath(); ctx.arc(p.x, p.y, 10, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '600 13px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(l, p.x, p.y + 0.5);
  }));
}

export async function openReader(app) {
  document.querySelector('.cr-back')?.remove();
  const L = loadLedger(), snap = await snapshot(app, drawing(app)), el = document.createElement('div'), page = app.page.id;
  let view = 'ask', rows = [], readings = [], at = -1, busy = null, keyForm = !L.key, built = null, dropDrawing = !!snap && !snap.ids.some((id) => app.byId(id)?.asset), msg = '';
  el.className = 'fb-back cr-back';
  document.body.appendChild(el);
  const close = () => { busy?.abort(); el.remove(); removeEventListener('resize', draw); };
  const left = () => L.budget - spent(L);
  const est = (id) => estimate(id, snap.w, snap.h, L);

  function askHTML() {
    if (!snap) return `<h2 id="cr-h">Read a drawn circuit</h2>
      <p class="fb-sub">There is no drawing on this page yet. Draw a circuit with the pen, or put a photo of one on the board (Insert, Picture), then come back. You can also list the parts yourself.</p>
      <div class="fb-row"><button class="act" data-do="close">Cancel</button><button class="act primary" data-do="list">List the parts</button></div>`;
    const m = modelOf(L.model), reads = L.months[monthOf()]?.n || 0, all = MODELS.reduce((t, x) => t + est(x.id), 0);
    return `<h2 id="cr-h">Read a drawn circuit</h2>
      <div class="cr-shot"><img src="${snap.url}" alt="The drawing that will be read"></div>
      ${keyForm ? `<label class="row col"><span>Claude API key <small>From console.anthropic.com. It is kept in this browser only and sent only to Claude.</small></span><input type="password" id="cr-key" autocomplete="off" spellcheck="false" placeholder="${L.key ? 'Paste a new key' : 'sk-ant-…'}"></label>${L.key ? '<button class="link" data-do="forget">Remove the key from this browser</button>' : ''}` : ''}
      <div class="cr-models" role="radiogroup" aria-label="Model">${MODELS.map((x) => { const s = L.models[x.id]; return `<label class="cr-model${x.id === m.id ? ' on' : ''}"><input type="radio" name="cr-m" value="${x.id}"${x.id === m.id ? ' checked' : ''}><b>${x.name}</b><span>about ${money(est(x.id))}</span><small>${s?.judged ? `${s.right} of ${s.judged} right first time` : x.about}</small></label>`; }).join('')}</div>
      <label class="row"><span>Monthly limit <small>${reads ? `${money(spent(L))} spent this month on ${reads} reading${reads === 1 ? '' : 's'}` : 'Nothing spent this month'}</small></span><span class="cr-budget">$<input type="number" id="cr-budget" min="0" step="0.5" value="${L.budget}" inputmode="decimal"></span></label>
      <p class="fb-sub">Only this picture is sent to Claude. Costs are worked out from Claude's prices and charged to your own account.${keyForm ? '' : ' <button class="link" data-do="key">Change or remove the key</button>'}</p>
      <p class="fb-status${msg ? ' bad' : ''}" role="status">${busy ? 'Reading the drawing. This can take up to a minute.' : esc(msg)}</p>
      <div class="fb-row wrap"><button class="act" data-do="${busy ? 'stop' : 'close'}">${busy ? 'Stop' : 'Cancel'}</button><button class="act" data-do="list"${busy ? ' disabled' : ''}>List the parts myself</button><button class="act" data-do="all"${busy ? ' disabled' : ''} title="Read it with every model and compare">Compare all, ${money(all)}</button><button class="act primary" data-do="read"${busy ? ' disabled' : ''}>Read</button></div>`;
  }

  const pointOptions = (v) => { const used = new Set(rows.flatMap((r) => [r.a, r.b]).filter(Boolean)), next = [...LETTERS].find((c) => !used.has(c)); return ['', ...[...used].sort(), ...(next ? [next] : [])].map((c) => `<option value="${c}"${c === v ? ' selected' : ''}>${c || 'not joined'}</option>`).join(''); };
  function rowHTML(r, i) {
    const unit = Object.values(DEFS[r.kind].params).find((p) => p.unit);
    return `<div class="cr-row" data-i="${i}">
      <select data-k="kind" aria-label="Part ${i + 1}">${KINDS.map((k) => `<option value="${k}"${k === r.kind ? ' selected' : ''}>${DEFS[k].name}</option>`).join('')}</select>
      ${r.kind === 'switch' ? `<label class="cr-closed"><input type="checkbox" data-k="closed"${r.closed ? ' checked' : ''}> Closed</label>` : unit ? `<input type="text" data-k="value" value="${esc(r.value)}" placeholder="${unit.unit}" aria-label="${unit.label}" autocomplete="off">` : '<span></span>'}
      <label><small>${r.kind === 'ground' ? 'Joined to' : endName(r.kind, 'a')}</small><select data-k="a">${pointOptions(r.a)}</select></label>
      ${r.kind === 'ground' ? '<span></span>' : `<label><small>${endName(r.kind, 'b')}</small><select data-k="b">${pointOptions(r.b)}</select></label>`}
      <button class="cr-x" data-do="swap" title="Swap the two ends" aria-label="Swap the two ends"${r.kind === 'ground' ? ' hidden' : ''}>⇄</button><button class="cr-x" data-do="drop" title="Remove this part" aria-label="Remove this part">✕</button></div>`;
  }
  function editHTML() {
    const r = readings[at];
    return `<h2 id="cr-h">${r ? 'Check the circuit' : 'List the parts'}</h2>
      ${readings.length > 1 ? `<div class="bk-seg" role="group" aria-label="Readings">${readings.map((x, i) => `<button data-at="${i}" class="${i === at ? 'on' : ''}">${modelOf(x.model).name} ${money(x.cost)}</button>`).join('')}</div>` : ''}
      <div class="cr-two${r ? '' : ' one'}">${r ? `<img src="${snap.url}" alt="Your drawing">` : ''}<canvas id="cr-view" role="img" aria-label="The circuit as it will be placed"></canvas></div>
      <p class="fb-sub">Ends with the same letter are joined by wire. ${r ? `Change anything that was read wrong.${readings.length < 2 ? ` This reading cost ${money(r.cost)}.` : ''}` : 'Pick each part and give its ends a letter.'}</p>
      ${r?.problems ? `<p class="cr-note">Claude says: ${esc(r.problems)}</p>` : ''}
      <div class="cr-rows">${rows.map(rowHTML).join('')}</div>
      <button class="act cr-add" data-do="add">Add a part</button>
      <p class="fb-status" id="cr-warn" role="status"></p>
      ${r ? `<label class="row"><span>Remove my drawing <small>Undo brings it back</small></span><input type="checkbox" id="cr-drop"${dropDrawing ? ' checked' : ''}></label>` : ''}
      <div class="fb-row wrap"><button class="act" data-do="close">Cancel</button><button class="act" data-do="back">Back</button><button class="act primary" data-do="put"${rows.length ? '' : ' disabled'}>Put on board</button></div>`;
  }
  function render() {
    const top = el.firstElementChild?.scrollTop || 0;
    el.innerHTML = `<div class="fb cr" role="dialog" aria-modal="true" aria-labelledby="cr-h">${view === 'ask' ? askHTML() : editHTML()}</div>`;
    el.firstElementChild.scrollTop = top;
    if (view === 'edit') draw();
  }
  function draw() {
    const cv = el.querySelector('#cr-view');
    if (!cv) return;
    built = build(toGraph(rows));
    preview(cv, app, built.objects, rows);
    el.querySelector('#cr-warn').textContent = built.warnings.join(' ');
  }
  const show = (i) => { at = i; rows = toRows(snap.toBoard(readings[i].graph)); view = 'edit'; render(); };

  async function read(models) {
    msg = '';
    const field = el.querySelector('#cr-key'), typed = field?.value.trim();
    if (typed) { L.key = typed; saveLedger(L); }
    if (!L.key) { msg = 'Paste your Claude API key first.'; render(); el.querySelector('#cr-key')?.focus(); return; }
    const need = models.reduce((t, m) => t + est(m), 0);
    if (need > left()) { msg = `This would go over your monthly limit (${money(Math.max(0, left()))} left). Raise the limit to go on.`; render(); return; }
    keyForm = false; busy = new AbortController(); render();
    const job = busy, timer = setTimeout(() => job.abort(), 180000), image = snap.url.split(',')[1];
    const out = await Promise.allSettled(models.map((model) => readCircuit({ key: L.key, model, image, w: snap.w, h: snap.h, signal: job.signal }).then((r) => ({ ...r, model }))));
    clearTimeout(timer);
    // other tabs may have read something meanwhile, so add to the latest totals
    const now = loadLedger(); L.months = now.months; L.models = now.models;
    const fresh = [], errors = [];
    out.forEach((r, i) => {
      const cost = r.status === 'fulfilled' ? r.value.cost : r.reason.cost;
      if (cost != null) charge(L, models[i], cost);
      if (r.status === 'fulfilled') fresh.push(r.value); else errors.push(r.reason.name === 'AbortError' ? 'Stopped. Claude may still charge for a reading it had started.' : r.reason.message);
    });
    saveLedger(L); busy = null;
    if (!el.isConnected) return;
    if (fresh.length) { readings = [...readings, ...fresh]; show(readings.length - fresh.length); if (errors.length) app.toast(errors[0], 6000); } else { msg = errors[0]; if (/API key/.test(msg)) keyForm = true; render(); }
  }

  function put() {
    if (app.page.id !== page) { close(); return; }
    const { objects } = build(toGraph(rows)), syms = objects.filter((o) => o.type === 'symbol');
    if (!syms.length) return;
    if (readings.length) { // how each model did, judged by what the teacher accepted
      const now = loadLedger(), want = extractNetlist(objects);
      for (const r of readings) judge(now, r.model, compareCircuits(want, extractNetlist(build(r.graph).objects)).same);
      now.key = L.key; now.model = L.model; now.budget = L.budget; saveLedger(now);
    }
    const pts = objects.flatMap((o) => o.pts || [[o.x - 40, o.y - 40], [o.x + 40, o.y + 40]]), x0 = Math.min(...pts.map((p) => p[0])), x1 = Math.max(...pts.map((p) => p[0])), y0 = Math.min(...pts.map((p) => p[1])), y1 = Math.max(...pts.map((p) => p[1]));
    const v = app.view.visible(), read = at >= 0, drop = read && dropDrawing;
    let dx = 0, dy = 0;
    if (!read) { dx = (v.x0 + v.x1 - x0 - x1) / 2; dy = (v.y0 + v.y1 - y0 - y1) / 2; } else if (!drop) dx = snap.box.x1 + 60 - x0; // beside the drawing
    dx = Math.round(dx / G) * G; dy = Math.round(dy / G) * G;
    const used = new Set(app.page.objects.filter((o) => o.type === 'symbol').map((o) => o.label));
    const cmds = drop ? snap.ids.filter((id) => app.byId(id)).map((id) => ({ op: 'remove', page, obj: app.byId(id) })).map((c) => ({ ...c, index: app.page.objects.indexOf(c.obj) })).sort((a, b) => b.index - a.index) : [];
    for (const o of objects) {
      if (o.label && used.has(o.label)) { let i = 1; const pre = DEFS[o.kind].prefix; while (used.has(pre + i) || syms.some((s) => s.label === pre + i)) i++; o.label = pre + i; }
      if (o.pts) o.pts = o.pts.map(([x, y]) => [x + dx, y + dy]); else { o.x += dx; o.y += dy; }
      cmds.push({ op: 'add', page, obj: o });
    }
    close();
    app.exec({ op: 'batch', cmds });
    app.setTool('wire');
    if (read && !drop) app.fitToContent(); // show both, side by side
    app.toast('Circuit placed. Press Simulate to run it.', 5000);
  }

  el.addEventListener('click', (e) => {
    if (e.target === el) { if (!busy && view === 'ask') close(); return; }
    const seg = e.target.closest('[data-at]'), b = e.target.closest('[data-do]'), i = +e.target.closest('.cr-row')?.dataset.i;
    if (seg) { show(+seg.dataset.at); return; }
    if (!b) return;
    const act = b.dataset.do;
    if (act === 'close') close();
    else if (act === 'stop') busy?.abort();
    else if (act === 'key') { keyForm = true; render(); el.querySelector('#cr-key').focus(); }
    else if (act === 'forget') { L.key = ''; saveLedger(L); msg = ''; render(); }
    else if (act === 'list') { at = -1; rows = STARTER(); view = 'edit'; render(); }
    else if (act === 'read') read([L.model]);
    else if (act === 'all') read(MODELS.map((m) => m.id));
    else if (act === 'back') { view = 'ask'; msg = ''; render(); }
    else if (act === 'add') { rows.push({ kind: 'resistor', value: '', label: '', closed: false, a: '', b: '' }); render(); el.querySelector('.cr-row:last-child select').focus(); }
    else if (act === 'drop') { rows.splice(i, 1); render(); }
    else if (act === 'swap') { const r = rows[i]; [r.a, r.b] = [r.b, r.a]; render(); }
    else if (act === 'put') put();
  });
  el.addEventListener('change', (e) => {
    const t = e.target, k = t.dataset.k, i = +t.closest('.cr-row')?.dataset.i;
    if (t.name === 'cr-m') { L.model = t.value; saveLedger(L); const typed = el.querySelector('#cr-key')?.value; render(); if (typed) el.querySelector('#cr-key').value = typed; el.querySelector('[name=cr-m]:checked').focus(); }
    if (t.id === 'cr-budget') { L.budget = Math.max(0, +t.value || 0); saveLedger(L); }
    if (t.id === 'cr-drop') dropDrawing = t.checked;
    if (k) { rows[i][k] = t.type === 'checkbox' ? t.checked : t.value; if (k === 'kind' && t.value === 'ground') rows[i].b = ''; if (k === 'value') draw(); else { render(); el.querySelector(`.cr-row[data-i="${i}"] [data-k="${k}"]`)?.focus(); } }
  });
  el.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') close(); });
  addEventListener('resize', draw);
  render();
  (el.querySelector('#cr-key') || el.querySelector('.primary'))?.focus();
}
