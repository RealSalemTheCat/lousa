// Telão num computador com os efeitos de animação desligados (Windows em "melhor desempenho"): o Telão anima assim mesmo, o celular respeita a
// escolha da pessoa, e "Animar sempre" desligado no painel volta a obedecer ao aparelho.
// Falha com PARADO (o jogo não anima na TV), CELULAR (o celular ignorou a escolha), AJUSTE (o painel não vale na hora) e ERRO.
// Uso: node tests/tv-anima.js [impostor,con]   (FOTOS=1 grava quadros)
const { launch, hostTv, wait, OUT } = require('./lib');
const CENA = { impostor: 'imhit', con: 'ok' };
(async () => {
  const b = await launch(), bad = [], jogos = process.argv[2] ? process.argv[2].split(',') : ['impostor', 'con'];
  for (const j of jogos){
    const { H, T, end } = await hostTv(b, { n: 5 }), fail = (k, x) => bad.push(`${j}: ${k} ${x}`);
    await T.ev(`(window.__n = 0, window.__a = Element.prototype.animate, Element.prototype.animate = function(k, o){ window.__n++; return window.__a.call(this, k, o); }, 1)`);
    const n = {};
    for (const modo of ['normal', 'reduzido', 'obedece']){
      await T.emulateMedia({ reducedMotion: modo === 'normal' ? 'no-preference' : 'reduce' });
      await H.ev(`(tvCtlSet('mv', ${modo === 'obedece' ? 0 : 1}), 1)`); await wait(400);
      if (await T.ev('calm()') !== (modo === 'obedece')) fail('AJUSTE', modo);
      await T.ev('(window.__n = 0, 1)'); await H.ev(`(labRun('${CENA[j] || j}'), 1)`); await wait(9000); n[modo] = await T.ev('window.__n');
      if (process.env.FOTOS) await T.screenshot({ path: `${OUT}/tvan-${j}-${modo}.png` });
    }
    // o Junta 5 anima o palco nos dois casos: só o Impostor para quando obedece
    if (n.reduzido < n.normal * .7 || j === 'impostor' && n.obedece > n.normal * .8) fail('PARADO', JSON.stringify(n));
    await H.emulateMedia({ reducedMotion: 'reduce' }); if (!await H.ev('calm()')) fail('CELULAR', 'anima com o movimento reduzido');
    if (H.errs.length || T.errs.length) fail('ERRO', JSON.stringify([H.errs, T.errs]));
    console.log(j, JSON.stringify(n)); await end(); await H.context().close(); await T.context().close();
  }
  console.log('com problema:', JSON.stringify(bad)); await b.close(); process.exit(bad.length ? 1 : 0);
})();
