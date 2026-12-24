import test from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';
import { entriesOf, unzip } from '../js/modules/material/zip.js';
import { CHAPTERS, fileOf } from '../js/modules/physics/chapters.js';
import { officialOf } from '../js/modules/material/lessonlinks.js';

function zip(files, { lock = false, lie = 0 } = {}) { // [[path, text, packed?]]
  const parts = [], dir = []; let at = 0;
  for (const [path, text, pack] of files) {
    const name = Buffer.from(path), raw = Buffer.from(text), body = pack ? deflateRawSync(raw) : raw, h = Buffer.alloc(30), c = Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(pack ? 8 : 0, 8); h.writeUInt16LE(name.length, 26);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(lock ? 1 : 0, 8); c.writeUInt16LE(pack ? 8 : 0, 10); c.writeUInt32LE(body.length, 20); c.writeUInt32LE(raw.length - lie, 24); c.writeUInt16LE(name.length, 28); c.writeUInt32LE(at, 42);
    parts.push(h, name, body); dir.push(c, name); at += 30 + name.length + body.length;
  }
  const d = Buffer.concat(dir), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(files.length, 8); e.writeUInt16LE(files.length, 10); e.writeUInt32LE(d.length, 12); e.writeUInt32LE(at, 16);
  return new File([...parts, d, e], 'book.zip');
}
test('takes the PDFs out of a zip, packed or not, and leaves the rest', async () => {
  const z = zip([['a/keph101.pdf', '%PDF-one'.repeat(500), true], ['keph102.pdf', '%PDF-two'], ['__MACOSX/x.pdf', 'no'], ['a/', ''], ['read.txt', 'hi']]);
  assert.equal((await entriesOf(z)).length, 3); const f = await unzip(z); assert.deepEqual(f.map((x) => x.name), ['keph101.pdf', 'keph102.pdf']); assert.equal(await f[0].text(), '%PDF-one'.repeat(500)); assert.equal(await f[1].text(), '%PDF-two');
});
test('says so when a zip has no PDFs, a password, or is broken', async () => {
  await assert.rejects(unzip(zip([['a.txt', 'x']])), /no PDFs/); await assert.rejects(unzip(zip([['a.pdf', 'x']], { lock: true })), /password/); await assert.rejects(unzip(new File(['not a zip at all, only some text'], 'b.zip')), /could not be read/);
  await assert.rejects(unzip(zip([['a.pdf', 'x'.repeat(9000), true]], { lie: 8000 })), /damaged/);
});
test('knows an NCERT chapter by its file name, and nothing else', () => {
  for (const c of CHAPTERS) for (const [part, url] of c.links) assert.deepEqual(fileOf(url), { cls: c.cls, ch: c.ch, part }, url);
  assert.deepEqual(fileOf('keph204 (1).pdf'), { cls: 11, ch: 11, part: 'Textbook' }); assert.deepEqual(fileOf('Class_11_Ch_4_Laws_of_Motion.pdf'), { cls: 11, ch: 4, part: 'Textbook' });
  for (const n of ['keph1ps.pdf', 'keph1an.pdf', 'Waves worksheet.pdf', 'keph209.pdf', 'Thermo test.pdf']) assert.equal(fileOf(n), null, n);
  assert.equal(officialOf([{ kit: 'p', short: 'NCERT', items: CHAPTERS, fileOf }], 'keph204.pdf').name, 'Thermodynamics (NCERT, Class 11)');
});
