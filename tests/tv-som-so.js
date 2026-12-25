// "Só no Telão": com a TV tocando, os celulares (anfitrião e convidado) ficam só com os sons da interface.
// Falha com CELULAR (som de jogo no celular), INTERFACE (o toque sumiu do celular), MUDA (TV sem som, desligada ou sem sinal e o celular não volta a tocar),
// OPCAO ("Nos dois" e "Só nos celulares" não valem), CONVIDADO (o aviso não chega aos outros celulares), AMOSTRA (os sons dos Ajustes não tocam),
// SOBRA (cena com mais de um som que só existe no celular) e CENA (a cena tocou no celular).
// Uso: node tests/tv-som-so.js [jogo|all|regras]   (sem argumento: regras, 1 min; N=5 mesa, CENA=adok,adno)
const { launch, hostTv, phone, wait } = require('./lib');
const WHICH = process.argv[2] || 'regras';
// todo som passa por um oscilador ou um chiado: anota a hora em que cada um começa e de onde veio (só o que vai para a saída principal)
const SPY = `(() => { ac(); window.__n = []; for (const k of ['createOscillator', 'createBufferSource']){ const f = AC[k].bind(AC); AC[k] = () => { const s = f(), st = s.start.bind(s); s.start = (t, ...a) => { if (!window.__off) window.__n.push(Math.round(Date.now() + Math.max(0, (t || 0) - AC.currentTime) * 1000)); return st(t, ...a); }; return s; }; } return 1; })()`;
(async () => {
  const b = await launch(), bad = [], { H, T, st, end } = await hostTv(b, { n: +process.env.N || 5, som: true, volta: true }), G = await phone(b);
  await H.touchscreen.tap(200, 300); await G.touchscreen.tap(200, 300); await wait(400); for (const p of [H, T, G]) await p.ev(SPY);
  await G.ev(`(NET.role = 'guest', NET.host = {open: true, send(){}}, 1)`);
  const zera = async () => { for (const p of [H, T, G]) await p.ev('(window.__n = [], 1)'); }, conta = p => p.ev('window.__n.length');
  const jogo = `(cxSnd(() => tone({f: 440})), flxSnd(() => tone({f: 330})), ssSnd('ok'), imSnd('acende'), timerTick(3), dSnd() && dTick(AC.currentTime), 1)`;
  const mede = async (nome, quer) => { await wait(400); await G.ev(`(guestMsg0(${await H.ev(nome === 'só no Telão' ? 'JSON.stringify(rosterMsg())' : `JSON.stringify({k: 'tvq', v: NET.tvq})`)}), 1)`); await zera(); for (const p of [H, G]) await p.ev(jogo); const h = await conta(H), g = await conta(G); console.log(nome, 'anfitrião', h, 'convidado', g);
    if (!!h !== quer) bad.push(`${quer ? 'MUDA' : 'CELULAR'} ${nome}`); if (!!g !== quer) bad.push('CONVIDADO ' + nome); };
  if (WHICH === 'regras'){
    await wait(2500); await mede('só no Telão', false);
    await zera(); await H.ev(`(sfx('ui'), sfx('key'), 1)`); if (!await conta(H)) bad.push('INTERFACE');
    await zera(); await H.ev(`(uiSnd(() => ac() && tickSound('sino', .8, 2)), 1)`); if (!await conta(H)) bad.push('AMOSTRA');
    await H.ev(`(tvCtlSet('fx', 'all'), 1)`); await mede('nos dois', true);
    await H.ev(`(tvCtlSet('fx', 'cel'), 1)`); await mede('só nos celulares', true);
    await H.ev(`(tvCtlSet('fx', 'tv'), 1)`); await mede('de volta', false);
    await H.ev(`(tvCtlSet('snd', 0), 1)`); await mede('som do Telão desligado', true);
    await H.ev(`(tvCtlSet('snd', 1), 1)`); await mede('religado', false);
    await T.ev('AC.suspend().then(() => 1)'); await mede('TV bloqueou o som', true);
    await T.ev('AC.resume().then(() => 1)'); await mede('TV liberou', false);
    st.mudo = true; await wait(27500); await mede('TV sem sinal', true); st.mudo = false; await wait(6500); await mede('sinal voltou', false);
    await H.ev('openTvPair()'); await wait(500); await H.click('[data-tvtab="som"]'); await wait(300); await H.shot('tvso-painel'); await T.ev('AC.suspend().then(() => 1)'); await wait(500); await H.shot('tvso-bloqueado');
  } else {
    // cada cena do laboratório: o que o celular tocaria (medido em "Nos dois") tem par na TV por perto?
    const SC = await H.ev('LAB_SC'); for (const p of [H, T]) await p.ev('(PF.q = 0, 1)'); /* final sem 3D: duas cenas em 3D sem placa de vídeo engasgam e perdem sons (tests/final.js som cuida dela) */ await H.ev(`(Object.values(PACKS).forEach(p => { for (const k in p) p[k] = () => {}; }), 1)`);
    const idle = async () => { for (const t = Date.now(); Date.now() - t < 40000;){ if (!await H.ev('labBusy')) return; await wait(60); } };
    for (const m of Object.keys(SC)) if (WHICH === 'all' || WHICH === m) for (const [s] of SC[m]){
      if (process.env.CENA && !process.env.CENA.split(',').includes(s)) continue;
      const roda = async fx => { await H.ev(`(tvCtlSet('fx', '${fx}'), 1)`); await wait(300); await zera(); await H.ev(`(labRun('${s}'), 1)`); await wait(300); await idle(); await wait(6500); return [await H.ev('window.__n'), await T.ev('window.__n')]; };
      const [h, t] = await roda('all'), [h1] = await roda('tv'); if (h1.length) bad.push(`CENA ${s} ${h1.length}`);
      const so = h.filter(x => !t.some(y => Math.abs(x - y) < 900)); const g = []; so.sort((x, y) => x - y).forEach(x => { if (!g.length || x - g[g.length - 1] > 400) g.push(x); });
      console.log(s, 'celular', h.length, 'TV', t.length, 'calado', h1.length, so.length ? 'SÓ NO CELULAR ' + g.map(x => ((x - h[0]) / 1000).toFixed(1) + 's').join(' ') : ''); if (so.length > 1) bad.push(`SOBRA ${s} ${so.length}`);
    }
  }
  const errs = [H, T, G].flatMap(p => p.errs); await end(); console.log('com problema:', JSON.stringify(bad), 'errs', JSON.stringify(errs)); await b.close(); process.exit(bad.length || errs.length ? 1 : 0);
})();
