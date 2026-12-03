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
const SHELL_URLS = new Set(APP_SHELL.map((path) => new URL(path, self.registration.scope).href));
const NAVIGATION_TIMEOUT_MS = 4000;

function fetchWithTimeout(request, timeoutMs) {
  if (typeof AbortController === 'undefined') {
    return fetch(request);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(request, { signal: controller.signal }).finally(() => clearTimeout(timer));
}

async function getCachedShellFallback() {
  const cache = await caches.open(CACHE_NAME);
  return (await cache.match('./index.html')) || Response.error();
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        cache.addAll(
          APP_SHELL.map((path) => new Request(new URL(path, self.registration.scope), { cache: 'reload' })),
        ),
      ),
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'apply-update') event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      const stale = names.filter(
        (name) =>
          name !== CACHE_NAME &&
          (name.startsWith(cachePrefix) || /^khi-con-hoi-v\d+$/.test(name)),
      );
      await Promise.all(stale.map((name) => caches.delete(name)));
      const cache = await caches.open(CACHE_NAME);
      const cachedRequests = await cache.keys();
      await Promise.all(
        cachedRequests
          .filter((req) => !SHELL_URLS.has(req.url))
          .map((req) => cache.delete(req)),
      );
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
      fetchWithTimeout(request, NAVIGATION_TIMEOUT_MS)
        .then((response) => {
          if (!response || !response.ok) {
            throw new Error('Navigation response unavailable');
          }
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy)).catch(() => {});
          return response;
        })
        .catch(() => getCachedShellFallback()),
    );
    return;
  }

  if (!SHELL_URLS.has(request.url)) return;
  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(request, { ignoreVary: url.pathname.startsWith(assetPath) });
      if (cached) return cached;
      return fetch(request).catch(() => Response.error());
    }),
  );
});
