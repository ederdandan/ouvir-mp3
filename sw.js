const CACHE = "ouvir-mp3-v0.10";
const FILES = ["./", "index.html", "manifest.json", "assets/icon-192.png", "assets/icon-512.png", "whisper-worker.js", "stems-worker.js", "soundtouch-processor.js"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== "ouvir-mp3-modelos-v1").map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
// Cabeçalhos de isolamento: liberam vários núcleos (SharedArrayBuffer) pros
// modelos rodarem em paralelo no GitHub Pages, que não manda esses cabeçalhos.
function withCOI(response) {
  if (!response || response.status === 0 || response.type === "opaque") return response;
  const headers = new Headers(response.headers);
  headers.set("Cross-Origin-Opener-Policy", "same-origin");
  headers.set("Cross-Origin-Embedder-Policy", "credentialless");
  headers.set("Cross-Origin-Resource-Policy", "cross-origin");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  if (e.request.mode === "navigate") {
    e.respondWith(
      fetch(e.request)
        .then(withCOI)
        .catch(() => caches.match("index.html").then(withCOI))
    );
    return;
  }
  e.respondWith(
    caches.match(e.request).then(hit => hit ? withCOI(hit) : fetch(e.request).then(withCOI))
  );
});
