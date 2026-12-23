const { chromium } = require('playwright');
const OUT = require('./lib').OUT + '/tv-';
(async () => {
  const browser = await chromium.launch();
  const H = await (await browser.newContext({viewport:{width:420,height:860}})).newPage();
  const bT = process.env.NAV ? await require('./lib').launch() : browser;   // NAV= só a TV num navegador antigo
  const T = await (await bT.newContext({viewport:{width:+process.env.W||1920,height:+process.env.HT||1080}})).newPage();
  if (process.env.GRADE) for (const p of [H, T]) await p.addInitScript(require('./lib').GRADE_JS);
  for (const p of [H, T]){ p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); }
  await H.goto(require('./lib').URL + ''); await T.goto(require('./lib').URL + '#telao');
  await H.waitForTimeout(1000); await T.waitForTimeout(1200);
  const ev = (p, s) => p.evaluate(s => window.__ev(s), s);
  await T.screenshot({path: OUT + '00_pair.png'});
  await ev(H, `simStart(5)`); await H.waitForTimeout(1500);
  await ev(H, `(NET.code='4821', NET.peers.set('tvp', {open:true, st:'idle', card:null, close(){}, send(o){ (window.__q ||= []).push(JSON.stringify(o)); }}), hostMsg(NET.peers.get('tvp'), {k:'hello', p:{id:'tvX', name:'Telão', tv:true}}), 1)`);
  await ev(T, `(TV.pair && (()=>{const P=TV.pair;if(!P)return;TV.pair=null;if(TVC.R)TVC.R.unsub('p/'+P.code);})(), NET.role='guest', NET.host={open:true,send(){}}, NET.code='4821', NET.rules={rev:'together', rvl:'count'}, 1)`);
  let run = true;
  (async () => { while (run){ try{ const q = await ev(H, `(()=>{const q=window.__q||[]; window.__q=[]; const tp=NET.peers.get('tvp'); if (tp){ tp.seen=Date.now(); tp.open=true; } return q})()`); if (q.length) await ev(T, `(${JSON.stringify(q)}).forEach(x=>guestMsg(JSON.parse(x))),1`); }catch(e){} await new Promise(r => setTimeout(r, 120)); } })();
  // monitor: nós movidos (reiniciam animações) e ajustes de escala por cena
  await ev(T, `(()=>{ window.__mv=[]; window.__tf={}; const rm=new Map(); new MutationObserver(ms=>ms.forEach(m=>{ m.removedNodes.forEach(n=>rm.set(n,performance.now())); m.addedNodes.forEach(n=>{ if (rm.has(n) && performance.now()-rm.get(n)<80 && n.nodeType===1) window.__mv.push((G&&G.mode+'/'+G.phase)+' '+String(n.className).slice(0,24)+' em '+String(m.target.className).slice(0,20)); }); })).observe(document.querySelector('#tvMain'),{subtree:true,childList:true}); setInterval(()=>{ const w=document.querySelector('.tv-scw:not(.out)'), sc=w&&w.querySelector('.tv-sc'); if(!sc) return; const k=(G?G.mode+'/'+G.phase:'free')+' '+w.dataset.k; (window.__tf[k]=window.__tf[k]||new Set()).add(sc.style.transform); },100); })()`);
  const shot = async (n, w) => { await T.waitForTimeout(w || 1500); await T.screenshot({path: OUT + n + '.png'}); };
  const mode = process.argv[2] || 'all';
  if (mode === 'all' || mode === 'free'){
    await shot('01_free_write', 2500);
    await ev(H, `sendReact && 0`);
    await ev(H, `revealAll()`); await shot('02_cd', 1200); await ev(T, `(()=>{ const ids=gAll(); tvReact(ids[1], REACTS[0]); tvReact(ids[2], REACTS[1]); tvReact(ids[3], REACTS[2]); })()`); await shot('03b_rx', 900); await shot('03_gal', 9000);
    await ev(H, `newRound()`); await H.waitForTimeout(800);
  }
  if (mode === 'all' || mode === 'stop'){
    await ev(H, `startMode('stop')`); await shot('10_stop_lounge', 2500);
    await ev(H, `act({t:'start'})`); await shot('11_stop_draw_a', 900); await shot('12_stop_draw', 2500);
    await ev(H, `act({t:'go'})`); await shot('13_stop_play', 9000);
    await ev(H, `stopNow(NET.roster[2].id)`); await shot('14_stop_stop', 900);
    await H.waitForTimeout(4000); await shot('15_stop_review', 1500);
    await ev(H, `act({t:'ci', d:1})`); await shot('16_stop_review2', 1500);
    await ev(H, `G.ci = G.final.length - 1; act({t:'ci', d:1})`); await shot('17_stop_sum', 2500);
    await ev(H, `act({t:'finish'})`); await shot('18_stop_end', 7000);
    await ev(H, `endMode()`); await H.waitForTimeout(500);
  }
  if (mode === 'all' || mode === 'con'){
    await ev(H, `startMode('con')`); await shot('20_con_lounge', 2000);
    await ev(H, `act({t:'start'})`); await shot('21_con_roll', 2500);
    await ev(H, `act({t:'roll', k:2})`); await shot('22_con_reroll', 1500);
    await ev(H, `act({t:'go'})`); await shot('23_con_write', 6000);
    await ev(H, `cxCollect()`); await shot('24_con_collect', 800);
    await shot('25_con_reveal', 3500); await shot('26_con_reveal2', 2500); await shot('27_con_reveal3', 3000);
    await ev(H, `G.pi = 9; G.ri = G.ord.length; G.cur = null; G.pend = true; gPush(); cxClosePair(); gPush()`); await shot('28_con_score', 2500);
    await ev(H, `act({t:'finish'})`); await shot('29_con_end', 6000);
    await ev(H, `endMode()`); await H.waitForTimeout(500);
  }
  if (mode === 'all' || mode === 'fluxo'){
    await ev(H, `startMode('fluxo')`); await shot('30_fl_lounge', 2000);
    await ev(H, `act({t:'start'})`); await shot('31_fl_write', 6000);
    await ev(H, `revealAll()`); await shot('32_fl_cd', 1200); await shot('33_fl_gal', 9000);
    await shot('34_fl_judge', 4500);
    await ev(H, `act({t:'confirm'})`); await shot('35_fl_break', 2500);
    await ev(H, `G.left = 0; G.phase = 'end'; G.v0 = Date.now(); gPush()`); await shot('36_fl_end', 7000);
  }
  if (mode === 'all' || mode === 'rs'){
    await ev(H, `startMode('rabisco')`); await shot('40_rs_lounge', 2000);
    await ev(H, `act({t:'cfg',k:'rounds',v:1})`); await ev(H, `act({t:'cfg',k:'dt',v:0})`);
    await ev(H, `act({t:'start'})`); await shot('41_rs_deal', 2500);
    await ev(H, `act({t:'dealOk', w:'Tartaruga'})`); await shot('42_rs_draw', 3500);
    for (let i = 0; i < 60 && await ev(H, `G.phase`) === 'step'; i++){
      await ev(H, `(!G.done[myId()] && act(G.step % 2 ? {t:'rsDraw', d: rsScribble()} : {t:'rsGuess', x:'Tartaruga'}), 1)`); await H.waitForTimeout(700);
      if (i === 3) await shot('43_rs_guess', 300);
    }
    await shot('44_rs_rev0', 1800);
    await ev(H, `act({t:'rsPick', i:0})`); await shot('44b_rs_back', 1500);
    for (let k = 0; k < 4; k++){ await ev(H, `act({t:'rsNext'})`); await H.waitForTimeout(1200); if (k === 0) await shot('45a_rs_draw', 1500); }
    await shot('45_rs_rev', 2500);
    await ev(H, `G.rp = G.S + 2; gPush()`); await shot('46_rs_revend', 2500);
    await ev(H, `G.rdone = G.order.map((x, i) => i).slice(0, -1); G.ri = G.order.length - 1; G.rp = G.S + 2; gPush(); act({t:'rsNext'})`); await shot('47_rs_recap', 2500);
    await ev(H, `act({t:'rsRound'})`); await shot('48_rs_end', 7000);
    await ev(H, `endMode()`); await H.waitForTimeout(500);
  }
  const avp = {};
  if (mode === 'all' || mode === 'ss'){
    // componentes do app dentro do Super Senha (avatar centrado e proporcional, regra sem nome): tests/avcheck.js
    const AV = require('./avcheck').avCheck(require('fs').readFileSync(require('./lib').ROOT + '/app.css', 'utf8'));
    const shotS = async (n, w) => { await shot(n, w); for (const [p, nm] of [[T, 'tv'], [H, 'cel']]) for (const x of await ev(p, AV)) (avp[x] = avp[x] || new Set()).add(nm + ':' + n); };
    await ev(H, `startMode('senha')`); await shotS('50_ss_lounge', 2000);
    await ev(H, `Object.assign(G.cfg, {mode:'nt', where:'tv', look:'plate', fmt:'teams', tsize:2, src:['app', 'bag'], bagN:1, bagEnd:'all', enc:false, endm:'turns', turns:1, time:30, fit:'${process.env.FIT || 'std'}'}); gPush()`);   // FIT=fill: letra enchendo a carta (v137)
    await ev(H, `ssBank().then(() => act({t:'ssStart'}))`); await shotS('51_ss_bag', 1500);
    await ev(H, `act({t:'ssBagAdd', w:'Pastel de vento'})`); await H.waitForTimeout(500);
    for (let i = 0; i < 30 && await ev(H, `G.phase`) === 'bag'; i++) await H.waitForTimeout(400);
    await ev(H, `act({t:'ssDraw', mode:'all'})`); await shotS('52_ss_draw', 1800); await shotS('53_ss_draw2', 3500);
    await ev(H, `act({t:'ssDrawSkip'}); act({t:'ssTeamsOk'})`); await shotS('54_ss_prep', 1500);
    await ev(H, `act({t:'ssDev', id: myId()}); act({t:'ssReady'})`); await shotS('55_ss_count', 1500); await shotS('56_ss_plate', 3500);
    await ev(H, `ssMark('o')`); await shotS('57_ss_plate_ok', 700); await ev(H, `ssMark('s')`); await shotS('58_ss_plate_skip', 900);
    await ev(H, `act({t:'ssEndTurn'})`); await shotS('59_ss_vez', 2000);
    for (let i = 0; i < 20 && await ev(H, `G.phase`) !== 'vez'; i++) await H.waitForTimeout(300); // o fim da vez espera marcações atrasadas
    await ev(H, `G.cfg.look = 'pile'; gPush(); act({t:'ssNext'})`); await H.waitForTimeout(800);
    await ev(H, `act({t:'ssDev', id: myId()}); act({t:'ssReady'})`); await shotS('60_ss_pile', 5000);
    await ev(H, `ssMark('o')`); await shotS('61_ss_pile_ok', 500); await shotS('61b_ss_pile_ok', 700); await ev(H, `ssMark('o')`); await ev(H, `ssMark('s')`); await shotS('62_ss_pile_skip', 900);
    await ev(H, `ssFinish(); gPush()`); await shotS('63_ss_end', 7000);
    await ev(H, `endMode()`); await H.waitForTimeout(500);
  }
  run = false;
  console.log('MOVIDOS', await ev(T, `JSON.stringify([...new Set(window.__mv)])`));
  console.log('ESCALAS', await ev(T, `JSON.stringify(Object.entries(window.__tf).filter(([k,v])=>v.size>1).map(([k,v])=>[k,[...v].map(x=>(x.match(/scale\\(([\\d.]+)/)||['','1'])[1])]))`));
  console.log('AVATARES', JSON.stringify(Object.entries(avp).map(([k, v]) => k + ' ← ' + [...v].join(','))));
  console.log('H', H.errs, 'T', T.errs);
  await require('./lib').gradeOut([H, T]);
  if (bT !== browser) await bT.close(); await browser.close();
})();
