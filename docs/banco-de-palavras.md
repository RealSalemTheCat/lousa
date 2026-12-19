# Banco de palavras do Super Senha

Banco de palavras do modo Super Senha. As listas ficam em `docs/banco/*.tsv` e o `palavras.js` é **gerado** por `docs/banco/montar.py` (não edite o `palavras.js` à mão). Hoje são cerca de 5.700 palavras curadas (fonte `a`); a meta era de 4 a 6 mil.

## Onde fica e como o app lê

- Arquivo: `palavras.js`, na raiz. Ele só é baixado quando o modo abre (`ssBank()` em `app.js`). Está na lista do service worker (`sw.js`), então funciona sem internet.
- Formato: `window.SS_BANK = {w:` seguido de uma crase, uma palavra por linha e outra crase no fim (`` `...` ``), depois `}`. Cada linha é:

```
palavra|categoria|dificuldade|fonte
```

| Campo | Valores |
|---|---|
| palavra | como aparece na carta: minúscula, com acento, pode ter espaço (`guarda-chuva`, `fio dental`) |
| categoria | índice em `SS_CATS` (abaixo) |
| dificuldade | `1` fácil, `2` normal, `3` difícil |
| fonte | `a` = curada à mão; `d` = veio do dicionário (extração automática, depois revisada) |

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
| 6 | Música e instrumentos | 16 | Sentimentos e expressões |
| 7 | Esportes e jogos | 17 | Festas e ocasiões |
| 8 | Roupas e acessórios | 18 | Cinema, TV e internet |
| 9 | Veículos | | |

A categoria nova entra em `SS_CATS` **e** em `SS_CSHORT` (nome curto) em `app.js`, sempre **no fim**: a ordem é o índice, e trocar a ordem muda a categoria das palavras que já existem. Também é preciso um ícone (o 4º campo de `SS_CATS` é o nome do ícone em `SS_I`).

## Critérios do dono

- **Palavras que dá para descrever ou fazer mímica.** Substantivos concretos e ações. Nada abstrato demais ("efemeridade") nem técnico demais.
- **Sem conjugação**: verbo só no infinitivo ("pular corda"), nunca "pulou", "pulando".
- **Sem plural**, a não ser quando a coisa só existe assim ("óculos", "parabéns").
- **Palavras compostas são bem-vindas** e ficam ao lado das simples: "pé" e "pé de moleque" podem conviver.
- **Sem nomes próprios de pessoas, marcas ou nomes comerciais.** Exceção aprovada: "jet ski", porque é como as pessoas falam ("moto aquática" também fica).
- **Público adulto**: o jogo é jogado principalmente por maiores de 18 anos. Bebida alcoólica e palavras do dia a dia adulto entram; nada de palavrão.
- **Dificuldade**:
  - pelo quão **comum** a palavra é entre adultos (não pelo que uma criança conhece);
  - 1 = muito comum, aparece no dia a dia;
  - 2 = todo adulto conhece, mas é menos frequente;
  - 3 = é conhecida, mas é rara ou difícil de explicar ("ornitorrinco", "astrolábio").
- **Sem duplicatas**: mesma grafia, sem diferença de maiúscula nem entre hífen e espaço. **O acento conta**: "camelo" e "camelô", "maçã" e "maca" são palavras diferentes e ficam as duas. Uma palavra pertence a uma categoria só, a que for mais óbvia.
- **Equilíbrio**: cada categoria com pelo menos ~150 palavras, cerca de 40% fáceis, 40% normais e 20% difíceis.

## Fonte `d` (dicionário): fontes escolhidas, ainda não implementado

Ela alimenta a opção "Dicionário" (fonte `dic`). Hoje não há linhas `d`, então a opção não traz palavras. Fontes escolhidas:

| Fonte | Para quê | Licença |
|---|---|---|
| OpenWordNet-PT (`github.com/own-pt/openWordnet-PT`) | substantivos e verbos com a hierarquia de sentidos (animal, alimento, ferramenta…), que sugere a categoria | CC BY 4.0 (conferida no LICENSE do projeto) |
| Lista de frequência pt-BR do FrequencyWords (`github.com/hermitdave/FrequencyWords`, legendas do OpenSubtitles) | quão comum é a palavra, para a dificuldade e para cortar as raras demais | CC BY-SA 4.0 para os dados (conferida no README); só é usada como régua, não vai para o `palavras.js` |

Caminho:

1. Tirar do OpenWordNet-PT os lemas (singular, infinitivo) dos ramos que casam com cada categoria, de 3 a 20 letras, sem nome próprio.
2. Descartar o que já está nas listas `a` e o que é raro demais pela frequência.
3. Dar a dificuldade pela posição na lista de frequência (dentro da categoria: 40% mais comuns = 1, 40% seguintes = 2, resto = 3).
4. Revisar à mão: o que ficar estranho sai. As linhas entram nos mesmos `.tsv` com fonte `d`.
5. Anotar a atribuição no cabeçalho do `palavras.js` ("contém dados do OpenWordNet-PT, CC BY 4.0").

## Script (`docs/banco/montar.py`)

Uma lista por categoria: `docs/banco/NN-id.tsv` (o número é o índice em `SS_CATS`), uma linha por palavra: `palavra<TAB>dificuldade<TAB>fonte`. Linhas com `#` são comentário.

```
python3 docs/banco/montar.py            valida, mostra as contagens e escreve palavras.js
python3 docs/banco/montar.py --checar   só valida e mostra as contagens
python3 docs/banco/montar.py --avisos   lista as que terminam em "s" (plural?) e as que diferem só no acento
python3 docs/banco/montar.py --amostra  10 palavras de cada dificuldade por categoria
```

Ele recusa escrever o `palavras.js` se houver erro de formato ou palavra em duas categorias, e avisa categoria com menos de 150 palavras ou longe de 40/40/20. Categoria nova: crie o `.tsv` com o próximo número e acrescente o id e o nome em `CATS`/`NOMES` no script, além de `SS_CATS`/`SS_CSHORT` em `app.js`.

## Como testar

- `node tests/smoke-senha.js nt` joga uma partida inteira com bots usando o banco.
- No app: Super Senha → Ajustes → Palavras. O contador mostra quantas cartas entram com o filtro atual.

---

## Prompt pronto para o chat do banco de palavras

Copie e cole num chat novo, com o repositório `lousa` aberto:

> Vamos montar o banco definitivo de palavras do modo **Super Senha** do app Lousa. Leia primeiro `CLAUDE.md` e `docs/banco-de-palavras.md`: lá estão o formato de `palavras.js`, as 16 categorias com os índices, a escala de dificuldade e os meus critérios.
>
> O que eu quero:
> 1. Montar a estrutura `docs/banco/` (um `.tsv` por categoria) e o `docs/banco/montar.py`, que valida, tira duplicatas, mostra as contagens e gera `palavras.js`. Comece migrando as 553 palavras atuais para os `.tsv`.
> 2. Ampliar para **4 a 6 mil palavras** de fonte `a` (curadas), equilibradas por categoria e dificuldade, em português do Brasil, sem conjugação, sem plural, com compostas ao lado das simples, sem nomes próprios nem comerciais.
> 3. Propor (sem implementar ainda) de onde tirar a fonte `d` (dicionário), com a licença de cada opção.
> 4. Para cada categoria, me mostre uma amostra de 30 palavras (10 de cada dificuldade) antes de fechar, para eu aprovar o tom.
> 5. Ao terminar: suba a versão do app nos 3 lugares e em `SS_VER`, rode `node tests/smoke-senha.js nt`, faça o commit na branch indicada e me diga as contagens finais por categoria e dificuldade.
>
> Não mexa em nada do modo além de `palavras.js`, `SS_CATS`/`SS_CSHORT` (só se eu aprovar categoria nova) e da versão.
