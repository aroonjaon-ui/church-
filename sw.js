/* Greater Light Mission - offline app shell. Bump CACHE when files change. */
const CACHE = "glm-v5";
const SHELL = [
  "./", "./index.html", "./about.html", "./sermons.html", "./events.html",
  "./register.html", "./app.html", "./admin.html", "./bible.html", "./manifest.webmanifest",
  "./css/styles.css", "./css/theme-purple.css", "./css/motion.css", "./css/admin.css", "./css/bible.css",
  "./js/config.js", "./js/site.js", "./js/pwa.js", "./js/app.js",
  "./js/register.js", "./js/sermons.js", "./js/globe.js", "./js/bible.js",
  "./js/supabase.js", "./js/home.js", "./js/events.js", "./js/admin.js",
  "./data/bible-kjv.json",
  "./images/logo.png", "./images/logo-book.png", "./images/pastor.jpg",
  "./images/pastor-1.jpg", "./images/pastor-2.jpg", "./images/pastor-3.jpg",
  "./images/icon-192.png", "./images/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).then((response) => {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(request, copy));
        return response;
      }).catch(() => caches.match(request).then((hit) => hit || caches.match("./index.html")))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((hit) => {
      const update = fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      }).catch(() => hit);
      return hit || update;
    })
  );
});
