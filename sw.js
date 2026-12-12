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
  // Update PE answers and their figures together, including newly added paths.
  const manifest = await fetch(new URL('offline-files.json', root), {cache:'reload'});
  if (!manifest.ok) throw Error('Cannot refresh offline figures');
  const paths = (await manifest.json()).filter(path =>
    /^data\/(?:papers\/pe\/.*\.json$|assets\/(?:(pspd|lcs|plm)\/\1-|pe\/solutions\/.*\.png$))/.test(path));
  await library.addAll(paths.map(path => new Request(new URL(path, root), {cache:'reload'})));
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
