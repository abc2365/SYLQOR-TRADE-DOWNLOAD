const CACHE_NAME = "sylqor-trade-v2";

const APP_FILES = [
  "./",
  "./index.html",
  "./app.html",
  "./manifest.json",
  "./logo.png"
];

// Kurulum
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      const results = await Promise.allSettled(
        APP_FILES.map((file) => cache.add(file))
      );

      results.forEach((result, index) => {
        if (result.status === "rejected") {
          console.warn(
            "Önbelleğe alınamadı:",
            APP_FILES[index],
            result.reason
          );
        }
      });

      await self.skipWaiting();
    })()
  );
});

// Etkinleştirme
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const cacheNames = await caches.keys();

      await Promise.all(
        cacheNames
          .filter(
            (name) =>
              name.startsWith("sylqor-trade-") &&
              name !== CACHE_NAME
          )
          .map((name) => caches.delete(name))
      );

      await self.clients.claim();
    })()
  );
});

// İstekleri yönetme
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // Yalnızca aynı sitenin GET isteklerini yönet.
  // Binance API gibi harici istekleri değiştirme.
  if (
    request.method !== "GET" ||
    url.origin !== self.location.origin
  ) {
    return;
  }

  // Sayfa istekleri
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);

          if (response.ok) {
            const cache = await caches.open(CACHE_NAME);
            cache.put(request, response.clone());
          }

          return response;
        } catch (error) {
          const cachedPage = await caches.match(request);

          if (cachedPage) {
            return cachedPage;
          }

          const cachedIndex = await caches.match("./index.html");

          if (cachedIndex) {
            return cachedIndex;
          }

          return new Response(
            "İnternet bağlantısı yok. Lütfen tekrar deneyin.",
            {
              status: 503,
              headers: {
                "Content-Type": "text/plain; charset=utf-8"
              }
            }
          );
        }
      })()
    );

    return;
  }

  // Diğer dosyalar
  event.respondWith(
    (async () => {
      const cachedResponse = await caches.match(request);

      if (cachedResponse) {
        return cachedResponse;
      }

      try {
        const response = await fetch(request);

        if (response.ok && response.type === "basic") {
          const cache = await caches.open(CACHE_NAME);
          cache.put(request, response.clone());
        }

        return response;
      } catch (error) {
        return new Response("Dosya çevrimdışı kullanılamıyor.", {
          status: 503,
          headers: {
            "Content-Type": "text/plain; charset=utf-8"
          }
        });
      }
    })()
  );
});
