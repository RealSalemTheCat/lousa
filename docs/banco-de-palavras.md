# Banco de palavras do Super Senha

Este documento é a passagem de bastão para montar o banco **definitivo** de palavras do modo Super Senha. Hoje `palavras.js` tem 553 palavras provisórias, todas curadas à mão (fonte `a`). A meta é chegar a **4 a 6 mil**.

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
| 0 | Animais | 8 | Roupas e acessórios |
| 1 | Comidas e bebidas | 9 | Veículos |
| 2 | Frutas e legumes | 10 | Corpo |
| 3 | Objetos da casa | 11 | Plantas |
| 4 | Lugares | 12 | Folclore e mitos |
| 5 | Profissões | 13 | Natureza |
| 6 | Música e instrumentos | 14 | Ações e brincadeiras |
| 7 | Esportes e jogos | 15 | Ferramentas |

A categoria nova entra em `SS_CATS` **e** em `SS_CSHORT` (nome curto) em `app.js`, sempre **no fim**: a ordem é o índice, e trocar a ordem muda a categoria das palavras que já existem. Também é preciso um ícone (o 4º campo de `SS_CATS` é o nome do ícone em `SS_I`).

## Critérios do dono

- **Palavras que dá para descrever ou fazer mímica.** Substantivos concretos e ações. Nada abstrato demais ("efemeridade") nem técnico demais.
- **Sem conjugação**: verbo só no infinitivo ("pular corda"), nunca "pulou", "pulando".
- **Sem plural**, a não ser quando a coisa só existe assim ("óculos", "parabéns").
- **Palavras compostas são bem-vindas** e ficam ao lado das simples: "pé" e "pé de moleque" podem conviver.
- **Sem nomes próprios de pessoas, marcas ou nomes comerciais.**
- **Sem palavrão nem conteúdo pesado**: o jogo é de festa, com crianças na mesa.
- **Dificuldade**:
  - 1 = uma criança de 8 anos conhece;
  - 2 = todo adulto conhece;
  - 3 = é conhecida, mas é rara ou difícil de explicar ("ornitorrinco", "astrolábio").
- **Sem duplicatas**: compare sem acento e sem maiúsculas. Uma palavra pertence a uma categoria só, a que for mais óbvia.
- **Equilíbrio**: cada categoria com pelo menos ~150 palavras, cerca de 40% fáceis, 40% normais e 20% difíceis.

## Fonte `d` (dicionário)

O app tem a opção "Dicionário" (fonte `dic`) para quem quer mais variedade. Ela usa as linhas com fonte `d`. Hoje não há nenhuma, então a opção não traz palavras.

Caminho sugerido:

1. Extrair candidatos de uma lista de frequência ou de um léxico do português **com licença livre**, por exemplo o vocabulário do LibreOffice/Hunspell pt-BR ou o léxico do projeto Natura/Unitex-PB.
2. Filtrar: só substantivos no singular e verbos no infinitivo, de 3 a 20 letras, sem nome próprio.
3. Classificar a categoria e a dificuldade (com IA ajuda muito) e **revisar à mão**: tudo o que ficar estranho sai.
4. Anotar a licença e a origem no cabeçalho de `palavras.js` e neste documento.

## Script

O provisório foi gerado por um script que junta listas em Python e escreve `palavras.js`. Para o definitivo, vale manter as listas em `docs/banco/*.tsv` (uma por categoria: `palavra<TAB>dificuldade<TAB>fonte`) e um `docs/banco/montar.py` que:

- valida o formato e as regras acima;
- remove duplicatas e acusa palavras repetidas em duas categorias;
- imprime a contagem por categoria e dificuldade;
- escreve `palavras.js`.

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
