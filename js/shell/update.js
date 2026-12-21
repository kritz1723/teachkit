// Update ChalkLab: finds out whether a newer build has been deployed and loads it when the teacher
// says so. It never reloads on its own (that could cut into a lesson): a newer build shows an
// Update button in the top bar, and Settings / Home have "Check for updates".
// How it knows: the deploy stamps js/build.js with the build number and commit, so fetching that
// small file fresh from the site tells which build is live.
import { BUILD } from '../build.js';

const EVERY = 30 * 60 * 1000; // look again every 30 minutes while ChalkLab is open and visible

// Reads { version, number, commit, built } out of the text of build.js without running it.
export function parseBuild(text) {
  const get = (k) => (String(text).match(new RegExp(`${k}: '([^']*)'`)) || [])[1];
  const commit = get('commit');
  return commit ? { version: get('version') || '', number: get('number') || '', commit, built: get('built') || '' } : null;
}

// Is `live` a different, newer build than `mine`? A development copy never offers updates.
export function isNewer(live, mine = BUILD) {
  if (!live || live.commit === 'dev' || mine.commit === 'dev' || live.commit === mine.commit) return false;
  return (+live.number || 0) >= (+mine.number || 0);
}

export class Updater {
  constructor(app) {
    this.app = app; this.latest = null; this.busy = false; this.lastCheck = 0;
    if (BUILD.commit === 'dev') return; // local copy: nothing to compare with
    setTimeout(() => this.check(), 20000);
    setInterval(() => { if (document.visibilityState === 'visible') this.check(); }, EVERY);
    addEventListener('online', () => this.check());
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && Date.now() - this.lastCheck > 10 * 60 * 1000) this.check();
    });
  }

  async fetchLive() {
    const url = new URL('js/build.js', document.baseURI);
    url.searchParams.set('check', Date.now()); // past any cache on the way; the service worker lets it through
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return parseBuild(await res.text());
  }

  // Quiet check. Returns true when a newer build is ready.
  async check() {
    if (this.busy || !navigator.onLine) return !!this.latest;
    this.busy = true; this.app.bus.emit('update');
    try {
      const live = await this.fetchLive();
      this.lastCheck = Date.now();
      if (isNewer(live)) {
        const first = !this.latest || this.latest.commit !== live.commit;
        this.latest = live;
        if (first) this.app.toast(`A new version of ChalkLab is ready (build ${live.number}). Press Update at the top when it suits you.`, 7000);
      }
    } catch { /* offline or the site is unreachable: try again later */ }
    this.busy = false;
    this.app.bus.emit('update'); this.app.bus.emit('ui');
    return !!this.latest;
  }

  // "Check for updates" / "Update": update now if there is something newer, otherwise say so.
  async run() {
    if (this.latest) return this.apply();
    if (BUILD.commit === 'dev') { this.app.toast('This is a development copy. Reload the page to load the latest files.', 5000); return; }
    if (!navigator.onLine) { this.app.toast('You are offline. Connect to the internet to check for updates.', 5000); return; }
    this.app.toast('Checking for updates…', 3000);
    await this.check();
    if (this.latest) return this.apply();
    this.app.toast(this.lastCheck ? `ChalkLab is up to date (build ${BUILD.number}).` : 'Could not reach the ChalkLab site. Try again in a moment.', 5000);
  }

  async apply() {
    const app = this.app;
    app.toast(`Updating ChalkLab to build ${this.latest.number}…`, 10000);
    await app.saveNow?.().catch(() => {}); // the open board is saved first; boards and books are never touched
    try {
      const reg = await navigator.serviceWorker?.getRegistration();
      await reg?.update(); // fetch the new offline copy
    } catch { /* still fine: the page itself loads from the network */ }
    try {
      // old stored copies of the app files go; the new build's copy and the books library stay
      const keep = ['chalklab-vendor', 'chalklab-' + this.latest.commit];
      for (const k of await caches.keys()) if (k.startsWith('chalklab-') && !keep.includes(k)) await caches.delete(k);
    } catch { /* no cache storage */ }
    // the browser may hold the page for up to 10 minutes: fetch it fresh so the reload gets the new one
    await fetch(location.pathname, { cache: 'reload' }).catch(() => {});
    location.reload();
  }
}
