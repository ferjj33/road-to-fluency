// Service worker: la app funciona sin conexión. Estrategia "network first" para que los
// cambios que subas (nuevos lotes de palabras) lleguen enseguida, con caché como respaldo.
const CACHE = 'rtf-v6';
const ASSETS = ['./', 'index.html', 'styles.css', 'js/app.js', 'js/core.js', 'data/words.json', 'data/known.txt', 'manifest.json', 'icons/icon-192.png'];

self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS))); self.skipWaiting(); });
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request)
      .then((res) => { if (res.status === 200) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {}); } return res; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
