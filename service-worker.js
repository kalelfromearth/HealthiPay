const CACHE_NAME = "myhealthipay-v13";

/** Lists every app-shell file that must be available offline. */
function getShellFiles() {
  return [
    "./",
    "./index.html",
    "./style.css",
    "./manifest.json",
    "./template.js",
    "./firebase.js",
    "./script.js",
    "./fedtchLogik.js",
    "./render.js",
    "./edit.js",
    "./localstorage.js",
    "./pwa.js",
    "./status.js",
    "./scanner.js",
    "./qrphoto.js",
    "./duplicates.js",
    "./backup.js",
    "./assets/vendor/jsQR.js",
    "./assets/image/iconheader.png",
    "./assets/image/icon-192.png",
    "./assets/image/icon-512.png"
  ];
}

/**
 * Caches the app shell under the current cache version.
 * Bypasses the browser's HTTP cache so updated files are really fetched fresh.
 * @returns {Promise<void>}
 */
async function cacheShell() {
  const cache = await caches.open(CACHE_NAME);
  const requests = getShellFiles().map((url) => new Request(url, { cache: "reload" }));
  await cache.addAll(requests);
}

/** Removes caches from previous app versions. */
async function clearOldCaches() {
  const keys = await caches.keys();
  const stale = keys.filter((key) => key !== CACHE_NAME);
  await Promise.all(stale.map((key) => caches.delete(key)));
}

/** Checks whether a request targets this app's own origin. */
function isSameOrigin(request) {
  return new URL(request.url).origin === self.location.origin;
}

/** Serves same-origin requests cache-first, falling back to the network. */
async function handleFetch(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  return fetch(request);
}

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(cacheShell());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(clearOldCaches());
});

self.addEventListener("fetch", (event) => {
  if (!isSameOrigin(event.request)) return;
  event.respondWith(handleFetch(event.request));
});
