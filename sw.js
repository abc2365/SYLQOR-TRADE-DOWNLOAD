self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(clients.claim());
});

self.addEventListener('fetch', (event) => {
  // Bu boş fetch olayı, tarayıcının "Bu site bir uygulamadır" demesi için yeterlidir.
});
