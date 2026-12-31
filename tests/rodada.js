// Aba Rodada durante um jogo com tempo próprio: não oferece "Iniciar" nem as regras da lousa, e o que ela mostra não encerra a fase.
//  INICIAR  a aba oferece começar o tempo da lousa   FASE  o jogo mudou de fase   TEMPO  − e + não ajustam a escrita do Conexões   LIVRE  sem jogo, "Iniciar", Revelar ou Nova rodada sumiu
//  REVELA  ação da lousa livre (Revelar, Nova rodada, Mostrar) dentro de um jogo que não a usa, ou revelar mexeu na sala
//  VIDRO  botão com fundo semitransparente na Sala, nos Ajustes, na preparação ou no jogo
// Uso: node tests/rodada.js   (quadros tests/out/rodada-*.png; SCH=light)
const { launch, phone, room, done, wait } = require('./lib');
(async () => {
  const b = await launch(), F = [], H = await phone(b, { scheme: process.env.SCH || 'dark' }); await room(H, 4);
  const has = q => H.evaluate(q => !!document.querySelector('#sheet ' + q), q), ab = async m => { await H.ev(`(openSheet('room','rodada'),1)`); await wait(700); await H.shot('rodada-' + m); };
  const vidro = async onde => { const l = await H.evaluate(() => [...document.querySelectorAll('#sheet button,.mode button,.cfm button')].filter(e => e.offsetWidth).filter(e => { const m = getComputedStyle(e).backgroundColor.match(/(?:rgba\(.*, |\/ )([\d.]+)\)$/); return m && +m[1] > 0 && +m[1] < 1; }).map(e => e.className)); if (l.length) F.push(`VIDRO ${onde}: ${[...new Set(l)].join(' | ')}`); };
  for (const w of ['settings', 'theme', 'player', 'lab']){ await H.ev(`(closeSheet('now'),openSheet('${w}'),1)`); await wait(500); await vidro(w); }
  for (const w of ['sala', 'modos', 'placar']){ await H.ev(`(closeSheet('now'),openSheet('room','${w}'),1)`); await wait(500); await vidro('sala ' + w); if (w === 'modos') for (const q of ['startT', 'reveal', 'round']) if (!await has(`[data-g=${q}]`)) F.push('LIVRE ' + q); }
  await H.ev(`(closeSheet(),1)`); await ab('livre'); if (!await has('[data-g=startT]')) F.push('LIVRE'); await H.ev(`(closeSheet(),1)`);
  for (const m of ['stop', 'con', 'rabisco', 'senha', 'impostor', 'cara', 'traco', 'fluxo']){
    await H.ev(`(startMode('${m}'),botThink=()=>{},1)`); await wait(900); await vidro('preparação ' + m);
    if (m === 'con'){ await H.ev(`(G.cfg.time=120,act({t:'start'}),1)`); await wait(4200); await H.ev(`(act({t:'roll',k:1}),1)`); await wait(1800); await H.ev(`(act({t:'go'}),1)`); await wait(900); }
    const ph = await H.ev(`G.phase`); await ab(m); const ini = await has('[data-g=startT]'); if (ini !== (m === 'fluxo')) F.push('INICIAR ' + m);
    await H.ev(`(gGo('modos'),1)`); await wait(450); await vidro('Jogar em ' + m);
    if (await has('[data-g=round]') || m !== 'fluxo' && await has('[data-g=reveal],#sheet [data-g=collect]')) F.push('REVELA botão em ' + m);
    if (m !== 'fluxo'){ await H.ev(`(revealAll(),newRound(),1)`); await wait(100); if (await H.ev(`NET.phase`) !== 'writing') F.push('REVELA mexeu na sala em ' + m); }
    if (m === 'con'){
      if (ph !== 'write') F.push('FASE con não chegou à escrita: ' + ph);
      const t = await H.ev(`tmLeft()`); await H.click('#sheet [data-g=tplus]'); await wait(300); if (await H.ev(`tmLeft()`) < t + 3000) F.push('TEMPO +');
      await H.click('#sheet [data-g=stopT]'); await wait(500); if (await H.ev(`TM.run`)) F.push('TEMPO parar'); await H.shot('rodada-con-parado');
    }
    if (await H.ev(`G.phase`) !== ph) F.push(`FASE ${m}: ${ph} → ${await H.ev(`G.phase`)}`);
    await H.ev(`(closeSheet(),1)`); await wait(500);
    if (/impostor|cara/.test(m)){ await H.ev(`(act({t:'start'}),1)`); await wait(5500); await vidro('jogo ' + m); }
  }
  H.errs.push(...F); await done(b, [H]);
})();
