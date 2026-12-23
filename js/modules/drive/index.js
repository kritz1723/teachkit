// Google account and Drive: sign in on Home, boards are kept in the teacher's own Drive and follow
// them to other devices. Off until config.js has a client ID. Several teachers can share a browser:
// each sees their own boards (storage.owners).
import { CLIENT_ID } from './config.js';
import { DriveApi, loadGoogle, FOLDER } from './api.js';
import { syncBoards, sendBoard } from './sync.js';
import { serialise, parse, fileName } from '../../core/format.js';
import { newNote } from '../../core/scene.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const sigOf = (n) => JSON.stringify([n.updated, n.title, n.class ?? n.cls ?? '', n.subject || '', n.tags || []]);
const count = (n, w = 'board') => `${n} ${w}${n === 1 ? '' : 's'}`;
const WAIT = 8000; // after the last change, before it goes to Drive

class Account {
  constructor(app) {
    this.app = app; this.store = app.storage; this.api = new DriveApi(CLIENT_ID); this.state = null; this.status = ''; this.busy = false; this.expired = false; this.kept = new Set();
    app.homeCards.push({ html: (all, i) => this.html(all, i), click: (act) => this.click(act) });
    app.bus.on('save', (s) => { if (s === 'saved') this.later(); });
    app.bus.on('boards', () => this.later());
    app.bus.on('board-deleted', (id) => this.deleted(id));
    addEventListener('online', () => this.later(500));
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') this.later(1000); });
    app.bus.on('note', () => { if (this.store.profile && !this.started) { this.started = true; loadGoogle().catch(() => {}); this.checkPending(); } });
  }
  get profile() { return this.store.profile; }
  get needsClick() { return !!this.profile && !this.api.signedIn && this.pending; }
  say(status) { this.status = status; this.app.bus.emit('boards'); this.app.bus.emit('ui'); }

  // ---- Home ----
  html(all, i) {
    const btn = (act, label, main) => `<button class="act${main ? ' primary' : ''}" data-hc="${act}" data-i="${i}"${this.busy ? ' disabled' : ''}>${label}</button>`, p = this.profile;
    if (!p) return `<section class="acct"><div class="fbbox"><div><strong>Keep your boards in your Google Drive.</strong> Sign in to save them there by themselves and open them on any device. ChalkLab can only see files it made. Your books stay on this device; clips you put on a board go with the board.</div><div class="fb-quick">${btn('in', 'Sign in with Google', true)}</div></div>${this.status ? `<p class="tip" role="status">${esc(this.status)}</p>` : ''}</section>`;
    const loose = all.filter((n) => !this.store.owners[n.id] && !n.empty).length;
    return `<section class="acct"><div class="fbbox"><div><strong>${esc(p.name)}</strong> <span class="tip">${esc(p.email)}</span><br><span role="status">${esc(this.status || (this.api.signedIn ? 'Boards are saved to your Google Drive.' : 'Sign in again to save to your Drive. Until then boards are saved on this device.'))}</span></div>
      <div class="fb-quick">${loose ? btn('claim', `Add ${count(loose)} from this device`) : ''}${btn('sync', this.api.signedIn ? 'Sync now' : 'Sign in again', !this.api.signedIn)}${btn('out', 'Sign out')}</div></div></section>`;
  }
  click(act) { return act === 'in' ? this.signIn() : act === 'sync' ? this.reconnect() : act === 'out' ? this.signOut() : act === 'claim' ? this.claimLoose() : null; }

  async signIn() {
    if (this.busy) return;
    this.busy = true;
    try {
      this.say('Waiting for Google…');
      await this.api.signIn(this.profile?.email);
      const me = await this.api.me(), old = this.profile;
      if (old?.id !== me.id) {
        clearTimeout(this.timer); await this.app.saveNow({ thumb: true });
        await this.store.setProfile({ ...me, since: Date.now() }); this.state = null;
        await this.leaveHidden();
      }
      this.busy = false; this.status = '';
      const loose = (await this.store.listNotes()).filter((n) => !this.store.owners[n.id] && !n.empty);
      if (old?.id !== me.id && loose.length && confirm(`Save the ${count(loose.length)} on this device to ${me.name}'s Google Drive too?\n\nChoose Cancel if they belong to someone else. You can add them later on Home.`)) await this.store.claim(loose.map((n) => n.id));
      await this.sync(true);
    } catch (e) { this.busy = false; this.say(''); this.app.toast(e.message, 7000); }
  }
  async reconnect() { if (this.api.signedIn) return this.sync(true); return this.signIn(); }
  async signOut() {
    const mine = (await this.store.listNotes()).filter((n) => this.store.owners[n.id]).length;
    if (!confirm(`Sign out ${this.profile.name}?${mine ? ` ${count(mine)} will be hidden on this device until you sign in again. They are not deleted.` : ''}${this.pending ? '\n\nSome changes are not in your Drive yet. They stay on this device.' : ''}`)) return;
    clearTimeout(this.timer); await this.app.saveNow({ thumb: true });
    this.api.signOut(); await this.store.setProfile(null); this.state = null; this.pending = false;
    await this.leaveHidden(); this.say('Signed out.');
  }
  // The open board belongs to someone who is not signed in: open one of ours, or a new one.
  async leaveHidden() {
    if (this.store.shows(this.app.note.id)) return;
    const [next] = await this.store.listNotes(), note = next && (await this.store.loadNote(next.id));
    this.app.setNote(note ? parse(JSON.stringify(note), this.app.types) : newNote());
    await this.app.saveNow();
  }
  async claimLoose() {
    const loose = (await this.store.listNotes()).filter((n) => !this.store.owners[n.id] && !n.empty);
    await this.store.claim(loose.map((n) => n.id));
    if (this.api.signedIn) await this.sync(true); else this.signIn();
  }

  // ---- syncing ----
  async load() { return (this.state ??= (await this.store.getMeta('drive:' + this.profile.id)) || { files: {} }); }
  save = async (s) => { if (this.profile) await this.store.setMeta('drive:' + this.profile.id, s); };
  async mine() { return (await this.store.listNotes()).filter((n) => this.store.owners[n.id] === this.profile?.id).map((n) => ({ ...n, sig: sigOf(n) })); }
  async deleted(id) { if (!this.profile) return; const s = await this.load(); if (s.files[id]) { s.files[id].del = true; await this.save(s); this.later(1500); } }
  async checkPending() {
    if (!this.profile) return;
    const s = await this.load(), was = this.needsClick;
    this.pending = (await this.mine()).some((n) => s.files[n.id]?.sig !== n.sig && !(n.empty && !s.files[n.id])) || Object.values(s.files).some((f) => f.del);
    if (this.needsClick !== was) this.app.bus.emit('ui');
  }
  later(ms = WAIT) {
    if (!this.profile || this.syncing) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => (this.api.signedIn && navigator.onLine ? this.sync() : this.checkPending()), ms);
  }
  local() {
    const app = this.app, store = this.store;
    return {
      list: async () => { if (app.saveState === 'pending') await app.saveNow(); const s = await this.load(); return (await this.mine()).filter((n) => !n.empty || s.files[n.id]); }, // blank boards are not worth a file
      text: async (id) => serialise(await store.loadNote(id)),
      put: async (id, text) => {
        const note = parse(text, app.types), open = app.note.id === id;
        note.id = id;
        if (open && (app.saveState === 'pending' || app.live || this.app.root.querySelector('#editor:not([hidden])'))) return null; // being worked on right now
        await store.claim([id]);
        if (open) { const p = app.pageIndex; app.setNote(note); app.goToPage(p); app.toast('This board was changed on another device. You now have the latest version.', 6000); }
        await store.saveNote(note); await store.setLastNoteId(app.note.id);
        return sigOf(note);
      },
    };
  }
  async sync(asked = false) {
    if (!this.profile || this.syncing) return;
    this.syncing = true; clearTimeout(this.timer);
    const who = this.profile.id;
    try {
      const state = await this.load(), local = this.local(), ctx = { drive: this.api, local, state, save: this.save, fileName };
      if (asked) this.say('Checking your Drive…');
      const r = await syncBoards({ ...ctx, onStep: (k, n) => { if (asked && n > 3 && k % 3 === 0) this.say(`Syncing board ${k} of ${n}…`); } });
      if (this.profile?.id !== who) return;
      this.pending = false;
      for (const c of r.conflicts) if (asked || !this.kept.has(c.id)) await this.settle(c, ctx);
      const t = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      this.say(r.skipped.length ? `${count(r.skipped.length)} in your Drive could not be opened: ${r.skipped[0].why}` : `Saved to your Google Drive at ${t}, in the "${FOLDER}" folder.`);
    } catch (e) {
      console.warn('ChalkLab Drive:', e.message);
      await this.checkPending().catch(() => {});
      this.say(e.message);
      if (asked) this.app.toast(e.message, 6000);
    } finally { this.syncing = false; }
  }

  // Changed here and in Drive since they last matched: the teacher decides.
  async settle(c, ctx) {
    const pick = await ask(c.title, c.file.modifiedTime);
    if (!pick) { this.kept.add(c.id); this.pending = true; return; }
    this.kept.delete(c.id);
    const { state, local } = ctx, n = (await local.list()).find((x) => x.id === c.id);
    if (!n) return;
    if (pick === 'here') state.files[c.id] = await sendBoard({ ...ctx, id: c.id, n, file: c.file.id });
    else {
      const text = await this.api.read(c.file.id);
      parse(text, this.app.types); // must open before anything here is replaced
      if (pick === 'both') { const copy = await this.app.duplicateBoard(c.id); if (!copy) return; await this.app.patchBoard(copy.id, { title: `${c.title} (this device)` }); }
      const sig = await local.put(c.id, text);
      if (sig == null) return;
      state.files[c.id] = { file: c.file.id, md5: c.file.md5Checksum, sig };
    }
    await this.save(state);
    if (pick === 'both') { this.syncing = false; this.later(500); }
  }
}

function ask(title, when) {
  return new Promise((done) => {
    const el = document.createElement('div');
    el.className = 'fb-back';
    el.innerHTML = `<div class="fb" role="dialog" aria-modal="true" aria-labelledby="dc-h"><h2 id="dc-h">Two versions of "${esc(title)}"</h2>
      <p>This board was changed here and also in your Drive (${esc(new Date(when).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }))}), probably on another device. Which one do you want?</p>
      <div class="fb-row wrap"><button class="act" data-p="">Decide later</button><button class="act" data-p="drive">The one in Drive</button><button class="act" data-p="here">The one here</button><button class="act primary" data-p="both">Keep both</button></div></div>`;
    document.body.appendChild(el);
    const end = (v) => { el.remove(); done(v); };
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (b) end(b.dataset.p); });
    el.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') end(''); });
    el.querySelector('.primary').focus();
  });
}

export default { id: 'drive', install(app) { if (CLIENT_ID) app.account = new Account(app); } };
