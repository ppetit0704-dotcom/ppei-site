// Service worker : permet d'utiliser le Prompteur hors connexion après une première visite.
const V = "prompteur-web-v1";
const FICHIERS = ["./", "index.html", "manifest.webmanifest", "aide.html", "icon-180.png", "icon-192.png", "icon-512.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Réseau d'abord (les mises à jour arrivent seules), cache en secours hors connexion.
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith(fetch(e.request).then(r => {
    const copie = r.clone();
    caches.open(V).then(c => c.put(e.request, copie)).catch(() => {});
    return r;
  }).catch(() => caches.match(e.request).then(r => r || caches.match("index.html"))));
});
