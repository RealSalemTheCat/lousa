// Sons do Impostor no Telão: uma partida inteira com a TV sem atraso e com 0,9 s de atraso (a ponte de verdade), comparando o que o celular
// do anfitrião e a TV tocam. Antes, tudo que chegava com mais de 0,7 s ficava mudo até a fase acabar.
// Falha com FALTA (a cena tocou no celular e não na TV), MUDO (a TV chegou na hora do som e calou), QUEBRA (som que dá erro com algum número),
// NAVEGADOR (o "Mudo" guardado no navegador da TV cala o Telão, ou se perde), DORME (saída de som sem o chiado que a mantém acordada).
// Uso: node tests/tv-impostor-som.js   (LAT=900 só um atraso)
const { launch, hostTv, wait } = require('./lib');
(async () => {
  const b = await launch(), bad = [], errs = [];
  for (const lat of process.env.LAT ? [+process.env.LAT] : [0, 900]){
    const { H, T, end } = await hostTv(b, { n: 5, lat, som: true }), tag = `${lat} ms: `;
    for (const p of [H, T]) await p.ev(`(window.__s = [], window.__ok = 0, Object.keys(IM_SN).forEach(k => { const f = IM_SN[k]; IM_SN[k] = i => { window.__ok = 1; f(i); }; }), ImStage.prototype._snd = ImStage.prototype.snd,
      ImStage.prototype.snd = function(k, i){ window.__ok = 0; const l = Math.round(this.late); this._snd(k, i); window.__s.push([G.phase + ':' + k + ':' + (i == null ? '' : i), window.__ok, l]); }, 1)`);
    const q = await T.ev(`(() => { const r = []; for (const k in IM_SN) for (let i = 0; i < 16; i++) try{ IM_SN[k](i); }catch(e){ r.push(k + i); } return r; })()`); if (q.length) bad.push(tag + 'QUEBRA ' + q);
    if (!await T.ev('!!TV.awk')) bad.push(tag + 'DORME com o som ligado');
    await T.ev(`(TV.cfg = Object.assign({}, TV.cfg, {snd: 0}), tvApplyCfg(), 1)`); if (await T.ev('!!TV.awk')) bad.push(tag + 'DORME: chiado com o som desligado');
    await T.ev(`(TV.cfg = Object.assign({}, TV.cfg, {snd: 1}), tvApplyCfg(), 1)`);
    await H.ev(`(startMode('impostor'), 1)`); await wait(1500);
    await H.ev(`(Object.assign(G.cfg, {rounds: 2, last: 'voice'}), act({t: 'start'}), 1)`);
    for (const t0 = Date.now(); Date.now() - t0 < 150000;){
      if (await H.ev(`G.phase === 'score' && hostNow() - G.at > 7000`)) break;
      await H.ev(`(() => { const m = myId(); if (G.phase === 'card' && !G.seen.includes(m)) act({t: 'seen', d: G.spin}); if (G.phase === 'clue' && G.order[G.ci] === m && !G.til) act({t: 'clue', i: G.ci, s: G.step});
        if (G.phase === 'decide' && !(m in G.dec)) act({t: 'dec', v: 1, s: G.step}); if (G.phase === 'vote' && !G.voted.includes(m)) act({t: 'vote', v: G.pl.find(x => x !== m), d: G.spin, r: G.ri}); if (G.phase === 'last' && !G.rp && G.jd === m) act({t: 'mark', v: true}); else if (G.phase === 'last' && G.rp && hostNow() - G.at > 9000) act({t: 'next'}); })()`);
      await wait(400);
    }
    if (await H.ev('G.phase') !== 'score') bad.push(tag + 'a partida não chegou ao placar');
    await wait(lat + 500);
    const h = await H.ev('window.__s'), t = await T.ev('window.__s'), left = t.map(x => x[0]), falta = h.map(x => x[0]).filter(x => { const i = left.indexOf(x); if (i >= 0) left.splice(i, 1); return i < 0; });
    if (falta.length) bad.push(tag + 'FALTA ' + falta);
    for (const [n, l] of [['TV', t], ['celular', h]]){ const m = l.filter(x => !x[1]); if (m.length) bad.push(tag + `MUDO no ${n}: ` + m.map(x => `${x[0]} (${x[2]} ms)`)); }
    console.log(tag + `celular ${h.length} sons, TV ${t.length}`); errs.push(...H.errs, ...T.errs); await end(); await H.context().close(); await T.context().close();
  }
  { // "Mudo" deixado no navegador que virou Telão
    const c = await b.newContext(), P = await c.newPage(), { URL } = require('./lib'); await P.goto(URL); await wait(900);
    await P.evaluate(() => window.__ev('(S.g.mute = true, save(), 1)')); await wait(500); await P.goto('about:blank'); await P.goto(URL + '#telao'); await wait(1300);
    if (await P.evaluate(() => window.__ev('S.g.mute'))) bad.push('NAVEGADOR: TV calada pelo Mudo do navegador');
    await P.evaluate(() => window.__ev('(save(), 1)')); await wait(500); await P.goto('about:blank'); await P.goto(URL); await wait(900);
    if (!await P.evaluate(() => window.__ev('S.g.mute'))) bad.push('NAVEGADOR: o Mudo da pessoa se perdeu'); }
  console.log('com problema:', JSON.stringify(bad, null, 1), 'errs', JSON.stringify(errs)); await b.close(); if (bad.length || errs.length) process.exit(1);
})();
