# Catalogador de palavras do modo Na Testa (protótipo).
# Uso: python3 tools/catalogar-palavras.py <pasta com openWordnet-PT e pt-br> <saida.json>
# Fontes: github.com/own-pt/openWordnet-PT (CC BY 4.0) e github.com/fserb/pt-br (MIT).
# Categoria: árvore de significados do OpenWordnet-PT. Dificuldade: frequência (ICF) do pt-br.
# Cada palavra descartada recebe um motivo, impresso no fim, para a revisão.
import json,glob,sys,unicodedata,collections,re
SRC=sys.argv[1];OUT=sys.argv[2]
WN=SRC+'/openWordnet-PT/dump';PB=SRC+'/pt-br'
syn={};par=collections.defaultdict(list);senses=collections.defaultdict(list)
for f in sorted(glob.glob(WN+'/wn-*.jsonl')):
  for l in open(f):
    s=json.loads(l)['_source'];k=s['doc_id'];syn[k]=s
    for w in s.get('word_pt',[]): senses[w.replace('_',' ').strip().lower()].append(k)
    if k.endswith('-n'):
      for h in s.get('wn30_en_hyponymOf',[])+s.get('wn30_en_instanceOf',[]): par[k].append(h['target_synset'])
find=lambda en:{k for k,s in syn.items() if k.endswith('-n') and en in s.get('word_en',[])}
CATS={'Animais':['animal'],'Comidas':['dish','baked_goods','dessert','beverage','cheese','sandwich'],
 'Frutas e legumes':['edible_fruit','vegetable'],'Profissões':['professional','skilled_worker','worker'],
 'Instrumentos musicais':['musical_instrument'],'Veículos':['motor_vehicle','aircraft','boat','ship','bicycle','train'],
 'Casa e objetos':['furniture','kitchen_utensil','home_appliance','tool','toiletry'],
 'Roupas':['garment','footwear','headdress'],'Esportes':['sport'],'Lugares':['building','geological_formation'],
 'Corpo':['external_body_part'],'Plantas':['flower','tree']}
root={c:set().union(*(find(e) for e in es)) for c,es in CATS.items()}
BAN=find('person')|find('hominid')
MIL=find('military_personnel')   # pessoas não são "animais"; patentes não são profissão de jogo
memo={}
def anc(k,d=0):
  if k in memo: return memo[k]
  r={k}
  if d<40:
    for p in par.get(k,[]): r|=anc(p,d+1)
  memo[k]=r;return r
def dist(k,R):            # distância até a raiz da categoria
  fr={k};d=0
  while fr and d<40:
    if fr&R: return d
    fr={p for x in fr for p in par.get(x,[])};d+=1
  return 99
icf={}
for l in open(PB+'/icf'):
  w,_,v=l.rstrip().partition(',')
  try: icf[w]=float(v)
  except: pass
conj=set(open(PB+'/conjugações').read().split())
neg=set(open(PB+'/listas/negativas').read().split())
nrm=lambda w:''.join(c for c in unicodedata.normalize('NFD',w.lower()) if unicodedata.category(c)!='Mn')
def score(w):
  ps=[p for p in re.split(r'[ \-]',w.lower()) if len(p)>2]; v=[icf.get(p) for p in ps]
  if not v or None in v: return None
  return max(v)+0.8*(len(v)-1)
cand=[];why=collections.Counter();ex=collections.defaultdict(list)
def out(r,w):
  why[r]+=1
  if len(ex[r])<14: ex[r].append(w)
for k,s in syn.items():
  if not k.endswith('-n'): continue
  a=anc(k)
  cat=next((c for c,R in root.items() if a&R),None)
  if not cat: continue
  for w0 in s.get('word_pt',[]):
    w=w0.replace('_',' ').strip(); lw=w.lower()
    if not w or w[0].isupper(): continue
    if a&BAN and cat!='Profissões': out('pessoa fora de Profissões',w);continue
    if a&MIL: out('patente militar',w);continue
    if dist(k,root[cat])<=1 and len(syn.get(k,{}).get('wn30_en_hypernymOf',[]))>=6: out('genérico demais',w);continue
    if len(w)>20 or w.count(' ')>1: out('expressão longa',w);continue
    sc=score(w)
    if sc is None: out('sem frequência (rara ou grafia estranha)',w);continue
    if sc>16.4: out('rara demais',w);continue
    if lw in neg and cat!='Animais': out('lista de palavrões',w);continue
    oth=[x for x in senses[lw] if x!=k and not (x.endswith('-n') and anc(x)&root[cat])]
    nonnoun=[x for x in oth if not x.endswith('-n')]
    if nonnoun: out('também é adjetivo/verbo/advérbio',w);continue
    if lw in conj and not re.search(r'(ada|ido|ida|ado)$',lw): out('forma de verbo conjugado',w);continue
    if len(oth)>=2 or (oth and 'CoreConcept' in str([syn[x].get('rdf_type') for x in oth])):
      out('outro sentido mais forte fora da categoria',w);continue
    cand.append((cat,w,sc,k))
# repetição: mesma palavra em duas categorias, plural, diminutivo, composto com núcleo presente
seen={};keep=[]
def base(n):
  n=re.sub(r'(zinh[oa]|inh[oa])$','',n); return n[:-1] if n.endswith('s') else n
cand.sort(key=lambda x:x[2])
heads={(c,nrm(w)) for c,w,_,_ in cand if ' ' not in w and '-' not in w}
for c,w,sc,k in cand:
  n=nrm(w);b=base(n)
  if n in seen or b in seen: out('repetida (outra categoria/plural/diminutivo)',w);continue
  hd=re.split(r'[ \-]',n)[0]
  if (' ' in w or '-' in w) and (c,hd) in heads and hd!=n: out('composto com núcleo já presente',w);continue
  seen[n]=seen[b]=c;keep.append((c,w,sc))
res=collections.defaultdict(list)
for c,w,sc in keep: res[c].append((w,sc))
data={}
print('MANTIDAS',len(keep))
for c,ws in sorted(res.items(),key=lambda x:-len(x[1])):
  n=len(ws);data[c]=[[w,1 if i<n*.4 else 2 if i<n*.75 else 3] for i,(w,sc) in enumerate(ws)]
  lv=lambda d:[w for w,x in data[c] if x==d]
  print(f'\n{c} ({n})\n  fácil: {", ".join(lv(1)[:14])}\n  normal: {", ".join(lv(2)[:10])}\n  difícil: {", ".join(lv(3)[-10:])}')
print('\nREMOVIDAS');[print(f'  {r}: {why[r]}  ex.: {", ".join(ex[r][:10])}') for r in why]
json.dump(data,open(OUT,'w'),ensure_ascii=False)
