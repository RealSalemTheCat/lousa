// Adedonha na TV: o cartão de votação é o do celular ampliado. Captura quadros da votação e do veredito.
// Uso: node tests/tv-stop-anim.js   (imagens em tests/out/tvst-*.png; env W, HT, N)
const { chromium } = require('playwright');
const { URL, OUT } = require('./lib');
(async () => {
  const browser = await chromium.launch();
  const H = await (await browser.newContext({viewport:{width:420,height:860}})).newPage();
  const T = await (await browser.newContext({viewport:{width:+process.env.W || 1920,height:+process.env.HT || 1080}})).newPage();
  for (const p of [H, T]){ p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); }
  await H.goto(URL); await T.goto(URL + '#telao'); await H.waitForTimeout(1000); await T.waitForTimeout(1200);
  const ev = (p, s) => p.evaluate(s => window.__ev(s), s);
  await ev(H, `simStart(+${process.env.N || 5})`); await H.waitForTimeout(1500);
  await ev(H, `(NET.code='4821', window.__q=[], NET.peers.set('tvp', {open:true, st:'idle', card:null, close(){}, send(o){ window.__q.push(JSON.stringify(o)); }}), hostMsg(NET.peers.get('tvp'), {k:'hello', p:{id:'tvX', name:'Telão', tv:true}}), 1)`);
  await ev(T, `(TV.pair && (()=>{const P=TV.pair;if(!P)return;TV.pair=null;if(TVC.R)TVC.R.unsub('p/'+P.code);})(), NET.role='guest', NET.host={open:true,send(){}}, NET.code='4821', NET.rules={rev:'together', rvl:'count'}, 1)`);
  const TFS = new Set(); setInterval(() => T.evaluate(() => { const sc = document.querySelector('.tv-sc'); return sc ? window.__ev("G.phase + (G.seq && G.seq[G.si] ? (G.seq[G.si].recap ? ':recap' : ':v') : '')") + ' ' + sc.style.transform : ''; }).then(v => TFS.add(v)).catch(() => {}), 120);
  let run = true;
  const pump = (async () => { while (run){ try{ const q = await ev(H, `(()=>{const q=window.__q||[]; window.__q=[]; const tp=NET.peers.get('tvp'); if (tp){ tp.seen=Date.now(); tp.open=true; } return q})()`); if (q.length) await ev(T, `(${JSON.stringify(q)}).forEach(x=>guestMsg(JSON.parse(x))),1`); }catch(e){} await new Promise(r => setTimeout(r, 60)); } })();
  await ev(H, `startMode('stop')`); await H.waitForTimeout(800);
  await ev(H, `G.cfg.review='player'; act({t:'cfg',k:'draw',v:'flip'}); act({t:'start'})`); await T.waitForTimeout(7000);
  await ev(H, `act({t:'go'})`); await T.waitForTimeout(1200);
  // respostas: duas iguais, uma criativa, o resto único
  await ev(H, `(()=>{ const ids=gAll(), L=G.letter; ids.forEach((id,i)=>{ G.ans[id]=G.final.map((c,ci)=> i<2 ? L+'ala'+ci : L+'x'+i+ci); }); MV.ans=G.ans[myId()]; gPush(); })()`);
  await ev(H, `stopNow(NET.roster[1].id)`); await T.waitForTimeout(7000);
  console.log('fase', await ev(T, `G.phase+' '+(G.seq?G.seq.length:'sem seq')`));
  const shot = async n => { await T.screenshot({path: OUT + '/tvst-' + n + '.png'}); };
  await T.waitForTimeout(1500); await shot('00-votando');
  await ev(H, `(()=>{ const it=G.seq[G.si], k=voteCanon(it.ci,it.id)||(it.id+'|'+it.ci); G.marks=G.marks||{}; G.marks[k]={ok:gAll().slice(0,3),bad:gAll().slice(3,4)}; gPush(); })()`); await T.waitForTimeout(900); await shot('01-votos');
  await ev(H, `(()=>{ const it=G.seq[G.si], k=voteCanon(it.ci,it.id)||(it.id+'|'+it.ci); G.vdone=G.vdone||{}; G.vdone[k]=Date.now(); gPush(); })()`);
  for (let i = 0; i < 8; i++){ await T.waitForTimeout(450); await shot('02-veredito' + i); }
  for (let s = 0; s < 4; s++){
    await ev(H, `act({t:'nexts'})`); await T.waitForTimeout(700);
    await ev(H, `(()=>{ const it=G.seq[G.si]; if(!it||it.recap) return; const k=voteCanon(it.ci,it.id)||(it.id+'|'+it.ci); G.marks=G.marks||{}; G.marks[k]={ok:gAll().slice(0,2),bad:[]}; G.vdone=G.vdone||{}; G.vdone[k]=Date.now(); gPush(); })()`);
    await T.waitForTimeout(3500);
  }
  await shot('03-lista');
  console.log(await ev(T, `JSON.stringify({ph:G.phase, si:G.si, k:FXK, box:!!document.querySelector('.tvst-pal')})`));
  run = false; await pump;
  console.log('ajustes de escala distintos:', [...TFS].length, [...TFS].slice(0,14).join(' | '));
  const errs = [...H.errs, ...T.errs]; console.log('erros', JSON.stringify(errs));
  await browser.close(); process.exit(errs.length ? 1 : 0);
})();
