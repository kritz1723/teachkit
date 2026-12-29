import test from 'node:test';
import assert from 'node:assert/strict';
import { SETUPS, objects } from '../js/modules/chemistry/setups.js';
import { GLASSWARE } from '../js/modules/diagrams/glassware.js';
let n = 0; const make = (id, o) => objects(id, { width: (t, s) => t.length * s * 0.55, uuid: () => 'u' + ++n, ...o });
test('apparatus set-ups: known parts, one group, plain saved data', () => {
  for (const id of Object.keys(SETUPS)) {
    const l = make(id); assert.equal(new Set(l.map((o) => o.group)).size, 1, id); assert.equal(new Set(l.map((o) => o.id)).size, l.length, id); assert.deepEqual(JSON.parse(JSON.stringify(l)), l, id);
    for (const o of l) { if (o.type === 'part') { assert.ok(GLASSWARE[o.kind], `${id} ${o.kind}`); assert.ok(o.w > 0 && o.h > 0, id); } for (const v of Object.values(o)) assert.ok(typeof v !== 'number' || Number.isFinite(v), id); }
    assert.equal(l.filter((o) => o.type === 'text').length - make(id, { words: false }).filter((o) => o.type === 'text').length, SETUPS[id].labels.length, id);
  }
});
test('apparatus set-ups: labels do not sit on each other', () => {
  for (const id of Object.keys(SETUPS)) { const t = make(id).filter((o) => o.type === 'text').map((o) => [o.x, o.y, o.x + o.text.length * o.size * 0.55, o.y + o.size * 1.3, o.text]); t.forEach((a, i) => t.forEach((b, j) => { if (i < j) assert.ok(a[2] < b[0] || b[2] < a[0] || a[3] < b[1] || b[3] < a[1], `${id}: ${a[4]} / ${b[4]}`); })); }
});
