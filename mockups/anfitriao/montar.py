# Monta a página dos controles do anfitrião (o app de verdade + novo.js e novo.css) em tests/out/anfitriao. Uso: python3 mockups/anfitriao/montar.py
import os,re,shutil
A=os.path.dirname(os.path.abspath(__file__)); R=A+'/../..'; D=R+'/tests/out/anfitriao'; shutil.rmtree(D,ignore_errors=True); os.makedirs(D)
h=open(R+'/index.html').read()
h=re.sub(r'<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n?','',h); h=re.sub(r'\?v=\d+','',h); h=re.sub(r'<script src="vendor/(?!qrcode)[^>]*></script>\n?','',h)
open(D+'/app.html','w').write(h)
j=open(R+'/app.js').read()
def troca(a,b,n=1):
    global j
    assert j.count(a)==n,(j.count(a),a); j=j.replace(a,b)
m='<button class="icon-btn press" data-m="min" aria-label="Minimizar">'
troca(m,'${hmBtn()}'+m,j.count(m))
troca("const hostNow = () => Date.now()","const hostNow = x => !x && typeof pzNow === 'function' && pzNow() || Date.now()")
troca("function hostHeld(){\n","function hostHeld(){\n  if (G && G.pz) return true;\n")
troca("function gameAct(from, a){\n","function gameAct(from, a){\n  if (G && G.pz) return;\n")
troca("  if (b.dead || labBusy) return;","  if (b.dead || labBusy || G && G.pz) return;")
troca("  if (a === 'shut') s.shut(); else if (a === 'ctl') IMS.sheet(","  if (a === 'ctl') hmOpen(); else if (a === 'shut') s.shut(); else if (a === '-') IMS.sheet(")
i=j.rindex('})();'); open(D+'/app.js','w').write(j[:i]+open(A+'/novo.js').read()+j[i:])
open(D+'/app.css','w').write(open(R+'/app.css').read()+open(A+'/novo.css').read())
for f in ('palavras.js','perguntas.js','final.js'): shutil.copy(R+'/'+f,D)
shutil.copy(A+'/pagina.html',D+'/index.html')
os.makedirs(D+'/vendor'); shutil.copy(R+'/vendor/qrcode.js',D+'/vendor')

for f in ('telao.jpg','convidado.jpg'):
    if os.path.exists(A+'/'+f): shutil.copy(A+'/'+f,D)
