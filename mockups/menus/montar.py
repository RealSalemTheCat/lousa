# Monta a página de comparação dos menus (o app de verdade + novo.js e novo.css) em tests/out/menus. Uso: python3 mockups/menus/montar.py
import os,re,shutil
A=os.path.dirname(os.path.abspath(__file__)); R=A+'/../..'; D=R+'/tests/out/menus'; shutil.rmtree(D,ignore_errors=True); os.makedirs(D)
h=open(R+'/index.html').read()
h=re.sub(r'<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n?','',h); h=re.sub(r'\?v=\d+','',h); h=re.sub(r'<script src="vendor/(?!qrcode)[^>]*></script>\n?','',h)
open(D+'/app.html','w').write(h)
j=open(R+'/app.js').read()
def troca(a,b):
    global j
    assert j.count(a)==1,(j.count(a),a); j=j.replace(a,b)
troca("function roomHTML(){\n","function roomHTML(){\n  if (window.MN && NET.role) return mnRoom();\n")
troca('''  return `
    <div class="sec"><div class="sec-t">Aparência''','''  if (window.MN) return mnSet();
  return `
    <div class="sec"><div class="sec-t">Aparência''')
troca("    return `${mHead('Adedonha', 'preparação')}${pdBar()}","    if (window.MN && host && MV.tab === 'cats') body = mnCats(); else if (window.MN && host && MV.tab === 'rules') body = mnRules();\n    return `${mHead('Adedonha', 'preparação')}${pdBar()}")
m=re.search(r"FL_BOX = '",j); j=j[:m.end()]+'.mn-l,.mn-sh,'+j[m.end():]
troca("matches('.mgt') ? e.previousElementSibling.textContent","matches('.mgt') ? e.previousElementSibling.dataset.k || e.previousElementSibling.textContent")
troca("  if (!netOK) return `<div class=\"sec\"><div class=\"note\">Indisponível","  if (0) return `<div class=\"sec\"><div class=\"note\">Indisponível")
troca("const GTABS = [","const GTABS0 = [")
j=j.replace("GTABS.map(","(window.MN && NET.role ? [['sala','Pessoas'],['modos','Jogar'],['placar','Placar']] : GTABS0).map(")
troca("$('#tjBack').hidden = !(win === 'tp' && MV.tjFine);","$('#tjBack').hidden = !(win === 'tp' && MV.tjFine || window.MN && NET.role && win === 'room' && gtab === 'rodada'); if (window.MN && NET.role && win === 'room' && gtab === 'rodada') $('#sheetTitle').textContent = 'Regras da lousa';")
troca("tabs.hidden = win !== 'theme' && win !== 'room';","tabs.hidden = win !== 'theme' && win !== 'room' || !!window.MN && !!NET.role && win === 'room' && gtab === 'rodada';")
troca("$('#tjBack').addEventListener('click', () => tjGo(0));","$('#tjBack').addEventListener('click', () => { if (win === 'room'){ gtab = 'modos'; syncSheet(true); } else tjGo(0); });")
troca("  if (gtab === 'rodada') return rodadaHTML();","  if (gtab === 'rodada') return window.MN && inRoom ? mnRound() : rodadaHTML();")
troca('''    return `<div class="sec gc-sec">${gamePickHTML(host, false)}</div>`;''','''    return `<div class="sec gc-sec">${window.MN ? mnPlay() : gamePickHTML(host, false)}</div>`;''')
troca("    // dois toques para confirmar\n","    if (window.MN){ const r = NET.roster.find(r => r.id === d.kick); if (r) confirmBox({title:`Remover ${esc(r.name)}?`, text:'A pessoa sai da sala agora. Para voltar, precisa entrar de novo pelo código.', ok:'Remover', no:'Voltar', warn:true, onOk: () => kickPlayer(r.id)}); return true; }\n")
troca("  else if ((a === 'zero' || a === 'zeroNet') && zeroArm < Date.now()){","  else if (window.MN && /^zero/.test(a) && zeroArm < Date.now()) confirmBox({title:'Zerar o placar?', text:'Todos os pontos voltam para 0.', ok:'Zerar', no:'Voltar', warn:true, onOk: () => { zeroArm = 0; if (a === 'zero'){ S.profiles.forEach(q => q.score = 0); save(); } else { NET.scores = {}; pushRoster(); } syncSheet(); renderScoreTag(); }});\n  else if ((a === 'zero' || a === 'zeroNet') && zeroArm < Date.now()){")
i=j.rindex('})();'); open(D+'/app.js','w').write(j[:i]+open(A+'/novo.js').read()+j[i:])
open(D+'/app.css','w').write(open(R+'/app.css').read()+open(A+'/novo.css').read())
for f in ('palavras.js','final.js'): shutil.copy(R+'/'+f,D)
shutil.copy(A+'/pagina.html',D+'/index.html')
os.makedirs(D+'/vendor'); shutil.copy(R+'/vendor/qrcode.js',D+'/vendor')
