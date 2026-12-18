/*
 * Prompteur Web — service worker 3.3.1
 * Cache strictement limité à cette application et à son dossier de publication.
 */
const CACHE_PREFIX = "prompteur-web-";
const CACHE_NAME = `${CACHE_PREFIX}3.3.1`;
const APP_FILES = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "aide.html",
  "test-pedale.html",
  "icon-180.png",
  "icon-192.png",
  "icon-512.png"
];

const APP_SCOPE = self.registration.scope;
const APP_SHELL_URL = new URL("index.html", APP_SCOPE).href;

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_FILES.map(file => new URL(file, APP_SCOPE).href)))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(names => Promise.all(
        names
          .filter(name => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
          .map(name => caches.delete(name))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const requestURL = new URL(request.url);
  // Ne jamais intercepter les ressources externes ni celles d'une autre application.
  if (requestURL.origin !== self.location.origin || !requestURL.href.startsWith(APP_SCOPE)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);

    try {
      const response = await fetch(request);
      // Ne mettre en cache que les réponses valides de même origine.
      if (response.ok && (response.type === "basic" || response.type === "default")) {
        await cache.put(request, response.clone()).catch(() => {});
      }
      return response;
    } catch (error) {
      const cachedResponse = await cache.match(request);
      if (cachedResponse) return cachedResponse;

      // La page d'accueil ne sert de secours qu'aux navigations, jamais aux images/scripts.
      if (request.mode === "navigate") {
        const appShell = await cache.match(APP_SHELL_URL);
        if (appShell) return appShell;
      }

      return new Response("Cette ressource n'est pas disponible hors connexion.", {
        status: 503,
        statusText: "Service Unavailable",
        headers: { "Content-Type": "text/plain; charset=utf-8" }
      });
    }
  })());
});
