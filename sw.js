/* Offline copy of the whole site: the hub and every trainer. Built by tools/assemble.js from tools/sw.template.js;
   VERSION changes whenever one of the files changes. A new version waits until the hub's Reload button
   (message "skip") or until every page of the site is closed, so nothing changes in the middle of a question. */
var VERSION = "532625ef76";
var FILES = [
 "index.html",
 "hub/topics.js",
 "hub/hub.js",
 "shared/fonts.css",
 "manifest.webmanifest",
 "icons/icon-192.png",
 "icons/icon-512.png",
 "icons/apple-touch-icon.png",
 "indices/index.html",
 "indices/Materials/site/css/fonts.css",
 "indices/Materials/site/js/app.js",
 "indices/Materials/site/js/core.js",
 "indices/Materials/site/js/demo.js",
 "indices/Materials/site/index.html",
 "change-of-subject/index.html",
 "change-of-subject/Materials/site/css/fonts.css",
 "change-of-subject/Materials/site/js/app.js",
 "change-of-subject/Materials/site/js/core.js",
 "change-of-subject/Materials/site/js/demo.js",
 "change-of-subject/Materials/site/index.html",
 "algebraic-fractions/index.html",
 "algebraic-fractions/Materials/site/css/fonts.css",
 "algebraic-fractions/Materials/site/js/app.js",
 "algebraic-fractions/Materials/site/js/core.js",
 "algebraic-fractions/Materials/site/js/demo.js",
 "algebraic-fractions/Materials/site/index.html",
 "rounding/index.html",
 "rounding/Materials/site/css/fonts.css",
 "rounding/Materials/site/js/app.js",
 "rounding/Materials/site/js/core.js",
 "rounding/Materials/site/js/demo.js",
 "rounding/Materials/site/index.html",
 "factorisation/index.html",
 "factorisation/Materials/site/css/fonts.css",
 "factorisation/Materials/site/js/app.js",
 "factorisation/Materials/site/js/core.js",
 "factorisation/Materials/site/js/demo.js",
 "factorisation/Materials/site/index.html",
 "word-problems/index.html",
 "word-problems/Materials/site/css/fonts.css",
 "word-problems/Materials/site/js/app.js",
 "word-problems/Materials/site/js/core.js",
 "word-problems/Materials/site/js/demo.js",
 "word-problems/Materials/site/index.html",
 "ratios/index.html",
 "ratios/Materials/site/css/fonts.css",
 "ratios/Materials/site/js/app.js",
 "ratios/Materials/site/js/core.js",
 "ratios/Materials/site/js/demo.js",
 "ratios/Materials/site/index.html",
 "inequalities/index.html",
 "inequalities/Materials/site/css/fonts.css",
 "inequalities/Materials/site/js/app.js",
 "inequalities/Materials/site/js/core.js",
 "inequalities/Materials/site/js/demo.js",
 "inequalities/Materials/site/index.html",
 "percentages/index.html",
 "percentages/Materials/site/css/fonts.css",
 "percentages/Materials/site/js/app.js",
 "percentages/Materials/site/js/core.js",
 "percentages/Materials/site/js/demo.js",
 "percentages/Materials/site/index.html",
 "coordinates/index.html",
 "coordinates/Materials/site/css/fonts.css",
 "coordinates/Materials/site/js/app.js",
 "coordinates/Materials/site/js/core.js",
 "coordinates/Materials/site/js/demo.js",
 "coordinates/Materials/site/index.html",
 "statistics/index.html",
 "statistics/Materials/site/css/fonts.css",
 "statistics/Materials/site/js/app.js",
 "statistics/Materials/site/js/core.js",
 "statistics/Materials/site/js/demo.js",
 "statistics/Materials/site/index.html",
 "statistics-a2/index.html",
 "statistics-a2/Materials/site/css/fonts.css",
 "statistics-a2/Materials/site/js/app.js",
 "statistics-a2/Materials/site/js/core.js",
 "statistics-a2/Materials/site/js/demo.js",
 "statistics-a2/Materials/site/index.html",
 "polynomials/index.html",
 "polynomials/Materials/site/css/fonts.css",
 "polynomials/Materials/site/js/app.js",
 "polynomials/Materials/site/js/core.js",
 "polynomials/Materials/site/js/demo.js",
 "polynomials/Materials/site/index.html"
];
var CACHE = "dse-by-topic-" + VERSION;

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(FILES.map(function (f) { return new Request(f, { cache: "reload" }); }));
  }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf("dse-by-topic-") === 0 && k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("message", function (e) { if (e.data === "skip") self.skipWaiting(); });

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  url.hash = ""; url.search = "";
  var key = url.href;
  if (key.slice(-1) === "/") key += "index.html";   // a folder opens its index.html
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(key).then(function (hit) { return hit || fetch(req); });
  }));
});
