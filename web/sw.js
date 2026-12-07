// 딱맞춤 PWA 서비스 워커
// - 같은 사이트의 파일만 다룬다. Supabase, 글꼴, CDN 요청은 건드리지 않고 그대로 인터넷으로 보낸다.
// - 항상 인터넷에서 먼저 받아 최신 화면을 보여 주고, 받은 파일은 저장해 둔다.
// - 인터넷이 끊겼을 때만 저장해 둔 파일을 보여 준다.
// 새 페이지를 만들면 아래 PRECACHE 목록에 추가하고 CACHE 이름의 숫자를 올린다.

const CACHE = 'ttakmatchum-v5';

const PRECACHE = [
  './',
  './index.html',
  './estimate.html',
  './how.html',
  './compare.html',
  './recommend.html',
  './maker.html',
  './css/style.css',
  './js/config.js',
  './js/estimate.js',
  './js/shop.js',
  './js/recommend.js',
  './js/maker.js',
  './js/pwa.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

// Cloudflare는 estimate.html → /estimate 처럼 주소를 넘겨준다(리디렉션).
// 넘겨받은 응답을 그대로 저장하면 오프라인에서 페이지가 열리지 않으므로 깨끗한 응답으로 바꿔 저장한다.
function clean(response) {
  if (!response.redirected) return Promise.resolve(response);
  return response.blob().then(function (body) {
    return new Response(body, { status: response.status, statusText: response.statusText, headers: response.headers });
  });
}

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE)
      .then(function (cache) {
        return Promise.all(PRECACHE.map(function (path) {
          return fetch(path, { cache: 'reload' })
            .then(function (response) {
              if (!response.ok) return; // 한 파일이 없어도 설치는 계속한다
              return clean(response).then(function (res) { return cache.put(path, res); });
            })
            .catch(function () {});
        }));
      })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys
          .filter(function (key) { return key !== CACHE; })
          .map(function (key) { return caches.delete(key); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // Supabase·글꼴·CDN은 그대로 통과

  event.respondWith(
    fetch(request)
      .then(function (response) {
        if (response.ok && !response.redirected) {
          const copy = response.clone();
          caches.open(CACHE).then(function (cache) { cache.put(request, copy); });
        }
        return response;
      })
      .catch(function () {
        const isPage = request.mode === 'navigate';
        return caches.match(request, { ignoreSearch: isPage })
          .then(function (cached) {
            if (cached || !isPage) return cached;
            // /estimate 처럼 .html이 빠진 주소는 estimate.html로 찾아본다
            return caches.match(url.pathname.replace(/\/$/, '/index') + '.html');
          })
          .then(function (cached) {
            if (cached) return cached;
            if (isPage) return caches.match('./index.html');
            return Response.error();
          });
      })
  );
});
