// Scope all offline lookups to this repository, even on shared github.io origins.
const root = self.registration.scope;
const pointer = new URL('offline-version',root).href;
// Older offline snapshots (including their HTML) use the original image URLs.
// Refresh just those entries as a batch before taking over from the old worker.
async function refreshPaperFigures() {
  const meta = await caches.open(root + 'settings');
  const active = await meta.match(pointer);
  if (!active) return;
  const library = await caches.open(await active.text());
  const figures = (await library.keys()).filter(req =>
    req.url.startsWith(root) && /^data\/assets\/(?:(pspd|lcs|plm)\/\1-|pe\/solutions\/p1_scr_gate_protection\.png)/.test(req.url.slice(root.length)));
  if (figures.length) {
    await library.addAll(figures.map(req => new Request(req, {cache:'reload'})));
  }
}

self.addEventListener('install',event => event.waitUntil(
  refreshPaperFigures().then(() => self.skipWaiting())
));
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
