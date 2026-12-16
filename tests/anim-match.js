// Quadros do match do Conexões pelo laboratório: node anim-match.js [enc|fan] [mesa] [iguais]
// Confere também que TODOS os iguais aparecem (até 10 no Encontro, 8 no Leque).
const { launch, phone, done } = require('./lib');
const FX = process.argv[2] || 'enc', P = +process.argv[3] || 8, N = +process.argv[4] || 8;
(async () => {
  const b = await launch(), H = await phone(b);
  await H.ev(`S.g.dev=true; S.g.lab={fx:'${FX}',p:${P},n:${N},ds:'card'}; save()`);
  await H.ev(`labRun('vote')`); await H.waitForTimeout(3000 + P * 900);
  H.evaluate(x => window.__ev(x), `labRun('match')`); const T0 = Date.now(); let most = 0;
  for (const [i, t] of [1300, 1700, 2100, 2600, 3300, 3900, 4400, 5000].entries()){
    await H.waitForTimeout(Math.max(0, t - (Date.now() - T0)));
    most = Math.max(most, await H.ev(`modeEl.querySelectorAll('${FX === 'fan' ? '.cxfan' : '.cxbig'}').length`));
    await H.shot(`match-${FX}-${P}-${N}-${i}`, { x: 0, y: 110, width: 412, height: 300 });
  }
  const want = Math.min(N, FX === 'fan' ? 8 : 10); console.log(FX, 'no efeito', most, 'esperado', want);
  if (most < want) H.errs.push(`só ${most} de ${want} no efeito`);
  await done(b, [H]);
})();
