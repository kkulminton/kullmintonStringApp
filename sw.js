// 저장된 화면을 먼저 보여 주고, 인터넷이 되면 뒤에서 새 버전을 받아 다음 실행 때 반영합니다.
const CACHE = 'string-shop-v23';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('string-shop-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request.mode === 'navigate' ? e.request.url : e.request, { cache: 'no-cache' }).then(async r => {
      // 파일이 지워져 404나 다른 페이지(README 등)가 오면 저장해 둔 앱을 덮어쓰지 않음
      const html = e.request.mode === 'navigate' || (r.headers.get('content-type') || '').includes('text/html');
      if (r.ok && (!html || (await r.clone().text()).includes("indexedDB.open('string-shop'"))) await c.put(e.request, r.clone());
      return r;
    });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  }));
});
