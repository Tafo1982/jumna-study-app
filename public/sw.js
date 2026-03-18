/* eslint-disable no-restricted-globals */

// Bump this value when you want to force clients to refresh caches after a new deploy.
const CACHE_VERSION = "2026-03-18-v3-ios-startup";
const STATIC_CACHE = `studymate-static-${CACHE_VERSION}`;
const PAGES_CACHE = `studymate-pages-${CACHE_VERSION}`;

const OFFLINE_FALLBACK_URL = "/offline.html";
const MANIFEST_URL = "/manifest.webmanifest";
const ICONS = [
  "/icons/icon-16.png",
  "/icons/icon-32.png",
  "/icons/icon-72.png",
  "/icons/icon-96.png",
  "/icons/icon-128.png",
  "/icons/icon-144.png",
  "/icons/icon-152.png",
  "/icons/icon-167.png",
  "/icons/icon-180.png",
  "/icons/icon-192.png",
  "/icons/icon-256.png",
  "/icons/icon-384.png",
  "/icons/icon-512.png"
];

const STARTUP_IMAGES = [
  "/icons/startup-640x1136.png",
  "/icons/startup-750x1334.png",
  "/icons/startup-1125x2436.png",
  "/icons/startup-828x1792.png",
  "/icons/startup-1170x2532.png"
];

const STATIC_ASSETS = ["/", OFFLINE_FALLBACK_URL, MANIFEST_URL, ...ICONS, ...STARTUP_IMAGES];

function isApiRequest(url) {
  return url.pathname.startsWith("/api/");
}

function isNavigationRequest(request) {
  // mode="navigate" is what browsers set for top-level navigations.
  return request.mode === "navigate";
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(STATIC_ASSETS))
      .catch(() => {})
      .finally(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    Promise.all([
      deleteOldCaches("studymate-static-", STATIC_CACHE),
      deleteOldCaches("studymate-pages-", PAGES_CACHE),
    ]).then(() => self.clients.claim())
  );
});

async function deleteOldCaches(prefix, currentCache) {
  const keys = await caches.keys();
  await Promise.all(
    keys
      .filter((k) => k.startsWith(prefix) && k !== currentCache)
      .map((k) => caches.delete(k))
  );
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (isApiRequest(url)) return; // Never cache API calls.

  if (isNavigationRequest(request)) {
    event.respondWith(handleNavigation(event.request));
    return;
  }

  if (request.destination === "image" || request.destination === "script" || request.destination === "style" || request.destination === "font") {
    event.respondWith(cacheFirst(event.request));
    return;
  }

  // For everything else (HTML fragments, json, etc.), use stale-while-revalidate.
  event.respondWith(staleWhileRevalidate(event.request));
});

async function handleNavigation(request) {
  const cache = await caches.open(PAGES_CACHE);

  try {
    const response = await fetch(request);
    // Cache the latest successful navigation so it can be revisited offline.
    cache.put(request, response.clone()).catch(() => {});
    return response;
  } catch {
    const cached = await cache.match(request);
    if (cached) return cached;
    const offline = await caches.open(STATIC_CACHE).then((c) => c.match(OFFLINE_FALLBACK_URL));
    return offline || new Response("Offline", { status: 503, headers: { "Content-Type": "text/plain" } });
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(STATIC_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    cache.put(request, response.clone()).catch(() => {});
    return response;
  } catch {
    return cached || new Response("", { status: 504 });
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(STATIC_CACHE);
  const cached = await cache.match(request);
  const fetchPromise = fetch(request)
    .then((response) => {
      cache.put(request, response.clone()).catch(() => {});
      return response;
    })
    .catch(() => cached || Promise.resolve(new Response("", { status: 504 })));

  return cached || fetchPromise;
}

