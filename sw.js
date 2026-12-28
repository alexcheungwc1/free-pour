// Keeps the app working without signal. Files are fetched fresh when possible, so updates arrive,
// with a saved copy as backup. Free Birdie and Free Range share this address, so only touch our own caches.
const APP = 'fp-app-v3';
const FILES = ['./', 'index.html', 'app.js', 'core.js', 'claude.js', 'taste.js', 'style.css', 'manifest.webmanifest', 'icon-180.png', 'hero.jpg', 'hero-scan.jpg', 'hero-taste.jpg', 'hero-pair.jpg', 'hero-feed.jpg', 'feed.json'];
self.addEventListener('install', e => e.waitUntil(caches.open(APP).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('fp-app-') && k !== APP).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(APP), hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request.url, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (!hit) return net;
    return Promise.race([net.catch(() => hit), new Promise(ok => setTimeout(ok, 2500, hit))]);
  })());
});
