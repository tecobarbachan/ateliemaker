/* Robô Maker: monte a sequência de comandos para o robô acender todas as lâmpadas. */
(function () {
  'use strict';
  /* mapa: S começo (virado para a direita, ou ^ para cima), o lâmpada, # caixa, . chão. max = quantos comandos cabem; rep = pode repetir; f = tamanho do bloco F */
  var F = [
    { nome: 'Em frente', mapa: ['S..o'], max: 4, m: 'Leve o robô até a lâmpada.', ap: 'Você escreveu um programa: uma lista de ordens, uma depois da outra.' },
    { nome: 'Primeira curva', mapa: ['S..', '#..', '#.o'], max: 5, m: 'O robô só anda para onde está olhando. Vire antes de descer.', ap: 'Virar não anda. O robô só gira no lugar.' },
    { nome: 'Para o outro lado', mapa: ['..o', '.#.', 'S..'], max: 5, m: 'Agora a lâmpada está lá em cima.', ap: 'Esquerda e direita são do robô, não suas. Imagine-se no lugar dele.' },
    { nome: 'Caixa no caminho', mapa: ['S#o', '...', '###'], max: 7, m: 'Tem uma caixa no meio. Dê a volta nela.', ap: 'Quando o caminho curto fecha, o programa precisa de um desvio.' },
    { nome: 'Duas lâmpadas', mapa: ['S.o.', '#.#.', '...o'], max: 6, m: 'Acenda as duas lâmpadas num programa só.', ap: 'A ordem importa: a mesma lista em outra ordem dá outro caminho.' },
    { nome: 'Escada', mapa: ['S.##', '#..#', '##.o'], max: 9, m: 'Desça a escada até a lâmpada.', ap: 'Reparou que os comandos se repetem? Guarde essa ideia.' },
    { nome: 'Repita', mapa: ['S.....o'], max: 2, rep: 1, m: 'Só cabem 2 comandos. Toque num comando do programa para repetir: ×2, ×3…', ap: 'Repetir economiza ordens. Em programação, isso se chama laço.' },
    { nome: 'Corredor', mapa: ['S....', '####.', '####.', '####o'], max: 3, rep: 1, m: 'Um corredor comprido, com só 3 comandos.', ap: 'Bons programas são curtos e fáceis de ler.' },
    { nome: 'Duas esquinas', mapa: ['S...#', '###.#', '###..', '####o'], max: 7, rep: 1, m: 'Vire, vire de novo e chegue lá.', ap: 'Dividir um caminho grande em pedaços pequenos deixa tudo mais fácil.' },
    { nome: 'Ida e volta', mapa: ['o..S..o'], max: 4, rep: 1, m: 'Uma lâmpada de cada lado. São 4 comandos.', ap: 'Virar duas vezes para o mesmo lado é dar meia-volta.' },
    { nome: 'Bloco F', mapa: ['S.####', '#..###', '##..##', '###..#', '####.o'], max: 2, f: 4, rep: 1, m: 'Monte um degrau no bloco F. Depois chame o F várias vezes no programa.', ap: 'F é uma função: você ensina uma vez e usa quantas vezes quiser.' },
    { nome: 'Volta na quadra', mapa: ['S..o', '.##.', '.##.', 'o..o'], max: 1, f: 2, rep: 1, m: 'Quatro lados iguais. O programa tem 1 espaço só.', ap: 'Ache o que se repete e ponha dentro do F.' },
    { nome: 'Pente', mapa: ['S......', '#o#o#o#'], max: 1, f: 7, rep: 1, m: 'Desça, acenda, suba, avance. Três vezes.', ap: 'Uma função pode ter uma tarefa inteira dentro dela.' },
    { nome: 'Caracol', mapa: ['S....', '####.', '..o#.', '.###.', '.....'], max: 4, f: 2, rep: 1, m: 'O caminho entra em espiral. Quais lados são iguais?', ap: 'Nem tudo se repete. Use o F onde dá e comandos soltos no resto.' },
    { nome: 'A fábrica', mapa: ['S.o##', '##.##', '##..o', '####.', '####o'], max: 1, f: 4, rep: 1, m: 'Última fase: quatro lâmpadas e um espaço no programa.', ap: 'Você pensou como quem programa: observar, dividir, repetir e testar.' }
  ];
  var DX = [1, 0, -1, 0], DY = [0, 1, 0, -1], NOME = { A: 'Avançar', E: 'Virar à esquerda', D: 'Virar à direita', F: 'Bloco F' };
  var IC = {
    A: '<path d="M12 20V6M5 12L12 5L19 12" />', E: '<path d="M19 20V13A5 5 0 0 0 14 8H5M10 3L5 8L10 13"/>', D: '<path d="M5 20V13A5 5 0 0 1 10 8H19M14 3L19 8L14 13"/>'
  };
  function icone(k) { return k === 'F' ? '<b class="ef">F</b>' : '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[k] + '</svg>'; }
  var f, prog, bloco, onde = 'p', robo, acesas, rodando = 0, timer = null;
  var svg = document.getElementById('cena'), elP = document.getElementById('prog'), elF = document.getElementById('bloco'), cxF = document.getElementById('caixaF'), pal = document.getElementById('paleta'), btn = document.getElementById('rodar');
  function cel(x, y) { return (y < 0 || y >= f.mapa.length || x < 0 || x >= f.mapa[0].length) ? '#' : f.mapa[y].charAt(x); }
  function zera() { f.mapa.forEach(function (l, y) { var x = l.indexOf('S'); if (x >= 0) robo = { x: x, y: y, d: 0, g: 0 }; }); acesas = {}; }
  function total() { return f.mapa.join('').split('o').length - 1; }
  function cena(bate) {
    var L = f.mapa[0].length, A = f.mapa.length, T = 84, M = 26, W = Math.max(L * T, 5 * T) + 2 * M, H = Math.max(A * T, 3 * T) + 2 * M, ox = (W - L * T) / 2, oy = (H - A * T) / 2, h = '';
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    h += '<rect width="' + W + '" height="' + H + '" fill="#cdeaf2"/>';
    for (var y = 0; y < A; y++) for (var x = 0; x < L; x++) {
      var c = cel(x, y), X = ox + x * T, Y = oy + y * T;
      if (c === '#') h += '<rect x="' + (X + 10) + '" y="' + (Y + 16) + '" width="64" height="58" rx="6" fill="#c98f4e" stroke="#8a4b2a" stroke-width="3"/><path d="M' + (X + 10) + ' ' + (Y + 34) + 'H' + (X + 74) + '" stroke="#8a4b2a" stroke-width="3"/><rect x="' + (X + 34) + '" y="' + (Y + 16) + '" width="16" height="30" fill="#ecd9ac" opacity=".85"/>';
      else {
        h += '<rect x="' + (X + 3) + '" y="' + (Y + 3) + '" width="78" height="78" rx="10" fill="#fffaf0" stroke="#d24f3a" stroke-width="2.4"/>';
        if (c === 'S') h += '<circle cx="' + (X + 42) + '" cy="' + (Y + 42) + '" r="27" fill="none" stroke="#a6d8e6" stroke-width="5" stroke-dasharray="7 7"/>';
        if (c === 'o') {
          var on = acesas[x + ',' + y];
          if (on) h += '<circle cx="' + (X + 42) + '" cy="' + (Y + 38) + '" r="35" fill="#fbdf4b" opacity=".55"/>';
          h += '<path d="M' + (X + 42) + ' ' + (Y + 16) + 'a19 19 0 0 1 11 34c-2 2-3 4-3 6h-16c0-2-1-4-3-6a19 19 0 0 1 11-34Z" fill="' + (on ? '#ffd21f' : '#e6e9f1') + '" stroke="#14214a" stroke-width="3" stroke-linejoin="round"/><path d="M' + (X + 35) + ' ' + (Y + 62) + 'h14M' + (X + 37) + ' ' + (Y + 68) + 'h10" stroke="#14214a" stroke-width="3.4" stroke-linecap="round"/>';
        }
      }
    }
    var fl = bate ? 9 : 0;
    h += '<g id="robo" style="transform:translate(' + (ox + robo.x * T + 42 + DX[robo.d] * fl) + 'px,' + (oy + robo.y * T + 42 + DY[robo.d] * fl) + 'px) rotate(' + robo.g + 'deg)" transform="translate(' + (ox + robo.x * T + 42) + ' ' + (oy + robo.y * T + 42) + ') rotate(' + robo.g + ')">';
    h += '<rect x="-24" y="-33" width="36" height="11" rx="5" fill="#14214a"/><rect x="-24" y="22" width="36" height="11" rx="5" fill="#14214a"/><rect x="-27" y="-25" width="48" height="50" rx="9" fill="#8fb8ea" stroke="#14214a" stroke-width="3.2"/><rect x="-20" y="-9" width="17" height="18" rx="4" fill="#fbdf4b" stroke="#14214a" stroke-width="2.4"/>';
    h += '<rect x="6" y="-19" width="24" height="38" rx="8" fill="#e9edf5" stroke="#14214a" stroke-width="3"/><circle cx="20" cy="-9" r="5.5" fill="#e5483b" stroke="#14214a" stroke-width="2"/><circle cx="20" cy="9" r="5.5" fill="#f2922e" stroke="#14214a" stroke-width="2"/><path d="M33 -6L42 0L33 6Z" fill="#d24f3a"/></g>';
    svg.innerHTML = h;
  }
  function fila(l, max, qual, k) {
    var h = '', i;
    for (i = 0; i < max; i++) {
      if (l[i]) h += '<li><button type="button" class="ficha c' + l[i].k + (k && k[0] === qual && k[1] === i ? ' vez' : '') + '" data-l="' + qual + '" data-i="' + i + '" aria-label="' + NOME[l[i].k] + (l[i].n > 1 ? ', ' + l[i].n + ' vezes' : '') + (f.rep ? '. Toque para repetir' : '') + '">' + icone(l[i].k) + (l[i].n > 1 ? '<em>×' + l[i].n + '</em>' : '') + '</button><button type="button" class="tira" data-t="' + qual + '" data-i="' + i + '" aria-label="Tirar ' + NOME[l[i].k] + '">×</button></li>';
      else h += '<li class="vazio" aria-hidden="true"></li>';
    }
    return h;
  }
  function mostra(k) {
    elP.innerHTML = fila(prog, f.max, 'p', k); cxF.hidden = !f.f; if (f.f) elF.innerHTML = fila(bloco, f.f, 'f', k);
    document.getElementById('caixaP').className = 'fila' + (onde === 'p' && f.f ? ' ativa' : ''); cxF.className = 'fila' + (onde === 'f' ? ' ativa' : '');
    var h = ''; ['A', 'E', 'D', 'F'].forEach(function (c) { if (c !== 'F' || f.f) h += '<button type="button" class="cmd c' + c + '" data-c="' + c + '"' + (c === 'F' && onde === 'f' ? ' disabled' : '') + '>' + icone(c) + '<span>' + NOME[c] + '</span></button>'; });
    pal.innerHTML = h;
  }
  function para(volta) { rodando = 0; clearTimeout(timer); btn.textContent = 'Rodar'; if (volta) { zera(); cena(); mostra(); } }
  function plano() {
    var out = [];
    prog.forEach(function (c, i) { for (var r = 0; r < c.n; r++) { if (c.k === 'F') bloco.forEach(function (b, j) { for (var q = 0; q < b.n; q++) out.push([b.k, 'f', j]); }); else out.push([c.k, 'p', i]); } });
    return out;
  }
  /* um passo; devolve false se bateu */
  function passo(k) {
    if (k === 'E') { robo.d = (robo.d + 3) % 4; robo.g -= 90; return true; }
    if (k === 'D') { robo.d = (robo.d + 1) % 4; robo.g += 90; return true; }
    var x = robo.x + DX[robo.d], y = robo.y + DY[robo.d];
    if (cel(x, y) === '#') return false;
    robo.x = x; robo.y = y; if (cel(x, y) === 'o') acesas[x + ',' + y] = 1; return true;
  }
  function conta() { var n = 0, k; for (k in acesas) n++; return n; }
  function rodar(ja) {
    if (rodando) { para(true); jogo.fala('Parado. Mude o programa e rode de novo.'); return; }
    var pl = plano(), i = 0;
    if (!pl.length) { jogo.fala(prog.length ? 'O bloco F está vazio. Toque nele e coloque comandos.' : 'O programa está vazio. Escolha os comandos primeiro.', true); return; }
    zera(); cena(); document.getElementById('vitoria').hidden = true; rodando = 1; btn.textContent = 'Parar'; jogo.fala('Rodando…');
    function anda() {
      if (conta() === total()) { para(); mostra(); jogo.fala('Todas as lâmpadas acesas!'); jogo.venceu(); return; }
      if (i >= pl.length) { para(); mostra(); jogo.fala('O programa acabou e ' + (total() - conta() === 1 ? 'falta 1 lâmpada' : 'faltam ' + (total() - conta()) + ' lâmpadas') + '. Olhe onde o robô parou e ajuste.', true); return; }
      var s = pl[i++], ok = passo(s[0]); cena(!ok); mostra([s[1], s[2]]);
      if (!ok) { para(); jogo.fala('Bateu! O comando marcado mandou o robô para uma caixa ou para fora. Errar faz parte: conserte esse ponto.', true); return; }
      if (ja) anda(); else timer = setTimeout(anda, 430);
    }
    if (ja) anda(); else timer = setTimeout(anda, 350);
  }
  function alvo(e, a) { var b = e.target; while (b && b.nodeType === 1 && !b.getAttribute(a)) b = b.parentNode; return b && b.nodeType === 1 ? b : null; }
  pal.addEventListener('click', function (e) {
    var b = alvo(e, 'data-c'); if (!b || b.disabled) return; if (rodando) para(true);
    var l = onde === 'f' ? bloco : prog, max = onde === 'f' ? f.f : f.max;
    if (l.length >= max) { jogo.fala(onde === 'f' ? 'O bloco F está cheio.' : 'Não cabe mais comando.' + (f.rep ? ' Toque num comando para repetir, ou use menos.' : ' Tire algum no ×.'), true); return; }
    l.push({ k: b.getAttribute('data-c'), n: 1 }); zera(); cena(); mostra(); var c = b.getAttribute('data-c'), q = pal.querySelector('[data-c="' + c + '"]'); if (q) q.focus();
  });
  function naFila(qual) {
    return function (e) {
      var t = alvo(e, 'data-t'), b = alvo(e, 'data-l'), l = qual === 'f' ? bloco : prog;
      if (rodando) para(true); onde = f.f ? qual : 'p';
      if (t) l.splice(+t.getAttribute('data-i'), 1);
      else if (b && f.rep) { var c = l[+b.getAttribute('data-i')]; c.n = c.n >= 5 ? 1 : c.n + 1; }
      zera(); cena(); mostra();
    };
  }
  document.getElementById('caixaP').addEventListener('click', naFila('p')); cxF.addEventListener('click', naFila('f'));
  btn.onclick = function () { rodar(false); };
  document.getElementById('limpar').onclick = function () { para(); prog = []; bloco = []; onde = 'p'; zera(); cena(); mostra(); jogo.fala('Programa limpo.'); };
  var jogo = window.JG({
    chave: 'maker-robo', fases: F, fim: ['O robô é seu!', 'Que tal desenhar uma fase nova no papel e desafiar alguém?', 'Jogar de novo'],
    abrir: function (x) { para(); f = x; prog = []; bloco = []; onde = x.f ? 'f' : 'p'; zera(); cena(); mostra(); jogo.fala(x.f ? 'A linha com borda laranja é a que recebe os comandos. Toque na outra para trocar.' : 'Escolha os comandos na ordem certa e toque em Rodar.'); }
  });
  window.__robo = { fases: F, vai: jogo.vai, testa: function (p, b) { function le(s) { return (s || '').split(' ').filter(Boolean).map(function (t) { return { k: t.charAt(0), n: +t.slice(1) || 1 }; }); } prog = le(p); bloco = le(b); var ex = prog.length > f.max || bloco.length > (f.f || 0) || prog.concat(bloco).some(function (c) { return c.n > (f.rep ? 5 : 1); }); rodar(true); return { ok: conta() === total(), excede: ex }; } };
  jogo.comecar();
})();
