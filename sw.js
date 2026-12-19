/* FalGir (c) 2026 FalGir contributors. AGPL-3.0-only with section 7(b) attribution. See LICENSE, NOTICE and LICENSE-MIT. */
/* FalGir service worker: the app, the poems and the fonts work offline after the first visit.
   Recitations (audio/) are streamed from the network and never cached: together they are about 80 MB. */
const CACHE = 'falgir-1.0.0-release';
const SHELL = [
  './',
  'index.html',
  'assets/css/main.css?v=1.0.0-release',
  'assets/js/app.js?v=1.0.0-release',
  'data/divan.js?v=1.0.0-final',
  'assets/fonts/Vazirmatn-Regular.woff2',
  'assets/fonts/Vazirmatn-Bold.woff2',
  'assets/fonts/IranNastaliq-title.woff2',
  'assets/fonts/IranNastaliq.woff2',
  'assets/img/hafez-cover.jpg',
  'assets/img/paper.jpg',
  'assets/img/icon.svg',
  'assets/sound/pages.m4a',
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(SHELL);
    // Keep the text readable offline even if the optional face fails to load.
    await cache.add('assets/fonts/Potk.woff2').catch(() => {});
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/audio/')) return;

  // Pages: network first, so a new version shows at once; the cached copy when offline.
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(async () => (await caches.match(request, {ignoreSearch: true})) || caches.match('index.html')));
    return;
  }
  // Everything else: from the cache, refreshed in the background.
  // The refresh is kept alive with waitUntil, so it is stored even after the page got its answer.
  // An HTML answer to a non-page request (a proxy or captive-portal page) is never stored.
  const refresh = (async () => {
    const cache = await caches.open(CACHE);
    const response = await fetch(request);
    const type = response.headers.get('content-type') || '';
    if (response.ok && response.type === 'basic' && !type.includes('text/html')) await cache.put(request, response.clone());
    return response;
  })();
  event.waitUntil(refresh.catch(() => {}));
  event.respondWith((async () => (await caches.match(request)) || refresh)());
});
