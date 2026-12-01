const key = 'pocket-chess-v4';
const home = new URL('./', self.registration.scope);
const index = new URL('index.html', home);
self.addEventListener('install', event => {
  event.waitUntil(caches.open(key).then(cache => cache.add(home)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(name=>name.startsWith('pocket-chess-') && name!==key).map(name=>caches.delete(name))
  )).then(()=>self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || event.request.mode !== 'navigate') return;
  const request = new URL(event.request.url);
  if (request.origin !== home.origin || (request.pathname !== home.pathname &&
      request.pathname !== index.pathname)) return;
  event.respondWith(caches.open(key).then(async cache => {
    const saved = await cache.match(home, {ignoreVary:true});
    return saved || fetch(event.request);
  }));
});
