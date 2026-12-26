const CACHE = 'krikbuzz-v2';

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const html = await (await fetch('/', { cache: 'reload' })).text();
    const assets = html.match(/\/assets\/[^"]+/g) || [];
    await cache.addAll(['/', ...assets]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

// network first, saved copy when offline
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api')) return;

  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(e.request);
      if (res.ok) await cache.put(e.request, res.clone());
      return res;
    } catch {
      const saved = await cache.match(e.request, { ignoreVary: true });
      if (saved) return saved;
      if (e.request.mode === 'navigate') return cache.match('/', { ignoreVary: true });
      return Response.error();
    }
  })());
});

self.addEventListener('push', (e) => {
  const { title, body } = e.data.json();
  e.waitUntil(self.registration.showNotification(title, { body, tag: 'wicket', renotify: true }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(clients.openWindow('/'));
});