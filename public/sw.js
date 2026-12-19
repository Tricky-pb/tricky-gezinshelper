// Service worker: toont offline.html als een pagina zonder internet geopend wordt.
// Bewaart bewust geen pagina's of gegevens van het gezin: die zouden ongemerkt verouderen.
// Verhoog de versie als offline.html verandert.
const CACHE = "gezinshelper-1";
const OFFLINE = "/offline.html";

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.add(new Request(OFFLINE, { cache: "reload" })))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    (async () => {
      for (const naam of await caches.keys()) if (naam !== CACHE) await caches.delete(naam);
      await self.registration.navigationPreload?.enable();
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (e) => {
  if (e.request.mode !== "navigate") return;
  e.respondWith(
    (async () => {
      try {
        return (await e.preloadResponse) ?? (await fetch(e.request));
      } catch (fout) {
        const pagina = await caches.match(OFFLINE);
        if (pagina) return pagina;
        throw fout;
      }
    })(),
  );
});
