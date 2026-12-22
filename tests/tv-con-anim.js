// Conexões na TV: o palco da revelação é o do celular ampliado. Captura quadros da revelação (carta, carimbo, match, voto).
// Uso: node tests/tv-con-anim.js   (imagens em tests/out/tvca-*.png)
const { chromium } = require('playwright');
const { URL, OUT, PTS_JS } = require('./lib');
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
  const TFS = new Set(); setInterval(() => T.evaluate(() => { const sc = document.querySelector('.tv-sc'); return sc ? sc.style.transform : ''; }).then(v => TFS.add(v)).catch(() => {}), 120);
  let run = true;
  const pump = (async () => { while (run){ try{ const q = await ev(H, `(()=>{const q=window.__q||[]; window.__q=[]; const tp=NET.peers.get('tvp'); if (tp){ tp.seen=Date.now(); tp.open=true; } return q})()`); if (q.length) await ev(T, `(${JSON.stringify(q)}).forEach(x=>guestMsg(JSON.parse(x))),1`); }catch(e){} await new Promise(r => setTimeout(r, 60)); } })();
  await ev(H, `startMode('con')`); await ev(H, `act({t:'start'})`); await T.waitForTimeout(2000); await ev(H, `act({t:'go'})`); await T.waitForTimeout(5500);
  await ev(H, `G.cfg.vote='live'; gAll().forEach((id,i)=>{G.ans[id]=Array.from({length:10},(_,k)=>(i<3||k%2?'Avião':'Coisa '+i+k))}); MV.cxa=Array(10).fill('Avião'); G.done=gAll().slice(); cxCollect()`);
  await T.waitForTimeout(2600);
  await ev(H, `G.ans={}; gAll().forEach((id,i)=>{G.ans[id]=Array.from({length:10},(_,k)=>(i<3||k%2?'Avião':'Coisa '+i+k))}); G.order=gAll().slice(); cxStartPair(); gPush()`);
  await T.evaluate(PTS_JS); // moedas e pontos não podem ser cortados na TV
  // espera o primeiro match e tira quadros densos dele; antes, alguns quadros do voto e do veredito
  let n = 0, hit = 0, t0 = Date.now();
  while (Date.now() - t0 < 70000 && n < 90){
    const st = await ev(T, `G.cur ? G.cur.st : ''`);
    if (st === 'match' && !hit) hit = 1;
    if (n % 6 === 0) console.log(n, await ev(T, `JSON.stringify([G.pi,G.ri,G.cur&&G.cur.st,G.pend,(G.groups||[]).map(g=>g.who.length)])`));
    await T.screenshot({path: OUT + '/tvca-' + String(n++).padStart(2, '0') + '.png'});
    if (hit && n > 0 && (await ev(T, `G.cur ? G.cur.st : ''`)) !== 'match') break;
    await ev(H, `G.phase==='reveal' && !G.cur ? act({t: G.pend ? 'next' : 'rev'}) : 0`); await T.waitForTimeout(hit ? 120 : 900);
  }
  console.log('quadros', n, 'match', hit);
  // continua até o par fechar e tira o quadro com a lista cheia
  const t1 = Date.now();
  while (Date.now() - t1 < 70000 && !(await ev(T, `!!G.pend`))){ await ev(H, `G.phase==='reveal' && !G.cur && !G.pend ? act({t:'rev'}) : 0`); await T.waitForTimeout(500); }
  await T.waitForTimeout(1500); await T.screenshot({path: OUT + '/tvca-lista.png'});
  console.log('ord', await ev(H, `JSON.stringify([gAll().length, Object.keys(G.ans).length, (G.ord||[]).length, (G.order||[]).length])`));
  const info = await ev(T, `JSON.stringify({ph:G.phase, st:G.cur&&G.cur.st, k:FXK, box:!!document.querySelector('.tvcxp'), groups:(G.groups||[]).length})`);
  console.log(info);
  run = false; await pump;
  console.log('ajustes de escala distintos:', [...TFS].length, [...TFS].slice(0,6).join(' | '));
  const pts = await T.evaluate(() => window.__pts); console.log('pontos', JSON.stringify(pts.seen), Object.keys(pts.cut).length ? 'CORTA ' + JSON.stringify(pts.cut) : 'ok');
  Object.entries(pts.cut).forEach(([k, n]) => T.errs.push(`CORTA ${k} ${n}px`)); Object.keys(pts.out).forEach(k => T.errs.push('FORA ' + k));
  const errs = [...H.errs, ...T.errs]; console.log('erros', JSON.stringify(errs));
  await browser.close(); process.exit(errs.length ? 1 : 0);
})();
