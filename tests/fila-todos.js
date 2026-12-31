// Todo mundo na fila: quem não escreveu e quem ficou sem conexão continuam à vista, com o próprio sinal, no celular e no Telão.
// Uso: node tests/fila-todos.js [con|stop|rabisco|fluxo|cara|impostor|traco]   (MESAS=4,9,16  CEL=360x640  TV=800x1280  FOTOS=1)
// Falha com FALTA (alguém da mesa fora da fila), SINAL (sinal errado), DEMORA (caiu e a fila do anfitrião não mudou), VOLTA (voltou e o sinal ficou),
// ENCOSTA (duas pessoas a menos de 1,5 px), CARTA (a fila em cima da carta), CONTA (o total que falta conta quem saiu) e ERRO.
const { launch, hostTv, wait } = require('./lib');
const MESAS = (process.env.MESAS || '4,9,16').split(',').map(Number), [tw, th] = (process.env.TV || '1366x650').split('x').map(Number), so = process.argv[2], bad = [];
// cada pessoa e o sinal que ela mostra
const LE = `((sel, key) => Object.fromEntries([...document.querySelectorAll(sel)].map(e => [e.dataset[key], ((e.querySelector('.avq-b,.im-awb') || {className:''}).className.match(/avq-m-(\\w+)/) || [])[1] || (e.querySelector('.im-awb') && e.classList.contains('im-aw') ? 'off' : '')])))`;
const PERTO = `((q, card) => { const a = [...document.querySelectorAll(q + ' .mav')].map(e => e.getBoundingClientRect()); let m = 99; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) m = Math.min(m, Math.hypot(a[i].x - a[j].x, a[i].y - a[j].y) - a[i].width); const c = document.querySelector(card); return [m, c && a.length ? c.getBoundingClientRect().top - Math.max(...a.map(r => r.bottom)) : 9]; })`;
(async () => {
  const b = await launch();
  const cai = (H, i, on) => H.ev(`(() => { const p = NET.peers.get(NET.roster[${i}].id) || [...NET.peers.values()].find(p => p.card && p.card.id === NET.roster[${i}].id); ${on ? 'peBack(p)' : 'peOut(p)'}; return 1; })()`);
  const caso = async (jogo, n) => {
    const { H, T, end } = await hostTv(b, { n: n - 1, w: tw, h: th }), nm = `${jogo} ${n}`, falha = x => bad.push(nm + ': ' + x);
    try {
      for (let i = 0; i < 60 && (await H.ev('NET.roster.length')) < n; i++) await wait(150); await wait(500); await H.ev(`(botThink = () => {}, 1)`); const ids = await H.ev('NET.roster.map(r => r.id)'), N = ids.length;
      const confere = async (P, quem, sel, key, want) => { const g = await P.evaluate(`${LE}(${JSON.stringify(sel)}, '${key}')`); const falta = ids.filter(i => !(i in g) && want[i] !== null); if (falta.length) falha(`FALTA ${quem} ${falta.length} de ${N}`);
        for (const i of ids) if (i in g && want[i] !== undefined && want[i] !== null && g[i] !== want[i]) falha(`SINAL ${quem} ${ids.indexOf(i)}: “${g[i]}”, esperado “${want[i]}”`); };
      const foto = async k => { if (process.env.FOTOS){ await H.shot(`ft-${jogo}-${n}-${k}`); await T.shot(`ft-${jogo}-${n}-${k}-tv`); } }, W = o => Object.fromEntries(ids.map((x, i) => [x, i in o ? o[i] : '']));
      if (jogo === 'con'){
        await H.ev(`(startMode('con'), act({t:'cfg', k:'rev', v:'auto'}), act({t:'cfg', k:'vote', v:'all'}), act({t:'start'}), 1)`); await wait(4500); await H.ev(`(act({t:'go'}), 1)`); await wait(500);
        // 1 não escreveu este par; 2 não escreveu nada e cai; 3 escreveu e cai
        await H.ev(`(NET.roster.forEach((r, i) => { G.ans[r.id] = Array(10).fill(i === 1 || i === 2 ? '' : 'Resposta ' + i); if (i === 1) G.ans[r.id][5] = 'x'; }), MV.cxa = G.ans[myId()], 1)`); await cai(H, 2); await wait(600); await foto('escrita');
        await H.ev(`(cxCollect(), 1)`); for (let i = 0; i < 80 && !(await H.ev(`!!(G.cur && G.cur.st === 'vote')`)); i++) await wait(150);
        await wait(700); await cai(H, 3); await wait(500);
        const v = await H.ev('NET.roster.findIndex(r => r.id === G.cur.id)'), w = W({2:'off', 3:'off'}); ids.forEach((x, i) => { if (i !== 2 && i !== 3) w[x] = i === v ? '' : 'wt'; });
        await confere(H, 'celular votação', '#cxOrd > span', 'k', w); await wait(400); await confere(T, 'TV votação', '#cxOrd > span', 'k', w); await foto('voto');
        const [d, c] = await H.evaluate(`${PERTO}('#cxOrd', '.cxfocus')`); if (d < 1.5) falha('ENCOSTA ' + d.toFixed(1)); if (c < 0) falha('CARTA ' + c.toFixed(1));
        const tx = await H.ev(`document.querySelector('.cxtt').textContent`); if (!tx.includes('faltam ' + (N - 2))) falha('CONTA ' + tx);
        await cai(H, 3, 1); await wait(500); w[ids[3]] = v === 3 ? '' : 'wt'; await confere(H, 'VOLTA', '#cxOrd > span', 'k', w);
        await H.ev(`(NET.roster.filter(r => r.st !== 'off' && r.id !== G.cur.id).forEach((r, i) => gameAct(r.id, {t:'vote', v: 1})), 1)`); await wait(500);
        await H.ev(`(cxTimer = () => {}, 1)`); await wait(5000); await foto('depois');
      } else if (jogo === 'stop'){
        await H.ev(`(startMode('stop'), Object.assign(G.cfg, {review:'player', order:'alpha', time:0, ncat:3}), G.letter = 'B', act({t:'start'}), 1)`); await wait(5200); await H.ev(`(act({t:'go'}), 1)`); await wait(500);
        await cai(H, 2); await wait(700); await confere(T, 'TV escrita', '.tvr', 'k', W({2:'off'})); await foto('escrita');
        await H.ev(`(G.letter = 'B', NET.roster.forEach((r, i) => { G.ans[r.id] = {0: i === 1 || i === 2 ? '' : 'Bz' + i, 1:'Bola' + i, 2:'Bia' + i}; }), MV.ans = G.ans[myId()], stopNow(myId()), 1)`); await wait(5500);
        await H.ev(`(hostClear(voteAdvT), voteAdvT = 0, voteAdvSi = -1, G.si = G.seq.findIndex(x => !x.recap && x.ci === 0), gPush(), 1)`); await wait(900);
        const v = await H.ev('NET.roster.findIndex(r => r.id === G.seq[G.si].id)'), w = W({}); ids.forEach((x, i) => { w[x] = i === 2 ? 'off' : i === v ? '' : 'wt'; }); await confere(H, 'celular votação', '.adx-q > span', 'ao', w); await confere(T, 'TV votação', '#tvStrip > .tv-p', 'k', W({2:'off'})); const ms = await T.evaluate(`document.querySelectorAll('#tvStrip .tvst-ms').length`); if (ms !== N - 2) falha(`FALTA TV: ${ms} de ${N - 2} sem voto`);
        const [d, c] = await H.evaluate(`${PERTO}('.adx-q', '.adx-cd')`); if (d < 1.5) falha('ENCOSTA ' + d.toFixed(1)); if (c < 0) falha('CARTA ' + c.toFixed(1)); await foto('voto');
        await cai(H, 2, 1); await wait(500); w[ids[2]] = 'wt'; await confere(H, 'VOLTA', '.adx-q > span', 'ao', w);
      } else if (jogo === 'fluxo'){
        await H.ev(`(startMode('fluxo'), act({t:'start'}), 1)`); await wait(3500); await cai(H, 2); await wait(900); await confere(T, 'TV escrita', '.tvw', 'k', W({2:'off'})); await foto('escrita');
      } else if (jogo === 'rabisco'){
        await H.ev(`(startMode('rabisco'), G.cfg.src = 'app', act({t:'start'}), 1)`); await wait(3500); await cai(H, 2); await wait(900); await confere(T, 'TV palavras', '.tvw', 'k', W({2:'off'})); const w = W({2:'off'}); for (const x of await H.ev('G.order.filter(id => G.deal[id] && G.deal[id].ok)')) w[x] = null; await confere(H, 'celular palavras', '.rsw-i', 'k', w); await foto('palavras');
      } else if (jogo === 'traco'){
        await H.ev(`(startMode('traco'), Object.assign(G.cfg, {tw:'free'}), act({t:'start'}), 1)`); await wait(3500); const d = await H.ev('NET.roster.findIndex(r => r.id === G.tn.d)'), x = d === 2 ? 1 : 2; await cai(H, x);
        await H.ev(`(labRun && G.phase === 'pick' && tcPick(0), gPush(), 1)`); await wait(4300); console.log(nm, 'fase', await H.ev('G.phase')); if (await H.ev(`G.phase === 'draw'`)){ const g = await T.evaluate(`${LE}('.tc-tp', 'k')`), o = Object.fromEntries(Object.entries(g).map(([k, v]) => [k.slice(1), v])); if (Object.keys(o).length !== N - 1) falha(`FALTA TV ${Object.keys(o).length} de ${N - 1}`); if (o[ids[x]] !== 'off') falha('SINAL TV'); } else falha('ERRO não chegou ao desenho'); await foto('desenho');
      } else {
        await H.ev(`labRun('${jogo === 'cara' ? 'caask' : 'imvote'}')`); await wait(7000); const L = await H.ev('G.pl'), x = L.find(i => i !== 'x' && i !== ids[0]); await H.ev(`(() => { peOut([...NET.peers.values()].find(p => p.card && p.card.id === '${x}')); return 1; })()`); await wait(1200);
        for (const [P, q] of [[H, 'celular'], [T, 'TV']]){ const r = await P.evaluate(`[...document.querySelectorAll('.im-p')].map(e => [e.querySelector('.im-f').dataset.imp, e.classList.contains('im-aw')])`); if (r.length !== L.length) falha(`FALTA ${q} ${r.length} de ${L.length}`); if (r.some(([i, a]) => a !== (i === x))) falha('SINAL ' + q); } await foto('voto');
      }
    } catch (e){ falha('ERRO ' + e.message.slice(0, 200)); }
    for (const e of [...H.errs, ...T.errs]) falha('ERRO ' + e); console.log(nm, 'pronto'); await end(); await H.context().close(); await T.context().close();
  };
  const L = []; for (const j of ['con', 'stop', 'fluxo', 'rabisco', 'traco', 'cara', 'impostor']) if (!so || so === j) for (const n of MESAS) L.push([j, n]);
  await Promise.all([0, 1, 2].map(async () => { while (L.length) await caso(...L.shift()); }));
  console.log('com problema:', JSON.stringify(bad, null, 1).replace(/^\[\s*\]$/, '[]')); await b.close(); process.exit(bad.length ? 1 : 0);
})();
