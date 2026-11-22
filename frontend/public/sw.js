const CACHE_NAME = 'luminia-os-cache-v1';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/favicon.svg',
  '/manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  // Only cache GET requests for static assets and HTML pages
  if (event.request.method !== 'GET') return;
  if (event.request.url.includes('/api/')) {
    // API requests bypass cache for now, or could use Network-First strategy
    event.respondWith(
      fetch(event.request).catch(() => {
        // Fallback or just throw error (which UI should handle gracefully)
        return new Response(JSON.stringify({ error: "Offline Mode: Cannot reach server" }), {
          status: 503,
          headers: { 'Content-Type': 'application/json' }
        });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((response) => {
      return response || fetch(event.request).then((fetchRes) => {
        return caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, fetchRes.clone());
          return fetchRes;
        });
      });
    }).catch(() => {
      // If network fails and it's not in cache, fallback to index.html for SPA routing
      return caches.match('/index.html');
    })
  );
});
