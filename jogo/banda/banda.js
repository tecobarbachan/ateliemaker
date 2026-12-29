/* Banda Maker: aprender, compor e performar. Todo som é feito na hora pelo navegador (Web Audio), sem arquivos.
   JavaScript antigo (ES5) de propósito, para rodar em aparelhos antigos. */
(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); };
  /* linhas: 0 a 4 são notas (agudo para grave), 5 chimbal, 6 caixa, 7 bumbo */
  var ESC = [{ n: ['Lá', 'Sol', 'Mi', 'Ré', 'Dó'], f: [440, 392, 329.63, 293.66, 261.63] }, { n: ['Si♭', 'Sol', 'Fá', 'Mi♭', 'Dó'], f: [466.16, 392, 349.23, 311.13, 261.63] }];
  var COR = ['#e5483b', '#ee7f2d', '#ecc92a', '#5bb85d', '#4aa3cf', '#8fd0e0', '#f3a9a0', '#1e1f1d'], BAT = ['Chimbal', 'Caixa', 'Bumbo'];
  function nomeLinha(r, e) { return r < 5 ? ESC[e].n[r] : BAT[r - 5]; }

  /* ---------- som ---------- */
  var AC = window.AudioContext || window.webkitAudioContext, ac = null, sai, chiado;
  function liga() {
    if (!AC) return false;
    if (!ac) {
      ac = new AC(); sai = ac.createGain(); sai.gain.value = .75;
      var c = ac.createDynamicsCompressor(); sai.connect(c); c.connect(ac.destination);
      chiado = ac.createBuffer(1, ac.sampleRate * .4, ac.sampleRate); var d = chiado.getChannelData(0), i; for (i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state !== 'running' && ac.resume) ac.resume();
    return true;
  }
  ['touchend', 'click', 'keydown'].forEach(function (n) { document.addEventListener(n, function () { if (ac && ac.state !== 'running' && ac.resume) ac.resume(); }); });
  function atraso() { return Math.min(.25, (ac.outputLatency || ac.baseLatency || 0)); }
  function agora() { return ac.currentTime - atraso(); }
  function env(t, v, dur) { var g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dur); g.connect(sai); return g; }
  function ruido(t, v, dur, freq, tipo) { var s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = chiado; f.type = tipo; f.frequency.value = freq; s.connect(f); f.connect(env(t, v, dur)); s.start(t); s.stop(t + dur + .02); }
  function osc(t, tipo, f0, f1, v, dur) { var o = ac.createOscillator(); o.type = tipo; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur * .7); o.connect(env(t, v, dur)); o.start(t); o.stop(t + dur + .03); }
  function som(r, t, o, vol) {
    if (!ac) return; o = o || obra; vol = vol || 1; t = Math.max(t || 0, ac.currentTime);
    if (r === 7) { osc(t, 'sine', 150, 46, .95 * vol, .32); }
    else if (r === 6) { ruido(t, .5 * vol, .17, 1400, 'highpass'); osc(t, 'triangle', 220, 150, .35 * vol, .1); }
    else if (r === 5) { ruido(t, .2 * vol, .06, 7000, 'highpass'); }
    else {
      var f = ESC[o.e].f[r];
      if (o.t === 0) { osc(t, 'triangle', f, f, .5 * vol, .55); osc(t, 'sine', f * 2, f * 2, .12 * vol, .3); }
      else if (o.t === 1) { osc(t, 'sine', f * 2, f * 2, .42 * vol, .5); ruido(t, .05 * vol, .09, 2500, 'bandpass'); }
      else { osc(t, 'square', f, f, .15 * vol, .24); osc(t, 'square', f / 2, f / 2, .12 * vol, .28); }
    }
  }

  /* ---------- a música ---------- */
  function vazia(n) { var a = [], r, s; for (r = 0; r < 8; r++) { a[r] = []; for (s = 0; s < n; s++) a[r][s] = 0; } return a; }
  function deTexto(partes, bpm, t, e) { /* cada parte: 8 linhas de 8 casas */
    var g = vazia(32); partes.forEach(function (p, k) { p.split('|').forEach(function (l, r) { for (var s = 0; s < 8; s++) if (l.charAt(s) === 'x') g[r][k * 8 + s] = 1; }); }); return { g: g, bpm: bpm, t: t, e: e };
  }
  var B332 = '|x.x.x.x.|....x...|x..x..x.', FEST = '|xxxxxxxx|..x...x.|x...x...';
  var DEMOS = [
    { nome: 'Milonga do robô', o: deTexto(['........|......x.|........|...x....|x.......' + B332, '........|........|x.......|...x....|......x.' + B332, '...x....|x.....x.|........|........|........' + B332, '........|........|x.......|..x.....|....x...' + B332], 96, 0, 1) },
    { nome: 'Festa no ateliê', o: deTexto(['........|..x...x.|.x..x...|........|x.......' + FEST, 'x.......|..x.....|....x...|......x.|........' + FEST, '.....x..|....x...|..x.....|.x......|x.......' + FEST, '........|x.......|..x.....|....x...|......x.' + FEST], 116, 2, 0) }
  ];
  function codifica(o) { return o.g.map(function (l) { var h = '', i; for (i = 0; i < 32; i += 4) h += (l[i] * 8 + l[i + 1] * 4 + l[i + 2] * 2 + l[i + 3]).toString(16); return h; }).join('') + '-' + o.bpm + '-' + o.t + '-' + o.e; }
  function decodifica(c) {
    var m = /^([0-9a-f]{64})-(\d{2,3})-([012])-([01])$/.exec(c || ''); if (!m) return null;
    var g = vazia(32), r, i, b, v; for (r = 0; r < 8; r++) for (i = 0; i < 8; i++) { v = parseInt(m[1].charAt(r * 8 + i), 16); for (b = 0; b < 4; b++) g[r][i * 4 + b] = (v >> (3 - b)) & 1; }
    return { g: g, bpm: Math.max(60, Math.min(160, +m[2])), t: +m[3], e: +m[4] };
  }
  var obra = null, parte = 0;
  try { obra = decodifica(localStorage.getItem('maker-banda-obra')); } catch (e) {}
  if (!obra) obra = deTexto(['........|........|........|........|........|........|........|x..x..x.'], 100, 0, 0);
  var veioLink = decodifica((location.hash.match(/m=([0-9a-f\-]+)/) || [])[1]); if (veioLink) obra = veioLink;
  function guarda() { try { localStorage.setItem('maker-banda-obra', codifica(obra)); } catch (e) {} }
  function temNota(g, k) { for (var r = 0; r < 8; r++) for (var s = 0; s < 8; s++) if (g[r][k * 8 + s]) return true; return false; }
  function ordem(o) { var l = [], k, s; for (k = 0; k < 4; k++) if (temNota(o.g, k)) for (s = 0; s < 8; s++) l.push(k * 8 + s); return l; }

  /* ---------- relógio: agenda um pouquinho antes para o ritmo ficar firme ---------- */
  var tic = null, fila = [], cb = null;
  function toca(op) { /* op: passos(), bpm(), som(passo,t), viu(passo,i), voltas, fim() */
    para(); if (!liga()) return false;
    var i = 0, volta = 0, t = ac.currentTime + (op.espera || .12), l = op.passos(); fila = []; cb = op;
    function agenda() {
      while (cb === op && t < ac.currentTime + .14) {
        if (i >= l.length) { volta++; i = 0; l = op.passos(); if (!l.length || (op.voltas && volta >= op.voltas)) { fila.push({ t: t, fim: 1 }); clearInterval(tic); tic = null; return; } }
        op.som(l[i], t, i, volta); fila.push({ t: t, p: l[i], i: i, v: volta }); t += 30 / op.bpm(); i++;
      }
    }
    if (!l.length) { cb = null; return false; }
    tic = setInterval(agenda, 25); agenda(); quadro(); return true;
  }
  function quadro() {
    if (!cb) return; var x;
    while (fila.length && fila[0].t <= agora()) { x = fila.shift(); if (x.fim) { var f = cb.fim; cb = null; if (f) f(); return; } cb.viu && cb.viu(x.p, x.i, x.v, x.t); }
    requestAnimationFrame(quadro);
  }
  function para() { if (tic) clearInterval(tic); tic = null; var c = cb; cb = null; fila = []; if (c && c.parou) c.parou(); }

  /* ---------- a grade ---------- */
  function Grade(el, mudou, pad) {
    var d, ini = 0, linhas = [], e = 0, trava = null, eu = {};
    function pinta() {
      var h = '', s;
      linhas.forEach(function (r) {
        h += '<div class="lin' + (r === 5 ? ' sep' : '') + '"><button type="button" class="nome" data-r="' + r + '" style="border-left-color:' + COR[r] + '" aria-label="Ouvir ' + nomeLinha(r, e) + '">' + nomeLinha(r, e) + '</button>';
        for (s = 0; s < 8; s++) { var on = d[r][ini + s], tv = trava && trava(r, s); h += '<button type="button" class="cel' + (s % 2 ? '' : ' pulso') + (on ? ' on' : '') + (tv ? ' presa' : '') + '" data-r="' + r + '" data-s="' + s + '" aria-pressed="' + !!on + '"' + (tv ? ' disabled' : '') + ' style="' + (on ? 'background:' + COR[r] : '') + '" aria-label="' + nomeLinha(r, e) + ', casa ' + (s + 1) + '"></button>'; }
        h += '</div>';
      });
      h += '<div class="lin num" aria-hidden="true"><span></span>'; for (s = 1; s < 9; s++) h += '<i>' + s + '</i>'; el.innerHTML = h + '</div>';
    }
    eu.poe = function (dados, i, ls, esc, tv) { d = dados; ini = i; linhas = ls; e = esc; trava = tv; pinta(); };
    eu.pinta = pinta;
    eu.cursor = function (s) { var a = el.querySelectorAll('.cel'), i; for (i = 0; i < a.length; i++) { var c = +a[i].getAttribute('data-s') === s, on = a[i].className.indexOf(' on') > 0; a[i].classList[c ? 'add' : 'remove']('agora'); a[i].classList[c && on ? 'add' : 'remove']('soa'); } };
    eu.marca = function (r, s, on) { d[r][ini + s] = on ? 1 : 0; var c = el.querySelector('.cel[data-r="' + r + '"][data-s="' + s + '"]'); if (c) { c.classList[on ? 'add' : 'remove']('on'); c.style.background = on ? COR[r] : ''; c.setAttribute('aria-pressed', !!on); } };
    el.addEventListener('click', function (ev) {
      var b = ev.target; if (b.tagName !== 'BUTTON' || b.className.indexOf('cel') < 0) return;
      var r = +b.getAttribute('data-r'), s = +b.getAttribute('data-s'), on = !d[r][ini + s]; liga(); eu.marca(r, s, on); if (on && !cb) som(r, 0); mudou(r, s, on);
    });
    el.addEventListener('pointerdown', function (ev) { var b = ev.target; if (b.className !== 'nome') return; ev.preventDefault(); liga(); pad(+b.getAttribute('data-r')); b.classList.add('bateu'); setTimeout(function () { b.classList.remove('bateu'); }, 120); });
    el.addEventListener('keydown', function (ev) { if (ev.target.className === 'nome' && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); liga(); pad(+ev.target.getAttribute('data-r')); } });
    return eu;
  }

  /* ================= APRENDER ================= */
  function P(o) { var g = vazia(8), r; for (r in o) o[r].forEach(function (s) { g[r][s - 1] = 1; }); return g; }
  var N = [0, 1, 2, 3, 4], TUDO = [0, 1, 2, 3, 4, 5, 6, 7];
  var F = [
    { nome: 'Pulso', tipo: 'toca', r: [7], a: P({ 7: [1, 3, 5, 7] }), m: 'Escute quatro batidas. Depois toque junto, no mesmo tempo.', ap: 'Pulso é a batida que se repete por igual, como o coração.' },
    { nome: 'O bumbo marca', tipo: 'copia', r: [7], a: P({ 7: [1, 3, 5, 7] }), m: 'Ponha o bumbo em cima do pulso: casas 1, 3, 5 e 7.', ap: 'O bumbo é o coração da banda. Todo mundo se guia por ele.' },
    { nome: 'A caixa responde', tipo: 'copia', r: [6, 7], a: P({ 7: [1, 5], 6: [3, 7] }), m: 'Ouça o modelo e copie: um som grave chama, um som seco responde.', ap: 'Bumbo e caixa em conversa formam a batida de muita música.' },
    { nome: 'Dividir o tempo', tipo: 'copia', r: [5, 6, 7], a: P({ 7: [1, 5], 6: [3, 7], 5: [1, 2, 3, 4, 5, 6, 7, 8] }), m: 'Junte o chimbal em todas as casas, com a batida da fase anterior.', ap: 'O chimbal divide cada pulso em dois. A música parece andar mais.' },
    { nome: 'O balanço da milonga', tipo: 'copia', r: [7], a: P({ 7: [1, 4, 7] }), m: 'Ouça e copie. Conte assim: três, três, dois.', ap: 'O 3+3+2 está na milonga e em ritmos de toda a América Latina.' },
    { nome: 'Grave e agudo', tipo: 'copia', r: [0, 4], a: P({ 4: [1, 3], 0: [5, 7] }), m: 'Ouça o modelo. Primeiro vem o som grave ou o agudo?', ap: 'Som grave é baixo, como um trovão. Som agudo é alto, como um passarinho.' },
    { nome: 'A escada', tipo: 'copia', r: N, a: P({ 4: [1], 3: [2], 2: [3], 1: [4], 0: [5] }), m: 'Monte uma escada subindo, uma nota por casa: Dó, Ré, Mi, Sol, Lá.', ap: 'Estas cinco notas formam a escala pentatônica. Todas combinam entre si.' },
    { nome: 'De ouvido', tipo: 'copia', r: N, a: P({ 4: [1], 2: [3, 7], 1: [5] }), m: 'Copie a melodia só de ouvido. Ela tem quatro notas, nas casas 1, 3, 5 e 7.', ap: 'Melodia é uma nota depois da outra. É a parte que a gente assobia.' },
    { nome: 'Repetir', tipo: 'regra', r: N, m: 'Invente uma ideia nas casas 1 a 4 e repita igual nas casas 5 a 8.', ap: 'Repetir faz a música ficar na memória. Refrão funciona assim.',
      ok: function (g) { var n = 0, r, s; for (r = 0; r < 5; r++) for (s = 0; s < 4; s++) { n += g[r][s]; if (g[r][s] !== g[r][s + 4]) return n || g[r][s + 4] ? 'As duas metades ainda estão diferentes. Compare casa por casa: 1 com 5, 2 com 6…' : ''; } return n < 2 ? 'Use pelo menos duas notas na sua ideia.' : ''; } },
    { nome: 'Pergunta e resposta', tipo: 'regra', r: N, fixo: P({ 4: [1], 2: [2], 1: [4] }), m: 'A pergunta já está nas casas 1 a 4. Escreva a resposta nas casas 5 a 8 e termine em Dó.', ap: 'O Dó é a casa desta música. Terminar nele dá sensação de chegada.',
      ok: function (g) { var n = 0, ult = -1, r, s; for (s = 4; s < 8; s++) for (r = 0; r < 5; r++) if (g[r][s]) { n++; ult = r; } return n < 2 ? 'A resposta precisa de duas notas ou mais, nas casas 5 a 8.' : ult !== 4 ? 'Quase! A última nota da resposta precisa ser Dó.' : ''; } },
    { nome: 'Acorde', tipo: 'copia', r: N, a: P({ 4: [1, 5], 2: [1, 5], 1: [1, 5] }), m: 'Toque Dó, Mi e Sol ao mesmo tempo, nas casas 1 e 5.', ap: 'Acorde são notas juntas. É o que a mão esquerda faz no violão.' },
    { nome: 'No balanço', tipo: 'toca', r: [7], a: P({ 7: [1, 4, 7] }), m: 'Última fase: toque o três, três, dois junto com a banda.', ap: 'Você sentiu o ritmo no corpo. Isso é tocar.' }
  ];
  var f, lic, tent = 0, acertou = false, gA = Grade($('gradeA'), function () { if (acertou) return; }, function (r) { som(r, 0, LIC); });
  var LIC = { t: 0, e: 0 }, taps = null;
  function linhaTem(g, r, s) { return g[r][s]; }
  function ouve(g, quem) {
    var b = $(quem), txt = b.getAttribute('data-t');
    if (cb && cb.quem === quem) { para(); return; }
    var ok = toca({ quem: quem, passos: function () { return [0, 1, 2, 3, 4, 5, 6, 7]; }, bpm: function () { return 92; }, voltas: 2, som: function (s, t) { for (var r = 0; r < 8; r++) if (g[r][s]) som(r, t, LIC); }, viu: function (s) { gA.cursor(quem === 'meu' ? s : -1); $('luzinha').className = 'luzinha' + (s % 2 ? '' : ' on'); }, fim: solta, parou: solta });
    function solta() { b.textContent = txt; gA.cursor(-1); $('luzinha').className = 'luzinha'; }
    if (ok) b.textContent = 'Parar'; else semSom();
  }
  function semSom() { jogo.fala('Este navegador não toca sons. Tente no Chrome ou no Safari.', true); }
  function confere() {
    if (acertou) return; if (f.tipo === 'toca') return; var msg = '', r, s, falta = 0, sobra = 0, onde = '';
    if (f.tipo === 'regra') msg = f.ok(lic);
    else {
      f.r.forEach(function (r) { for (s = 0; s < 8; s++) { if (f.a[r][s] && !lic[r][s]) { falta++; onde = onde || nomeLinha(r, 0); } if (!f.a[r][s] && lic[r][s]) sobra++; } });
      if (falta || sobra) { tent++; msg = tent < 2 ? 'Ainda não. Ouça o modelo e depois o seu: o que mudou?' : (falta ? 'Falta ' + falta + (falta > 1 ? ' sons' : ' som') + ', veja a linha ' + onde + '. ' : '') + (sobra ? 'Tem ' + sobra + (sobra > 1 ? ' sons a mais.' : ' som a mais.') : ''); }
    }
    if (msg) { jogo.fala(msg, true); return; }
    acertou = true; para(); jogo.fala('Isso! Ouça como ficou.'); ouve(lic, 'meu'); jogo.venceu();
  }
  function tocaJunto() {
    if (cb) { para(); return; }
    taps = []; var esp = [], b = $('juntoIni'), n = 0, ok;
    ok = toca({ passos: function () { return [0, 1, 2, 3, 4, 5, 6, 7]; }, bpm: function () { return 84; }, voltas: 4, espera: .5,
      som: function (s, t, i, v) { if (s % 2 === 0) som(5, t, LIC, v === 0 ? 1 : .8); if (f.a[7][s] && v < 2) som(7, t, LIC, v ? .5 : 1); if (f.a[7][s] && v > 0) esp.push(t); if (f.a[7][s]) n++; },
      viu: function (s, i, v) { gA.cursor(s); $('luzinha').className = 'luzinha' + (f.a[7][s] ? ' on' : ''); jogo.fala(v === 0 ? 'Escute…' : v === 1 ? 'Agora você! Toque junto.' : 'Continue, a banda está com você.'); },
      fim: function () { solta(); var usados = {}, certos = 0; taps.forEach(function (t) { var m = -1, d = .19; esp.forEach(function (e, k) { if (!usados[k] && Math.abs(e - t) < d) { d = Math.abs(e - t); m = k; } }); if (m >= 0) { usados[m] = 1; certos++; } });
        var extra = taps.length - certos;
        if (certos / esp.length >= .7 && extra <= 4) { acertou = true; jogo.fala('Você acertou ' + certos + ' de ' + esp.length + ' batidas!'); jogo.venceu(); }
        else jogo.fala('Você acertou ' + certos + ' de ' + esp.length + '. ' + (extra > 4 ? 'Toque só nas batidas marcadas. ' : '') + 'Tente balançar o corpo antes de começar.', true); taps = null; },
      parou: function () { solta(); taps = null; } });
    function solta() { b.textContent = 'Começar'; gA.cursor(-1); $('luzinha').className = 'luzinha'; }
    if (ok) b.textContent = 'Parar'; else semSom();
  }
  function bateJunto(e) { if (e) e.preventDefault(); liga(); som(7, 0, LIC); if (taps && ac) taps.push(agora()); var b = $('bate'); b.classList.add('bateu'); setTimeout(function () { b.classList.remove('bateu'); }, 110); }
  $('bate').addEventListener('pointerdown', bateJunto);
  $('modelo').onclick = function () { ouve(f.a || f.fixo, 'modelo'); }; $('meu').onclick = function () { ouve(lic, 'meu'); };
  $('conferir').onclick = confere; $('juntoIni').onclick = tocaJunto;
  $('limparA').onclick = function () { if (acertou) return; para(); novaLicao(); };
  function novaLicao() {
    var r, s; lic = vazia(8); if (f.fixo) for (r = 0; r < 8; r++) for (s = 0; s < 8; s++) lic[r][s] = f.fixo[r][s];
    if (f.tipo === 'toca') lic = f.a;
    gA.poe(lic, 0, f.r, 0, f.tipo === 'toca' ? function () { return true; } : f.fixo ? function (r, s) { return s < 4; } : null);
  }
  var jogo = window.JG({
    chave: 'maker-banda', fases: F, fim: ['Você já sabe o bastante para compor!', 'Agora a música é sua.', 'Compor a minha música'], depois: function () { aba('compor'); },
    abrir: function (x) {
      para(); f = x; tent = 0; acertou = false; novaLicao(); var t = f.tipo === 'toca';
      $('ctlCopia').hidden = t; $('ctlToca').hidden = !t; $('modelo').hidden = !f.a && !f.fixo;
      jogo && jogo.fala(t ? 'Aperte Começar. Use o botão grande, ou a barra de espaço.' : f.tipo === 'regra' ? 'Aqui não há resposta única. Invente, ouça e confira.' : 'Ouça o modelo quantas vezes quiser. Toque nas casas para colocar os sons.');
    }
  });

  /* ================= COMPOR ================= */
  var gravando = false, tudo = false, passoVivo = -1, tPasso = 0;
  var gC = Grade($('gradeC'), function () { guarda(); partes(); }, function (r) {
    som(r, 0);
    if (gravando && cb && cb.compor) { /* grava ao vivo na casa mais próxima */
      var dur = 30 / obra.bpm, s = passoVivo + (agora() - tPasso > dur / 2 ? 1 : 0), k = Math.floor(passoVivo / 8);
      if (s >= (k + 1) * 8 || s > 31) s = tudo ? s % 32 : k * 8; if (Math.floor(s / 8) === parte) gC.marca(r, s % 8, true); else obra.g[r][s] = 1; guarda(); partes();
    }
  });
  function mostraC() { gC.poe(obra.g, parte * 8, TUDO, obra.e); partes(); $('bpm').value = obra.bpm; $('bpmN').textContent = obra.bpm; marca('timbre', obra.t); marca('escala', obra.e); }
  function partes() { var h = '', k; for (k = 0; k < 4; k++) h += '<button type="button" data-k="' + k + '" class="' + (k === parte ? 'sel' : '') + (temNota(obra.g, k) ? ' cheia' : '') + '" aria-pressed="' + (k === parte) + '">Parte ' + (k + 1) + '</button>'; $('partes').innerHTML = h; }
  function marca(id, v) { var a = $(id).querySelectorAll('button'), i; for (i = 0; i < a.length; i++) { var s = +a[i].getAttribute('data-v') === v; a[i].className = s ? 'sel' : ''; a[i].setAttribute('aria-pressed', s); } }
  function diz(t, r) { $('falaC').className = 'fala' + (r ? ' ruim' : ''); $('falaC').textContent = t; }
  $('partes').addEventListener('click', function (e) { var k = e.target.getAttribute('data-k'); if (k === null) return; parte = +k; mostraC(); });
  $('timbre').addEventListener('click', function (e) { var v = e.target.getAttribute('data-v'); if (v === null) return; obra.t = +v; marca('timbre', obra.t); guarda(); liga(); if (!cb) som(1, 0); });
  $('escala').addEventListener('click', function (e) { var v = e.target.getAttribute('data-v'); if (v === null) return; obra.e = +v; guarda(); mostraC(); diz(obra.e ? 'As notas mudaram: agora a música soa mais séria.' : 'As notas mudaram: agora a música soa mais alegre.'); });
  $('bpm').addEventListener('input', function () { obra.bpm = +this.value; $('bpmN').textContent = obra.bpm; guarda(); });
  function tocaObra(t) {
    if (cb && cb.compor && tudo === t) { para(); return; }
    var ok; tudo = t;
    ok = toca({ compor: 1, passos: function () { if (tudo) return ordem(obra); var l = [], s; for (s = 0; s < 8; s++) l.push(parte * 8 + s); return l; }, bpm: function () { return obra.bpm; },
      som: function (s, x) { for (var r = 0; r < 8; r++) if (obra.g[r][s]) som(r, x); }, viu: function (s, i, v, x) { passoVivo = s; tPasso = x; var k = Math.floor(s / 8); if (tudo && k !== parte) { parte = k; mostraC(); } gC.cursor(k === parte ? s % 8 : -1); },
      parou: soltaC, fim: soltaC });
    if (!ok) { diz(AC ? 'A música está vazia. Toque nas casas para colocar os primeiros sons.' : 'Este navegador não toca sons. Tente no Chrome ou no Safari.', true); return; }
    $('tocaP').textContent = t ? 'Tocar a parte' : 'Parar'; $('tocaT').textContent = t ? 'Parar' : 'Tocar tudo';
    diz('Tocando. Mude as casas à vontade: você ouve na volta seguinte.');
  }
  function soltaC() { $('tocaP').textContent = 'Tocar a parte'; $('tocaT').textContent = 'Tocar tudo'; gC.cursor(-1); grava(false); }
  function grava(v) { gravando = v; $('grava').classList[v ? 'add' : 'remove']('rec'); $('grava').setAttribute('aria-pressed', v); $('grava').textContent = v ? 'Gravando…' : 'Gravar ao vivo'; }
  $('tocaP').onclick = function () { tocaObra(false); }; $('tocaT').onclick = function () { tocaObra(true); };
  $('grava').onclick = function () { if (gravando) { grava(false); diz('Gravação parada. O que você tocou ficou na grade.'); return; } if (!cb) tocaObra(false); if (cb) { grava(true); diz('Gravando! Toque nos nomes à esquerda, no ritmo. Cada toque vai para a grade.'); } };
  $('copia').onclick = function () { var k = (parte + 1) % 4, r, s; for (r = 0; r < 8; r++) for (s = 0; s < 8; s++) obra.g[r][k * 8 + s] = obra.g[r][parte * 8 + s]; diz('Parte ' + (parte + 1) + ' copiada para a parte ' + (k + 1) + '. Mude alguma coisa nela.'); parte = k; guarda(); mostraC(); };
  $('limpaC').onclick = function () { for (var r = 0; r < 8; r++) for (var s = 0; s < 8; s++) obra.g[r][parte * 8 + s] = 0; guarda(); mostraC(); diz('Parte ' + (parte + 1) + ' limpa.'); };
  $('manda').onclick = function () {
    var u = 'https://www.ateliemaker.com/jogo/banda/#m=' + codifica(obra), i = $('elo'); i.value = u; i.hidden = false; i.focus(); i.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
    diz(ok ? 'Link copiado! Cole numa mensagem: quem abrir ouve a sua música.' : 'Copie o link abaixo: quem abrir ouve a sua música.');
  };
  $('aoPalco').onclick = function () { qual = 0; aba('palco'); };

  /* ================= PERFORMAR ================= */
  var tela = $('pista'), cx = tela.getContext('2d'), DPR = Math.min(2, window.devicePixelRatio || 1), W = 640, H = 340, ALVO = 284, VEL = 250;
  tela.width = W * DPR; tela.height = H * DPR; cx.scale(DPR, DPR);
  var LANE = [3, 3, 3, 2, 2, -1, 1, 0], LC = ['#ffffff', '#f3a9a0', '#4aa3cf', '#ecc92a'], TEC = ['D', 'F', 'J', 'K'], SOLO = [4, 2, 1, 0];
  var qual = 1, facil = true, show = null; /* começa numa música pronta, a não ser que a pessoa já tenha composto */
  (function () { var n = 0; obra.g.forEach(function (l) { l.forEach(function (x) { n += x; }); }); if (n > 7) qual = 0; })();
  function escolhas() {
    var h = '', l = ['Minha música'].concat(DEMOS.map(function (d) { return d.nome; })); l.forEach(function (n, i) { h += '<button type="button" data-v="' + i + '">' + n + '</button>'; }); $('musicas').innerHTML = h; marca('musicas', qual); marca('nivel', facil ? 0 : 1);
  }
  $('musicas').addEventListener('click', function (e) { var v = e.target.getAttribute('data-v'); if (v === null || show) return; qual = +v; escolhas(); });
  $('nivel').addEventListener('click', function (e) { var v = e.target.getAttribute('data-v'); if (v === null || show) return; facil = v === '0'; escolhas(); });
  function dizP(t, r) { $('falaP').className = 'fala' + (r ? ' ruim' : ''); $('falaP').textContent = t; }
  function monta(o, soFortes) { /* transforma a grade em notas que descem */
    var l = ordem(o), dur = 30 / o.bpm, notas = [], passos = [], alvo = Math.max(48, l.length), k = 0, i;
    if (!l.length) return null; while (passos.length < alvo) passos = passos.concat(l);
    passos.forEach(function (s, i) { var c = {}, r; for (r = 0; r < 8; r++) if (o.g[r][s] && LANE[r] >= 0 && (!soFortes || s % 2 === 0 || r === 7)) (c[LANE[r]] = c[LANE[r]] || []).push(r); for (k in c) notas.push({ t: i * dur, l: +k, r: c[k] }); });
    return { o: o, dur: dur, passos: passos, notas: notas };
  }
  function comeca() {
    if (show) { termina(true); return; }
    para(); if (!liga()) { dizP('Este navegador não toca sons. Tente no Chrome ou no Safari.', true); return; }
    var o = qual ? DEMOS[qual - 1].o : obra, m = monta(o, facil); if (m && m.notas.length < 8) m = monta(o, false);
    if (!m || m.notas.length < 8) { dizP('A sua música ainda tem poucos sons para tocar. Coloque mais alguns em Compor, ou escolha outra música.', true); return; }
    m.t0 = ac.currentTime + 1.6 + m.dur * 2; m.prox = -4; m.en = 45; m.certos = 0; m.combo = 0; m.maior = 0; m.solo = 0; m.soloT = {}; m.fx = []; m.soloIni = m.passos.length; m.fim = m.soloIni + 16;
    show = m; $('comeca').textContent = 'Parar'; $('fimP').hidden = true; dizP('Toque quando a bola chegar no círculo.'); var ps = $('pads').getBoundingClientRect(), cs = $('cena').getBoundingClientRect(); if (ps.bottom > window.innerHeight || cs.top < 0) $('cena').parentNode.scrollIntoView({ block: 'center' });
    show.tic = setInterval(banda, 25); requestAnimationFrame(desenha);
  }
  function banda() { /* contagem, chimbal e acompanhamento do solo */
    var m = show, t, r, s; if (!m) return;
    while ((t = m.t0 + m.prox * m.dur * (m.prox < 0 ? 2 : 1)) < ac.currentTime + .15) {
      if (m.prox < 0) som(5, t, m.o, 1.6);
      else if (m.prox < m.soloIni) { s = m.passos[m.prox]; if (m.o.g[5][s] || m.prox % 2 === 0) som(5, t, m.o, m.o.g[5][s] ? 1 : .5); }
      else if (m.prox < m.fim) { s = m.passos[m.prox % 8]; for (r = 5; r < 8; r++) if (m.o.g[r][s]) som(r, t, m.o, .9); if (m.prox % 2 === 0) som(5, t, m.o, .6); }
      else if (m.prox === m.fim) { [4, 2, 1, 7].forEach(function (r) { som(r, t, m.o); }); }
      else return; m.prox++;
    }
  }
  function bate(l) {
    var p = $('pads').children[l]; p.classList.add('bateu'); setTimeout(function () { p.classList.remove('bateu'); }, 110);
    var m = show; if (!m) { liga(); som([7, 6, 4, 1][l], 0); return; }
    var t = agora() - m.t0, mel = null, d = .17, i, n;
    if (t > m.soloIni * m.dur - .1) { if (t > m.fim * m.dur) return; som(SOLO[l], 0, m.o, 1.2); var q = Math.round(t / m.dur); if (Math.abs(t - q * m.dur) < .1 && !m.soloT[q]) { m.soloT[q] = 1; m.solo++; m.en = Math.min(100, m.en + 4); } m.fx.push({ l: l, t: t, ok: 2 }); return; }
    for (i = 0; i < m.notas.length; i++) { n = m.notas[i]; if (n.l === l && !n.f && Math.abs(n.t - t) < d) { d = Math.abs(n.t - t); mel = n; } }
    if (mel) { mel.f = 1; mel.r.forEach(function (r) { som(r, 0, m.o); }); m.certos++; m.combo++; m.maior = Math.max(m.maior, m.combo); m.en = Math.min(100, m.en + (d < .07 ? 5 : 3)); m.fx.push({ l: l, t: t, ok: d < .07 ? 2 : 1 }); }
    else { m.combo = 0; m.en = Math.max(0, m.en - 2); m.fx.push({ l: l, t: t, ok: 0 }); }
  }
  function publico(en, tempo) { var a = $('plateia').children, k = Math.round(en / 100 * a.length), i; for (i = 0; i < a.length; i++) a[i].setAttribute('class', i < k ? 'acesa' : ''); if (tempo !== undefined) $('musico').setAttribute('class', tempo % 2 ? 'cima' : 'baixo'); }
  function fundo() { cx.fillStyle = '#1e1f1d'; cx.fillRect(0, 0, W, H); for (var l = 0; l < 4; l++) { cx.fillStyle = l % 2 ? '#262724' : '#2d2e2a'; cx.fillRect(l * 160, 0, 160, H); cx.lineWidth = 5; cx.strokeStyle = LC[l]; cx.beginPath(); cx.arc(l * 160 + 80, ALVO, 31, 0, 7); cx.stroke(); cx.fillStyle = LC[l]; cx.globalAlpha = .75; cx.font = '600 20px "IBM Plex Mono",monospace'; cx.textAlign = 'center'; cx.fillText(TEC[l], l * 160 + 80, ALVO + 7); cx.globalAlpha = 1; } }
  function letreiro(t, y, tam, c) { cx.font = '400 ' + tam + 'px "Bagel Fat One",sans-serif'; cx.textAlign = 'center'; cx.fillStyle = c || '#ecc92a'; cx.fillText(t, W / 2, y); }
  function desenha() {
    var m = show; fundo(); if (!m) { letreiro('Escolha a música e comece', 150, 34); return; }
    var t = agora() - m.t0, i, n, y, x;
    for (i = 0; i < m.notas.length; i++) {
      n = m.notas[i]; if (n.f) continue; y = ALVO - (n.t - t) * VEL; if (y < -40) break;
      if (t - n.t > .18) { n.f = 2; m.combo = 0; m.en = Math.max(0, m.en - 4); continue; }
      x = n.l * 160 + 80; cx.fillStyle = LC[n.l]; cx.beginPath(); cx.arc(x, y, 25, 0, 7); cx.fill(); cx.fillStyle = '#1e1f1d'; cx.beginPath(); cx.arc(x, y, 8, 0, 7); cx.fill();
    }
    m.fx = m.fx.filter(function (e) { return t - e.t < .35; }); m.fx.forEach(function (e) { var p = (t - e.t) / .35; cx.globalAlpha = 1 - p; cx.lineWidth = 7; cx.strokeStyle = e.ok ? LC[e.l] : '#e5483b'; cx.beginPath(); cx.arc(e.l * 160 + 80, ALVO, 31 + p * (e.ok ? 38 : 8), 0, 7); cx.stroke(); cx.globalAlpha = 1; if (e.ok === 2) { cx.fillStyle = '#fff'; cx.font = '400 21px "Bagel Fat One",sans-serif'; cx.fillText('Na mosca!', e.l * 160 + 80, ALVO - 46 - p * 20); } });
    if (t < 0) letreiro(t < -m.dur * 2 * 4 ? 'Prepare-se…' : String(Math.max(1, Math.ceil(-t / (m.dur * 2)))), 170, 78);
    else if (t > m.soloIni * m.dur - .3 && t < m.fim * m.dur) { letreiro('SOLO!', 120, 74); letreiro('Toque o que quiser, no ritmo', 162, 27, '#fff'); }
    else if (m.combo > 4) letreiro(m.combo + ' seguidas', 44, 27);
    publico(m.en, t > 0 ? Math.floor(t / (m.dur * 2)) : 0);
    if (t > m.fim * m.dur + 1.1) { termina(); return; }
    requestAnimationFrame(desenha);
  }
  function termina(cedo) {
    var m = show; if (!m) return; clearInterval(m.tic); show = null; $('comeca').textContent = 'Começar o show'; fundo(); letreiro(cedo ? 'Show pausado' : 'Obrigado, público!', 160, 44);
    if (cedo) { dizP('Quando quiser, comece de novo.'); publico(45); return; }
    var pc = Math.round(m.certos / m.notas.length * 100), e = pc >= 85 ? 3 : pc >= 55 ? 2 : 1, v = $('fimP'), i, h = '';
    for (i = 0; i < 3; i++) h += '<span class="' + (i < e ? 'acesa' : '') + '"></span>';
    v.innerHTML = '<div class="notas" role="img" aria-label="' + e + ' de 3 lâmpadas">' + h + '</div><h2>' + (e === 3 ? 'O público pediu bis!' : e === 2 ? 'Que show bonito!' : 'Todo artista começa assim.') + '</h2><p>Você acertou ' + pc + '% das notas, com ' + m.maior + ' seguidas, e fez um solo de ' + m.solo + (m.solo === 1 ? ' nota' : ' notas') + ' no ritmo.' + (e === 3 && facil ? ' Tente agora o nível Completo.' : '') + '</p>'; v.hidden = false; if (v.getBoundingClientRect().bottom > window.innerHeight) v.scrollIntoView({ block: 'center' });
    dizP(e === 1 ? 'Dica: ouça a música em Compor antes de tocar.' : 'Quer mais? Mude a sua música em Compor e volte ao palco.');
  }
  $('comeca').onclick = comeca;
  $('pads').addEventListener('pointerdown', function (e) { var b = e.target; while (b && b.tagName !== 'BUTTON' && b !== this) b = b.parentNode; if (b && b.tagName === 'BUTTON') { e.preventDefault(); bate(+b.getAttribute('data-l')); } });
  tela.addEventListener('pointerdown', function (e) { if (!show) return; e.preventDefault(); var r = tela.getBoundingClientRect(); bate(Math.max(0, Math.min(3, Math.floor((e.clientX - r.left) / r.width * 4)))); });
  document.addEventListener('keydown', function (e) {
    if (e.repeat || e.ctrlKey || e.metaKey || /INPUT/.test(e.target.tagName)) return; var k = (e.key || '').toUpperCase(), i = TEC.indexOf(k);
    if (onde === 'palco' && i >= 0) { e.preventDefault(); bate(i); }
    if (onde === 'aprender' && f.tipo === 'toca' && k === ' ' && taps) { e.preventDefault(); bateJunto(); }
  });

  /* ---------- abas ---------- */
  var onde = 'aprender';
  function aba(n) {
    if (show) termina(true); para(); onde = n; var a = $('abas').querySelectorAll('button'), i;
    for (i = 0; i < a.length; i++) { var s = a[i].getAttribute('data-a') === n; a[i].setAttribute('aria-selected', s); $('s-' + a[i].getAttribute('data-a')).hidden = !s; }
    if (n === 'compor') mostraC(); if (n === 'palco') { escolhas(); fundo(); letreiro('Escolha a música e comece', 150, 34); publico(45); }
  }
  $('abas').addEventListener('click', function (e) { var n = e.target.getAttribute('data-a'); if (n) aba(n); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) { if (show) termina(true); para(); } });
  window.__banda = { fases: F, vai: function (k) { jogo.vai(k); }, poe: function (g) { for (var r = 0; r < 8; r++) for (var s = 0; s < 8; s++) lic[r][s] = g[r][s]; gA.pinta(); }, confere: confere, obra: function () { return obra; }, cod: codifica, dec: decodifica, show: function () { return show; }, bate: bate, agora: agora, tap: bateJunto, ligado: function () { return !!cb; } };
  if (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) $('mudo').hidden = false;
  jogo.comecar(); aba(veioLink ? 'compor' : 'aprender'); if (veioLink) diz('Esta música veio de um link. Toque para ouvir, mude o que quiser.');
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (onde === 'palco' && !show) aba('palco'); });
})();
