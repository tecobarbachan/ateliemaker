/* Service worker do jogo "Xadrez Maker" (Ateliê MAKER).
   Guarda o jogo no aparelho para funcionar sem internet.
   Ao publicar mudanças, aumente o número da VERSAO. Só apaga as cópias antigas deste jogo. */
var PREFIXO = 'jogo-xadrez-', VERSAO = PREFIXO + 'v1';
var ARQUIVOS = [
  '../../enxuto.css',
  '../../icons/logo-ateliemaker.svg',
  './',
  'index.html',
  'regras.js',
  'xadrez.js',
  'manifest.webmanifest',
  'icone-192.png',
  'icone-512.png',
  '../jogo.js',
  '../comum.js',
  '../jogos.css',
  '../../site.css',
  '../../compat.css',
  '../../icons/favicon-32.png',
  '../../fonts/fonts.css',
  '../../fonts/bagel-fat-one-latin-400-normal.woff2',
  '../../fonts/hanken-grotesk-latin-400-normal.woff2',
  '../../fonts/hanken-grotesk-latin-500-normal.woff2',
  '../../fonts/hanken-grotesk-latin-700-normal.woff2',
  '../../fonts/ibm-plex-mono-latin-500-normal.woff2',
  '../../fonts/ibm-plex-mono-latin-600-normal.woff2'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(VERSAO).then(function (c) { return c.addAll(ARQUIVOS); }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (nomes) {
      return Promise.all(nomes.map(function (n) { if (n.indexOf(PREFIXO) === 0 && n !== VERSAO) return caches.delete(n); }));
    }).then(function () { return self.clients.claim(); })
  );
});

// Procura só na cópia deste jogo, para nunca pegar um visual antigo guardado por outro.
function achar(req, solto) {
  return caches.open(VERSAO).then(function (c) { return c.match(req, { ignoreSearch: !!solto }); });
}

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
        return achar(req, true).then(function (r) {
          return r || achar('index.html');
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
    achar(req).then(function (cache) {
      var rede = fetch(req).then(function (res) { return guardar(req, res); }).catch(function () { return cache || achar(req, true); });
      return cache || rede;
    })
  );
});
