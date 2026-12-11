// Keeps Adina's Elevator on the device so it opens with no internet.
// Online: fetch the newest copy (and save it). Offline or slow signal: use the saved copy.
const CACHE = "adina-elevator-v1";
const FILES = ["./", "index.html", "icon.png", "manifest.webmanifest"];
const TIMEOUT_MS = 3500;

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = () => cache.match(req, { ignoreSearch: true })
      .then(r => r || (req.mode === "navigate" ? cache.match("index.html") : undefined));
    try {
      const res = await Promise.race([
        fetch(req),
        new Promise((_, no) => setTimeout(() => no(new Error("slow")), TIMEOUT_MS))
      ]);
      if (res && res.ok) cache.put(req, res.clone());
      return res;
    } catch (err) {
      const r = await saved();
      if (r) return r;
      throw err;
    }
  })());
});
