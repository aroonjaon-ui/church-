/* Greater Light Mission - offline app shell. Bump CACHE when files change. */
const CACHE = "glm-v7";
const SHELL = [
  "./", "./index.html", "./about.html", "./sermons.html", "./events.html",
  "./register.html", "./app.html", "./admin.html", "./bible.html", "./manifest.webmanifest?v=7",
  "./css/styles.css?v=7", "./css/theme-purple.css?v=7", "./css/motion.css?v=7", "./css/admin.css?v=7", "./css/bible.css?v=7",
  "./js/config.js?v=7", "./js/site.js?v=7", "./js/pwa.js?v=7", "./js/app.js?v=7",
  "./js/register.js?v=7", "./js/sermons.js?v=7", "./js/globe.js?v=7", "./js/bible.js?v=7",
  "./js/supabase.js?v=7", "./js/home.js?v=7", "./js/events.js?v=7", "./js/admin.js?v=7",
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
