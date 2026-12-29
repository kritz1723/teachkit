import { test } from 'node:test';
import assert from 'node:assert/strict';
import { backupPieces, readBackup, wins } from '../js/shell/backup.js';

test('a backup file reads back as it was made', () => {
  const boards = [{ id: 'a', title: 'Ohm "1"', pages: [] }, { id: 'b', pages: [] }];
  const d = readBackup([...backupPieces(boards, ['Grade 10'], { questions: [{ id: 'q' }], plans: [] })].join(''));
  assert.deepEqual([d.boards, d.classes, d.questions, d.plans], [boards, ['Grade 10'], [{ id: 'q' }], []]);
  assert.deepEqual(readBackup([...backupPieces([], [], {})].join('')).boards, []);
});

test('other files are refused with a clear message', () => {
  assert.throws(() => readBackup('nonsense'), /not a ChalkLab backup/);
  assert.throws(() => readBackup('{"kind":"teachkit-note","pages":[]}'), /Open a board file/);
  assert.throws(() => readBackup('{"kind":"chalklab-backup","v":2,"boards":[]}'), /newer ChalkLab/);
});

test('restoring never replaces a newer or equal item', () => {
  assert.equal(wins({ updated: 5 }, undefined), true);
  assert.equal(wins({ updated: 5 }, { updated: 4 }), true);
  assert.equal(wins({ updated: 5 }, { updated: 5 }), false);
  assert.equal(wins({ updated: 5 }, { updated: 6 }), false);
  assert.equal(wins({}, {}), false);
});
