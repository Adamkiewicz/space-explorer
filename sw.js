/* Space Explorer offline cache. Caches the game files on first visit so it works offline afterwards. */
const CACHE = "space-explorer-v5";
const FILES = ["./", "./index.html", "./apple-touch-icon.png", "./icon-512.png", "./manifest.webmanifest"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if(req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  // recorded voice clips never change (the file name comes from the words), so use the saved copy first
  // and download it only once. Each clip is saved the first time it plays, so lines that were heard work offline.
  if(/\/voice\/[^/]+\.mp3$/.test(new URL(req.url).pathname)){
    e.respondWith(
      caches.match(req, {ignoreSearch: true}).then(hit => hit || fetch(req).then(res => {
        if(res && res.ok){ const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      }))
    );
    return;
  }
  // network first, so updates arrive when online; fall back to the cache when offline
  e.respondWith(
    fetch(req, {cache: "no-cache"}).then(res => {
      if(res && res.ok){ const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, {ignoreSearch: true}).then(r => r || (req.mode === "navigate" ? caches.match("./index.html") : undefined)))
  );
});
