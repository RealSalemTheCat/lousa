// Sorteio da letra e STOP! da Adedonha na mesma hora no celular e no Telão, com a TV recebendo tudo com atraso e com o relógio errado.
// O STOP! depende de alguém apertar, então a batida da TV chega com o atraso da rede; a Hora da verdade tem hora marcada (G.stAt).
// Falha com SORTEIO e LETRA (começo e fim do sorteio), VERDADE (acima de 200 ms), ADIANTADA (a TV vira antes do celular), ATRASO (batida) e ERRO.
// Uso: node tests/tv-stop-hora.js   (LAT=900 só um atraso, em ms)
const { launch, hostTv, wait } = require('./lib');
const SK = 4100;   // relógio da TV adiantado
(async () => {
  const b = await launch(), bad = [], errs = [];
  await Promise.all((process.env.LAT ? [+process.env.LAT] : [0, 500, 900]).map(async lat => {
    const { H, T, end } = await hostTv(b, { n: 5, lat }), tag = `${lat} ms: `, m = {};
    await T.evaluate(ms => { const o = Date.now.bind(Date); window.__dn = o; Date.now = () => o() + ms; }, SK);
    await T.ev(`(NET.off = ${-SK}, NET.offOk = true, NET.rtt = ${2 * lat}, 1)`); await H.evaluate(() => { window.__dn = Date.now.bind(Date); });
    for (const p of [H, T]) await p.ev(`(window.__q2 = {}, window.__m = k => { if (!window.__q2[k]) window.__q2[k] = window.__dn(); },
      new MutationObserver(() => { if (document.querySelector('.ltr-land')) window.__m('letra'); if (document.querySelector('.ltr-stage .ltr-glow')) window.__m('sorteio');
        if (!stopFx.hidden) window.__m('batida'); }).observe(document.body, {subtree:true, childList:true, attributes:true, attributeFilter:['class', 'hidden']}),
      ['impacto', 'portas'].forEach(k => { const f = STP[k].stage; STP[k].stage = function(){ window.__m('verdade'); f.call(this); }; }), 1)`);
    await H.ev(`(startMode('stop'), 1)`); await wait(1000);
    await H.ev(`(act({t:'start'}), 1)`); await wait(9000);
    await H.ev(`(act({t:'go'}), 1)`); await wait(1500 + lat); await H.ev(`(stopNow(NET.roster[1].id), 1)`); await wait(4600 + lat);
    const h = await H.ev('window.__q2'), t = await T.ev('window.__q2'); for (const k of ['sorteio', 'letra', 'batida', 'verdade']) m[k] = t[k] && h[k] ? t[k] - h[k] : null;
    if (m.sorteio == null || Math.abs(m.sorteio) > 120) bad.push(tag + 'SORTEIO ' + m.sorteio); if (m.letra == null || Math.abs(m.letra) > 150) bad.push(tag + 'LETRA ' + m.letra);
    if (m.batida == null || m.batida > lat + 350) bad.push(tag + 'ATRASO ' + m.batida);
    if (m.verdade == null || Math.abs(m.verdade) > 200) bad.push(tag + 'VERDADE ' + m.verdade); if (m.verdade < -120) bad.push(tag + 'ADIANTADA ' + m.verdade);
    console.log(tag + 'TV menos celular (ms)', JSON.stringify(m)); errs.push(...H.errs, ...T.errs); await end();
  }));
  console.log('com problema:', JSON.stringify(bad), 'errs', JSON.stringify(errs)); await b.close(); if (bad.length || errs.length) process.exit(1);
})();
