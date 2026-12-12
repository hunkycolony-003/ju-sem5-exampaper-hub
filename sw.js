// Scope all offline lookups to this repository, even on shared github.io origins.
const root = self.registration.scope;
const pointer = new URL('offline-version',root).href;
self.addEventListener('install',event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(root)) return;
  event.respondWith(fetch(req).catch(async () => {
    const meta = await caches.open(root + 'settings');
    const active = await meta.match(pointer);
    if (active) {
      const cache = await caches.open(await active.text());
      const hit = await cache.match(req,{ignoreSearch:true});
      if (hit) return hit;
    }
    return Response.error();
  }));
});
