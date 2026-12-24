import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readBank } from '../js/modules/lessons/quiz.js';

test('the CBSE Physics banks that come with the app all load, with no repeated ids', () => {
  const ids = [];
  for (const [name, n] of [['11-questions', 56], ['11-problems', 42], ['12-questions', 56], ['12-problems', 42]]) {
    const list = readBank(readFileSync(new URL(`../js/modules/lessons/banks/cbse-${name}.json`, import.meta.url), 'utf8'));
    assert.equal(list.length, n, name);
    ids.push(...list.map((q) => q.id));
  }
  assert.equal(new Set(ids).size, ids.length);
});
