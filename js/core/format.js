// Note file format: parse, migrate, serialise. Pure, runnable under node --test.
// Rule: never break loading an older version; add a step to MIGRATIONS instead.
import { FORMAT_VERSION, newPage, uuid } from './scene.js';

export const FILE_KIND = 'teachkit-note'; // kept from the TeachKit days: files and storage stay compatible

// MIGRATIONS[n] upgrades a note from version n to n + 1.
export const MIGRATIONS = {};

export class FormatError extends Error {}

// typeHooks: Map(type -> { migrate(obj, fromVersion) }) registered by modules.
export function migrate(note, typeHooks = new Map()) {
  if (!note || typeof note !== 'object' || !Array.isArray(note.pages)) throw new FormatError('This file is not a ChalkLab board.');
  const from = Number.isInteger(note.v) ? note.v : 1;
  if (from > FORMAT_VERSION) throw new FormatError(`This board was made by a newer ChalkLab (format ${from}). Update ChalkLab to open it.`);
  let n = note;
  for (let v = from; v < FORMAT_VERSION; v++) n = MIGRATIONS[v](n);
  return normalise(n, from, typeHooks);
}

// Fill in anything missing so the rest of the app can trust the shape.
function normalise(n, from, typeHooks) {
  const now = Date.now();
  const out = {
    v: FORMAT_VERSION, id: n.id || uuid(), title: n.title || 'Untitled board', subject: n.subject || '',
    ...(Array.isArray(n.kits) ? { kits: n.kits.filter((k) => typeof k === 'string') } : {}), // tool kits chosen for this board; missing = the teacher's usual set
    class: typeof n.class === 'string' ? n.class : '', // which class the lesson belongs to ('' = none); optional, older boards have none
    tags: Array.isArray(n.tags) ? n.tags : [], created: n.created || now, updated: n.updated || now,
    modules: Array.isArray(n.modules) ? n.modules : ['whiteboard'], assets: n.assets || {},
    pages: n.pages.map((p) => {
      const base = newPage(p.bg || 'grid');
      return {
        id: p.id || base.id, bg: p.bg || 'grid', grid: p.grid || 20, ...(p.paper === 'green' || p.paper === 'black' ? { paper: p.paper } : {}), ...(typeof p.notes === 'string' && p.notes ? { notes: p.notes } : {}),
        view: { x: p.view?.x ?? 0, y: p.view?.y ?? 0, zoom: p.view?.zoom ?? 1 },
        objects: (Array.isArray(p.objects) ? p.objects : []).filter((o) => o && o.type).map((o) => {
          const hook = typeHooks.get(o.type)?.migrate;
          return hook ? hook({ ...o, id: o.id || uuid() }, from) : { ...o, id: o.id || uuid() };
        }),
      };
    }),
  };
  if (!out.pages.length) out.pages.push(newPage());
  if (Array.isArray(n.material) && n.material.length) out.material = n.material.filter((m) => m && m.id && m.book); // books and pages kept with the lesson; optional
  if (n.driveFileId) { out.driveFileId = n.driveFileId; out.driveModified = n.driveModified; }
  return out;
}

export function serialise(note) {
  return JSON.stringify({ kind: FILE_KIND, ...note });
}

export function parse(text, typeHooks) {
  let data;
  try { data = JSON.parse(text); } catch { throw new FormatError('This file is not valid JSON.'); }
  if (data && data.kind && data.kind !== FILE_KIND) throw new FormatError('This file is not a ChalkLab board.');
  if (data) delete data.kind;
  return migrate(data, typeHooks);
}

export function fileName(note) {
  const safe = (note.title || 'board').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'board';
  return `${safe}.chalklab.json`;
}
