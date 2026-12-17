/* Service worker for the concession coordinate calculator.
   Scope is limited to .../coordinates* so no other page of the site is touched.
   Job: keep the calculator (page, Leaflet, fonts) usable offline.
   Map tiles are never cached or intercepted, so the page's own sketch fallback
   behaves exactly as it did before. */

var CACHE = "coordinates-v1";
var PAGE = "./coordinates.html";
var PRECACHE = [
  PAGE,
  "./coordinates.webmanifest",
  "./favicon.svg",
  "./assets/img/icons/icon-144.png",
  "./assets/img/icons/icon-192.png",
  "./assets/img/icons/icon-maskable-512.png",
  "./assets/img/icons/apple-touch-icon.png",
  "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js",
  "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css",
  "https://fonts.googleapis.com/css2?family=Cairo:wght@600;700;800;900&family=Tajawal:wght@400;500;700&display=swap"
];

var ASSET_HOSTS = ["cdn.jsdelivr.net", "fonts.googleapis.com", "fonts.gstatic.com"];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return Promise.all(
        PRECACHE.map(function (url) {
          // One failed request must not abort the install: the page keeps its CDN fallbacks.
          return cache.add(new Request(url, { cache: "reload" })).catch(function () { });
        })
      );
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (key) {
          return key !== CACHE && key.indexOf("coordinates-") === 0;
        }).map(function (key) {
          return caches.delete(key);
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("fetch", function (event) {
  var request = event.request;
  if (request.method !== "GET") return;

  var url = new URL(request.url);

  // Map tiles stay untouched: online they load, offline the page draws its sketch.
  if (/(^|\.)tile\.openstreetmap\.org$/.test(url.hostname)) return;

  var sameOrigin = url.origin === self.location.origin;
  if (!sameOrigin && ASSET_HOSTS.indexOf(url.hostname) === -1) return;

  // Opening the page: fresh copy when online, cached copy when offline.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).then(function (response) {
        if (response && response.ok) {
          var copy = response.clone();
          caches.open(CACHE).then(function (cache) { cache.put(PAGE, copy); });
        }
        return response;
      }).catch(function () {
        return caches.open(CACHE).then(function (cache) {
          return cache.match(PAGE).then(function (hit) {
            return hit || Response.error();
          });
        });
      })
    );
    return;
  }

  // Everything else (Leaflet, fonts, icons): cached copy first, refreshed in the background.
  event.respondWith(
    caches.open(CACHE).then(function (cache) {
      return cache.match(request).then(function (hit) {
        var network = fetch(request).then(function (response) {
          if (response && (response.ok || response.type === "opaque")) {
            cache.put(request, response.clone());
          }
          return response;
        }).catch(function () { return null; });
        return hit || network.then(function (response) {
          return response || Response.error();
        });
      });
    })
  );
});
