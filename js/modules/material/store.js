// Books on this device: their own IndexedDB database, apart from boards. Never uploaded.
//   books   { id, title, name, size, pages, added, opened, lastPage, zoom, source:'import'|'folder', folder?, path? }
//   files   id -> Blob                      (imported books: a copy kept in the browser)
//   handles id -> FileSystemFileHandle      (books in a linked PC folder: read from the folder)
//   folders { id, name, handle, added }     (linked folders, Chrome/Edge on a PC)
//   covers  id -> Blob                      (small picture of page 1)
const DB = 'chalklab-books';
let dbp = null;

function db() {
  if (!dbp) {
    dbp = new Promise((resolve, reject) => {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => {
        const d = r.result;
        d.createObjectStore('books', { keyPath: 'id' });
        d.createObjectStore('files');
        d.createObjectStore('handles');
        d.createObjectStore('folders', { keyPath: 'id' });
        d.createObjectStore('covers');
      };
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
    dbp.catch(() => { dbp = null; });
  }
  return dbp;
}

async function tx(stores, mode, fn) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const t = d.transaction(stores, mode);
    let out;
    Promise.resolve(fn(...[].concat(stores).map((s) => t.objectStore(s)))).then((v) => { out = v; });
    t.oncomplete = () => resolve(out);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error || new Error('Storage aborted'));
  });
}
const req = (r) => new Promise((resolve, reject) => { r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });

export const books = {
  async list() { return (await tx('books', 'readonly', (s) => req(s.getAll()))).sort((a, b) => (b.opened || b.added) - (a.opened || a.added)); },
  get: (id) => tx('books', 'readonly', (s) => req(s.get(id))),
  put: (b) => tx('books', 'readwrite', (s) => { s.put(b); }),
  async patch(id, p) {
    return tx('books', 'readwrite', async (s) => { const b = await req(s.get(id)); if (b) s.put({ ...b, ...p }); });
  },
  async addImported(book, blob) {
    return tx(['books', 'files'], 'readwrite', (b, f) => { b.put(book); f.put(blob, book.id); });
  },
  async addLinked(book, handle) {
    return tx(['books', 'handles'], 'readwrite', (b, h) => { b.put(book); h.put(handle, book.id); });
  },
  async remove(id) {
    return tx(['books', 'files', 'handles', 'covers'], 'readwrite', (b, f, h, c) => { b.delete(id); f.delete(id); h.delete(id); c.delete(id); });
  },
  file: (id) => tx('files', 'readonly', (s) => req(s.get(id))),
  handle: (id) => tx('handles', 'readonly', (s) => req(s.get(id))),
  cover: (id) => tx('covers', 'readonly', (s) => req(s.get(id))),
  saveCover: (id, blob) => tx('covers', 'readwrite', (s) => { s.put(blob, id); }),
};

export const folders = {
  list: () => tx('folders', 'readonly', (s) => req(s.getAll())),
  put: (f) => tx('folders', 'readwrite', (s) => { s.put(f); }),
  async remove(id) {
    const all = (await books.list()).filter((b) => b.folder === id);
    for (const b of all) await books.remove(b.id);
    return tx('folders', 'readwrite', (s) => { s.delete(id); });
  },
};

// Read access to a linked file or folder. Browsers ask again after a restart; asking needs a tap.
export async function canRead(handle, ask) {
  if (!handle?.queryPermission) return false;
  const opt = { mode: 'read' };
  if ((await handle.queryPermission(opt)) === 'granted') return true;
  return ask ? (await handle.requestPermission(opt)) === 'granted' : false;
}

// The PDF file of a book as a Blob, or throws with a message a teacher can act on.
export async function bookFile(book, ask = true) {
  if (book.source === 'folder') {
    const h = await books.handle(book.id);
    if (!h) throw new Error('This book\'s link to its folder was lost. Link the folder again.');
    if (!(await canRead(h, ask))) throw new Error('ChalkLab needs permission to read this book from your PC folder. Open it again and choose Allow.');
    try { return await h.getFile(); } catch { throw new Error(`"${book.name}" is no longer in that folder (moved or renamed?). Refresh the folder.`); }
  }
  const f = await books.file(book.id);
  if (!f) throw new Error('This book\'s file is missing from this browser. Add it again.');
  return f;
}

export const folderSupported = () => typeof showDirectoryPicker === 'function';
