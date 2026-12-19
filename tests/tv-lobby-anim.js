// Sala de espera na TV: entrada e saída de jogadores (tests/out/tvlb-*.png)
// Uso: node tests/tv-con-anim.js   (imagens em tests/out/tvca-*.png)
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
  let run = true;
  const pump = (async () => { while (run){ try{ const q = await ev(H, `(()=>{const q=window.__q||[]; window.__q=[]; const tp=NET.peers.get('tvp'); if (tp){ tp.seen=Date.now(); tp.open=true; } return q})()`); if (q.length) await ev(T, `(${JSON.stringify(q)}).forEach(x=>guestMsg(JSON.parse(x))),1`); }catch(e){} await new Promise(r => setTimeout(r, 60)); } })();
  await T.waitForTimeout(2500); await T.screenshot({path: OUT + '/tvlb-0.png'});
  await ev(H, `simAddBot()`);
  for (let i = 1; i <= 4; i++){ await T.waitForTimeout(260); await T.screenshot({path: OUT + '/tvlb-in' + i + '.png'}); }
  await T.waitForTimeout(1500);
  await ev(H, `(()=>{const id=gAll().slice(-1)[0]; const pe=[...NET.peers.values()].find(p=>p.card&&p.card.id===id); if(pe){pe.open=false; pushRoster();} else if (window.simDrop) simDrop(id); return !!pe})()`);
  for (let i = 1; i <= 5; i++){ await T.waitForTimeout(220); await T.screenshot({path: OUT + '/tvlb-out' + i + '.png'}); }
  await T.waitForTimeout(1200);
  // várias pessoas ao mesmo tempo: entram em fila, sem se embolar
  for (let i = 0; i < 4; i++){ await ev(H, `simAddBot()`); await H.waitForTimeout(40); }
  for (let i = 1; i <= 14; i++){ await T.waitForTimeout(110); await T.screenshot({path: OUT + '/tvlb-burst' + String(i).padStart(2, '0') + '.png'}); }
  await T.waitForTimeout(1200); await T.screenshot({path: OUT + '/tvlb-fim.png'});
  console.log(await ev(T, `document.querySelectorAll('.tvlb-p').length`));
  run = false; await pump;
  const errs = [...H.errs, ...T.errs]; console.log('erros', JSON.stringify(errs));
  await browser.close(); process.exit(errs.length ? 1 : 0);
})();
