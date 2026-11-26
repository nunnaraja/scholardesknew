// ScholarDesk Comprehensive Offline Service Worker
const CACHE_NAME = 'scholardesk-offline-v7';

// Core assets to precache on install
const PRECACHE_ASSETS = [
  '/',
  '/index.html',
  'index.html',
  '/assets/app.js',
  '/assets/app.css',
  '/manifest.webmanifest',
  '/icon.svg',
  '/apple-touch-icon.png',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
];

// Install: Cache essential app shell immediately
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      console.log('[ScholarDesk SW] Precaching app shell assets...');
      for (const asset of PRECACHE_ASSETS) {
        try {
          await cache.add(asset);
        } catch (e) {
          // ignore individual missing assets
        }
      }
    })
  );
});

// Activate: Clean up old caches and take immediate control of all client tabs
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            console.log('[ScholarDesk SW] Removing outdated cache:', key);
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch: Serve from cache when offline, cache new requests dynamically
self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Only handle GET requests from http/https
  if (request.method !== 'GET' || !request.url.startsWith('http')) {
    return;
  }

  const url = new URL(request.url);

  // CRITICAL: NEVER intercept downloads, archives, or install scripts in the Service Worker.
  // Intercepting them can corrupt or truncate them into 0-byte files.
  if (
    url.pathname.includes('/download') ||
    url.pathname.endsWith('.zip') ||
    url.pathname.endsWith('.exe') ||
    url.pathname.endsWith('.bat') ||
    url.pathname.endsWith('.vbs') ||
    url.pathname.includes('Offline-Package') ||
    url.pathname.includes('Offline-Desktop.html')
  ) {
    return;
  }

  // 1. Navigation Requests (Opening the app, refreshing page, desktop shortcut launch)
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put('/index.html', copy);
              cache.put('/', copy.clone());
            });
          }
          return networkResponse;
        })
        .catch(async () => {
          // OFFLINE: Return cached index.html
          console.log('[ScholarDesk SW] Serving offline fallback for navigation:', request.url);
          const cachedIndex = await caches.match('/index.html', { ignoreSearch: true })
            || await caches.match('/', { ignoreSearch: true })
            || await caches.match('index.html', { ignoreSearch: true });
          
          if (cachedIndex) return cachedIndex;

          return new Response(
            `<!DOCTYPE html>
            <html lang="en">
            <head>
              <meta charset="utf-8" />
              <meta name="viewport" content="width=device-width, initial-scale=1" />
              <title>ScholarDesk Offline</title>
              <style>
                body { background: #0f172a; color: #f8fafc; font-family: system-ui, sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; text-align: center; }
                .box { max-width: 400px; padding: 24px; border: 1px solid #334155; border-radius: 16px; background: #1e293b; }
                button { background: #2563eb; color: white; border: none; padding: 10px 20px; border-radius: 8px; font-weight: bold; cursor: pointer; margin-top: 16px; }
              </style>
            </head>
            <body>
              <div class="box">
                <h2>ScholarDesk Offline</h2>
                <p>App cache is ready. Please click Reload to start the offline desktop system.</p>
                <button onclick="window.location.reload()">Reload Application</button>
              </div>
            </body>
            </html>`,
            { headers: { 'Content-Type': 'text/html' } }
          );
        })
    );
    return;
  }

  // 2. Static Resources & Dynamic Modules (JS, CSS, fonts, images)
  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((cachedResponse) => {
      // If found in cache, return immediately (ensures instant offline load with NO white screen)
      if (cachedResponse) {
        // Fetch in background to update cache if online (Stale-While-Revalidate)
        fetch(request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              caches.open(CACHE_NAME).then((cache) => cache.put(request, networkResponse));
            }
          })
          .catch(() => {
            // Ignore offline errors during background revalidation
          });
        return cachedResponse;
      }

      // If not in cache, fetch from network and store in cache for offline use
      return fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, responseClone));
          }
          return networkResponse;
        })
        .catch(async () => {
          // If network failed and file is not cached, check if we have matching URL pathname
          const fallback = await caches.match(url.pathname, { ignoreSearch: true });
          if (fallback) return fallback;

          // For image requests, provide 1x1 transparent SVG fallback
          if (request.destination === 'image') {
            return new Response(
              '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>',
              { headers: { 'Content-Type': 'image/svg+xml' } }
            );
          }

          return new Response('Offline asset unavailable', { status: 503, statusText: 'Service Unavailable' });
        });
    })
  );
});
