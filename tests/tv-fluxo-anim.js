// Segue o Fluxo na TV: a correnteza (respostas caem, viram o fluxo, peixes pulam nos cartões) em quadros.
// Uso: node tests/tv-fluxo-anim.js [flow|none]   (tira em tests/out/tvfl-<cena>-<n>.png; env W, HT, N)
// Falha com erro de página, ficha presa na tela depois do fim ou cartão fora do palco.
const { launch, wait, URL, OUT } = require('./lib');
(async () => {
  const kind = process.argv[2] || 'flow', N = +process.env.N || 5, b = await launch();
  const H = await (await b.newContext({viewport:{width:420, height:860}})).newPage(), T = await (await b.newContext({viewport:{width:+process.env.W || 1845, height:+process.env.HT || 955}})).newPage();
  for (const p of [H, T]){ p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); }
  await Promise.all([H.goto(URL), T.goto(URL + '#telao')]); await wait(1300);
  const ev = (p, s) => p.evaluate(s => window.__ev(s), s);
  await ev(H, `simStart(${N - 1})`); await wait(700 + N * 380); await ev(H, `(botThink = () => {}, 1)`);
  await ev(H, `(NET.code='4821', window.__q=[], NET.peers.set('tvp', {open:true, st:'idle', card:null, close(){}, send(o){ window.__q.push(JSON.stringify(o)); }}), hostMsg(NET.peers.get('tvp'), {k:'hello', p:{id:'tvX', name:'Telão', tv:true}}), 1)`);
  await ev(T, `(TV.pair && (()=>{const P=TV.pair;TV.pair=null;if(TVC.R)TVC.R.unsub('p/'+P.code);})(), NET.role='guest', NET.host={open:true,send(){}}, NET.code='4821', NET.rules={rev:'together', rvl:'count'}, 1)`);
  let run = true;
  const pump = (async () => { while (run){ try{ const q = await ev(H, `(()=>{const q=window.__q||[]; window.__q=[]; const tp=NET.peers.get('tvp'); if (tp){ tp.seen=Date.now(); tp.open=true; } return q})()`); if (q.length) await ev(T, `(${JSON.stringify(q)}).forEach(x=>guestMsg(JSON.parse(x))),1`); }catch(e){} await wait(50); } })();
  await ev(H, `startMode('fluxo')`); await wait(700); await ev(H, `act({t:'start'})`); await wait(2300);
  const W = kind === 'none' ? ['Pizza','Sushi','Lasanha','Feijoada','Pão de queijo','Açaí','Coxinha','Bolo','Ovo','Milho','Caldo de cana','Tapioca','Sopa','Angu'] : ['Pizza','Lasanha','Pizza','Sushi','Pizza','Pizza','Lasanha','Pão de queijo','Strogonoff de frango com batata','Pizza'];
  const c = await T.context().newCDPSession(T), fr = [];
  c.on('Page.screencastFrame', f => { fr.push({t: f.metadata.timestamp * 1000, d: f.data}); c.send('Page.screencastFrameAck', {sessionId: f.sessionId}).catch(() => {}); });
  await c.send('Page.startScreencast', {format:'jpeg', quality:75, maxWidth:920, maxHeight:920});
  const t0 = Date.now(); await ev(H, `(fluxoAfterReveal(gAll().map((id, i) => ({id, text:${JSON.stringify(W)}[i % ${W.length}]}))), 1)`);
  const at = [500, 1000, 1600, 2300, 2700, 3100, 3700, 4300, 5000, 5800, 6800, 8200]; await wait(8700);
  const st = await T.evaluate(() => { const b = document.querySelector('.flx-tv'), r = b.getBoundingClientRect(); return {on: document.querySelectorAll('.flx-fx,.flx-on').length, fora: [...b.querySelectorAll('.tvf-g,.flx-st')].filter(e => { const q = e.getBoundingClientRect(); return q.left < r.left - 2 || q.right > r.right + 2 || q.top < r.top - 2 || q.bottom > r.bottom + 2; }).length, tf: document.querySelector('.tv-sc').style.transform}; });
  await T.screenshot({path: `${OUT}/tvfl-${kind}-${N}-fim.png`});
  await ev(H, `act({t:'confirm'})`); await wait(2200); await T.screenshot({path: `${OUT}/tvfl-${kind}-${N}-intervalo.png`});
  const sheet = await (await b.newContext({viewport:{width:1500, height:600}})).newPage();
  await sheet.setContent(`<body style="margin:0;background:#333;display:grid;grid-template-columns:repeat(3,auto);width:max-content;gap:6px;padding:6px;font:700 14px sans-serif;color:#fff">${at.map(t => { const l = fr.filter(f => f.t <= t0 + t), f = l[l.length - 1] || fr[0]; return `<div>${t} ms<br><img width=480 src="data:image/jpeg;base64,${f ? f.d : ''}"></div>`; }).join('')}</body>`);
  await sheet.locator('body').screenshot({path: `${OUT}/tvfl-${kind}-${N}.png`});
  run = false; await pump; const errs = [...H.errs, ...T.errs]; console.log(kind, N, JSON.stringify(st), 'quadros', fr.length, 'errs', JSON.stringify(errs));
  await b.close(); process.exit(errs.length || st.on || st.fora ? 1 : 0);
})();
