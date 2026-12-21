// Scope all offline lookups to this repository, even on shared github.io origins.
const root = self.registration.scope;
const pointer = new URL('offline-version',root).href;
// The HTML selects the versioned figure URL. Refresh both entry points with the papers.
async function refreshPaperFigures() {
  const meta = await caches.open(root + 'settings');
  const active = await meta.match(pointer);
  if (!active) return;
  const library = await caches.open(await active.text());
  // Upgrade the analysis scripts and styles together with cached papers and figures.
  const manifest = await fetch(new URL('offline-files.json', root), {cache:'reload'});
  if (!manifest.ok) throw Error('Cannot refresh offline figures');
  const paths = (await manifest.json()).filter(path =>
    ['./', 'index.html', 'study.js', 'progress.js', 'study.css', 'topic-names.js', 'data/index.json', 'data/questions.json', 'data/topic-groups.json',
     'data/papers/lcs/2025.json', 'data/papers/lcs/2027.json'].includes(path) ||
    path.startsWith('data/assets/lcs/solutions/') ||
    path.startsWith('data/assets/pspd/solutions/') ||
    /^data\/(?:papers\/(?:pe|pspd)\/.*\.json$|assets\/(?:(pspd|lcs|plm)\/\1-|pe\/solutions\/.*\.png$))/.test(path));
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
