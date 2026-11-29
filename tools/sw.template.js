/* Offline copy of the whole site: the hub and every trainer. Built by tools/assemble.js from tools/sw.template.js;
   VERSION changes whenever one of the files changes. A new version waits until the hub's Reload button
   (message "skip") or until every page of the site is closed, so nothing changes in the middle of a question. */
var VERSION = "__VERSION__";
var FILES = __FILES__;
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
