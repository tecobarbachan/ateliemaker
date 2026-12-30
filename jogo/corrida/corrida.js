/* Corrida de Papelão: carrinhos de papelão correndo sobre a mesa do ateliê. Tudo desenhado e tocado na hora, sem arquivos. ES5 de propósito. */
(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); }, tela = $('pista'), cx = tela.getContext('2d'), W = 720, H = 480, DPR = Math.min(2, window.devicePixelRatio || 1), HOR = 178, P0 = .84, PROF = 40, RW = 330;
  tela.width = W * DPR; tela.height = H * DPR; cx.scale(DPR, DPR);
  var K = '#1e1f1d', CORES = ['#e5483b', '#4aa3cf', '#5bb85d', '#ecc92a'], OUTROS = ['#ee7f2d', '#8fd0e0', '#f3a9a0', '#a9d9a4', '#ddb079', '#fffdf6'];
  var F = [
    { nome: 'Manhã', meta: 15, ceu: ['#c3e5ec', '#fdf6dc'], chao: ['#ddb079', '#d3a56d'], pista: '#5a5c56', morro: '#5bb85d', ap: 'Coisas longe parecem pequenas. Os artistas usam isso para desenhar profundidade: é a perspectiva.' },
    { nome: 'Chuva', meta: 22, chuva: 1, ceu: ['#8d9aa3', '#cdd6d6'], chao: ['#a98a62', '#9f8159'], pista: '#4a4e52', morro: '#56786a', ap: 'A água fica entre o pneu e a pista e diminui o atrito. Por isso o carro escorrega.' },
    { nome: 'Pôr do sol', meta: 26, curva: 1.25, sol: 1, ceu: ['#e5483b', '#ecc92a'], chao: ['#c9853f', '#bd7a37'], pista: '#4c4a4a', morro: '#7a3f3a', ap: 'No fim da tarde a luz atravessa mais ar. O azul se espalha pelo caminho e sobra o vermelho.' },
    { nome: 'Noite', meta: 30, noite: 1, ceu: ['#0d1130', '#26305c'], chao: ['#2b2a35', '#272630'], pista: '#1d1e26', morro: '#161a36', ap: 'No escuro, você só enxerga o que manda luz para o seu olho: por isso o farol e a lanterna.' },
    { nome: 'Cerração', meta: 30, nevoa: 1, ceu: ['#d5dad8', '#e4e7e4'], chao: ['#c3bda9', '#bab49f'], pista: '#8d918c', morro: '#c5cbc8', ap: 'Cerração é uma nuvem no chão. As gotinhas espalham a luz, e o que está longe some.' },
    { nome: 'Festa das luzes', meta: 38, noite: 1, festa: 1, curva: 1.3, ceu: ['#1b1038', '#4a1f5c'], chao: ['#2a2140', '#251d39'], pista: '#1c1830', morro: '#120b28', ap: 'Um LED gasta pouca energia porque quase não esquenta: a eletricidade vira luz.' }
  ];
  var estado = 'menu', fase = 0, volta = 0, meta = 15, feitas = 0, total = 0, recorde = 0, carga = 100, pos = 0, v = 0, px = 0, curva = 0, alvo = 0, tc = 0, carros = [], pilhas = [], prox = 0, bate = 0, esq = 0, dir = 0, freio = 0, cor = 0, enfeite = 0, tempo = 0, ult = 0, desliz = 0, aviso = '', tAviso = 0, gotas = [], morroX = 0, mudo = false, fumaca = [], calmo = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
  try { recorde = +localStorage.getItem('maker-corrida') || 0; cor = +localStorage.getItem('maker-corrida-cor') || 0; enfeite = +localStorage.getItem('maker-corrida-enf') || 0; mudo = localStorage.getItem('maker-corrida-mudo') === '1'; } catch (e) {}
  for (var i = 0; i < 70; i++) gotas.push([Math.random() * W, Math.random() * H, 9 + Math.random() * 12]);

  /* ---------- som ---------- */
  var ac = null, motor, ganho;
  function liga() { if (!ac) { var A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); motor = ac.createOscillator(); motor.type = 'triangle'; var f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; ganho = ac.createGain(); ganho.gain.value = 0; motor.connect(f); f.connect(ganho); ganho.connect(ac.destination); motor.start(); } if (ac.state !== 'running' && ac.resume) ac.resume(); }
  function ronca() { if (!ac) return; motor.frequency.setTargetAtTime(55 + v * 1.25 + (Math.abs(px) > 1 ? Math.random() * 25 : 0), ac.currentTime, .06); ganho.gain.setTargetAtTime(estado === 'corre' && !mudo ? .09 : 0, ac.currentTime, .05); }
  function bip(f, d, t) { if (!ac || mudo) return; var o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime; o.type = t || 'square'; o.frequency.setValueAtTime(f, n); g.gain.setValueAtTime(.08, n); g.gain.exponentialRampToValueAtTime(.001, n + d); o.connect(g); g.connect(ac.destination); o.start(n); o.stop(n + d + .02); }

  /* ---------- perspectiva: p vai de 0 (horizonte) a 1 (embaixo) ---------- */
  function pDe(d) { return P0 / (1 + d / PROF); }
  function meio(p) { var q = 1 - p; return W / 2 + curva * q * q * 250 - px * RW * p; }
  function yDe(p) { return HOR + (H - HOR) * p; }

  /* ---------- desenhos ---------- */
  function caixa(x, y, w, h, r) { cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); }
  function carro(x, y, s, c, meu, luz) { /* visto de trás; s = largura */
    cx.save(); cx.translate(x, y); cx.scale(s / 100, s / 100); cx.lineWidth = 5; cx.strokeStyle = K; cx.lineJoin = 'round'; cx.lineCap = 'round';
    cx.fillStyle = 'rgba(0,0,0,.22)'; cx.beginPath(); cx.ellipse(0, 1, 56, 8, 0, 0, 7); cx.fill();
    cx.fillStyle = K; caixa(-47, -20, 22, 22, 5); cx.fill(); caixa(25, -20, 22, 22, 5); cx.fill();
    cx.fillStyle = c; caixa(-32, -66, 64, 34, 7); cx.fill(); cx.stroke(); cx.fillStyle = luz ? '#39406b' : '#d9eef2'; caixa(-23, -59, 46, 20, 4); cx.fill(); cx.stroke();
    cx.fillStyle = c; caixa(-48, -38, 96, 28, 6); cx.fill(); cx.stroke();
    cx.strokeStyle = 'rgba(30,31,29,.35)'; cx.lineWidth = 2.5; cx.beginPath(); for (var i = -14; i <= 14; i += 7) { cx.moveTo(i, -33); cx.lineTo(i, -16); } cx.stroke(); cx.strokeStyle = K; cx.lineWidth = 4;
    cx.fillStyle = meu && freio ? '#fff' : '#e5483b'; [-35, 35].forEach(function (a) { cx.beginPath(); cx.arc(a, -25, 7, 0, 7); cx.fill(); cx.stroke(); });
    if (meu) enfeita(); cx.restore();
  }
  function enfeita() {
    cx.lineWidth = 4;
    if (enfeite === 0) { cx.strokeStyle = K; cx.beginPath(); cx.moveTo(-5, -66); cx.lineTo(-5, -74); cx.moveTo(5, -66); cx.lineTo(5, -74); cx.stroke(); cx.fillStyle = '#ecc92a'; cx.beginPath(); cx.moveTo(-11, -74); cx.lineTo(-11, -86); cx.arc(0, -86, 11, Math.PI, 0); cx.lineTo(11, -74); cx.closePath(); cx.fill(); cx.stroke(); }
    else if (enfeite === 1) { var a = calmo ? .5 : tempo * (4 + v / 8); cx.beginPath(); cx.moveTo(0, -66); cx.lineTo(0, -82); cx.stroke(); cx.fillStyle = '#ee7f2d'; cx.beginPath(); cx.ellipse(0, -84, 4 + 24 * Math.abs(Math.cos(a)), 5, 0, 0, 7); cx.fill(); cx.stroke(); }
    else { cx.beginPath(); cx.moveTo(24, -64); cx.lineTo(24, -108); cx.stroke(); cx.fillStyle = '#fffdf6'; var o = calmo ? 0 : Math.sin(tempo * 12) * 4; cx.beginPath(); cx.moveTo(24, -108); cx.lineTo(-10, -102 + o); cx.lineTo(24, -88); cx.closePath(); cx.fill(); cx.stroke(); }
  }
  function lado(t, x, y, s, f) { /* objetos gigantes da mesa: lápis, LED, parafuso, garrafa */
    cx.save(); cx.translate(x, y); cx.scale(s / 100, s / 100); cx.lineWidth = 5; cx.strokeStyle = K; cx.lineJoin = 'round'; cx.lineCap = 'round';
    if (t === 0) { cx.fillStyle = '#ecc92a'; cx.fillRect(-13, -150, 26, 150); cx.strokeRect(-13, -150, 26, 150); cx.fillStyle = '#ddb079'; cx.beginPath(); cx.moveTo(-13, -150); cx.lineTo(0, -188); cx.lineTo(13, -150); cx.closePath(); cx.fill(); cx.stroke(); cx.fillStyle = K; cx.beginPath(); cx.moveTo(-5, -174); cx.lineTo(0, -188); cx.lineTo(5, -174); cx.fill(); cx.beginPath(); cx.moveTo(0, -146); cx.lineTo(0, -4); cx.lineWidth = 2.5; cx.stroke(); }
    else if (t === 1) { var c = CORES[(f || 0) % 4]; cx.beginPath(); cx.moveTo(-10, 0); cx.lineTo(-10, -70); cx.moveTo(10, 0); cx.lineTo(10, -70); cx.stroke(); if (F[fase].noite) { cx.globalAlpha = .3; cx.fillStyle = c; cx.beginPath(); cx.arc(0, -104, 62, 0, 7); cx.fill(); cx.globalAlpha = 1; } cx.fillStyle = c; cx.beginPath(); cx.moveTo(-26, -70); cx.lineTo(-26, -108); cx.arc(0, -108, 26, Math.PI, 0); cx.lineTo(26, -70); cx.closePath(); cx.fill(); cx.stroke(); }
    else if (t === 2) { cx.fillStyle = '#cfd2cb'; cx.fillRect(-10, -86, 20, 86); cx.strokeRect(-10, -86, 20, 86); cx.lineWidth = 4; cx.beginPath(); for (var i = -74; i < -5; i += 14) { cx.moveTo(-10, i + 7); cx.lineTo(10, i); } cx.stroke(); cx.lineWidth = 5; cx.beginPath(); cx.arc(0, -86, 28, Math.PI, 0); cx.closePath(); cx.fill(); cx.stroke(); }
    else { cx.fillStyle = '#8fd0e0'; cx.beginPath(); cx.moveTo(-24, 0); cx.lineTo(-24, -84); cx.quadraticCurveTo(-24, -106, -8, -120); cx.lineTo(8, -120); cx.quadraticCurveTo(24, -106, 24, -84); cx.lineTo(24, 0); cx.closePath(); cx.fill(); cx.stroke(); cx.fillStyle = '#ee7f2d'; cx.fillRect(-10, -136, 20, 14); cx.strokeRect(-10, -136, 20, 14); }
    cx.restore();
  }
  function pilha(x, y, s) { cx.save(); cx.translate(x, y); cx.scale(s / 100, s / 100); cx.lineWidth = 6; cx.strokeStyle = K; cx.fillStyle = '#fffdf6'; caixa(-26, -84, 52, 80, 8); cx.fill(); cx.stroke(); cx.fillStyle = '#5bb85d'; cx.fillRect(-26, -46, 52, 36); cx.strokeRect(-26, -46, 52, 36); cx.fillStyle = '#cfd2cb'; cx.fillRect(-10, -97, 20, 12); cx.strokeRect(-10, -97, 20, 12); cx.beginPath(); cx.moveTo(0, -78); cx.lineTo(0, -58); cx.moveTo(-10, -68); cx.lineTo(10, -68); cx.stroke(); cx.restore(); }
  function txt(t, x, y, tam, c, al) { cx.font = '400 ' + tam + 'px "Bagel Fat One",sans-serif'; cx.textAlign = al || 'center'; cx.lineWidth = tam / 5; cx.strokeStyle = K; cx.lineJoin = 'round'; cx.strokeText(t, x, y); cx.fillStyle = c || '#ecc92a'; cx.fillText(t, x, y); }

  function desenha() {
    var f = F[fase], g = cx.createLinearGradient(0, 0, 0, HOR), y, p, n, d, m, h, a, w; cx.save(); if (bate > 0 && !calmo) cx.translate(Math.sin(tempo * 70) * bate * 9, 0);
    g.addColorStop(0, f.ceu[0]); g.addColorStop(1, f.ceu[1]); cx.fillStyle = g; cx.fillRect(-12, 0, W + 24, HOR + 2);
    if (f.sol) { cx.fillStyle = '#fffdf6'; cx.beginPath(); cx.arc(W / 2 - morroX * .3 % 300, HOR - 14, 46, 0, 7); cx.fill(); }
    if (f.noite) { cx.fillStyle = '#fff'; for (n = 0; n < 40; n++) cx.fillRect((n * 97 + 20) % W, (n * 53) % (HOR - 50), n % 3 ? 2 : 3, n % 3 ? 2 : 3); }
    cx.fillStyle = f.morro; for (n = -1; n < 6; n++) { a = n * 170 - (((morroX % 170) + 170) % 170); h = [54, 34, 66, 42, 58, 38][(((n + Math.floor(morroX / 170)) % 6) + 6) % 6]; cx.beginPath(); cx.moveTo(a, HOR + 2); cx.quadraticCurveTo(a + 100, HOR - h * 1.6, a + 210, HOR + 2); cx.fill(); }
    /* chão e pista em faixas */
    for (y = HOR; y < H; y += 2) {
      p = (y - HOR + 1) / (H - HOR); d = (P0 / p - 1) * PROF + pos; m = meio(p); w = RW * p; a = Math.floor(d / 9) & 1;
      cx.fillStyle = f.chao[a]; cx.fillRect(-12, y, W + 24, 2); cx.fillStyle = Math.floor(d / 4.5) & 1 ? '#fffdf6' : f.festa ? CORES[(Math.floor(d / 9) & 3)] : '#e5483b'; cx.fillRect(m - w * 1.07, y, w * 2.14, 2); cx.fillStyle = f.pista; cx.fillRect(m - w, y, w * 2, 2);
      if (Math.floor(d / 6) & 1) { cx.fillStyle = f.noite ? '#8b8fb0' : '#fffdf6'; cx.fillRect(m - w / 3 - w * .012, y, w * .024 + .5, 2); cx.fillRect(m + w / 3 - w * .012, y, w * .024 + .5, 2); }
    }
    /* do mais longe ao mais perto */
    var it = [], b = Math.floor(pos / 16), k; for (n = 0; n < 16; n++) { k = b + n; d = k * 16 - pos; if (d < -5) continue; it.push({ d: d, l: k }); }
    carros.forEach(function (c) { if (c.d > -7 && c.d < 260) it.push(c); }); pilhas.forEach(function (c) { if (c.d > -7) it.push(c); }); it.push({ d: 0, eu: 1 }); it.sort(function (a, b) { return b.d - a.d; });
    it.forEach(function (o) {
      p = pDe(o.d); y = yDe(p); m = meio(p); w = RW * p; if (o.d > 0) cx.globalAlpha = Math.min(1, (300 - o.d) / 60); if (f.nevoa && !o.eu) cx.globalAlpha = Math.max(0, Math.min(1, 1.25 - o.d / 62)); if (cx.globalAlpha <= 0) { cx.globalAlpha = 1; return; }
      if (o.l !== undefined) { a = (o.l * 7 + 3) % 4; if (f.festa) a = o.l % 3 ? 1 : a; lado(a, m + (o.l & 1 ? 1 : -1) * w * (1.36 + (o.l * 13 % 5) * .13), y, w * .5, o.l); }
      else if (o.pl) pilha(m + o.x * w, y - Math.abs(Math.sin(tempo * 4)) * w * .05, w * .24);
      else if (o.eu) { if (f.noite) { g = cx.createLinearGradient(0, y - 30, 0, HOR + 40); g.addColorStop(0, 'rgba(255,244,190,.42)'); g.addColorStop(1, 'rgba(255,244,190,0)'); cx.fillStyle = g; cx.beginPath(); cx.moveTo(W / 2 - 46, y - 24); cx.lineTo(W / 2 - 100 + curva * 60, HOR + 40); cx.lineTo(W / 2 + 100 + curva * 60, HOR + 40); cx.lineTo(W / 2 + 46, y - 24); cx.fill(); }
        fumaca.forEach(function (s) { cx.globalAlpha = s[3] * .5; cx.fillStyle = '#fffdf6'; cx.beginPath(); cx.arc(s[0], s[1], s[2], 0, 7); cx.fill(); }); cx.globalAlpha = 1;
        cx.save(); cx.translate(W / 2, y); if (!calmo) cx.rotate((dir - esq) * .035); carro(0, v > 5 && !calmo ? Math.sin(pos * 1.7) * 1.2 : 0, 128, CORES[cor], true, f.noite); cx.restore(); }
      else { if (f.noite && o.d > 26) { cx.fillStyle = '#ff5a4a'; [-.13, .13].forEach(function (q) { cx.beginPath(); cx.arc(m + (o.x + q) * w, y - w * .09, Math.max(1.8, w * .028), 0, 7); cx.fill(); }); } else carro(m + o.x * w, y, w * .44, o.c, false, f.noite); }
      cx.globalAlpha = 1;
    });
    if (f.nevoa) { g = cx.createLinearGradient(0, HOR - 60, 0, H * .78); g.addColorStop(0, 'rgba(228,231,228,.96)'); g.addColorStop(.45, 'rgba(228,231,228,.8)'); g.addColorStop(1, 'rgba(228,231,228,0)'); cx.fillStyle = g; cx.fillRect(-12, HOR - 60, W + 24, H); }
    if (f.chuva) { cx.strokeStyle = 'rgba(235,245,250,.65)'; cx.lineWidth = 2; cx.beginPath(); gotas.forEach(function (q) { cx.moveTo(q[0], q[1]); cx.lineTo(q[0] - 3, q[1] + q[2]); }); cx.stroke(); }
    cx.restore(); placar();
    if (estado === 'menu') { cx.fillStyle = 'rgba(30,31,29,.5)'; cx.fillRect(0, 0, W, H); txt('Pronto para correr?', W / 2, 235, 50); }
    else if (estado === 'pausa') { cx.fillStyle = 'rgba(30,31,29,.55)'; cx.fillRect(0, 0, W, H); txt('Pausa', W / 2, 250, 60); }
    else if (estado === 'conta') txt(tempo < 2.4 ? String(3 - Math.floor(tempo / .8)) : 'Vai!', W / 2, 270, 110);
    else if (tAviso > 0) { cx.globalAlpha = Math.min(1, tAviso * 2); txt(aviso, W / 2, 130, 38, '#fffdf6'); cx.globalAlpha = 1; }
  }
  function placar() {
    cx.fillStyle = K; caixa(14, 14, 196, 58, 10); cx.fill(); caixa(W - 236, 14, 222, 58, 10); cx.fill();
    cx.textAlign = 'left'; cx.fillStyle = '#fffdf6'; cx.font = '600 15px "IBM Plex Mono",monospace'; cx.fillText(feitas < meta ? 'faltam' : 'meta batida!', 28, 38); cx.fillText('bateria', W - 222, 38);
    cx.fillStyle = '#ecc92a'; cx.font = '400 26px "Bagel Fat One",sans-serif'; cx.fillText(feitas < meta ? (meta - feitas) + (meta - feitas > 1 ? ' carros' : ' carro') : '+' + (feitas - meta), 28, 63);
    cx.fillStyle = '#4d4f49'; cx.fillRect(W - 222, 46, 194, 16); cx.fillStyle = carga > 35 ? '#5bb85d' : carga > 15 ? '#ecc92a' : (Math.floor(tempo * 4) & 1 ? '#e5483b' : '#ffb3aa'); cx.fillRect(W - 222, 46, 194 * Math.max(0, carga) / 100, 16);
  }

  /* ---------- o jogo ---------- */
  function poe(perto) { /* carros novos à frente, sempre com pelo menos uma faixa livre */
    var L = [-.66, 0, .66], n = Math.random() < .24 + fase * .02 ? 2 : 1, a = Math.floor(Math.random() * 3), i, dif = fase + volta * 2;
    for (i = 0; i < n; i++) carros.push({ d: (perto || 250) + i * 5, x: L[(a + i) % 3], ax: L[(a + i) % 3], v: 49 + Math.random() * 7 + Math.min(8, dif * .7), c: OUTROS[Math.floor(Math.random() * OUTROS.length)], t: 2 + Math.random() * 5, ok: false });
    if (Math.random() < .13) pilhas.push({ d: 232, x: L[(a + n) % 3], pl: 1 });
    prox = Math.max(23, 34 - dif * 1.3) + Math.random() * 16;
  }
  function anda(dt) {
    var f = F[fase], lim = 100, i, c, dx; tempo += dt; tAviso -= dt; bate = Math.max(0, bate - dt * 1.6);
    if (f.chuva) gotas.forEach(function (q) { q[1] += 620 * dt; q[0] -= 90 * dt; if (q[1] > H) { q[1] = -20; q[0] = Math.random() * (W + 80); } });
    fumaca = fumaca.filter(function (s) { s[1] -= 26 * dt; s[2] += 24 * dt; s[3] -= 1.7 * dt; return s[3] > 0; });
    if (estado === 'conta') { if (Math.floor((tempo - dt) / .8) < Math.floor(tempo / .8)) bip(tempo > 2.4 ? 880 : 440, .15); if (tempo > 3) { estado = 'corre'; tempo = 0; } return; }
    if (estado !== 'corre') return;
    if (Math.abs(px) > 1) { lim = 42; if (Math.random() < .4 && v > 15) fumaca.push([W / 2 + (px > 0 ? 40 : -40), yDe(P0), 6, 1]); }
    v += (freio ? -120 : v < lim ? 34 : -90) * dt; v = Math.max(0, Math.min(v, 100)); pos += v * dt * .62; morroX += curva * v * dt * .9;
    tc -= dt; if (tc <= 0) { tc = 2.5 + Math.random() * 3; alvo = Math.random() < .3 ? 0 : (Math.random() * 1.7 - .85) * (f.curva || 1); } curva += (alvo - curva) * dt * .7;
    var q = (dir - esq) * (.55 + v / 100) * 1.25; desliz += (q - desliz) * Math.min(1, dt * (f.chuva ? 3 : 11)); px += desliz * dt * (v > 2 ? 1 : 0) - curva * (v / 100) * (v / 100) * .5 * dt; px = Math.max(-1.35, Math.min(1.35, px));
    prox -= Math.max(6, v - 45) * dt * .62; if (prox <= 0 && carros.length < 14) poe();
    for (i = carros.length - 1; i >= 0; i--) {
      c = carros[i]; c.d -= (v - c.v) * dt * .62; c.t -= dt; if (c.t < 0 && fase > 1 && c.d > 30) { c.t = 4 + Math.random() * 5; c.ax = Math.max(-.66, Math.min(.66, c.x + (Math.random() < .5 ? -.66 : .66))); if (carros.some(function (o) { return o !== c && Math.abs(o.ax - c.ax) < .3 && Math.abs(o.d - c.d) < 16; })) c.ax = c.x; } c.x += (c.ax - c.x) * dt * 1.4;
      dx = Math.abs(c.x - px); if (c.d < 0 && c.d > -8 && dx < .5 && v < c.v) c.d = Math.min(c.d, -6); /* quem vem atrás espera, não empurra */
      if (Math.abs(c.d) < 3.6 && dx < .41 && bate > .35) { c.d = c.d >= 0 ? 4 : -4; v = Math.min(v, c.v); } else if (Math.abs(c.d) < 3.6 && dx < .41) { v = Math.min(v, c.v * .5); c.d = c.d >= -1 ? 4.6 : -4.6; bate = 1; px += (px >= c.x ? 1 : -1) * .12; bip(90, .25, 'sawtooth'); carga -= 3; avisa('Opa!'); }
      if (!c.ok && c.d < -4) { c.ok = true; feitas++; total++; bip(620, .06); if (feitas === meta) { avisa('Meta batida!'); bip(880, .3); } } else if (c.ok && c.d > 4) { c.ok = false; feitas--; total--; }
      if (c.d < -60 || c.d > 330) carros.splice(i, 1);
    }
    for (i = pilhas.length - 1; i >= 0; i--) { c = pilhas[i]; c.d -= v * dt * .62; if (Math.abs(c.d) < 4 && Math.abs(c.x - px) < .36) { carga = Math.min(100, carga + 12); avisa('+ bateria'); bip(740, .1); bip(990, .2); pilhas.splice(i, 1); } else if (c.d < -8) pilhas.splice(i, 1); }
    carga -= dt * 100 / 62; if (carga <= 0) { carga = 0; acaba(); }
  }
  function avisa(t) { aviso = t; tAviso = 1.1; }
  function quadro(t) { var dt = Math.min(.05, (t - ult) / 1000 || 0); ult = t; if (estado === 'conta' || estado === 'corre') { anda(dt); desenha(); ronca(); requestAnimationFrame(quadro); } else { desenha(); ronca(); } }
  function roda() { ult = performance.now(); requestAnimationFrame(quadro); }
  function prepara(n) { fase = n; meta = F[n].meta + volta * 8; feitas = 0; carga = 100; carros = []; pilhas = []; prox = 6; px = 0; v = 0; curva = alvo = 0; tc = 3; desliz = 0; tempo = 0; bate = 0; fumaca = []; estado = 'conta'; poe(95); poe(150); poe(205); $('fim').hidden = true; diz(F[n].nome + ': ultrapasse ' + meta + ' carros antes que a bateria acabe.'); etapas(); botao(); roda(); if (tela.getBoundingClientRect().top < 0 || $('toques').getBoundingClientRect().bottom > innerHeight) $('cena').scrollIntoView({ block: 'center' }); }
  function comeca() { liga(); if (estado === 'conta' || estado === 'corre') { pausa(); return; } if (estado === 'pausa') { estado = tempoPausado; botao(); roda(); return; } total = 0; volta = 0; prepara(0); }
  var tempoPausado = 'corre'; function pausa() { if (estado !== 'conta' && estado !== 'corre') return; tempoPausado = estado; estado = 'pausa'; botao(); }
  function acaba() {
    var ok = feitas >= meta, novo = total > recorde, h, p, b; estado = 'fim'; if (novo) { recorde = total; try { localStorage.setItem('maker-corrida', recorde); } catch (e) {} }
    if (ok) { h = fase === 5 ? 'Você completou a volta!' : 'Etapa vencida!'; p = 'Por que acontece? ' + F[fase].ap; b = fase === 5 ? 'Outra volta, mais difícil' : 'Próxima: ' + F[fase + 1].nome; bip(660, .15); setTimeout(function () { bip(880, .3); }, 160); } else { h = 'Acabou a bateria'; p = 'Faltou ultrapassar ' + (meta - feitas) + (meta - feitas > 1 ? ' carros' : ' carro') + '. Dica: evite bater, porque cada batida custa tempo e bateria.'; b = 'Tentar esta etapa de novo'; bip(160, .5, 'sawtooth'); }
    $('fim').innerHTML = '<h2>' + h + '</h2><p>' + p + '</p><p><b>' + total + (total === 1 ? ' carro ultrapassado' : ' carros ultrapassados') + '</b>' + (novo ? ', seu novo recorde!' : '. Recorde: ' + recorde + '.') + '</p><button type="button">' + b + '</button>'; $('fim').hidden = false;
    $('fim').querySelector('button').onclick = function () { liga(); if (ok) { if (fase === 5) { volta++; prepara(0); } else prepara(fase + 1); } else { total = Math.max(0, total - feitas); prepara(fase); } };
    diz(ok ? 'Muito bem! Respire e siga.' : 'Quase! Tente de novo.', !ok); if ($('fim').getBoundingClientRect().bottom > innerHeight) $('fim').scrollIntoView({ block: 'center' }); etapas(); botao(); carregaDesenho();
  }
  function carregaDesenho() { esq = dir = freio = 0; }
  function diz(t, r) { $('fala').className = 'fala' + (r ? ' ruim' : ''); $('fala').textContent = t; }
  function botao() { $('comeca').textContent = estado === 'conta' || estado === 'corre' ? 'Pausar' : estado === 'pausa' ? 'Continuar' : estado === 'fim' ? 'Recomeçar do início' : 'Começar'; $('rec').textContent = recorde; }
  function etapas() { var h = '', i; for (i = 0; i < 6; i++) h += '<li class="' + (i < fase || (estado === 'fim' && i === fase && feitas >= meta) ? 'ok' : i === fase && estado !== 'menu' ? 'now' : '') + '">' + F[i].nome + '</li>'; $('etapas').innerHTML = h; }

  /* ---------- controles ---------- */
  function tecla(e, on) { var k = e.key; if (/INPUT|BUTTON/.test(e.target.tagName) && (k === ' ' || k === 'Enter')) return; if (k === 'ArrowLeft' || k === 'a' || k === 'A') esq = on; else if (k === 'ArrowRight' || k === 'd' || k === 'D') dir = on; else if (k === 'ArrowDown' || k === 's' || k === 'S') freio = on; else if (on && !e.repeat && (k === 'p' || k === 'P' || k === ' ')) { if (estado !== 'fim' && estado !== 'menu') comeca(); else return; } else return; if (estado === 'corre' || estado === 'conta') e.preventDefault(); }
  document.addEventListener('keydown', function (e) { if (!e.ctrlKey && !e.metaKey) tecla(e, 1); }); document.addEventListener('keyup', function (e) { tecla(e, 0); });
  function segura(b, fn) { b.addEventListener('pointerdown', function (e) { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) {} b.classList.add('bateu'); fn(1); }); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { b.addEventListener(n, function () { b.classList.remove('bateu'); fn(0); }); }); b.addEventListener('contextmenu', function (e) { e.preventDefault(); }); }
  segura($('bE'), function (x) { esq = x; }); segura($('bD'), function (x) { dir = x; }); segura($('bF'), function (x) { freio = x; });
  tela.addEventListener('pointerdown', function (e) { if (estado !== 'corre' && estado !== 'conta') return; e.preventDefault(); var r = tela.getBoundingClientRect(); if (e.clientX - r.left < r.width / 2) { esq = 1; dir = 0; } else { dir = 1; esq = 0; } }); ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { tela.addEventListener(n, function () { esq = dir = 0; }); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) { pausa(); if (ganho) ganho.gain.value = 0; } }); window.addEventListener('blur', carregaDesenho);
  $('comeca').onclick = comeca;
  function marca(id, v) { var a = $(id).querySelectorAll('button'), i, s; for (i = 0; i < a.length; i++) { s = +a[i].getAttribute('data-v') === v; a[i].classList[s ? 'add' : 'remove']('sel'); a[i].setAttribute('aria-pressed', s); } }
  $('cor').addEventListener('click', function (e) { var v = e.target.getAttribute('data-v'); if (v === null) return; cor = +v; marca('cor', cor); try { localStorage.setItem('maker-corrida-cor', cor); } catch (x) {} oficina(); if (estado !== 'corre') desenha(); });
  $('enf').addEventListener('click', function (e) { var v = e.target.getAttribute('data-v'); if (v === null) return; enfeite = +v; marca('enf', enfeite); try { localStorage.setItem('maker-corrida-enf', enfeite); } catch (x) {} oficina(); if (estado !== 'corre') desenha(); });
  $('som').onclick = function () { mudo = !mudo; try { localStorage.setItem('maker-corrida-mudo', mudo ? '1' : '0'); } catch (x) {} som(); }; function som() { $('som').textContent = mudo ? 'Ligar o som' : 'Desligar o som'; } som();
  function oficina() { var c = $('oficina'), o = cx; c.width = 260 * DPR; c.height = 170 * DPR; cx = c.getContext('2d'); cx.scale(DPR, DPR); carro(130, 155, 128, CORES[cor], true, false); cx = o; }
  function pinta() { marca('cor', cor); marca('enf', enfeite); etapas(); botao(); oficina(); desenha(); } pinta(); if (document.fonts && document.fonts.ready) document.fonts.load('20px "Bagel Fat One"').then(pinta, pinta);
  window.__corrida = { get: function () { return { estado: estado, fase: fase, feitas: feitas, meta: meta, carga: carga, v: v, px: px, carros: carros, pilhas: pilhas, curva: curva, total: total, volta: volta }; }, piloto: function (e, d, f) { esq = e; dir = d; freio = f || 0; }, vai: function (n) { prepara(n); }, anda: anda, pula: function () { tempo = 0; estado = 'corre'; }, desenha: desenha, fases: F };
})();
