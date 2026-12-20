// ==========================================
// SOLLO ERP - SMART OFFLINE ENGINE (v6.5 Auto-Fresh)
// ==========================================
const CACHE_NAME = 'sollo-erp-v7-65';
const CDN_CACHE_NAME = 'sollo-erp-cdn-v3';
const LOCAL_APP_ASSETS = [
    './',
    './index.html',
    './style.css',
    './app.js',
    './ui.js',
    './db.js',
    './utils.js',
    './cloud.js',
    './state.js',
    './components.js',
    './icon-192.png',
    './icon-512.png',
    './manifest.json'
];
const EXTERNAL_ASSETS = [
    'https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0&display=swap',
    'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap',
    'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/flatpickr/4.6.13/flatpickr.min.css',
    'https://cdnjs.cloudflare.com/ajax/libs/flatpickr/4.6.13/flatpickr.min.js',
    'https://cdn.jsdelivr.net/npm/chart.js@4.4.7/dist/chart.umd.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.2.7/pdfmake.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.2.7/vfs_fonts.js',
    'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js',
    'https://cdn.jsdelivr.net/npm/html-to-pdfmake@2.5.0/browser.js',
    'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js'
];
self.addEventListener('install', (event) => {
    event.waitUntil((async () => {
        const appCache = await caches.open(CACHE_NAME);
        await Promise.all(LOCAL_APP_ASSETS.map(url => appCache.add(new Request(url, { cache: 'reload' }))));
        const cdnCache = await caches.open(CDN_CACHE_NAME);
        await Promise.all(EXTERNAL_ASSETS.map(async (url) => {
            const existing = await cdnCache.match(url, { ignoreSearch: !url.includes('fonts.googleapis.com') });
            if (existing) return;
            try {
                const res = await fetch(new Request(url, { cache: 'reload' }));
                if (res && (res.ok || res.type === 'opaque')) await cdnCache.put(url, res);
            } catch (err) {
                console.warn(`Failed to precache external: ${url}`, err);
            }
        }));
    })());
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    if (cacheName !== CACHE_NAME && cacheName !== CDN_CACHE_NAME) {
                        console.log('SW: Purging old zombie cache -', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        }).then(() => self.clients.claim())
    );
});

const fetchWithTimeout = (request, timeout = 1500, fetchOptions = {}) => {
    return new Promise((resolve, reject) => {
        const controller = new AbortController();
        const timer = setTimeout(() => {
            controller.abort();
            reject(new Error('Network Timeout'));
        }, timeout);
        fetch(request, { ...fetchOptions, signal: controller.signal }).then(res => {
            clearTimeout(timer);
            resolve(res);
        }).catch(err => {
            clearTimeout(timer);
            reject(err);
        });
    });
};

self.addEventListener('fetch', (event) => {
    const url = event.request.url;

    if (url.includes('apis.google.com') || url.includes('accounts.google.com') || (url.includes('googleapis.com') && !url.includes('fonts.googleapis.com')) || (url.includes('gstatic.com') && !url.includes('fonts.gstatic.com'))) {
        return;
    }

    // 2. Skip non-GET and non-HTTP(S) requests

    if (event.request.method !== 'GET') return;
    if (url.startsWith('blob:') || url.startsWith('data:')) return;
    if (url.includes('api.postalpincode.in') || url.includes('nominatim.openstreetmap.org') || url.includes('api.zippopotam.us') || url.includes('api.mastersindia.co')) return;

    const urlObj = new URL(url);
    const isLocalAsset = urlObj.origin === self.location.origin;
    const isAppIdentityAsset = isLocalAsset && (
        urlObj.pathname.endsWith('icon-192.png') ||
        urlObj.pathname.endsWith('icon-512.png') ||
        urlObj.pathname.endsWith('manifest.json')
    );

    if (isAppIdentityAsset) {
        event.respondWith(
            caches.open(CACHE_NAME).then((cache) => {
                return cache.match(event.request, { ignoreSearch: true }).then((cachedResponse) => {
                    const networkFetch = fetch(event.request).then((networkResponse) => {
                        if (networkResponse && networkResponse.status === 200) {
                            const copy = networkResponse.clone();
                            cache.put(event.request, copy).catch(() => {});
                        }
                        return networkResponse;
                    }).catch(() => cachedResponse || new Response('', { status: 408, statusText: 'Offline' }));
                    return cachedResponse || networkFetch;
                });
            })
        );
        return;
    }
    if (event.request.mode === 'navigate' || isLocalAsset) {
        event.respondWith(
            caches.open(CACHE_NAME).then((cache) => {
                return cache.match(event.request, { ignoreSearch: true }).then((cachedResponse) => {
                    if (cachedResponse) return cachedResponse;
                    if (event.request.mode === 'navigate') {
                        return cache.match('./index.html').then((indexRes) => {
                            if (indexRes) return indexRes;
                            return fetchWithTimeout(event.request, 5000, { cache: 'no-cache' }).then((netRes) => {
                                if (netRes && netRes.status === 200) {
                                    const copy = netRes.clone();
                                    return cache.put(event.request, copy).catch(() => {}).then(() => netRes);
                                }
                                return netRes;
                            }).catch(() => new Response('', { status: 408, statusText: 'Offline' }));
                        });
                    }
                    return fetchWithTimeout(event.request, 5000, { cache: 'no-cache' }).then((netRes) => {
                        if (netRes && netRes.status === 200) {
                            const copy = netRes.clone();
                            return cache.put(event.request, copy).catch(() => {}).then(() => netRes);
                        }
                        return netRes;
                    }).catch(() => new Response('', { status: 408, statusText: 'Offline' }));
                });
            })
        );
        return;
    }
    const shouldIgnoreSearch = !url.includes('fonts.googleapis.com');
    event.respondWith(
        caches.open(CDN_CACHE_NAME).then((cache) => {
            return cache.match(event.request, { ignoreSearch: shouldIgnoreSearch }).then((cachedResponse) => {
                if (cachedResponse) return cachedResponse;
                return fetchWithTimeout(event.request, 8000).then((networkResponse) => {
                    if (networkResponse && (networkResponse.status === 200 || networkResponse.type === 'opaque')) {
                        const copy = networkResponse.clone();
                        cache.put(event.request, copy).catch(() => {});
                    }
                    return networkResponse;
                }).catch(() => {
                    return new Response('', { status: 408, statusText: 'Offline' });
                });
            });
        })
    );
});

self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
});

self.addEventListener('sync', (event) => {
    if (event.tag === 'sollo-auto-backup') {
        event.waitUntil(
            self.clients.matchAll({ type: 'window' }).then(clients => {
                clients.forEach(client => client.postMessage({ type: 'TRIGGER_BACKGROUND_BACKUP' }));
            })
        );
    }
});