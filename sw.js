const CACHE = 'split-v1';
const ASSETS = ['/', '/index.html', '/manifest.json'];

// Install: cache core assets
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(ASSETS))
  );
  self.skipWaiting();
});

// Activate: clear old caches
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Share target: intercept POST from share sheet
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);

  // Handle share target POST
  if (url.pathname === '/share-target' && e.request.method === 'POST') {
    e.respondWith((async () => {
      const formData = await e.request.formData();
      const file = formData.get('image');

      if (file) {
        // Store the file in cache so the page can pick it up
        const cache = await caches.open(CACHE);
        await cache.put('/shared-image', new Response(file, {
          headers: { 'Content-Type': file.type }
        }));
      }

      // Redirect to main app
      return Response.redirect('/?shared=1', 303);
    })());
    return;
  }

  // Cache-first for local assets, network-first for CDN
  if (url.origin === self.location.origin) {
    e.respondWith(
      caches.match(e.request).then(cached => cached || fetch(e.request))
    );
  }
});
