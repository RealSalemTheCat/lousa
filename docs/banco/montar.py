#!/usr/bin/env python3
"""Monta o palavras.js do Super Senha a partir de docs/banco/*.tsv.

Cada .tsv é uma categoria (o número no nome do arquivo é o índice em SS_CATS):
    palavra<TAB>dificuldade<TAB>fonte[<TAB>tipo[<TAB>x]]
O tipo (s simples, c composta, e expressão) quase sempre sai sozinho (veja tipo()); a 4ª coluna só corrige exceção (vazia = sozinho).
O x na 5ª coluna marca os famosos do Brasil, memes, novelas e músicas que o Três Fases prefere (cfg.tfBr).
Linhas em branco e linhas que começam com # são ignoradas.

Uso (na raiz do repositório ou em qualquer lugar):
    python3 docs/banco/montar.py            valida, mostra as contagens e escreve palavras.js
    python3 docs/banco/montar.py --checar   só valida e mostra as contagens
    python3 docs/banco/montar.py --avisos   lista palavras terminadas em "s" para conferir plural
    python3 docs/banco/montar.py --tipos    lista as compostas e as expressões, para conferir o tipo
    python3 docs/banco/montar.py --amostra  sorteia 10 palavras de cada dificuldade por categoria
"""
import os, re, sys, random, unicodedata

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.normpath(os.path.join(AQUI, '..', '..'))
SAIDA = os.path.join(RAIZ, 'palavras.js')

# Mesma ordem de SS_CATS em app.js (a ordem é o índice).
CATS = ['animais', 'comidas', 'frutas', 'objetos', 'lugares', 'profissoes', 'musica', 'esportes',
        'roupas', 'veiculos', 'corpo', 'plantas', 'folclore', 'natureza', 'acoes', 'pessoas',
        'sentimentos', 'festas', 'midia', 'expressoes', 'escola', 'cotidiano', 'pop', 'personagens', 'famosos']
PROPRIOS = {'pop', 'personagens', 'famosos'}   # nomes próprios: maiúsculas, números e pontuação valem; nunca são expressão
NOMES = ['Animais', 'Comidas e bebidas', 'Frutas e legumes', 'Objetos', 'Lugares', 'Profissões',
         'Música e instrumentos', 'Esportes e jogos', 'Roupas e acessórios', 'Veículos', 'Corpo', 'Plantas',
         'Folclore e mitos', 'Natureza', 'Ações e brincadeiras', 'Pessoas e família',
         'Sentimentos e reações', 'Festas e ocasiões', 'Cinema, TV e internet', 'Expressões e ditados',
         'Escola e ciência', 'Dia a dia e sociedade', 'Cultura pop', 'Personagens', 'Famosos']
MINIMO = 150          # palavras por categoria
PISO = .12           # cada dificuldade tem pelo menos essa parte da categoria (a proporção da partida é escolhida no jogo)
P = "(?:[dn]')?[a-zà-öø-ÿ]+"  # palavra; aceita "d'" e "n'" no começo (pau-d'água, burros n'água)
LETRAS = re.compile(f"^{P}(?:[ -]{P})*$")
NOME = re.compile(r"^[A-Za-zÀ-ÖØ-öø-ÿćŌō0-9 .,'&/*-]+$")

# Tipos: simples = uma palavra só, com ou sem hífen ("cachorro", "beija-flor"); composta = nome de duas ou mais palavras
# separadas por espaço ("pé de moleque", "peixe grande");
# expressão = ação com complemento, frase feita ou ditado ("lavar a louça", "engolir sapo", "quem cala consente").
TIPOS = {'s': 1, 'c': 2, 'e': 3}
VERBO = re.compile(r'^[a-zà-öø-ÿ]*(?:ar|er|ir|ôr)(?:-se)?$')
# começam como verbo, mas são nomes
NOMES_AR = {'ar', 'bar', 'lar', 'mar', 'par', 'colar', 'luar', 'olhar', 'jantar', 'açúcar', 'celular', 'lugar', 'altar', 'radar',
            'andar', 'militar', 'caviar', 'colher', 'mulher', 'talher', 'poder', 'dever', 'ser', 'vir', 'elixir', 'por', 'pôster',
            'amor', 'exemplar', 'pilar', 'pomar', 'patamar', 'particular', 'auxiliar', 'escolar', 'popular', 'solar', 'titular',
            'chofer', 'líder', 'pôquer', 'hambúrguer', 'zíper', 'suéter', 'trailer', 'repórter', 'tíquete', 'néctar', 'dólar', 'éter',
            'cocker', 'timer', 'designer', 'laser', 'rover', 'calcanhar', 'pôr', 'nascer', 'after', 'easter', 'golden', 'hacker'}

def tipo(p, cid):
    if ' ' not in p: return 's'
    if cid in PROPRIOS: return 'c'
    if cid in ('expressoes', 'acoes'): return 'e'
    prim = p.split(' ')[0]
    return 'e' if VERBO.match(prim) and prim not in NOMES_AR and len(prim) > 2 else 'c'

def chave(p):
    """Duplicata = mesma grafia, sem diferença de maiúscula nem entre hífen e espaço.
    O acento conta: camelo e camelô são palavras diferentes."""
    s = unicodedata.normalize('NFC', p.lower())
    return re.sub(r'[\s-]+', ' ', s).strip()

def sem_acento(p):
    s = unicodedata.normalize('NFD', chave(p))
    return ''.join(c for c in s if unicodedata.category(c) != 'Mn')

def ler():
    erros, avisos, dados = [], [], []   # dados: (palavra, cat, dif, fonte, arquivo, linha, tipo, festa)
    for i, cid in enumerate(CATS):
        nome = f'{i:02d}-{cid}.tsv'
        cam = os.path.join(AQUI, nome)
        if not os.path.exists(cam):
            avisos.append(f'{nome}: arquivo não existe (categoria vazia)')
            continue
        with open(cam, encoding='utf-8') as f:
            for n, bruto in enumerate(f, 1):
                l = bruto.rstrip('\n').rstrip('\r')
                if not l.strip() or l.lstrip().startswith('#'):
                    continue
                p = l.split('\t')
                onde = f'{nome}:{n}'
                if len(p) not in (3, 4, 5) or len(p) == 5 and p[4].strip() != 'x':
                    erros.append(f'{onde}: esperava de 3 a 5 campos separados por TAB (o 5º é x), achei {len(p)}: {l!r}'); continue
                w, d, s = p[0], p[1].strip(), p[2].strip()
                if w != w.strip() or '  ' in w:
                    erros.append(f'{onde}: espaço sobrando em {w!r}'); continue
                if '`' in w or '${' in w or '|' in w:
                    erros.append(f'{onde}: caractere proibido em {w!r}'); continue
                if cid not in PROPRIOS and w != w.lower():
                    erros.append(f'{onde}: tem maiúscula: {w!r}'); continue
                if not (NOME if cid in PROPRIOS else LETRAS).match(w):
                    erros.append(f'{onde}: caractere que não pode: {w!r}'); continue
                if d not in ('1', '2', '3'):
                    erros.append(f'{onde}: dificuldade deve ser 1, 2 ou 3: {d!r}'); continue
                if s not in ('a', 'd'):
                    erros.append(f'{onde}: fonte deve ser a ou d: {s!r}'); continue
                t = p[3].strip() if len(p) > 3 and p[3].strip() else tipo(w, cid)
                if t not in TIPOS:
                    erros.append(f'{onde}: tipo deve ser s, c ou e: {t!r}'); continue
                dados.append((w, i, int(d), s, nome, n, t, len(p) == 5))
    return erros, avisos, dados

def deduplicar(dados):
    vistos, finais, repet, cruz = {}, [], [], []
    for item in dados:
        k = chave(item[0])
        if k in vistos:
            o = vistos[k]
            if o[1] == item[1]:
                repet.append(f'{item[4]}:{item[5]}: "{item[0]}" repete {o[4]}:{o[5]} (removida)')
            else:
                cruz.append(f'"{item[0]}" está em {o[4]}:{o[5]} e em {item[4]}:{item[5]}')
            continue
        vistos[k] = item
        finais.append(item)
    return finais, repet, cruz

def contagens(finais):
    tab = [[0, 0, 0] for _ in CATS]
    fontes = {'a': 0, 'd': 0}
    for w, c, d, s, *_ in finais:
        tab[c][d - 1] += 1
        fontes[s] += 1
    larg = max(len(n) for n in NOMES)
    print(f'\n{"#":>2}  {"Categoria":<{larg}}  {"fácil":>6} {"normal":>6} {"difícil":>7}  {"total":>5}   proporção')
    tot = [0, 0, 0]
    for i, n in enumerate(NOMES):
        f, m, d = tab[i]; t = f + m + d
        for j in range(3): tot[j] += tab[i][j]
        pr = '  '.join(f'{x / t * 100:3.0f}%' for x in tab[i]) if t else '-'
        alerta = []
        if t < MINIMO: alerta.append(f'abaixo de {MINIMO}')
        if t and min(tab[i]) / t < PISO: alerta.append(f'dificuldade com menos de {PISO:.0%}')
        print(f'{i:>2}  {n:<{larg}}  {f:>6} {m:>6} {d:>7}  {t:>5}   {pr}' + (f'   <- {", ".join(alerta)}' if alerta else ''))
    T = sum(tot)
    pr = '  '.join(f'{x / T * 100:3.0f}%' for x in tot) if T else '-'
    print(f'{"":>2}  {"Total":<{larg}}  {tot[0]:>6} {tot[1]:>6} {tot[2]:>7}  {T:>5}   {pr}')
    tp = {t: sum(1 for x in finais if x[6] == t) for t in TIPOS}
    print(f'    simples: {tp["s"]}   compostas: {tp["c"]}   expressões: {tp["e"]}')
    print(f'    marcadas (famosos do Brasil e memes): {sum(1 for x in finais if x[7])}')
    print(f'    fonte a (curada): {fontes["a"]}   fonte d (dicionário): {fontes["d"]}')

CABEC = '''/* Banco de palavras do Super Senha e do Impostor. NÃO EDITE À MÃO: gerado por docs/banco/montar.py a partir de docs/banco/*.tsv.
   Formato: uma palavra por linha, "palavra|categoria|dificuldade|fonte|tipo", com "|x" no fim das marcadas
   - categoria: índice em SS_CATS (app.js): 0 Animais, 1 Comidas e bebidas, 2 Frutas e legumes, 3 Objetos,
     4 Lugares, 5 Profissões, 6 Música e instrumentos, 7 Esportes e jogos, 8 Roupas e acessórios, 9 Veículos,
     10 Corpo, 11 Plantas, 12 Folclore e mitos, 13 Natureza, 14 Ações e brincadeiras, 15 Pessoas e família,
     16 Sentimentos e reações, 17 Festas e ocasiões, 18 Cinema, TV e internet, 19 Expressões e ditados,
     20 Escola e ciência, 21 Dia a dia e sociedade, 22 Cultura pop, 23 Personagens, 24 Famosos
   - dificuldade: 1 fácil, 2 normal, 3 difícil
   - fonte: a = banco curado do app, d = dicionário (tirada da OpenWordNet-PT e revisada)
   - tipo: 1 palavra simples, 2 palavra composta, 3 expressão
   - x: famoso do Brasil, meme, novela ou música conhecida, preferidos no Três Fases quando a mesa pede
   Contém dados da OpenWordNet-PT (github.com/own-pt/openWordnet-PT), licença CC BY 4.0, com seleção e classificação próprias.
   Total: {n} palavras. Veja docs/banco-de-palavras.md */
'''

def escrever(finais):
    corpo = '\n'.join(f'{w}|{c}|{d}|{s}|{TIPOS[t]}{"|x" if x else ""}' for w, c, d, s, _, _, t, x in sorted(finais, key=lambda x: (x[1], x[2])))
    with open(SAIDA, 'w', encoding='utf-8', newline='\n') as f:
        f.write(CABEC.format(n=len(finais)))
        f.write('window.SS_BANK = {w:`' + corpo + '`};\n')
    print(f'\nescrito: {os.path.relpath(SAIDA, RAIZ)} ({len(finais)} palavras, {os.path.getsize(SAIDA) // 1024} KB)')

def main():
    args = set(sys.argv[1:])
    erros, avisos, dados = ler()
    finais, repet, cruz = deduplicar(dados)
    for a in avisos: print('aviso:', a)
    for r in repet: print('repetida:', r)
    for c in cruz: print('EM DUAS CATEGORIAS:', c)
    for e in erros: print('ERRO:', e)
    contagens(finais)
    if '--avisos' in args:
        grupos = {}
        for w, c, *_ in finais: grupos.setdefault(sem_acento(w), []).append(f'{w} ({c})')
        par = [' / '.join(g) for g in grupos.values() if len(g) > 1]
        print(f'\ndiferem só no acento ({len(par)}), confira se não é a mesma palavra escrita de dois jeitos:\n' + '; '.join(par))
        sus = [w for w, *_ in finais if w.endswith('s')]
        print(f'\nterminadas em "s" ({len(sus)}), confira se não é plural:\n' + ', '.join(sus))
    if '--amostra' in args:
        rnd = random.Random(7)
        for i, n in enumerate(NOMES):
            print(f'\n{n}')
            for d in (1, 2, 3):
                ws = [w for w, c, dd, *_ in finais if c == i and dd == d]
                print(f'  {d}: ' + ', '.join(rnd.sample(ws, min(10, len(ws)))))
    if '--tipos' in args:
        for t, n in (('c', 'compostas'), ('e', 'expressões')):
            print(f'\n{n}: ' + ', '.join(w for w, *_, tt, _x in finais if tt == t))
    if erros or cruz:
        print(f'\n{len(erros)} erro(s), {len(cruz)} palavra(s) em duas categorias: palavras.js NÃO foi escrito.')
        sys.exit(1)
    if not args & {'--checar', '--avisos', '--amostra', '--tipos'}:
        escrever(finais)

if __name__ == '__main__':
    main()
