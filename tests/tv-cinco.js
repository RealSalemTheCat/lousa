// Os 5 segundos finais no Telão: o pulso vermelho das bordas e o número grande aparecem de 5 a 2 em toda fase com o tempo da sala, e os dois
// somem quando o tempo para antes do fim (a mesa terminou), quando é pausado e quando o jogo muda. No Impostor, a vez da dica não tem número.
// Falha com CONTAGEM, PULSO (não acendeu), PRESO (ficou aceso) e ERRO. Uso: node tests/tv-cinco.js [livre,stop,fluxo,con,rabisco,palpite,impostor,ultima,cara,traco]
// (N=12 mesa, FOTOS=1 grava tests/out/cinco-*.png)
const { launch, hostTv, wait, OUT } = require('./lib');
// cada fase: passos do anfitrião ([código, espera em ms]) até a tela com tempo
const m=(k,c)=>`(startMode('${k}'),Object.assign(G.cfg,${c}),1)`;
const F={livre:[],stop:[[m('stop','{time:90,ncat:5}'),900],[`(act({t:'start'}),1)`,9000],[`(act({t:'go'}),1)`,1800]],
fluxo:[[`(S.g.revMode='timer',startMode('fluxo'),1)`,900],[`(act({t:'start'}),1)`,4000]],
con:[[m('con',`{time:90}`),900],[`(act({t:'start'}),1)`,6500],[`(act({t:'go'}),1)`,1800]],
rabisco:[[m('rabisco',`{src:'app',pick:'dice',dt:60,gt:30}`),600],[`(act({t:'start'}),1)`,900],[`(gAll().forEach(id=>rsAct(id,{t:'dealOk',w:'Tartaruga'},id===myId())),gPush(),1)`,3000]],
palpite:[[m('rabisco',`{src:'app',pick:'dice',dt:60,gt:30}`),600],[`(act({t:'start'}),1)`,900],[`(gAll().forEach(id=>rsAct(id,{t:'dealOk',w:'Tartaruga'},id===myId())),gPush(),1)`,2500],[`(gAll().forEach(id=>{if(!G.done[id])rsAct(id,{t:'rsDraw',d:rsScribble()},false)}),gPush(),1)`,3000]],
impostor:[[`labRun('imvote'),1`,5500]],ultima:[[`labRun('imlast'),1`,5500]],cara:[[`labRun('caask'),1`,6500]],traco:[[`labRun('tcquase'),1`,5000]]};
(async () => {
  const b = await launch(), bad = [], fila = (process.argv[2] || Object.keys(F).join()).split(',');
  const um = async k => {
    const fail = x => bad.push(`${k}: ${x}`), { H, T, end } = await hostTv(b, { n: +process.env.N || 5, lat: 400 }); await H.ev('(botThink = () => {}, 1)');
    for (const [x, ms] of F[k]){ await H.ev(x); await wait(ms); }
    const ver = () => T.ev(`(() => { const n = [...document.querySelectorAll('.tp-bn')].pop(); return {s: TM.run ? Math.ceil(tmLeft() / 1000) : 0, n: n ? +n.textContent : 0, h: document.querySelector('#tv').classList.contains('hot')}; })()`);
    const conta = async ms => { const N = new Set(), P = new Set(), t = Date.now(); let foto = process.env.FOTOS; while (Date.now() - t < ms){ const v = await ver(); if (v.n) N.add(v.n); if (v.h) P.add(v.s); if (v.s === 3 && v.n === 3 && foto){ foto = 0; await wait(450); await T.screenshot({ path: `${OUT}/cinco-${k}.png` }); } await wait(120); } return [N, P]; };
    const some = async q => { await wait(1300); const v = await ver(); if (v.h || v.n) fail(`PRESO ${q} ${JSON.stringify(v)}`); };
    await H.ev('(startTimer(7000, false, 60000), 1)'); const [N, P] = await conta(5900);
    for (const s of [5, 4, 3, 2]){ if (!N.has(s)) fail(`CONTAGEM sem o ${s}`); if (!P.has(s)) fail(`PULSO apagado no ${s}`); }
    await H.ev('(stopTimer(), 1)'); await some('parou');
    await H.ev('(startTimer(4500, false, 60000), 1)'); await wait(1200); await H.ev('(pauseTimer(), 1)'); await wait(1300); if ((await ver()).h) fail('PRESO pausado');
    await H.ev('(stopTimer(), startTimer(4500, false, 60000), 1)'); await wait(1200); await H.ev(`(startMode('${k === 'con' ? 'stop' : 'con'}'), 1)`); await some('trocou de jogo');
    if (H.errs.length || T.errs.length) fail('ERRO ' + JSON.stringify([H.errs, T.errs])); console.log(k, [...N].join(' ')); await end(); await H.context().close(); await T.context().close();
  };
  await Promise.all([0, 1, 2].map(async () => { for (let k; (k = fila.shift());) await um(k).catch(e => bad.push(`${k}: ERRO ${e.message.slice(0, 200)}`)); }));
  console.log('com problema:', JSON.stringify(bad, null, 1)); await b.close(); process.exit(bad.length ? 1 : 0);
})();
