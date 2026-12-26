// Bundles are kept in this browser only, in a store of their own.
let dbp = null;
function db() {
  dbp ||= new Promise((res, rej) => {
    const r = indexedDB.open('chalklab-bundles', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('bundles', { keyPath: 'id' });
    r.onsuccess = () => res(r.result); r.onerror = () => { dbp = null; rej(r.error); };
  });
  return dbp;
}
async function run(mode, fn) {
  const t = (await db()).transaction('bundles', mode), r = fn(t.objectStore('bundles'));
  return new Promise((res, rej) => { t.oncomplete = () => res(r?.result); t.onerror = t.onabort = () => rej(t.error || new Error('Could not save.')); });
}
export const store = { list: () => run('readonly', (s) => s.getAll()), put: (b) => run('readwrite', (s) => { s.put(structuredClone(b)); }), remove: (id) => run('readwrite', (s) => { s.delete(id); }) };
