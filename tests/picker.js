// Vitrine de jogos: cabe sem rolar (celular alto e baixo), e a folha NÃO é redesenhada quando nada muda
// (redesenhar reinicia animações e parece que "atualizou").
const { launch, phone, room, done } = require('./lib');
(async () => {
  const b = await launch(), pages = [];
  for (const [sch, vp] of [['dark', null], ['light', { width: 390, height: 740 }]]){
    const H = await phone(b, { scheme: sch, ctx: vp ? { viewport: vp } : {} }); pages.push(H);
    await room(H, 3);
    await H.ev(`openSheet('room','modos')`); await H.waitForTimeout(1500); await H.shot(`picker-${sch}`);
    const sc = await H.ev(`sheetBody.scrollHeight - sheetBody.clientHeight`);
    await H.ev(`(sheetBody.querySelector('.gpick').dataset.mark = '1', 1)`); await H.ev('syncSheet()'); await H.ev('simAddBot()'); await H.waitForTimeout(1500);
    const same = await H.ev(`!!sheetBody.querySelector('.gpick[data-mark]')`);
    console.log(sch, 'sobra de rolagem', sc, 'mesmo DOM', same);
    if (sc > 2 || !same) H.errs.push(`vitrine: rolagem ${sc}, redesenhou ${!same}`);
  }
  await done(b, pages);
})();
