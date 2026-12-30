// Aba Rodada durante um jogo com tempo próprio: não oferece "Iniciar" nem as regras da lousa, e o que ela mostra não encerra a fase.
//  INICIAR  a aba oferece começar o tempo da lousa   FASE  o jogo mudou de fase   TEMPO  − e + não ajustam a escrita do Conexões   LIVRE  sem jogo, "Iniciar" sumiu
// Uso: node tests/rodada.js   (quadros tests/out/rodada-*.png; SCH=light)
const { launch, phone, room, done, wait } = require('./lib');
(async () => {
  const b = await launch(), F = [], H = await phone(b, { scheme: process.env.SCH || 'dark' }); await room(H, 4);
  const has = q => H.evaluate(q => !!document.querySelector('#sheet ' + q), q), ab = async m => { await H.ev(`(openSheet('room','rodada'),1)`); await wait(700); await H.shot('rodada-' + m); };
  await H.ev(`(closeSheet(),1)`); await ab('livre'); if (!await has('[data-g=startT]')) F.push('LIVRE'); await H.ev(`(closeSheet(),1)`);
  for (const m of ['stop', 'con', 'rabisco', 'senha', 'impostor', 'cara', 'traco', 'fluxo']){
    await H.ev(`(startMode('${m}'),botThink=()=>{},1)`); await wait(900);
    if (m === 'con'){ await H.ev(`(G.cfg.time=120,act({t:'start'}),1)`); await wait(4200); await H.ev(`(act({t:'roll',k:1}),1)`); await wait(1800); await H.ev(`(act({t:'go'}),1)`); await wait(900); }
    const ph = await H.ev(`G.phase`); await ab(m); const ini = await has('[data-g=startT]'); if (ini !== (m === 'fluxo')) F.push('INICIAR ' + m);
    if (m === 'con'){
      if (ph !== 'write') F.push('FASE con não chegou à escrita: ' + ph);
      const t = await H.ev(`tmLeft()`); await H.click('#sheet [data-g=tplus]'); await wait(300); if (await H.ev(`tmLeft()`) < t + 3000) F.push('TEMPO +');
      await H.click('#sheet [data-g=stopT]'); await wait(500); if (await H.ev(`TM.run`)) F.push('TEMPO parar'); await H.shot('rodada-con-parado');
    }
    if (await H.ev(`G.phase`) !== ph) F.push(`FASE ${m}: ${ph} → ${await H.ev(`G.phase`)}`);
    await H.ev(`(closeSheet(),1)`); await wait(500);
  }
  H.errs.push(...F); await done(b, [H]);
})();
