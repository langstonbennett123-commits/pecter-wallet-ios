const CACHE = 'specter-sim-v13';
const ASSETS = [
 './',
 './index.html',
 './app.html',
 './manifest.json',
 './icons/specter.svg',
 './css/base.css?v=9',
 './css/views.css?v=8',
 './css/overlays.css?v=8',
 './css/auth.css?v=8',
 './js/icons.js',
 './js/charts.js',
 './js/store.js',
 './js/market.js',
 './js/auth.js',
 './js/core.js',
 './js/views.js',
 './js/views-auth.js',
 './js/views-settings.js',
 './js/overlays.js',
 './js/actions.js',
 './js/app.js'
];

self.addEventListener('install', (event) => {
 event.waitUntil(
 caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
 );
});

self.addEventListener('activate', (event) => {
 event.waitUntil(
 caches.keys().then((keys) =>
 Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
 ).then(() => self.clients.claim())
 );
});

self.addEventListener('fetch', (event) => {
 if (event.request.method !== 'GET') return;
 event.respondWith(
 caches.match(event.request).then((cached) => {
 if (cached) return cached;
 return fetch(event.request).then((response) => {
 if (response && response.status === 200 && response.type === 'basic') {
 const copy = response.clone();
 caches.open(CACHE).then((cache) => cache.put(event.request, copy));
 }
 return response;
 }).catch(() => caches.match('./index.html'));
 })
 );
});
