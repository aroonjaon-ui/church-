/* Greater Light Mission - offline app shell. Bump CACHE when files change. */
const CACHE = "glm-v11";
const SHELL = [
  "./", "./index.html", "./about.html", "./sermons.html", "./events.html",
  "./register.html", "./app.html", "./admin.html", "./bible.html", "./manifest.webmanifest?v=11",
  "./css/styles.css?v=11", "./css/theme-purple.css?v=11", "./css/motion.css?v=11", "./css/admin.css?v=11", "./css/bible.css?v=11",
  "./js/config.js?v=11", "./js/site.js?v=11", "./js/pwa.js?v=11", "./js/app.js?v=11",
  "./js/register.js?v=11", "./js/sermons.js?v=11", "./js/globe.js?v=11", "./js/bible.js?v=11",
  "./js/supabase.js?v=11", "./js/home.js?v=11", "./js/events.js?v=11", "./js/admin.js?v=11",
  "./data/bible-kjv.json",
  "./images/logo.png", "./images/logo-book.png", "./images/pastor.jpg",
  "./images/pastor-1.jpg", "./images/pastor-2.jpg", "./images/pastor-3.jpg",
  "./images/icon-192.png", "./images/icon-512.png", "./images/icon-maskable-512.png"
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
