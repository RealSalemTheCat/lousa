# Plano de trabalho

Lista do que falta, por frente. Cada conversa nova pega um item, faz, testa e risca aqui no mesmo commit.
Ordem sugerida: de cima para baixo (primeiro o que quebra a partida, depois o polimento).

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

## 2. Conexões: teclado não ajusta a escrita "um par por vez" e "em cartas"

Reproduzido com `node tests/teclado.js` (teclado de mentira de 330 px): com o teclado aberto a tela do modo
encolhe e a classe `.kbo` esconde a lista dos 10 pares (`.cxmini`, `.cxck`, `.cxwf`), mas o cartão fica no
alto e sobram ~110 px vazios entre a caixa de texto e o teclado. O teste falha com ESPACO até corrigir.

Passos: com `.kbo`, o cartão desce até encostar no teclado ou os conceitos crescem para ocupar o espaço
(decidir com mockup). Conferir em 360×740 e 412×915, deitado não se aplica. Depois pôr `teclado.js` no
`run-all.sh`.

## 3. Tela preta depois de abrir a Sala no meio do Conexões

Relato: no meio de uma partida do Conexões, abrir a Sala (para recomeçar e mudar as regras), trocar de aba e
fechar deixou a tela toda preta.

Não reproduzido no simulador: como anfitrião, na escrita (um par por vez e em cartas), trocando todas as abas,
recomeçando pela confirmação e fechando, com e sem teclado aberto (`tests/teclado.js` confere isso como SALA).

Falta saber: em que fase estava (sorteio, escrita, revelação), se era anfitrião, se o teclado estava aberto,
se a TV estava ligada, e um print. Suspeitas: `body.covered` sem a tela do modo por cima; altura da tela do
modo presa num valor do teclado (`fitVVNow` só ajusta `#app` quando o modo está fechado).

## 4. Adedonha com o mesmo polimento do Conexões

O Conexões tem palco próprio com carta, carimbos, match em leque, voo para a lista e trocas por morph.
A Adedonha tem momentos mais secos. Passos:
1. Gravar tiras de quadros de cada momento da Adedonha (sorteio, escrita, STOP, votação, placar, fim) e do
   equivalente no Conexões, lado a lado.
2. Listar o que falta em cada momento (entrada com mola, morph entre fases, impacto do resultado, fim de rodada).
3. Mockup com as propostas para o dono escolher, depois implementar.
4. Mesmo exercício depois para Segue o Fluxo e Rabisco.

## 5. Pendências antigas

- Super Senha: formato "todas as duplas juntas", fonte "Dicionário", e no placar "Com equipes / Sem equipes",
  "Vezes anteriores" e "Correções desta partida".
- Telão: sincronia do sorteio e do STOP da Adedonha pelo relógio do anfitrião (como o Conexões, v116).
- Chromecast: confirmar no aparelho que o botão Transmitir acha a TV.
