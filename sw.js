// 1. Adds the headers that WebAssembly threads need (GitHub Pages cannot send them).
// 2. Keeps a copy of the site's own files, so it opens offline.
const CACHE = 'app-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (ev) => ev.waitUntil(self.clients.claim()));

const isolated = (res) => {
  const headers = new Headers(res.headers);
  headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  headers.set('Cross-Origin-Embedder-Policy', 'require-corp');
  headers.set('Cross-Origin-Resource-Policy', 'same-origin');
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
};

self.addEventListener('fetch', (ev) => {
  const req = ev.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.location.origin)) return;
  ev.respondWith((async () => {
    try {
      const res = await fetch(req);
      if (res.type === 'opaqueredirect') return res;
      if (res.status === 200) {
        const copy = res.clone();
        ev.waitUntil(caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {}));
      }
      return isolated(res);
    } catch (err) {
      const hit = await caches.match(req, { ignoreSearch: req.mode === 'navigate' });
      if (hit) return isolated(hit);
      throw err;
    }
  })());
});