/* comum.js: fases, progresso salvo e mapa, iguais nos jogos novos. JavaScript antigo (ES5) de propósito. */
window.JG = function (o) {
  'use strict';
  var d = document, feitas = 0, atual = 0, n = o.fases.length;
  var mapa = d.getElementById('mapa'), missao = d.getElementById('missao'), fala = d.getElementById('fala'), vit = d.getElementById('vitoria');
  try { feitas = Math.min(n, +localStorage.getItem(o.chave) || 0); } catch (e) {}
  function pinta() {
    var h = '', k, livre;
    for (k = 0; k < n; k++) {
      livre = k <= feitas;
      h += '<button type="button" class="fase' + (k === atual ? ' now' : k < feitas ? ' ok' : '') + '" data-n="' + k + '"' + (livre ? '' : ' disabled') + (k === atual ? ' aria-current="step"' : '') + ' aria-label="Fase ' + (k + 1) + (livre ? ', ' + o.fases[k].nome : ', fechada') + '">' + (k + 1) + '</button>';
    }
    mapa.innerHTML = h;
    missao.innerHTML = '<b>Fase ' + (atual + 1) + ' de ' + n + ' · ' + o.fases[atual].nome + '</b>' + o.fases[atual].m;
  }
  function vai(k) { atual = k; vit.hidden = true; pinta(); o.abrir(o.fases[k], k); }
  mapa.addEventListener('click', function (e) {
    var b = e.target; while (b && b !== mapa && b.tagName !== 'BUTTON') b = b.parentNode;
    if (b && b.tagName === 'BUTTON' && !b.disabled) { vai(+b.getAttribute('data-n')); if (missao.scrollIntoView) missao.scrollIntoView({ block: 'start' }); }
  });
  return {
    fala: function (t, ruim) { fala.className = 'fala' + (ruim ? ' ruim' : ''); fala.textContent = t; },
    venceu: function () {
      feitas = Math.max(feitas, atual + 1);
      try { localStorage.setItem(o.chave, feitas); } catch (e) {}
      pinta();
      var ult = atual === n - 1;
      vit.innerHTML = '<h2></h2><p></p><button type="button" class="cta"></button>';
      vit.querySelector('h2').textContent = ult ? o.fim[0] : o.fases[atual].viva || 'Fase ' + (atual + 1) + ' completa!';
      vit.querySelector('p').textContent = o.fases[atual].ap + (ult ? ' ' + o.fim[1] : '');
      var b = vit.querySelector('button'); b.textContent = ult ? o.fim[2] : 'Próxima fase';
      b.onclick = function () { if (ult) { vit.hidden = true; (o.depois || function () { vai(0); })(); } else vai(atual + 1); };
      vit.hidden = false;
      var r = vit.getBoundingClientRect(); if (r.bottom > (window.innerHeight || 600)) vit.scrollIntoView({ block: 'center' });
    },
    vai: vai, comecar: function () { vai(feitas < n ? feitas : 0); }, atual: function () { return atual; }
  };
};
