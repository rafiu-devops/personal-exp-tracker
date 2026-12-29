/* Expenza PWA service worker
 * Caches the app shell and static assets so every route opens offline.
 * Live data & mutations are handled by local cache + Firestore offline sync.
 */
const VERSION = "expenza-v12";
const SHELL_CACHE = `${VERSION}-shell`;
const ASSET_CACHE = `${VERSION}-assets`;
const OFFLINE_URL = "/offline";

const PRECACHE = [
  "/",
  "/login",
  "/register",
  "/dashboard",
  "/expenses",
  "/expenses/new",
  "/expenses/detail",
  "/expenses/edit",
  "/groups",
  "/groups/new",
  "/groups/detail",
  "/people",
  "/accounts",
  "/balances",
  "/credits",
  "/credits/new",
  "/owed-to-you",
  "/you-owe",
  "/notifications",
  "/reports",
  "/settings",
  "/offline",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/maskable-192.png",
  "/icons/maskable-512.png",
  "/logo-emblem-white.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL_CACHE);
      // Cache each URL individually so one failing request never aborts the rest.
      await Promise.allSettled(
        PRECACHE.map(async (url) => {
          const response = await fetch(url, { cache: "no-cache" });
          if (response && response.ok) {
            await cache.put(url, response);
          }
        })
      );
      self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => !k.startsWith(VERSION))
          .map((k) => caches.delete(k))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

function isBypassed(url) {
  return (
    url.pathname.startsWith("/_next/webpack-hmr") ||
    url.hostname.includes("firestore") ||
    url.hostname.includes("googleapis") ||
    url.hostname.includes("gstatic") ||
    url.hostname.includes("firebaseinstallations")
  );
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || isBypassed(url)) return;

  // Navigations: network first, fall back to exact cache, ignoreSearch cache,
  // app shell, then offline page.
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const fresh = await fetch(request);
          if (fresh && fresh.ok) {
            const cache = await caches.open(SHELL_CACHE);
            cache.put(request, fresh.clone());
          }
          return fresh;
        } catch {
          const cached =
            (await caches.match(request)) ||
            (await caches.match(request, { ignoreSearch: true })) ||
            (await caches.match("/dashboard")) ||
            (await caches.match("/")) ||
            (await caches.match(OFFLINE_URL));
          return cached || Response.error();
        }
      })()
    );
    return;
  }

  // Static assets & RSC payloads: cache first, then network and store.
  event.respondWith(
    (async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      try {
        const fresh = await fetch(request);
        if (fresh && fresh.status === 200 && (fresh.type === "basic" || fresh.type === "cors")) {
          const cache = await caches.open(ASSET_CACHE);
          cache.put(request, fresh.clone());
        }
        return fresh;
      } catch {
        return Response.error();
      }
    })()
  );
});
