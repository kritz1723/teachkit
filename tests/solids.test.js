import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SOLID_KINDS, isSolid, solid } from '../js/modules/whiteboard/solids.js';

test('every 3D shape fills its box and stays inside it', () => {
  assert.equal(SOLID_KINDS.length, 9);
  for (const { id } of SOLID_KINDS) for (const [w, h] of [[200, 120], [80, 300], [100, 100]]) {
    const s = solid({ kind: id, x: 10, y: 20, w, h }), all = [s.edge, ...s.lines, ...s.back, ...s.faces.map((f) => f[0])].flat();
    const X = s.edge.map((p) => p[0]), Y = s.edge.map((p) => p[1]);
    assert.ok(all.flat().every(Number.isFinite), id);
    assert.ok(all.every(([x, y]) => x > 9.9 && x < 10.1 + w && y > 19.9 && y < 20.1 + h), id);
    assert.ok(Math.max(...X) - Math.min(...X) > w * 0.98 && Math.max(...Y) - Math.min(...Y) > h * 0.98, id);
  }
  assert.ok(isSolid({ kind: 'cone' }) && !isSolid({ kind: 'rect' }) && !isSolid({ kind: 'toString' }));
});
test('a flat 3D shape gives no broken numbers', () => { for (const { id } of SOLID_KINDS) assert.ok(solid({ kind: id, x: 0, y: 0, w: 0, h: 0 }).edge.flat().every(Number.isFinite), id); });
