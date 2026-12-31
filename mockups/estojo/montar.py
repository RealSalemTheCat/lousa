# Monta a página de teste do estojo de desenho (o app de verdade + demo.js) em tests/out/estojo-demo. Uso: python3 mockups/estojo/montar.py
import os,re,shutil
A=os.path.dirname(os.path.abspath(__file__)); R=A+'/../..'; D=R+'/tests/out/estojo-demo'; shutil.rmtree(D,ignore_errors=True); os.makedirs(D)
h=open(R+'/index.html').read()
h=re.sub(r'<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n?','',h); h=re.sub(r'\?v=\d+','',h); h=re.sub(r'<script src="vendor/[^>]*></script>\n?','',h)
h=h.replace('<title>Lousa</title>','<title>Paleta de desenho</title>\n<meta name="claude:search" content="Página de teste das ferramentas de desenho do app Lousa: canetas, formas, balde, borracha e mover, com cores e espessura. A pessoa desenha com o dedo na folha ou na vez de desenhar de um jogo.">')
h=h.replace('</head>','''<style>
.dm-bg{position:fixed;inset:0;z-index:9000;display:grid;place-items:center;padding:24px;background:var(--app-bg,var(--panel));overflow:auto}
.dm-bg[hidden],.dm-v[hidden]{display:none}
.dm-in{display:flex;flex-direction:column;gap:12px;width:100%;max-width:360px}
.dm-t{margin:0;font:800 40px/1.05 'Bricolage Grotesque',sans-serif;letter-spacing:-.02em;color:var(--tx)}
.dm-p{margin:0 0 14px;font-size:17px;line-height:1.45;color:var(--tx2)}
.dm-n{margin:8px 0 0;font-size:14px;line-height:1.45;color:var(--tx2)}
.dm-b{width:100%;flex:none!important;min-height:52px}
.dm-v{position:fixed;left:50%;top:112px;transform:translateX(-50%);z-index:60;padding:10px 16px;font:650 14px var(--uif);color:var(--tx);background:var(--panel);border:1px solid var(--line2);border-radius:999px}
</style>
</head>''')
open(D+'/index.html','w').write(h)
j=open(R+'/app.js').read(); i=j.rindex('})();'); open(D+'/app.js','w').write(j[:i]+open(A+'/demo.js').read().replace('/*GATO*/',open(A+'/gato.js').read())+j[i:])
for f in ('app.css','palavras.js','final.js'): shutil.copy(R+'/'+f,D)
os.makedirs(D+'/vendor'); shutil.copy(R+'/vendor/three.min.js',D+'/vendor')
