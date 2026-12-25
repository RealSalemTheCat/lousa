// Telão: a frase de quem escreve ou desenha some na hora em que o jogo começa ou muda de fase, e só nessa hora.
// Falha com SOBRA (frase do momento anterior ainda na tela) e SUMIU (frase que devia continuar foi apagada).
const { chromium } = require('playwright');
const { URL, OUT } = require('./lib');
(async () => {
  const b = await chromium.launch();
  const H = await (await b.newContext({viewport:{width:420,height:860}})).newPage();
  const errs = []; let bad = 0;
  const ok = (c, m, e) => { console.log(c ? 'ok     ' : 'FALHOU ' + e, m); if (!c) bad++; };
  const ev = (p, s) => p.evaluate(s => window.__ev(s), s);
  const T = await (await b.newContext({viewport:{width:1842,height:970}, colorScheme: process.env.SCH || 'dark'})).newPage();
  for (const p of [H, T]) p.on('pageerror', e => errs.push(e.message));
  await H.goto(URL); await T.goto(URL + '#telao'); await H.waitForTimeout(900); await T.waitForTimeout(900);
  await ev(H, `simStart(5)`); await H.waitForTimeout(1500);
  // os bots ficam calados e parados: só fala e só joga quem o teste manda
  await ev(H, `(SIM.bots.forEach(b => { (b.timers || []).forEach(i => clearTimeout(i)); b.timers = {push: i => clearTimeout(i), forEach(){}, length: 0}; }), 1)`);
  await ev(H, `(NET.code='4821', window.__q=[], NET.peers.set('tvp', {open:true, st:'idle', card:null, close(){}, send(o){ window.__q.push(JSON.stringify(o)); }}), hostMsg(NET.peers.get('tvp'), {k:'hello', p:{id:'tvX', name:'Telão', tv:true}}), 1)`);
  await ev(T, `(TV.pair=null, NET.role='guest', NET.host={open:true,send(){}}, NET.code='4821', NET.hostSeen=Date.now(), 1)`);
  let run = true;
  const pump = (async () => { while (run){ try{ const q = await ev(H, `(()=>{const q=window.__q||[]; window.__q=[]; const tp=NET.peers.get('tvp'); if (tp){ tp.seen=Date.now(); tp.open=true; } return q})()`); if (q.length) await ev(T, `(${JSON.stringify(q)}).filter(x=>JSON.parse(x).k!=='act').forEach(x=>guestMsg(JSON.parse(x))),(NET.hostSeen=Date.now()),1`); }catch(e){} await new Promise(r => setTimeout(r, 60)); } })();
  const fase = async f => { for (let i = 0; i < 100; i++){ if (await ev(T, `G ? G.mode + G.phase : 'free'`) === f) { await T.waitForTimeout(250); return; } await T.waitForTimeout(60); } throw new Error('a TV não chegou a ' + f + ': ' + await ev(T, `G ? G.mode + G.phase : 'free'`)); };
  // o que está visível: a faixa do rodapé e as frases dentro das cartas
  const frases = () => T.evaluate(() => [...document.querySelectorAll('.tv-scw:not(.out) .tvw-st.on, #tvSay.on')].map(x => x.textContent.trim()));
  const diz = async (i, s) => { await ev(T, `(TV.say={}, TV.sayAt=0, tvSay(NET.roster[${i}].id,'${s}'), 1)`); await T.waitForTimeout(150); const f = await frases(); if (!f.length) { ok(false, `a frase de "${s}" devia aparecer`, 'SUMIU'); } return f; };
  try {
    await fase('free');
    for (const [m, prim] of [['stop','setup'], ['con','setup'], ['fluxo','setup'], ['rabisco','setup'], ['senha','setup']]){
      const f = await diz(1, 'typing');
      await ev(H, `startMode('${m}')`); await fase(m + prim);
      const g = await frases(); ok(!g.length, `lousa livre → ${m}: "${f[0]}" sai quando o jogo abre ${g.length ? JSON.stringify(g) : ''}`, 'SOBRA');
      if (m === 'stop') await T.screenshot({path: OUT + `/tvfr-${process.env.SCH || 'dark'}.png`});
      await ev(H, `endMode()`); await fase('free');
    }
    // quem entra na sala continua anunciado, mesmo que o jogo comece
    await diz(2, 'join'); await ev(H, `startMode('stop')`); await fase('stopsetup');
    ok((await frases()).length === 1, '"entrou na sala" continua quando o jogo abre', 'SUMIU');
    await ev(H, `endMode()`); await fase('free'); await T.waitForTimeout(5200);
    // no Segue o Fluxo a frase vive na escrita, resiste a redesenho e sai com a fase
    await ev(H, `startMode('fluxo')`); await fase('fluxosetup'); await ev(H, `act({t:'start'})`); await fase('fluxowrite'); await T.waitForTimeout(3000);   // a passagem da preparação para a partida cobre a TV no começo
    await diz(1, 'drawing'); await ev(H, `gPush()`); await T.waitForTimeout(1500);
    ok((await frases()).length === 1, 'na mesma fase a frase continua depois de redesenhar', 'SUMIU');
    await diz(2, 'typing'); await ev(H, `(G.left = 0, G.phase = 'end', G.v0 = Date.now(), gPush(), 1)`); await fase('fluxoend');
    ok(!(await frases()).length && await ev(T, `!TV.says && !TV.feed`), 'mudou de fase: a frase sai', 'SOBRA');
    // e sem mudança nenhuma ela some sozinha aos 5 s
    await ev(H, `endMode()`); await fase('free'); await diz(3, 'typing'); await T.waitForTimeout(2500);
    ok((await frases()).length === 1, 'na lousa livre a frase dura o tempo de sempre', 'SUMIU');
    await T.waitForTimeout(4200); ok(!(await frases()).length, 'e some sozinha depois', 'SOBRA');
  } catch (e) { console.log('FALHOU ', e.message); bad++; }
  run = false; await pump;
  console.log('errs', JSON.stringify(errs)); if (errs.length) bad++;
  await b.close(); process.exit(bad ? 1 : 0);
})();
