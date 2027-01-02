# Proposta aprovada e levada ao app na v272; serve de registro e só monta sobre a v270 (git checkout e80d522).
# Monta a página dos controles do anfitrião (o app de verdade + novo.js e novo.css) em tests/out/anfitriao. Uso: python3 mockups/anfitriao/montar.py
import os,re,shutil
A=os.path.dirname(os.path.abspath(__file__)); R=A+'/../..'; D=R+'/tests/out/anfitriao'; os.makedirs(D,exist_ok=True)
h=open(R+'/index.html').read()
h=re.sub(r'<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n?','',h); h=re.sub(r'\?v=\d+','',h); h=re.sub(r'<script src="vendor/(?!qrcode)[^>]*></script>\n?','',h)
open(D+'/app.html','w').write(h)
j=open(R+'/app.js').read()
def troca(a,b,n=1):
    global j
    assert j.count(a)==n,(j.count(a),a); j=j.replace(a,b)
troca("const hostNow = () => Date.now()","const hostNow = x => !x && typeof pzNow === 'function' && pzNow() || Date.now()")
troca("function hostHeld(){\n","function hostHeld(){\n  if (G && G.pz) return true;\n")
troca("function gameAct(from, a){\n","function gameAct(from, a){\n  if (G && G.pz) return;\n")
# som marcado antes do primeiro toque ficava guardado e tocava todo de uma vez quando o navegador liberava o áudio
troca("  if (AC.state === 'suspended') AC.resume().catch(() => {});\n","  if (AC.state === 'suspended'){ AC.resume().catch(() => {}); if (!TV.on && navigator.userActivation && !navigator.userActivation.isActive) return null; }\n")
troca("  if (b.dead || labBusy) return;","  if (b.dead || labBusy || G && G.pz) return;")
troca("  if (a === 'shut') s.shut(); else if (a === 'ctl') IMS.sheet(","  if (a === 'ctl') hmOpen(); else if (a === 'shut') s.shut(); else if (a === '-') IMS.sheet(")
i=j.rindex('})();'); open(D+'/app.js','w').write(j[:i]+open(A+'/novo.js').read()+j[i:])
open(D+'/app.css','w').write(open(R+'/app.css').read()+open(A+'/novo.css').read())
for f in ('palavras.js','perguntas.js','final.js'): shutil.copy(R+'/'+f,D)
shutil.copy(A+'/pagina.html',D+'/index.html')
os.makedirs(D+'/vendor',exist_ok=True); shutil.copy(R+'/vendor/qrcode.js',D+'/vendor')

for f in ('telao.jpg','convidado.jpg'):
    if os.path.exists(A+'/'+f): shutil.copy(A+'/'+f,D)
