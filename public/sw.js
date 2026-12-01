// Naam Jap service worker: offline app shell and cached static assets.
// Jap data is stored in IndexedDB by the app itself; this worker only caches code, pages and assets.
const VERSION = "naamjap-v1";
const PRECACHE = [
  "/",
  "/jap",
  "/mala",
  "/mantras",
  "/history",
  "/progress",
  "/goals",
  "/settings",
  "/profile",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/icons/apple-touch-icon.png",
  "/fonts/cormorant-garamond-latin-600.woff2",
  "/fonts/noto-sans-devanagari-devanagari-400.woff2",
  "/fonts/noto-sans-devanagari-latin-400.woff2",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(VERSION).then((cache) =>
      // Add each URL separately so one failed route does not block installation.
      Promise.all(PRECACHE.map((url) => cache.add(url).catch(() => undefined))),
    ),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

function isStaticAsset(url) {
  return url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/fonts/") || url.pathname.startsWith("/icons/");
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Supabase and other cross-origin calls go straight to the network.

  // Client-side navigation payloads (RSC) are not cached; the shell pages are.
  if (req.headers.get("RSC") === "1") return;

  if (req.mode === "navigate") {
    // Network first so updates appear quickly; fall back to the cached page when offline.
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match("/"))),
    );
    return;
  }

  if (isStaticAsset(url)) {
    // Hashed build assets never change, so cache-first is safe.
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) caches.open(VERSION).then((c) => c.put(req, res.clone()));
            return res;
          }),
      ),
    );
    return;
  }

  // Everything else: serve cached copy immediately and refresh it in the background.
  event.respondWith(
    caches.match(req).then((hit) => {
      const network = fetch(req)
        .then((res) => {
          if (res.ok) caches.open(VERSION).then((c) => c.put(req, res.clone()));
          return res;
        })
        .catch(() => hit);
      return hit || network;
    }),
  );
});
