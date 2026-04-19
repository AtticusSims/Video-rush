/*! coi-serviceworker v0.1.7 - MIT licensed - https://github.com/gzuidhof/coi-serviceworker
 * Sets Cross-Origin-Opener-Policy and Cross-Origin-Embedder-Policy headers so
 * SharedArrayBuffer (required by ffmpeg.wasm) is available on static hosts
 * like GitHub Pages where response headers cannot be configured.
 */
/* eslint-disable */
(() => {
  if (typeof window === 'undefined') return;

  const coi = {
    shouldRegister: () => true,
    shouldDeregister: () => false,
    coepCredentialless: () => false,
    doReloadOnRegister: true
  };

  if (!window.crossOriginIsolated && navigator.serviceWorker) {
    navigator.serviceWorker.register(window.document.currentScript.src, { scope: './' })
      .then((registration) => {
        registration.addEventListener('updatefound', () => coi.doReloadOnRegister && window.location.reload());
        if (registration.active && !navigator.serviceWorker.controller) {
          coi.doReloadOnRegister && window.location.reload();
        }
      })
      .catch((e) => console.error('COOP/COEP service worker failed to register:', e));
  }
})();

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.cache === 'only-if-cached' && request.mode !== 'same-origin') return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.status === 0) return response;
        const headers = new Headers(response.headers);
        // `credentialless` (instead of require-corp) lets us load FFmpeg.wasm
        // from a CDN without needing CORP headers on third-party responses.
        headers.set('Cross-Origin-Embedder-Policy', 'credentialless');
        headers.set('Cross-Origin-Opener-Policy', 'same-origin');
        return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
      })
      .catch((e) => console.error(e))
  );
});
