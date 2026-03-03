// ==========================================
// SOLLO ERP - OFFLINE SERVICE WORKER (v5.2 Enterprise)
// ==========================================

const CACHE_NAME = 'sollo-erp-v5.2-enterprise';
const TIMEOUT_MS = 3000; // 3-second timeout to defeat Lie-Fi

// Critical assets to cache immediately upon installation
const ASSETS_TO_CACHE = [
    './',
    './index.html',
    './style.css',
    './app.js',
    './ui.js',
    './db.js',
    './utils.js',
    './manifest.json',
    'https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0',
    'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js'
];

// 1. Install Event
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            console.log('[Service Worker] Caching v5.2 enterprise assets');
            return cache.addAll(ASSETS_TO_CACHE);
        })
    );
    self.skipWaiting(); 
});

// 2. Activate Event
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    if (cacheName !== CACHE_NAME) {
                        console.log('[Service Worker] Clearing old cache:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
    self.clients.claim(); 
});

// 3. Fetch Event (Network-First with Timeout & Graceful Degradation)
self.addEventListener('fetch', (event) => {
    // Strictly ignore blob and data URLs
    if (event.request.url.startsWith('blob:') || event.request.url.startsWith('data:')) {
        return;
    }

    // Ignore non-GET requests
    if (event.request.method !== 'GET') return;

    event.respondWith(
        new Promise((resolve) => {
            let isResolved = false;

            // Start the Lie-Fi Timeout Timer
            const timeoutId = setTimeout(() => {
                if (!isResolved) {
                    caches.match(event.request).then((cachedResponse) => {
                        if (cachedResponse) {
                            console.warn('[Service Worker] Network timeout. Serving from cache:', event.request.url);
                            isResolved = true;
                            resolve(cachedResponse);
                        }
                    });
                }
            }, TIMEOUT_MS);

            // Attempt the Network Request
            fetch(event.request).then((networkResponse) => {
                clearTimeout(timeoutId);
                if (!isResolved) {
                    // Update cache with fresh data
                    if (networkResponse && (networkResponse.status === 200 || networkResponse.type === 'opaque') && !event.request.url.startsWith('chrome-extension')) {
                        const responseToCache = networkResponse.clone();
                        caches.open(CACHE_NAME).then((cache) => {
                            cache.put(event.request, responseToCache);
                        });
                    }
                    isResolved = true;
                    resolve(networkResponse);
                }
            }).catch(() => {
                // Network completely failed (Offline)
                clearTimeout(timeoutId);
                if (!isResolved) {
                    caches.match(event.request).then((cachedResponse) => {
                        if (cachedResponse) {
                            resolve(cachedResponse);
                        } else {
                            // FALLBACK: If missing, route back to the main app shell instead of crashing to the dino screen
                            if (event.request.mode === 'navigate' || event.request.headers.get('accept').includes('text/html')) {
                                caches.match('./index.html').then(resolve);
                            } else {
                                resolve(new Response('', { status: 503, statusText: 'Service Unavailable' }));
                            }
                        }
                    });
                }
            });
        })
    );
});
