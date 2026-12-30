import test from 'node:test';
import assert from 'node:assert/strict';
import { newTable, addRow, addCol, dropRow, dropCol, setText, tint, tableType } from '../js/modules/whiteboard/table.js';
const ok = (o) => { assert.equal(o.cells.length, o.rows.length); for (const r of o.cells) assert.equal(r.length, o.cols.length); assert.deepEqual(JSON.parse(JSON.stringify(o)), o); };
test('table: rows and columns go in and out, text stays with its cell', () => {
  let o = newTable(3, 2); ok(o); o = { ...o, ...setText(o, 1, 1, 'mass') };
  o = { ...o, ...addRow(o, 1) }; ok(o); assert.equal(o.cells[2][1].t, 'mass');
  o = { ...o, ...addCol(o, 0) }; ok(o); assert.equal(o.cells[2][2].t, 'mass');
  o = { ...o, ...addRow(o, o.rows.length), }; ok(o); assert.equal(o.rows.length, 5);
  o = { ...o, ...dropRow(o, 0) }; o = { ...o, ...dropCol(o, 0) }; ok(o); assert.equal(o.cells[1][1].t, 'mass');
  assert.equal(dropRow(newTable(1, 1), 0), null); assert.equal(dropCol(newTable(1, 1), 0), null);
});
test('table: a colour covers one row and can be taken off; the first table is not changed', () => {
  const o = newTable(2, 2), t = { ...o, ...tint(o, 'row', 1, '#cfe8ff') }; ok(t);
  assert.deepEqual(t.cells.map((r) => r.map((q) => q.f || '')), [['', ''], ['#cfe8ff', '#cfe8ff']]); assert.equal(o.cells[1][0].f, undefined);
  assert.deepEqual({ ...t, ...tint(t, 'row', 1, '') }, o);
});
test('table: resizing keeps every row and column usable', () => { const s = tableType.scale(newTable(2, 2), 0.01, 2, 0, 0); assert.ok(s.cols.every((w) => w >= 24)); assert.equal(s.rows[0], 88); });
