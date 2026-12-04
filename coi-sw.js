/* =========================================================
   Cross-Origin-Isolated Service Worker (coi-sw.js)
   SharedArrayBuffer と外部CDN（Firebase・Google Fonts等）の両立
   ========================================================= */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.cache === 'only-if-cached' && r.mode !== 'same-origin') return;

  e.respondWith(
    fetch(r)
      .then(res => {
        if (res.status === 0) return res;

        const h = new Headers(res.headers);
        
        // クロスオリジン分離に必要なヘッダーを付与
        // ※もし外部CDN（Firebase等）でCORSエラーが出る場合は 'credentialless' への変更も検討してください
        h.set('Cross-Origin-Embedder-Policy', 'require-corp');
        h.set('Cross-Origin-Opener-Policy', 'same-origin');

        return new Response(res.body, {
          status: res.status,
          statusText: res.statusText,
          headers: h
        });
      })
      .catch(err => {
        console.error('COI Service Worker fetch error:', err);
        return Response.error();
      })
  );
});
