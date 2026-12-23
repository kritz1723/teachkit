// Local autosave in IndexedDB (works offline). Local storage is the source of truth;
// Drive sync (step 9) will build on this.
import { wordsOf } from '../shell/library.js';

const DB = 'teachkit', VERSION = 1; // name kept from the TeachKit days so saved boards stay

function req(r) { return new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }

export class Storage {
  constructor() { this.db = null; this.ok = false; }

  async open() {
    try {
      const r = indexedDB.open(DB, VERSION);
      r.onupgradeneeded = () => {
        const db = r.result;
        if (!db.objectStoreNames.contains('notes')) db.createObjectStore('notes', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta');
      };
      this.db = await req(r);
      this.ok = true;
    } catch (e) {
      console.warn('ChalkLab: local storage unavailable', e);
      this.ok = false;
    }
    return this.ok;
  }

  tx(store, mode = 'readonly') { return this.db.transaction(store, mode).objectStore(store); }

  async saveNote(note) {
    if (!this.ok) return false;
    const os = this.db.transaction(['notes', 'meta'], 'readwrite');
    os.objectStore('notes').put(structuredClone(note));
    os.objectStore('meta').put(note.id, 'lastNoteId');
    await new Promise((res, rej) => { os.oncomplete = res; os.onerror = () => rej(os.error); os.onabort = () => rej(os.error); });
    return true;
  }

  // Small preview pictures for Home, kept in the meta store under 'thumb:<id>' (no schema change).
  async saveThumb(id, blob) { if (this.ok && blob) await req(this.tx('meta', 'readwrite').put(blob, 'thumb:' + id)); }
  async loadThumb(id) { return this.ok ? (await req(this.tx('meta').get('thumb:' + id))) ?? null : null; }
  async deleteNote(id) {
    if (!this.ok) return false;
    const os = this.db.transaction(['notes', 'meta'], 'readwrite');
    os.objectStore('notes').delete(id);
    os.objectStore('meta').delete('thumb:' + id);
    await new Promise((res, rej) => { os.oncomplete = res; os.onerror = () => rej(os.error); });
    return true;
  }

  async loadNote(id) { return this.ok ? (await req(this.tx('notes').get(id))) ?? null : null; }
  async lastNoteId() { return this.ok ? (await req(this.tx('meta').get('lastNoteId'))) ?? null : null; }
  async setLastNoteId(id) { if (this.ok) await req(this.tx('meta', 'readwrite').put(id, 'lastNoteId')); }
  async listNotes() {
    if (!this.ok) return [];
    const all = await req(this.tx('notes').getAll());
    return all.map((n) => ({ id: n.id, title: n.title, updated: n.updated, created: n.created || n.updated, cls: n.class || '', subject: n.subject || '', tags: Array.isArray(n.tags) ? n.tags : [], words: wordsOf(n), pages: n.pages?.length || 0 })).sort((a, b) => b.updated - a.updated);
  }
}
