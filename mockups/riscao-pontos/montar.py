# Monta a página de escolha (app de verdade + cena.js + cartas.js + demo.js) em tests/out/riscao-pontos. Uso: python3 mockups/riscao-pontos/montar.py
import os,re,shutil
A=os.path.dirname(os.path.abspath(__file__)); R=A+'/../..'; D=R+'/tests/out/riscao-pontos'; shutil.rmtree(D,ignore_errors=True); os.makedirs(D); L=lambda f:open(A+'/'+f).read()
h=open(R+'/index.html').read()
h=re.sub(r'<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n?','',h); h=re.sub(r'\?v=\d+','',h); h=re.sub(r'<script src="vendor/[^>]*></script>\n?','',h)
h=h.replace('<title>Lousa</title>','<title>Riscão, pontos e cartas</title>\n<meta name="claude:search" content="Página de escolha para o jogo de desenhar e adivinhar do app Lousa: duas versões animadas da tela dos pontos e duas versões das cartas de palavra.">')
h=h.replace('</head>','<style>\n'+L('mock.css')+L('demo.css')+'</style>\n</head>'); open(D+'/index.html','w').write(h)
j=open(R+'/app.js').read()
for a,b in (("const tcPtMs = t =>","let tcPtMs = t =>"),(", tcCaH = (t, K) =>","; let tcCaH = (t, K) =>")):
    assert j.count(a)==1,a; j=j.replace(a,b)
i=j.rindex('})();'); open(D+'/app.js','w').write(j[:i]+L('cena.js')+L('cartas.js')+L('demo.js')+j[i:])
for f in ('app.css','palavras.js','final.js'): shutil.copy(R+'/'+f,D)
os.makedirs(D+'/vendor'); shutil.copy(R+'/vendor/three.min.js',D+'/vendor')
