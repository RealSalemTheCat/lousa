// A mesa sabe quanto falta: trilha da partida (tri-) no placar da Adedonha e do Junta 5, fim marcado no meio da partida
// e pontos da rodada durante a revelação do Junta 5, no celular e no Telão.
// Uso: node tests/andamento.js   (N=6 mesa, CEL=320x568, SCH=light, TV=800x1280, FOTOS=1 grava and-*.png)
// Falha com: TRILHA (texto ou passos errados), FIM (marcar o fim não valeu ou caiu no passado), PONTOS (revelação com pontos errados),
// CORTA (texto da trilha, do título ou da fila cortado ou fora da tela), LACRE (trilha à mostra com o total lacrado) e ERRO.
const { launch, hostTv, wait, OUT } = require('./lib');
const N = +process.env.N || 6, [w, h] = (process.env.TV || '1280x720').split('x').map(Number);
(async () => {
  const b = await launch(), { H, T, end } = await hostTv(b, { n: N, w, h }), bad = [], no = (k, m) => { bad.push(k); console.log('  ' + k, m); };
  await H.ev(`(S.g.scheme='${process.env.SCH || 'dark'}', save(), applyTheme(), 1)`);
  const tri = p => p.evaluate(() => { const e = document.querySelector('.tri'), t = s => (e.querySelector(s) || {}).textContent || ''; return e ? { a: t('.tri-a'), b: t('.tri-b'), n: e.querySelectorAll('.tri-p').length, on: e.querySelectorAll('.tri-p.on').length } : null; });
  const corta = async (p, nm) => { const l = await p.evaluate(() => [...document.querySelectorAll('.tri-a,.tri-b,.tri-c,.cxsb,.cxyou,.tvcx-qn,.tvcx-qp')].filter(e => e.offsetWidth).filter(e => { const r = e.getBoundingClientRect(), q = (e.closest('.tvcx-qi') || document.body).getBoundingClientRect(); return e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline' || r.left < q.left - 1 || r.right > q.right + 1; }).map(e => e.className + ' “' + e.textContent + '”')); if (l.length) no('CORTA', nm + ': ' + l.join(', ')); };
  const ver = async (nm, a, bt, n, on) => { await wait(700); for (const [p, q] of [[H, 'celular'], [T, 'TV']]){ const x = await tri(p); if (process.env.FOTOS) await p.screenshot({ path: `${OUT}/and-${nm}-${q}.png` });
    if (!x || x.a !== a || bt && !x.b.startsWith(bt) || x.n !== n || x.on !== on) no('TRILHA', `${nm} ${q} ${JSON.stringify(x)}`); await corta(p, nm + ' ' + q); } };
  const joga = async () => { await H.ev(`(act({t:'go'}), gPlayers().forEach((p, i) => { G.ans[p.id] = {0: G.letter + 'xy'.repeat(i + 1) + G.round}; if (!i) G.ans[p.id][1] = G.letter + 'abc' + G.round; }), G.phase = 'summary', gPush(), 1)`); };

  await H.ev(`(delete (S.g.modes || {}).stop, startMode('stop'), act({t:'start'}), 1)`); await wait(300); await joga(); await ver('livre', '1 rodada jogada', '', 0, 0);
  if ((await tri(T)).b !== 'Sem fim marcado') no('TRILHA', 'TV não diz que não há fim');
  await H.click('[data-m="goend"]'); await wait(700); await H.click('[data-seg="mendm"] [data-v="rounds"]'); await ver('rodadas', 'Rodada 1 de 5', 'Faltam 4 rodadas', 5, 1);
  // o total nunca fica no passado: baixar até o fundo para na próxima, que vira a última
  await H.ev(`(act({t:'cfg', k:'rounds', v:1}), 1)`); await ver('minimo', 'Rodada 1 de 2', 'Falta 1 rodada', 2, 1); if (!await H.ev('stNext().on')) no('FIM', 'a próxima devia ser a última');
  await H.ev(`(act({t:'nextLast', v:false}), 1)`); await ver('mais', 'Rodada 1 de 3', 'Faltam 2 rodadas', 3, 1);
  await H.ev(`(act({t:'cfg', k:'goal', v:100}), act({t:'cfg', k:'endm', v:'goal'}), 1)`); await ver('meta', 'Meta de 100 pts', 'Faltam 80 pts para ', 1, 0);
  await H.ev(`(act({t:'cfg', k:'rounds', v:4}), act({t:'cfg', k:'endm', v:'both'}), 1)`); await ver('ambos', 'Rodada 1 de 4', 'Faltam 3 rodadas', 4, 1);
  await H.ev(`(act({t:'cfg', k:'rounds', v:2}), act({t:'next'}), 1)`); await wait(400); await joga(); await wait(800); if (!await H.ev('gSealed()')) no('FIM', 'a 2ª de 2 não lacrou'); if (await tri(H) || await tri(T)) no('LACRE', '');

  await H.ev(`(delete (S.g.modes || {}).con, startMode('con'), act({t:'start'}), act({t:'go'}), 1)`); await wait(700); if (!/rodada 1 de 2/i.test(await H.textContent('.mode .mt')) || !/rodada 1 de 2/i.test(await T.textContent('.tv-top'))) no('TRILHA', 'Junta 5 na escrita'); await corta(H, 'escrita');
  await H.ev(`(stopTimer(), G.order = gAll(), Object.assign(G, {phase:'reveal', pi:3, ord: gAll(), ri: gAll().length, cur:null, pend:true, tick:0, gseq:0, curN:0}), gAll().forEach((x, i) => { G.rt[x] = 3 + i; G.ans[x] = Array(10).fill('Eco' + i); }), G.groups = [{id:1, t:'Eco', key:'eco', who: gAll().slice(0, 2), bad:false, ts:1}], G.cfg.rev = 'tap', gPush(), 1)`); await wait(900);
  await H.ev(`(act({t:'next'}), 1)`); await wait(2600); if (process.env.FOTOS){ await H.screenshot({ path: `${OUT}/and-junta-celular.png` }); await T.screenshot({ path: `${OUT}/and-junta-TV.png` }); }
  const rt = JSON.parse(await H.ev('JSON.stringify([myId(), G.rt])')), eu = await H.textContent('#cxYou'), tv = await T.evaluate(() => Object.fromEntries([...document.querySelectorAll('#cxOrd [data-k]')].map(e => [e.dataset.k, (e.querySelector('.tvcx-qp') || {}).textContent])));
  if (eu !== '+' + rt[1][rt[0]]) no('PONTOS', 'celular ' + eu + ' ' + JSON.stringify(rt)); for (const id in rt[1]) if (tv[id] !== '+' + rt[1][id]) no('PONTOS', `TV ${id} ${tv[id]} em vez de +${rt[1][id]}`);
  await corta(H, 'revelação celular'); await corta(T, 'revelação TV');
  await H.ev(`(G.pi = 9, G.cur = null, G.pend = true, G.groups = [], act({t:'next'}), 1)`); await ver('junta', 'Rodada 1 de 2', 'Falta 1 rodada', 2, 1);
  H.errs.concat(T.errs).forEach(e => no('ERRO', e)); console.log('bad', JSON.stringify([...new Set(bad)])); await end(); await b.close(); process.exit(bad.length ? 1 : 0);
})();
