// Adedonha: sorteio da letra em cada estilo, rodada, STOP, correção, resumo e fim.
const { launch, phone, room, done } = require('./lib');
(async () => {
  const b = await launch(), H = await phone(b);
  await room(H, 3);
  for (const st of ['flip', 'reel', 'spot', 'card']){
    await H.ev(`startMode('stop')`); await H.waitForTimeout(500);
    await H.ev(`act({t:'cfg',k:'draw',v:'${st}'})`); await H.ev(`act({t:'start'})`);
    await H.waitForTimeout(st === 'card' ? 9000 : 7000); await H.shot(`stop-draw-${st}`);
    console.log(st, 'letra', await H.ev('G.letter'), 'fase', await H.ev('G.phase'));
  }
  await H.ev(`act({t:'go'})`); await H.waitForTimeout(1500); await H.shot('stop-play');
  await H.ev(`stopNow(NET.roster[1].id)`); await H.waitForTimeout(5000); await H.shot('stop-review');
  await H.ev(`G.ci = G.final.length - 1; act({t:'ci', d:1})`); await H.waitForTimeout(2000); await H.shot('stop-summary');
  await H.ev(`act({t:'finish'})`); await H.waitForTimeout(7000); await H.shot('stop-end');
  await done(b, [H]);
})();
