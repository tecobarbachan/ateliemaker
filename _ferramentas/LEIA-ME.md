# Site e jogos do Ateliê MAKER: como funciona

O site é feito de páginas simples, publicadas pelo GitHub Pages. Os jogos podem ser instalados e funcionam sem internet.

## Jogos (página `jogos.html`)
- `jogo/`: Ligue o LED, 20 fases. O jogo está em `jogo/circuitos.js`, que também é usado na página inicial.
- `jogo/luz/`: Laboratório da Luz, 15 fases e modo livre.
- `jogo/robo/`: Robô Maker, 15 fases.
- `jogo/banda/`: Banda Maker, 12 fases, composição e palco. Os sons são feitos pelo navegador, sem arquivos de áudio.
- `jogo/xadrez/`: Xadrez Maker, 12 lições e partida. As regras e o computador ficam em `regras.js`; a tela, em `xadrez.js`.
- `jogo/corrida/`: Corrida de Papelão, 6 etapas. As metas de cada etapa estão no começo de `corrida.js`.
- `postagens/`: imagens usadas nos agendamentos do Metricool. Nenhuma página usa.
- `jogo/jogo.js`: botão "Instalar o jogo" e toque em iPhones e iPads antigos. Vale para os três.
- `jogo/comum.js` e `jogo/jogos.css`: mapa de fases, progresso salvo e visual dos dois jogos novos.
- `baixar/`: cada jogo num arquivo só, para abrir no computador sem internet.

## Ao mudar um jogo
1. Aumente o número da `VERSAO` no `sw.js` daquele jogo, para os aparelhos instalados receberem a novidade.
2. Gere de novo o arquivo dele em `baixar/`.

## Ao mudar o visual do site
Se mudar `site.css` ou o `<style>` do `index.html`, gere de novo os ajustes para aparelhos antigos (iOS 12+, Android 5+):
`npm i postcss autoprefixer` e depois `node _ferramentas/compat.js site.css compat.css`
(para o index, copie o conteúdo do `<style>` para um arquivo e use a saída `compat-inicio.css`).

## Contador de visitas

As páginas e os jogos têm, antes de `</body>`, o contador do GoatCounter (conta `barbachan`, a mesma do barbachan.com.br). As visitas deste site aparecem no painel com `ateliemaker.com` na frente do endereço. Página nova precisa das mesmas linhas. Os arquivos de `baixar/` ficam sem o contador, para funcionarem sem internet.
