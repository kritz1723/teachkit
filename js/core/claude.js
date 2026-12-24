// Asking Claude with the teacher's own API key, straight from the browser: the call, what it cost and the
// running totals. Only the picture and the fixed instructions of the job are sent. The key stays in this browser.
// US dollars per million tokens (platform.claude.com pricing, checked December 2026).
export const MODELS = [
  { id: 'claude-opus-5-6', name: 'Opus', about: 'Most careful', in: 4, out: 20 },
  { id: 'claude-sonnet-5-6', name: 'Sonnet', about: 'Quicker, half the price', in: 2, out: 10 },
  { id: 'claude-haiku-5-5', name: 'Haiku', about: 'Fastest and cheapest', in: 0.1, out: 0.5 },
];
export const modelOf = (id) => MODELS.find((m) => m.id === id) || MODELS[0];
const URL_ = 'https://api.anthropic.com/v1/messages';

// The largest size no model shrinks, so positions in the reply match the picture we sent.
export function fitSize(w, h, edge = 1540, tokens = 1500) {
  let s = Math.min(2, edge / Math.max(w, h));
  while (imageTokens(w * s, h * s) > tokens) s *= 0.98;
  return s;
}
export const imageTokens = (w, h) => Math.ceil(w / 28) * Math.ceil(h / 28);

export const costOf = (model, usage) => {
  const m = modelOf(model);
  return (((usage?.input_tokens || 0) + (usage?.cache_creation_input_tokens || 0) + (usage?.cache_read_input_tokens || 0)) * m.in + (usage?.output_tokens || 0) * m.out) / 1e6;
};
// Before reading: this teacher's own average once there is one, else a typical reply.
export function estimate(model, w, h, ledger, { job = '', out = 2500 } = {}) {
  const s = ledger?.models?.[job + model];
  return s?.n ? s.usd / s.n : costOf(model, { input_tokens: imageTokens(w, h) + 1500, output_tokens: out });
}
export const money = (v) => (v > 0 && v < 0.01 ? `${+(v * 100).toPrecision(1)}¢` : `$${v.toFixed(2)}`);

function explain(status, body) {
  const msg = String(body?.error?.message || '');
  if (/credit balance|billing/i.test(msg)) return 'Your Claude account has no credit left. Add some in the Claude Console, then try again.';
  if (status === 401) return 'Claude did not accept this API key. Check it and paste it again.';
  if (status === 403) return 'This API key is not allowed to do this. Check its permissions in the Claude Console.';
  if (status === 404) return 'This model is not available to your account. Try another one.';
  if (status === 429) return 'Too many readings at once, or your account\'s limit is reached. Wait a minute and try again.';
  if (status >= 500) return 'Claude is busy at the moment. Try again in a minute.';
  return `Claude could not read this (${status}). ${msg.slice(0, 160)}`.trim();
}

// One question with a JSON answer -> { out, cost }. An error after a paid reply carries its cost in `error.cost`.
export async function askClaude({ key, body: ask, signal, fetch: f = globalThis.fetch }) {
  let res, body;
  try {
    res = await f(URL_, {
      method: 'POST', signal,
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2026-10-21', 'anthropic-dangerous-direct-browser-access': 'true' },
      body: JSON.stringify(ask),
    });
    body = await res.json().catch(() => null);
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new Error('Could not reach Claude. Check the internet connection and try again.');
  }
  if (!res.ok) throw new Error(explain(res.status, body));
  const cost = costOf(ask.model, body?.usage), fail = (m) => { throw Object.assign(new Error(m), { cost }); };
  if (body?.stop_reason === 'refusal') fail('Claude declined to read this picture.');
  if (body?.stop_reason === 'max_tokens') fail('This drawing was too long to read in one go. Select a smaller part of it.');
  try { return { out: JSON.parse(body.content.filter((c) => c.type === 'text').map((c) => c.text).join('')), cost }; } catch { return fail('The answer could not be used. Try again, or try another model.'); }
}

// ---------- running totals (localStorage) ----------
const KEY = 'chalklab.ai.v1'; // { key, model, budget, months: { '2026-12': { n, usd } }, models: { id: { n, usd, judged, right } } }
export function loadLedger(store = globalThis.localStorage) {
  let v = {};
  try { v = JSON.parse(store.getItem(KEY) || '{}') || {}; } catch { /* storage unavailable */ }
  return { key: '', model: MODELS[0].id, budget: 2, months: {}, models: {}, ...v };
}
export function saveLedger(l, store = globalThis.localStorage) { try { store.setItem(KEY, JSON.stringify(l)); return true; } catch { return false; } }
export const monthOf = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
export const spent = (l, m = monthOf()) => l.months[m]?.usd || 0;
// job: totals kept apart from reading circuits, e.g. 'write:'
export function charge(l, model, usd, m = monthOf(), job = '') {
  for (const t of [(l.months[m] ??= { n: 0, usd: 0 }), (l.models[job + model] ??= { n: 0, usd: 0, judged: 0, right: 0 })]) { t.n++; t.usd += usd; }
}
export function judge(l, model, right) { const t = (l.models[model] ??= { n: 0, usd: 0, judged: 0, right: 0 }); t.judged++; if (right) t.right++; }

// ---------- the picture to send, and the part of the dialog about key, model and money ----------
export async function snapshot(app, objs) {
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
  return { ids: objs.map((o) => o.id), w: cv.width, h: cv.height, url: cv.toDataURL('image/png'), box: { x0, y0, x1: x0 + bw, y1: y0 + bh }, at: (x, y) => [x0 + x / s, y0 + y / s] };
}
export function moneyForm(L, { keyForm, est, about }) {
  const n = L.months[monthOf()]?.n || 0;
  return `${keyForm ? `<label class="row col"><span>Claude API key <small>From console.anthropic.com. It is kept in this browser only and sent only to Claude.</small></span><input type="password" id="cr-key" autocomplete="off" spellcheck="false" placeholder="${L.key ? 'Paste a new key' : 'sk-ant-…'}"></label>${L.key ? '<button class="link" data-do="forget">Remove the key from this browser</button>' : ''}` : ''}
      <div class="cr-models" role="radiogroup" aria-label="Model">${MODELS.map((x) => `<label class="cr-model${x.id === L.model ? ' on' : ''}"><input type="radio" name="cr-m" value="${x.id}"${x.id === L.model ? ' checked' : ''}><b>${x.name}</b><span>about ${money(est(x.id))}</span><small>${about?.(x) || x.about}</small></label>`).join('')}</div>
      <label class="row"><span>Monthly limit <small>${n ? `${money(spent(L))} spent this month on ${n} reading${n === 1 ? '' : 's'}` : 'Nothing spent this month'}</small></span><span class="cr-budget">$<input type="number" id="cr-budget" min="0" step="0.5" value="${L.budget}" inputmode="decimal"></span></label>
      <p class="fb-sub">Only this picture is sent to Claude. Costs are worked out from Claude's prices and charged to your own account.${keyForm ? '' : ' <button class="link" data-do="key">Change or remove the key</button>'}</p>`;
}
