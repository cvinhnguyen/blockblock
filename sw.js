// Offline play. Newest files when there is a network, the saved copy when there is none or it is slow.
// Browsers run this only on https (or localhost).
const CACHE = 'bb-v2', SLOW = 3000;
const FILES = ['./', 'index.html', 'logic.js', 'art.js', 'worlds.js', 'worlds/asmr.js', 'worlds/viet.js', 'worlds/food.js',
  'worlds/nature.js', 'worlds/cosmos.js', 'game.js', 'manifest.json', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => e.waitUntil((async () => {
  await (await caches.open(CACHE)).addAll(FILES.map(f => new Request(f, { cache: 'reload' })));
  await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  const key = e.request.url.split('?')[0]; // ?full and friends are the same page
  const fresh = fetch(e.request, { cache: 'no-cache' }).then(async r => {
    if (r.ok) await (await caches.open(CACHE)).put(key, r.clone());
    return r;
  });
  e.waitUntil(fresh.catch(() => {}));
  const saved = async () => (await caches.match(key)) || fresh;
  e.respondWith(Promise.race([fresh.catch(saved), new Promise(done => setTimeout(done, SLOW)).then(saved)]));
});
