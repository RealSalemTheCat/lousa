# Monta a página de escolha (o app de verdade + um menu, demo.js) em tests/out/riscao-pontos. Uso: python3 mockups/riscao-pontos/montar.py
import os,re,shutil
A=os.path.dirname(os.path.abspath(__file__)); R=A+'/../..'; D=R+'/tests/out/riscao-pontos'; shutil.rmtree(D,ignore_errors=True); os.makedirs(D); L=lambda f:open(A+'/'+f).read()
h=open(R+'/index.html').read()
h=re.sub(r'<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n?','',h); h=re.sub(r'\?v=\d+','',h); h=re.sub(r'<script src="vendor/[^>]*></script>\n?','',h)
h=h.replace('<title>Lousa</title>','<title>Riscão, onda e pontos</title>\n<meta name="claude:search" content="Página de teste do jogo de desenhar e adivinhar do app Lousa: a escolha da palavra e a tela dos pontos.">')
h=h.replace('</head>','<style>\n'+L('demo.css')+'</style>\n</head>'); open(D+'/index.html','w').write(h)
j=open(R+'/app.js').read()
i=j.rindex('})();'); open(D+'/app.js','w').write(j[:i]+L('demo.js')+j[i:])
for f in ('app.css','palavras.js','final.js'): shutil.copy(R+'/'+f,D)
os.makedirs(D+'/vendor'); shutil.copy(R+'/vendor/three.min.js',D+'/vendor')
