const CACHE_NAME = 'matam-gis-v1';
const TILE_CACHE_NAME = 'matam-tiles-v1';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './modern-style.css',
  './modern-script.js',
  './about.html',
  './css/leaflet.css',
  './css/fontawesome-all.min.css',
  './js/leaflet.js',
  './manifest.json',
  'https://cdn.jsdelivr.net/npm/chart.js'
];

// Installation du Service Worker
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        return cache.addAll(ASSETS_TO_CACHE);
      })
  );
});

// Activation et nettoyage des anciens caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.filter((cacheName) => {
          return cacheName !== CACHE_NAME && cacheName !== TILE_CACHE_NAME;
        }).map((cacheName) => {
          return caches.delete(cacheName);
        })
      );
    })
  );
});

// Interception des requêtes avec stratégie Network-First pour les données et Cache-First pour les assets
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Stratégie spéciale pour les tuiles de carte (Tiles)
  if (url.hostname.includes('tile.openstreetmap.org') || url.hostname.includes('google.com/vt')) {
    event.respondWith(
      caches.open(TILE_CACHE_NAME).then((cache) => {
        return cache.match(event.request).then((response) => {
          return response || fetch(event.request).then((networkResponse) => {
            cache.put(event.request, networkResponse.clone());
            return networkResponse;
          });
        });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(event.request)
      .then((response) => {
        // Si on a l'asset en cache, on le retourne
        if (response) {
          return response;
        }

        // Sinon on va sur le réseau et on met en cache pour la prochaine fois
        return fetch(event.request).then(
          (networkResponse) => {
            // Ne pas mettre en cache les réponses invalides
            if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
              return networkResponse;
            }

            const responseToCache = networkResponse.clone();
            caches.open(CACHE_NAME)
              .then((cache) => {
                cache.put(event.request, responseToCache);
              });

            return networkResponse;
          }
        );
      })
  );
});
