/* Laboratório da Luz: some luz vermelha, verde e azul até chegar na cor pedida. */
(function () {
  'use strict';
  var F = [
    { nome: 'Vermelho', p: 1, c: [1, 0, 0], m: 'Acenda só a lâmpada vermelha.', ap: 'Vermelho, verde e azul são as três cores básicas da luz.' },
    { nome: 'Amarelo', p: 1, c: [1, 1, 0], m: 'Faça luz amarela. Você só tem vermelho, verde e azul.', ap: 'Luz vermelha + luz verde = amarelo. Com tinta isso não acontece.' },
    { nome: 'Ciano', p: 1, c: [0, 1, 1], m: 'Faça ciano, a cor de uma piscina.', ap: 'Luz verde + luz azul = ciano.' },
    { nome: 'Magenta', p: 1, c: [1, 0, 1], m: 'Faça magenta, um rosa bem forte.', ap: 'Luz vermelha + luz azul = magenta.' },
    { nome: 'Branco', p: 1, c: [1, 1, 1], m: 'Faça luz branca.', ap: 'As três luzes juntas viram branco: a luz mais completa de todas.' },
    { nome: 'Laranja', p: 2, c: [2, 1, 0], m: 'Agora cada lâmpada tem meia força. Faça laranja.', ap: 'Laranja é vermelho com um pouco de verde.' },
    { nome: 'Rosa-choque', p: 2, c: [2, 0, 1], m: 'Faça rosa-choque.', ap: 'Menos azul que o magenta, e a cor esquenta.' },
    { nome: 'Violeta', p: 2, c: [1, 0, 2], m: 'Faça violeta.', ap: 'Quando o azul manda e o vermelho ajuda, nasce o violeta.' },
    { nome: 'Verde-limão', p: 2, c: [1, 2, 0], m: 'Faça verde-limão.', ap: 'É o contrário do laranja: verde inteiro e meio vermelho.' },
    { nome: 'Azul-céu', p: 2, c: [0, 1, 2], m: 'Faça azul de céu.', ap: 'Azul inteiro e meio verde.' },
    { nome: 'Rosa claro', p: 2, c: [2, 1, 1], m: 'Faça um rosa claro. Pense no branco primeiro.', ap: 'Para clarear uma cor de luz, some um pouco de todas as outras.' },
    { nome: 'Pêssego', p: 4, c: [4, 3, 2], m: 'Agora são quatro forças por lâmpada. Faça cor de pêssego.', ap: 'Diferenças pequenas mudam muito a cor. O olho percebe.' },
    { nome: 'Lilás', p: 4, c: [3, 2, 4], m: 'Faça lilás.', ap: 'Lilás é um violeta com bastante branco dentro.' },
    { nome: 'Marrom', p: 4, c: [2, 1, 0], m: 'Faça marrom. Dica: ele é um laranja com pouca luz.', ap: 'Marrom não existe no arco-íris: é laranja escuro ao lado de cores claras.' },
    { nome: 'Verde-água', p: 4, c: [1, 4, 3], m: 'Última cor: verde-água.', ap: 'Cada pontinho da tela do celular faz exatamente isto: mistura três luzes.' }
  ];
  var N = ['vermelho', 'verde', 'azul'], HEX = ['#ff3b30', '#2ecc55', '#2f6bff'];
  var v = [0, 0, 0], f = null, livre = false, fim = false, tent = 0;
  var svg = document.getElementById('cena'), painel = document.getElementById('painel');
  function rgb(a, p) { return 'rgb(' + a.map(function (x) { return Math.round(255 * x / p); }).join(',') + ')'; }
  function cena() {
    var h = '<rect width="640" height="470" fill="#10172f"/><g opacity=".5">';
    [[40, 60], [120, 180], [590, 90], [560, 210], [60, 330], [600, 350], [320, 30]].forEach(function (s) { h += '<circle cx="' + s[0] + '" cy="' + s[1] + '" r="2" fill="#6f82c4"/>'; });
    h += '</g>';
    [120, 320, 520].forEach(function (x, i) {
      var t = v[i] / f.p;
      h += '<polygon points="' + (x - 24) + ',86 ' + (x + 24) + ',86 450,300 190,300" fill="' + HEX[i] + '" opacity="' + (t * .34) + '"/>';
    });
    [120, 320, 520].forEach(function (x, i) {
      var t = v[i] / f.p;
      h += '<g><path d="M' + x + ' 0V26" stroke="#8097c0" stroke-width="6"/><path d="M' + (x - 30) + ' 88L' + (x - 20) + ' 26H' + (x + 20) + 'L' + (x + 30) + ' 88Z" fill="#46577f" stroke="#8097c0" stroke-width="3" stroke-linejoin="round"/>';
      h += '<ellipse cx="' + x + '" cy="88" rx="30" ry="11" fill="#1b2546"/><ellipse cx="' + x + '" cy="88" rx="24" ry="8" fill="' + HEX[i] + '" opacity="' + (.18 + .82 * t) + '"/></g>';
    });
    h += '<ellipse cx="320" cy="425" rx="160" ry="16" fill="#0a0f22"/>';
    if (livre) h += '<circle cx="320" cy="298" r="128" fill="' + rgb(v, f.p) + '"/>';
    else h += '<path d="M320 170A128 128 0 0 0 320 426Z" fill="' + rgb(f.c, f.p) + '"/><path d="M320 170A128 128 0 0 1 320 426Z" fill="' + rgb(v, f.p) + '"/>' + (fim ? '' : '<path d="M320 170V426" stroke="#10172f" stroke-width="5"/>');
    h += '<circle cx="320" cy="298" r="128" fill="none" stroke="#fff" stroke-width="5"/>';
    if (!livre) h += '<g font-family="IBM Plex Mono,monospace" font-weight="600" font-size="16" fill="#cdeaf2"><text x="176" y="304" text-anchor="end">PEDIDA</text><text x="464" y="304">A SUA</text></g>';
    svg.innerHTML = h;
  }
  function controles() {
    var h = '';
    N.forEach(function (n, i) {
      h += '<div class="canal"><div class="tit"><i style="background:' + HEX[i] + '"></i>' + n + '</div><div class="passos" role="group" aria-label="Força da luz ' + n + '">';
      if (f.p === 1) h += '<button type="button" class="forca' + (v[i] ? ' on' : '') + '" data-i="' + i + '" data-v="' + (v[i] ? 0 : 1) + '" aria-pressed="' + !!v[i] + '" style="' + (v[i] ? 'background:' + HEX[i] : '') + '">' + (v[i] ? 'Acesa' : 'Apagada') + '</button>';
      else for (var k = 0; k <= f.p; k++) h += '<button type="button" class="forca' + (k === v[i] ? ' on' : '') + '" data-i="' + i + '" data-v="' + k + '" aria-pressed="' + (k === v[i]) + '" aria-label="' + n + ', força ' + k + ' de ' + f.p + '" style="' + (k && k <= v[i] ? 'background:' + HEX[i] : '') + '">' + k + '</button>';
      h += '</div></div>';
    });
    painel.innerHTML = h;
  }
  function diz() {
    if (livre) { jogo.fala('Modo livre. Esta cor, no computador, se escreve ' + hex() + '. Invente a sua e dê um nome a ela.'); return; }
    if (v[0] + v[1] + v[2] === 0) { jogo.fala('Está tudo apagado. Sem luz, sem cor: isso é o preto.'); return; }
    jogo.fala('Compare as duas metades do círculo. Quando ficarem iguais, toque em Conferir.');
  }
  function hex() { return '#' + v.map(function (x) { var s = Math.round(255 * x / f.p).toString(16); return (s.length < 2 ? '0' : '') + s; }).join('').toUpperCase(); }
  function confere() {
    if (fim || livre) return;
    var dif = f.c.map(function (x, i) { return x - v[i]; }), pior = 0;
    dif.forEach(function (x, i) { if (Math.abs(x) > Math.abs(dif[pior])) pior = i; });
    if (dif[pior] === 0) { fim = true; cena(); jogo.fala('Isso! As duas metades viraram uma cor só.'); jogo.venceu(); return; }
    tent++;
    var certas = dif.filter(function (x) { return x === 0; }).length;
    if (tent < 2) jogo.fala('Ainda não. ' + (certas ? 'Você já acertou ' + certas + ' de 3 lâmpadas. ' : '') + 'Olhe de novo as duas metades.', true);
    else jogo.fala((dif[pior] > 0 ? 'Falta luz ' : 'Tem luz demais: ') + N[pior] + '. ' + (certas ? certas + ' de 3 já estão certas.' : ''), true);
  }
  painel.addEventListener('click', function (e) {
    var b = e.target; if (b.tagName !== 'BUTTON' || fim) return;
    v[+b.getAttribute('data-i')] = +b.getAttribute('data-v');
    var i = b.getAttribute('data-i'), k = b.getAttribute('data-v'); cena(); controles(); diz();
    var q = painel.querySelector('[data-i="' + i + '"]' + (f.p === 1 ? '' : '[data-v="' + k + '"]')); if (q) q.focus();
  });
  document.getElementById('confere').onclick = confere;
  document.getElementById('apaga').onclick = function () { if (fim) return; v = [0, 0, 0]; cena(); controles(); diz(); };
  document.getElementById('livre').onclick = abreLivre;
  function abreLivre() { livre = true; fim = false; f = { p: 8 }; v = [6, 3, 7]; document.getElementById('missao').innerHTML = '<b>Modo livre</b>Oito forças por lâmpada: são 729 cores para inventar.'; document.getElementById('vitoria').hidden = true; document.getElementById('confere').hidden = true; cena(); controles(); diz(); }
  var jogo = window.JG({
    chave: 'maker-luz', fases: F, fim: ['Você domina a luz!', 'Agora invente as suas próprias cores.', 'Abrir o modo livre'], depois: abreLivre,
    abrir: function (x) { f = x; v = [0, 0, 0]; livre = false; fim = false; tent = 0; document.getElementById('confere').hidden = false; cena(); controles(); diz(); }
  });
  window.__luz = { fases: F, poe: function (a) { v = a.slice(); cena(); controles(); }, confere: confere, vai: jogo.vai };
  jogo.comecar();
})();
