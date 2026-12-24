// Selo com o número de votos sempre por cima da pulsação do botão (Adedonha e Conexões): vota com os dois números à vista e
// congela a onda no meio do caminho. Uso: node tests/selo-voto.js [jogadores]   (quadros em tests/out/sv-*.png; SCH=light, CEL=320x568)
// Falha com COBRE (algo da onda na frente de um selo), SUMIU (o redesenho apagou a onda) e SOBROU (a onda não sai da tela).
const { launch, phone, room, wait, OUT } = require('./lib');
(async () => {
  const n = +process.argv[2] || 6, b = await launch(), H = await phone(b, {scheme: process.env.SCH || 'dark'}), bad = []; await room(H, n - 1); await H.ev('(botThink = () => {}, 1)');
  // toca no botão e, no mesmo quadro, para a onda em cada momento e pergunta quem está na frente em vários pontos dos dois selos
  const mede = async (jogo, sel, ok) => {
    const cor = ok ? 'vale' : 'nao'; await H.tap(sel);
    const r = await H.evaluate(() => {
      const fx = [...document.querySelectorAll('.vtfx-w,.vtfx-p')], chips = [...document.querySelectorAll('.vchip')], cobre = new Set(), pinta = e => { const s = getComputedStyle(e); return +s.opacity > .05 && (!/, 0\)$|transparent/.test(s.backgroundColor) || parseFloat(s.borderTopWidth) > 0 || s.boxShadow !== 'none'); }; window.__fx = fx;
      const st = document.createElement('style'); st.textContent = '*{pointer-events:auto!important}'; document.head.appendChild(st);
      for (const t of [300, 200, 40, 120]){ document.getAnimations().forEach(a => { const e = a.effect.target; if (e && e.classList.contains('vchip')) a.finish(); else a.pause(); if (e && fx.includes(e)) a.currentTime = t; });
        for (const c of chips){ const q = c.getBoundingClientRect(); for (let i = 1; i < 8; i++) for (let j = 1; j < 4; j++){ const L = document.elementsFromPoint(q.left + q.width * i / 8, q.top + q.height * j / 4), k = L.findIndex(e => e === c || c.contains(e)); if (k > 0 && L.slice(0, k).some(e => !e.contains(c) && pinta(e))) cobre.add(L[0].className + ' na frente do ' + c.textContent + ' (' + t + ' ms)'); } } }
      st.remove(); return {fx: fx.length, chips: chips.length, cobre: [...cobre]}; });
    await H.screenshot({path: `${OUT}/sv-${jogo}-${cor}-${n}${process.env.SCH === 'light' ? '-claro' : ''}.png`});
    await H.evaluate(() => document.getAnimations().forEach(a => a.playState === 'paused' && a.play()));
    if (r.fx !== 11) bad.push(`SUMIU ${jogo} ${cor}: ${r.fx} de 11`); if (r.chips !== 2) bad.push(`teste ${jogo} ${cor}: ${r.chips} selos`); r.cobre.forEach(x => bad.push(`COBRE ${jogo} ${cor}: ${x}`));
    await wait(1000); if (await H.evaluate(() => document.querySelectorAll('.vtfx-w,.vtfx-p').length)) bad.push(`SOBROU ${jogo} ${cor}`); };
  // Adedonha
  await H.ev(`startMode('stop')`); await wait(300); await H.ev(`(Object.assign(G.cfg, {review:'player', order:'alpha', time:0, vtime:0, ncat:3}), act({t:'start'}), 1)`); await wait(4800); await H.ev(`(act({t:'go'}), 1)`); await wait(400);
  await H.ev(`(G.letter = 'B', gAll().forEach((id, i) => { G.ans[id] = {0:'Bia' + i, 1:'Boi' + i, 2:'Bahia' + i}; }), MV.ans = G.ans[myId()], stopNow(gAll()[1]), 1)`); await wait(5600);
  await H.ev(`(() => { const i = G.seq.findIndex(x => !x.recap && x.id !== myId()); G.si = i; gPush(); const k = G.seq[i].id + '|' + G.seq[i].ci, o = gAll().filter(id => id !== myId() && id !== G.seq[i].id); gameAct(o[0], {t:'vote', k, v:1}); gameAct(o[1], {t:'vote', k, v:-1}); return 1; })()`); await wait(1500);
  await mede('adedonha', '.adx-vb.yes', true); await mede('adedonha', '.adx-vb.no', false);
  // Conexões
  await H.ev(`startMode('con')`); await wait(500); await H.ev(`(act({t:'cfg',k:'roll',v:'deck'}), act({t:'cfg',k:'rev',v:'tap'}), act({t:'cfg',k:'vote',v:'live'}), act({t:'start'}), 1)`); await wait(3500); await H.ev(`(act({t:'roll',k:1}), 1)`); await wait(1500); await H.ev(`(act({t:'go'}), 1)`); await wait(600);
  await H.ev(`(gAll().forEach((id, i) => { G.ans[id] = Array.from({length:10}, (_, k) => ['Farol','Navio','Areia','Barco','Vento','Pedra'][i % 6] + (i > 5 ? i : '') + (k || '')); }), MV.cxa = G.ans[myId()], cxCollect(), 1)`); await wait(2800);
  await H.ev(`(() => { const i = G.ord.findIndex(id => id !== myId()); if (i) [G.ord[0], G.ord[i]] = [G.ord[i], G.ord[0]]; cxReveal(); return 1; })()`); for (let i = 0; i < 60 && !(await H.ev(`G.cur && G.cur.st === 'vote'`)); i++) await wait(150); await wait(900);
  await H.ev(`(() => { const o = gPlayers().map(p => p.id).filter(id => id !== myId() && id !== G.cur.id); gameAct(o[0], {t:'vote', v:-1}); return 1; })()`); await wait(700);
  await mede('conexoes', '.cxvb.yes', true); await mede('conexoes', '.cxvb.no', false);
  console.log('com problema:', JSON.stringify(bad)); console.log('errs', H.errs); await b.close(); process.exit(bad.length || H.errs.length ? 1 : 0);
})();
