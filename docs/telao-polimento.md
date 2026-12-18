# Telão: polimento de layout, animação e acabamento

Documento de passagem para uma sessão nova. Leia inteiro antes de mexer em código.

## Por que uma sessão nova

As versões v118 a v124 corrigiram sintomas um a um (uma cena, um tamanho de tela, um print). O dono teve que pedir a mesma coisa várias vezes, porque:

- a causa comum dos saltos (zonas da tela que mudam de tamanho) nunca foi atacada;
- os testes rodaram quase só em 1920×1080 com 6 jogadores. O dono usa janelas de navegador como **1845×955 e 1836×948** e uma TV 4K;
- telas foram dadas como prontas depois de olhar um quadro parado, sem medir a cena inteira do começo ao fim;
- redesenhos foram feitos sem mockup e sem olhar a tela como um todo (ex.: o cronômetro do Conexões só foi posto numa caixa junto da corrida).

## Causa provável dos saltos (investigar primeiro)

`#tv` é uma grade `grid-template-rows: auto minmax(0,1fr) auto auto` (cabeçalho, palco, faixa de jogadores, rodapé). A altura do palco (`.tv-main`) é **o que sobra**. Então qualquer mudança nas outras zonas muda o palco, e `tvFit` reescala e recentraliza a cena inteira:

- `.tvpair-note` "Conectando ao servidor do telão…" aparece e some (o dono viu: quando a mensagem some, tudo desce de uma vez);
- a faixa de jogadores (`#tvStrip`) aparece/some (`nostrip`), muda de fonte por cena (`stripsm` = `sc.sm`), passa de 1 para 2 linhas quando entra alguém, troca `many`;
- o título do cabeçalho com ou sem subtítulo, código da TV (`tv-pc`) que aparece depois;
- o rodapé (`.tv-foot`) com botões que somem (Ativar som, Tela cheia) e a faixa `#tvSay`.

Além disso, várias cenas calculam o próprio tamanho por `innerHeight`/`innerWidth` (`tvConReveal`, sorteio do Conexões em `tvConScene`, `tvStopReview`, `tvd-fx` por `--z`), **não pela altura real do palco**. Resultado no print do dono (1845×955, 5 jogadores): o sorteio do Conexões transborda sobre a faixa de jogadores, que fica por cima de "10 pares · 3:00" e da lista de pares.

**Direção sugerida** (validar com o dono antes): zonas de tamanho FIXO por formato de tela. Cabeçalho com altura reservada, faixa de jogadores com altura reservada mesmo vazia (ou sempre por cima de um palco que já desconta essa altura), rodapé por cima (absoluto, fora do cálculo), avisos como "Conectando…" num lugar que não empurra nada. As cenas se dimensionam pela altura medida do palco (`.tv-main`), nunca por `innerHeight`. `tvFit` vira só rede de segurança.

## Lista do que o dono reportou e ainda está aberto

1. **Saltos de escala/posição**: o conjunto (não as letras em si) cresce e diminui do nada. Aparece no sorteio do Conexões (dados e cartas), sempre combinado com o painel de pares aparecendo, e ao terminar de carregar o telão. "Tudo é muito seco."
2. **Conexões, sorteio (1845×955)**: elementos se sobrepõem e atravessam: faixa de jogadores por cima do palco, "10 PARES · 3:00" atrás dos cartões de jogador, lista de pares maior que o palco.
3. **Conexões, escrita com cronômetro**: o dono não gostou do v124 (relógio + corrida numa caixa). Pede um desenho pensado para a tela toda. **Fazer 2 ou 3 mockups em `mockups/` e esperar a escolha antes de implementar.**
4. **Faixa de jogadores (todas as cenas)**: no Adedonha (sorteio), o nome não fica centralizado com o avatar quando não há situação (a segunda linha vazia reservada empurra o nome para cima). A altura deve ser fixa, mas o nome precisa estar centrado quando não há situação.
5. **Sala de espera**:
   - nome quebrando numa letra só ("SalemTheCa" / "t"). Nunca quebrar dentro da palavra; diminuir a fonte ou alargar a célula;
   - animação de entrada e saída desalinhada: as faíscas e o anel aparecem acima dos avatares. Provável causa: `tvLbBurst` mede o avatar no 1º quadro, quando ele ainda está deslocado pela animação de queda (`tvlbin` começa em `translateY(-5em)`). Medir a posição final (sem a animação) ou disparar no fim da queda;
   - o dono achou a animação feia: rever com mais capricho.
6. **Cores dos modos**: Rabisco Sem Fio e "Só a lousa" têm a mesma cor e o mesmo gradiente nos ícones (vitrine de jogos e outros lugares). Dar uma cor própria a cada um.
7. **Ficou de fora na v124**: categorias da sala de espera da Adedonha ainda são reinseridas (`MOVIDOS` em `tests/tv.js all`), e as telas de revelação e conferência do Fluxo e do Rabisco não foram olhadas de novo.

## Como trabalhar (obrigatório)

1. **Medir antes de mexer.** Escreva primeiro um teste que percorra cada jogo do começo ao fim (pareamento, sala de espera, cada fase) e grave a cada 100 ms o retângulo de `.tv-top`, `.tv-main`, `#tvStrip`, `.tv-foot` e da cena. Falha se:
   - alguma zona muda de tamanho dentro de uma mesma cena;
   - o conteúdo da cena encosta ou passa por cima do cabeçalho ou da faixa;
   - algum nó é reinserido (`MOVIDOS`) ou a escala muda (`ESCALAS`), como já faz `tests/tv.js all`.
2. **Tamanhos de tela**: 1845×955, 1836×948, 1920×1080, 3840×2160 e 800×1280 (em pé). **Mesas**: 2, 5 e 11 jogadores, com nomes longos (ex.: "SalemTheCat", "Maria Eduarda").
3. **Olhar as imagens** de cada fase em cada tamanho e montar tiras de quadros para as animações. Não dar nada como pronto sem medir e sem olhar.
4. **Mockups antes de redesenhar** qualquer tela (regra do dono).
5. **Relatório final honesto**: o que foi medido, o que foi olhado e o que não foi.

Regras do projeto continuam valendo: `CLAUDE.md` (terminologia, pílula só para clicável, sem emoji, sem travessão longo nos textos de interface, nada que pisque ou reinicie sozinho, mesas grandes).

## Arquivos e funções principais

- Layout geral: `tvBoot` (estrutura de `#tv`), `tvRender` (troca de cena, `stripsm`/`nostrip`, faixa), `tvFit`, `tvPatch`/`tvSync`/`tvMorph`.
- Cenas: `tvScene`, `tvLobby`, `tvPairScene`, `tvConScene` (sorteio e escrita), `tvConReveal`, `tvStopScene`, `tvStopReview`, `tvFluxoScene`, `tvRabiscoScene`.
- Faixa: `tvStrip` e o bloco `--cols`/`--pw` em `tvRender`. Corrida: `tvRace`. Relógio: `tvClockHTML`/`tvTick`.
- Sala de espera: `tvLobby`, `tvLbBurst`, `.tvlb-*` em `app.css`.
- Cores dos jogos: `TVG` (TV) e as artes/cores da vitrine (`MODES`, `loungeArt`, `gamePickHTML`).
- Testes: `tests/tv.js all` (imprime `MOVIDOS` e `ESCALAS`), `tests/tv-sizes.js`, `tests/tv-con-roll.js` (`DECK=1`), `tests/tv-lobby-anim.js`, `tests/tv-stop-draw.js`.
