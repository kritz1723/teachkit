// The question bank and the teacher's own lesson plans: kept in this browser only, apart from boards.
//   questions (see quiz.js)      plans { id, title, v, pages, assets, created }
const DB = 'chalklab-lessons';
let dbp = null;
function db() {
  dbp ||= new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('questions', { keyPath: 'id' }); r.result.createObjectStore('plans', { keyPath: 'id' }); };
    r.onsuccess = () => res(r.result); r.onerror = () => { dbp = null; rej(r.error); };
  });
  return dbp;
}
async function run(store, mode, fn) {
  const t = (await db()).transaction(store, mode), r = fn(t.objectStore(store));
  return new Promise((res, rej) => { t.oncomplete = () => res(r?.result); t.onerror = t.onabort = () => rej(t.error || new Error('Could not save.')); });
}
const table = (name) => ({
  list: () => run(name, 'readonly', (s) => s.getAll()),
  put: (...items) => run(name, 'readwrite', (s) => { for (const x of items) s.put(structuredClone(x)); }),
  remove: (id) => run(name, 'readwrite', (s) => { s.delete(id); }),
});
export const questions = table('questions');
export const plans = table('plans');
