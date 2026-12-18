// Sorteio do Conexões na TV (dados ou DECK=1 cartas): quadros em tests/out/tvroll-*.png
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
  const deck = process.env.DECK ? `G.cfg.roll='deck';` : '';
  await ev(H, `startMode('con')`); await T.waitForTimeout(800); await ev(H, deck + `G.cfg.roll=${process.env.DECK ? "'deck'" : "'dice'"}; gPush()`);
  await ev(H, `act({t:'start'})`);
  for (let i = 0; i < 14; i++){ await T.waitForTimeout(i < 3 ? 250 : 500); await T.screenshot({path: OUT + '/tvroll-' + String(i).padStart(2, '0') + '.png'}); }
  console.log(await ev(T, `JSON.stringify({ph:G.phase, box:!!document.querySelector('.tvrl'), ready:!!document.querySelector('#cxRoll.ready'), k:FXK, pairs:document.querySelectorAll('#tvRp .tvx-pr').length})`));
  const samp = `JSON.stringify((()=>{const b=document.querySelector('.tvcx-box'),r=b.getBoundingClientRect(),m=document.querySelector('.tv-main').getBoundingClientRect(),sc=document.querySelector('.tv-sc');return [Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height),Math.round(m.height),sc&&sc.style.transform||'']})())`;
  for (const act of [`act({t:'roll', k:2})`, `act({t:'roll'})`]){
    await ev(H, act); const out = []; for (let i = 0; i < 40; i++){ await T.waitForTimeout(100); out.push(await ev(T, samp)); }
    const u = [...new Set(out)]; console.log(act, u.length, u.slice(0, 6).join(' | '));
  }
  run = false; await pump;
  const errs = [...H.errs, ...T.errs]; console.log('erros', JSON.stringify(errs));
  await browser.close(); process.exit(errs.length ? 1 : 0);
})();
