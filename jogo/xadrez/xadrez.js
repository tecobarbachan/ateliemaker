/* Xadrez Maker: lições, partida contra o computador e partida a dois. As regras ficam em regras.js. */
(function () {
  'use strict';
  var X = XADREZ, $ = function (i) { return document.getElementById(i); };
  var NOMES = ['', 'peão', 'cavalo', 'bispo', 'torre', 'dama', 'rei'], LET = ['', '', 'C', 'B', 'T', 'D', 'R'], FEM = { 4: 1, 5: 1 };
  function art(x) { return (FEM[x] ? 'a ' : 'o ') + NOMES[x]; }

  /* ---------- peças desenhadas: peão com cabeça de parafuso, torre de papelão, rei com lâmpada ---------- */
  var CORPO = ['',
    '<path d="M41 45H59L68 79H32Z"/><circle cx="50" cy="32" r="16"/><path class="t" d="M42 38L58 26"/>',
    '<path d="M33 79C32 64 44 58 47 48C40 54 33 57 28 52C23 47 26 42 32 36C36 31 37 25 43 21L44 11L54 18C71 22 78 44 71 79Z"/><circle class="o" cx="47" cy="32" r="3.6"/><path class="t" d="M59 30C64 38 65 48 63 58"/>',
    '<path d="M43 59H57L67 79H33Z"/><path d="M50 15C65 28 67 43 58 55H42C33 43 35 28 50 15Z"/><rect x="37" y="53" width="26" height="8" rx="3"/><circle cx="50" cy="12" r="5"/><path class="t" d="M53 27L60 38"/>',
    '<path d="M27 17H40V26H45V17H55V26H60V17H73V41H66L69 79H31L34 41H27Z"/><path class="t" d="M35 41H65M50 52V66"/>',
    '<path d="M33 62H67L69 79H31Z"/><path d="M22 28L36 45L41 21L50 43L59 21L64 45L78 28L69 65H31Z"/><circle cx="22" cy="25" r="5"/><circle cx="41" cy="18" r="5"/><circle cx="59" cy="18" r="5"/><circle cx="78" cy="25" r="5"/><path class="t" d="M36 71H64"/>',
    '<path d="M34 62H66L69 79H31Z"/><path d="M50 45C43 34 27 35 27 47C27 55 33 60 34 65H66C67 60 73 55 73 47C73 35 57 34 50 45Z"/><path d="M45 30H55V38H45Z"/><path class="luz" d="M50 7A12 12 0 0 1 56 29H44A12 12 0 0 1 50 7Z"/><path class="t" d="M36 71H64"/>'];
  function peca(x) { return '<svg class="pc ' + (x > 0 ? 'br' : 'pr') + '" viewBox="0 0 100 100" aria-hidden="true">' + CORPO[Math.abs(x)] + '<rect x="24" y="78" width="52" height="11" rx="4"/></svg>'; }
  var CAIXA = '<svg class="pc cx" viewBox="0 0 100 100" aria-hidden="true"><rect x="18" y="22" width="64" height="60" rx="4"/><path d="M42 22V44H58V22" /></svg>', LAMP = '<svg class="pc lp" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 22A21 21 0 0 1 61 61V68H39V61A21 21 0 0 1 50 22Z"/><path d="M41 76H59M50 6V12M20 18L25 23M80 18L75 23M10 45H17M90 45H83"/></svg>';

  /* ---------- tabuleiro ---------- */
  function Tab(el, op) { /* op: estado(), pode(q), destinos(q), move(f,t) , extra(q), marca() */
    var sel = -1, virado = false, pegou = false, eu = {};
    eu.desenha = function (m) {
      var e = op.estado(), h = '', l, c, q, x, k, d = sel >= 0 ? op.destinos(sel) : [], mk = op.marca ? op.marca() : {}, foco = document.activeElement && el.contains(document.activeElement) ? document.activeElement.getAttribute('data-q') : null, em = X.xeque(e, e.v) ? e.k[e.v] : -1;
      for (l = 0; l < 8; l++) for (c = 0; c < 8; c++) {
        q = (virado ? l : 7 - l) * 16 + (virado ? 7 - c : c); x = e.b[q]; k = ((q >> 4) + q) & 1; var ex = op.extra ? op.extra(q) : '';
        h += '<button type="button" class="cs ' + (k ? 'cl' : 'es') + (q === sel ? ' sel' : '') + (d.indexOf(q) >= 0 ? (x ? ' tm' : ' vai') : '') + (mk.de === q || mk.para === q ? ' ult' : '') + (mk.d1 === q || mk.d2 === q ? ' dica' : '') + (q === em ? ' xq' : '') + '" data-q="' + q + '" aria-label="' + X.nome(q) + (x ? ', ' + NOMES[Math.abs(x)] + (x > 0 ? ' branc' : ' pret') + (FEM[Math.abs(x)] ? 'a' : 'o') : '') + (ex === LAMP ? ', lâmpada' : '') + '">'
          + (c === 0 ? '<i class="cn">' + ((q >> 4) + 1) + '</i>' : '') + (l === 7 ? '<i class="cl2">' + 'abcdefgh'.charAt(q & 7) + '</i>' : '') + (ex === LAMP || !x ? ex : '') + (x ? (ex && ex !== LAMP ? ex : peca(x)) : '') + '</button>';
      }
      el.innerHTML = h; if (foco !== null) { var f = el.querySelector('[data-q="' + foco + '"]'); if (f) f.focus({ preventScroll: true }); }
      if (m) { desliza(m.f, m.t); if (m.fl === 2) desliza(m.t > m.f ? m.f + 3 : m.f - 4, m.t > m.f ? m.f + 1 : m.f - 1); }
    };
    function desliza(f, t) { var c = el.querySelector('[data-q="' + t + '"]'), p = c && c.querySelector('.pc:last-child'), s = virado ? -1 : 1; if (!p) return; p.style.transition = 'none'; p.style.transform = 'translate(' + ((f & 7) - (t & 7)) * s * 100 + '%,' + ((t >> 4) - (f >> 4)) * s * 100 + '%)'; c.style.zIndex = 3; p.getBoundingClientRect(); p.style.transition = ''; p.style.transform = ''; setTimeout(function () { c.style.zIndex = ''; }, 260); }
    function casaDe(n) { while (n && n !== el && n.nodeName !== 'BUTTON') n = n.parentNode; return n && n !== el && n.nodeName === 'BUTTON' ? +n.getAttribute('data-q') : -1; }
    function age(q) { if (sel >= 0 && op.destinos(sel).indexOf(q) >= 0) { var f = sel; sel = -1; op.move(f, q); return; } sel = op.pode(q) && q !== sel ? q : -1; eu.desenha(); }
    el.addEventListener('mousedown', function (ev) { var q = casaDe(ev.target); pegou = false; if (q >= 0 && op.pode(q) && q !== sel) { sel = q; pegou = true; eu.desenha(); ev.preventDefault(); } });
    el.addEventListener('mouseup', function (ev) { var q = casaDe(ev.target); if (q < 0 || q === sel || !pegou) return; if (sel >= 0 && op.destinos(sel).indexOf(q) >= 0) age(q); });
    el.addEventListener('click', function (ev) { var q = casaDe(ev.target); if (q < 0) return; if (pegou && q === sel) { pegou = false; return; } pegou = false; age(q); });
    el.addEventListener('keydown', function (ev) { var p = { ArrowUp: -8, ArrowDown: 8, ArrowLeft: -1, ArrowRight: 1 }[ev.key], b = el.children, i; if (!p) return; i = Array.prototype.indexOf.call(b, document.activeElement); if (i < 0) return; ev.preventDefault(); if ((p === -1 && i % 8 === 0) || (p === 1 && i % 8 === 7)) return; if (b[i + p]) b[i + p].focus(); });
    eu.vira = function (v) { virado = v === undefined ? !virado : v; sel = -1; eu.desenha(); }; eu.solta = function () { sel = -1; }; return eu;
  }

  /* ---------- sons curtos ---------- */
  var ac = null, mudo = false; try { mudo = localStorage.getItem('maker-xadrez-mudo') === '1'; } catch (e) {}
  function toc(f, d) { if (mudo) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running' && ac.resume) ac.resume(); var t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .55, t + (d || .08)); g.gain.setValueAtTime(.25, t); g.gain.exponentialRampToValueAtTime(.001, t + (d || .08)); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + .3); } catch (e) {} }

  /* ================= APRENDER ================= */
  var F = [
    { nome: 'A torre', fen: '8/8/8/8/8/8/8/R7 w - - 0 1', luz: 'a6 f6 f2', max: 3, m: 'Acenda as três lâmpadas. A torre anda em linha reta, quantas casas quiser.', ap: 'A torre é uma caixa de papelão: vai para frente, para trás e para os lados.' },
    { nome: 'O bispo', fen: '8/8/8/8/8/8/8/2B5 w - - 0 1', luz: 'g5 d8 a5', max: 3, m: 'O bispo anda só na diagonal, quantas casas quiser.', ap: 'Quem começa na casa clara nunca pisa na escura. Por isso cada lado tem dois bispos.' },
    { nome: 'A dama', fen: '8/8/8/8/8/8/8/3Q4 w - - 0 1', luz: 'd7 h3 b3', max: 3, m: 'A dama anda como a torre e como o bispo.', ap: 'É a peça mais forte do tabuleiro. Cuide bem dela.' },
    { nome: 'O rei', fen: '8/8/8/8/8/8/8/4K3 w - - 0 1', luz: 'f2 g3 g5', max: 4, m: 'O rei anda uma casa de cada vez, em qualquer direção.', ap: 'O rei é lento, mas é o mais importante: sem ele o jogo acaba.' },
    { nome: 'O cavalo', fen: '8/8/8/8/8/8/8/1N6 w - - 0 1', luz: 'c3 e4 g5', max: 3, m: 'O cavalo anda em L: duas casas para um lado e uma para o outro.', ap: 'A cada pulo, o cavalo troca a cor da casa.' },
    { nome: 'O pulo do cavalo', fen: '8/8/8/3PPP2/3PNP2/3PPP2/8/8 w - - 0 1', cx: 1, so: 2, luz: 'f6 h5 g3', max: 3, m: 'O cavalo está cercado de caixas. E agora?', ap: 'O cavalo é a única peça que pula por cima das outras.' },
    { nome: 'O peão', fen: '8/8/4p3/8/8/3p4/4P3/8 w - - 0 1', luz: 'd3 e6 e8', max: 6, m: 'O peão anda para a frente, mas captura na diagonal. Leve o peão até o fim.', ap: 'Quem chega ao outro lado vira outra peça. Quase sempre, uma dama.' },
    { nome: 'Xeque', fen: '4k3/8/8/8/8/8/R7/4K3 w - - 0 1', m: 'Ataque o rei preto em um lance.', ap: 'Xeque é um aviso: o rei está sendo atacado e precisa se salvar.', ok: function (e) { return X.xeque(e, -1); }, nao: 'O rei preto continua tranquilo. A torre precisa mirar nele, em linha reta.' },
    { nome: 'Sair do xeque', fen: '4r1k1/5ppp/8/1B6/8/8/3P1P2/4K3 w - - 0 1', m: 'O teu rei está em xeque! Dá para fugir ou bloquear, mas aqui há algo melhor: capture quem ataca.', ap: 'São três saídas: fugir, bloquear ou capturar. Olhe sempre as três.', ok: function (e, m) { return !!m.c; }, nao: 'Isso salva o rei, mas dá para fazer melhor. Quem consegue capturar a torre preta?' },
    { nome: 'O roque', fen: '4k3/8/8/8/8/8/5PPP/4K2R w K - 0 1', m: 'Proteja o rei: mova o rei duas casas na direção da torre.', ap: 'No roque, duas peças se movem juntas. Só vale se nenhuma das duas saiu do lugar e o caminho está livre.', ok: function (e, m) { return m.fl === 2; }, nao: 'Quase. Toque no rei e leve ele duas casas para o lado da torre.' },
    { nome: 'Xeque-mate', fen: '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', m: 'O rei preto está preso atrás dos próprios peões. Termine o jogo em um lance.', ap: 'Xeque-mate: o rei está atacado e não tem saída. Fim de jogo!', ok: mate, nao: 'Ainda há saída para o rei preto. Procure um ataque na última linha.' },
    { nome: 'Dama e rei', fen: '7k/8/6K1/8/8/8/8/3Q4 w - - 0 1', m: 'O rei e a dama trabalham juntos. Dê xeque-mate em um lance.', ap: 'Sozinha a dama dá xeque. Com o rei ajudando, dá mate.', ok: mate, nao: 'O rei preto ainda escapa. O teu rei já cuida de três casas: a dama precisa atacar a linha dele.' }
  ];
  function mate(e) { return X.xeque(e, e.v) && !X.legais(e).length; }
  var f, le, luz, usados, venceu, ultA, tA = Tab($('tabA'), {
    estado: function () { return le; }, pode: function (q) { return !venceu && le.b[q] > 0 && (!f.so || le.b[q] === f.so); }, destinos: function (q) { return X.legais(le).filter(function (m) { return m.f === q; }).map(function (m) { return m.t; }); },
    extra: function (q) { return luz.indexOf(q) >= 0 ? LAMP : f.cx && le.b[q] === 1 ? CAIXA : ''; }, marca: function () { return ultA || {}; }, move: moveA
  });
  function moveA(a, b) {
    var m = X.legais(le).filter(function (m) { return m.f === a && m.t === b; })[0], i; X.faz(le, m); usados++; toc(330);
    if (f.ok) {
      if (f.ok(le, m)) { ganha(m); return; }
      tA.desenha(m); jogo.fala(f.nao, true); venceu = true; var eu1 = le; setTimeout(function () { if (le !== eu1) return; X.desfaz(le, m); venceu = false; tA.desenha(); }, 1100); return;
    }
    le.v = 1; le.ep = -1; ultA = { de: a, para: b }; i = luz.indexOf(b); if (i >= 0) { luz.splice(i, 1); toc(660, .16); }
    if (!luz.length) { ganha(m); return; } tA.desenha(m); var r = f.max - usados;
    if (r <= 0 || !X.legais(le).some(function (m) { return !f.so || le.b[m.f] === f.so; })) { jogo.fala('Ainda falta' + (luz.length > 1 ? 'm ' + luz.length + ' lâmpadas' : ' uma lâmpada') + '. Dá para fazer em ' + f.max + ' lances. Tente outra ordem.', true); venceu = true; var eu2 = le; setTimeout(function () { if (le === eu2) recomeca(true); }, 1700); } else jogo.fala((i >= 0 ? 'Acendeu! ' : '') + (r > 1 ? 'Restam ' + r + ' lances.' : 'Resta um lance.'));
  }
  function ganha(m) { venceu = true; tA.desenha(m); toc(880, .25); jogo.fala('Isso mesmo!'); jogo.venceu(); }
  function recomeca(quieto) { le = X.le(f.fen); luz = (f.luz || '').split(' ').filter(Boolean).map(X.casa); usados = 0; venceu = false; ultA = null; tA.solta(); tA.desenha(); if (!quieto) jogo && jogo.fala(f.ok ? 'Toque na peça e depois na casa.' : 'Você tem ' + f.max + ' lances. Toque na peça e depois na casa.'); }
  var jogo = window.JG({ chave: 'maker-xadrez', fases: F, fim: ['Você já sabe jogar!', 'Agora é hora da partida.', 'Jogar uma partida'], depois: function () { aba('jogar'); }, abrir: function (x) { f = x; recomeca(); } });
  $('deNovo').onclick = function () { if (!$('vitoria').hidden) $('vitoria').hidden = true; recomeca(); };

  /* ================= JOGAR ================= */
  var e, hist = [], vistas = {}, modo = 'pc', cor = 1, nivel = 0, pensando = null, acabou = '', dica = null, notas = [];
  var tJ = Tab($('tabJ'), {
    estado: function () { return e; }, pode: function (q) { return !acabou && !pensando && e.b[q] * e.v > 0 && (modo === '2' || e.v === cor); }, destinos: function (q) { return X.legais(e).filter(function (m) { return m.f === q; }).map(function (m) { return m.t; }); },
    marca: function () { var u = hist[hist.length - 1], r = u ? { de: u.f, para: u.t } : {}; if (dica) { r.d1 = dica.f; r.d2 = dica.t; } return r; },
    move: function (a, b) { var l = X.legais(e).filter(function (m) { return m.f === a && m.t === b; }); if (l.length > 1) { promove(l); return; } lance(l[0]); }
  });
  function promove(l) { var h = '<p>O peão chegou! Ele vira:</p>'; l.forEach(function (m, i) { h += '<button type="button" data-i="' + i + '" aria-label="' + NOMES[m.p] + '">' + peca(m.p * e.v) + '</button>'; }); $('promo').innerHTML = h; $('promo').hidden = false; $('promo').onclick = function (ev) { var b = ev.target; while (b && b.nodeName !== 'BUTTON' && b !== this) b = b.parentNode; if (b && b.nodeName === 'BUTTON') { $('promo').hidden = true; lance(l[+b.getAttribute('data-i')]); } }; $('promo').querySelector('button').focus(); }
  function escrito(m) { /* notação em português, antes de fazer o lance */
    var x = Math.abs(e.b[m.f]), s, ig; if (m.fl === 2) s = m.t > m.f ? 'O-O' : 'O-O-O'; else {
      s = LET[x]; if (x === 1) { if (m.c) s = X.nome(m.f).charAt(0); } else { ig = X.legais(e).filter(function (o) { return o.t === m.t && o.f !== m.f && e.b[o.f] === e.b[m.f]; }); if (ig.length) s += ig.every(function (o) { return (o.f & 7) !== (m.f & 7); }) ? X.nome(m.f).charAt(0) : ig.every(function (o) { return (o.f >> 4) !== (m.f >> 4); }) ? X.nome(m.f).charAt(1) : X.nome(m.f); }
      s += (m.c ? 'x' : '') + X.nome(m.t) + (m.p ? '=' + LET[m.p] : ''); }
    X.faz(e, m); if (X.xeque(e, e.v)) s += X.legais(e).length ? '+' : '#'; X.desfaz(e, m); return s;
  }
  function lance(m) {
    var quem = e.v, x = Math.abs(e.b[m.f]), k; notas.push(escrito(m)); X.faz(e, m); hist.push(m); k = X.chave(e); vistas[k] = (vistas[k] || 0) + 1; dica = null; tJ.solta(); toc(m.c ? 210 : 330, m.c ? .13 : .08);
    acabou = ''; var l = X.legais(e).length, xq = X.xeque(e, e.v), t;
    if (!l) acabou = xq ? 'mate' : 'afogado'; else if (X.pouco(e)) acabou = 'pouco'; else if (vistas[k] > 2) acabou = 'repete'; else if (e.m >= 100) acabou = 'cinquenta';
    tJ.desenha(m); lista(); salva();
    if (acabou) { fim(quem); return; }
    t = modo === 'pc' && quem !== cor ? 'O computador moveu ' + art(x) + ' para ' + X.nome(m.t) + (m.c ? ' e capturou ' + art(Math.abs(m.c)) : '') + '. ' : '';
    diz(t + (xq ? 'Xeque! ' + (modo === '2' ? 'O rei ' + lado(e.v) + ' precisa se salvar.' : e.v === cor ? 'Salve o seu rei.' : '') : modo === '2' ? 'Vez das ' + (e.v > 0 ? 'brancas.' : 'pretas.') : e.v === cor ? 'Sua vez.' : ''), xq && (modo === '2' || e.v === cor)); vez();
  }
  function lado(v) { return v > 0 ? 'branco' : 'preto'; }
  function fim(quem) {
    var h, p, eu = modo === 'pc' && quem === cor; if (acabou === 'mate') { h = modo === '2' ? 'Vitória das ' + (quem > 0 ? 'brancas!' : 'pretas!') : eu ? 'Xeque-mate! Você venceu.' : 'Xeque-mate do computador.'; p = eu ? (nivel < 2 ? 'Que tal subir o nível?' : 'Você venceu o nível mais difícil. Parabéns!') : modo === '2' ? 'Deem a mão e comecem outra.' : 'Volte algumas jogadas e tente outro caminho. Assim se aprende.'; if (eu) toc(880, .3); }
    else { h = 'Empate'; p = { afogado: 'Quem joga não está em xeque, mas não tem nenhum lance. Isso se chama rei afogado.', pouco: 'Sobraram poucas peças: ninguém consegue dar mate.', repete: 'A mesma posição apareceu três vezes.', cinquenta: 'Foram 50 lances de cada lado sem captura e sem mover peão.' }[acabou]; }
    diz(h); $('fimJ').innerHTML = '<h2>' + h + '</h2><p>' + p + '</p><button type="button">Nova partida</button>'; $('fimJ').hidden = false; $('fimJ').querySelector('button').onclick = nova; botoes();
  }
  function vez() { botoes(); if (acabou || modo !== 'pc' || e.v === cor) return; $('pensa').hidden = false; var minha = {}; pensando = minha; botoes(); setTimeout(function () { if (pensando !== minha) return; var c = X.le(X.escreve(e)), m = X.joga(c, nivel, vistas); if (pensando !== minha) return; pensando = null; $('pensa').hidden = true; m = X.legais(e).filter(function (o) { return o.f === m.f && o.t === m.t && o.p === m.p; })[0]; lance(m); }, 420); }
  function diz(t, r) { $('falaJ').className = 'fala' + (r ? ' ruim' : ''); $('falaJ').textContent = t; }
  function botoes() { $('volta').disabled = !hist.length || !!pensando || (modo === 'pc' && hist.length < 2 && cor < 0); $('dica').disabled = !!acabou || !!pensando || (modo === 'pc' && e.v !== cor); }
  function lista() { var h = '', i, s = { '1': '', '-1': '' }, pt = 0, c; for (i = 0; i < notas.length; i += 2) h += '<li><b>' + (i / 2 + 1) + '.</b> ' + notas[i] + (notas[i + 1] ? ' ' + notas[i + 1] : '') + '</li>'; $('lances').innerHTML = h || '<li>A partida ainda não começou.</li>'; $('lances').scrollTop = 1e5; c = hist.map(function (m) { return m.c; }).filter(Boolean).sort(function (a, b) { return Math.abs(b) - Math.abs(a); }); c.forEach(function (x) { s[x > 0 ? 1 : -1] += peca(x); pt += x > 0 ? -X.VAL[x] : X.VAL[-x]; }); $('cap').innerHTML = (s[-1] ? '<div>' + s[-1] + '</div>' : '') + (s[1] ? '<div>' + s[1] + '</div>' : ''); $('cap').hidden = !c.length; }
  function salva() { try { localStorage.setItem('maker-xadrez-partida', JSON.stringify({ l: hist.map(function (m) { return X.nome(m.f) + X.nome(m.t) + (m.p || ''); }), modo: modo, cor: cor, nivel: nivel })); } catch (x) {} }
  function zera() { pensando = null; $('pensa').hidden = true; e = X.le(X.INI); hist = []; notas = []; vistas = {}; vistas[X.chave(e)] = 1; acabou = ''; dica = null; $('fimJ').hidden = true; $('promo').hidden = true; tJ.vira(modo === 'pc' && cor < 0); }
  function nova() { zera(); lista(); salva(); diz(modo === '2' ? 'As brancas começam.' : cor > 0 ? 'Você joga com as brancas e começa.' : 'O computador joga com as brancas e começa.'); vez(); }
  function marca(id, v) { var a = $(id).querySelectorAll('button'), i, s; for (i = 0; i < a.length; i++) { s = a[i].getAttribute('data-v') === String(v); a[i].className = s ? 'sel' : ''; a[i].setAttribute('aria-pressed', s); } }
  function ops() { marca('modo', modo); marca('nivel', nivel); marca('cor', cor); $('soPc').hidden = modo === '2'; }
  function escolhe(id, fn) { $(id).addEventListener('click', function (ev) { var v = ev.target.getAttribute('data-v'); if (v === null) return; fn(v); ops(); }); }
  escolhe('modo', function (v) { if (v !== modo) { modo = v; nova(); } }); escolhe('nivel', function (v) { nivel = +v; salva(); if (!hist.length) return; diz('Nível mudado. A partida continua.'); }); escolhe('cor', function (v) { if (+v !== cor) { cor = +v; nova(); } });
  $('nova').onclick = nova; $('vira').onclick = function () { tJ.vira(); };
  $('volta').onclick = function () { var n = modo === 'pc' ? (e.v === cor ? 2 : 1) : 1, m; while (n-- && hist.length) { var k = X.chave(e); vistas[k]--; m = hist.pop(); notas.pop(); X.desfaz(e, m); } acabou = ''; dica = null; $('fimJ').hidden = true; tJ.solta(); tJ.desenha(); lista(); salva(); diz('Jogada desfeita. Pense com calma.'); botoes(); if (modo === 'pc' && e.v !== cor) vez(); };
  $('dica').onclick = function () { var c = X.le(X.escreve(e)), r = X.pensa(c, 4, 500, vistas)[0].m; dica = r; tJ.solta(); tJ.desenha(); diz('Que tal mover ' + art(Math.abs(e.b[r.f])) + ' de ' + X.nome(r.f) + ' para ' + X.nome(r.t) + '?'); };
  $('som').onclick = function () { mudo = !mudo; try { localStorage.setItem('maker-xadrez-mudo', mudo ? '1' : '0'); } catch (x) {} som(); if (!mudo) toc(440); }; function som() { $('som').textContent = mudo ? 'Ligar o som' : 'Desligar o som'; } som();

  function aba(n) { var a = $('abas').querySelectorAll('button'), i, s; for (i = 0; i < a.length; i++) { s = a[i].getAttribute('data-a') === n; a[i].setAttribute('aria-selected', s); $('s-' + a[i].getAttribute('data-a')).hidden = !s; } }
  $('abas').addEventListener('click', function (ev) { var n = ev.target.getAttribute('data-a'); if (n) aba(n); });
  /* volta a partida guardada */
  var g = null; try { g = JSON.parse(localStorage.getItem('maker-xadrez-partida')); } catch (x) {}
  if (g && g.l) { modo = g.modo === '2' ? '2' : 'pc'; cor = g.cor === -1 ? -1 : 1; nivel = g.nivel >= 0 && g.nivel < 3 ? +g.nivel : 0; }
  zera(); if (g && g.l) g.l.every(function (s) { var m = X.legais(e).filter(function (o) { return X.nome(o.f) + X.nome(o.t) + (o.p || '') === s; })[0]; if (!m) return false; notas.push(escrito(m)); X.faz(e, m); hist.push(m); var k = X.chave(e); vistas[k] = (vistas[k] || 0) + 1; return true; });
  if (!X.legais(e).length || X.pouco(e) || e.m >= 100) { zera(); }
  ops(); tJ.desenha(); lista(); diz(hist.length ? 'Sua partida está guardada. É só continuar.' : modo === '2' ? 'As brancas começam.' : cor > 0 ? 'Você joga com as brancas e começa.' : 'O computador começa.'); jogo.comecar(); aba(hist.length ? 'jogar' : 'aprender'); vez();
  window.__xadrez = { fases: F, X: X, vai: jogo.vai, estado: function () { return e; }, licao: function () { return { e: le, luz: luz, venceu: venceu }; }, pensando: function () { return !!pensando; }, acabou: function () { return acabou; }, notas: function () { return notas; } };
})();
