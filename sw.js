// ChalkLab service worker: lets the installed app open offline.
// Network first, so a new version shows up on the next load when online; the saved copy is used
// only when the network fails. The deploy job fills in VERSION and the file list (PRECACHE) so a
// first visit already stores everything needed offline. In development both stay empty and files
// are cached as they load.
const VERSION = 'dev';
const PRECACHE = [];
const CACHE = 'chalklab-' + VERSION;

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(['./', ...PRECACHE].map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('chalklab-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    try {
      const res = await fetch(req);
      if (res.ok && res.type === 'basic') c.put(req, res.clone());
      return res;
    } catch (err) {
      // offline: same file regardless of ?v=, and the app page for any navigation
      const hit = (await c.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' && (await c.match('./', { ignoreSearch: true })));
      if (hit) return hit;
      throw err;
    }
  })());
});
