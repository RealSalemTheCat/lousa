// Laboratório: abre cada cena de LAB_SC com os bots de verdade e confere se ela termina e fica parada no resultado.
// Uso: node tests/lab.js [stop|fluxo|con|rabisco|senha|impostor|cara|traco|all]   (N=6 mesa, SCH=light, CEL=360x640, FOTOS=1 grava tiras lab-<cena>.png)
// Falha com: TRAVA (a montagem não acaba), FIM (não chegou ao resultado), ANDA (o jogo segue sozinho depois da cena), MESA (quantidade
// errada de jogadores), CORTINA (sobrou por cima), PRESO (efeito que não sai), FORA (botão ou painel fora da tela), REGRAS (mudou as regras guardadas),
// (na mesa de 2 a resposta seguinte da Adedonha é da própria pessoa, e a mesa vota nela sozinha)
// VOTO (a mesa não segue o voto da pessoa), TROCA (tocar em outra cena no meio não vale).
//   TELAO=1 liga um Telão à sala: TV falha se a TV não chega à mesma fase (quadros lab-tv-<cena>.png)
const { launch, phone, wait, OUT, URL } = require('./lib');
const WHICH = process.argv[2] || 'all', N = +process.env.N || 6;
// estado final de cada cena
const END = {
  letter:`G.phase==='draw'`, adstop:`G.phase==='review'`, advote:`G.si===0 && !Object.keys(G.vdone).length`, adok:`G.si===1 && Object.keys(G.vdone).length===1`, adno:`G.si===1 && rowOf(G.seq[0].id+'|0').st==='x'`,
  adjoin:`G.si>1 && rowOf(G.seq[0].id+'|0').dup.length>=1`, adjrec:`!!G.seq[G.si].recap && rowOf(G.seq[0].id+'|0').dup.length>=1 && !document.querySelector('.adx-jl')`,
  adsame:`G.si>=1 && rowOf(G.seq[0].id+'|0').dup.length===Math.min(LAB().n,G.porder.length)-1`, adbon:`G.si===1 && rowOf(G.seq[0].id+'|0').bon>0`, adzero:`G.si===1 && rowOf(G.seq[0].id+'|0').zero`, adsum:`G.phase==='summary'`, stopend:`G.phase==='end'`,
  flhow:`!!G.cj && !!CJ.st && G.phase==='setup'`, flgo:`G.phase==='write' && !CJ.go && !document.querySelector('.cj-ou')`, flflow:`G.phase==='judge' && !FLX.on && fluxoFlow()>=0`, flall:`G.phase==='judge' && !FLX.on && G.groups.length===1`, flnone:`G.phase==='judge' && !FLX.on && fluxoFlow()<0`, flbreak:`G.phase==='break'`, flend:`G.phase==='end'`,
  adhow:`!!G.cj && !!CJ.st && G.phase==='setup'`, adgo:`G.phase==='draw' && !CJ.go && !document.querySelector('.cj-ou')`, cxhow:`!!G.cj && !!CJ.st && G.phase==='setup'`, cxgo:`G.phase==='roll' && !CJ.go && !document.querySelector('.cj-ou')`, rshow:`!!G.cj && !!CJ.st && G.phase==='setup'`, rsgo:`G.phase==='deal' && !CJ.go && !document.querySelector('.cj-ou')`,
  roll:`G.phase==='roll'`, deck:`G.phase==='roll' && G.cfg.roll==='deck'`, write:`G.phase==='write'`, vote:`G.cur && G.cur.st==='vote' && G.cur.yes.length===1`, ok:`!G.cur && !G.groups[0].bad`, bad:`!G.cur && G.groups[0].bad`, dupe:`G.cur && G.cur.st==='ask'`, match:`!G.cur && G.groups[0].who.length===Math.min(LAB().n,gPlayers().length)`, sum:`G.phase==='score'`, end:`G.phase==='end'`,
  rsdeal:`G.phase==='deal'`, rspick:`G.phase==='reveal' && G.ri===-1`, rsrev:`G.phase==='reveal' && G.rp===2`, rspts:`G.phase==='reveal' && G.rp===G.S+2`, rssum:`G.phase==='recap'`, rsend:`G.phase==='end'`,
  ssgive:`G.phase==='prep' && G.tn.d.includes(myId())`, ssplus:`G.phase==='play' && G.tn.log==='ooo'`, ssless:`G.phase==='play' && G.tn.log==='sfs'`, ssforce:`G.phase==='vez' && G.hist[G.vz.h].why==='host'`,
  ssf3bag:`G.phase==='fase'`, ssf3a:`G.phase==='fase' && !G.rd`, ssf3b:`G.phase==='fase' && G.rd===1`, ssf3p:`G.phase==='play' && G.tn.rule===2`, ssf3w:`G.phase==='play' && G.tn.log==='ooo'`, ssf3s:`G.phase==='score'`,
  ssbag:`G.phase==='teams'`, ssdraw:`G.phase==='teams' && G.draw.st!=='run'`, ssnt:`G.phase==='play'`, ssplate:`G.phase==='play'`, sstv:`G.phase==='play'`, sslr:`G.phase==='play'`, ssvez:`G.phase==='vez'`, ssvote:`G.phase==='vez' && !!G.vz.vote`, ssenc:`G.phase==='prep' && !document.querySelector('.ss-gf')`, ssscore:`G.phase==='score' && !gSealed()`, ssseal:`G.phase==='score' && gSealed()`, ssend:`G.phase==='end'`,
  imintro:`G.phase==='intro'`, imcard:`G.phase==='card'`, imswap:`G.phase==='card' && G.sw===1`, imclue:`G.phase==='clue'`, imturn:`G.phase==='clue' && G.ci===1`, imagain:`G.phase==='clue' && G.step===2`, imnote:`G.phase==='clue' && G.ci===2 && G.cl.length`, imwrite:`G.phase==='write'`, imread:`G.phase==='read'`, imhist:`G.phase==='decide' && G.cl.length`, imdec:`G.phase==='decide' && G.dw==null`, imvote:`G.phase==='vote' && !G.voted.length`, imtime:`G.phase==='reveal' && G.rv.hit`, imhit:`G.phase==='reveal' && G.rv.hit`, immis:`G.phase==='reveal' && G.rv.acc && !G.rv.hit`, imtie:`G.phase==='reveal' && G.rv.again`,
  imlast:`G.phase==='last' && !G.rp`, imtype:`G.phase==='last'`, imok:`G.rp==='ok'`, imno:`G.rp==='no'`, imsum:`G.phase==='score' && !gSealed()`, imseal:`G.phase==='score' && gSealed()`, impr:`G.phase==='pay' && G.pr.v===1 && G.pr.src==='rank'`, imprpego:`G.phase==='pay' && G.pr.v===1 && G.imps.includes(G.pr.who[0])`, impracus:`G.phase==='pay' && G.pr.v===1 && G.pr.k==='dose' && !G.imps.includes(G.pr.who[0])`, imprfim:`G.phase==='end' && !!prLast('end')`, imend:`G.phase==='end'`,
  capr:`G.phase==='pay' && G.pr.v===1`, caprdose:`G.phase==='pay' && G.pr.v===1 && G.pr.n===3`, caprme:`G.phase==='pay' && !G.pr.k && !!document.querySelector('.pr-k.on')`, caprrand:`G.phase==='pay' && G.pr.v===1`, caprfoto:`G.phase==='pay' && G.pr.v===1`, caprfim:`G.phase==='end' && !!prLast('end')`, caprduo:`G.phase==='pay' && G.pr.v===-1`,
  cax2:`G.phase==='reveal' && IMS.rd===IMS.key && G.bo.v===1`, cabet:`G.phase==='reveal' && IMS.rd===IMS.key && G.bo.v===-1`,
  capimpt:`G.phase==='reveal' && !!IMS.pmOk && caPimLeft(myId())>0`,
  capim:`G.phase==='vote' && !!G.q.pm`, capimeu:`G.phase==='pim' && G.pm.sel<0 && !!document.querySelector('.ca-hc.on')`,
  imhow:`!!G.cj && !!CJ.st && G.phase==='setup'`, imgo:`G.phase==='card' && !CJ.go && !document.querySelector('.cj-ou')`, sshow:`!!G.cj && !!CJ.st && G.phase==='setup'`, ssgo:`/^(teams|prep)$/.test(G.phase) && !CJ.go && !document.querySelector('.cj-ou')`,
  tchow:`!!G.cj && !!CJ.st && G.phase==='setup'`, tcgo:`G.phase==='pick' && !CJ.go && !TCO.el`, tcvez:`G.phase==='pick' && !!document.querySelector('.tc-c')`, tcgiro:`G.phase==='pick' && G.tn.dz===2 && !!document.querySelector('.tc-dz')`, tcvivo:`G.phase==='draw' && TCM.L.length>3`, tcquase:`!!document.querySelector('.tc-fl.nr')`, tchit:`!!document.querySelector('.tc-got')`, tcall:`G.phase==='show' && G.tn.fb===5`, tconda:`G.phase==='draw' && !TWV.s`, tcdes:`G.phase==='show' && G.tn.bk.some(x => x[0]==='tw')`, tczero:`G.phase==='show' && !G.tn.hits.length`, tcend:`G.phase==='end'`,
  cahow:`!!G.cj && !!CJ.st && G.phase==='setup'`, cago:`G.phase==='vote' && !CJ.go && !document.querySelector('.cj-ou')`, caask:`G.phase==='vote' && !G.voted.length`, capass:`G.phase==='vote' && !!document.querySelector('[data-im="sou"]')`, cahand:`G.phase==='vote' && !!document.querySelector('[data-im="mark"]')`, catime:`G.phase==='reveal'`, caone:`G.phase==='reveal' && G.rv.win.length===1`, catie:`G.phase==='reveal' && G.rv.win.length>1`,
  cablind:`G.phase==='reveal' && !G.cfg.show`, canone:`G.phase==='reveal' && !G.rv.win.length`, cascore:`G.phase==='score'`, caend:`G.phase==='end'` };
const SIG = `JSON.stringify([G.mode, G.phase, G.round, G.si, G.ri, G.rp, G.cur && G.cur.st, G.marks, G.groups && G.groups.length, G.cur && G.cur.yes, G.tn && G.tn.log])`;
(async () => {
  const b = await launch(), H = await phone(b, {scheme: process.env.SCH || 'dark'}), bad = [], sheet = await (await b.newContext({viewport:{width:1500, height:600}})).newPage();
  const c = await H.context().newCDPSession(H), fr = []; c.on('Page.screencastFrame', f => { if (process.env.FOTOS) fr.push({t: f.metadata.timestamp * 1000, d: f.data}); c.send('Page.screencastFrameAck', {sessionId: f.sessionId}).catch(() => {}); });
  if (process.env.FOTOS) await c.send('Page.startScreencast', {format:'jpeg', quality:70});
  await H.ev(`(S.g.dev = true, S.g.lab = {fx:'enc', p:${N}, n:${Math.min(3, N)}, ds:'card'}, S.g.modes = {con:{cfg:{rounds:7}}}, save(), 1)`);
  let T = null, pump = 0;
  if (process.env.TELAO){
    T = await (await b.newContext({viewport:{width:1920, height:1080}})).newPage(); T.on('pageerror', e => H.errs.push('TV ' + e.message)); T.ev = x => T.evaluate(x => window.__ev(x), x);
    await T.goto(URL + '#telao'); await wait(1200); await H.ev(`(simStart(0), 1)`); await wait(500);
    await H.ev(`(window.__q = [], NET.peers.set('tvp', {open:true, st:'idle', card:null, close(){}, send(o){ window.__q.push(JSON.stringify(o)); }}), hostMsg(NET.peers.get('tvp'), {k:'hello', p:{id:'tvX', name:'Telão', tv:true}}), 1)`);
    await T.ev(`(TV.pair && (() => { const P = TV.pair; TV.pair = null; if (TVC.R) TVC.R.unsub('p/' + P.code); })(), NET.role = 'guest', NET.host = {open:true, send(){}}, NET.code = '4821', NET.rules = {rev:'together', rvl:'count'}, 1)`);
    pump = 1; (async () => { while (pump){ try{ const q = await H.ev(`(() => { const q = window.__q; window.__q = []; const t = NET.peers.get('tvp'); if (t){ t.seen = Date.now(); t.open = true; } return q; })()`); if (q.length) await T.ev(`(${JSON.stringify(q)}).forEach(s => guestMsg(JSON.parse(s)))`); }catch(e){ if (pump) H.errs.push('fio ' + e.message.slice(0, 200)); } await wait(60); } })();
  }
  const SC = await H.ev('LAB_SC'), rules = await H.ev('JSON.stringify(S.g.modes)'), modes = Object.keys(SC).filter(m => WHICH === 'all' || WHICH === m);
  const run = s => H.ev(`(labRun('${s}'), 1)`), idle = async () => { for (const t = Date.now(); Date.now() - t < 40000;){ if (!await H.ev("labBusy")) return true; await wait(50); } return false; };
  const till = async (x, ms) => { const t = Date.now(); while (Date.now() - t < ms){ if (await H.ev(`!!(${x})`)) return true; await wait(80); } return false; };
  const fora = `[...document.querySelectorAll('#labBar,#labBar *')].filter(e => { const r = e.getBoundingClientRect(), p = e.closest('.lb-panel'); return r.width && (r.left < -1 || r.right > innerWidth + 1 || (!p || e === p) && (r.top < -1 || r.bottom > innerHeight + 1)); }).length`;
  for (const m of modes){
    const only = process.env.CENA && process.env.CENA.split(',');
    for (const [s] of SC[m]){ if (only && !only.includes(s)) continue;
      const no = (k, x = '') => bad.push(`${s}: ${k} ${x}`); fr.length = 0; await run(s);
      // t0 = quando a cortina sobe
      await till(`!document.getElementById('labCv')`, 15000); const t0 = Date.now();
      if (!await idle()){ no('TRAVA'); continue; }
      if (!END[s]){ no('FIM', 'cena sem estado final no teste'); continue; }
      if (!await till(END[s], 9000)) no('FIM', await H.ev(SIG));
      await wait(300); const g0 = await H.ev(SIG); await wait(3800); const g1 = await H.ev(SIG); if (g0 !== g1 && !(N === 2 && /^ad/.test(s))) no('ANDA', g0 + ' > ' + g1);
      const R = await H.ev(`({n: gPlayers().length, cv: document.querySelectorAll('.lb-cv').length, ov: (document.getElementById('adxOv') || {childElementCount:0}).childElementCount, fora: ${fora}, bar: !!document.getElementById('labBar'), r: JSON.stringify(S.g.modes)})`);
      if (R.n !== Math.max(N, m === 'senha' || s === 'end' ? 4 : m === 'fluxo' || m === 'impostor' || m === 'cara' || m === 'traco' ? 3 : 2)) no('MESA', R.n); if (R.cv) no('CORTINA'); if (R.ov) no('PRESO'); if (R.fora || !R.bar) no('FORA', R.fora); if (R.r !== rules) no('REGRAS');
      if (T){ await T.screenshot({path: `${OUT}/lab-tv-${s}.png`}); const x = `G.mode + G.phase + (G.si || 0)`; if (await H.ev(x) !== await T.ev(`G ? ${x} : ''`)) no('TV'); }
      if (process.env.FOTOS && fr.length){ const T = [-300, 100, 300, 600, 1000, 1500, 2000, 2600, 3300, 4200, 5500, 7000], pk = T.map(t => fr.filter(f => f.t <= t0 + t).pop() || fr[0]);
        await sheet.setContent(`<body style="margin:0;background:#333;display:grid;grid-template-columns:repeat(6,auto);width:max-content;gap:6px;padding:6px;font:14px sans-serif;color:#fff">${pk.map((f, i) => `<div>${T[i]}<br><img width=236 src="data:image/jpeg;base64,${f.d}"></div>`).join('')}</body>`);
        await sheet.locator('body').screenshot({path: `${OUT}/lab-${s}.png`}); }
      console.log(s, 'ok até aqui'); }
    // painel: abre, cabe na tela, e a mesa segue o voto da pessoa nos dois sentidos
    await H.click('#labBar [data-lx="open"]'); await wait(200); if (await H.ev(fora)) bad.push(m + ': FORA painel'); await H.shot(`lab-painel-${m}`); await H.click('#labBar [data-lx="shut"]');
    if (!only && (m === 'stop' || m === 'con')) for (const v of [1, -1]){
      await run(m === 'stop' ? 'advote' : 'vote'); await idle(); await wait(1900); await H.click(m === 'stop' ? `.mode [data-vote][data-v="${v}"]` : `.mode [data-cxv="${v}"]`);
      if (!await till(m === 'stop' ? `G.vdone[G.seq[0].id+'|0'] && (rowOf(G.seq[0].id+'|0').st==='ok')===${v > 0}` : `G.groups[0] && !G.groups[0].bad===${v > 0}`, 7000)) bad.push(`${m}: VOTO ${v}`); }
    // tocar rápido em várias cenas: vale a última, e repetir pelo botão funciona
    if (!only){ const a = SC[m][SC[m].length - 1][0], q = m === 'stop' ? 'adok' : m === 'con' ? 'ok' : SC[m][1][0]; await run(q); await wait(600); await run(a); await wait(500); await run(q); if (!await idle() || !await till(END[q], 9000)) bad.push(`${m}: TROCA`);
      if (m === 'stop' || m === 'con') for (let i = 0; i < 3; i++){ await H.click('#labBar [data-lx="re"]'); await wait(200); await idle(); if (!await till(END[q], 9000)) bad.push(`${m}: TROCA repetir ${i}`); } }
  }
  pump = 0; console.log('com problema:', JSON.stringify(bad)); console.log('errs', JSON.stringify(H.errs)); await b.close(); process.exit(bad.length || H.errs.length ? 1 : 0);
})();
