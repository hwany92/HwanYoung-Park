/* ==========================================================================
   엄마표학습지 — sw.js (경량 서비스워커 · PWA 오프라인 기본 열기)
   - 앱 쉘(HTML·CSS·JS·manifest·아이콘)을 미리 캐시한다.
   - 네트워크 우선: 온라인이면 항상 최신을 받고, 받은 응답을 캐시에 덮어쓴다.
   - data/materials.json 은 항상 네트워크에서 최신을 먼저 받는다(no-store).
   - 오프라인일 때만 캐시로 폴백한다(버전 쿼리 ?v= 는 ignoreSearch 로 매칭).
   - PDF는 용량이 커서 캐시하지 않는다.
   ========================================================================== */
const CACHE = 'momstudy-shell-v2';
const SHELL = [
  './',
  './index.html',
  './css/style.css',
  './js/progress.js',
  './js/app.js',
  './js/pwa.js',
  './data/materials.json',
  './manifest.webmanifest',
  './assets/favicon.svg',
  './assets/favicon.png',
  './assets/icons/icon-180.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function networkFirst(request, fallbackUrl) {
  const cache = await caches.open(CACHE);
  const isData = request.url.includes('/data/materials.json');
  try {
    const response = await fetch(request, isData ? { cache: 'no-store' } : undefined);
    if (response && response.ok && response.type === 'basic' && !/\.pdf$/i.test(new URL(request.url).pathname)) {
      cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  } catch (err) {
    const hit = (await cache.match(request, { ignoreSearch: true }))
      || (fallbackUrl ? await cache.match(fallbackUrl, { ignoreSearch: true }) : undefined);
    if (hit) return hit;
    throw err;
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;      // 외부 CDN·방문자 카운터는 그대로 통과
  if (/\.pdf$/i.test(url.pathname)) return;             // PDF 원본은 캐시하지 않음

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, './index.html'));
    return;
  }
  event.respondWith(networkFirst(request));
});
