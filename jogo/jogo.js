/* jogo.js — parte comum dos apps dos jogos (cada página define window.APP com nome, ícone e arquivo).
   1. Guarda o jogo no aparelho (service worker) para funcionar sem internet.
   2. Mostra o botão "Instalar o jogo" com o passo certo para cada aparelho.
   3. Faz o jogo de circuitos responder ao toque em iPhones e iPads antigos (iOS 12),
      que não têm "pointer events".
   Escrito em JavaScript antigo (ES5) de propósito, para rodar em aparelhos antigos. */
(function () {
  'use strict';
  var APP = window.APP || { nome: 'Ligue o LED', icone: '../icons/apple-touch-icon.png', arquivo: '../baixar/ligue-o-led.html' };
  var doc = document, html = doc.documentElement;
  var ua = navigator.userAgent || '';
  var ehIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var ehAndroid = /Android/i.test(ua);
  var ehMacSafari = !ehIOS && /Macintosh/.test(ua) && /Safari\//.test(ua) && !/Chrome|Chromium|Edg|Firefox|OPR/.test(ua);
  var instalado = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  if (instalado) html.className += ' no-app';

  /* ---------- 1. service worker ---------- */
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }

  /* ---------- 2. botão Instalar ---------- */
  var pedido = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); pedido = e; });
  window.addEventListener('appinstalled', function () {
    var b = doc.getElementById('appbox'); if (b) b.parentNode.removeChild(b);
  });

  function passos() {
    if (ehIOS) return 'No iPhone ou iPad: abra esta página no <b>Safari</b>, toque em <b>Compartilhar</b> (o quadrado com a seta para cima) e escolha <b>Adicionar à Tela de Início</b>.';
    if (ehAndroid) return 'No Android: abra no <b>Chrome</b>, toque no menu <b>⋮</b> (três pontinhos) e escolha <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.';
    if (ehMacSafari) return 'No Mac com Safari: menu <b>Arquivo › Adicionar ao Dock</b> (macOS Sonoma ou mais novo). No Chrome do Mac: clique no ícone de instalar, no fim da barra de endereço.';
    return 'No computador: use o Chrome ou o Edge e clique no ícone de instalar, no fim da barra de endereço (ou no menu <b>⋮ › Transmitir, salvar e compartilhar › Instalar página como app</b>).';
  }

  function montarCaixa() {
    if (instalado || window.AVULSO || doc.getElementById('appbox')) return;
    var foot = doc.querySelector('.rodape');
    if (!foot) return;
    var css = doc.createElement('style');
    css.textContent =
      '.appbox{margin:56px auto 0;max-width:720px;box-sizing:border-box;width:92%;padding:18px 20px;background:var(--paper2,#fcf5e2);border:2.5px solid var(--ink,#3a2d2a);border-radius:14px;box-shadow:5px 5px 0 rgba(58,45,42,.88);display:-webkit-box;display:-webkit-flex;display:flex;-webkit-flex-wrap:wrap;flex-wrap:wrap;-webkit-box-align:center;-webkit-align-items:center;align-items:center}' +
      '.appbox img{width:56px;height:56px;border-radius:13px;margin:0 16px 0 0;-webkit-flex:none;flex:none}' +
      '.appbox .txt{-webkit-box-flex:1;-webkit-flex:1 1 220px;flex:1 1 220px;margin:6px 16px 6px 0}' +
      '.appbox h3{font-family:var(--display,sans-serif);font-weight:400;font-size:22px;line-height:1.1;margin:0 0 4px}' +
      '.appbox p{margin:0;color:var(--soft,#6b5a50);font-size:15px;line-height:1.4}' +
      '.appbox .passos{-webkit-flex-basis:100%;flex-basis:100%;width:100%;margin:14px 0 2px;padding:12px 14px;background:#fff;border-radius:10px;border:2px dashed var(--orange,#e8782b);font-size:15px;line-height:1.45}' +
      '.appbox .passos[hidden]{display:none}' +
      '.no-app .appbox{display:none}';
    doc.head.appendChild(css);
    var box = doc.createElement('div');
    box.className = 'appbox'; box.id = 'appbox';
    box.innerHTML =
      '<img src="' + APP.icone + '" alt="">' +
      '<div class="txt"><h3>Jogue sem internet</h3><p>Instale o ' + APP.nome + ' no celular, tablet ou computador.' + (ehIOS || ehAndroid ? '' : ' Se preferir, <a href="' + APP.arquivo + '" download>baixe o jogo num arquivo só</a>.') + '</p></div>' +
      '<button type="button" class="cta" id="appbtn">Instalar o jogo</button>' +
      '<div class="passos" id="apppassos" hidden></div>';
    foot.parentNode.insertBefore(box, foot);
    doc.getElementById('appbtn').addEventListener('click', function () {
      if (pedido) {
        pedido.prompt();
        if (pedido.userChoice) pedido.userChoice.then(function () { pedido = null; });
        return;
      }
      var p = doc.getElementById('apppassos');
      p.innerHTML = passos();
      p.hidden = !p.hidden;
    });
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', montarCaixa); else montarCaixa();

  /* links "App Android": abre a instalação direto quando o navegador permite */
  doc.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('[data-instalar]') : null;
    if (!a || !pedido) return;
    e.preventDefault();
    pedido.prompt();
    if (pedido.userChoice) pedido.userChoice.then(function () { pedido = null; });
  });


  /* ---------- 3. toque no jogo em aparelhos sem pointer events ---------- */
  if (!window.PointerEvent) {
    var alvos = {}, alvoMouse = null, ultimoToque = 0, travado = false;
    var mk = function (tipo, alvo, ponto, id, kind) {
      var ev;
      try { ev = new Event(tipo, { bubbles: true, cancelable: true }); }
      catch (x) { ev = doc.createEvent('Event'); ev.initEvent(tipo, true, true); }
      ev.clientX = ponto.clientX; ev.clientY = ponto.clientY;
      ev.pageX = ponto.pageX; ev.pageY = ponto.pageY;
      ev.pointerId = id; ev.pointerType = kind; ev.isPrimary = true; ev.button = 0;
      alvo.dispatchEvent(ev);
      return ev.defaultPrevented;
    };
    var opt = { passive: false, capture: true };
    var usaOpt = false;
    try { var t = Object.defineProperty({}, 'passive', { get: function () { usaOpt = true; } }); window.addEventListener('x', null, t); } catch (x) {}
    var on = function (n, f) { doc.addEventListener(n, f, usaOpt ? opt : true); };

    on('touchstart', function (e) {
      ultimoToque = Date.now();
      for (var i = 0; i < e.changedTouches.length; i++) {
        var t = e.changedTouches[i], alvo = t.target.nodeType === 1 ? t.target : t.target.parentNode;
        alvos[t.identifier] = alvo;
        if (mk('pointerdown', alvo, t, t.identifier + 2, 'touch')) { travado = true; e.preventDefault(); }
      }
    });
    on('touchmove', function (e) {
      for (var i = 0; i < e.changedTouches.length; i++) {
        var t = e.changedTouches[i], alvo = alvos[t.identifier];
        if (alvo) mk('pointermove', alvo, t, t.identifier + 2, 'touch');
      }
      if (travado) e.preventDefault();
    });
    var fim = function (tipo) {
      return function (e) {
        ultimoToque = Date.now();
        for (var i = 0; i < e.changedTouches.length; i++) {
          var t = e.changedTouches[i], alvo = alvos[t.identifier];
          if (alvo) { mk(tipo, alvo, t, t.identifier + 2, 'touch'); delete alvos[t.identifier]; }
        }
        if (travado) { e.preventDefault(); travado = false; }
      };
    };
    on('touchend', fim('pointerup'));
    on('touchcancel', fim('pointercancel'));

    var depoisDeToque = function () { return Date.now() - ultimoToque < 1000; };
    on('mousedown', function (e) {
      if (depoisDeToque() || e.button !== 0) return;
      alvoMouse = e.target;
      if (mk('pointerdown', alvoMouse, e, 1, 'mouse')) e.preventDefault();
    });
    on('mousemove', function (e) {
      if (depoisDeToque()) return;
      mk('pointermove', alvoMouse || e.target, e, 1, 'mouse');
    });
    on('mouseup', function (e) {
      if (depoisDeToque() || !alvoMouse) return;
      var a = alvoMouse; alvoMouse = null;
      mk('pointerup', a, e, 1, 'mouse');
    });
  }
})();
