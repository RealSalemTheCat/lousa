// Super Senha: contestação em tela inteira e trilha da vez.
// Falha com CEDO (toque antes de os botões ligarem valeu), VOTO (o voto não chegou), TROCA (trocar de voto não vale), MOSTRA (a tela conta o voto
// antes do fim), FIM (resultado errado), PRESA (a tela não fecha), FORA (algo sai da tela ou é cortado), CIMA (elementos encostados),
// TRILHA (pontos ou casas errados) e REFEZ (a trilha recomeça quando a tela é refeita).
// Uso: node tests/ss-contesta.js   (quadros tests/out/sscv-*.png)
const { launch, phone, room } = require('./lib');
const TELAS = [[412, 915, 4, 'dark'], [412, 839, 16, 'light'], [360, 640, 16, 'dark'], [320, 568, 8, 'dark'], [839, 412, 8, 'dark'], [1280, 800, 8, 'light']], bad = [];
const GEO = () => { const out = [], el = document.querySelector('#ssCv'); if (!el) return ['sem tela']; const R = {};
  for (const s of ['.ss-cvw', '.ss-cvc', '.ss-cvq', '.ss-cvs', '.ss-cvv', '.ss-cvbs']){ const e = el.querySelector(s); if (!e) continue; const r = R[s] = e.getBoundingClientRect(); if (r.left < 0 || r.right > innerWidth + .5 || r.top < 0 || r.bottom > innerHeight + .5) out.push('FORA ' + s + ' ' + [r.left, r.top, r.right, r.bottom].map(Math.round)); }
  const w = el.querySelector('.ss-cvword'), c = R['.ss-cvc'], q = w.getBoundingClientRect(); if (q.left < c.left || q.right > c.right || q.bottom > c.bottom || w.scrollWidth > w.clientWidth + 1) out.push('FORA palavra');
  const k = Object.keys(R); k.forEach((a, i) => k.slice(i + 1).forEach(b => { const x = R[a], y = R[b]; if (x.left < y.right - 1 && y.left < x.right - 1 && x.top < y.bottom - 1 && y.top < x.bottom - 1) out.push('CIMA ' + a + ' ' + b); })); return out; };
(async () => {
  const b = await launch(), errs = [];
  await Promise.all(TELAS.map(async ([w, h, n, scheme], ti) => {
    const id = `${w}x${h}-${n}`, no = (k, x = '') => bad.push(`${k} ${id} ${x}`), H = await phone(b, {scheme, ctx: {viewport: {width: w, height: h}}}); await room(H, n);
    const W = ms => H.waitForTimeout(ms), geo = async t => (await H.evaluate(GEO)).forEach(x => no(x, t));
    await H.ev(`(S.g.lab = {p:${n}, n:3}, ssLab('ssvez', ms => new Promise(r => setTimeout(r, ms))), 1)`); await H.waitForSelector('.ss-tl', {timeout: 9000}); await W(500); await H.shot(`sscv-${id}-0`); await W(2600);
    const tl = await H.ev(`(() => { const h = G.hist[G.vz.h]; return {p: ssHPts(h), t: document.querySelector('.ss-tlb').textContent, n: h.cards.length, c: document.querySelectorAll('.ss-tlc').length}; })()`);
    if (+tl.t !== tl.p || tl.n !== tl.c) no('TRILHA', JSON.stringify(tl)); await H.shot(`sscv-${id}-1`);
    await H.ev(`act({t:'ssFix', i:0, r:'s'})`); await W(120); const an = await H.evaluate(() => document.querySelector('.ss-tl').getAnimations({subtree: true}).filter(a => a.effect.target.classList.contains('ss-tlc')).length); if (an) no('REFEZ', an); await H.ev(`act({t:'ssFix', i:0, r:'o'})`);
    // palavra comprida e, na mesa cheia, frase
    await H.ev(`(G.hist[0].cards[1].w = ${JSON.stringify(ti % 2 ? 'Otorrinolaringologista' : ti ? 'Cuidador de idosos aposentado' : 'Pastel de vento')}, gameAct(G.pl.find(x => x !== myId()), {t:'ssContest', i:1}), 1)`);
    await H.waitForSelector('#ssCv', {timeout: 3000}); await W(700); const bt = '.ss-cvbt.no';
    if (await H.$(bt)){ const r = await (await H.$(bt)).boundingBox(), tap = () => H.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2), mine = () => H.ev(`G.vz.vote.y.includes(myId()) ? 1 : G.vz.vote.n.includes(myId()) ? 0 : -1`);
      await tap(); await W(100); if (await mine() !== -1) no('CEDO'); await W(1100); await geo('aberta'); await H.shot(`sscv-${id}-2`);
      await tap(); await W(150); if (await mine() !== 0) no('VOTO'); if (await H.$('.ss-cvm.no,.ss-cvm.ok')) no('MOSTRA');
      if (!await H.ev(`!!G.vz.vote.res`)){ await H.click('.ss-cvbt.ok'); await W(120); if (await mine() !== 1) no('TROCA'); }
    } else no('VOTO', 'sem botões');
    await H.waitForSelector('.ss-cvst.on', {timeout: 16000}); await W(700); await geo('fim'); await H.shot(`sscv-${id}-3`);
    const f = await H.ev(`({d: G.vz.vote.res.down, n: G.vz.vote.n.length, y: G.vz.vote.y.length, t: document.querySelector('.ss-cvst').textContent, x: G.hist[0].cards[1].x})`); if (f.d !== f.n > f.y || !!f.x !== f.d || (f.t === 'Derrubada') !== f.d) no('FIM', JSON.stringify(f));
    await W(4200); if (await H.$('#ssCv') || await H.ev(`!!G.vz.vote`)) no('PRESA'); await H.shot(`sscv-${id}-4`);
    errs.push(...H.errs); await H.context().close();
  }));
  // o anfitrião decide sozinho, e o prazo acaba sem voto
  const H = await phone(b); await room(H, 4); await H.ev(`(ssLab('ssvez', ms => new Promise(r => setTimeout(r, ms))), 1)`); await H.waitForSelector('.ss-tl', {timeout: 9000}); await H.waitForTimeout(400);
  await H.ev(`(G.cfg.judge = 'host', act({t:'ssContest', i:1}), 1)`); await H.waitForTimeout(1900); await H.shot('sscv-anfitriao'); await H.click('.ss-cvbt.no'); await H.waitForTimeout(700); if (!await H.ev(`G.vz.vote.res && G.vz.vote.res.down`)) bad.push('FIM anfitrião'); await H.waitForTimeout(4200); if (await H.$('#ssCv')) bad.push('PRESA anfitrião');
  errs.push(...H.errs); bad.forEach(x => console.log(x)); console.log(bad.length ? 'FALHOU' : 'ok', 'errs', JSON.stringify(errs));
  await b.close(); process.exit(bad.length || errs.length ? 1 : 0);
})();
