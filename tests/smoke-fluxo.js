// Segue o Fluxo com mesa grande (11): escrita, revelação, conferência, intervalo e fim.
const { launch, phone, room, done } = require('./lib');
(async () => {
  const b = await launch(), H = await phone(b, { scheme: 'light' });
  await room(H, 10);
  await H.ev(`startMode('fluxo')`); await H.waitForTimeout(700); await H.shot('fluxo-setup');
  await H.ev(`act({t:'start'})`); await H.waitForTimeout(1500);
  await H.ev(`(txt.textContent='Pizza', P().text='Pizza', myContentChanged(), 1)`); await H.ev(`setReady(true)`);
  for (let i = 0; i < 30 && await H.ev('G.phase') === 'write'; i++){ await H.waitForTimeout(700); if (await H.ev(`roomPlayers().every(r=>r.ready||r.spect)`)) await H.ev('revealAll()'); }
  for (let i = 0; i < 40 && await H.ev('G.phase') !== 'judge'; i++) await H.waitForTimeout(500);
  await H.waitForTimeout(1500); await H.shot('fluxo-judge');
  await H.ev(`act({t:'confirm'})`); await H.waitForTimeout(2500); await H.shot('fluxo-break');
  await H.ev(`G.left = 0; G.phase = 'end'; G.v0 = Date.now(); gPush()`); await H.waitForTimeout(7000); await H.shot('fluxo-end');
  console.log('fase', await H.ev('G.phase'));
  await done(b, [H]);
})();
