# Plano de trabalho

Lista do que falta, por frente. Cada conversa nova pega um item, faz, testa e risca aqui no mesmo commit.
Ordem sugerida: de cima para baixo (primeiro o que quebra a partida, depois o polimento).

## 0. Rede: todo mundo se encontra e ninguém cai (frente geral)

Meta: qualquer celular entra em qualquer sala em poucos segundos, sem recarregar em laço, e a partida não
trava nem atrasa para ninguém. Hoje há três caminhos e cada um tem um ponto fraco:

| Caminho | Para que serve | Ponto fraco |
|---|---|---|
| Sinalização (Trystero, ~6 relays Nostr públicos sorteados) | os celulares se acharem | relay lento ou bloqueado atrasa ou impede o encontro |
| Ligação direta (WebRTC, só STUN do Google, sem TURN) | a partida em si | alguns pares nunca fecham (caso da amiga: só fechava com um aparelho, mesmo no mesmo Wi-Fi) |
| Ponte (MQTT, 4 servidores de teste públicos desde a v157) | Telão e, desde a v144, quem não fecha a direta | servidores de teste caem (`mq-down` nos registros; num deles só um dos três chegou a conectar), lotes de 140 ms e só o último estado |

Passos, em ordem:
1. **Feito na v146 (falta ver o resultado em celulares de verdade).** **Diagnóstico dentro do app**: nos Ajustes, um botão que testa a rede deste celular (alcança os relays?
   os 3 servidores da ponte? o STUN devolve endereço público ou só endereço local escondido?) e copia o
   resultado junto com o registro de rede. Na lista da Sala, o anfitrião vê por onde cada um está ligado
   (direto ou ponte). Com isso o caso da amiga deixa de ser mistério.
2. **Feito na v146 (espera 1,2 s pela direta e vai para a ponte).** **Convidado nunca fica preso a outro convidado**: quem é convidado e recebe `seek` responde "não sou o
   anfitrião"; o que procura parte para a ponte na hora, sem esperar 5 s.
3. **Feito na v146.** **Ponte boa para jogador** (ver item 1 abaixo): não descartar estado intermediário, folga no tempo das
   animações, e voltar para a direta quando ela fechar.
4. **Em parte na v146 (de 6 para 10 servidores de encontro; o teste de rede mede também as reservas).** Falta trocar os
   mortos pelos que responderem nos celulares. A lista precisa ser a MESMA em todos os aparelhos (dois só se acham com um
   servidor em comum), então nada de cada celular escolher a sua. **Mais servidores e escolha pelo que responde**: medir quais relays e servidores de ponte respondem rápido
   e preferir esses (guardar a lista boa no aparelho); ter servidores de reserva.
   **Primeiro resultado real (dez/2026, celular do dono, Firefox no Android)**: encontro 8 de 10 (falharam `relay.guggero.org` e
   `relay.masize.com`; das 10 reservas, 8 responderam), endereço público e ligação consigo mesmo funcionando, mas ponte 0 de 3. Só a
   reserva `broker-cn.emqx.io` respondeu. A causa não ficou provada: um monitor público dava EMQX e HiveMQ no ar no mesmo dia, o que
   aponta para o caminho entre aquele celular e eles (rede, DNS, bloqueador ou navegador), e o teste antigo não separava recusa de silêncio.
   **Feito na v157**: o teste diz como cada ponte falhou e quantas vezes tentou, o registro anota a ponte que não abre (`mq-fail`) e quantas
   estão abertas na sala, o aviso conta quando só um servidor extra responde, e o registro copiado não leva mais a chave da sala nem a partida.
   O dono aprovou o quarto servidor da ponte (`broker-cn`, somado aos três).
   **Causa achada (dez/2026, v162, mesmo celular)**: o DNS privado do dono (NextDNS, bloqueio de anúncios) barra `broker.emqx.io` e
   `broker.hivemq.com` ("não conectou"); desligado, os dois respondem. O `broker-cn` passa nos dois casos. `test.mosquitto.org` falhou
   ("sem resposta") nos três testes, com e sem o DNS: não é o bloqueio; pode ser o servidor ou o Firefox. No encontro, `relay.guggero.org`
   e `relay.masize.com` também falharam nos três; `mostro.network`, `fundstr.me`, `soloco.nl` e `minibolt.info` (reservas) responderam nos três.
   **Feito**: com um só servidor de um tipo o resultado vira "Dá para jogar, com pouca folga", e os avisos de falha citam DNS privado, VPN e bloqueador.
   **Feito, com o ok do dono**: `mostro.network` e `fundstr.me` entraram no lugar dos dois de encontro que falharam (agora reserva; os outros
   oito seguem iguais, então versão antiga e nova se acham, conferido em `rede.js versoes`). O mosquitto fica; `broker.connectmq.com` é só medido
   no teste de rede. Falta: ver se ele responde nos celulares antes de propor a troca, e o teste da amiga (perguntar se usa DNS privado, VPN ou
   bloqueador e, se usar, testar com e sem).
5. **Servidor TURN** (retransmissão do WebRTC): resolve de vez os pares que não fecham, sem a demora da ponte.
   Precisa de conta num serviço com plano gratuito (decisão do dono: qual serviço e onde guardar a chave).
   Caso real (v266): a direta entre a amiga e o dono troca os dados e falha dos dois lados; com os outros, fecha. Sem TURN não há o que melhorar nela (a
   biblioteca já usa cinco servidores STUN). Opções vistas em 01/01/2027: Cloudflare (1.000 GB por mês, chave num servidor pequeno) e ExpressTURN (1.000 GB
   por mês, senha visível no site). Falta o teste de Ajustes › Rede dos dois celulares e a escolha do dono.
   Testes de 02/01/2027, os dois no 4G: a direta chegou a abrir uma vez e o aperto de mãos estourou 10 s; noutra, o próprio app a largou por causa da
   internet lenta dela e não tentava mais. **Feito (v268)**: quem entrou assim tenta a direta de novo quando a internet folga; o teste de rede repete
   quem não respondeu a tempo, vê a operadora que troca o endereço inteiro e mostra a versão real do Android. No Wi-Fi, a suspeita é a permissão
   "Dispositivos por perto" do Chrome no Android 17. **Confirmado (02/01/2027)**: ligada a permissão, a direta fechou. O app passou a
   avisar quem precisa (`lp-`, v268); falta ver num Android 17 se "Permitir" abre mesmo o pedido do Chrome. TURN fica de fora.
6. **Feito (v239), falta conferir com a mesa cheia de verdade.** **Malha menor**: a biblioteca ligava todo mundo com todo mundo. Medido
   (`tests/rede.js malha` e contagem nos servidores de mentira): entrar numa mesa de 14 custava 14 ligações e 285 KB enviados em 10 s; agora
   custa 1 ligação e 43 KB, em qualquer mesa. Cada convidado que já sabe quem é o anfitrião recusa os outros convidados (`meshOk`, pelo encaixe de
   plugin da biblioteca, sem mexer em `vendor/`). O endereço do anfitrião vai no `tvgo`/`br` (`p`). Convive com versões antigas, mas quem está na
   versão antiga continua se ligando aos outros antigos: o ganho inteiro vem com todos atualizados.
7. **Feito na v146 (`tests/rede.js`).** **Bateria de rede automática**: um teste que roda os cenários (direta, ponte com atraso, servidor caindo,
   anfitrião indo para o fundo, convidado recarregando, 10 jogadores) e entra no `run-all.sh`.

8. **Feito (v198), falta conferir no celular.** **O anfitrião minimiza o app e volta** (relato do dono, dez/2026, numa partida de Impostor). Ao voltar,
   o app não ouvia ninguém havia muito tempo e dava todos como fora por alguns segundos: no Impostor a votação fechava só com o voto do anfitrião, no Super Senha
   trocava quem marca, no Rabisco pulava o passo. Agora espera ouvir cada um (até 10 s; 15 s se o Android fechou o app) antes de tirar alguém da lista ou
   correr um prazo vencido. A lista de jogadores vai na sessão guardada. Aberto no app instalado e no Chrome ao mesmo tempo, a sala tinha dois anfitriões: fica
   com a janela mais nova, e a outra oferece "Usar aqui". O papel de marcar a última chance não se perdia por isso: só passa a outra pessoa quando o
   anfitrião é o impostor. Teste: `node tests/volta.js [gelo|recarrega|sumiu|janelas] [jogo]`.
9. **Feito (v238), confirmado em 01/01/2027: a amiga entra pela ponte em uns 4 s.** **Celular em rede móvel lenta não entrava na mesa cheia** (caso da amiga, 26/12, com uns 15 jogadores).
   O teste de rede dela, sem sala, passava: a ponte abria em 3 a 7 s. Durante a entrada, a ligação direta com todos ao mesmo tempo tomava a internet, a
   ponte passava dos 9 s de limite e era jogada fora, e a entrada desistia aos 28 s, às vezes 4 s depois de a ponte enfim abrir. Agora o app larga a sala
   direta quando a rede está lenta, dá 20 s a cada servidor da ponte e espera até 1 min. Só quem entra precisa da versão nova. A causa vem dos dois registros
   e foi reproduzida só em simulação (`node tests/rede.js lenta`: a v237 falha, a v238 entra). A malha menor (item 6) continua sendo o conserto de fundo.

10. **Feito (v239), falta conferir no celular.** **Lado do anfitrião na volta** (os mesmos registros de 26/12: o app dele ficou 3 min no fundo e o
   primeiro convidado direto só voltou 42 s depois). Dois defeitos: com todos já dados como fora, a sala não era reaberta; e o convidado que tinha
   ido para a ponte recusava a direta por até 20 s mesmo com a ponte muda. Em simulação sem ponte: 15 s antes, 2,5 s agora (`tests/rede.js volta`).
   O que não se sabe: quanto dos 42 s vinha da internet do próprio celular ao acordar.

11. **Feito (v240), falta conferir na TV.** **Telão sem digitar as letras de novo** (pedido do dono, 29/12/2026). Causa: com 30 s sem sinal do
   anfitrião a TV largava a sala e apagava a sessão. Agora ela segura a cena e volta sozinha quando ele abre o app, também depois de recarregar.
   Vale só para a mesma sala: em sala nova a TV pede as letras (escolha do dono). Em simulação: 1 min 15 s fora, mais de 3 min fora e recarga
   (`tests/rede.js telao`).

## 1. Rede: convidado pela ponte (v144) com atraso e animação cortada

Relato (dez/2026): sala criada por uma amiga cujo celular não fecha ligação direta com a maioria (mesmo Wi-Fi,
outro navegador e aba anônima também falharam; na sala de um terceiro todos entraram). Depois da v144 entraram,
mas quem não era anfitrião via as animações da Adedonha começando no meio ou aparecendo prontas, e a tela dos
outros parecia adiantada.

Causa provável (lida no código, ainda não medida):
- `tvRelayQ` junta o que vai para cada aparelho da ponte em lotes de até 140 ms e guarda só o ÚLTIMO `gs`
  (estado do jogo). Para o Telão isso basta; para um jogador, fases que duram pouco somem e a animação delas
  não roda (pula direto para o estado seguinte).
- Cada salto pelo servidor MQTT público custa centenas de ms. Animações presas à hora do anfitrião
  (`G.dAt` no sorteio da letra, 1,1 s de folga) começam atrasadas ou no meio.

Medido na v146 (`LAT=1100 node tests/rede.js ponte`): até ~0,4 s de atraso a v144 já mostrava tudo; com 1,1 s as cartas do Conexões
passavam do limite de 1,2 s e apareciam prontas. Nenhuma fase se perdeu nas medições, mas o lote podia descartar uma. Os passos 1 a 4
estão feitos na v146; falta confirmar com a mesa de verdade (passo 5).

Passos:
1. Medir: teste com dois celulares, um pela ponte (`tests/ponte.js` + `LAT=300 node tests/mq-broker.js 18830`),
   gravando a fase e os quadros do convidado a cada 100 ms durante uma rodada da Adedonha e do Conexões.
   Comparar com a ligação direta (`tests/net-drop.js` tem o fio falso).
2. Não descartar `gs` intermediário para jogador (só para o Telão, ou só quando a fase não mudou).
3. Folga maior para quem está na ponte (o anfitrião sabe quem é `relay`) ou animação que começa pela chegada
   quando o atraso é pequeno, em vez de pular para o meio.
4. Depois de entrar pela ponte, tentar de novo a ligação direta em segundo plano e trocar se ela fechar.
5. Quando acontecer de novo: pedir o registro de rede do anfitrião e do convidado (linhas `g-bridge`,
   `g-bridge-in`, `h-join`, `mq-up`/`mq-down`).

## 7. Harmonia do CSS no app inteiro (vem logo depois da rede)

Pedido do dono (dez/2026): nenhum modo mexer no visual de outro. Cada modo com prefixo próprio, como o Super Senha (`ss-`) e a
vitrine (`gc-`), migrando aos poucos e sem mudar o visual. Uma etapa por modo, com merge só depois de o dono ver os quadros.

**Etapa 0, levantamento e testes: feita (não muda nada no app).**
- `tests/telas.js`: roteiro único com as telas dos cinco jogos, da lousa e do Telão, com relógio, acaso e animações de mentira
  (o mesmo código dá sempre o mesmo quadro).
- `tests/quadros.js`: compara cada tela com a versão da main (360 e 412 px, dois temas, Telão deitado e em pé) e falha se algo mudou.
  Mudança de propósito: uma linha em `tests/quadros-esperado.txt`.
- `tests/classes.js`: vale para todos os modos. Os conflitos que já existiam estão em `tests/classes-conhecidos.txt`; a lista só
  diminui, e conflito novo reprova. `tests/donos.js` diz de quem é cada classe.

O que o levantamento achou (618 itens na v161; 496 depois da parte 1 do Segue o Fluxo e do Rabisco; 406 depois do Conexões; 320 depois da Adedonha; `TUDO=1 node tests/classes.js` mostra cada um com a tela onde aparece):

| Tipo | Quantos | Exemplos |
|---|---|---|
| Regra que alcança componente de outro por tag | 25 | `#tv b` entra em 14 peças dos cinco jogos; `.tvsv-hist span`, `.rspr span` e `.rstr span` pegam avatar e miniatura |
| Avatar fora do centro ou desproporcional | 21 | Rabisco, conferência dos pontos (ícone até 9 px fora do centro); Telão, "Já votadas" da Adedonha (cinza, ícone minúsculo); pódio do Telão |
| Mesma classe definida duas vezes com valores diferentes | 26 | `.rstr` (grid e depois flex), `.sc-vote`, `.tvrs-card`, `.hostb`, `.youb`, `.lg-rules` |
| Nome curto usado por dois ou mais modos | 44 | `.ok` e `.no` (quase todos), `.n`, `.x`, `.w`, `.cur`, `.done`, `.big`, `.gold` |
| Regra de modo com tag solta (risco, mesmo sem pegar ninguém hoje) | 502 | Super Senha 197, Conexões 95, Rabisco 92, Adedonha 89, Segue o Fluxo 26, vitrine 3 |

Nomes ainda sem prefixo: Adedonha 184, Segue o Fluxo 20, Conexões 11, Rabisco 1. Uma colisão de prefixo: a Adedonha usava `.rs`, começo
das classes do Rabisco (resolvida na etapa 2). Achados de fora do teste: a arte do Super Senha na vitrine é 6 px mais larga que a caixa (`GRADE=1 node
tests/vitrine.js`), e o `tv.js` acusa `MOVIDOS` em `senha/teams` (nó reinserido reinicia animação).

Etapas, da menor para a maior (cada uma: nomes com prefixo, sem tag solta, duplicadas juntadas, `pronto: true` em `donos.js`):
1. Segue o Fluxo (`flx-`, `tvf-`). **Parte 1 publicada na v165:** placar, intervalo, aviso de rodada e cardume, no celular
   e no Telão. **Parte 2 publicada na v171:** a conferência
   (`flx-g`, `flx-p`, `flx-py`…) e o palco da correnteza, sem nome antigo e sem tag solta, menos o avatar da ficha (`.flx-chip .mav svg`, do app).
2. Rabisco Sem Fio (`rs`, `tvrs-`). **Publicada na v165:** nenhuma tag solta, nenhuma classe duplicada, `pronto: true`; sobras
   sem uso da primeira versão apagadas; a Adedonha não usa mais `.rs`. Defeito mantido de propósito: avatar da conferência dos pontos (`.rspr .mav`).
3. Conexões (`cx`, `tvcx`, `tvx-`). **Publicada na v169:** cartas, dados, escrita, placar e Telão sem tag solta. Ficam para depois:
   a tela em que o par fecha (`.cxg*`, `.cxnote`, `.cxlist`), liberada com a v164; os ajustes da
   partida (`.cxintro`, `.cxhelp-b`) e o relógio do Telão (`.tv-clock`), até o dono escolher o mockup dos menus.
4. Adedonha (`adx-` palco, `vtc-` carta do voto, `cfr-` conferência, `ltr-` sorteio da letra, `stp-` STOP, `tvst-` Telão). **Publicada na v169.** Ficam para depois os menus de categorias e letras (`cat`, `let`, `yn`, `tvl-cats`…) e a barra do tempo do voto (`vtime`),
   até o dono escolher o mockup dos menus. Nomes de propaganda (`ads-`, `adv-`) não servem de prefixo: bloqueadores escondem esses elementos.
5. Telão comum e base (`#tv b`, placar, sala de espera, pódio) e as tags soltas do Super Senha e da vitrine.

**Menus novos e o resto do CSS, juntos (30/12/2026, pedido do dono; publicado na v250).** Desenho e as três abas da Sala aprovados por ele. Preparação dos
oito jogos, Ajustes, Sala, Tema, Jogador e Som e visual do tempo com as mesmas peças (`mn-`), classes antigas apagadas, e o Super Senha sem tag solta. Ver a seção 37.

À parte da migração: palavra que quebrava no meio em 360 px (conferência da Adedonha e cartas do sorteio do Conexões) agora diminui, e a situação
desce para a linha de baixo quando não cabe ao lado; `tests/palavras-partidas.js` confere todas as telas. Publicado na v169.

A migração não muda o visual. Os defeitos que já existem (avatares fora do centro, arte da vitrine) são corrigidos à parte, com antes e
depois para o dono aprovar, na etapa do modo em que aparecem.

## 2. Conexões: teclado na escrita "um par por vez" e "em cartas" (feito, conferido no Android do dono)

Com o teclado aberto (`.kbo`) o cartão vai até o teclado, a caixa de texto fica logo acima dele e os conceitos
crescem ou encolhem para ocupar o espaço (`cxFit`). Com o teclado fechado, o par cresce só com o que
sobra abaixo da lista dos 10 pares, que nunca é empurrada para fora. Abrir e fechar o teclado
leva o cartão de uma altura à outra sem salto (`cxKbMove`). Em celular baixo, `cxFit` aperta em dois níveis
(`cxt1`, `cxt2`) para o par caber inteiro, também com o aviso de resposta repetida (360×640 e 320×568 na bateria). `tests/teclado.js` entrou no `run-all.sh` (412×839 e 360×740)
e falha com ESPACO, CORTA e SALA. O dono conferiu no Android dele; não há registro de teste em iPhone.
Em telas muito baixas (320×568), as margens, os pontinhos e a pergunta mudam junto com o movimento, sem o pulo de ~16 px, e o nome nas cartas deitadas diminui em vez de quebrar no meio da palavra.

### Pontos cortados no match (feito na v147, conferido no aparelho)

As moedas passavam até 22 px acima do palco e sumiam; os avatares voltando para a fila também eram cortados. O palco
(`.cxstage`) não recorta mais: só a camada `.cxclip` (confete, clarão, poeira, carimbo, título e leque) recorta.
`tests/con-pontos.js` entrou no `run-all.sh` (mesas de 2 e 10, Vale, Encontro e Leque) e o `tv-con-anim.js` mede o mesmo na TV.
Na v150, a etiqueta "MATCH!" da primeira resposta da lista "Já saíram" do Telão também deixou de ser cortada (o mesmo teste confere).

## 2b. iPhone: teclado e rolagem em todos os jogos (publicado na v177, falta conferir num iPhone)

Relato (dez/2026): na Adedonha, o teclado do iPhone de um amigo "travava" e não dava para rolar entre as categorias.
No iPhone o teclado cobre a página em vez de encolhê-la. Num aparelho pequeno sobravam 68 px de lista (menos de um campo) entre o título
e o rodapé, e um arraste que começa onde nada rola, ou numa lista já no fim, move a página inteira (falha conhecida do Safari, WebKit
332417) enquanto o app corria atrás dela. "Próximo" também deixava o campo novo escondido.

Agora, com o teclado aberto: em tela apertada, título e rodapé encolhem (com folga, como no S25 Ultra ou no iPhone 15 Pro Max, nada muda de tamanho); arrastar o título ou o rodapé rola a lista e a página não sai do lugar (`KBP`); o
campo aberto fica à vista; caixas e folhas (número, palavras banidas, nome, entrar na sala) ficam acima do teclado (`--vvt`, `--vvb`); toque
duplo não amplia a página. `tests/iphone.js` abre todas as telas com campo em três tamanhos de iPhone. Ninguém testou num iPhone de verdade:
roteiro no item 9 de `tests/quedas-manual.md`.

Na v212: no iPhone SE, a barra de predefinições e "Mostrar como joga" deixavam 22 px de lista na preparação do Super Senha, e o campo de nome
ficava coberto. Em tela apertada, as duas recolhem enquanto a pessoa escreve e voltam com o teclado fechado (`kbMinMove`): a lista passou a 122 px,
e a da sugestão de categoria da Adedonha, de 54 para 120. Tela folgada não muda. O teste agora falha com menos de 100 px de lista.

### A tela inteira descia no iPhone (feito, falta conferir num iPhone)

**Publicado na v271.** Relato (02/01/2027): às vezes a tela toda do app desce, alguns botões ficam para fora e só minimizar resolve. Causa mais provável, reproduzida
no teste e não num aparelho: depois de fechar o teclado, o iOS 26 e 27 podem continuar informando a tela 24 ou 47 px mais embaixo (WebKit 329518),
e o app seguia esse número. Agora, sem teclado, a tela fica no alto, e é medida outra vez ao voltar ao app e ao girar. O jogo também respeita
o espaço da barra de status. Se acontecer de novo: print e Ajustes › Rede › Teste de rede › copiar, que traz as medidas (“tela deslocada”).
Não depende do app: as faixas vazias que o iOS 27 deixa ao girar ou abrir deitado (WebKit 313800 e 336512).

## 3. Tela preta depois de fechar os Ajustes no meio do Conexões (feito, falta conferir no aparelho)

Relatos (dez/2026): abrir a Sala, ou os Ajustes para ver a versão, no meio do Conexões e, ao fechar, a tela toda ficou escura e
parecia travada.

Reproduzido no simulador pelos Ajustes: ao fechar Tema, Ajustes ou Jogador a pessoa caía na lousa, não no jogo. Tocando mais de uma
vez no X, os toques que sobravam caíam na lousa: três toques abriam a apresentação em tela cheia (com a contagem "Virem os celulares",
quando todos já estavam prontos na lousa), sem barra nem botão, e o jogo ficava escondido enquanto isso. Num tema escuro sem texto a
tela fica toda escura. Não há prova de que foi essa a sequência no aparelho do dono; a tela preta com um toque só não apareceu.
Pela Sala o caso não foi reproduzido.

Agora fechar devolve ao jogo (quem minimizou o jogo por conta própria continua na lousa), os toques repetidos no mesmo lugar logo depois
de fechar não valem, e, se o jogo muda de fase com uma dessas janelas aberta no celular, ela fecha em vez de ficar escondida atrás do jogo.
`tests/ajustes.js` confere tudo isso e entrou no `run-all.sh`.

Se acontecer de novo: saber se tocar duas vezes na tela a traz de volta, qual o tema da lousa, e um print.

## 4. Adedonha e Segue o Fluxo no nível do Conexões

Pedido do dono (dez/2026): botões Vale / Não vale, entradas, transições entre fases e efeitos de resultado com o mesmo
acabamento do Conexões, que tem palco próprio com carta, carimbos, match, voo para a lista e trocas por morph.

1. **Feito.** Tiras de quadros dos mesmos momentos nos três jogos: `node tests/tiras.js [con|stop|fluxo|all]`
   (`tests/out/tira-<momento>-<jogo>.png`).
2. **Feito.** Diferenças encontradas:
   - **Botões de voto**: na Adedonha são caixas cinza que mudam de cor num quadro só; no Conexões têm cor, relevo, salto,
     onda, faíscas e selo no avatar de quem votou.
   - **Entrada da resposta**: na Adedonha a carta entra aberta e a anterior some de repente; no Conexões chega virada e vira.
   - **Vale / Não vale**: na Adedonha o carimbo fica parado sobre a palavra até a próxima tela; no Conexões ele sai, a moeda
     vai ao avatar e a carta voa para "Já saíram".
   - **Resultado no Fluxo**: a revelação do fluxo é um texto que cresce, e "Sem fluxo!" aparece pronto, sem efeito.
   - **Passagens com texto sobre texto**: "Hora da verdade" some por cima da votação; a lousa apaga por cima da conferência
     do Fluxo (e o aviso "Edição" aparece no meio); o cartão "Rodada N" cai em cima de "Escreva aqui".
   - **Juntar respostas no Fluxo**: a lista muda inteira num quadro só.
   - **Intervalo do Fluxo**: os peixes não saem do cardume. As linhas do placar não trocam de lugar em nenhum dos dois jogos.
   - Já está bom e fica: o efeito do STOP, o sorteio da letra, a divisão dos pontos das iguais, bônus e "Já usada", pódio.
3. **Feito.** O dono escolheu a Adedonha A ("palco com a lista") e o Fluxo A ("correnteza"), com perda de pontos animada, sons,
   bolhas no lugar do confete, revisão das classes e mesas de qualquer tamanho. Mockup: `mockups/adedonha-fluxo.html`.
4. **Feito na v151 (o dono conferiu o Segue o Fluxo; a Adedonha, só em parte).** Celular e Telão, nos dois temas, com mesas de 2, 5, 11 e 16.
   Retorno do dono: Segue o Fluxo aprovado (é o padrão de acabamento para os outros jogos). Respostas iguais da Adedonha: no
   lugar do "–5" que caía, a moeda do 10 racha em uma fatia por pessoa (v156).
   O dono achou polida, mas cartunesca demais ("parece que tá repartindo um biscoito"). Escolheu no mockup
   (`mockups/adedonha-divisao.html`) a barra em partes iguais com o número em cima: o 10 rola até o 5 enquanto a barra se
   abre, e cada parte sobe até o dono. Feito na v161; falta conferir no aparelho.
   Fila de avatares (pedido do dono): anéis e selos quase se encostavam com 8 na mesa. Feito: componente `avq` no Conexões e na
   Adedonha, celular e Telão, de 2 a 16 jogadores, com teste (`tests/filas.js`). Publicado na v159; falta conferir no aparelho.
5. **Publicado na v178 (pedidos do dono de 23/12).** Falta conferir no aparelho.
   - Nova partida sempre sorteia de novo, com a animação: se caía a mesma letra, a tela aparecia já sorteada e com as respostas antigas. A letra pode repetir (escolha do dono).
   - Vale / Não vale com o número de votos no canto e contorno vazado, na Adedonha, no Conexões e na contestação do Super Senha.
   - Juntar sempre à mão para o anfitrião, na votação e no resumo da categoria.
   - Votar de novo no resumo; o placar da rodada abre o resumo de qualquer categoria. O Conexões ganhou o mesmo na conferência do par.
   - Anulada e "já usada": o número incha e murcha a cada passo até o 0 e a carta inteira treme, sem "−10"; Juntar azul, ao lado dos botões de voto, e a sugestão de parecidas só para o anfitrião, na linha de "Já saíram".
   - Publicado na v194 (24/12): a pulsação do voto passava por cima do número. Agora nasce dentro do botão, embaixo do selo, na Adedonha e no Conexões (`tests/selo-voto.js`).
   - Publicado na v202 (24/12), falta conferir no aparelho: ao juntar duas respostas, os rostos se encontram na carta, bate o carimbo "Juntou!" e os pontos se dividem à vista, na votação, no resumo e na lista da categoria, no celular e no Telão (`tests/stop-juntar.js`). Desfazer uma junção também não pula mais a resposta seguinte.
6. Mesmo exercício depois para o Rabisco.

## 6. Resumo do jogador volta para onde a pessoa estava (feito na v148, conferido no aparelho)

Relato (dez/2026): no placar da rodada, tocar num jogador abre o resumo dele, mas fechar levava para a lousa.
Acontecia nos cinco jogos, no placar e no pódio. Agora o jogo fica aberto por baixo do resumo, na mesma altura e sem
refazer o pódio; aberto pela aba Placar da Sala, fechar volta para essa aba. `tests/resumo.js` confere os quatro jeitos
de fechar (X, fundo, arrastar, voltar do celular) e entrou no `run-all.sh`.

Polimento (v153, falta conferir no aparelho): janela de altura fixa (trocar de jogador não move nada), fila presa no topo com
o contorno inteiro, troca de jogador com entrada pelo lado, saída animada nos quatro jeitos de fechar e ícone do cartão no
tamanho e na cor certos. Em aberto: a fila do resumo mostra também quem entrou no meio e ainda não está no placar (0 pts).

## 7. Laboratório: ver e testar tudo com facilidade (feito na v158, falta conferir no aparelho)

Relato (dez/2026): na Adedonha, ao apertar "Vale" no laboratório, os votos marcavam e desmarcavam e a cena não terminava.

Causa: o laboratório votava por todos e os bots votavam também; um segundo voto igual desmarca o primeiro, então nunca
fechavam todos os votos. O temporizador da cena anterior também podia avançar a nova.

1. **Feito.** Todas as cenas dos cinco jogos terminam e ficam paradas no resultado; na votação a mesa espera e segue o voto da pessoa.
2. **Feito.** Montagem escondida, botão pequeno para repetir ou trocar de cena (antes o painel cobria o jogo e faltava no Rabisco
   e no Super Senha), mesa de 2 a 16, e as regras guardadas da pessoa não mudam mais.
3. **Feito.** Cenas que faltavam: STOP!, votação, bônus, já usada e placar (Adedonha); fim de jogo (Fluxo); dados, cartas e placar
   (Conexões); escolha do caderno, pontos e placar (Rabisco).
4. **Feito.** `tests/lab.js` no `run-all.sh`.
5. **Feito.** Super Senha: cenas "Quem dá a dica", "Ganhar tempo", "Perder tempo" e "Encerrar a vez".
6. Falta o Ítalo conferir no celular.

## 8. Super Senha: polimento (publicado na v167; falta conferir no aparelho)

Pedido do dono (dez/2026), com o Segue o Fluxo como referência de animação, som e mesas de qualquer tamanho.

1. **Feito, falta conferir no aparelho.** Ao encerrar a vez, sobrava a ponta das cartas acima da lista: a queda era medida pela altura da
   carta, e em celular alto o palco é maior que isso. Agora vai até sair do palco (`SsStage.out`), também na carta anulada e no letreiro.
   "Encerrada" não é mais cortada em celular estreito, e o resumo embaixo dela aparece no tema claro. `tests/ss-fim.js` confere.
2. **Feito, falta conferir no aparelho (Firefox no Android).** Tela cheia na Carta na Testa: entra ao girar, onde o navegador deixa, ou no
   primeiro toque em qualquer lugar da tela; o botão some quando já está em tela cheia. O navegador exige um toque, mesmo no app instalado,
   e o modo de abertura `fullscreen` do app instalado tem defeito aberto no Firefox (bug 1902265), então o app não mudou de modo.
3. **Feito, falta conferir no aparelho.** Contestação em tela inteira, no celular e no Telão (escolha do dono): diz quem contestou, a palavra,
   o prazo em volta da carta e quem já votou, sem mostrar o voto até o fim. Antes a votação ficava na linha da palavra e podia abrir fora da vista.
   Contra toque acidental, os botões só valem depois de encher (1,5 s contado em cada celular), o toque precisa começar com eles ligados,
   o prazo de 10 s começa aí e dá para trocar o voto até o fim. `tests/ss-contesta.js` confere.
4. **Feito, falta conferir no aparelho.** Fim da vez com a trilha da vez (escolha do dono), no celular e no Telão: uma casa por palavra e os pontos subindo.
5. **Feito, falta conferir no aparelho.** Celular pequeno sem botão nem nome cortado; placar que entra na ordem de antes, soma e troca as linhas de lugar;
   corrigir uma palavra de uma vez antiga, no placar; momento próprio para a chegada da encomenda; "Na mesa" continua como lugar neutro, mais baixa quando vazia;
   quem entra na sala com as equipes abertas vai para "Na mesa"; arraste interrompido não deixa cópia na tela. `tests/ss-mesa.js` confere.
6. **Feito, falta conferir no aparelho.** Palavras banidas (`mockups/super-senha-banir.html`): marcar na lista, no Fim da vez e no placar; mais da metade
   da mesa bane, o anfitrião bane na hora; a lista fica no aparelho do anfitrião, com janela para buscar e devolver.
7. **Feito, falta conferir no aparelho** (escolhas do dono em `mockups/super-senha-polimento.html`): quem dá a dica em forma de conversa, que muda com a regra
   (testa, Telão ou lista; uma pessoa, a equipe ou a mesa toda); tempo que entra e sai com o relógio no comando e rastro de luz, com contraste no tema claro.
8. **Feito, falta conferir no aparelho.** Sorteio das equipes com a "Carta do jogo" (escolha do dono em `mockups/super-senha-sorteio.html`): tudo de vez = cartas na mesa;
   um por um = carta a carta, acelerando e segurando na última. O nome tem um tamanho só na mesa toda.
9. **Feito na v172, falta conferir no aparelho.** Saco preto e lista da Rajada (relatos do dono, dez/2026):
   - Os indicadores do saco ficavam parados nos outros celulares; agora a palavra cai no saco e a bolinha de quem escreveu acende na hora, também no Telão.
   - Junto com o banco, as palavras da mesa se perdiam entre milhares; agora são repartidas pelas vezes da partida, com a mesma chance para todos.
   - Na segunda partida o saco abria fechado e ficava em "Misturando as palavras…" para sempre.
   - Rajada: opção de esconder as próximas palavras (nem quem dá a dica vê); sem ela, tocar numa palavra vai direto a ela e gasta um pulo.
   `tests/ss-saco.js` confere tudo com anfitrião, convidado e Telão.
10. **Feito na v176, falta conferir no aparelho.** Saco preto que guarda senhas (o dono pediu para juntar o melhor das três opções de `mockups/super-senha-saco.html`):
    abre com senhas de outras partidas, quem quiser escreve mais, quem está sem ideia puxa uma às cegas, e com zero de cada um ninguém escreve.
    Com o teclado aberto o saco fica à vista e a senha é vista caindo; animações do saco refeitas (papel que se dobra e cai para dentro, etiqueta que pende do laço, sacudida).
    `tests/ss-guardadas.js` confere. A lista guardada entra na cópia dos dados do app.
11. **Feito, falta conferir no aparelho.** Banco de palavras ampliado (pedido do dono, dez/2026): de 5.666 para 11.599, com as categorias novas
   "Expressões e ditados", "Escola e ciência" e "Dia a dia e sociedade", e a escolha de senhas simples, compostas e expressões na partida. O modo passou a dizer “senha”, e não “palavra”, em todos os textos (pedido do dono). A fonte "Dicionário",
   que estava vazia, tem 2.648 palavras da OpenWordNet-PT (CC BY 4.0). No caminho, nome de duas ou mais palavras que saía pequeno demais na carta foi
   corrigido (`ssFitWd`). Fontes e licenças: `docs/banco-de-palavras.md`. Teste: `tests/ss-banco.js`.
12. **Feito, falta conferir no aparelho.** Carta na Testa: o placar às vezes ficava na horizontal quando a vez acabava (relato do dono).
    Agora a tela fica em pé assim que a vez acaba, mesmo com o celular de lado ou na mesa. `tests/ss-fim.js` confere (DEITADO).
13. **Feito (v184), falta conferir no aparelho.** Quem marca = Adversário: rodízio (de fábrica) ou sorteio, com a explicação de quem é o adversário em cada formato logo abaixo da opção. Na testa, a carta fica num celular e o controle no do adversário (antes o do adversário virava a carta). Na antessala, tocar em outro celular em “Escolhido” agora muda a tela na hora.
14. **Feito (v184), falta conferir no aparelho.** Seletores com texto quase estourando, no app inteiro, e o botão Zerar em duas linhas; `tests/apertado.js` acusa se voltar.
15. **Feito (v184), falta conferir no aparelho.** Busca de defeitos que quebram a partida (pedido do dono), com `tests/ss-sorte.js`: três rodadas com o banco do app não acabavam (agora “Cartas da partida”, 30 de fábrica); a vez abria com a senha que ficou à mostra na anterior; saco sem reposição gerava vezes vazias; encomenda e rodadas ficavam ligadas ao trocar para a Rajada; pular a vez perdia a encomenda; “Juntar numa só” não juntava senhas iguais; quem marca caía e ninguém assumia; quem saía prendia o saco; o anfitrião recarregar no fim da vez ou no sorteio prendia a partida; senha derrubada voltava na rodada seguinte.
16. **Feito (v193), falta conferir no aparelho.** Senhas que voltavam de um dia para o outro com "Evitar as que já saíram" ligada (relato do dono, 24/12/2026):
    os celulares dos convidados também anotam, para valer quando o anfitrião muda, e com poucas novas voltam primeiro as mais antigas (antes voltava tudo).
    Continua contando só a acertada, pulada ou anulada (escolha do dono). `tests/ss-repetida.js` confere.
17. **Feito (v197), falta conferir no aparelho.** Dificuldade e frequência das senhas (relato dos colegas do dono, 24/12/2026; desenho aprovado em `mockups/senhas-proporcao.html`):
    dificuldade revista senha a senha (1.235 de normal para difícil, 759 de fácil para normal); faixas de arrastar com a porcentagem de cada dificuldade e de cada tipo,
    com “Igualar” e “Padrão”; categorias que saem mais ou menos; exemplos sorteados na hora. Expressões caem para 5% de fábrica. Vale também para o Impostor,
    que ganhou dicionário, tipos, repetição, banidas e saco preto. As pílulas semitransparentes saíram das duas telas de preparação. `tests/proporcao.js` confere.
18. **Feito (v203), falta conferir no aparelho.** Cartas novas na vez (aprovadas em `mockups/super-senha-pular.html`): a pulada dá a volta e encaixa como a última da pilha, a próxima se levanta e gira;
    saco preto com névoa, encomenda que se desembrulha com confete na frente da carta, e acerto com visto, voo até os pontos (ou até a lista) e som que sobe a cada acerto seguido.
    Celular e Telão. `tests/ss-cartas.js` confere as marcas rápidas.
19. **Feito (v214), falta conferir no aparelho.** Cultura pop, Personagens e Famosos no banco (pedido do dono, dez/2026): 3.376 nomes novos no Super Senha e no Impostor, em três
    categorias que ligam e desligam como as outras; a pronta “Cultura pop” dos dois jogos dá preferência a elas e “Para crianças” ganhou os personagens fáceis. No Rabisco Sem Fio,
    161 nomes que dá para desenhar, com a chave “Personagens e cultura pop”. Os outros jogos não sorteiam palavras do banco.
20. **Feito, publicado na v218 com o ok do dono; falta ele conferir nos celulares e no Telão.** Três Fases (pedido do dono, dez/2026): terceiro jogo do Super Senha, em equipes. A mesa escolhe as senhas (40 de fábrica, divididas certinho), e as mesmas
    voltam em descrição livre, uma palavra só e mímica, com as proibições se somando. Nenhuma senha aparece no Telão nem nos outros celulares; um celular só ou um por pessoa, com o anfitrião de mediador se
    quiser. Teste: `tests/ss-fases.js`.
    - **Correções publicadas na v222 (falta o dono conferir nos celulares):** contagem 3, 2, 1 separada do relógio da vez e regras iguais às do jogo de caixa (um pulo por vez na 2ª e na 3ª fase, botão Errou, anulada no fim do saco, 1ª fase continuando da mesma senha).
21. **Publicado na v270.** Celular na testa (relatos de uma partida, 01/01/2027): inclinar para cima não era reconhecido num dos lados do celular deitado, e no outro qualquer movimento marcava; o tempo corria com o celular em pé quando a rotação estava bloqueada; quem saía da sala perdia a vez para o celular do anfitrião. A leitura da inclinação foi refeita, a vez espera o celular deitar (o app gira a tela sozinho), a partida para quando o dono do celular sai, e o ângulo ganhou uma janela com desenho e teste. Falta provar o sensor em iPhone e Android de verdade.
21. **Feito, publicado na v224; falta o dono conferir no celular.** O que a pessoa digita no saco preto e já existe no banco (pedido do dono, dez/2026; também no Impostor e no É a Sua Cara): aviso discreto enquanto digita,
    carta comum no Três Fases, nunca entra nas guardadas e não sai duas vezes na partida. As repetidas que já estavam guardadas não foram apagadas: só com o ok do dono. Teste: `tests/ss-ja-existe.js`.

## 9. Juntar, separar e mover, igual em todos os jogos (feito; falta o dono conferir no celular)

Pedido (dez/2026): juntar respostas, separar e mover pessoas entre equipes precisa ser intuitivo e fácil em todos os jogos.

1. **Feito.** Levantamento com 2, 6 e 16 pessoas, no celular, no computador e no Telão:
   - Cada jogo faz de um jeito: na Adedonha, um botão por linha que abre uma lista; no Segue o Fluxo, tocar na pessoa e rolar até o
     grupo; no Conexões, tocar na resposta, em "Juntar…" e em outra resposta; no Super Senha, só arrastar.
   - Conexões: não há como separar depois de juntar. Adedonha: separar só no resumo da categoria, e "Juntar com…" vale no primeiro toque.
   - Nenhum tem "Desfazer". No Fluxo com 16 pessoas a tela tem mais de três alturas, e o "Separar em outro grupo" fica no fim da lista.
   - Os defeitos da tela de equipes do Super Senha foram passados para a frente desse jogo.
2. **Feito.** Dois defeitos (`tests/juntar.js`): na Adedonha, quem virava autor depois de juntar continuava com o voto valendo na própria
   resposta; no Segue o Fluxo, juntar ou mover apagava os peixes ajustados à mão nas outras pessoas.
3. **Feito.** Mockup com três opções: `mockups/juntar-mover.html`. O dono escolheu **pegar e soltar**, com a condição de o arraste funcionar por completo
   no celular dele (no primeiro mockup o navegador cancelava o arraste). Sem botão Organizar: são telas de ajuste e só o anfitrião mexe.
4. **Feito.** "Pegar e soltar" nos quatro jogos, com "Separar", "Cancelar" e "Desfazer" no mesmo lugar em todos; no celular dos convidados
   e no Telão as pessoas deslizam até o lugar novo e o Telão diz o que mudou. Como funciona: seção "Pegar e soltar" do `CLAUDE.md`.
   Testes: `tests/pegar.js`, `tests/pegar-tv.js` e `tests/juntar.js`.
5. Conferir no aparelho do dono (Firefox no Android): arrastar várias vezes seguidas em cada jogo, sem nada ficar preso.

## 10. Predefinições dos jogos e cópia dos dados (v174; falta o dono conferir no celular)

Pedido do dono (dez/2026): salvar predefinições para os jogos e não perder tudo quando o navegador limpa os dados.

1. **Feito.** Mockup `mockups/predefinicoes.html`; o dono escolheu a **barra no topo**, com acabamento igual ao do resto do app.
2. **Feito.** Barra na preparação dos cinco jogos e lista na folha do app: salvar, usar, atualizar, renomear, apagar e desfazer.
   Seção "Predefinições" do `CLAUDE.md`.
3. **Feito (v186).** Predefinições prontas em cada jogo (equilibradas e com foco), com as regras novas, em cartões coloridos à parte das salvas; regra pronta do Super Senha não deixa mais ajuste da anterior ligado. Falta o dono conferir no celular.
4. **Feito.** Ajustes › Cópia dos dados: salvar, enviar (onde o navegador deixa) e recuperar um arquivo com tudo o que o app guarda.
   Recuperar pode ser desfeito, e um arquivo com problema não estraga o app.
5. **Feito.** Pedido ao navegador para não apagar os dados sozinho por falta de espaço. Não segura a limpeza feita pela pessoa ou por um app
   de limpeza: para isso só o arquivo.
6. Conferir no aparelho do dono (Firefox no Android): o arquivo cai nos downloads, "Recuperar" abre os arquivos, "Proteger" pergunta e aceita,
   e se o botão "Enviar" aparece.
7. Ideia, sem decisão: cópia automática na nuvem. Precisa de conta e de um serviço externo.

## 11. Conexões: aviso de palavra repetida (v175; falta o dono conferir no celular)

Relato (dez/2026): alguém usou "correr" e, em outra jogada, "corrida", e o app deu "Já usada". Causa: quando duas respostas eram juntadas,
cada pessoa ficava marcada com as palavras de todos. O dono lembrou que juntar é a mesa dizendo que são a mesma coisa; então a junção continua valendo,
mas quem decide é o anfitrião: palavra já juntada ou escrita diferente (plural, acento, artigo) pergunta antes de anular; só a mesma escrita cai na hora; e a repetida de uma pessoa não derruba mais a mesma palavra de outra. "Mães" deixou de ser igual a "mão"
em todos os jogos. Teste: `tests/con-repetida.js`.

## 12. Telão no Chromecast: desempenho e prévia (dez/2026)

Relato: TV e Chromecast fracos travam, e a prévia no celular não mostra o que está na TV. Escolha do dono: modo leve e prévia real.
O celular desenhar e mandar vídeo ficou de fora (funcionou num teste em computador, mas só no Chrome 157 ou mais novo e com o app aberto na tela).
1. **Feito na v179.** Modo Desempenho (painel do Telão, desligado de fábrica) e quadros por segundo da TV no painel. Falta o dono comparar no aparelho,
   com o modo ligado e desligado.
2. **Feito na v179, falta conferir no aparelho.** Prévia real no painel do celular (escolha do dono: prévia presa, com abas; `mockups/telao-previa.html`).
   Junto foi corrigido um defeito que já estava no site: os botões − / + da margem e do tamanho não respondiam desde a troca de nomes da Adedonha.
3. **Publicado na v183, falta conferir no aparelho.** Teste do dono (Chromecast de 2ª ou 3ª geração, Chromium 90, 1280×720): de 2 para 11 a 13 quadros por segundo com o
   Junto: o som da TV obedece ao painel (antes voltava a cada som novo, mesmo desligado); "Só nos celulares" agora cala a TV inteira, não só o sorteio.
   Modo Desempenho, só na sala de espera, e as cartas do Super Senha não apareciam. O navegador do aparelho não conhece as medidas `cqw/cqh`: sumiam as cartas, os desenhos
   da revelação do Rabisco e o avatar do Conexões ficava gigante. O app agora converte esse CSS, e o Modo Desempenho para também tudo que fica em laço.
   Se as trocas de tela ainda engasgarem no aparelho, o próximo passo é tirar as sombras no Modo Desempenho (cerca de 20% a menos de trabalho nas trocas, medido no Chromium 90).

## 13. Telão no mesmo tempo do celular (publicado na v180; falta o dono conferir na TV)

Relato (dez/2026): no Segue o Fluxo a TV mostrava o resultado enquanto a mesa ainda olhava ou discutia as respostas nos celulares.
Causa: a TV esperava 7 s fixos nas respostas e seguia sozinha; os celulares só seguem quando cada um sai da apresentação.

1. **Feito.** A TV fica nas respostas até o anfitrião voltar para o jogo, e a correnteza começa junto com a do celular dele.
2. **Feito.** Com "Anfitrião vira", a TV mostrava as respostas antes de ele revelar (também na lousa sem jogo). Agora mostra cartas viradas.
3. **Feito.** Placar de rodada da Adedonha, do Segue o Fluxo e do Conexões entrava na TV já com pontos e ordem finais. Agora conta e troca de lugar
   no mesmo tempo do celular. O "+1" dos cartões do Fluxo só aparece quando o peixe cai.
4. **Feito.** "Direto" com "Virar carta": a carta não virava sozinha nos celulares; agora vira.
5. Conferidos sem diferença: pódio dos cinco jogos, votação da Adedonha, revelação do Conexões, Rabisco e Super Senha.
6. **Feito na v185.** "Cada um": o anfitrião mostra por último (ideia do dono). A TV abre as respostas junto com ele e só segue quando ele fecha.
   O botão dele conta quem já mostrou e avisa quem falta. Teste: `SO=cada node tests/tv-espera.js`.

## 14. Placar final e pódio com suspense (refeito na v199; falta o dono conferir no celular e na TV)

Relato (dez/2026): o placar da última rodada já mostrava o total, então o pódio não revelava nada. O dono aprovou o mockup `mockups/placar-final-3d.html`.

1. **Feito.** Na última rodada aparecem só os pontos dela, com o total lacrado em todo lugar: placar, etiqueta do nome, aba Placar, resumo do jogador, faixa e cenas do Telão. Correção continua valendo.
2. **Feito.** Adedonha sem limite: chave "A próxima é a última" no placar da rodada, com aviso de tela cheia para a mesa.
3. **Feito.** Final em 3D (`final.js`) nos cinco jogos, no celular e no Telão, com três níveis: completa, leve e sem 3D. O nível cai sozinho em aparelho lento; o Modo Desempenho do Telão usa a sem 3D.
4. **Feito.** Destaques, classificação, resumo do jogador, "Corrigir", guardar senhas e os botões do fim continuam na tela nova. Sem o arquivo ou sem suporte, vale o fim simples de antes.
5. **Feito.** Impostor ligado na final na v188: última rodada lacrada, pódio, destaques e botões.
6. Falta conferir em aparelho real: fluidez no celular do dono e no Chromecast (aqui só simulados, inclusive com o Chromium 90).
7. **Feito, publicado na v189.** Falta o dono conferir no celular. Limite opcional na Adedonha (regras, "Fim da partida"): sem limite (de fábrica), por rodadas, por pontos ou o que vier antes. O limite liga sozinho a última rodada; a chave do placar continua valendo por cima. Teste: `node tests/stop-limite.js`.
8. **Feito na v199.** Faixa preta embaixo dos botões na coroação: uma sobra de junção no `app.css` (v188) tirava a final do lugar nos seis jogos. O teste `final.js` ganhou o caso CAIXA, e a bateria procura sobras de junção.
9. **Feito na v199, falta conferir no aparelho.** No celular, depois do pódio em 3D, o botão "Ver destaques" abre uma tela inteira em 2D com pódio, destaques e a lista de jogadores (pedido do dono; sem mistura de 2D com 3D). No Telão, pódio 3D e destaques continuam juntos. Mockup: `mockups/depois-da-coroacao.html`.
10. **Feito na v199, falta ouvir na TV de verdade.** Sons da final que não tocavam (jogo com o Telão num notebook ligado à TV): o chiado longo acabava antes do pico, um engasgo da cena engolia sons e os graves não saíam em caixa pequena. Teste: `node tests/final.js som`.
11. **Feito na v199, falta conferir no aparelho.** Disputa pelo topo em giro, com os pontos parados, acelerando até o auge, e a revelação pelo "estouro" (escolhas do dono em `mockups/depois-da-coroacao.html`, entre ultrapassagem, corte e giro, e depois entre três passagens). A coroação começa só por quem venceu e depois abre.
12. **Publicado na v256.** Salto entre o placar e a final (relato do dono): a tela do jogo era trocada por outra com cadeado ou estrela, e no Telão ela apagava por um instante. Agora a final nasce da própria tela, nos oito jogos, no celular e no Telão. Teste: `node tests/final-passagem.js`.

## 15. Som e visual do tempo (publicado na v181; falta o dono conferir no celular)

Mockup aprovado: `mockups/tempo-telas.html`.

1. **Feito.** Janela só do tempo, sem as abas da Sala, com ajustes finos em outra página; fecha animada e volta para o jogo.
2. **Feito.** Relógio novo em cinco estilos, com placas, contorno, onda e pavio; batida nas bordas e número grande nos 5 segundos finais; FIM em tela cheia como passagem.
3. **Feito.** O teclado fecha e a tela muda só depois de coberta (`node tests/tempo.js`).
4. **Feito.** STOP! da Adedonha em dois estilos, Impacto (padrão) e Portas, com a escolha na mesma janela.
5. **Feito.** Na aba Rodada, os jogos com tempo próprio não oferecem mais "Iniciar", que trocava o tempo do jogo e encerrava a escrita. Teste: `node tests/rodada.js`.
6. **Feito.** Aviso de cada minuto no lugar da pílula "Falta 1 minuto", no estilo Salto (`mockups/tempo-minuto.html`), a cada minuto de fábrica, com a opção em Ajustes finos.
7. **Feito, publicado na v196.** Falta o dono conferir no celular. Relógios que tinham ficado para trás: voto da Adedonha no Telão, contestação do Junta 5 e saco preto do Super Senha por tempo (não mostravam relógio) e a vez do Super Senha (o dono escolheu as placas; o fim tem os dois jeitos de `mockups/super-senha-fim.html`: tela cheia, de fábrica, ou a carta e o letreiro virando o painel de Fim da vez, com “FIM em tela cheia” desligado). Teste: `node tests/relogios.js`.

## 5. Pendências antigas

- Super Senha: formato "todas as duplas juntas" e, no placar "Com equipes / Sem equipes",
  "Vezes anteriores" e "Correções desta partida".
- **Feito na v204.** Sincronia da Adedonha na TV: o sorteio da letra já seguia o relógio do anfitrião; agora a Hora da verdade também (`node tests/tv-stop-hora.js`).
  A batida do STOP! continua chegando com o atraso da rede: ninguém sabe antes quando alguém vai apertar.
- Chromecast: confirmar no aparelho que o botão Transmitir acha a TV.
- **Feito na v170.** Espaço sobrando no nome do jogador deixava a vírgula solta nos textos ("Ana , Bia"). O nome é limpo ao digitar, ao abrir o
  app (nomes já salvos) e ao chegar pela sala, mesmo de quem está em versão antiga. Teste: `tests/nomes.js`.

## 12. Escolha de jogos e nomes (publicado na v182)

Pedido do dono (dez/2026): tela de escolha mais polida, pronta para uma biblioteca maior, com o jogo em uso em destaque, e nomes com mais apelo.

1. **Feito.** Mockup `mockups/escolha-de-jogos.html`; o dono escolheu a **estante de capas**, com cadernos do jogo na capa do Rabisco e outro fundo no Junta 5.
2. **Feito.** Estante no app, com as artes animadas; encerrar o jogo por "Só a lousa" agora pede confirmação. `tests/vitrine.js` confere.
3. **Feito.** Conexões virou **Junta 5**; os outros nomes ficam (decisão do dono, sabendo que "Segue o Fluxo" e "Super Senha" já são nomes de jogos à venda).
4. **Feito.** Capas novas na sala de espera e na tela do código do Telão. O redesenho do Telão fica para depois das frentes abertas, se o dono quiser.
5. **Feito.** Capa do Impostor, junto com o jogo (v188).

**Vitrine de jogos no Telão (feita, v206):** a TV abre numa estante com todos os jogos em capas grandes e a capa escolhida cresce até virar o cartaz em tela cheia, com objetivo, como funciona, se combina com a quantidade de pessoas e a duração estimada; os jogos vizinhos ficam nas pontas. O anfitrião comanda pelo celular. Falta o dono conferir na TV.

## 15. Jogo novo: Impostor (publicado na v188, corrigido na v192; falta o dono conferir no celular e na TV)

Pedido do dono (dez/2026): todos recebem a mesma palavra, menos o impostor, que só sabe a categoria; dicas em voz alta e votação.

1. **Feito.** Proposta em `mockups/impostor.html`: três visuais (máscara, holofote, dossiê), a partida tela por tela no celular e no Telão,
   regras, pontos e regras prontas. Recomendado: máscara; a mesa decide a hora de votar, com limite de rodadas de dicas (até 3 com 3 a 5 pessoas, até 2 acima disso).
2. **Escolhido (dez/2026):** visual "máscara de baile"; a mesa decide a hora de votar, com limite de rodadas. O nome fica "Impostor".
   Sons: **Suspense** (o Baile saiu, era estridente). `mockups/impostor-baile.html` está na sexta rodada (lugares fixos para a mesa dos lados e o meio livre para anel, relógio e pedidos de troca; botões com relevo em “A mesa decide”; nenhuma sobreposição nas telas paradas, medido de 4 a 20 pessoas), depois das críticas do dono (nada de cortina, caixas que crescem, linhas de voto,
   fita cortada nas pontas nem texto com contorno preto): nas dicas as luzes se apagam e só os olhos brilham, com o holofote em quem fala;
   "E agora?" são duas luzes no escuro, com um losango para cada voto que falta; na revelação, os suspeitos ficam no escuro e cada voto entra
   numa roda de fichas em volta deles; o contorno do tempo é uma faixa de losangos com broche numa ponta e máscara na outra, e o relógio fica no meio;
   última chance em voz alta (ou digitada), com a cor do resultado saindo da carta e a palavra subindo letra por letra.
   Controles do anfitrião: trocar a palavra, passar, voltar ou pular a vez, decidir pela mesa, mais 30 s, encerrar, votar de novo, mudar o veredito e
   corrigir pontos. Pedido de troca de palavra é secreto (só a quantidade aparece) e a troca sorteia outro impostor. **Aprovado em 23/12/2026.**
   O placar final é o pódio em 3D comum a todos os jogos (outra frente), não um próprio.
3. **Feito.** No app, com tudo do mockup aprovado: preparação com descrições, carta secreta, dicas, "E agora?", votação, revelação, última chance
   (falada, digitada ou sem), placar, controles do anfitrião, seis predefinições, Telão, bots, laboratório e testes (`node tests/impostor.js`).
   O fim do relógio é o do app: as placas viram FIM, a fita de losangos cobre a tela e abre de volta. Guia: seção "Impostor" do `CLAUDE.md`.
   Falta: o dono conferir no celular e na TV de verdade.
4. **Feito.** Partida real (dez/2026, v192): quem saía e voltava ficava sem carta até a próxima rodada, e a vez parava em quem já tinha saído. Quem volta entra na rodada na hora.
5. **Feito.** Nova volta de dicas (v192): a mesa faz uma roda que dá uma volta e o número vira no meio, no celular e no Telão.
6. **Feito (v197), falta conferir no aparelho.** As mesmas escolhas de palavra do Super Senha, com saco preto (seção 8, item 17).
7. **Feito (v200), falta conferir no aparelho.** Tempo para a dica (opção, sem limite de fábrica), botões do rodapé iguais aos do app e, na última chance, o motivo de outra pessoa marcar quando o anfitrião é impostor.
8. **Feito (v200), falta conferir no aparelho.** Troca de carta "Do baralho", no celular e no Telão, e olho fechado sem fresta e sem cílios, com piscada mais macia (escolhas do dono, `mockups/impostor-olhos-carta.html`).
9. **Publicado na v207.** Dica escrita (junto com a falada, um por vez, ou todos escrevendo ao mesmo tempo) e histórico das dicas: em área própria no Telão (a nova grande, as antigas ficando para trás; na decisão e na votação, um quadro só, com cada rosto ao lado das próprias dicas) e numa aba no rodapé do celular. Escrever é obrigatório ou não, conforme o ajuste “Pode só falar”. De fábrica continua só falada.
10. Depois: dica desenhada, eliminação, rodada surpresa e palavra vizinha (precisa de uma lista de pares feita à mão).

## 16. Textos e descrições das opções (publicado na v190; falta o dono conferir no celular)

Pedido do dono (dez/2026): textos com polimento e paralelismo, e o botão que mostra o que cada opção faz em todos os jogos.

1. **Feito.** Lista de propostas revista com ele; descrições começam escondidas e uma escolha só vale para todos os jogos.
2. **Feito.** Botão e descrições em todas as opções dos seis jogos, nomes e termos iguais em todos. `tests/descricoes.js` confere.
3. **Feito.** Textos que informavam errado: tempo do Junta 5, memória de votos e respostas da Adedonha entre partidas, limite de categorias,
   encomendas com regras por rodada e “Todos com todos” (cada dupla joga duas vezes).

## 17. Busca de defeitos nos jogos (publicada na v191; falta o dono conferir no celular)

Pedido do dono (dez/2026): repetir nos outros jogos a busca feita no Super Senha. `tests/sorte.js` joga partidas inteiras com regras sorteadas e gente
que cai, volta e chega no meio, e recarrega a página do anfitrião nas fases curtas.

1. **Feito.** Prendiam a partida: o anfitrião recarregar a página logo depois do STOP! (Adedonha), enquanto as respostas eram juntadas (Junta 5) ou recolhidas
   (Segue o Fluxo); no Impostor, quem marcaria a última chance sair da sala,
   ou a vez de dar a dica cair em quem já tinha saído.
2. **Feito.** Perdiam algo: desenho muito cheio no Rabisco era recusado sem aviso e a página ficava em branco; resposta do Segue o Fluxo de quem caía bem na hora de revelar;
   resposta em nova votação no Junta 5, com um toque atrasado em "Próximo par".
3. **Feito.** Conta errada: peixes que apareciam no cardume ao corrigir (Segue o Fluxo); resposta com pontos ajustados e depois anulada continuava valendo (Adedonha).
4. **Feito.** Menores: a segunda partida seguida herdava coisas da primeira (Segue o Fluxo sem a correnteza, Rabisco com o palpite antigo); troca de palavra do saco que devolvia
   a mesma; escrita do Junta 5 que não fechava quando só faltava quem saiu (agora fecha após 45 s); aviso quando faltam jogadores para a próxima rodada do Rabisco.

## 18. Telão: defeitos e repaginação (dez/2026)

1. **Publicado na v195; falta o dono conferir na TV.** Sons do Impostor: com o ~1 s de atraso da ponte, a TV achava que tinha chegado tarde e calava parte deles.
   Também: a saída de som fica acordada (HDMI dorme no silêncio e come o começo do som; só a TV de verdade prova) e o "Mudo" guardado no navegador da TV não vale no Telão.
2. **Publicado na v195.** "Já saíram" do Super Senha esfuma no fim da caixa, não na última senha.
3. **Publicado na v195.** Categorias da Adedonha na preparação: toda escolhida entra na hora, e a lista tem lugar fixo (a cena não pula com os votos).
4. Testes: `node tests/tv-impostor-som.js` e `node tests/tv-listas.js`.
5. **Publicado na v201; falta o dono conferir na TV.** Repaginação sobre o Telão real, a partir da escrita da Adedonha, que ele aprovou: sala de espera, preparação dos seis jogos, sorteio da letra, escrita,
   correção em lista, placares, Segue o Fluxo e Rabisco (cartas, galeria e cadernos), Junta 5, saco preto do Super Senha e faixa de jogadores. Tudo se ajusta de 2 a 16 pessoas (regras na seção "Telão" do CLAUDE.md).
   Antes e depois com o app rodando: `mockups/telao-real/`.
6. **Publicado na v204.** Sons gerais do Telão no nível dos sons dos jogos (`tvLoud`; medida em `node tests/tv-som.js`). Falta ouvir na TV de verdade.
7. O redesenho geral do Telão deixou de ser prioridade depois da v201 (dono, dez/2026).
8. **Publicado na v219, falta o dono ouvir na TV.** "Só no Telão" calava só o sorteio da letra; agora vale para o jogo inteiro, tutorial incluído, no anfitrião e nos convidados. Nos celulares ficam os sons de interface.
   Se a TV perde o sinal ou está com o som bloqueado, os celulares voltam a tocar. Placares do Segue o Fluxo e da Adedonha ganharam na TV os sons que só existiam no celular. Teste: `node tests/tv-som-so.js [jogo]`.

## 19. Jogo novo: É a Sua Cara (publicado na v205; falta o dono conferir no celular e na TV)

1. Votação secreta em quem da mesa é a cara da pergunta, foto do mais votado com título, placar de tempos em tempos e final em 3D. 336 perguntas, 12 temas e três níveis, mais o saco preto da turma, que fica guardado.
2. Joga também com um celular só (lista de nomes) e apontando com o dedo, sem voto no celular.
3. Só testado em simulação: falta a sala de verdade, o Chromecast e o som na TV.
4. **Publicado na v209:** três temas novos (Climão, Confissões e Família), nível para maiores de 18 e mais perguntas: 598 em 15 temas. O número em `CA_VER` acompanha a versão publicada.
5. **Publicado na v209:** pimenta no meio da partida. Cada um tem uma (ajustável de 0 a 9), quem pede primeiro escolhe uma de três cartas e a próxima pergunta sai mais quente, com opção de uma carta 18+. Refeita a pedido do dono: fogo (no celular, também da borda de baixo), transformação em cartas e destaque em todos os celulares; as cartas são nove temas quentes (135 perguntas) que só saem com pimenta; opção de ganhar pimenta a cada tantos pontos, com aviso animado; recompensa de quem pede (pontos em dobro de fábrica, tudo ou nada ou só bagunça); o anfitrião e a maioria da mesa podem vetar. Em Gerenciar, as últimas perguntas que saíram podem ser banidas depois. Conserta também “Devolver” uma pergunta banida, que na v205 mexia na lista do Super Senha.
6. **Feito, publicado na v211:** pimenta refeita como uma cena só. A carta da pergunta apanha a pimenta, vira e dá o aviso; na vez, ela se abre em três; o fogo sobe por trás da mesa e troca o fundo; o +1 vira +2 no mesmo ponto. Vídeo em `e-a-sua-cara/pimenta-cena-unica.mp4`. Também: a mesma pergunta não volta na mesma partida. Falta conferir a fluidez em celular lento e no Chromecast.
7. **Feito, publicado na v223:** revisão das perguntas a pedido dele. 137 reescritas (vagas, confusas ou repetindo a ideia de outra) e 119 novas: 852 no total, 690 nos temas comuns e 162 da pimenta. O tema “Depois da terceira” virou “Depois de beber”. Lista em `e-a-sua-cara/perguntas-revisao.md`.
8. **Feito, publicado na v231:** 64 perguntas novas da pimenta e três temas comuns novos (Jeito de ser, Talentos e paixões, Mão na massa; 88 perguntas), a pedido dele, para gente quieta, organizada, prestativa, esportista ou caseira também virar protagonista: 1.004 no total, 778 nos 18 temas comuns e 226 da pimenta. Listas em `e-a-sua-cara/pimenta-novas.md` e `e-a-sua-cara/perfis-novos.md`.
9. **Feito, publicado na v232:** mais 39 perguntas nos três temas da v231, com mais caos, e 84 só da pimenta para compensar, 28 delas para perfis diferentes: 1.127 no total, 310 da pimenta. Listas em `e-a-sua-cara/caos-novas.md` e `pimenta-mais.md`.
10. **Feito, publicado na v233:** a foto das perguntas escritas pela mesa também tem frase variada (`caBagH`): a do banco, se a pergunta já existe lá, ou uma das 12 que servem para qualquer uma. Antes era sempre “É a sua cara!”. E 25 perguntas com a redação acertada, sem mudar a ideia.

## 20. Como joga: explicação animada antes da partida

Ideia do dono (dez/2026): quem é novo patina na primeira rodada. Opcional, na preparação, para todos os aparelhos ao mesmo tempo.
1. **Feito, com o ok do dono (sai na v208).** Base (`cj-`) e o É a Sua Cara, que segue as regras escolhidas, com a passagem do diafragma para a partida.
2. **Feito, com o ok do dono (sai na v208, junto com o É a Sua Cara):** Impostor (com a dica escrita) e Super Senha (Carta na Testa e Rajada), cada um com a sua passagem. Falta conferir no celular e na TV de verdade. O passo da pimenta no É a Sua Cara entrou na v209.
3. **Feito, publicado na v220 com o ok do dono; falta ele conferir no celular e na TV.** A passagem para a partida aparece também quando se começa sem a explicação (celular e Telão).
4. **Feito, publicado na v220 com o ok do dono; falta ele conferir no celular e na TV.** As pessoas da explicação têm sempre os mesmos nomes de exemplo, nunca os da sala, para ninguém confundir com a partida.
5. **Feito, publicado na v220 com o ok do dono; falta ele conferir no celular e na TV.** Segue o Fluxo: seis passos que seguem as regras (fim da rodada, jeito de revelar, resposta única, empate, cardume) e passagem do cardume na onda.
6. **Publicado na v248, com o ok do dono (30/12).** Adedonha, Junta 5 e Rabisco Sem Fio, pedidos por ele em 30/12: agora todos os jogos têm a explicação e a passagem. Sorteio da letra, STOP!, carta da votação, dados, match e trilha do placar são os da partida. Falta ele conferir no celular e na TV.

## 21. Quem entra na sala ou se perde na lousa chega ao jogo (v210; falta o dono conferir no celular)

Pedido do dono (dez/2026): ele puxava um jogo e as pessoas seguiam com a janela da Sala aberta, sem ver que já havia partida; e o aviso
"voltar" na lousa era discreto demais para quem saiu sem querer ou voltou de uma queda.

1. **Feito.** A janela da Sala (e o que mais estiver por cima) sai sozinha, animada, quando o anfitrião puxa um jogo e quando a partida começa.
2. **Feito.** Quem entra com partida rolando vai direto para ela, sem passar pela janela da Sala.
3. **Feito.** Na lousa, um cartão com a cor e a arte do jogo no lugar da etiqueta. Encolhe para quem está escrevendo ou desenhando.
   Quem tinha dado Pronto na lousa ficava sem nenhum aviso: agora também vê.
4. **Feito.** Ao voltar de uma queda no meio da partida, o mesmo cartão diz que está voltando para a sala, até o jogo reabrir.
   Teste: `node tests/entrada.js`. Falta: conferir com a turma, inclusive entrando pelo QR.

## 22. Janelas e mudanças de tela sem animação (publicado na v213; falta o dono conferir no celular)

Pedido do dono (dez/2026): as janelas entravam animadas e sumiam de repente ao fechar, e outros problemas parecidos.

1. **Feito.** Só duas janelas tinham saída própria. Agora há uma regra só para todas, inclusive caixas de confirmação, menu Mais, rede, convite, Telão e a própria tela do jogo.
2. **Feito.** Na preparação e nas janelas, as linhas que mudam deslizam, em vez de pular.
3. **Feito.** O voltar do celular fecha a caixa que está por cima; antes, minimizava o jogo e deixava a caixa aberta.
4. Teste: `node tests/janelas.js`, que acusa janela nova que suma de repente. Falta o dono conferir no celular.
5. **Feito (v216).** Em aparelho que engasga, o painel de ajustes do Tema, o menu Mais, o anel da lousa e as categorias ainda podiam sumir antes de a animação aparecer. Agora esperam a animação acabar.

## 23. Prendas (É a Sua Cara na v215, Impostor na v217; falta o dono conferir no celular e no Telão)

Pedido (dez/2026): pagar prenda ou dose nos jogos, com seção própria na preparação e o momento definido ali. Vem desligada de fábrica. Código no bloco “Prendas” do `app.js` (`pr-`); a cena serve a qualquer jogo que use o palco do Impostor.

1. **A hora de constranger quem se saiu pior, no É a Sua Cara** (o dono gostou do nível da proposta refeita, mas não da prenda tratada como carta comum): a luz desce a classificação e para no último; a pessoa vai para o centro, a mesa faz uma roda em volta e a barra de pontos vira a placa “Último lugar”, pendurada no pescoço. A mesa joga tomate e cobra “Paga!”; a placa vira e mostra prenda e doses, a metade recusada cai e a outra vira a prenda ou o copo. **A mesa inventa a prenda na hora** (pedido do dono: não há lista de prendas no app); quem está em volta dá palpite em balões até decidirem. No fim, a foto: com a pessoa dentro, ou vazia, se fugiu. Qualquer pessoa joga tomate pelo próprio celular (`prt`).
   - Quando se paga: último da partida (de fábrica; botão “Cobrar a prenda” no resultado, que volta depois), durante a partida (o último, a cada X perguntas, de 1 a 20, sem depender do placar; `prGap`, `prDue`; se cai na última pergunta, fica para depois do resultado, porque o total é segredo), saiu na foto e votou sozinho. Empate de até três: pagam juntos; mais que isso, sorteio; todos iguais: ninguém.
   - Quem escolhe: a mesa no grito e o anfitrião toca (de fábrica), quem paga ou sorteio. Doses por vez: de 1 a 5, com limite por pessoa.
   - No laboratório: “Último paga prenda”, “Último paga dose”, “Prenda ou dose”, “Prenda sorteada”, “Prenda pela foto”, “Fugiram da prenda” e “Prenda no fim da partida”.
2. **Janela dos ajustes** (pedido do dono, 25/12): a preparação ficou só com a chave e um resumo, que abre a janela “Prendas” com o resto. Feitos junto: passo “Se saiu mal? Paga!” no “Como joga” (a cena de verdade, conforme as regras), predefinições prontas “Pague o mico” e “Castigo” e guia no CLAUDE.md. Falta: o dono conferir no celular e no Telão. “Votou sozinho”, “Pode trocar uma vez”, o limite de doses e o tomate são ideias nossas.
3. **Impostor** (v217): a mesma cena, com a máscara de quem paga caindo junto com a placa. Quando se paga: último da partida, último a cada X rodadas, impostor pego que errou a palavra e inocente acusado (os dois últimos são ideias nossas). Predefinições “Pague o mico” e “Pegou, pagou”, passo no “Como joga” e quatro cenas no laboratório.
4. Outros jogos, em ordem: Super Senha, Adedonha e Junta 5 no placar da rodada, Segue o Fluxo e Rabisco.

## 24. Preparação: texto que piscava por cima das predefinições (publicado na v221; falta o dono conferir no celular)

Com a lista rolada, trocar de opção fazia o texto antigo aparecer por um instante fora da lista. Feito para os sete jogos e para as janelas que usam a mesma passagem (`rowFlow`): a linha que sai fica dentro da lista, e o que a pessoa tocou não sai do lugar quando muda algo acima. Teste: `node tests/preparacao.js`.

## 25. Telão do Impostor sem animações (v225; falta o dono conferir na TV)

Relato (25/12, notebook por HDMI): sem animações nem transições, e os 5 segundos finais da votação continuavam depois dela. Reproduzido em simulação, também no É a Sua Cara: um quadro perdido entre o celular e a TV deixava o relógio correndo por cima da revelação, o FIM cobria a cena e a fase chegava até 6 s atrasada, já sem efeitos. Não há prova de que foi essa a perda na sala dele; se voltar a acontecer, copiar o registro de rede. Agora a TV pede o que faltou na hora, para o relógio que já acabou e desliza para o lugar certo quando chega atrasada. O painel do Telão avisa quando o aparelho da TV está com os efeitos de animação desligados. Teste: `node tests/tv-perde.js`.

**Segunda parte (v226).** A v225 não bastou: a sala de espera animava, mas o Impostor e o Junta 5 não, num notebook com Windows em modo de desempenho. Em simulação há duas causas. (1) Windows sem efeitos: para o Impostor, mas não a revelação do Junta 5. Agora o Telão anima sempre ("Animar sempre", no painel). (2) Hora do notebook errada sem conseguir se acertar, ou rede com vários segundos de atraso: para os dois jogos. Agora a TV acompanha com atraso, sem pular a cena, e o painel mostra "atraso de N s". Falta o dono conferir no notebook.

## 26. Ícone que some em cor muito escura (publicado na v227; falta o dono conferir no celular)

Relato (26/12): no É a Sua Cara, o ícone de quem escolheu preto sumia. O traço tinha um tom escuro fixo. Agora, sobre cor quase preta, ele fica branco: ícone, letra, rosto sem máscara, ficha do voto, dicas, placa das prendas, nome nos cartões do Telão e botões na cor do próprio aparelho. As cores da paleta ficam como eram. Teste: `node tests/icone-escuro.js`.

## 27. Pulso vermelho que não some e contagem dos 5 segundos no Telão (v228; falta o dono conferir na TV)

Relato (26/12): o pulso vermelho das bordas do Telão às vezes ficava aceso de um jogo para o outro, e a contagem dos 5 segundos nem sempre aparecia. O pulso só se apagava se o relógio chegasse a zero: quando a mesa terminava antes, ou o anfitrião pausava, ele ficava. Reproduzido em nove fases, dos jogos e da lousa livre. Agora ele segue o tempo que está correndo, e abrir um jogo para o tempo que sobrou da lousa livre. O número grande faltava sempre no Impostor: passou a aparecer no Telão, atrás das pessoas, na votação e na última chance. Continuam sem número grande, por decisão anterior: a votação da Adedonha, a vez do Super Senha e a vez da dica no Impostor. Teste: `node tests/tv-cinco.js`.

## 28. Quem é removido da sala pode voltar (v229; falta o dono conferir no celular)

Relato (26/12): tirar alguém da sala virava banimento sem volta, que ainda passava para a sala seguinte enquanto o app não fosse fechado.
Agora remover só tira: a pessoa entra de novo com o código ou o QR. Teste feito: `node tests/rede.js removido` (removido volta pela direta e pela ponte; removido sem sinal não volta sozinho).

## 29. Toque que não marcava o Pronto (v230; falta o dono conferir no celular)

Relato (26/12): às vezes tocar em Pronto não marcava, principalmente no Segue o Fluxo. Quatro causas:

1. O contador (“3/5”) dentro do botão tinha toque próprio e só dizia quem faltava. Agora marca o Pronto, e diz quem falta para quem já deu Pronto.
2. O botão encolhe ao ser apertado: na beirada, o clique caía no que está em volta. Corrigido para todos os botões do app (`btTap`).
3. O aviso preto (`.toast`) segurava o toque por cima dos botões do jogo. Agora só o botão dele recebe toque.
4. A lista que saía do anfitrião antes de o Pronto chegar desmarcava o botão por um instante (`readyFrom`).

## 30. Temas animados parados no aparelho (v234 a v236; falta o dono conferir no celular)

No Automático, um engasgo na abertura congelava o fundo dos temas por 7 dias. Agora a medida vale só para aquela abertura (`fxSlow`, na memória), e a marca antiga é apagada. Voltar depois de 10 min em segundo plano conta como abrir de novo.

Na v235, “Completos” passou a ser o padrão no celular (`fxMode`) para quem nunca escolheu. A TV segue no Automático, por causa do Chromecast.

Na v236, todo celular passa uma vez para “Completos”, mesmo quem tinha escolhido outro (`S.g.fxv` marca que já passou). Se alguém reclamar de lentidão, a ideia do dono é voltar o padrão para o Automático.

## 31. Ícones de jogadores (v237; falta o dono conferir no celular)

Pessoas confundiam o gato com uma sacola. Redesenhados: gato, pata, planeta (o anel não se encontrava), cachorro, pássaro, cogumelo e flor. A pata e o planeta também são os ícones de “Animais” (Super Senha e Impostor) e “Viagens” (É a Sua Cara), que mudam juntos. Dezenove novos no fim de `ICONS`. Quem estiver com uma versão antiga vê a inicial do nome no lugar de um ícone novo.

## 32. Junta 5 no Telão (publicado na v241; falta o dono conferir na TV)

Queixa do dono: o “+” fora do lugar, elementos sobrepostos e a votação com o cartão do celular reduzido. Refeitos sorteio, escrita, revelação, votação, contestação e “Já saíram”, de 2 a 16 pessoas, deitado e em pé, tendo como exemplo a votação da Adedonha. O celular não mudou. Na revelação, a faixa com o placar deu lugar à fila da mesa com nomes (os pontos só mudam no fim da rodada). Teste: `node tests/tv-junta.js`.

## 33. Famosos e memes no banco, e gerenciar o que já saiu (publicado na v242; falta o dono conferir no celular)

1. **Banco:** 743 nomes novos em Cultura pop, Personagens e Famosos (memes, internet, brasileiros), sem categoria nova e sem repetidas. Outros que já existiam ganharam a mesma marca: 1.321 no total.
2. **Três Fases:** a chave “Mais famosos e memes”, em Senhas da partida, faz cerca de 6 em cada 10 sugestões saírem das marcadas; o resto continua no sorteio comum. Desligada de fábrica.
3. **Gerenciar o que já saiu** (Super Senha, Impostor e É a Sua Cara), ao lado de Zerar: ver a lista, buscar, tirar uma e banir.

## 34. Jogo novo: Riscão, desenho ao vivo (publicado na v243; falta o dono conferir na TV e com a mesa)

Pedido (29/12): um desenha e a mesa adivinha ao vivo, no celular e no Telão; zoom para desenhar melhor em tela pequena; carta mais difícil que vale mais, como ajuda para quem está atrás; outros modos que combinem. O dono testou a primeira versão (30/12) e pediu ferramentas mais completas, desenho sem piscar, folha inteira com o teclado aberto, contagem só na folha, registro completo dos palpites, zoom menos confuso, acertos mais animados e sons.

O que tem (`tc-`, `vz-` e `dt-`, teste `node tests/traco.js`, página de teste em `mockups/traco-a-traco/`):

1. **Ferramentas** (valem na lousa inteira): conta-gotas, mover e duplicar (também vira, aumenta e apaga), formas cheias, mais 10 cores no jogo; dois dedos desfazem e três refazem. O desenho só repinta o pedaço do traço (`DR`): a causa provável do piscar, que não apareceu no teste daqui.
2. **Zoom e lente** (`vz-`): pinça, botão de zoom, mapinha e folha que anda com o dedo na beirada (`vzEdge`). O lápis tem a mesma grossura com ou sem zoom. A lente (`VZL`) acompanha o dedo por fora dele, maior e com menos ampliação (1,65), e muda de lado quando taparia o traço.
3. **Traços ao vivo** (`{k:'tcd'}`, só a diferença, inclusive mover e duplicar; quem perde um pedaço pede tudo). A palavra nunca vai em `G`.
4. **Partida**: três cartas (1×, 1,5× e 2×) e a Virada (3×, só para a metade de baixo do placar); quem acerta antes ganha mais; as dicas estão no item 9. Modos do desenho: livre, cinco traços, sem tirar o dedo, às cegas e misturado.
5. **Registro dos palpites** (`TCL`, `.tc-log`): linhas que só sobem, no celular e no Telão; quem desenha abre a lista inteira; “quase!” e “acertou!” ficam. As letras do acerto voam para os lugares.
6. **Telão em pé** com cena própria.
7. **Aberturas** (`tcOpen`, `tcGo`): a vez nova cobre todas as telas de tinta na cor da pessoa e a borracha abre a tela seguinte; o começo do desenho é uma pincelada na folha. As duas com som.
8. **Pular a vez** (quem desenha ou o anfitrião, com confirmação) e **Outras palavras** (uma troca por vez).
9. **Quarta versão (30/12, pedida pelo dono)**, regras em `node tests/traco-regras.js`:
   - **Escolha** (`cfg.ptime`): acabou o tempo, a vez passa.
   - **Dicas** (`cfg.hm`): pela palavra, de fábrica (uma a cada `cfg.hq` letras), número fixo ou sem dicas. O custo é sempre em pontos inteiros (`tcHintPt`).
   - **Roleta do desafio** (`cfg.tw = 'draw'`, `TC_DZ`, `tcWheelHTML`, `tcWheelRun`): uma vez a cada `cfg.twx` desenhos, com 5 ou 10 pts a mais; quem desenha pode recusar. Desafios novos: metade do tempo e só formas.
   - **Fim por pontos** (`cfg.endm`, `goal`, `gfin`): na meta, a rodada vai até o fim, para todos desenharem igual; dá para desligar.
   - **Troca de palavras** (`cfg.mix`, `mxp`, `mxw`): quantas, por vez, rodada ou partida, todas ou só as difíceis.
10. **Tamanho da palavra** (`cfg.sl`): desde o início, de fábrica, ou só com dica (a primeira dica mostra os espaços).

11. **Quinta versão (30/12, pedida pelo dono)**: ajuda no traço (`DTA`: liga pontas e suaviza; ligada no jogo, desligada na lousa livre), acerto com os pontos na hora, “quase” em uma linha, roleta com ícones novos e enganadinha, bônus quando todos acertam (`cfg.full`, 5 pts).
12. **Integração**: capa e gesto, sala de espera, vitrine do Telão, predefinições prontas, “Como joga” e passagem (`TC_CJ`, `tcCjOut`), final em 3D, histórico e destaques, laboratório (10 cenas) e o jogo em toda a bateria de testes. Rede de verdade com 5 aparelhos: `node tests/rede.js desenho`.

13. **Sexta versão (30/12, pedida pelo dono)**: os anéis do ímã não correm mais pela tela; a parte de cima se recolhe por um botão (`tcMin`, fica lembrado) e a palavra, o relógio, a conta de acertos e os avisos de acerto e “quase” passam para dentro da folha, que cresce sem mexer no desenho (`tcRefit`); a palavra de quem desenha mostra os espaços e as letras que a mesa já vê. Teste: `node tests/riscao-folha.js`.

14. **Folha de quem adivinha (publicada na v244, pedida pelo dono; falta conferir no celular e na TV)**: ela aparecia gigante e encolhia de uma vez quando chegava a forma da folha de quem desenha; agora anda até o tamanho certo, no celular e no Telão, e da segunda vez da pessoa em diante já nasce nele. Também desliza com o teclado abrindo no meio. Teste: `node tests/riscao-adivinha.js`.
15. **Depois da primeira partida real (seis pessoas; na v245)**: o “quase” aparece só para quem escreveu; no fim de cada desenho, a conta dos pontos parcela por parcela e depois o placar, no celular e no Telão; com o teclado aberto, folha e palpites sempre nos mesmos lugares; acertar não faz mais a lista crescer de um salto; expressão comprida cabe em duas linhas; trocar de aba no fim da vez não apaga o desenho. Testes: `riscao-pontos.js` e `riscao-adivinha.js`.
16. **Ferramentas que sumiam na vez de desenhar (relato do dono, 30/12; na v247)**: um Pronto marcado na lousa livre continuava valendo no jogo, travava a lousa e punha as reações no lugar das ferramentas. Valia também para o Rabisco Sem Fio. Teste: `pronto-preso.js`.
17. **Caminho dos pontos (pedido do dono, 30/12: “a gente só vê o final e parece bagunçado”; publicado na v251; falta o dono conferir no celular e na TV)**: a conta virou uma linha do tempo animada. Um fio passa por quem acertou, na ordem, chega a quem desenhou e leva o total de casa em casa (palavra, multiplicador, desafio, descontos, bônus) até pousar ao lado do nome; dali os pontos voam para o placar. Igual no celular e no Telão, onde a folha também passou a andar até o lugar novo no fim do desenho. Teste: `riscao-pontos.js` (CAMINHO).
18. **Mesma folha, faixa recolhida e pontuação à escolha (pedidos do dono, 31/12; publicado na v254, falta ele conferir com a mesa)**: a folha é clara e igual para todos na vez de desenhar, mesmo com o tema escuro ou o modo noturno do navegador; a parte de cima já começa recolhida, com o botão “Palpites”; três pontuações prontas para quem desenha: Clássica (de fábrica), Leve e Festa. Na simulação de 3 a 16 pessoas a Festa proposta (valor cheio com um só acerto) premiava demais a Difícil e a Virada; ficou valor cheio com metade da mesa. Testes: `riscao-papel.js`, `riscao-equilibrio.js`, `traco-regras.js`.
19. **Onda nas cartas e Respingo nos pontos: no ar na v255, com o ok do dono; falta conferir no celular e na TV** (escolhas dele em 31/12; proposta em `mockups/riscao-pontos/`). A passagem depois da escolha foi refeita: a pessoa surfa os níveis, a onda quebra com o multiplicador e a água desce mostrando a folha; a mesa e o Telão veem a mesma cena. O relógio só anda quando a passagem termina. Nos pontos, “Desafio cumprido” e “Todos acertaram!” saem da própria tinta. Rótulo do nível com nome e no tamanho da linha. “Como joga”, laboratório (“A onda, para a mesa” e “Desafio cumprido”) e testes acompanham (`tests/riscao-onda.js`). Depois dos testes dele: quem escolhe fica em cima do próprio nome e só salta para a onda na hora da escolha, com um ícone só o tempo todo; o desconto das dicas diz o nome e escorre em gotas até a linha dele; embaixo da bola, quem desenhou de um lado e a conta em coluna do outro; o tempo de cada um aparece junto dos pontos; e quem já acertou abre a mesa pelo rodapé, com quem falta, tempos e pontos (`tests/riscao-mesa.js`). Rejeitados: fogo, raio e lápis. Só provado em simulação: falta conferir no celular e na TV. Pedidos de 31/12 à tarde, feitos: na última rodada a mesa mostra só os pontos da rodada, os segundos sem vão na vírgula e o acerto refeito com a mesma tinta (`TcHt`). Na v259, a pedido do dono: o botão de quem acertou cabe em tela de 320 px e os sons do acerto existem também na TV (com “Só no Telão” eles sumiam).
20. **Contagem dos pontos no tempo certo (relato do dono depois de uma partida, 02/01; publicado na v269)**: quando o tempo acabava, a conta corria 1,6 s escondida atrás do FIM; agora ela espera a tela inteira aparecer, em cada aparelho. Até o placar terminar só o anfitrião avança; antes, quem tinha desenhado podia pular no primeiro instante. Depois do placar avançam também quem desenhou e quem vem a seguir (“Começar minha vez”). Teste: `node tests/riscao-entrada.js`.

Falta: o dono conferir na TV de verdade e numa mesa com vários celulares. Ideias para depois: equipes, um celular só com a mesa respondendo em voz alta e curtidas nos desenhos.

## 35. Andamento da partida na Adedonha e no Junta 5 (publicado na v246; falta o dono conferir no celular e na TV)

Pedido (30/12): a turma joga sem saber quanto a partida vai durar e sem acompanhar a pontuação. Ele não lembrava qual dos dois jogos; os dois tinham parte do problema.

1. **Trilha da partida** (`tri-`, `triD`/`triHTML`) no alto do placar, no celular e no Telão: rodada 2 de 5 e quantas faltam, um passo por rodada; na meta de pontos, quanto falta para quem lidera.
2. **Adedonha: marcar o fim no meio da partida.** O placar tem “Fim da partida” com as mesmas opções da preparação; sem limite, a trilha oferece “Marcar o fim”. O total nunca fica no passado (`stEndFix`). De fábrica continua sem limite.
3. **Junta 5**: “rodada 1 de 2” em todas as telas. Na revelação, os pontos da rodada somam a cada par: os da pessoa no celular, os de todos ao lado do nome no Telão.

Teste: `node tests/andamento.js`. Falta: o dono conferir no celular e na TV.

## 36. Ícone novo do app (v249; falta o dono conferir na tela inicial)

Pedido (30/12): o ícone estava defasado. Entre sete propostas ele escolheu “Leque de lado”: o quadro com Aa sublinhado e o ponto laranja, com três cartas abrindo atrás. O leque ficou um pouco mais aberto que no mockup, para as três cores aparecerem em tamanho pequeno. O Android ganhou arquivos próprios para o recorte (antes a beirada do quadro podia ser cortada) e o iPhone, o tamanho dele. Desenho: `tools/icone.js`.
Quem já tem o app instalado no Android pode precisar aceitar a troca no menu do Chrome (“Revisar atualização do app”) ou reinstalar; no iPhone, é preciso adicionar de novo à tela inicial.

## 37. Menus iguais, três abas na Sala e aviso de versão nova (publicado na v250; falta o dono conferir no celular)

1. **Menus** com um desenho só em todo o app. Sala com Pessoas, Jogar e Placar; o que era da aba Rodada virou "Regras da lousa", dentro de Jogar.
2. **Janelas sem animação**: a causa era a troca de uma janela por outra com a folha aberta (a do tempo, por exemplo), que só mudava o conteúdo. Uma regra única (`sheetSwap`) e um teste (`janelas.js troca`).
3. **Versão e laboratório nos três pontinhos**: a versão no rodapé; o laboratório em janela própria, a um toque, escondido de quem não o liberou (7 toques na versão).
4. **Versão nova**: ponto nos três pontinhos e "Atualizar" ali mesmo, voltando à partida no mesmo ponto (`atualiza.js`).
5. **CSS**: conflitos conhecidos em `classes-conhecidos.txt` caíram de 298 para o que a lista diz hoje; o Super Senha não tem mais tag solta.

Falta o dono conferir no aparelho os menus, a troca de janelas e a primeira atualização pelo botão (só a partir da v251: quem está numa versão mais antiga ainda precisa fechar e abrir o app).

## 38. Todos os jogadores sempre na fila (publicado na v252; falta o dono conferir no celular e na TV)

Pedido (30/12): no Junta 5, quem saía ou não escrevia sumia da fila do alto, e na votação não dava para saber quem faltava.

1. **Causa**: a fila do Junta 5 só tinha quem escreveu naquele par, e a de cada rodada só quem escreveu alguma coisa. Com mais de 8 pessoas ainda mostrava só 7 e um “+N”. No Telão, as listas de quase todos os jogos tiravam quem perdia a conexão.
2. **Agora**: todo mundo fica, com um sinal no canto: sem conexão (cinza), não escreveu ou falta votar. Mesa cheia ganha linhas.
3. **Onde**: Junta 5 e Adedonha (celular e Telão), Segue o Fluxo e Riscão (Telão), Rabisco, Impostor e É a Sua Cara (os dois), saco preto no Telão. No Super Senha as equipes já mostravam todos.

Teste: `node tests/fila-todos.js`.

## 39. Aba Jogar sem opção solta e sem ação da lousa na partida (publicado na v253; falta o dono conferir no celular)

Pedido (31/12): as opções de tempo ficavam soltas entre o jogo atual e a lista de jogos; “Revelar agora” aparecia no Riscão e revelava a lousa livre; o botão de encerrar era translúcido.

1. **Causa**: “Revelar agora” olhava só se a sala estava escrevendo, então aparecia em sete jogos que não usam a lousa livre. Agora só a lousa livre e a escrita do Segue o Fluxo revelam, e a ação confere de novo antes de agir.
2. **Lugar**: as ações da lousa livre foram para dentro do cartão dela. Tempo e regras da lousa ganharam título e só existem onde valem. “Som e visual do tempo” fica em Ajustes › Som.
3. **Atalhos** (segurar a lousa): “Mostrar” e “Cronômetro” somem quando não servem ao jogo.
4. **Cor cheia**: Recomeçar, Encerrar sala, Excluir jogador, o X das janelas e o rodapé do Impostor e do É a Sua Cara.

Teste: `node tests/rodada.js` (REVELA, VIDRO).

## 40. Paleta de desenho nova e aviso alinhado (v257; falta o dono conferir no celular)

Pedido (31/12): aviso com o texto fora do centro; dica da ferramenta por cima dos botões; paleta mais clara e fácil, pensada para o dedo.

1. **Aviso**: centrado, acima das ferramentas, sem encostar no convite da lousa.
2. **Paleta**: cinco ferramentas com nome, variações com amostra do traço, opções no lugar da dica solta, segunda fila de cores também na lousa livre. Nenhuma ferramenta saiu.
3. **Dedo**: a paleta demora mais para voltar quando se risca perto dela, não aceita toque ao voltar, e o balde segura a tinta em forma mal fechada.

4. **Pedidos depois do primeiro teste (31/12)**: toque vira ponto redondo (olhos, pingos), com o toque sem querer à parte; borrachas e demais desenhos num conceito só; roda de cores com 50 cores prontas em todo lugar que escolhe cor livre; “Tapa frestas” liga e desliga no balde.

Teste: `node tests/estojo.js`.

## 41. Três testes que falhavam (publicado na v258; falta o dono conferir na TV)

Pedido (31/12). Só o terceiro era defeito do app:

1. **Limite de rodadas da Adedonha** (`stop-limite.js`): o app estava certo. O teste lia o título enquanto a passagem para a partida ainda cobria a tela.
2. **Caminho de cada um na Sala** (`rede.js direta`): o app estava certo. O teste procurava a etiqueta antiga; desde os menus novos o caminho fica na linha embaixo do nome.
3. **Capas na tela do código do Telão** (`tv.js pair`): a arte era mais larga que a capa e saía torta e cortada. Agora o tamanho sai da largura da capa. A sala de espera tinha o mesmo corte, e a frase da tela do código não citava o Riscão.

Teste: `node tests/tv-capas.js`.

## 42. Abertura das janelas sem travar (v262; falta o dono conferir no celular)

Queixa (31/12): a janela que abre ao tocar no próprio nome travava na subida. A v260 segurou o desfoque até a janela pousar e tirou a cascata dos ícones; o dono achou feio e esquisito (01/01) e pediu o visual de antes, liso.

1. **Causa principal**: ao tocar, o app redesenhava a lousa inteira atrás da janela e media a página três vezes antes do primeiro quadro. Não redesenha mais (`shBack`).
2. **Desfoque junto com a janela**, preso à borda de cima dela, do primeiro quadro até fechar, também no arraste. Na simulação, metade do desenho por quadro da v259.
3. **Cascata dos ícones de volta**, só nos que aparecem ao abrir.
4. Janela arrastada um pouco e solta descia até o pé da tela e subia de novo: agora volta do ponto em que o dedo largou.
5. **v262**: na gravação do dono, a subida ainda perdia quadros nos primeiros 200 ms e o fechamento não. A causa: ícones e blocos só eram pintados com a janela já andando. Agora ela é pintada antes de começar a subir, com o mesmo visual. Na simulação, de cerca de 4 quadros perdidos por abertura para 1 ou 2.
6. Falta provar no aparelho.

Teste: `node tests/janelas.js` (PESO, BORDA).

## 43. Abertura animada do app (v263 e v265; falta o dono conferir no celular)

Pedido (01/01): no lugar da logo parada seguida da tela que entra de vez, uma passagem curta e bonita. Aprovada por ele em vídeo, no app instalado e no site.

1. A logo se desmonta e cada peça vira uma parte da lousa, em cerca de um segundo e meio.
2. Quem recarrega, chega por convite, volta para uma sala ou pede movimento reduzido não espera a cena.
3. No Android a logo piscava antes da cena (gravação dele, 01/01): a nossa nascia menor e fora do lugar da logo do sistema. Agora nasce do mesmo tamanho, no mesmo lugar e com a mesma forma, e o risco chega na cor da pessoa. Publicado na v265 com o ok dele. **Falta**: conferir no celular.

Teste: `node tests/abertura.js`.

## 44. Convite da lousa vazia sem piscar (v264; falta o dono conferir no celular)

Queixa (01/01): ao voltar do desenho para o texto, o “Escreva aqui” aparecia no tom cheio e só depois ficava apagado. Acontecia também ao apagar o texto e ao fechar o Tema, em todos os estilos de letra (comum, LED e letreiro). Agora ele surge do zero e sobe até o tom de exemplo, sem nunca passar dele.

Teste: `node tests/convite.js` (OPACO, CORTE, PARADO).

## 45. Gasto à toa no resto do app (v266; falta o dono conferir no celular e na TV)

Pedido (01/01): procurar em situações parecidas a má otimização que travava as janelas. Cada cena dos oito jogos foi medida andando e parada, no celular e no Telão. Nada muda no visual.

1. **Relógio do tempo**: em quase todo jogo, um contorno vazio do tamanho da tela era limpo 60 vezes por segundo enquanto o tempo corria. Agora só quando há contorno.
2. **Telão**: os confetes do fundo faziam a TV refazer a conta da página 60 vezes por segundo, em toda cena; no Impostor e no É a Sua Cara, o fundo continuava por baixo do palco.
3. **Super Senha**: a letra das cartas era medida carta por carta ao montar a vez; agora todas juntas.
4. **Impostor e É a Sua Cara**: enfeite escondido parado.
5. **Final**: o fim simples, por baixo da cena em 3D, fica parado.
6. Os confetes do Telão quase não balançavam desde que outro efeito ganhou o mesmo nome de animação. A pedido do dono, voltaram a balançar e girar enquanto descem (`tvbsw`), sem a conta refeita da página.
7. Desfeito antes de publicar, porque o dono não quer nenhuma mudança à vista: fundo de luzes com menos pontos, ondas do Riscão e contorno do relógio a 30 quadros, ponto verde em passos. O ganho fica menor no Impostor, no É a Sua Cara e no Riscão.
8. Sem defeito: lousa livre, Sala, Tema, Jogador e Ajustes.

Teste: `node tests/peso.js`.

v267 (publicada com o ok do dono): números do painel do Telão (Margem das bordas, Tamanho de tudo) no meio do contador e botões da vitrine no Telão dentro da caixa. Teste: `node tests/tv-previa.js` (MEIO). “Encerrar sala” com 26 px de respiro (encostava no grupo Atividade, só no celular do anfitrião). Teste: `node tests/vitrine.js` (VAO).

## 46. Controles do anfitrião e pausa em todos os jogos (v271; falta o dono conferir no celular e na TV)

Pedido (02/01): levar a todos os jogos o menu que o anfitrião tinha no Impostor, com ícone em cada opção, e poder pausar a partida num imprevisto. Proposta aprovada por ele, com a transição da pausa mais ágil.

1. Um botão só, na cor de acento e no mesmo lugar em todos os jogos.
2. Ações da hora em cada jogo, tempo a mais ou a menos, chamar quem falta, corrigir pontos, última rodada e encerrar.
3. Pausa em todos os celulares e no Telão. O tempo só volta a correr depois da animação, que passou de 4 s para 2,6 s.
4. O primeiro toque não solta mais vários sons juntos.

Teste: `node tests/anfitriao.js`.
