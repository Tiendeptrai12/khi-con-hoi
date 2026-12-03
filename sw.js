importScripts('./offline-assets.js');

const cachePrefix = 'khi-con-hoi-' + encodeURIComponent(self.registration.scope) + '-';
const CACHE_NAME = cachePrefix + self.OFFLINE_VERSION;
const assetPath = new URL('./assets/', self.location.href).pathname;
const APP_SHELL = [
  './index.html',
  ...self.OFFLINE_APP_ASSETS,
  './manifest.webmanifest',
  './favicon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
];

const shellUrls = new Set(APP_SHELL.map(path => new URL(path, self.registration.scope).href));

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(
      APP_SHELL.map(path => new Request(new URL(path, self.registration.scope), { cache: 'reload' }))
    )),
  );
});

self.addEventListener('message', event => {
  if (event.data === 'apply-update') event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const entries = await cache.keys();
      await Promise.all(entries.filter(request => !shellUrls.has(request.url)).map(request => cache.delete(request)));
      const names = await caches.keys();
      const stale = names.filter(name => name !== CACHE_NAME &&
        (name.startsWith(cachePrefix) || /^khi-con-hoi-v\d+$/.test(name)));
      await Promise.all(stale.map(name => caches.delete(name)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const isHtmlNavigation =
    request.mode === 'navigate' ||
    (request.headers.get('accept') || '').includes('text/html') ||
    url.pathname.endsWith('/index.html');

  // Always prefer network for HTML documents so deploys never reference deleted hashed bundles
  if (isHtmlNavigation) {
    event.respondWith(
      fetch(request, { signal: AbortSignal.timeout(3500) })
        .then((response) => {
          if (!response.ok) throw new Error('Navigation unavailable');
          return response;
        })
        .catch(async () => (await (await caches.open(CACHE_NAME)).match('./index.html')) || Response.error()),
    );
    return;
  }

  if (!shellUrls.has(request.url)) return;
  event.respondWith(caches.open(CACHE_NAME).then(async cache =>
    (await cache.match(request, { ignoreVary: url.pathname.startsWith(assetPath) })) || fetch(request)
  ));
});
