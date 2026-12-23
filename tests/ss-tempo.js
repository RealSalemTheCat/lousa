// Super Senha: o tempo que entra e sai (o "+3 s" e o rastro de luz) e o ponto ("+1") passam por cima da linha do tempo e do relógio.
// Falha com ATRAS (a linha ou o relógio cobre o aviso), SUMIU (não apareceu aviso) e FORA (o aviso sai da tela).
// Uso: node tests/ss-tempo.js   (quadros tests/out/sstp-*.png)
const { launch } = require('./lib'), { abrir } = require('./telas'), bad = [], errs = [];
const CENAS = {pilha: ['ssnt', '', 839, 412], letreiro: ['ssplate', '', 839, 412], letreiroPequeno: ['ssplate', '', 640, 360], controle: ['sstv', '', 412, 839],
  assiste: ['sstv', `G.tn.dev = G.pl.find(x => x !== myId()), G.tn.g = [G.pl.find(x => x !== myId() && x !== G.tn.dev)]`, 412, 839]};
// põe o aviso em cima do meio da linha e do relógio e pergunta ao navegador quem está na frente
const olha = () => { const L = [...document.querySelectorAll('.ss-tlab')].pop(), bar = document.querySelector('.ss-tbar'), clk = document.querySelector('.ss-clk'); if (!L || !bar) return null;
  const r = L.getBoundingClientRect(), k = r.width / L.offsetWidth, fora = r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight, atras = [], css = document.createElement('style');
  css.textContent = '.ss-tlab,.ss-tbar,.ss-clk{pointer-events:auto!important}'; document.head.append(css); L.getAnimations().forEach(a => a.cancel());
  for (const [n, e] of [['linha', bar], ['relógio', clk]]){ L.style.transform = 'none'; const o = L.getBoundingClientRect(), q = e.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2;
    L.style.transform = `translate(${(x - o.left - o.width / 2) / k}px,${(y - o.top - o.height / 2) / k}px)`; const P = document.elementsFromPoint(x, y), a = P.indexOf(L), b = P.findIndex(p => p === e || e.contains(p)); if (a < 0 || (b >= 0 && b < a)) atras.push(n); }
  css.remove(); L.remove(); const pt = document.querySelector('.ss-plus'); if (pt && !pt.closest('.ss-tfx')) atras.push('ponto'); return {fora, atras}; };
(async () => {
  const b = await launch();
  for (const scheme of ['dark', 'light']) await Promise.all(Object.entries(CENAS).map(async ([k, [lab, mud, w, h]]) => {
    const S = await abrir(b, {w, h, scheme, tv: k === 'controle' ? {w: 1845, h: 955} : null}), id = `${k} ${scheme}`; S.cb = () => {};
    await S.room(4); await S.quiet(); await S.ev(`(ssLab('${lab}', ms => new Promise(r => setTimeout(r, ms))), 1)`); await S.step(6500);
    if (mud){ await S.ev(`(${mud}, gPush(), 1)`); await S.step(1200); }
    await S.ev(`(G.cfg.tBonus = true, G.cfg.tOk = 3, G.tn.t0 -= 20000, G.tn.c0 -= 20000, gPush(), 1)`); await S.step(600);
    for (const [m, ms] of [['o', 800], ['f', 300]]){
      await S.ev(`(G.tn.log = (G.tn.log || '') + '${m}', G.tn.lv = (G.tn.lv || 0) + 1, gPush(), 1)`); await S.step(ms);
      for (const [p, n] of [[S.H, 'cel'], [S.T, 'tv']]) if (p){ await p.screenshot({path: `${__dirname}/out/sstp-${k}-${scheme}-${n}-${m}.png`}); const r = await p.evaluate(olha);
        if (!r) bad.push(`SUMIU ${id} ${n} ${m}`); else { if (r.atras.length) bad.push(`ATRAS ${id} ${n} ${m}: ${r.atras.join(', ')}`); if (r.fora) bad.push(`FORA ${id} ${n} ${m}`); } }
      await S.step(1800); }
    errs.push(...S.errs); await S.H.context().close();
  }));
  bad.forEach(x => console.log(x)); console.log(bad.length ? 'FALHOU' : 'ok', 'errs', JSON.stringify(errs)); await b.close(); process.exit(bad.length || errs.length ? 1 : 0);
})().catch(e => { console.log('FALHA', e.message); process.exit(1); });
