// Service worker N.E.X.U.S. (généré par scripts/postbuild.mjs : ne pas éditer dist/sw.js)
//  - coquille de l'application + heroes.json : mis en cache à l'installation
//  - portraits (/api/image) : stale-while-revalidate, 400 entrées au plus
//  - navigation : réseau d'abord, coquille en cache hors ligne
const VERSION = "d10a5532d4";
const PRECACHE = [
    "/",
    "/static/heroes.7bfc8088.json",
    "/static/main.cecc0152.js",
    "/static/style.cdef760a.css",
    "/static/tokens.89527607.css",
    "/manifest.webmanifest",
    "/favicon.svg",
    "/icons/icon-192.png"
];
const SHELL = `nexus-shell-${VERSION}`;
const IMAGES = 'nexus-images-v1';
const RUNTIME = 'nexus-runtime-v1';
const MAX_IMAGES = 400;

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(SHELL)
            .then(cache => cache.addAll(PRECACHE))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then(keys => Promise.all(keys
                .filter(key => key.startsWith('nexus-shell-') && key !== SHELL)
                .map(key => caches.delete(key))))
            .then(() => self.clients.claim())
    );
});

async function trim(cacheName, max) {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    await Promise.all(keys.slice(0, Math.max(0, keys.length - max)).map(key => cache.delete(key)));
}

async function staleWhileRevalidate(event, cacheName, { limit } = {}) {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(event.request);
    const network = fetch(event.request)
        .then(response => {
            // Les polices arrivent en réponses opaques (no-cors) : gardées aussi
            if (response.ok || response.type === 'opaque') {
                cache.put(event.request, response.clone())
                    .then(() => limit && trim(cacheName, limit))
                    .catch(() => {});
            }
            return response;
        })
        .catch(() => cached || Response.error());
    if (cached) {
        event.waitUntil(network.then(() => {}, () => {}));
        return cached;
    }
    return network;
}

async function cacheFirst(request) {
    const cached = await caches.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok) {
        const cache = await caches.open(RUNTIME);
        cache.put(request, response.clone()).catch(() => {});
    }
    return response;
}

async function networkFirst(request, fallbackUrl) {
    try {
        const response = await fetch(request);
        if (response.ok) {
            const cache = await caches.open(RUNTIME);
            cache.put(request, response.clone()).catch(() => {});
        }
        return response;
    } catch {
        return (await caches.match(request)) || (fallbackUrl && await caches.match(fallbackUrl)) || Response.error();
    }
}

self.addEventListener('fetch', (event) => {
    const { request } = event;
    if (request.method !== 'GET') return;
    const url = new URL(request.url);

    if (request.mode === 'navigate') {
        event.respondWith(networkFirst(request, '/'));
        return;
    }

    if (url.origin === self.location.origin) {
        if (url.pathname === '/api/image') {
            event.respondWith(staleWhileRevalidate(event, IMAGES, { limit: MAX_IMAGES }));
        } else if (url.pathname.startsWith('/api/')) {
            event.respondWith(networkFirst(request));
        } else {
            event.respondWith(cacheFirst(request));
        }
        return;
    }

    // Polices Google : servies depuis le cache, rafraîchies en arrière-plan
    if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
        event.respondWith(staleWhileRevalidate(event, RUNTIME));
    }
});
