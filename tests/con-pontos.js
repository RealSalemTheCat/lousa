// Pontos do Conexões (moedas, "1 pt" e "2 pts") nunca cortados: node tests/con-pontos.js
// Dispara Vale e o match (Encontro e Leque) pelo laboratório, com 2 e 10 na fila, no celular
// (na TV o palco é o mesmo, ampliado: tv-con-anim.js faz a mesma medida). A cada quadro mede moedas e selos contra todo ancestral que recorta.
// Falha com CORTA (parte escondida), FALTA (nenhum ponto apareceu) e FORA (confete ou clarão pintando fora do palco).
// FOTOS=1 grava quadros em tests/out/pts-*.png; MESAS=2,10 escolhe as mesas.
const { PTS_JS, launch, phone, done } = require('./lib');
const MESAS = (process.env.MESAS || '2,10').split(',').map(Number);
(async () => {
  const b = await launch(), H = await phone(b, { scheme: process.env.TEMA || 'dark' });
  for (const P of MESAS){
    await H.ev(`S.g.dev=true; S.g.lab={fx:'enc',p:${P},n:2,ds:'card'}; save()`);
    await H.ev(`labRun('vote')`); await H.waitForTimeout(2500);
    for (const [what, fx, n] of [['ok', 'enc', 2], ['match', 'enc', 2], ['match', 'fan', 2], ...(P > 2 ? [['match', 'enc', P], ['match', 'fan', P]] : [])]){
      await H.ev(`S.g.lab={fx:'${fx}',p:${P},n:${n},ds:'card'}; save()`);
      await H.evaluate(PTS_JS); H.evaluate(x => window.__ev(x), `labRun('${what}')`); const T0 = Date.now();
      const nm = `${what}-${fx}-${P}-${n}`, fim = what === 'ok' ? 3300 : 6400;
      if (process.env.FOTOS){ let i = 0; while (Date.now() - T0 < fim){ await H.waitForTimeout(60); await H.shot(`pts-${nm}-${String(i++).padStart(2, '0')}`, { x: 0, y: 50, width: H.viewportSize().width, height: 330 }); } }
      else await H.waitForTimeout(fim);
      const R = await H.evaluate(() => { const R = window.__pts; R.on = false; return R; });
      const bad = [...Object.entries(R.cut).map(([k, v]) => `CORTA ${k} ${v}px`), ...(R.seen.cxpip && R.seen.cxcoin ? [] : ['FALTA ' + JSON.stringify(R.seen)]), ...Object.keys(R.out).map(k => 'FORA ' + k)];
      console.log(nm, JSON.stringify(R.seen), bad.length ? bad.join('; ') : 'ok'); bad.forEach(x => H.errs.push(nm + ': ' + x));
    }
  }
  await done(b, [H]);
})();
