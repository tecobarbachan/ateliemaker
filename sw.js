/* O site deixou de ser app: o app agora é só o jogo, em /jogo/.
   Este arquivo apaga a cópia antiga do site guardada nos aparelhos e se desliga. */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (nomes) {
      return Promise.all(nomes.filter(function (n) { return n.indexOf('ateliemaker-') === 0; }).map(function (n) { return caches.delete(n); }));
    }).then(function () { return self.registration.unregister(); })
  );
});
