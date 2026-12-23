// Adedonha na TV: sorteio da letra e STOP (tests/out/tvdr-*.png)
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
  let run = true;
  const pump = (async () => { while (run){ try{ const q = await ev(H, `(()=>{const q=window.__q||[]; window.__q=[]; const tp=NET.peers.get('tvp'); if (tp){ tp.seen=Date.now(); tp.open=true; } return q})()`); if (q.length) await ev(T, `(${JSON.stringify(q)}).forEach(x=>guestMsg(JSON.parse(x))),1`); }catch(e){} await new Promise(r => setTimeout(r, 60)); } })();
  await ev(H, `startMode('stop')`); await H.waitForTimeout(800);
  await ev(H, `G.cfg.review='player'; act({t:'start'})`);
  await T.waitForTimeout(2500); console.log(await ev(T, `JSON.stringify([...document.querySelectorAll('.tvst-letfx,.tvst-cats,.tvst-sw,.tvst-let')].map(e=>[e.className,Math.round(e.getBoundingClientRect().top),Math.round(e.getBoundingClientRect().height),e.offsetHeight,getComputedStyle(e).marginBottom]).concat([[getComputedStyle(document.querySelector('.tvst-letfx')).transform, getComputedStyle(document.querySelector('#tv')).getPropertyValue('--z')]]))`));
  for (let i = 0; i < 16; i++){ await T.waitForTimeout(450); await T.screenshot({path: OUT + '/tvdr-' + String(i).padStart(2, '0') + '.png'}); }
  await ev(H, `act({t:'go'})`); await T.waitForTimeout(1500);
  await ev(H, `stopNow(NET.roster[1].id)`);
  for (let i = 0; i < 8; i++){ await T.waitForTimeout(300); await T.screenshot({path: OUT + '/tvdr-stop' + i + '.png'}); }
  run = false; await pump;
  const errs = [...H.errs, ...T.errs]; console.log('erros', JSON.stringify(errs));
  await browser.close(); process.exit(errs.length ? 1 : 0);
})();
