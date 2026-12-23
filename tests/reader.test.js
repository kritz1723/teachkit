import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MODELS, SCHEMA, fitSize, imageTokens, requestBody, readCircuit, costOf, estimate, money, loadLedger, saveLedger, charge, judge, spent } from '../js/modules/circuits/reader.js';

const ANSWER = { parts: [{ id: 'P1', kind: 'cell', ax: 10, ay: 90, bx: 60, by: 90, value: '3 V', label: '', closed: false }, { id: 'P2', kind: 'bulb', ax: 10, ay: 10, bx: 60, by: 10, value: '', label: '', closed: false }], nets: [['P1.a', 'P2.a'], ['P1.b', 'P2.b']], problems: '' };
const reply = (body, status = 200) => async () => new Response(JSON.stringify(body), { status });
const ok = (over = {}) => ({ stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: JSON.stringify(ANSWER) }], usage: { input_tokens: 2000, output_tokens: 1000 }, ...over });
const ask = (f, more = {}) => readCircuit({ key: 'k-test', model: 'claude-opus-5-6', image: 'AAAA', w: 100, h: 100, fetch: f, ...more });

test('request: key only in the header, schema within the API rules', async () => {
  let seen; const r = await ask(async (url, init) => { seen = { url, ...init }; return reply(ok())(); });
  assert.equal(seen.url, 'https://api.anthropic.com/v1/messages');
  assert.equal(seen.headers['x-api-key'], 'k-test'); assert.ok(!seen.body.includes('k-test'));
  const b = JSON.parse(seen.body);
  assert.equal(b.messages[0].content[0].source.data, 'AAAA'); assert.ok(!('temperature' in b) && !('tools' in b));
  assert.equal(r.graph.parts.length, 2); assert.equal(r.graph.nets.length, 2);
  assert.equal(+r.cost.toFixed(4), 0.028);
  (function walk(s) { if (s.type === 'object') { assert.equal(s.additionalProperties, false); assert.deepEqual(s.required, Object.keys(s.properties)); Object.values(s.properties).forEach(walk); } if (s.items) walk(s.items); })(SCHEMA);
});

test('failures are explained, and paid ones keep their cost', async () => {
  await assert.rejects(ask(reply({ error: { message: 'invalid x-api-key' } }, 401)), /did not accept/);
  await assert.rejects(ask(reply({ error: { message: 'Your credit balance is too low' } }, 400)), /no credit/);
  await assert.rejects(ask(reply({}, 529)), /busy/);
  await assert.rejects(ask(async () => { throw new TypeError('Failed to fetch'); }), /internet/);
  for (const [over, re] of [[{ stop_reason: 'refusal', content: [] }, /declined/], [{ stop_reason: 'max_tokens' }, /too long/], [{ content: [{ type: 'text', text: '{"par' }] }, /could not be used/], [{ content: [{ type: 'text', text: '{"parts":[],"nets":[],"problems":"This is a cat."}' }] }, /cat/]])
    await assert.rejects(ask(reply(ok(over))), (e) => re.test(e.message) && e.cost > 0);
  await assert.rejects(ask(async () => { throw Object.assign(new Error('x'), { name: 'AbortError' }); }), { name: 'AbortError' });
});

test('pictures are sent at a size no model shrinks', () => {
  for (const [w, h] of [[300, 200], [4000, 3000], [5000, 400], [900, 2600]]) { const s = fitSize(w, h); assert.ok(Math.max(w, h) * s <= 1540 && imageTokens(w * s, h * s) <= 1500 && s <= 2); }
  assert.equal(requestBody('m', 'x', 1, 1).model, 'm');
});

test('costs, monthly totals and how often each model was right', () => {
  const box = {}, store = { getItem: (k) => box[k] ?? null, setItem: (k, v) => { box[k] = v; } }, l = loadLedger(store);
  assert.equal(spent(l), 0); assert.equal(l.budget, 2);
  const [a, , c] = MODELS;
  assert.equal(costOf(a.id, { input_tokens: 1e6, output_tokens: 1e6 }), a.in + a.out);
  assert.ok(estimate(a.id, 1000, 800, l) > estimate(c.id, 1000, 800, l));
  charge(l, a.id, 0.04, '2026-12'); charge(l, a.id, 0.06, '2026-12'); charge(l, c.id, 0.001, '2027-01'); judge(l, a.id, true); judge(l, a.id, false);
  saveLedger(l, store); const m = loadLedger(store);
  assert.equal(+spent(m, '2026-12').toFixed(3), 0.1); assert.equal(m.months['2026-12'].n, 2);
  assert.deepEqual([m.models[a.id].judged, m.models[a.id].right], [2, 1]); assert.equal(+estimate(a.id, 1, 1, m).toFixed(3), 0.05);
  assert.equal(money(0), '$0.00'); assert.equal(money(0.002), '0.2¢'); assert.equal(money(0.061), '$0.06');
});
