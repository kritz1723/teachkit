// Keeping this device's boards and the teacher's Drive the same. No DOM, no network of its own:
// `drive` and `local` are passed in, so the rules are tested under node --test.
//   local: list() -> [{ id, sig, title }] this teacher's boards; text(id) -> file text;
//          put(id, text) -> new sig, or null when the board could not be taken in now
//   state: { files: { [boardId]: { file, md5, sig, del?, gone? } } } what both sides looked like last time
// Rules: this device is the source of truth. Nothing is deleted here because of Drive, and a board
// changed on both sides is never overwritten without asking. Deleting a board here moves its Drive
// file to the Drive bin, where Google keeps it for 30 days.
export async function syncBoards({ drive, local, state, save = async () => {}, fileName, onStep = () => {} }) {
  const files = (state.files ??= {}), report = { up: 0, down: 0, binned: 0, conflicts: [], skipped: [] };
  const remote = new Map();
  for (const f of await drive.boards()) { // two files for one board (made on two devices at once): the newer counts
    const id = f.appProperties?.noteId, had = id && remote.get(id);
    if (id && (!had || f.id === files[id]?.file || (had.id !== files[id]?.file && f.modifiedTime > had.modifiedTime))) remote.set(id, f);
  }
  const here = new Map((await local.list()).map((n) => [n.id, n]));
  const ids = new Set([...here.keys(), ...remote.keys(), ...Object.keys(files).filter((id) => files[id].del)]);
  let k = 0;
  for (const id of ids) {
    onStep(++k, ids.size);
    const n = here.get(id), f = remote.get(id), rec = files[id];
    if (!n && rec?.del) {
      if (f) { await drive.trash(f.id); report.binned++; }
      delete files[id]; await save(state);
      continue;
    }
    if (n && !f) {
      if (rec?.file && rec.sig === n.sig) { rec.gone = true; continue; } // removed in Drive: stays here, not sent again unless it changes
      await upload(id, n, null); continue;
    }
    if (!n) { await download(id, f); continue; }
    if (!rec) { // on both sides but never compared (e.g. a board file opened on two devices)
      if ((await drive.read(f.id)) === (await local.text(id))) { files[id] = { file: f.id, md5: f.md5Checksum, sig: n.sig }; await save(state); } else report.conflicts.push({ id, title: n.title, file: f });
      continue;
    }
    const mine = rec.sig !== n.sig, theirs = rec.md5 !== f.md5Checksum;
    if (mine && theirs) report.conflicts.push({ id, title: n.title, file: f });
    else if (mine) await upload(id, n, f.id);
    else if (theirs) await download(id, f);
  }
  await save(state);
  return report;

  async function upload(id, n, file) {
    const r = await sendBoard({ drive, local, state, id, n, file, fileName });
    files[id] = r; report.up++; await save(state);
  }
  async function download(id, f) {
    let sig = null;
    try { sig = await local.put(id, await drive.read(f.id)); } catch (e) { if (e.name === 'SignInNeeded' || e.status) throw e; report.skipped.push({ title: f.name, why: e.message }); return; }
    if (sig == null) return; // busy being drawn on: next time
    files[id] = { file: f.id, md5: f.md5Checksum, sig }; report.down++; await save(state);
  }
}

export async function sendBoard({ drive, local, state, id, n, file, fileName }) {
  const meta = { name: fileName(n), mimeType: 'application/json', appProperties: { teachkit: '1', noteId: id } };
  if (!file) meta.parents = [(state.folder = await drive.folder())];
  const r = await drive.write(file, meta, await local.text(id));
  return { file: r.id, md5: r.md5Checksum, sig: n.sig }; // sig as listed: anything drawn during the upload still counts as a change
}
