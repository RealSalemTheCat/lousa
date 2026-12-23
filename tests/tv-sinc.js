// Sincronia entre celular e TV: relógios diferentes (celular -2,3 s, TV +4,1 s) e a TV com rede lenta (ida 700 ms, volta 200 ms).
// Mede (1) se cada um estima bem o relógio do anfitrião e (2) quanto o pódio (cerimônia) está adiantado/atrasado entre os dois.
// Uso: node tests/tv-sinc.js
const { pair, launch } = require('./netlib');
const { URL } = require('./lib');
const SK_G = -2300, SK_T = 4100, UP = 200, DOWN = 700;
(async () => {
  const b = await launch();
  const P = await pair(b, { bots: 3 }), { H, Gp } = P;
  const T = await (await b.newContext({ viewport: { width: 1920, height: 1080 } })).newPage(); T.errs = [];
  T.on('pageerror', e => T.errs.push(e.message));
  const skew = (p, ms) => p.evaluate(ms => { const o = Date.now.bind(Date); Date.now = () => o() + ms; }, ms);
  await T.goto(URL + '#telao'); await T.waitForTimeout(1200);
  await skew(Gp, SK_G); await skew(T, SK_T);
  const ev = (p, s) => p.evaluate(s => window.__ev(s), s);
  await ev(H, `(NET.code='4821', window.__q=[], NET.peers.set('tvp', {open:true, st:'idle', card:null, close(){}, send(o){ window.__q.push(JSON.stringify(o)); }}), 1)`);
  await T.exposeFunction('__toHost', j => { setTimeout(() => H.evaluate(j => window.__ev(`hostMsg(NET.peers.get('tvp'), ${j})`), j).catch(() => {}), UP); });
  await ev(T, `(TV.pair && (()=>{const P=TV.pair;if(!P)return;TV.pair=null;if(TVC.R)TVC.R.unsub('p/'+P.code);})(), NET.role='guest', NET.host={open:true,send:o=>window.__toHost(JSON.stringify(o))}, NET.code='4821', NET.rules={rev:'together', rvl:'count'}, 1)`);
  let run = true;
  (async () => { while (run){ const q = await ev(H, `(()=>{const q=window.__q||[]; window.__q=[]; const tp=NET.peers.get('tvp'); if (tp){ tp.seen=Date.now(); tp.open=true; } return q})()`).catch(() => []);
    for (const j of q) setTimeout(() => T.evaluate(j => window.__ev(`guestMsg(${j})`), j).catch(() => {}), DOWN); await new Promise(r => setTimeout(r, 60)); } })();
  await ev(H, `hostMsg(NET.peers.get('tvp'), {k:'hello', p:{id:'tvX', name:'Telão', tv:true}})`);
  await P.wire(); await ev(T, `hostSend({k:'hello', p:{id:'tvX', name:'Telão', tv:true}}); clockSync()`);
  await H.waitForTimeout(4500);
  const off = async p => JSON.parse(await ev(p, `JSON.stringify({off:Math.round(NET.off), ok:NET.offOk, rtt:Math.round(NET.rtt)})`));
  const g = await off(Gp), t = await off(T);
  console.log('celular: relógio do anfitrião estimado', g.off, '(certo:', -SK_G + ')', 'rtt', g.rtt);
  console.log('TV     : relógio do anfitrião estimado', t.off, '(certo:', -SK_T + ')', 'rtt', t.rtt);
  console.log('erro celular', Math.abs(g.off + SK_G), 'ms · erro TV', Math.abs(t.off + SK_T), 'ms');
  // pódio: começa no mesmo instante nos dois?
  for (const p of [H, Gp, T]) await ev(p, 'PF.fail = 1');   // a conta é do fim simples; a final em 3D parte da mesma hora (G.v0)
  await ev(H, `startMode('stop')`); await H.waitForTimeout(600);
  await ev(H, `gAll().forEach((id,i)=>{ G.totals[id]=[58,47,31,22][i]||2; }); G.round=3; G.phase='end'; G.v0=Date.now(); gPush()`);
  await H.waitForTimeout(1800);
  const el = p => ev(p, `Math.round(performance.now() - (MV.cerAt && MV.cerAt[G.v0] || 0))`);
  const [eh, eg, et] = await Promise.all([el(H), el(Gp), el(T)]);
  console.log('pódio há (ms): anfitrião', eh, '· celular', eg, '· TV', et, '→ diferença celular', Math.abs(eg - eh), 'TV', Math.abs(et - eh));
  run = false;
  await b.close(); process.exit(T.errs.length ? 1 : 0);
})();
