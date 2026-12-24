const CACHE_NAME = 'caseclosed-shell-v22';
const APP_SHELL = [
  './index.html',
  './css/game.css',
  './css/intro.css',
  './css/arcade.css',
  './menu.css',
  './css/play.css',
  './js/locale.js',
  './js/core.js',
  './js/music.js',
  './js/words.js',
  './js/offline.js',
  './js/online.js',
  './js/arcade.js',
  './js/arcade-art.js',
  './js/progress.js',
  './js/reconnect.js',
  './skyline.js',
  './title.svg',
  './site.webmanifest',
  './apple-touch-icon.png',
  './icon-192.png',
  './icon-512.png',
  './vendor/nes.min.css',
  './vendor/peerjs.min.js',
  './fonts/vt323.css',
  './fonts/pxiKyp0ihIEF2isQFJXGdg.woff2',
  './fonts/pxiKyp0ihIEF2isRFJXGdg.woff2',
  './fonts/pxiKyp0ihIEF2isfFJU.woff2',
  './js/english-words.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL.map(url => new Request(url, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE_NAME && k.startsWith('caseclosed-')).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  if (req.mode === 'navigate') {
    const root = new URL('./', self.location).pathname;
    if (url.pathname !== root && url.pathname !== root + 'index.html') return;
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        if (fresh.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put('./index.html', fresh.clone()).catch(() => {});
        }
        return fresh;
      } catch (e) {
        const cached = await caches.match('./index.html', { cacheName: CACHE_NAME });
        return cached || Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(req, { cacheName: CACHE_NAME, ignoreSearch: true });
    if (cached) return cached;
    return fetch(req);
  })());
});
