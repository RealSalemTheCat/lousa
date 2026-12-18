# Protótipo do catalogador de palavras do modo Na Testa (esboço).
# Uso: python3 tools/catalogar-palavras.py <openWordnet-PT/dump> <pt-br/icf> <saida.json>
# Fontes: github.com/own-pt/openWordnet-PT (CC BY 4.0) e github.com/fserb/pt-br (MIT).
import json,glob,sys,unicodedata,collections,re
WN,ICF,OUT=sys.argv[1],sys.argv[2],sys.argv[3]
syn={};par=collections.defaultdict(list)
for f in sorted(glob.glob(WN+'/wn-*.jsonl')):
  for l in open(f):
    s=json.loads(l)['_source']
    if not s['doc_id'].endswith('-n'): continue
    syn[s['doc_id']]=s
    for h in s.get('wn30_en_hyponymOf',[])+s.get('wn30_en_instanceOf',[]): par[s['doc_id']].append(h['target_synset'])
def find(en):
  return [k for k,s in syn.items() if en in s.get('word_en',[])]
# categoria -> raízes (nomes em inglês do WordNet)
CATS={'Animais':['animal'],'Comidas':['dish','foodstuff','baked_goods','dessert','beverage'],
 'Frutas e legumes':['edible_fruit','vegetable'],'Profissões':['professional','worker','skilled_worker'],
 'Instrumentos musicais':['musical_instrument'],'Veículos':['vehicle','craft'],
 'Casa e objetos':['furniture','kitchen_utensil','home_appliance','container','tool'],
 'Roupas':['clothing','footwear','headdress'],'Esportes':['sport'],'Lugares':['building','geological_formation'],
 'Corpo':['body_part'],'Plantas':['flower','tree']}
root={c:set(x for e in es for x in find(e)) for c,es in CATS.items()}
memo={}
def anc(k,d=0):
  if k in memo: return memo[k]
  r=set([k])
  if d<30:
    for p in par.get(k,[]): r|=anc(p,d+1)
  memo[k]=r;return r
icf={}
for l in open(ICF):
  w,_,v=l.rstrip().partition(',')
  try: icf[w]=float(v)
  except: pass
nrm=lambda w:''.join(c for c in unicodedata.normalize('NFD',w.lower()) if unicodedata.category(c)!='Mn')
def score(w):
  ps=re.split(r'[ \-]',w.lower()); v=[icf.get(p) for p in ps if len(p)>2]
  if not v or None in v: return None
  return max(v)+0.8*(len(v)-1)   # expressão composta fica um pouco mais difícil
seen={};res=collections.defaultdict(list)
for k,s in syn.items():
  a=anc(k)
  cat=next((c for c,r in root.items() if a&r and k not in r),None)
  if not cat: continue
  for w in s.get('word_pt',[]):
    w=w.replace('_',' ').strip()
    if not w or w[0].isupper() or len(w)>22 or w.count(' ')>2: continue
    sc=score(w)
    if sc is None or sc>17: continue          # rara demais ou desconhecida
    key=nrm(w)
    base=key[:-1] if key.endswith('s') else key  # plural
    if key in seen or base in seen: continue
    seen[key]=cat; res[cat].append((w,round(sc,2),'core' in str(s.get('rdf_type','')).lower()))
tot=0;out={}
for c,ws in res.items():
  ws.sort(key=lambda x:x[1]); n=len(ws); tot+=n
  out[c]=[{'p':w,'d':(1 if i<n*.4 else 2 if i<n*.75 else 3)} for i,(w,sc,co) in enumerate(ws)]
  f=[x['p'] for x in out[c] if x['d']==1][:12]; m=[x['p'] for x in out[c] if x['d']==2][:8]; h=[x['p'] for x in out[c] if x['d']==3][-8:]
  print(f'{c} ({n}):\n  fácil: {", ".join(f)}\n  normal: {", ".join(m)}\n  difícil: {", ".join(h)}')
print('TOTAL',tot)
json.dump(out,open(OUT,'w'),ensure_ascii=False,indent=0)
