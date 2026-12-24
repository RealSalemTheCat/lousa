import os,re,sys,json,shutil
A=os.path.dirname(os.path.abspath(__file__)); R=A+'/../..'; O=R+'/tests/out'; S=O+'/demo'; shutil.rmtree(S,ignore_errors=True)
for nm,src in (('hoje',sys.argv[1]),('novo',R)):
    d=f'{S}/{nm}'; os.makedirs(d)
    h=open(src+'/index.html').read(); h=re.sub(r'<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n?','',h); h=re.sub(r'\?v=\d+','',h)
    h=h.replace('vendor/qrcode.js','qrcode.js'); h=re.sub(r'<script src="vendor/[^>]*></script>\n?','',h)
    j=open(src+'/app.js').read()
    k="if (m.k === 'sala'){"; assert j.count(k)==1
    j=j.replace(k,"if (m.k === 'off'){ NET.off = m.v; return; }\n    "+k)
    k="const org = location.protocol === 'file:' ? '*' : location.origin;"; assert k in j; j=j.replace(k,"const org = '*';")
    open(d+'/tv.html','w').write(h); open(d+'/app.js','w').write(j); shutil.copy(src+'/app.css',d); shutil.copy(src+'/vendor/qrcode.js',d)
for n in (5,14):
    o=json.load(open(f'{O}/jogo-{n}.json')); s=json.dumps(o,ensure_ascii=False).replace('Jogador 1"','Maria Eduarda"'); open(f'{S}/jogo-{n}.json','w').write(s)
shutil.copy(A+'/index.html',S)
