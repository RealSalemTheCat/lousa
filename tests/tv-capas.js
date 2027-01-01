// Capas dos jogos no Telão: na tela do código e na sala de espera, a arte cabe inteira na capa, no centro dela, e todo jogo aparece.
// Uso: node tests/tv-capas.js   (TELAS=1920x1080,800x1280; FOTOS=1 grava tv-capas-*.png)
// Falha com: CORTA (arte passa da borda ou encosta nela), CENTRO (arte fora do meio), FALTA (jogo sem capa ou fora da frase) e ERRO.
const { launch, hostTv, OUT } = require('./lib'), path = require('path'), bad = [];
const TELAS = (process.env.TELAS || '1920x1080,1845x955,800x1280,1024x768,3840x2160,1280x640').split(',');
const olha = sel => [...document.querySelectorAll(sel)].map(a => { const r = a.getBoundingClientRect(), L = [...a.querySelectorAll('.gc-tva .gc-a *')].map(e => e.getBoundingClientRect()).filter(x => x.width > 2);
  return {m: (a.className.match(/ g-(\w+)/) || [])[1], w: r.width, e: Math.min(...L.map(x => x.left)) - r.left, d: r.right - Math.max(...L.map(x => x.right))}; });
(async () => {
  const b = await launch();
  const uma = async S => { const [w, h] = S.split('x').map(Number), no = (k, v) => { bad.push(k); console.log('  ' + k, S, v); };
    const foto = (p, n) => process.env.FOTOS && p.screenshot({path: path.join(OUT, `tv-capas-${n}-${S}.png`)});
    const ve = async (p, sel, onde, min) => { const c = await p.evaluate(olha, sel), jogos = (await p.ev('Object.keys(TVG).filter(m => m !== "free").join()')).split(',');
      jogos.filter(m => !c.some(x => x.m === m)).forEach(m => no('FALTA', onde + ' ' + m));
      c.forEach(x => { if (Math.min(x.e, x.d) < x.w * min) no('CORTA', `${onde} ${x.m}: folga ${x.e.toFixed()} e ${x.d.toFixed()} px em ${x.w.toFixed()}`); if (Math.abs(x.e - x.d) > x.w * .05 + 2) no('CENTRO', `${onde} ${x.m}: ${x.e.toFixed()} e ${x.d.toFixed()} px`); }); };
    const p = await (await b.newContext({viewport:{width:w, height:h}})).newPage(), er = []; p.on('pageerror', e => er.push(e.message));
    await p.goto(require('./lib').URL + '#telao'); await p.waitForTimeout(1800); p.ev = x => p.evaluate(x => window.__ev(x), x);
    await ve(p, '.tvpair-ar', 'código', .03); await foto(p, 'codigo');
    const fr = await p.textContent('.tvpair-h span'); (await p.ev('Object.keys(TVG).filter(m => m !== "free").map(m => TVG[m][0]).join("|")')).split('|').filter(n => !fr.includes(n)).forEach(n => no('FALTA', 'frase ' + n));
    er.forEach(e => no('ERRO', e)); await p.close(); };
  for (let i = 0; i < TELAS.length; i += 3) await Promise.all(TELAS.slice(i, i + 3).map(uma));
  for (const S of TELAS.slice(0, 3)){ const [w, h] = S.split('x').map(Number), X = await hostTv(b, {w, h, n: 5}); await X.T.waitForTimeout(2500);
    const c = await X.T.evaluate(olha, '.tvlb-games .gc-tvc'); if (!c.length) { bad.push('FALTA'); console.log('  FALTA', S, 'sala de espera sem capas'); }
    c.forEach(x => { if (Math.min(x.e, x.d) < 0) { bad.push('CORTA'); console.log('  CORTA', S, `espera ${x.m}: ${x.e.toFixed()} e ${x.d.toFixed()} px em ${x.w.toFixed()}`); } });
    if (process.env.FOTOS) await X.T.screenshot({path: path.join(OUT, `tv-capas-espera-${S}.png`)}); await X.end(); }
  console.log(bad.length ? 'FALHOU ' + bad.length : 'ok'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
