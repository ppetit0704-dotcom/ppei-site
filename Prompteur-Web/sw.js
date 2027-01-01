/*
 * Prompteur Web — service worker 5.0.3
 * Cache limité aux ressources de cette application et à son dossier de publication.
 */
/*
 * RÔLE
 *   Permettre au Prompteur de fonctionner sans connexion (répétition, scène).
 *
 * STRATÉGIE « réseau d'abord »
 *   En ligne : le fichier est demandé au serveur, puis une copie est gardée.
 *   Hors ligne : la dernière copie gardée est servie.
 *
 * À FAIRE À CHAQUE NOUVELLE VERSION
 *   Changer le numéro dans l'en-tête ci-dessus et dans CACHE_NAME.
 *   Les caches des anciennes versions sont alors supprimés (voir « activate »).
 */

// Préfixe propre au Prompteur : il évite d'effacer les caches des autres
// applications publiées sur le même domaine github.io.
const CACHE_PREFIX = "prompteur-web-";
const CACHE_NAME = `${CACHE_PREFIX}5.0.3`;
// Fichiers enregistrés dès l'installation. Tout nouveau fichier nécessaire hors
// ligne doit être ajouté ici. Attention : si UN SEUL fichier de la liste est
// introuvable, toute l'installation échoue.
const APP_FILES = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "aide.html",
  "test-pedale.html",
  "sauvegardes.html",
  "historique.html",
  "icon-180.png",
  "icon-192.png",
  "icon-512.png"
];

// Adresse du dossier de publication, et page de secours hors connexion.
const APP_SCOPE = self.registration.scope;
const APP_SHELL_URL = new URL("index.html", APP_SCOPE).href;

// Installation : met tous les fichiers en cache, puis prend la relève
// sans attendre la fermeture des onglets ouverts (skipWaiting).
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_FILES.map(file => new URL(file, APP_SCOPE).href)))
      .then(() => self.skipWaiting())
  );
});

// Activation : supprime les anciens caches du Prompteur, puis prend le
// contrôle des pages déjà ouvertes.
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

// Chaque requête de la page passe par ici. On ignore tout ce qui n'est pas une
// lecture (GET) d'un fichier de ce dossier : le navigateur s'en charge seul.
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const requestURL = new URL(request.url);
  if (requestURL.origin !== self.location.origin || !requestURL.href.startsWith(APP_SCOPE)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    // 1. Réseau : on sert la réponse et on rafraîchit la copie en cache.
    //    Un échec d'écriture dans le cache est volontairement ignoré.
    try {
      const response = await fetch(request);
      if (response.ok && (response.type === "basic" || response.type === "default")) {
        await cache.put(request, response.clone()).catch(() => {});
      }
      return response;
    // 2. Pas de réseau : copie en cache ; à défaut, la page principale pour
    //    une navigation ; sinon un message d'erreur (503).
    } catch (error) {
      const cachedResponse = await cache.match(request);
      if (cachedResponse) return cachedResponse;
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
