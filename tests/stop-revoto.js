// Adedonha: nova partida começa limpa, Juntar na votação e votar de novo (celular do anfitrião, com bots parados).
// Uso: node tests/stop-revoto.js [jogadores]   (quadros em tests/out/rv-*.png; SCH=light, CEL=320x568)
// Falha com HERDOU (resposta antiga no campo), GIRO (sorteio sem animação),
// JUNTAR (botão fora do lugar, sem destino ou que não junta), DESFAZ, REABRE (a votação não abre, não volta ao resumo ou não vale),
// SUGERE (atalho das parecidas na tela errada ou dentro da carta), DEVOLVE (sair sem decidir perde o resultado), RESUMO (categoria aberta pelo placar) e LARGO (algo mais largo que a tela).
const { launch, phone, room, wait, OUT } = require('./lib');
(async () => {
  const n = +process.argv[2] || 5, b = await launch(), H = await phone(b, {scheme: process.env.SCH || 'dark'}), bad = []; await room(H, n - 1); await H.ev('(botThink = () => {}, 1)');
  const ok = (c, m) => { if (!c) bad.push(m); }, foto = k => H.screenshot({path: `${OUT}/rv-${k}-${n}${process.env.SCH === 'light' ? '-claro' : ''}.png`});
  const larg = async k => { const r = await H.ev(`[...modeEl.querySelectorAll('.mb *,.mf *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1) && !e.closest('.vtc-dust') && getComputedStyle(e).position !== 'absolute'; }).map(e => e.className).slice(0, 4)`); if (r.length) bad.push(`LARGO ${k}: ${r}`); };
  // 1. partidas seguidas: a letra não volta e nada da anterior aparece
  const saiu = [];
  for (let p = 0; p < 4; p++){
    await H.ev(`startMode('stop')`); await wait(250); await H.ev(`(Object.assign(G.cfg, {review:'player', order:'alpha', time:0, vtime:0, rep:5, uniq:10, ncat:3}), act({t:'start'}), 1)`); await wait(500);
    if (p) ok(await H.ev(`!modeEl.querySelector('.ltr-stage') || !!modeEl.querySelector('.ltr-q,.ltr-stage .ltr-big') && MV.letterShown.startsWith(G.gid)`), 'GIRO');
    const L = await H.ev('G.letter'); saiu.push(L); await wait(4800); await H.ev(`(act({t:'go'}), 1)`); await wait(500);
    ok(await H.ev(`[...modeEl.querySelectorAll('input')].every(i => !i.value) && !Object.values(MV.ans).some(Boolean)`), 'HERDOU');
    await H.ev(`(MV.ans[0] = G.letter + 'x', 1)`);
  }
  // mesma letra e mesma rodada em outra partida: era aqui que a resposta antiga voltava
  const l0 = await H.ev('G.letter');
  for (let p = 0; p < 2; p++){
    await H.ev(`startMode('stop')`); await wait(300); await H.ev(`(Object.assign(G.cfg, {review:'player', order:'alpha', time:0, vtime:0, rep:5, uniq:10, ncat:3}), G.out = LETTERS.filter(l => l !== '${l0}'), act({t:'start'}), 1)`); await wait(900); await foto('mesma-letra-' + p);
    ok(await H.ev(`G.letter === '${l0}'`), 'teste: letra não forçada'); ok(await H.ev(`(e => !!e && e.childElementCount > 0 || !!modeEl.querySelector('.ltr-stage') && modeEl.querySelector('.ltr-stage').textContent.trim() !== '${l0}')(modeEl.querySelector('.ltr-stage .ltr-flip,.ltr-stage .ltr-reel'))`), 'GIRO mesma letra ' + p);
    await wait(4800); await H.ev(`(act({t:'go'}), 1)`); await wait(500);
    ok(await H.ev(`[...modeEl.querySelectorAll('input')].every(i => !i.value) && !Object.values(MV.ans).some(Boolean)`), 'HERDOU mesma letra ' + p); await H.ev(`(MV.ans[0] = '${l0}velha', act({t:'ans', a: MV.ans}), 1)`);
  }
  // 2. votação com um erro de grafia
  await H.ev(`(G.letter = 'B', gAll().forEach((id, i) => { G.ans[id] = {0: ['Bolívia', 'Bolacha', 'Bollaxa', 'Banana'][i] || 'Bia' + i, 1:'Bola' + i, 2:'Bia' + i}; }), MV.ans = G.ans[myId()], stopNow(gAll()[1]), 1)`); await wait(5400);
  const quem = t => H.ev(`gAll().find(id => G.ans[id][0] === '${t}')`), si = t => H.ev(`G.seq.findIndex(x => !x.recap && x.ci === 0 && G.ans[x.id][0] === '${t}')`);
  const votar = v => H.ev(`(() => { const it = G.seq[G.si], k = it.id + '|' + it.ci; gAll().forEach(id => { const m = G.marks[k] || {ok:[], bad:[]}; if (!voteExcl(it.ci, it.id).includes(id) && !(${v} > 0 ? m.ok || [] : m.bad).includes(id)) gameAct(id, {t:'vote', k, v: ${v}}); }); return 1; })()`);
  ok(await H.ev(`(b => !!b && b.disabled)(modeEl.querySelector('.adx-jn'))`), 'JUNTAR sem nada para juntar'); await foto('primeira'); await larg('votação');
  for (let i = 0; i < 12 && (await H.ev('G.si')) !== (await si('Bollaxa')); i++){ await votar(1); await wait(3400); }
  if ((await si('Bolacha')) > (await si('Bollaxa'))){ await votar(1); await wait(3400); }
  await wait(1500); await H.ev(`(() => { const it = G.seq[G.si], k = it.id + '|' + it.ci; gAll().filter(id => id !== it.id).slice(0, 3).forEach((id, i) => gameAct(id, {t:'vote', k, v: i ? 1 : -1})); return 1; })()`); await wait(900); await foto('votos');
  ok(await H.ev(`(b => { const s = getComputedStyle(b), c = b.querySelector('.vchip'); return s.boxShadow.includes('5px') && !!c && /1/.test(c.textContent); })(modeEl.querySelector('.adx-vb.on'))`), 'CONTORNO ' + await H.ev(`(b => b ? getComputedStyle(b).boxShadow : 'sem voto')(modeEl.querySelector('.adx-vb.on'))`));
  const nr = r => H.ev(`(() => { const o = NET.role; const it = G.seq[G.si], t = G.ans[it.id][0]; G.ans[it.id][0] = t === 'Bolacha' ? 'Bollaxo' : 'Bolacho'; NET.role = '${r}'; const h = stopHTML(); NET.role = o; G.ans[it.id][0] = t; return (h.match(/adx-nr/g) || []).length; })()`);
  ok(await nr('host') === 1 && await nr('guest') === 0 && await H.ev(`!modeEl.querySelector('.adx-cd [data-link]')`), 'SUGERE (só o anfitrião, na linha da resposta parecida)');
  await H.tap('.adx-jn'); await wait(500); await foto('juntar'); ok(await H.ev(`modeEl.querySelectorAll('.adx-it.pg-dst').length`), 'JUNTAR sem destino');
  const a = await quem('Bolacha'), c = await quem('Bollaxa'), v0 = await H.ev('G.si');
  await H.tap(`.adx-it.pg-dst[data-ai="${await H.ev(`(G.seq[G.si].id === '${a}' ? '${c}' : '${a}')`)}"]`); await wait(700); await foto('juntou'); ok(await H.ev(`voteGroup(0, '${a}').includes('${c}')`), 'JUNTAR não juntou');
  await wait(2600); ok(await H.ev(`G.si !== ${v0}`), 'JUNTAR não seguiu'); ok(await H.ev(`modeEl.querySelector('.mb').scrollTop < 8`), 'ROLADA na resposta seguinte');
  if (await H.ev(`!document.getElementById('pgMsg').hidden`)){ await H.tap('#pgMsg [data-pgx="undo"]'); await wait(700); ok(await H.ev(`G.si === ${v0} && !voteGroup(0, '${a}').includes('${c}')`), 'DESFAZ não voltou para a resposta'); } else bad.push('DESFAZ sumiu');
  for (let i = 0; i < 14 && !(await H.ev('!!G.seq[G.si].recap')); i++){ await votar(1); await wait(3500); }
  // 3. votar de novo pelo resumo
  await wait(700); await foto('resumo'); await larg('resumo'); const k = `${a}|0`, rec = await H.ev('G.si'), pts = () => H.ev(`rowOf('${k}').pts`), p0 = await pts(); ok(p0 > 0, 'REABRE antes: sem pontos');
  await H.ev(`(modeEl.querySelector('[data-reopen="${k}"]').scrollIntoView({block:'center'}), 1)`); await H.tap(`[data-reopen="${k}"]`); await wait(1800); await foto('reaberta');
  ok(await H.ev(`!G.seq[G.si].recap && !!modeEl.querySelector('.adx-st .vtc-card:not(.live):not(.still)')`), 'REABRE não abriu');
  await H.ev(`(act({t:'si', d:1}), 1)`); await wait(500); ok(await H.ev(`G.si === ${rec}`) && await pts() === p0, 'DEVOLVE');
  await H.tap(`[data-reopen="${k}"]`); await wait(1800); await votar(-1); await wait(900); ok(await H.ev(`!!modeEl.querySelector('.vtc-card.vtc-no.live')`), 'REABRE sem animação'); await wait(3200);
  ok(await H.ev(`G.si === ${rec}`) && await pts() === 0, 'REABRE não valeu'); await foto('resumo2');
  // 4. do placar para uma categoria e de volta
  await H.ev(`(G.si = G.seq.length - 1, act({t:'si', d:1}), 1)`); await wait(1800); await H.ev(`(modeEl.querySelector('.adx-rv').scrollIntoView({block:'center'}), 1)`); await wait(200); await foto('placar'); await larg('placar');
  await H.tap('[data-rvc="0"]'); await wait(700); ok(await H.ev(`G.phase === 'review' && G.si === ${rec}`), 'RESUMO não abriu');
  await H.tap(`[data-reopen="${k}"]`); await wait(1800); await votar(1); await wait(4300); ok(await pts() === p0, 'REABRE pelo placar'); await H.tap('.mf [data-m="sum"]'); await wait(600); ok(await H.ev(`G.phase === 'summary'`), 'RESUMO não voltou');
  console.log('letras', saiu.join(' ')); console.log('com problema:', JSON.stringify(bad)); console.log('errs', H.errs); await b.close(); process.exit(bad.length || H.errs.length ? 1 : 0);
})();
