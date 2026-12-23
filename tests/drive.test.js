import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { syncBoards } from '../js/modules/drive/sync.js';
import { DriveApi, SignInNeeded } from '../js/modules/drive/api.js';

const md5 = (t) => createHash('md5').update(t).digest('hex');
function fakeDrive() {
  const files = new Map(); let n = 0;
  const view = (f) => ({ id: f.id, name: f.name, md5Checksum: md5(f.text), modifiedTime: String(f.t).padStart(5, '0'), appProperties: f.appProperties });
  return { files, boards: async () => [...files.values()].filter((f) => !f.trashed).map(view), folder: async () => 'FOLDER', read: async (id) => files.get(id).text, trash: async (id) => { files.get(id).trashed = true; },
    write: async (id, meta, text) => { const f = { ...(files.get(id) || { id: 'f' + ++n }), ...meta, text, t: ++n }; files.set(f.id, f); return view(f); }, edit(id, text) { const f = [...files.values()].find((x) => x.appProperties.noteId === id); f.text = text; f.t = ++n; } };
}
function device(boards = {}) {
  const b = new Map(Object.entries(boards)), state = {};
  return { b, state, local: { list: async () => [...b].map(([id, t]) => ({ id, sig: md5(t), title: id })), text: async (id) => b.get(id), put: async (id, t) => { if (t === 'bad') throw new Error('Not a board'); b.set(id, t); return md5(t); } } };
}
const run = (drive, d) => syncBoards({ drive, local: d.local, state: d.state, fileName: (n) => n.title + '.json' });

test('boards travel from one device to another and back', async () => {
  const drive = fakeDrive(), pc = device({ a: 'A1', b: 'B1' }), phone = device();
  assert.equal((await run(drive, pc)).up, 2); assert.equal((await run(drive, phone)).down, 2); assert.equal(phone.b.get('a'), 'A1');
  phone.b.set('a', 'A2'); assert.equal((await run(drive, phone)).up, 1); assert.equal(drive.files.size, 2);
  assert.equal((await run(drive, pc)).down, 1); assert.equal(pc.b.get('a'), 'A2');
  const again = await run(drive, pc); assert.deepEqual([again.up, again.down, again.conflicts.length], [0, 0, 0]);
});

test('changed on both sides: nothing is overwritten, it is reported', async () => {
  const drive = fakeDrive(), pc = device({ a: 'A1' }); await run(drive, pc);
  pc.b.set('a', 'mine'); drive.edit('a', 'theirs');
  const r = await run(drive, pc);
  assert.deepEqual(r.conflicts.map((c) => c.id), ['a']); assert.equal(pc.b.get('a'), 'mine'); assert.equal((await drive.boards())[0].md5Checksum, md5('theirs'));
  const other = device({ a: 'different' }); assert.equal((await run(drive, other)).conflicts.length, 1);
  const same = device({ a: 'theirs' }); assert.equal((await run(drive, same)).conflicts.length, 0);
});

test('deleting: here moves the Drive file to the bin, in Drive never deletes here', async () => {
  const drive = fakeDrive(), pc = device({ a: 'A1', b: 'B1' }); await run(drive, pc);
  pc.b.delete('a'); pc.state.files.a.del = true;
  assert.equal((await run(drive, pc)).binned, 1); assert.equal((await run(drive, pc)).down, 0);
  await drive.trash(pc.state.files.b.file); const r = await run(drive, pc);
  assert.equal(r.up, 0); assert.equal(pc.b.get('b'), 'B1'); pc.b.set('b', 'B2'); assert.equal((await run(drive, pc)).up, 1);
});

test('a board missing here without being deleted comes back; a broken file is skipped', async () => {
  const drive = fakeDrive(), pc = device({ a: 'A1', c: 'C1' }); await run(drive, pc);
  pc.b.delete('a'); drive.edit('c', 'bad'); const r = await run(drive, pc);
  assert.equal(pc.b.get('a'), 'A1'); assert.equal(pc.b.get('c'), 'C1'); assert.equal(r.skipped.length, 1);
});

test('Drive calls: token in the header, expiry asks for sign-in, big boards use an upload session', async () => {
  const seen = [], api = new DriveApi('cid', async (url, init) => { seen.push({ url, ...init }); return /resumable/.test(url) ? new Response('', { headers: { location: 'https://up.example/session' } }) : new Response('{"id":"x","md5Checksum":"m"}'); });
  await assert.rejects(api.me(), SignInNeeded);
  api.token = 'tok'; api.until = Date.now() + 1e6;
  await api.write(null, { name: 'n' }, 'small'); assert.match(seen[0].url, /uploadType=multipart/); assert.equal(seen[0].method, 'POST'); assert.equal(seen[0].headers.authorization, 'Bearer tok'); assert.ok(!seen[0].url.includes('tok'));
  await api.write('F', { name: 'n' }, 'x'.repeat(5e6)); assert.deepEqual(seen.slice(1).map((s) => s.method), ['PATCH', 'PUT']); assert.equal(seen[2].url, 'https://up.example/session');
  api.fetch = async () => new Response('{}', { status: 401 }); await assert.rejects(api.boards(), SignInNeeded); assert.equal(api.signedIn, false);
  api.token = 't'; api.until = Date.now() + 1e6; api.fetch = async () => new Response(JSON.stringify({ error: { errors: [{ reason: 'storageQuotaExceeded' }] } }), { status: 403 }); await assert.rejects(api.boards(), /full/);
});
