// ChalkLab service worker: lets the installed app open offline.
// Network first, so a new version shows up on the next load when online; the saved copy is used
// only when the network fails. The deploy job fills in VERSION and the file list (PRECACHE) so a
// first visit already stores everything needed offline. In development both stay empty and files
// are cached as they load.
const VERSION = 'dev';
const PRECACHE = [];
// On a site limited to approved teachers the build sets this to a number of days: the offline copy
// opens only if the site let this device in within that time. 0 = no limit.
const OFFLINE_DAYS = 0;
const STAMP = 'access-stamp'; // not 'chalklab-…': cache clean-ups must not remove it
const letIn = async () => { if (OFFLINE_DAYS) await (await caches.open(STAMP)).put('stamp', new Response(String(Date.now()))); };
async function mayOpenOffline() {
  if (!OFFLINE_DAYS) return true;
  const s = await (await caches.open(STAMP)).match('stamp');
  return !!s && Date.now() - Number(await s.text()) < OFFLINE_DAYS * 86400000;
}
const askOnline = () => new Response('<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>ChalkLab</title><body style="font:18px system-ui;max-width:32em;margin:20vh auto;padding:0 1em"><h1>Connect to the internet</h1><p>ChalkLab needs to check your access before it opens. Your boards are still saved on this device.</p>', { status: 503, headers: { 'Content-Type': 'text/html;charset=utf-8' } });
const CACHE = 'chalklab-' + VERSION;
// Vendored libraries live in versioned folders (vendor/pdfjs-6.5.438/…) and never change, so they
// are kept in their own cache across app updates and served from it first.
const VENDOR = 'chalklab-vendor';
const VENDOR_PRECACHE = ['vendor/pdfjs-6.5.438/pdf.min.mjs', 'vendor/pdfjs-6.5.438/pdf.worker.min.mjs', 'vendor/mathjax-3.2.2/tex-svg-full.js', 'vendor/world-atlas-2.0.2/countries.json'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(['./', ...PRECACHE].map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    if (await c.match('./')) await letIn();
    const v = await caches.open(VENDOR);
    await Promise.all(VENDOR_PRECACHE.map(async (u) => { if (!(await v.match(u))) await v.add(u).catch(() => {}); }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('chalklab-') && k !== CACHE && k !== VENDOR) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (url.searchParams.has('check')) return; // update check (js/shell/update.js): always the live file, never stored
  if (url.pathname.includes('/vendor/')) {
    e.respondWith((async () => {
      const v = await caches.open(VENDOR), hit = await v.match(req, { ignoreSearch: true });
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok && res.type === 'basic') v.put(req, res.clone());
      return res;
    })());
    return;
  }
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    try {
      const res = await fetch(req);
      if (res.ok && res.type === 'basic') { c.put(req, res.clone()); if (req.mode === 'navigate') await letIn(); }
      return res;
    } catch (err) {
      if (req.mode === 'navigate' && !(await mayOpenOffline())) return askOnline();
      // offline: same file regardless of ?v=, and the app page for any navigation
      const hit = (await c.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' && (await c.match('./', { ignoreSearch: true })));
      if (hit) return hit;
      throw err;
    }
  })());
});
