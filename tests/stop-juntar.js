// Adedonha: juntar respostas mostra os pontos sendo divididos, na votação e no resumo (celular do anfitrião, bots parados).
// Uso: node tests/stop-juntar.js [jogadores]   (quadros tests/out/jt-*.png; SCH=light, CEL=320x568)
// Falha com CENA (a divisão não aparece, ou aparece quando não há o que dividir), PONTOS (o número não vai do valor cheio ao de cada um),
// CURTA (a votação segue antes de a divisão acabar), PULA (o toque não pula, ou aperta o que está embaixo), DESFAZ (coberto ou não devolve),
// SOBROU (camada presa), FORA (carta fora da lista) e LUGAR (o rosto não pousa no lugar dele).
const { launch, phone, room, wait, OUT } = require('./lib');
(async () => {
  const n = +process.argv[2] || 5, b = await launch(), H = await phone(b, {scheme: process.env.SCH || 'dark'}), bad = []; await room(H, n - 1); await H.ev('(botThink = () => {}, 1)');
  const ok = (c, m) => { if (!c) bad.push(m); }, foto = k => H.screenshot({path: `${OUT}/jt-${k}-${n}${process.env.SCH === 'light' ? '-claro' : ''}.png`});
  // t = [primeira, segunda, terceira]: as três primeiras respostas da categoria; as outras são todas diferentes
  const mesa = (cfg, prep) => H.ev(`(() => { startMode('stop'); Object.assign(G.cfg, {review:'player', order:'alpha', time:0, vtime:0, rep:5, uniq:10, mem:false}, ${JSON.stringify(cfg)});
    Object.assign(G, {final:['Comida', 'Objeto', 'Nome'], letter:'B', round:1, used:['B'], ans:{}, marks:{}, links:{}, vdone:{}, force:{}, radj:{}, full:[], corr:null, vtOver:-1, ci:0, pi:0, si:0});
    G.porder = [...gAll().filter(id => id !== myId()), myId()]; G.porder.forEach((id, i) => { G.ans[id] = {0: ['Banana', 'Beterraba', 'Bolo'][i] || 'B' + 'aeiou'[i % 5] + 'zxkw'[i % 4] + i, 1:'Bola' + i, 2:'Bia' + i}; }); MV.ans = G.ans[myId()];
    G.phase = 'review'; G.seq = G.cfg.review === 'cat' ? null : voteSeq(); ${prep || ''}; gPush(); return 1; })()`);
  const junta = (x, y) => H.ev(`(() => { const a = G.porder[${x}], b = G.porder[${y}], c = pgCtx(); PG.pick = 'a:0:' + a; pgDrop('0:' + b); return 1; })()`);
  const num = `(e => e ? e.textContent.replace(/\\s+/g, ' ') : '')(document.querySelector('.adx-dc'))`, camada = `!!document.querySelector('.adx-jl')`;
  const lugar = `(() => { const g = [...document.querySelectorAll('.adx-jv')]; if (!g.length) return -1; const av = [...document.querySelectorAll('.vtc-sa .mav')]; let m = 0; g.forEach(e => { const a = e.getAnimations()[0]; a.pause(); a.currentTime = a.effect.getTiming().duration - .1; const r = e.firstElementChild.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    m = Math.max(m, Math.min(...av.map(v => { let q = v, dx = 0, dy = 0; const z = v.getBoundingClientRect(); const jb = v.closest('.adx-jb'), t = jb ? new DOMMatrix(getComputedStyle(jb).transform) : null; if (t && !t.isIdentity){ const A = jb.getAnimations()[0], ct = A.currentTime; A.currentTime = 1e4; const w = v.getBoundingClientRect(); A.currentTime = ct; return Math.hypot(w.left + w.width / 2 - x, w.top + w.height / 2 - y); } return Math.hypot(z.left + z.width / 2 - x, z.top + z.height / 2 - y); }))); a.play(); }); return +m.toFixed(1); })()`;
  // 1. na votação: a segunda entra na primeira
  await mesa({}, `G.vdone[G.porder[0] + '|0'] = 1; G.si = 1`); await wait(1600); await junta(1, 0); await wait(120);
  const l1 = await H.ev(lugar); ok(l1 >= 0 && l1 < 4, `LUGAR votação ${l1}`); await wait(500); ok(await H.ev(`!!document.querySelector('.adx-st .vtc-split.live') && !${camada}`), 'CENA votação'); await foto('voto1');
  await wait(2300); await foto('voto2'); ok(await H.ev(`document.querySelectorAll('.adx-sg').length === 2`), 'PONTOS barra');
  ok(await H.ev(`(() => { const m = document.getElementById('pgMsg'), p = document.querySelector('.adx-cd .vtc-pts').getBoundingClientRect(); return !m || m.hidden || m.getBoundingClientRect().top >= p.bottom - 1; })()`), 'DESFAZ em cima dos pontos'); await wait(1500); ok(await H.ev('G.si') === 1, 'CURTA'); await foto('voto3');
  ok(await H.ev(`rowOf(G.porder[0] + '|0').pts === 5 && rowOf(G.porder[1] + '|0').pts === 5`), 'PONTOS'); await wait(1500); ok(await H.ev('G.si') === 2, 'CENA não seguiu');
  // a terceira entra num grupo que já dividia
  await wait(1200); await junta(2, 0); await wait(3300); ok(await H.ev(`document.querySelectorAll('.adx-cd .vtc-sa').length === 3 && !!document.querySelector('.vtc-split.live')`), 'CENA terceira'); await foto('voto-tres'); await wait(1200);
  await H.tap('#pgMsg [data-pgx="undo"]'); await wait(600); ok(await H.ev(`G.si === 2 && !G.jn && voteGroup(0, G.porder[2]).length === 1 && !document.querySelector('.vtc-split')`), 'DESFAZ votação'); await wait(1200); ok(await H.ev('G.si') === 2, 'DESFAZ pulou a resposta');
  // com uma anulada, ou quando igual vale o mesmo, não há o que dividir
  await mesa({}, `G.vdone[G.porder[0] + '|0'] = 1; G.marks[G.porder[0] + '|0'] = {bad: G.porder.slice(1), ok:[], ov:null}; G.si = 1`); await wait(900); await junta(1, 0); await wait(700); ok(await H.ev(`!document.querySelector('.adx-sb') && !!document.querySelector('.vtc-no')`), 'CENA com anulada');
  // 2. no resumo e na conferência por categoria: a carta vem por cima
  for (const [k, cfg] of [['resumo', {}], ['lista', {review:'cat'}]]){
    const prep = k === 'resumo' ? `G.si = G.seq.findIndex(x => x.recap); G.porder.forEach(id => { G.vdone[id + '|0'] = 1; })` : '';
    await mesa(cfg, prep); await wait(1200); await junta(1, 0); await wait(120); const l = await H.ev(lugar); ok(l >= 0 && l < 4, `LUGAR ${k} ${l}`); await wait(700); ok(await H.ev(camada), `CENA ${k}`); await foto(k + '1');
    ok(await H.ev(`(() => { const c0 = document.querySelector('.adx-jl .vtc-card'); if (!c0) return false; const c = c0.getBoundingClientRect(), a = modeEl.querySelector('.mb').getBoundingClientRect(); return c.top >= a.top - 1 && c.bottom <= a.bottom + 1 && c.left >= 0 && c.right <= innerWidth; })()`), `FORA ${k}`);
    ok(await H.ev(`(b => { if (!b) return false; const r = b.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return b.contains(e); })(document.querySelector('#pgMsg [data-pgx="undo"]'))`), `DESFAZ coberto ${k}`);
    await wait(2300); await foto(k + '2'); await wait(2300); ok(!await H.ev(camada), `SOBROU ${k}`); await wait(700); await foto(k + '3'); ok(await H.ev(`rowOf(G.porder[0] + '|0').pts === 5`), `PONTOS ${k}`);
    await H.tap('#pgMsg [data-pgx="undo"]'); await wait(400); ok(await H.ev(`rowOf(G.porder[0] + '|0').pts === 10 && !${camada}`), `DESFAZ ${k}`);
    // toque pula e não aperta nada; juntar de novo no meio troca a cena
    await junta(1, 0); await wait(500); ok(await H.ev(camada), `CENA de novo ${k}`); const s0 = await H.ev(`JSON.stringify([G.marks, G.links, G.si, G.ci])`), p = await H.ev(`(r => [r.left + r.width / 2, r.top + 40])(modeEl.querySelector('.mb').getBoundingClientRect())`);
    await H.touchscreen.tap(...p); await wait(350); ok(!await H.ev(camada) && s0 === await H.ev(`JSON.stringify([G.marks, G.links, G.si, G.ci])`), `PULA ${k}`);
    await junta(2, 0); await wait(400); await junta(3, 0); await wait(400); ok(await H.ev(`document.querySelectorAll('.adx-jl').length === 1 && document.querySelectorAll('.adx-jl .vtc-sa').length === 4`), `CENA seguida ${k}`);
    await H.ev(`(${k === 'resumo' ? "act({t:'si', d:1})" : "act({t:'ci', d:1})"}, 1)`); await wait(500); ok(!await H.ev(camada), `SOBROU ao trocar de tela ${k}`);
  }
  await mesa({rep:10}, `G.si = G.seq.findIndex(x => x.recap)`); await wait(700); await junta(1, 0); await wait(500); ok(!await H.ev(camada), 'CENA sem divisão');
  await wait(1500); ok(await H.ev(`!document.querySelector('.adx-jv')`), 'SOBROU rosto');
  console.log('com problema:', JSON.stringify(bad)); console.log('errs', H.errs); await b.close(); process.exit(bad.length || H.errs.length ? 1 : 0);
})().catch(e => { console.error('com problema: ["TESTE', e.message, '"]'); process.exit(1); });
