/* Service worker do app Ateliê MAKER.
   Guarda o site e o jogo no aparelho para funcionar sem internet.
   Ao publicar mudanças no site, aumente o número da VERSAO para os aparelhos baixarem a nova versão. */
var VERSAO = 'ateliemaker-v1';
var ARQUIVOS = [
  './',
  'index.html',
  'o-atelie.html',
  'cursos.html',
  'projetos.html',
  'quem-somos.html',
  'contato.html',
  'app.html',
  'site.css',
  'compat.css',
  'compat-inicio.css',
  'app.js',
  'manifest.webmanifest',
  'fonts/fonts.css',
  'fonts/bagel-fat-one-latin-400-normal.woff2',
  'fonts/hanken-grotesk-latin-400-normal.woff2',
  'fonts/hanken-grotesk-latin-500-normal.woff2',
  'fonts/hanken-grotesk-latin-700-normal.woff2',
  'fonts/ibm-plex-mono-latin-500-normal.woff2',
  'fonts/ibm-plex-mono-latin-600-normal.woff2',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
  'icons/favicon-32.png',
  'icons/favicon-192.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(VERSAO).then(function (c) { return c.addAll(ARQUIVOS); }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (nomes) {
      return Promise.all(nomes.map(function (n) { if (n !== VERSAO) return caches.delete(n); }));
    }).then(function () { return self.clients.claim(); })
  );
});

function guardar(req, res) {
  if (res && res.ok && res.type === 'basic') {
    var copia = res.clone();
    caches.open(VERSAO).then(function (c) { c.put(req, copia); });
  }
  return res;
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // WhatsApp, Instagram etc. seguem direto

  if (req.mode === 'navigate') {
    // Páginas: tenta a internet primeiro (para ver novidades); sem internet ou lenta, usa a cópia guardada.
    e.respondWith(new Promise(function (ok) {
      var feito = false;
      var copiaGuardada = function () {
        return caches.match(req, { ignoreSearch: true }).then(function (r) {
          return r || caches.match('index.html');
        });
      };
      var t = setTimeout(function () {
        copiaGuardada().then(function (r) { if (r && !feito) { feito = true; ok(r); } });
      }, 3500);
      fetch(req).then(function (res) {
        guardar(req, res);
        if (!feito) { feito = true; clearTimeout(t); ok(res); }
      }).catch(function () {
        copiaGuardada().then(function (r) { if (!feito) { feito = true; clearTimeout(t); ok(r || Response.error()); } });
      });
    }));
    return;
  }

  // Arquivos (estilos, fontes, ícones): usa a cópia guardada na hora e atualiza em segundo plano.
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (cache) {
      var rede = fetch(req).then(function (res) { return guardar(req, res); }).catch(function () { return cache; });
      return cache || rede;
    })
  );
});
