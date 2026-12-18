# Lousa — guia para sessões de desenvolvimento

Lousa é um app web (PWA) de **lousa digital** — cada pessoa escreve ou desenha no celular e todos revelam juntos — que cresceu para **jogos de festa** na mesma sala: Adedonha/Stop, Segue o Fluxo, Conexões, Rabisco Sem Fio e Super Senha, com modo **Telão** (TV). O dono do projeto fala português; **responda sempre em português** e escreva textos de interface, comentários e mensagens de commit em português.

## Arquivos

| Arquivo | O que tem |
|---|---|
| `index.html` | casca da página; carrega `app.css?v=N` e `app.js?v=N` |
| `app.css` | todo o estilo (tokens de tema, componentes, cada jogo, telão) |
| `app.js` | todo o app num IIFE só (~8.500 linhas): lousa, rede, jogos, telão, laboratório |
| `sw.js` | service worker; `VERSION = 'lousa-vN'` |
| `palavras.js` | banco de palavras do Super Senha (`docs/banco-de-palavras.md`) |
| `vendor/` | bibliotecas de terceiros (não editar) |
| `mockups/` | páginas soltas de proposta visual para o dono validar |
| `tests/` | testes Playwright (ver abaixo) |

**A cada versão publicada, troque o número nos 3 lugares**: `sw.js` (`lousa-vN`), `index.html` (`?v=N`, 2 vezes) e `app.js` (`fsub('Lousa · versão N')`). Sem isso o celular continua com a versão antiga em cache.

## Como o app é montado (o essencial para criar um modo de jogo)

- **Rede**: um aparelho é o **anfitrião** (`NET.role === 'host'`) e manda em tudo; os outros são convidados. O estado do jogo é o objeto global `G` (`G.mode`, `G.phase`, `G.round`, `G.cfg`…). Ações passam por `act({t:'...'})`: no anfitrião vão direto para `gameAct(from, a)`, no convidado viajam até o anfitrião. Depois de mudar `G`, o anfitrião chama `gPush()` (espalha o estado e redesenha).
- **Cada modo** tem seu roteador de ações (ex.: Conexões → `cxAct(from, a, host)`, chamado de dentro de `gameAct`), sua tela (HTML por fase, desenhada por `renderMode()`), sua cena de Telão (`tvStopScene`, `tvFluxoScene`, `tvConScene`…) e o comportamento dos bots (`botThink`).
- **Para registrar um modo novo**: `MODES` (nome, descrição, ícone vetorial, faixa de jogadores), `MODE_NM`, `GTAG`, `startMode(kind)`, a arte da vitrine e do lounge (`loungeArt`, `loungeInfo`/`loungeHTML`), o cartão em `gamePickHTML`, a cena do Telão, os bots, o histórico do jogador (`plogAdd`/`plogRound` → `pvHTML`, o "Resumo da partida") e os destaques do fim (`awardsHTML`, pódio `cerHTML`).
- **Folhas (sheets)**: `openSheet(win, aba)`, `syncSheet()`, `closeSheet()`. Janelas `room`, `player` e `pv` são "float" (abrem por cima do jogo, não da lousa).
- **Ações destrutivas** (recomeçar, trocar de jogo, encerrar) pedem confirmação com `confirmBox({title, text, ok, no, warn, onOk})`. Nada de "toque duas vezes".

## Rabisco Sem Fio (modo `rabisco`)

- Código em `app.js` no bloco "Rabisco Sem Fio" (`rsAct`, `rsHTML`, `tvRabiscoScene`, `rsBotThink`). Fases: `setup → bag (só saco preto) → deal → step → reveal → recap → end`.
- **Par/ímpar** (regra do jogo de tabuleiro): par = o dono desenha a própria palavra (`G.shift = 0`, N páginas); ímpar = o caderno vai direto ao vizinho (`G.shift = 1`, N−1 páginas), assim a última página é sempre palpite. `rsNbOf(id, passo)` diz qual caderno cada jogador tem em cada passo; `G.S` é o nº de páginas (par, no máx. `cfg.maxp`).
- **Desenhar usa a própria lousa** (todas as ferramentas, cores e pincéis): no passo de desenho a tela do modo fecha (`modeOpen` falso, como no Fluxo), `rsBoardSync` limpa a lousa uma vez por passo (guarda o que o jogador tinha e devolve no fim), `#rsBanner` mostra a palavra e o botão Pronto da lousa entrega (`rsSubmit`). O desenho enviado é `snapOf` da lousa só com traços e é mostrado com `renderMini` (`rsMini`/`rsHydrate`, `data-rsmini`). Palpites usam a tela do modo.
- **Desenhos ficam fora de `G`** (`RSD`, chave `rodada.caderno.página`), espalhados por `{k:'rsd'}` / `{k:'rsdall'}`; `G` só guarda quem fez cada página.
- **Palavras** (`cfg.src`): `cards` = cartas do jogo de tabuleiro (o app **só rola o dado** e a pessoa **digita** a palavra daquele número, `dealOk` com `w`; o app não tem as cartas), `bag` = saco preto (`G.bag` → `G.pool`; trocas queimam a palavra em `G.burn`, ninguém repete), `app` = banco próprio do app (`RS_WORDS`, dado ou escolha). A partida só começa quando todos dão Pronto.
- **Cada um fica com o próprio celular**: os cadernos viajam pelo app. Nunca peça para "passar o celular".
- **Revelação em cartões** (`reveal`): `G.ri = -1` é a escolha de qual caderno abrir (`rsPick`, quem escolhe é `rsChooser()`: dono do anterior ou anfitrião; sobrando um só, abre sozinho). Num caderno, `G.rp`: 0 = verso, 1..S+1 = um cartão por vez (`rsSeq()`: páginas e a palavra secreta **no fim**, ou no começo com `cfg.wordAt`), S+2 = **conferência dos pontos** (cada linha mostra o motivo, `rsScore().why`; anfitrião/dono tocam no ponto para dar ou tirar, `rsJudge`). Virar cartão = o antigo gira até 90° (`rsGhostPrep` guarda uma cópia com o canvas) e o novo desabrocha (`rsFlip`).
- Pontos: competitiva (automática por `rsSame`, o dono/anfitrião ajusta), amistosa (favoritos) ou sem pontos.
- **Identidade do caderno**: cada caderno tem uma cor com nome (`RS_NBC`, `rsNbC`/`rsNbName`/`rsNbTag`), mostrada como aramezinho no cartão da palavra, na tela do palpite e nos cartões da revelação. O prazo de uma página é da página que acabou: em `rsTimeUp` fixe `G.step` **antes** de entregar (entregar pode avançar o passo na hora).
- **Tamanho dos desenhos**: use container query (`container-type:size` + `min(100cqw, 100cqh*var(--ar))`) para o desenho ocupar o espaço que sobra sem achatar nem vazar.
- **Quedas e reconexão**: o fim da página é uma hora absoluta (`G.tEnd`, `rsTimerSync`): quem volta refaz a conta e, se o prazo passou com o anfitrião fora, a página fecha. O convidado guarda a entrega pendente (`MV.rsPend`) e reenvia a cada 3 s até o anfitrião confirmar (o anfitrião ignora repetidas). O desenho em andamento (`lousa.rsbk`) e o palpite digitado (`lousa.rsg`) sobrevivem a recarregar a página.
- **Sem balões durante o desenho** (`balloon` retorna se `rsDrawing()`); o cartão da palavra esmaece enquanto o dedo está na lousa (`body.rsink`).

## Super Senha (modo `senha`, v125)

Adivinhar palavras por dicas, em equipe, duplas que se revezam ou cada um por si. Dois jogos: **Carta na Testa** (`cfg.mode = 'nt'`, uma carta por vez até o tempo acabar; na testa ou no Telão; visual **pilha de cartas** ou **letreiro**) e **Rajada** (`'lr'`, uma lista fixa por vez; pular só gira dentro dela).

- **Fases**: `setup → bag (saco preto, se ligado) → teams (sorteio das equipes) → prep (antessala da vez) → play → vez (conferência, contestação) → score (placar da rodada) → enc (encomenda) → end`. Roteador `ssAct`; telas `ssHTML` (uma função `ss*HTML` por fase); Telão `tvSenhaScene`; bots `ssBotThink`; laboratório `ssLab` (`ssnt`, `ssplate`, `sslr`, `sstv`, `ssdraw`, `ssend`).
- **Palavras fora de `G`**: o baralho do anfitrião é `SSD` (salvo em `lousa.ssd`); `G.tn.q` só tem as cartas da vez. O banco fica em `palavras.js` (carregado só quando o modo abre, `ssBank()`); veja `docs/banco-de-palavras.md`.
- **A vez é um registro**: `G.tn.log` é uma string (`o` acertou, `s` pulou, `f` anulada) com versão `lv`; quem marca manda o registro inteiro (`ssLog`, que está em `OQ_LAST`: só o último vale). `ssView(tn, log)` deriva tudo (fila, pontos, pulos restantes, prazo com bônus). Desfazer = tirar a última letra. Nunca guarde estado derivado em `G`.
- **Relógio**: `tn.c0` = começo da contagem 3-2-1, `tn.t0` = começo da vez, tudo em `hostNow()`; o fim é `ssTEnd(tn, view)` (com os segundos ganhos e perdidos). Quem volta recalcula.
- **Camada da vez** `#ssPlay`: fica no `body` (classe `body.ssplay`), FORA de `.mode`, para a tela cheia e o celular deitado. `ssKind()` diz o que este aparelho mostra: `head` (carta na testa, gestos), `ctl` (controle: Anular e Acertou em cima, Pular com pulos restantes, Desfazer), `watch` (quem assiste). Enquanto ela está aberta, o aviso "Vire o celular em pé" e a trava em pé da lousa ficam desligados.
- **Motor visual** `class SsStage`: um palco por aparelho (`head`/`ctl`/`watch`/`tv`). Ele recebe o registro e anima só a diferença (uma letra a mais = efeito; uma a menos = desfazer; o resto = remonta sem efeito). Contagem, "Vai!", vira carta, voo para a lista (`flyToList`, trajeto reto, nunca passando pelo relógio), tempo ganho e perdido (`ssTimeFx`). Carta do saco preto = carta preta (`.ss-card.sbag`) e letreiro violeta misterioso (`.ss-pin.sbag`); encomenda = `.enc`.
- **Telão**: o palco da TV é uma caixa de tamanho fixo `SS_TVW × SS_TVH` (`ss-tvbox`) ampliada por `transform` (`ssTvK`); o tamanho fica em `data-ssk` e `ssK0` divide as medidas por ele (como o `FXK` do Conexões). `tvFit` mede essa caixa pela classe. Conteúdo gerenciado pelo motor fica em nó com `data-keep`.
- **Classes (regra do modo)**: TODA classe do modo começa com `ss-` e toda variável com `--ss-`; o CSS do modo é um bloco só no fim de `app.css`. Para ajustar o visual, mexa só em seletores `.ss-*`. Componentes do app usados de propósito: `nbtn`, `seg`, `tg`, `mstep`, `mgroup`/`mrow`, `lnk`, `sbtn`, pódio `cer`. Não crie regra genérica (`.mode button`, `.mb svg`…) para acertar algo do modo; e nenhuma regra `.ss-*` pode pegar elemento de outro modo. `node tests/classes.js` abre todas as telas do modo e falha se algo vazar (nos dois sentidos).
- **Tamanho**: as cartas usam container query (`container-type:size` no palco + `cqw/cqh`), então o mesmo HTML serve para celular em pé, deitado e TV. Elementos de tamanho fixo: nada muda de tamanho ao passar o dedo.
- **Ainda não feito**: o formato "todas as duplas juntas" do revezamento; a fonte "Dicionário" está vazia até o banco definitivo.
- Testes: `node tests/smoke-senha.js [nt|plate|lr|tv]` (partida inteira com bots; quadros `tests/out/ss-*`, a vez fotografada com o celular deitado), `node tests/classes.js`, `node tests/tv.js ss` (quadros `tv-5*`/`tv-6*`).

## Design: regras já decididas

- **Reaproveite os padrões existentes** antes de criar outro: botões `nbtn` / `nbtn pri` + `press` (o primário é o gradiente com relevo), seletor `seg(...)`, `stepper(...)`, grupos `mgroup`/`mrow`/`mdesc`, cabeçalho `mHead`/`cxHead`, títulos de seção, link de texto.
- **Pílula só para o que é clicável.** Informação não vira pílula.
- **Ícones sempre vetoriais** (`svg(path)`, `cxIcon(nome)`, conjunto Material Design Icons). **Nunca emoji** na interface.
- **Funciona nos dois temas** (claro e escuro) e no modo daltonismo; use os tokens (`--panel`, `--panel2`, `--tx`, `--tx2`, `--tx3`, `--line`, `--accent`, `--acc-tx`…), nunca cores soltas para texto e fundo.
- **Movimento orgânico, com vida e impacto, sem poluir**: entradas com mola, trocas com morph (o elemento que estava na tela vira o próximo; nada some "do nada"), nada que pisque ou reinicie sozinho.
- **Mesas grandes**: toda animação que mostra jogadores precisa funcionar com 2 e com 10+. Não corte em silêncio (já teve limite de 6 escondido); diminua os elementos e, passando do limite visual, mostre o resto de outro jeito (ex.: "+N").
- **Nomes comerciais de jogos não entram no app** (nem "Match 5", nem "Telestrations"): cada modo tem nome próprio.

## Terminologia (mantenha igual em todos os modos)

- **anfitrião** (nunca "host" na tela), **jogadores**, **a mesa** (quem está jogando), **partida** (o jogo inteiro) e **rodada**.
- Botões do fim de jogo: **Sair do modo** e **Nova partida**. Voto: **Vale / Não vale**.
- Conexões: as faces dos dados/cartas são **conceitos** (não "palavras", não "categorias"); o que o jogador escreve é a **conexão**. "Categoria" é termo da Adedonha.

## Armadilhas que já custaram retrabalho (não repita)

1. **Curva única no WAAPI**: `el.animate(frames, {easing})` aplica a curva na linha do tempo inteira e encurta pausas (um carimbo que devia ficar ~1 s ficou 0,4 s). Quando há pausas, ponha `easing` **em cada quadro-chave** e deixe o efeito linear.
2. **Fade a partir de 1**: ao sumir com algo que já está meio apagado, comece de `getComputedStyle(el).opacity`, senão ele acende antes de apagar.
3. **Reaparecer com transição de CSS**: se o elemento tem `transition: opacity` e você tira um `opacity:0` inline, ele "pisca". Troque sem transição (veja `cxSetOp`).
4. **Brilho cortado**: `overflow:hidden` + `text-shadow`/glow desenha um retângulo colorido. Não recorte texto com brilho.
5. **Regras genéricas vazando**: `.mcard svg{color:var(--acc-tx)}` pintou a arte dos jogos com a cor do usuário. Use `>` ou um seletor mais específico para a arte de cada jogo.
6. **Redesenho que reinicia animação**: `syncSheet()` pula o redesenho quando o HTML não mudou. Então **não ponha nada que muda sozinho** (horário, `Date.now()`) no HTML; animação de entrada entra por classe adicionada ao abrir (ex.: `.gpick.ani`).
7. **Palco recorta**: o palco do jogo tem `overflow:hidden`; o que pula para fora (ex.: "+2" acima do avatar no topo) é cortado. Mantenha os efeitos dentro dele.
8. **Virar carta**: `backface-visibility` falha em alguns celulares e mostra a face antiga espelhada. Vire em duas metades e troque o conteúdo quando a carta estiver de lado (90°).
9. **Cópia fantasma**: quando um avatar "sai" da fila para uma animação, esconda o original (o lugar fica vazio) e devolva no fim, na mesma posição, tamanho e opacidade.
10. **Texto sobre texto**: título de efeito não pode aparecer por cima de outro texto ainda visível; esconda o de baixo antes e só traga de volta depois.
11. **Mesmo efeito nos dois lados**: quando dois resultados são parecidos (Vale / Não vale), eles fazem o mesmo gesto com personalidade diferente.

## Telão (v104)

- **Cena nunca contém filho absoluto**: o `tvFit` mede só os filhos no fluxo e centraliza o bloco. Selo no canto, balão e rodapé ficam **fora** de `.tv-sc` (ex.: `#tvLink`, `.tv-dock`). Um `position:absolute` dentro da cena já deslocou tudo 150 px para a esquerda.
- **Grade de cartas** (`.tvw-grid`) usa `tvGrid(n)` (colunas, linhas e escala do avatar por quantidade e orientação) com flex-wrap centralizado; não use `aspect-ratio` + `max-height` em item de grid (as linhas encolhem e as cartas se sobrepõem).
- **Ajustes do anfitrião** (`tvCfg`, `tvCtlHTML`): som, volume, onde toca o sorteio, tamanho, margem, guia de bordas (`cal`), sala de espera x quadros, esconder andamento (`priv`), rodapé (`strip`), QR (`qr`), reações (`rx`). Novo ajuste: entra em `tvCfg`, em `tvCtlHTML` e é lido na TV por `TV.cfg`.
- **Esconder andamento** (`tvPriv()`): a TV mostra só totais; nenhuma cena nova pode mostrar quem terminou, quem digita ou conteúdo escrito/desenhado antes da revelação.
- **Estabilidade**: a TV manda `tvst` a cada 12 s (tela, motor, conexão); o anfitrião manda `tvhb` com a assinatura da fase (`tvSig`) a cada 6 s e, se a TV está em outra fase, ela pede `tvsync` e o anfitrião reenvia tudo (`tvFull`). O selo `#tvLink` mostra Ao vivo / Reconectando / Sem sinal. Ao voltar de suspensão a TV reconecta a ponte e pede o estado.
- **Painel do celular (escolha 1B)**: prévia da TV no topo (cena atual vem em `tvst`: `t`, `s`, `g`), margem e tamanho por − / +, som e esconder andamento à vista, o resto em "Mais ajustes".
- **Esconder andamento (escolha 2B)**: `tvAnon(n, feitos)` mostra cartas viradas sem rosto nem nome que acendem conforme a mesa termina; na corrida (`tvRace`) viram pontinhos.
- **Atividade na TV (v106)**: `tvSay` mostra escrevendo, desenhando e apagando (só na lousa livre, na escrita do Segue o Fluxo e nos passos do Rabisco; nunca com esconder andamento). Com carta da pessoa na tela a frase ocupa o lugar do status da carta (`tvSaySlot`, altura fixa, 5,5 s); sem carta vai para a faixa `#tvSay` no rodapé. Nada flutua sobre o jogo. As frases são as de `PHRASES` mais `tvPhrase`; frase nova de balão: ponha em `PHRASES`, vale para celular e TV.
- **Pareamento rápido (v107)**: o anfitrião tenta enviar o `tvgo` a cada 300 ms no começo, a busca por código da sala pergunta a cada 500 ms, a TV mostra as 4 letras assim que a página abre e o MQTT reconecta com espera curta (500 ms × 2ⁿ). `tests/tv-pareio.js` mede o pareamento com um broker MQTT local (veja o comentário no arquivo); com 250 ms por salto ficou em ~1 s. O que sobra de demora real é a rede dos brokers públicos.
- **Animações do celular na TV (v108, escolha "cena a cena")**: a revelação do Conexões na TV usa o MESMO palco do celular (`.tvcxp` dentro de `.tvcx-box`, ampliado por `transform`; `cxRvSync` dirige carta, carimbos, match, voto e voo para a lista). `tvCxPost` (em `tvPost`) mede a ampliação em `FXK`; os efeitos `cx*` medem com `rc(el)` (retângulo dividido por `FXK`) e anexam em `cxRoot()` (o palco da TV ou `modeEl`). Em código novo de efeito, nunca chame `getBoundingClientRect` direto: use `rc`. Não ponha a classe `mode` em nada da TV (`body.tv .mode` some). Teste: `node tests/tv-con-anim.js` (quadros em `tests/out/tvca-*.png`). Layout adaptável (não é só 4K): o par colorido (`tvPair`) fica no alto, centralizado, com o status; embaixo, duas colunas de mesmo peso: o palco do celular (palavra que está saindo) e a lista "Já saíram" (a mais nova em cima, as antigas esmaecem para baixo por máscara). Em tela em pé vira uma coluna. O quadro todo é ampliado até caber (`tvConReveal`, `TV_CXW/H`, `TV_CXPW/H`) e a faixa de jogadores encolhe nessa cena (`sm`). **Adedonha (v113)**: a votação "uma resposta por vez" usa o MESMO cartão do celular (`stVtCard`, HTML único para celular e TV) num palco `.tvstp` ampliado (`tvStopReview`, `tvStopPost` mede `FXK` e chama `vfxRun(raiz)`: carimbo, contagem de pontos, moedas). Ao lado: votos Vale / Não vale com avatares e a lista "Já votadas" com fade. Teste: `node tests/tv-stop-anim.js` (quadros `tests/out/tvst-*.png`; `W`/`HT` para outra tela). **Segue o Fluxo (v114)**: a conferência já espelha a do celular (herói do fluxo, grupos, "Sem resposta"); a troca de cena na TV agora sai em .2 s e só então entra a nova (antes a galeria aparecia por baixo do herói: texto sobre texto). **Rabisco (v115)**: a revelação na TV leva a identidade do caderno (cor com nome e espiral, `--nb` = `rsNbC`) no cartão, na escolha do caderno e no resultado. **Rabisco na TV (v117)**: a revelação tem três colunas centradas no cabeçalho: quem e qual passo (avatar, ação, "Página n de S", cor do caderno) | a folha em destaque (desenho a ~56% da altura) | lista "Já passaram" à direita (mais nova em cima, número do passo, autor, miniatura ou texto, fade embaixo), igual às outras cenas. Em tela em pé empilha. Nunca ponha vagas vazias ou colunas que mudem de tamanho. **Telão de abertura e reações (v118)**: confetes do fundo vêm de `tvBits()` (posição, tamanho, balanço e tempo espalhados, sem ordem em escada); reações na TV (`tvReact`) levam o avatar e o nome de quem reagiu, porque ícones se repetem e nomes não; a sala de espera (`tvLobby`) tem painel dos jogadores (nomes quebram linha, nunca cortam) e quatro cartões grandes dos jogos, cada um com a cor do jogo. **Cabeçalho, sorteio e sala de espera (v119)**: `.tv-top` é grade `1fr auto 1fr`, então o título fica no centro da TELA (não do que sobra entre a marca e o QR). O sorteio do Conexões na TV usa o MESMO palco do celular (`cxRollBox(host)` serve aos dois; `.tvrl` ampliado, `tvCxPost` chama `cxRollSync`, a lista de pares só aparece quando `.ready`): dados ou cartas saem um a um, sem quadrado escuro atrás dos ícones. Na sala de espera quem chega cai com mola, solta faíscas e anel na própria cor; quem sai acena, sobe e o vão fecha (`tvLbBurst`). **Sorteio da letra (v120)**: o palco `.tvd-fx` tem altura fixa (310 px) e a lista de categorias reserva espaço desde o início, para a cena não pular quando a letra cai; o início do giro já usa `G.dAt` com o relógio do anfitrião (`hostNow()`), igual ao celular. **STOP (v121)**: na TV roda o MESMO efeito de tela cheia do celular (`stopFxShow`/`stopFxStage` chamados em `tvStopPost`, ampliado com `zoom` em `body.tv`), no lugar do octógono parado. **Polimento (v123)**: `tvPatch` NUNCA move um nó que já está na ordem certa (comparar com `nextElementSibling`, pulando `tv-gone`; mover reinicia as animações CSS e a cena parecia "recarregar" ~2 s depois de abrir). Faixa de jogadores = cartões (não pílulas) numa grade balanceada (`--cols`, 6+5 em vez de 6+1), nome e situação em duas linhas de altura fixa; corrida com trilho dividido por pergunta; palavras dos pares nunca cortadas (quebram em espaços). O palco do sorteio da letra precisa de `grid-template-columns:minmax(0,1fr)` (o brilho `dglow` alargava a trilha e deslocava a letra 40 px). **v124**: `tvPatch` marca como `tv-gone` quem vai sair ANTES de ordenar os que ficam (senão o que sai conta como vizinho e empurra os outros). `.tv-sc` tem transição de `transform`, então o ajuste do `tvFit` desliza em vez de estalar. Conexões na escrita: o cronômetro vive num painel único com a corrida (`.tvx-side`, legenda "Tempo restante"). `node tests/tv.js all` imprime `MOVIDOS` (nós reinseridos = animação reiniciada) e `ESCALAS` (cenas com mais de uma escala): mantenha os dois vazios. **Sem saltos (v122)**: `tvFit` só DIMINUI a escala dentro de uma mesma cena (nunca cresce de volta), e palcos de tamanho fixo (`.tvcx-box`, `.tvstp-box`, `.tvd`) são medidos pela caixa, não por `scrollHeight` (efeitos que transbordam faziam a cena reajustar no meio da animação). Cena nova: se ela precisa de `tvFit` para caber, reduza o tamanho; o ideal é caber sem ajuste. Os testes `tv-con-anim`/`tv-stop-anim` imprimem quantos ajustes de escala distintos houve. Testes: `tests/tv-stop-draw.js` (quadros `tvdr-*`), `tests/tv-con-roll.js` (`DECK=1` para cartas), `tests/tv-lobby-anim.js`. **Sincronia (v116)**: tudo que depende de tempo usa o relógio do anfitrião (`hostNow()`/`cxNow()`, `NET.off` medido por `clockSync`, que a TV também faz); o pódio (`cerHTML`) agora começa pela hora de `G.v0`, não pela chegada da mensagem; na TV a janela de "recém-chegado" do Conexões é 2,4 s maior. `node tests/tv-sinc.js` mede com relógios trocados e rede assimétrica (erro da TV = metade da assimetria da rede, ~250 ms no pior caso simulado). Falta levar o mesmo para o sorteio/STOP da Adedonha.
- Mockup das decisões: `mockups/telao-decisoes.html`.

## Laboratório (para ver animações sem jogar)

Toque 7 vezes na linha "Lousa · versão N" nos Ajustes → aparece "Animações do Conexões" e "Animações da Adedonha". `labRun('match' | 'vote' | 'ok' | 'bad' | 'end' | 'write' | 'letter' | 'stopend')` monta uma sala de mentira e dispara o efeito; uma barra pequena (`labBar`) fica por cima do jogo para repetir. Um modo novo deve ganhar sua seção no laboratório.

## Quedas de conexão (v99)

- **Cronômetro**: `TM.end` é hora de relógio (`Date.now`), nunca `performance.now` (o relógio monotônico para com a tela apagada). Leia o que falta com `tmLeft()`. O anfitrião guarda o cronômetro na sessão (`tmSnap`/`tmRestore`), então recarregar a página não o perde.
- **Temporizadores do anfitrião que movem a partida** usam `hostLater(fn, ms)` / `hostClear(id)` (guardam a hora de vencimento). Ao voltar ao app, `hostCatchUp()` roda o que já venceu. Não use `setTimeout` puro para avançar a partida.
- **Ações do convidado** passam por `act()` → fila `OQ` (`oqPush`): numeradas, guardadas em `lousa.outq`, reenviadas a cada 3 s até o anfitrião responder `gak`. O anfitrião não repete número já executado (`gaSeen`) e descarta ação de outra partida (`G.gid`) ou rodada. Ação nova precisa ser idempotente ou aceitar essa dedução; `ans` é "só a última vale" (`OQ_LAST`).
- **Aviso**: `netStateTick` mostra a faixa `#netStrip` (informação, não botão) só enquanto está sem sinal.
- `node tests/net-drop.js [cenário]` simula as quedas com dois celulares e um fio falso; `tests/quedas-manual.md` lista o que só aparelho real prova.

## Testes

- No `file://` o app expõe `window.__ev(expr)`, que avalia código dentro do app (acessa `G`, `act`, `simStart`…).
- `simStart(n)` cria uma sala com n jogadores de mentira (bots); `simAddBot()` põe mais um.
- `tests/run-all.sh` roda a bateria inteira (~6 min) e diz o que falhou. Cada teste também roda sozinho com `node tests/<arquivo>.js`; imagens vão para `tests/out/` (fora do git).
  - `smoke-con.js`, `smoke-stop.js`, `smoke-fluxo.js`, `smoke-rs.js`, `smoke-senha.js`: cada jogo de ponta a ponta.
  - `classes.js`: vazamento de CSS entre o Super Senha e o resto do app.
  - `picker.js`: vitrine sem rolagem e sem redesenho à toa.
  - `anim-match.js [enc|fan] mesa iguais`: quadros do match e se todos aparecem.
  - `transitions.js`, `layers.js`: transições da lousa e texto duplicado nos temas.
  - `tv.js all`: Telão com todos os jogos.
  - `tv-sizes.js [all|tela]`: Telão em formatos de tela (sem argumento: TV 1080p, o notebook do print e tablet em pé; `all`: 10 formatos, ~20 min) com 11 jogadores; falha se algo sai da tela ou fica fora do centro. `N=14 node tests/tv-sizes.js all` testa mesa maior.
  - `tv-sync.js`: TV perde mensagem e se corrige; `tv-baloes.js`: balões de atividade e modo esconder andamento.
  - `perf-stop.js`: quadros perdidos no STOP com CPU 4× mais lenta.
- **Antes de entregar**: rode a bateria e **olhe as imagens** dos quadros importantes (o que o teste não mede, o olho pega). Para animação, capture vários quadros em tempos fixos e monte uma tira.
- Os avisos de conexão recusada a servidores de sinalização (relays nostr, MQTT) no ambiente de teste são esperados; não são erros do app.

## Git

- Trabalhe na branch indicada pela sessão; não abra PR sem pedido.
- Mensagem do commit começa com a versão (`v92: ...`) e diz em português o que mudou para quem usa.
- Não escreva identificadores de modelo em commits nem no código.
