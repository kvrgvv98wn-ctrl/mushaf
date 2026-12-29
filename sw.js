const CACHE = "mushaf-v14";
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(["./index.html", "./manifest.webmanifest"].map(u=>c.add(u)))));
  self.skipWaiting();
});
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  // Only handle our own files; APIs/audio/geocoding go straight to network.
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request).then(r => {
      // Never cache version.json (update check must see the live
      // file, and its ?t= URLs would pile up in the cache) or the APK.
      const skip = url.pathname.endsWith("version.json")
        || url.pathname.endsWith(".apk");
      if (r.ok && !skip) { const copy = r.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {}); }
      return r;
    }).catch(() => caches.match(e.request)
      .then(m => m || (e.request.mode === "navigate"
        ? caches.match("./index.html") : m)))
  );
});
