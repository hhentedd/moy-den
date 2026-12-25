'use strict';
/* Работа без интернета. Версия ставится целиком: все файлы скачиваются заново и включаются вместе, при следующем запуске.
   Поэтому старые и новые файлы не смешиваются. При любой правке файлов увеличить VERSION. */
const VERSION = 4, CACHE = 'moy-den-' + VERSION;
const FILES = ['./', 'index.html', 'boot.js', 'themes.css', 'style.css', 'store.js', 'art.js', 'cards.js', 'app.js', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
async function install() {
  const c = await caches.open(CACHE);
  await Promise.all(FILES.map(async f => {
    const r = await fetch(`${f}?v=${VERSION}`, { cache: 'reload' });
    if (!r.ok) throw new Error(f);
    await c.put(f, r);
  }));
  await self.skipWaiting();
}
async function activate() {
  for (const n of await caches.keys()) if (n.startsWith('moy-den-') && n !== CACHE) await caches.delete(n);
  await self.clients.claim();
}
async function answer(req) {
  const c = await caches.open(CACHE), hit = await c.match(req, { ignoreSearch: true });
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok) await c.put(req, r.clone());
  return r;
}
self.addEventListener('install', e => e.waitUntil(install()));
self.addEventListener('activate', e => e.waitUntil(activate()));
self.addEventListener('fetch', e => { if (e.request.method === 'GET' && e.request.url.startsWith(self.registration.scope)) e.respondWith(answer(e.request)); });
