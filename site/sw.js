// Service worker: only shows offline.html when a page can't load because there is no
// connection. It does not cache the site's pages or content, so visitors always get
// the latest version when online. The offline page's own files are refreshed whenever
// they load; bump VERSION if you add or rename one of them.
const VERSION = 'offline-v1';
const FILES = [
  'offline.html',
  'assets/css/style.css',
  'assets/js/theme-init.js',
  'assets/js/offline.js',
  'assets/img/icons.svg',
  'assets/img/favicon.svg',
  'assets/fonts/work-sans-400.woff2',
  'assets/fonts/work-sans-800.woff2',
  'assets/fonts/bangers-400.woff2',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (new URL(req.url).pathname.startsWith('/admin')) return; // never touch the CMS
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).catch(() => caches.match('offline.html')));
    return;
  }
  // Everything else: straight from the network. The files the offline page needs are
  // refreshed in the cache whenever they load, and used from there only when offline.
  const path = new URL(req.url).pathname.replace(/^\//, '');
  if (!FILES.includes(path)) return;
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          event.waitUntil(caches.open(VERSION).then((cache) => cache.put(path, copy)));
        }
        return res;
      })
      .catch(() => caches.match(path).then((r) => r ?? Response.error())),
  );
});
