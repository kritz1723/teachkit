// One file with everything a teacher made in this browser: boards, class names and what modules add
// to `app.backups` (question bank, lesson plans, bundles). Browsers keep saved work per web address,
// so this is how it moves to a new address or device. Books, student names, settings and the Claude
// key are left out on purpose: books are large, the rest is private.
import { migrate, FormatError } from '../core/format.js';
import { classes } from './classes.js';

export const BACKUP_KIND = 'chalklab-backup';

// Text pieces of the file, one item at a time, so a large collection never becomes one huge string.
export function* backupPieces(boards, names, parts) {
  yield `{"kind":"${BACKUP_KIND}","v":1,"made":${Date.now()},"classes":${JSON.stringify(names)}`;
  for (const [key, list] of [['boards', boards], ...Object.entries(parts)]) {
    yield `,${JSON.stringify(key)}:[`;
    let first = true;
    for (const x of list) { yield (first ? '' : ',') + JSON.stringify(x); first = false; }
    yield ']';
  }
  yield '}';
}

export function readBackup(text) {
  let d;
  try { d = JSON.parse(text); } catch { throw new FormatError('This file is not a ChalkLab backup, or it is damaged.'); }
  if (d?.kind !== BACKUP_KIND || !Array.isArray(d.boards)) throw new FormatError('This file is not a ChalkLab backup. To open one board, use Open a board file.');
  if (d.v !== 1) throw new FormatError('This backup was made by a newer ChalkLab. Update ChalkLab to open it.');
  return d;
}

// Never lose work: a saved item is replaced only by a newer version of the same item.
export const wins = (theirs, mine) => !mine || (theirs.updated || 0) > (mine.updated || 0);

export class Backup {
  constructor(app) { this.app = app; app.backups = []; } // { key, list(), put(item) }, from modules

  async save() {
    const { app } = this;
    try {
      await app.saveNow();
      const boards = [], parts = {};
      for (const { id } of await app.storage.listNotes()) boards.push(await app.storage.loadNote(id));
      for (const b of app.backups) parts[b.key] = await b.list();
      const day = new Date().toLocaleDateString('en-CA');
      app.download(new Blob([...backupPieces(boards, classes.list(), parts)], { type: 'application/json' }), `chalklab-backup-${day}.json`);
      app.toast(`Backed up ${boards.length} board${boards.length === 1 ? '' : 's'}. The file is in your downloads.`, 6000);
    } catch (e) { console.warn('ChalkLab: backup failed', e); app.toast('The backup could not be made. Your boards are unchanged.', 6000); }
  }

  async restore(file) {
    const { app } = this;
    let d, added = 0, kept = 0, bad = 0;
    try { d = readBackup(await file.text()); } catch (e) { app.toast(e.message || 'Could not open that file.', 7000); return; }
    if (!app.storage.ok) { app.toast('This browser blocks saving, so the backup cannot be restored here.', 6000); return; }
    try {
      await app.saveNow();
      const last = await app.storage.lastNoteId();
      for (const raw of d.boards) {
        let note;
        try { note = migrate(raw, app.types); } catch { bad++; continue; }
        if (!wins(note, await app.storage.loadNote(note.id))) { kept++; continue; }
        await app.storage.saveNote(note); added++;
        if (note.id === app.note.id) app.setNote(note); // the open board, or its next autosave would undo this
      }
      if (last) await app.storage.setLastNoteId(last);
      for (const b of app.backups) {
        const mine = new Map((await b.list()).map((x) => [x.id, x]));
        for (const x of Array.isArray(d[b.key]) ? d[b.key] : []) if (x?.id && wins(x, mine.get(x.id))) await b.put(x);
      }
      for (const c of Array.isArray(d.classes) ? d.classes : []) classes.add(c);
    } catch (e) { console.warn('ChalkLab: restore stopped', e); app.toast('The restore stopped part-way, perhaps because the device is full. Nothing already here was lost; you can run it again.', 8000); return; }
    alert(`Restored ${added} board${added === 1 ? '' : 's'}.${kept ? ` ${kept} already here and up to date.` : ''}${bad ? ` ${bad} could not be read.` : ''}`);
    location.reload(); // modules read their lists when the app starts
  }
}
