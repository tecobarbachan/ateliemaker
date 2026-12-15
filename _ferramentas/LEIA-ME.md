# App do Ateliê MAKER — como funciona

O site virou um app instalável (PWA). Não precisa de loja: a pessoa instala direto pelo site.

Arquivos do app:
- `manifest.webmanifest` — nome, cores e ícones do app
- `sw.js` — guarda o site no aparelho para funcionar sem internet
- `app.js` — botão "Instalar o app", e toque no jogo em iPhones/iPads antigos
- `icons/` — ícones (Android, iPhone/iPad, Mac, favicon)
- `fonts/` — fontes guardadas no próprio site (antes vinham do Google Fonts)
- `compat.css` e `compat-inicio.css` — ajustes que só valem em aparelhos antigos (iOS 12+, Android 5+)

## Ao mudar o site
1. Se mudar `site.css` ou o `<style>` do `index.html`, gere de novo os arquivos de compatibilidade:
   `npm i postcss autoprefixer` e depois
   `node _ferramentas/compat.js site.css compat.css`
   (para o index, copie o conteúdo do `<style>` para um arquivo e rode o mesmo comando com saída `compat-inicio.css`).
2. Em `sw.js`, aumente a versão (`ateliemaker-v1` → `ateliemaker-v2`) para os apps instalados baixarem a novidade.
3. Página nova? Acrescente o nome dela na lista `ARQUIVOS` do `sw.js` e copie o bloco de metatags do app que está no `<head>` das outras páginas.
