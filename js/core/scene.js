// Board format v1 (see docs/ARCHITECTURE.md). Pure data, no DOM.
export const FORMAT_VERSION = 1;

export function uuid() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID();
  return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
}

export function newPage(bg = 'grid') {
  return { id: uuid(), bg, grid: 20, view: { x: 0, y: 0, zoom: 1 }, objects: [] };
}

export function newNote() {
  const now = Date.now();
  return {
    v: FORMAT_VERSION, id: uuid(), title: 'Untitled board', subject: '', class: '', tags: [],
    created: now, updated: now, modules: ['whiteboard'], assets: {}, pages: [newPage()],
  };
}

export function findPage(note, id) { return note.pages.find((p) => p.id === id); }
