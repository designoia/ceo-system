// Designoia service worker — v4 (offline shell + notification clicks)
const CACHE_VERSION = 'designoia-v4';
const STATIC_ASSETS = ['/', '/offline.html', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  // Do NOT auto-skipWaiting here — the app controls the update timing via
  // the "Update now" banner (UpdateBanner.tsx), so in-progress user input
  // is never yanked out from under them mid-task.
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never intercept API calls — sync/task endpoints must always hit the
  // network so the app can detect real online/offline state correctly.
  if (url.pathname.startsWith('/api/')) return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        const copy = response.clone();
        caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
        return response;
      })
      .catch(() =>
        caches.match(request).then(
          (cached) =>
            cached ||
            // A page we never opened: show the cached app shell (the app is local-first), else the offline page.
            (request.mode === 'navigate' ? caches.match('/').then((shell) => shell || caches.match('/offline.html')) : Response.error())
        )
      )
  );
});

// Tapping a notification opens (or focuses) the app on the right page.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if ('focus' in c) {
          c.focus();
          if ('navigate' in c) return c.navigate(url);
          return;
        }
      }
      return self.clients.openWindow(url);
    })
  );
});
