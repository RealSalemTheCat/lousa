# Lousa

Lousa digital para jogos de festa: escreva ou desenhe, gire a tela e mostre para a mesa.

## Publicar no GitHub Pages
1. Envie todos os arquivos desta pasta para a raiz do repositório.
2. Em **Settings › Pages**, escolha **Deploy from a branch**, branch `main`, pasta `/ (root)`.
3. O app fica em `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/`.

## Jogar em grupo (botão Sala ou Jogos)
Sala, jogos, rodada e placar ficam numa janela só, com abas. Criar uma sala não obriga a escolher jogo: o padrão é a Lousa livre, e o anfitrião escolhe um jogo na aba Jogos quando quiser.
- **Online (código):** o anfitrião cria a sala e recebe um código curto (ex.: GATO-27) e um QR com o link. Os outros digitam o código ou escaneiam o QR. A internet é usada só para os celulares se encontrarem (rede pública Nostr); depois a conexão é direta entre eles.
- **Offline (QR):** sem internet. O convidado escaneia o QR do anfitrião e mostra o QR de resposta para a câmera dele. Todos no mesmo Wi-Fi ou no roteador do celular do anfitrião.

Depois da primeira visita, o app abre mesmo sem internet.

## Bibliotecas incluídas
qrcode-generator (MIT), jsQR (Apache-2.0), Trystero (MIT).

## Arquivos
- `index.html`: estrutura da página (só marcação).
- `app.css`: todo o visual: tokens de design, componentes, temas da lousa, jogos e telão.
- `app.js`: o código do app, num único escopo, organizado por seções (`/* ===== nome ===== */`).
- `vendor/`: bibliotecas de terceiros, minificadas e sem alterações.
- `sw.js`: guarda tudo para uso offline. Ao publicar uma versão, troque `VERSION` aqui e o rótulo "Lousa · versão N" em `app.js`.

## Aparência da interface
- Claro por padrão; escuro automático quando o aparelho está no modo escuro (Ajustes › Aparência permite fixar Claro ou Escuro). O telão é sempre escuro.
- As cores da interface são tokens no topo de `app.css` (`:root` para o claro, `html[data-scheme=dark]` para o escuro). Use `var(--panel)`, `var(--tx)`, `var(--line)` etc. em vez de cores fixas; para estados use `--g` (certo), `--r` (erro), `--y` (dourado), `--b` (azul), `--o` (laranja).
- `--accent` é a cor do jogador; como texto, use `--acc-tx` (a mesma cor ajustada para ser legível no esquema atual).
- Painéis: no celular sobem de baixo; em telas a partir de 900 px ficam ao lado (padrão) ou no centro (Ajustes › Aparência › Painéis).
- Seletores de opções: use sempre `.seg` (ou a função `seg()` do app). O indicador que desliza é calculado sozinho para qualquer `.seg`/`.tabs` com um botão `aria-pressed="true"`; não crie botões de opção com outro estilo.
- Efeitos (Ajustes › Aparência › Efeitos animados): o padrão é Completos (na TV, Automático). No Automático, o app mede a fluidez ao abrir e ao mostrar o quadro; se o aparelho engasgar, liga `body.fxlite`, que congela os fundos animados, tira o desfoque dos painéis e troca as transições com desfoque por versões leves. Vale só para aquela abertura: na próxima (ou depois de 10 min em segundo plano) ele mede de novo.
- Animações novas: anime só `transform` e `opacity` sempre que der (rodam na placa de vídeo). `filter`, `background-position`, `mask-position`, `box-shadow` e variáveis `--x` animadas repintam a cada quadro; se precisar delas em algo contínuo, pause no `body.fxlite`. Cada `@keyframes` precisa de um nome único (nome repetido faz um tema usar a animação de outro).
