'use strict';
/* Работа без интернета. Версия ставится целиком: все файлы скачиваются заново и включаются вместе, поэтому старые
   и новые файлы не смешиваются. Открытое приложение переходит на неё сразу. При любой правке файлов увеличить VERSION
   здесь и ?v= в index.html: без нового имени Safari берёт прежние файлы из оперативной памяти. */
const VERSION = 5, CACHE = 'moy-den-' + VERSION;
const FILES = ['./', 'index.html', 'boot.js', 'themes.css', 'style.css', 'store.js', 'art.js', 'cards.js', 'app.js', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
/* Без срока годности: иначе при повторном открытии Safari покажет старую страницу из оперативной памяти, не спросив нас */
const plain = async r => new Response(await r.blob(), { headers: { 'Content-Type': r.headers.get('Content-Type') || '', 'Cache-Control': 'no-cache' } });
async function install() {
  const c = await caches.open(CACHE);
  await Promise.all(FILES.map(async f => {
    const r = await fetch(`${f}?v=${VERSION}`, { cache: 'reload' });
    if (!r.ok) throw new Error(f);
    await c.put(f, await plain(r));
  }));
  await self.skipWaiting();
}
async function activate() {
  for (const n of await caches.keys()) if (n.startsWith('moy-den-') && n !== CACHE) await caches.delete(n);
  await self.clients.claim();
  setTimeout(renew);   // не ждём: перезагрузка страницы сама ждёт, пока версия включится
}
/* Страница с пятой версии отвечает и обновляется сама, когда удобно. Те, что старше, молчат, их перезагружаем отсюда */
async function renew() {
  for (const page of await self.clients.matchAll({ type: 'window' })) {
    const { port1, port2 } = new MessageChannel();
    const answered = await new Promise(done => { port1.onmessage = () => done(true); setTimeout(done, 1000, false); page.postMessage('new-version', [port2]); });
    if (!answered) page.navigate(page.url).catch(() => {});
  }
}
async function answer(req) {
  const c = await caches.open(CACHE), hit = await c.match(req, { ignoreSearch: true });
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok) await c.put(req, await plain(r.clone()));
  return r;
}
self.addEventListener('install', e => e.waitUntil(install()));
self.addEventListener('activate', e => e.waitUntil(activate()));
self.addEventListener('fetch', e => { if (e.request.method === 'GET' && e.request.url.startsWith(self.registration.scope)) e.respondWith(answer(e.request)); });
