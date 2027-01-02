#!/usr/bin/env bash
# Roda a bateria inteira e diz o que falhou. Uso: tests/run-all.sh   (≈ 30 min)
# Precisa de Node e Playwright com Chromium (require('playwright') funcionando).
cd "$(dirname "$0")"
fail=0
# GRADE=1 (só nas partidas e no Telão): falha se uma grade fica mais larga que a caixa (armadilha 12)
# o código de saída que vale é o do teste, não o do grep (pipefail). LIM= segundos para os testes longos
run(){ local out; out=$(set -o pipefail; timeout ${LIM:-300} node "$@" 2>&1 | grep -v -i "websocket\|agent-proxy\|readme\|connect_rejected\|host that\|allowed")
  local code=$?
  if [ "$code" != 0 ] || echo "$out" | grep -qE 'errs \[[^]]|bad \[[^]]|com problema: \[[^]]|^H \[[^]]|T \[[^]]|^  GRADE '; then echo "FALHOU  $*"; echo "$out" | tail -5; fail=1; else echo "ok      $*"; fi; }
# sobra de junção (=======) no CSS derruba a regra seguinte sem dar erro nenhum: foi o que quebrou a final na v188
if grep -nE '^(<{7}|={7}|>{7})' ../*.css ../*.js ../*.html; then echo 'FALHOU  sobra de junção'; fail=1; fi
GRADE=1 run smoke-con.js
GRADE=1 run smoke-stop.js
GRADE=1 run smoke-fluxo.js
GRADE=1 run smoke-rs.js
GRADE=1 run smoke-senha.js nt
GRADE=1 run smoke-senha.js lr
LIM=900 run classes.js
for m in base stop fluxo con rabisco senha impostor cara traco; do LIM=900 run quadros.js $m; done
run palavras-partidas.js
LIM=1200 run apertado.js
run ss-adversario.js
run ss-sorte.js 60
for m in stop con fluxo rabisco impostor cara traco; do LIM=600 run sorte.js $m 12; done
LIM=900 run anfitriao.js
CEL=320x568 SCH=light run anfitriao.js stop,con,fluxo,rabisco,senha,impostor,cara,traco
CEL=740x360 run anfitriao.js senha,cara,stop
run ss-fim.js
run ss-cartas.js
run ss-tempo-fim.js
run ss-contesta.js
run ss-tempo.js
run ss-ja-existe.js
CEL=320x568 run ss-ja-existe.js
run ss-saco.js
CEL=360x640 run ss-saco.js
run ss-guardadas.js
CEL=360x640 run ss-guardadas.js
run ss-repetida.js
run ja-sairam.js
CEL=320x568 run ja-sairam.js
run ss-mesa.js
run ss-fases.js
run ss-banco.js
run proporcao.js
SCH=light CEL=412x839 run proporcao.js faixas
CEL=320x568 run ss-banco.js
run impostor.js
run impostor.js lugar
SCH=light CELS=360x640,820x1180 MESAS=6,14 run impostor.js lugar
run cara.js
LIM=600 run traco.js
run traco-regras.js
run riscao-onda.js
CEL=412x839 SCH=light TV=800x1280 run riscao-onda.js
LIM=300 run riscao-pontos.js
N=14 CEL=320x568 SCH=light TV=800x1280 LIM=300 run riscao-pontos.js
LIM=300 run pronto-preso.js
run estojo.js
run convite.js
LIM=300 run riscao-entrada.js
run riscao-mesa.js
CEL=360x560 SCH=light N=14 run riscao-mesa.js
run riscao-papel.js
run riscao-equilibrio.js
run riscao-folha.js
CEL=320x568 SCH=light run riscao-folha.js
run riscao-adivinha.js
CEL=320x568 SCH=light TV=800x1280 run riscao-adivinha.js
LIM=400 run icone-escuro.js
run stop-votos.js 5
CEL=360x640 run stop-votos.js 11
CEL=360x640 IG=4 run stop-votos.js 6
CEL=320x568 IG=10 run stop-votos.js 12
run stop-revoto.js 5
run stop-juntar.js 5
run stop-limite.js
run andamento.js
N=14 CEL=320x568 SCH=light TV=800x1280 run andamento.js
CEL=320x568 SCH=light run stop-revoto.js 11
run con-revoto.js 5
run selo-voto.js 6
CEL=320x568 SCH=light run con-revoto.js 10
run juntar.js
run pegar.js
N=16 CEL=320x568 SCH=light run pegar.js
run pegar-tv.js
LIM=600 run fila-todos.js
MESAS=8,16 CEL=320x568 TV=800x1280 LIM=600 run fila-todos.js
run filas.js con
run filas.js stop
run tv-fluxo-anim.js flow
run atualiza.js
run abertura.js
CEL=360x640 run abertura.js
run teclado.js
CEL=360x740 run teclado.js
CEL=412x915 run teclado.js
CEL=360x640 run teclado.js
CEL=320x568 run teclado.js
for e in jogo pavio; do ESTILO=$e run tempo.js; done
CEL=360x640 SCH=dark ESTILO=contorno run tempo.js
run relogios.js
CEL=360x560 SCH=light ESTILO=contorno TV=800x1280 run relogios.js
run minuto.js
CEL=360x640 SCH=light run minuto.js
LIM=600 run iphone.js
run iphone-desce.js
run picker.js
run peso.js
run vitrine.js
for j in stop fluxo con rabisco senha impostor cara traco; do LIM=900 run lab.js $j; done
run tv-vitrine.js
N=16 CEL=360x640 run lab.js stop
TELAO=1 N=16 CENA=adsame,adok,match run lab.js all
LIM=600 run final-passagem.js
LIM=600 NIVEL=0 CEL=360x640 SCH=light TV=800x1280 run final-passagem.js stopU,fluxo,conL,imL,caL,tcL
LIM=600 run final.js
CEL=320x568 SCH=light NIVEL=0 run final.js
N=16 CEL=360x640 TV=800x1280 LIM=600 run final.js final
run como-joga.js normal,saco,cego,prenda
for j in cara impostor senha fluxo traco stop con rabisco; do JOGO=$j run como-joga.js sem; done
JOGO=stop run como-joga.js normal,zera
JOGO=stop CEL=320x568 SCH=light TV=800x1280 run como-joga.js bonus,igual
JOGO=con run como-joga.js normal,cartas
JOGO=con CEL=320x568 SCH=light TV=800x1280 run como-joga.js mao,um
JOGO=rabisco run como-joga.js normal,saco
JOGO=rabisco N=4 CEL=320x568 SCH=light TV=800x1280 run como-joga.js carta,amigo
JOGO=fluxo run como-joga.js normal,vira
JOGO=fluxo CEL=320x568 SCH=light TV=800x1280 run como-joga.js cada,direto
CEL=320x568 SCH=light TV=800x1280 run como-joga.js um,aponta,saco
JOGO=traco run como-joga.js normal,um,segredo
JOGO=traco CEL=320x568 SCH=light TV=800x1280 run como-joga.js roleta,surpresa
JOGO=impostor run como-joga.js normal,nota,fixa,prenda,pego
JOGO=impostor CEL=320x568 SCH=light TV=800x1280 run como-joga.js saco,escrita
JOGO=senha run como-joga.js normal,tv,rajada
JOGO=senha CEL=320x568 SCH=light TV=800x1280 run como-joga.js saco,solo,tv,inclina
run preparacao.js
CEL=320x568 SCH=light run preparacao.js
LIM=900 run janelas.js
CEL=320x568 SCH=light LIM=900 run janelas.js
CEL=1280x800 PANES=center LIM=900 run janelas.js
run resumo.js
CEL=1280x800 PANES=center run resumo.js
run ajustes.js
run entrada.js
run rodada.js
run descricoes.js
CEL=320x568 SCH=light run descricoes.js
run predefinicoes.js
CEL=320x568 SCH=light run predefinicoes.js
run nomes.js
run tv-leve.js
run tv-som.js
run tv-som-so.js
for j in stop fluxo con rabisco senha impostor cara traco; do LIM=1500 run tv-som-so.js $j; done
run tv-stop-hora.js
LIM=600 run tv-impostor-som.js
run tv-listas.js
W=1920 HT=1080 run tv-listas.js
run tv-antigo.js
run tv-previa.js
CEL=320x568 SCH=light TV=800x1280 run tv-previa.js
for j in stop fluxo con rabisco impostor cara traco; do LIM=900 run camadas.js $j; done
CEL=360x640 N=12 run camadas.js stop
run anim-match.js enc 8 8
run anim-match.js fan 8 8
run con-pontos.js
run con-repetida.js
run transitions.js
run layers.js
GRADE=1 run tv.js all
run tv-sizes.js
TELAS=1845x955 MESAS=5 FOTOS=0 PAR=1 run tv-zonas.js
run tv-cheia.js
run tv-capas.js
run tv-junta.js
TELAS=1024x768,1920x1080 MESAS=5,11 run tv-junta.js
N=14 CENA=adsum,flbreak,sum,rssum run tv-antes.js all
run tv-sync.js
run tv-perde.js
run tv-anima.js
run tv-cinco.js
run tv-perde.js cara
run tv-espera.js
PREVIA=1 run tv-espera.js
CENA=adsum,stopend,flbreak,flend,sum,end,rssum,rsend run tv-antes.js all
run tv-baloes.js
run tv-frase.js
for c in teste direta convidado ponte queda servidor dorme mesa versoes lenta malha volta telao; do run rede.js $c; done
for c in gelo recarrega sumiu janelas; do LIM=900 run volta.js $c; done
exit $fail
