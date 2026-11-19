// PWA 등록 — 웹 사이트(https 주소)에서만 서비스 워커를 켠다.
// 안드로이드 앱(APK) 안과, HTML 파일을 더블클릭해 연 화면(file://)에서는 켜지 않는다.

(function () {
  if (!('serviceWorker' in navigator)) return;

  const isAndroidApp = location.hostname === 'appassets.androidplatform.net';
  const isWebSite = location.protocol === 'https:' || location.hostname === 'localhost';
  if (isAndroidApp || !isWebSite) return;

  window.addEventListener('load', function () {
    navigator.serviceWorker.register('sw.js').catch(function () {
      // 등록에 실패해도 사이트는 그대로 쓸 수 있으므로 화면에 알리지 않는다.
    });
  });
})();
