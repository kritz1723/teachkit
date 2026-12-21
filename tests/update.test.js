import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseBuild, isNewer } from '../js/shell/update.js';

const stamped = "export const BUILD = { version: '0.9.0', number: '23', commit: 'abcd1234', built: '2026-12-21T10:00:00Z' };";

test('parseBuild reads a stamped build.js', () => {
  assert.deepEqual(parseBuild(stamped), { version: '0.9.0', number: '23', commit: 'abcd1234', built: '2026-12-21T10:00:00Z' });
  assert.equal(parseBuild('<html>not found</html>'), null);
});

test('isNewer compares builds and never offers updates to or from a development copy', () => {
  const mine = { number: '22', commit: '11112222' };
  assert.equal(isNewer(parseBuild(stamped), mine), true);
  assert.equal(isNewer({ number: '22', commit: '11112222' }, mine), false);   // same build
  assert.equal(isNewer({ number: '21', commit: '99998888' }, mine), false);   // older (rolled back)
  assert.equal(isNewer({ number: '', commit: 'dev' }, mine), false);
  assert.equal(isNewer(parseBuild(stamped), { number: '', commit: 'dev' }), false);
  assert.equal(isNewer(null, mine), false);
});
