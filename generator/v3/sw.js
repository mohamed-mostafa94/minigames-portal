/* Box Games service worker: makes the site installable. It caches nothing and passes every request to the network,
   so a page is never served stale. */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function () {});
