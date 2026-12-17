// Do not cache player assets, config, campaign or reviews: their existing version/cache policy stays authoritative.
const SHELL_CACHE = 'cosy-web-shell-b7d045431d78';
self.addEventListener('install', event => { event.waitUntil(caches.open(SHELL_CACHE).then(cache => cache.add('./offline.html')).then(() => self.skipWaiting())); });
self.addEventListener('activate', event => { event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('cosy-web-shell-') && key !== SHELL_CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || event.request.mode !== 'navigate' || !event.request.url.startsWith(self.registration.scope)) return;
  event.respondWith(fetch(event.request).catch(() => caches.match('./offline.html')));
});
