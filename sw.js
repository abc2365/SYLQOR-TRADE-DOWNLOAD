
const CACHE_NAME = 'sylqor-trade-v1';

const APP_FILES = [
  './',
  './index.html',
  './app.html',
  './manifest.json',
  './logo.png'
];

// Kurulum
self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);

    await Promise.allSettled(
      APP_FILES.map(file => cache.add(file))
    );

    await self.skipWaiting();
  })());
});

// Aktivasyon
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();

    await Promise.all(
      keys
        .filter(key =>
          (
            key.startsWith('worli-trader-') ||
            key.startsWith('sylqor-trade-')
          ) &&
          key !== CACHE_NAME
        )
        .map(key => caches.delete(key))
    );

    await self.clients.claim();
  })());
});

// İstekleri yönetme
self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (
    request.method !== 'GET' ||
    url.origin !== self.location.origin
  ) return;

  // Sayfa istekleri
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);

        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          cache.put(request, response.clone()).catch(() => {});
        }

        return response;

      } catch (error) {
        return (
          await caches.match(request) ||
          await caches.match('./app.html') ||
          await caches.match('./index.html')
        );
      }
    })());

    return;
  }

  // Diğer dosyalar
  event.respondWith((async () => {
    const cached = await caches.match(request);

    if (cached) return cached;

    try {
      const response = await fetch(request);

      if (response && response.ok && response.type === 'basic') {
        const cache = await caches.open(CACHE_NAME);
        cache.put(request, response.clone()).catch(() => {});
      }

      return response;

    } catch (error) {
      return new Response(
        'Bu içerik çevrimdışı kullanılamıyor.',
        {
          status: 503,
          headers: {
            'Content-Type': 'text/plain; charset=utf-8'
          }
        }
      );
    }
  })());
});
