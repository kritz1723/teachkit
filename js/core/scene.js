// Board format v1 (see docs/ARCHITECTURE.md). Pure data, no DOM.
export const FORMAT_VERSION = 1;

export function uuid() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID();
  return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
}

// Optional page fields: paper ('green' | 'black': a dark board), notes (the teacher's own, never shown to students).
// Optional object fields: locked (stays put), group (id shared by things that move as one), z (0 | 1: put behind or in front of the ink).
export function newPage(bg = 'grid', paper = '') {
  return { id: uuid(), bg, grid: 20, ...(paper ? { paper } : {}), view: { x: 0, y: 0, zoom: 1 }, objects: [] };
}

export function newNote() {
  const now = Date.now();
  return {
    v: FORMAT_VERSION, id: uuid(), title: 'Untitled board', subject: '', class: '', tags: [],
    created: now, updated: now, modules: ['whiteboard'], assets: {}, pages: [newPage()],
  };
}

export function findPage(note, id) { return note.pages.find((p) => p.id === id); }
