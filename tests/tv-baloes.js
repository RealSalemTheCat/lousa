// Balões do telão: atividade (escrevendo, desenhando, apagando) aparece onde faz sentido e some com "esconder andamento".
const { chromium } = require('playwright');
const { URL, OUT } = require('./lib');
(async () => {
  const b = await chromium.launch();
  const H = await (await b.newContext({viewport:{width:420,height:860}})).newPage();
  const T = await (await b.newContext({viewport:{width:1842,height:970}})).newPage();
  const errs = []; for (const p of [H, T]) p.on('pageerror', e => errs.push(e.message));
  await H.goto(URL); await T.goto(URL + '#telao'); await H.waitForTimeout(900); await T.waitForTimeout(900);
  const ev = (p, s) => p.evaluate(s => window.__ev(s), s);
  let bad = 0; const espera = async (x, ms) => { for (const t = Date.now(); Date.now() - t < ms;){ if (await x()) return true; await T.waitForTimeout(80); } return false; }, fase = m => espera(() => ev(T, `!!G && G.mode + G.phase === '${m}'`), 9000);
  const ok = (c, m) => { console.log(c ? 'ok     ' : 'FALHOU ', m); if (!c) bad++; };
  await ev(H, `simStart(6)`); await H.waitForTimeout(2500);
  await ev(H, `(NET.code='4821', window.__q=[], NET.peers.set('tvp', {open:true, st:'idle', card:null, close(){}, send(o){ window.__q.push(JSON.stringify(o)); }}), hostMsg(NET.peers.get('tvp'), {k:'hello', p:{id:'tvX', name:'Telão', tv:true}}), 1)`);
  await ev(T, `(TV.pair && (()=>{TV.pair=null})(), NET.role='guest', NET.host={open:true,send(){}}, NET.code='4821', NET.hostSeen=Date.now(), 1)`);
  let run = true;
  const pump = (async () => { while (run){ try{ const q = await ev(H, `(()=>{const q=window.__q||[]; window.__q=[]; const tp=NET.peers.get('tvp'); if (tp){ tp.seen=Date.now(); tp.open=true; } return q})()`); if (q.length) await ev(T, `(${JSON.stringify(q)}).forEach(x=>guestMsg(JSON.parse(x))),(NET.hostSeen=Date.now()),1`); }catch(e){} await new Promise(r => setTimeout(r, 100)); } })();
  const n = () => T.evaluate(() => document.querySelectorAll('.tvw-st.on, #tvSay.on').length);
  const id = await ev(H, `NET.roster[2].id`);
  // a mesa fica quieta: as frases que os bots soltam por conta própria mudavam a conta a cada vez. Só vale o que o teste manda
  await ev(H, `(SIM.bots.forEach(b => { b.t.forEach(clearTimeout); b.t = {push: i => clearTimeout(i), forEach(){}}; }), 1)`);
  await T.waitForTimeout(300); await espera(async () => await n() === 0, 7000);   // frase da lousa livre que já estava na faixa (dura 5 s)
  // Adedonha: só o que é do jogo, sem balão de "escrevendo"
  await ev(H, `startMode('stop')`); await ev(H, `act({t:'start'})`); await H.waitForTimeout(2500); await ev(H, `act({t:'go'})`); ok(await fase('stopplay'), 'a TV chega à escrita da Adedonha'); await T.waitForTimeout(400);
  await ev(T, `tvSay('${id}','typing')`); await T.waitForTimeout(300);
  ok(await n() === 0, 'na Adedonha ninguém vê "escrevendo" na TV');
  await ev(H, `endMode()`); await H.waitForTimeout(500);
  // Segue o Fluxo: a escrita mostra a brincadeira
  await ev(H, `startMode('fluxo')`); await ev(H, `act({t:'start'})`); ok(await fase('fluxowrite'), 'a TV chega à escrita do Segue o Fluxo'); await T.waitForTimeout(1300);
  for (const s of ['typing', 'drawing', 'erasing']) { await ev(T, `tvSay(NET.roster[${['typing','drawing','erasing'].indexOf(s) + 1}].id,'${s}')`); await T.waitForTimeout(1300); }
  await T.waitForTimeout(900);
  { const k = await n(); ok(k === 3, 'no Fluxo aparecem frases de atividade nas cartas (3): ' + k); }
  await T.screenshot({path: OUT + '/tvb-baloes.png'});
  const txt = await T.evaluate(() => [...document.querySelectorAll('.tvw-st.on, #tvSay.on')].map(x => x.textContent));
  console.log('  textos:', JSON.stringify(txt));
  await espera(async () => await n() === 0, 7000);
  await ev(H, `tvCtlSet('priv', 1)`); await T.waitForTimeout(1200);
  await ev(T, `tvSay(NET.roster[1].id,'typing')`); await T.waitForTimeout(300);
  ok(await n() === 0, 'com "esconder andamento" os frases de atividade não aparecem');
  ok(await T.evaluate(() => document.querySelectorAll('.tvw.anon').length > 0 && !document.querySelector('.tvw .tv-av')), 'cartas viradas, sem rosto nem nome');
  await T.screenshot({path: OUT + '/tvb-anon.png'});
  run = false; await pump;
  console.log('erros', JSON.stringify(errs)); if (errs.length) bad++;
  await b.close(); process.exit(bad ? 1 : 0);
})();
