// Classes (Grade 9, Grade 10 Physics…): each board can belong to one (note.class). The names a
// teacher makes are kept here, in order, so an empty class still shows; classes used by boards
// show even if missing from the list (e.g. a board file from another device).
const KEY = 'chalklab.classes';

function read() { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []; } catch { return []; } }
function write(list) { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* storage off */ } }
export const cleanName = (s) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 60);

export const classes = {
  // names in the teacher's order, plus any used by saved boards
  list(boards = []) {
    const own = read(), extra = [...new Set(boards.map((b) => b.cls).filter(Boolean))].filter((c) => !own.includes(c)).sort();
    return [...own, ...extra];
  },
  add(name) { name = cleanName(name); if (!name) return ''; const l = read(); if (!l.includes(name)) { l.push(name); write(l); } return name; },
  remove(name) { write(read().filter((c) => c !== name)); },
  // rename in the list; the caller moves the boards
  rename(from, to) { to = cleanName(to); if (!to) return ''; const l = read(); const i = l.indexOf(from); if (i >= 0) l[i] = to; else l.push(to); write([...new Set(l)]); return to; },
};

// Lessons of one class, oldest first (Lesson 1, 2, 3…).
export const lessonsOf = (boards, cls) => boards.filter((b) => b.cls === cls).sort((a, b) => a.created - b.created);

// Asks for a class name with the browser's prompt; returns the new name or ''.
export function askNewClass(app) {
  const name = cleanName(prompt('Name of the class (for example "Grade 10 Physics"):', ''));
  if (!name) return '';
  classes.add(name); app.bus.emit('boards');
  return name;
}
