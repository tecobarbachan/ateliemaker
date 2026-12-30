/* Xadrez Maker: regras completas e o computador que joga. JavaScript antigo (ES5) de propósito. */
var XADREZ = (function () {
  'use strict';
  /* casas em 0x88: linha*16+coluna, linha 0 = primeira linha das brancas. Peças: 1 peão 2 cavalo 3 bispo 4 torre 5 dama 6 rei; pretas negativas */
  var CAV = [33, 31, 18, 14, -33, -31, -18, -14], DIA = [17, 15, -17, -15], RET = [16, 1, -16, -1], TOD = DIA.concat(RET), L = ' pnbrqk';
  function le(fen) {
    var p = fen.split(' '), e = { b: [], v: p[1] === 'b' ? -1 : 1, r: 0, ep: -1, m: +(p[4] || 0), n: +(p[5] || 1), k: { '1': -1, '-1': -1 } }, i, l = 7, c = 0, ch, x;
    for (i = 0; i < 128; i++) e.b[i] = 0;
    for (i = 0; i < p[0].length; i++) { ch = p[0].charAt(i); if (ch === '/') { l--; c = 0; } else if (ch >= '1' && ch <= '8') c += +ch; else { x = L.indexOf(ch.toLowerCase()); if (ch === ch.toUpperCase()) { e.b[l * 16 + c] = x; if (x === 6) e.k[1] = l * 16 + c; } else { e.b[l * 16 + c] = -x; if (x === 6) e.k[-1] = l * 16 + c; } c++; } }
    var r = p[2] || '-'; if (r.indexOf('K') >= 0) e.r |= 1; if (r.indexOf('Q') >= 0) e.r |= 2; if (r.indexOf('k') >= 0) e.r |= 4; if (r.indexOf('q') >= 0) e.r |= 8;
    if (p[3] && p[3] !== '-') e.ep = casa(p[3]); return e;
  }
  function casa(s) { return (s.charCodeAt(1) - 49) * 16 + s.charCodeAt(0) - 97; }
  function nome(q) { return 'abcdefgh'.charAt(q & 7) + ((q >> 4) + 1); }
  function escreve(e) {
    var s = '', l, c, v, x; for (l = 7; l >= 0; l--) { v = 0; for (c = 0; c < 8; c++) { x = e.b[l * 16 + c]; if (!x) v++; else { if (v) s += v; v = 0; s += x > 0 ? L.charAt(x).toUpperCase() : L.charAt(-x); } } if (v) s += v; if (l) s += '/'; }
    return s + ' ' + (e.v > 0 ? 'w' : 'b') + ' ' + ((e.r & 1 ? 'K' : '') + (e.r & 2 ? 'Q' : '') + (e.r & 4 ? 'k' : '') + (e.r & 8 ? 'q' : '') || '-') + ' ' + (e.ep >= 0 ? nome(e.ep) : '-') + ' ' + e.m + ' ' + e.n;
  }
  function atacada(e, q, por) {
    var b = e.b, i, t, x, d = por > 0 ? -16 : 16;
    if (!((q + d - 1) & 136) && b[q + d - 1] === por) return true; if (!((q + d + 1) & 136) && b[q + d + 1] === por) return true;
    for (i = 0; i < 8; i++) { t = q + CAV[i]; if (!(t & 136) && b[t] === 2 * por) return true; t = q + TOD[i]; if (!(t & 136) && b[t] === 6 * por) return true; }
    for (i = 0; i < 8; i++) { t = q + TOD[i]; while (!(t & 136)) { x = b[t]; if (x) { if (x === 5 * por || x === (i < 4 ? 3 : 4) * por) return true; break; } t += TOD[i]; } }
    return false;
  }
  function xeque(e, v) { return e.k[v] >= 0 && atacada(e, e.k[v], -v); }
  function peao(l, f, t, c, fl) { var u = t >> 4; if (u === 7 || u === 0) { l.push({ f: f, t: t, c: c, p: 5, fl: 0 }, { f: f, t: t, c: c, p: 2, fl: 0 }, { f: f, t: t, c: c, p: 4, fl: 0 }, { f: f, t: t, c: c, p: 3, fl: 0 }); } else l.push({ f: f, t: t, c: c, p: 0, fl: fl }); }
  function gera(e, soCap) { /* lances possíveis, sem conferir se o próprio rei fica em xeque */
    var b = e.b, v = e.v, l = [], f, x, i, t, d, dd, r;
    for (f = 0; f < 128; f++) {
      if (f & 136) { f += 7; continue; } x = b[f] * v; if (x <= 0) continue;
      if (x === 1) {
        d = 16 * v; t = f + d;
        if (!(t & 136) && !b[t] && (!soCap || (t >> 4) === 7 || (t >> 4) === 0)) { peao(l, f, t, 0, 0); if (!soCap && (f >> 4) === (v > 0 ? 1 : 6) && !b[t + d]) l.push({ f: f, t: t + d, c: 0, p: 0, fl: 3 }); }
        for (i = -1; i < 2; i += 2) { t = f + d + i; if (t & 136) continue; if (b[t] * v < 0) peao(l, f, t, b[t], 0); else if (t === e.ep) l.push({ f: f, t: t, c: -v, p: 0, fl: 1 }); }
      } else if (x === 2 || x === 6) {
        dd = x === 2 ? CAV : TOD; for (i = 0; i < 8; i++) { t = f + dd[i]; if (t & 136) continue; if (b[t] * v < 0 || (!b[t] && !soCap)) l.push({ f: f, t: t, c: b[t], p: 0, fl: 0 }); }
        if (x === 6 && !soCap) { r = v > 0 ? e.r & 3 : e.r >> 2; if (r && !atacada(e, f, -v)) { if ((r & 1) && !b[f + 1] && !b[f + 2] && !atacada(e, f + 1, -v)) l.push({ f: f, t: f + 2, c: 0, p: 0, fl: 2 }); if ((r & 2) && !b[f - 1] && !b[f - 2] && !b[f - 3] && !atacada(e, f - 1, -v)) l.push({ f: f, t: f - 2, c: 0, p: 0, fl: 2 }); } }
      } else {
        dd = x === 3 ? DIA : x === 4 ? RET : TOD; for (i = 0; i < dd.length; i++) { t = f + dd[i]; while (!(t & 136)) { if (b[t]) { if (b[t] * v < 0) l.push({ f: f, t: t, c: b[t], p: 0, fl: 0 }); break; } if (!soCap) l.push({ f: f, t: t, c: 0, p: 0, fl: 0 }); t += dd[i]; } }
      }
    }
    return l;
  }
  function dir(q) { return q === 0 ? 2 : q === 7 ? 1 : q === 4 ? 3 : q === 112 ? 8 : q === 119 ? 4 : q === 116 ? 12 : 0; }
  function faz(e, m) {
    var b = e.b, v = e.v, x = b[m.f]; m.u = [e.r, e.ep, e.m]; b[m.t] = m.p ? m.p * v : x; b[m.f] = 0;
    if (m.fl === 1) b[m.t - 16 * v] = 0; else if (m.fl === 2) { if (m.t > m.f) { b[m.f + 1] = b[m.f + 3]; b[m.f + 3] = 0; } else { b[m.f - 1] = b[m.f - 4]; b[m.f - 4] = 0; } }
    if (x === 6 * v) e.k[v] = m.t; e.r &= ~(dir(m.f) | dir(m.t)); e.ep = m.fl === 3 ? m.f + 16 * v : -1; e.m = (x === v || m.c) ? 0 : e.m + 1; if (v < 0) e.n++; e.v = -v;
  }
  function desfaz(e, m) {
    var b = e.b, v = -e.v; e.v = v; if (v < 0) e.n--; b[m.f] = m.p ? v : b[m.t]; b[m.t] = m.fl === 1 ? 0 : m.c;
    if (m.fl === 1) b[m.t - 16 * v] = -v; else if (m.fl === 2) { if (m.t > m.f) { b[m.f + 3] = b[m.f + 1]; b[m.f + 1] = 0; } else { b[m.f - 4] = b[m.f - 1]; b[m.f - 1] = 0; } }
    if (b[m.f] === 6 * v) e.k[v] = m.f; e.r = m.u[0]; e.ep = m.u[1]; e.m = m.u[2];
  }
  function legais(e) { var v = e.v; return gera(e).filter(function (m) { faz(e, m); var ok = !xeque(e, v); desfaz(e, m); return ok; }); }
  function pouco(e) { var i, x, n = 0, cor = -1, ig = true; for (i = 0; i < 128; i++) { if (i & 136) continue; x = Math.abs(e.b[i]); if (!x || x === 6) continue; if (x === 1 || x > 3) return false; n++; if (x === 2) ig = false; else { var c = ((i >> 4) + i) & 1; if (cor >= 0 && c !== cor) ig = false; cor = c; } } return n < 2 || ig; }
  function chave(e) { var s = escreve(e).split(' '); if (e.ep >= 0 && !legais(e).some(function (m) { return m.fl === 1; })) s[3] = '-'; return s.slice(0, 4).join(' '); }

  /* ---------- o computador ---------- */
  var VAL = [0, 100, 320, 330, 500, 900, 0], TAB = { /* da linha 1 à 8 das brancas */
    1: '0 0 0 0 0 0 0 0 5 10 10 -20 -20 10 10 5 5 -5 -10 0 0 -10 -5 5 0 0 0 20 20 0 0 0 5 5 10 25 25 10 5 5 10 10 20 30 30 20 10 10 50 50 50 50 50 50 50 50 0 0 0 0 0 0 0 0',
    2: '-50 -40 -30 -30 -30 -30 -40 -50 -40 -20 0 5 5 0 -20 -40 -30 5 10 15 15 10 5 -30 -30 0 15 20 20 15 0 -30 -30 5 15 20 20 15 5 -30 -30 0 10 15 15 10 0 -30 -40 -20 0 0 0 0 -20 -40 -50 -40 -30 -30 -30 -30 -40 -50',
    3: '-20 -10 -10 -10 -10 -10 -10 -20 -10 5 0 0 0 0 5 -10 -10 10 10 10 10 10 10 -10 -10 0 10 10 10 10 0 -10 -10 5 5 10 10 5 5 -10 -10 0 5 10 10 5 0 -10 -10 0 0 0 0 0 0 -10 -20 -10 -10 -10 -10 -10 -10 -20',
    4: '0 0 0 5 5 0 0 0 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 5 10 10 10 10 10 10 5 0 0 0 0 0 0 0 0',
    5: '-20 -10 -10 -5 -5 -10 -10 -20 -10 0 5 0 0 0 0 -10 -10 5 5 5 5 5 0 -10 0 0 5 5 5 5 0 -5 -5 0 5 5 5 5 0 -5 -10 0 5 5 5 5 0 -10 -10 0 0 0 0 0 0 -10 -20 -10 -10 -5 -5 -10 -10 -20',
    6: '20 30 10 0 0 10 30 20 20 20 0 0 0 0 20 20 -10 -20 -20 -20 -20 -20 -20 -10 -20 -30 -30 -40 -40 -30 -30 -20 -30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30',
    7: '-50 -30 -30 -30 -30 -30 -30 -50 -30 -30 0 0 0 0 -30 -30 -30 -10 20 30 30 20 -10 -30 -30 -10 30 40 40 30 -10 -30 -30 -10 30 40 40 30 -10 -30 -30 -10 20 30 30 20 -10 -30 -30 -20 -10 0 0 -10 -20 -30 -50 -40 -30 -20 -20 -30 -40 -50' }, k;
  for (k in TAB) TAB[k] = TAB[k].split(' ').map(Number);
  function avalia(e) {
    var s = 0, i, x, a, v, q, pesado = 0, b = e.b; for (i = 0; i < 128; i++) { if (i & 136) { i += 7; continue; } a = Math.abs(b[i]); if (a > 1 && a < 6) pesado += VAL[a]; }
    var fim = pesado < 2700;
    for (i = 0; i < 128; i++) { if (i & 136) { i += 7; continue; } x = b[i]; if (!x) continue; v = x > 0 ? 1 : -1; a = x * v; q = (v > 0 ? i >> 4 : 7 - (i >> 4)) * 8 + (i & 7); s += v * (VAL[a] + TAB[a === 6 && fim ? 7 : a][q]); }
    return s * e.v;
  }
  var fimT, nos, MATE = 100000;
  function ordena(l, e, m0) { l.forEach(function (m) { m.s = (m0 && m.f === m0.f && m.t === m0.t && m.p === m0.p ? 1e6 : 0) + (m.c ? 1000 + 10 * VAL[Math.abs(m.c)] - VAL[Math.abs(e.b[m.f])] / 10 : 0) + (m.p ? VAL[m.p] : 0); }); l.sort(function (a, b) { return b.s - a.s; }); return l; }
  function calma(e, a, b, h) {
    if ((++nos & 1023) === 0 && Date.now() > fimT) throw 'tempo'; var s = avalia(e), v = e.v, l, i; if (s >= b) return b; if (s > a) a = s; if (h > 6) return a;
    l = ordena(gera(e, true), e); for (i = 0; i < l.length; i++) { faz(e, l[i]); if (xeque(e, v)) { desfaz(e, l[i]); continue; } try { s = -calma(e, -b, -a, h + 1); } finally { desfaz(e, l[i]); } if (s >= b) return b; if (s > a) a = s; } return a;
  }
  function busca(e, d, a, b, h) {
    if (e.m >= 100) return 0; var v = e.v, em = xeque(e, v), l, i, s, n = 0; if (em) d++; if (d <= 0) return calma(e, a, b, 0);
    if ((++nos & 1023) === 0 && Date.now() > fimT) throw 'tempo';
    l = ordena(gera(e), e);
    for (i = 0; i < l.length; i++) { faz(e, l[i]); if (xeque(e, v)) { desfaz(e, l[i]); continue; } n++; try { s = -busca(e, d - 1, -b, -a, h + 1); } finally { desfaz(e, l[i]); } if (s >= b) return b; if (s > a) a = s; }
    return n ? a : em ? -MATE + h : 0;
  }
  function pensa(e, max, ms, vistas) { /* devolve os lances com nota, do melhor para o pior */
    var l = legais(e), melhor = null, d, i, s, a, r; fimT = Date.now() + ms; nos = 0; if (!l.length) return [];
    l.sort(function () { return Math.random() - .5; });
    for (d = 1; d <= max; d++) {
      try { a = -Infinity; r = []; ordena(l, e, melhor && melhor[0].m);
        for (i = 0; i < l.length; i++) { faz(e, l[i]); try { if (vistas && vistas[chave(e)]) s = 0; else s = -busca(e, d - 1, -MATE * 2, d > 2 ? -a : MATE * 2, 1); } finally { desfaz(e, l[i]); } r.push({ m: l[i], s: d > 2 && s <= a ? s - 1 : s }); if (s > a) a = s; }
        r.sort(function (x, y) { return y.s - x.s; }); melhor = r; if (Math.abs(r[0].s) > MATE - 100) break;
      } catch (x) { if (x !== 'tempo') throw x; break; }
      if (Date.now() > fimT) break;
    }
    return melhor || [{ m: l[0], s: 0 }];
  }
  function joga(e, nivel, vistas) {
    var r; if (nivel === 0) { r = pensa(e, 1, 200); if (Math.random() < .3) return r[Math.floor(Math.random() * r.length)].m; r = r.filter(function (x) { return x.s > r[0].s - 120; }); return r[Math.floor(Math.random() * r.length)].m; }
    r = nivel === 1 ? pensa(e, 2, 700, vistas) : pensa(e, 7, 1300, vistas); if (nivel === 1) r = r.filter(function (x) { return x.s > r[0].s - 25; }).slice(0, 3); return r[nivel === 1 ? Math.floor(Math.random() * r.length) : 0].m;
  }
  return { le: le, escreve: escreve, casa: casa, nome: nome, legais: legais, faz: faz, desfaz: desfaz, xeque: xeque, pouco: pouco, chave: chave, pensa: pensa, joga: joga, VAL: VAL, INI: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1' };
})();
if (typeof module !== 'undefined') module.exports = XADREZ;
