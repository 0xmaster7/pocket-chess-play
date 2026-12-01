const key = 'pocket-chess-v7';
const home = new URL('./', self.registration.scope);
const index = new URL('index.html', home);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(key)
    .then(cache => cache.add(new Request(home, {cache:'reload'})))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(name=>name.startsWith('pocket-chess-') && name!==key).map(name=>caches.delete(name))
  )).then(()=>self.clients.claim()));
});

async function loadBoard(request) {
  try {
    const response = await fetch(request, {cache:'no-cache'});
    if (response.ok && !response.redirected) {
      try {
        const cache = await caches.open(key);
        await cache.put(home, response.clone());
      } catch {
        // A full cache should never prevent the live board from opening.
      }
    }
    return response;
  } catch (error) {
    const saved = await caches.match(home, {cacheName:key, ignoreVary:true});
    if (saved) return saved;
    throw error;
  }
}

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || event.request.mode !== 'navigate') return;
  const request = new URL(event.request.url);
  if (request.origin !== home.origin || (request.pathname !== home.pathname &&
      request.pathname !== index.pathname)) return;
  event.respondWith(loadBoard(event.request));
});
