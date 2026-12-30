# Banco de palavras do Super Senha e do Impostor

Banco de palavras dos modos Super Senha e Impostor. As listas ficam em `docs/banco/*.tsv` e o `palavras.js` é **gerado** por `docs/banco/montar.py` (não edite o `palavras.js` à mão). Hoje são 15.718: cerca de 13.070 curadas (fonte `a`) e 2.650 tiradas da OpenWordNet-PT e revisadas (fonte `d`). Por tipo: 7.390 simples, 6.709 compostas e 1.619 expressões. 1.321 têm a marca de famosos e memes (`x`).

## Onde fica e como o app lê

- Arquivo: `palavras.js`, na raiz. Ele só é baixado quando o modo abre (`ssBank()` em `app.js`). Está na lista do service worker (`sw.js`), então funciona sem internet.
- Formato: `window.SS_BANK = {w:` seguido de uma crase, uma palavra por linha e outra crase no fim (`` `...` ``), depois `}`. Cada linha é:

```
palavra|categoria|dificuldade|fonte|tipo
palavra|categoria|dificuldade|fonte|tipo|x
```

| Campo | Valores |
|---|---|
| palavra | como aparece na carta: minúscula, com acento, pode ter espaço (`guarda-chuva`, `fio dental`); nas categorias 22 a 24, nome próprio com maiúscula |
| categoria | índice em `SS_CATS` (abaixo) |
| dificuldade | `1` fácil, `2` normal, `3` difícil |
| fonte | `a` = curada à mão; `d` = existe na OpenWordNet-PT e entrou por ela (opção "Dicionário") |
| tipo | `1` simples (`cachorro`), `2` composta (`pé de moleque`, `guarda-chuva`), `3` expressão (`lavar a louça`, `engolir sapo`, `quem cala consente`) |
| x | só nas marcadas: famosos, memes e internet, que saem mais com “Mais famosos e memes” ligado (Três Fases) |

- Linhas com menos de 3 campos ou palavra vazia são ignoradas.
- **Não use crase (`` ` ``) nem `${` em palavra nenhuma**: quebram o arquivo.
- Ao publicar um banco novo, suba a versão do app nos 3 lugares de sempre (veja `CLAUDE.md`). `SS_VER` em `app.js` também vai junto: é a versão no `palavras.js?v=`.

## Categorias (índice → nome)

| # | Categoria | # | Categoria |
|---|---|---|---|
| 0 | Animais | 10 | Corpo |
| 1 | Comidas e bebidas | 11 | Plantas |
| 2 | Frutas e legumes | 12 | Folclore e mitos |
| 3 | Objetos (casa e ferramentas, juntas desde a v134) | 13 | Natureza |
| 4 | Lugares | 14 | Ações e brincadeiras |
| 5 | Profissões | 15 | Pessoas e família (até a v133 era Ferramentas) |
| 6 | Música e instrumentos | 16 | Sentimentos e reações (até a v169, "Sentimentos e expressões") |
| 7 | Esportes e jogos | 17 | Festas e ocasiões |
| 8 | Roupas e acessórios | 18 | Cinema, TV e internet |
| 9 | Veículos | 19 | Expressões e ditados |
| | | 20 | Escola e ciência |
| 22 | Cultura pop | 21 | Dia a dia e sociedade |
| 23 | Personagens | 24 | Famosos |

A categoria nova entra em `SS_CATS` **e** em `SS_CSHORT` (nome curto) em `app.js`, sempre **no fim**: a ordem é o índice, e trocar a ordem muda a categoria das palavras que já existem. Também é preciso um ícone (o 4º campo de `SS_CATS` é o nome do ícone em `SS_I`).

## Critérios do dono

- **Palavras que dá para descrever ou fazer mímica.** Substantivos concretos e ações. Nada abstrato demais ("efemeridade") nem técnico demais.
- **Sem conjugação**: verbo só no infinitivo ("pular corda"), nunca "pulou", "pulando".
- **Sem plural**, a não ser quando a coisa só existe assim ("óculos", "parabéns").
- **Palavras compostas são bem-vindas** e ficam ao lado das simples: "pé" e "pé de moleque" podem conviver.
- **Nomes próprios só nas categorias 22, 23 e 24** (pedido do dono, dez/2026): veja a seção abaixo. Nas outras, sem nomes próprios de pessoas, marcas ou nomes comerciais. Exceção aprovada: "jet ski", porque é como as pessoas falam ("moto aquática" também fica).
- **Público adulto**: o jogo é jogado principalmente por maiores de 18 anos. Bebida alcoólica e palavras do dia a dia adulto entram; nada de palavrão.
- **Dificuldade**:
  - pelo quão **comum** a palavra é entre adultos (não pelo que uma criança conhece);
  - 1 = muito comum, aparece no dia a dia;
  - 2 = todo adulto conhece, mas é menos frequente;
  - 3 = é conhecida, mas é rara ou difícil de explicar ("ornitorrinco", "astrolábio").
- **Sem duplicatas**: mesma grafia, sem diferença de maiúscula nem entre hífen e espaço. **O acento conta**: "camelo" e "camelô", "maçã" e "maca" são palavras diferentes e ficam as duas. Uma palavra pertence a uma categoria só, a que for mais óbvia.
- **Dificuldade** (revista senha a senha em dez/2026, depois de a mesa reclamar de difíceis marcadas como normais): **fácil** = uma criança de 8 anos conhece e descreve; **normal** = qualquer adulto conhece e usa no dia a dia; **difícil** = pouco habitual, de um assunto só (bicho, planta ou ferramenta que nem todos conhecem, termo técnico, regional ou antigo) ou abstrata demais para dar dica. Na dúvida entre normal e difícil, difícil.
- **Equilíbrio**: cada categoria com pelo menos ~150 palavras e nenhuma dificuldade com menos de 12% dela.

## Cultura pop, Personagens e Famosos

- **Cultura pop**: obras e modas (filmes, séries, novelas, programas, músicas, bandas, videogames, redes sociais). **Personagens**: só gente inventada. **Famosos**: só gente de verdade, de hoje ou da história.
- **Escrita** com maiúsculas, números e pontuação (`PROPRIOS` no `montar.py`); com espaço, o tipo é sempre composta, mesmo quando o título começa com verbo.
- **Título** como ficou conhecido no Brasil. Um nome por pessoa ou obra; nome que já existe em outra categoria (`Pantera Negra`, `Avatar`) fica só lá.
- **Dificuldade** nos Famosos e na Cultura pop: fácil = quase todo adulto brasileiro conhece; normal = a maioria reconhece; difícil = de um assunto ou de uma época só. Nos **Personagens**, fácil é só o que uma criança pode conhecer, porque eles entram em "Para crianças".
- **Ficam de fora** políticos em atividade e gente conhecida por crime ou acusação grave: o jogo é para rir, não para brigar.
- O Rabisco Sem Fio tem lista própria (`RS_POP` em `app.js`), só com o que dá para desenhar.

## Tipo (simples, composta, expressão)

Na partida, `cfg.tipo` guarda os tipos ligados pelo nome (`['s', 'c', 'e']`, nomes em `SS_TIPO`); sem o ajuste, valem os três. O `montar.py` decide o tipo sozinho (`tipo()`): uma palavra só, com ou sem hífen = simples (`beija-flor`); nome com espaço = composta (`peixe grande`); ação com complemento, e tudo o que tem espaço em "Ações" e em "Expressões e ditados" = expressão. Quando ele erra (`frio na barriga` é expressão, embora pareça composta), a 4ª coluna do `.tsv` corrige: `s`, `c` ou `e`. `--tipos` lista tudo para conferir.

## Fontes e licenças

| Fonte | Como foi usada | Licença |
|---|---|---|
| OpenWordNet-PT (`github.com/own-pt/openWordnet-PT`) | palavras e nomes compostos, escolhidos um a um; os 2.648 com fonte `d` | CC BY 4.0 (LICENSE do projeto): exige o crédito, que está no cabeçalho do `palavras.js` |
| FrequencyWords pt-BR (`github.com/hermitdave/FrequencyWords`) | só como régua do que é comum; nada dela está no banco | CC BY-SA 4.0 para os dados (README) |
| Escrita própria | o resto das palavras, as compostas e todas as expressões e ditados | do app |

Fontes de expressões que ficaram de fora: corpus PARSEME em português (CC BY-NC-SA, proíbe uso comercial), Speak Like a Brazilian (CC BY-NC-ND, proíbe uso comercial e adaptação) e NCTTI (compostos, sem licença declarada). O Wikcionário (CC BY-SA) não foi usado: obrigaria a lista inteira a ter a mesma licença.

## Script (`docs/banco/montar.py`)

Uma lista por categoria: `docs/banco/NN-id.tsv` (o número é o índice em `SS_CATS`), uma linha por palavra: `palavra<TAB>dificuldade<TAB>fonte`, com o tipo numa 4ª coluna só quando precisa corrigir e `x` na 5ª (a 4ª pode ficar vazia) para marcar famosos e memes. Marque só o que uma mesa de adultos brasileiros reconhece e consegue imitar; sem políticos em atividade nem gente conhecida por crime. Linhas com `#` são comentário.

```
python3 docs/banco/montar.py            valida, mostra as contagens e escreve palavras.js
python3 docs/banco/montar.py --checar   só valida e mostra as contagens
python3 docs/banco/montar.py --avisos   lista as que terminam em "s" (plural?) e as que diferem só no acento
python3 docs/banco/montar.py --tipos    lista as compostas e as expressões
python3 docs/banco/montar.py --amostra  10 palavras de cada dificuldade por categoria
```

Ele recusa escrever o `palavras.js` se houver erro de formato ou palavra em duas categorias, e avisa categoria com menos de 150 palavras ou dificuldade com menos de 12%. Categoria nova: crie o `.tsv` com o próximo número e acrescente o id e o nome em `CATS`/`NOMES` no script, além de `SS_CATS`/`SS_CSHORT` em `app.js`.

## Como testar

- `node tests/ss-banco.js` confere tipos, categorias, banidas, regra guardada e se os ditados mais compridos cabem na carta.
- `node tests/smoke-senha.js nt` joga uma partida inteira com bots usando o banco.
- No app: Super Senha → Ajustes → Palavras. O contador mostra quantas cartas entram com o filtro atual.

