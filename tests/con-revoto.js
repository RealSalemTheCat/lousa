// Conexões: selo do número no voto e "Votar de novo" na conferência do par (celular do anfitrião, bots parados).
// Uso: node tests/con-revoto.js [jogadores]   (quadros em tests/out/cv-*.png; SCH=light, CEL=320x568)
// Falha com SELO (número errado, sem visto ou sem contorno), REFEZ (voto de outra pessoa refaz o botão e perde o toque),
// REABRE (a votação não volta, não vale ou some com alguém) e FILA (a fila anda por causa da reabertura).
const { launch, phone, room, wait, OUT } = require('./lib');
(async () => {
  const n = +process.argv[2] || 5, b = await launch(), H = await phone(b, {scheme: process.env.SCH || 'dark'}), bad = []; await room(H, n - 1); await H.ev('(botThink = () => {}, 1)');
  const ok = (c, m) => { if (!c) bad.push(m); }, foto = k => H.screenshot({path: `${OUT}/cv-${k}-${n}${process.env.SCH === 'light' ? '-claro' : ''}.png`});
  await H.ev(`startMode('con')`); await wait(500); await H.ev(`(act({t:'cfg',k:'roll',v:'deck'}), act({t:'cfg',k:'rev',v:'tap'}), act({t:'cfg',k:'vote',v:'live'}), act({t:'start'}), 1)`); await wait(3500); await H.ev(`(act({t:'roll',k:1}), 1)`); await wait(1500); await H.ev(`(act({t:'go'}), 1)`); await wait(600);
  await H.ev(`(gAll().forEach((id, i) => { G.ans[id] = Array.from({length:10}, (_, k) => ['Farol','Navio','Areia','Barco','Vento'][i % 5] + (i > 4 ? i : '') + (k || '')); }), MV.cxa = G.ans[myId()], cxCollect(), 1)`); await wait(2800);
  const ate = async c => { for (let i = 0; i < 60; i++){ if (await H.ev(c)) return true; await wait(150); } return false; };
  const todos = v => H.ev(`(gPlayers().forEach(p => { if (G.cur && G.cur.st === 'vote' && p.id !== G.cur.id) gameAct(p.id, {t:'vote', v: ${v}}); }), 1)`);
  let fiz = false;
  for (let i = 0; i < n; i++){
    await H.ev(`(cxReveal(), 1)`); await ate(`G.cur && G.cur.st === 'vote'`); await wait(600);
    if (!fiz && await H.ev(`G.cur.id !== myId()`)){ fiz = true;
      await H.tap('.cxvb.no'); await wait(400); await H.ev(`(modeEl.querySelector('.cxvb.yes')._t = 1, gameAct(gPlayers().find(p => p.id !== myId() && p.id !== G.cur.id).id, {t:'vote', v:1}), 1)`); await wait(400); await foto('voto');
      const r = await H.ev(`(q => ({no: q('.cxvb.no .vchip').textContent, ok: q('.cxvb.yes .vchip').textContent, v: !!q('.cxvb.no .vchip .ico') && !q('.cxvb.yes .vchip .ico'), s: getComputedStyle(q('.cxvb.no')).boxShadow.includes('5px'), t: !!q('.cxvb.yes')._t, y: G.cur.yes.length}))(s => modeEl.querySelector(s))`);
      ok(r.no === '1' && r.ok === String(r.y) && r.v && r.s, 'SELO ' + JSON.stringify(r)); ok(r.t, 'REFEZ'); }
    await todos(1); await ate('!G.cur'); await wait(300);
  }
  await wait(900); ok(await H.ev('G.pend'), 'não chegou à conferência'); const g0 = await H.ev('G.groups.length'), ri = await H.ev('G.ri'), id = await H.ev('G.groups[1].id'), who = await H.ev('G.groups[1].who[0]');
  await H.tap(`[data-pgi="g:${id}"]`); await wait(500); await foto('barra'); await H.tap('#pgBar [data-pgx="x1"]'); await wait(500); await foto('volta'); ok(await ate(`G.cur && G.cur.st === 'vote'`), 'REABRE não abriu'); await wait(700); await foto('denovo');
  ok(await H.ev(`G.cur.id === '${who}'`), 'REABRE outra pessoa'); await todos(-1); await ate('!G.cur'); await wait(1200); await foto('fim');
  ok(await H.ev(`G.groups.length === ${g0} && G.groups.find(g => g.who.includes('${who}')).bad && G.pend`), 'REABRE não valeu'); ok(await H.ev(`G.ri === ${ri}`), 'FILA');
  console.log('com problema:', JSON.stringify(bad)); console.log('errs', H.errs); await b.close(); process.exit(bad.length || H.errs.length ? 1 : 0);
})();
