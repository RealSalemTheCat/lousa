// Super Senha com "Quem marca: Adversário": quem é escolhido, o rodízio e os dois celulares da Carta na Testa.
// Uso: node tests/ss-adversario.js
// Falha com QUEM (marca alguém que não é adversário), RODIZIO (uns marcam bem mais que outros, ou a mesma pessoa em seguida sem precisar),
// CARTA (na testa, carta e controle no mesmo celular), GESTO (o celular da testa marca), CONTROLE (o adversário não marca), SOBRA (sem adversário, o anfitrião não assume), FRASE, ESCOLHA.
const { launch, phone, wait } = require('./lib');
const bad = []; const falha = x => { bad.push(x); console.log('  ', x); };
(async () => {
  const b = await launch();
  const nova = async (n, cfg) => { const H = await phone(b); await H.ev(`(simStart(${n}), S.g.mute = true, 1)`); await wait(1500);
    await H.ev(`(botThink = () => {}, SIM.bots.forEach(b => { b.t.forEach(clearTimeout); b.t = []; }), startMode('senha'), 1)`); await wait(1200);
    await H.ev(`ssBank().then(() => { Object.assign(G.cfg, ${JSON.stringify({ room: 'on', who: 'opp', src: ['app'], enc: false, rounds: false, endm: 'turns', turns: 6, norep: false, ...cfg })}); act({t:'ssStart'}); if (G.phase === 'teams'){ act({t:'ssDraw', mode:'all'}); act({t:'ssDrawSkip'}); act({t:'ssTeamsOk'}); } gPush(); return 1; })`); await wait(500); return H; };
  // joga N vezes só no estado e devolve quem marcou em cada uma
  const VEZES = n => `(() => { const R = []; for (let i = 0; i < ${n} && G.phase === 'prep'; i++){ const tn = G.tn, L = ssOpps(tn), livres = L.filter(id => id !== tn.cd);
      R.push({dev: tn.dev, cd: tn.cd || '', g: tn.g, d: tn.d, livres, mk: {...G.mk}, last: G.mkL}); ssGo(); G.hist.push({k: tn.k, g: tn.g, d: tn.d, round: G.round, rule: -1, cards: [], bonus: 0, why:'skip', at: 0, dur: 0, ts: []}); ssGiveBack(tn.q, true); G.tn = null; ssAfterVez(); if (G.phase === 'score') ssNextPass(); }
      return {R, mk: {...G.mk}, me: myId()}; })()`;
  for (const [nome, n, cfg] of [['equipes na testa', 5, { fmt: 'teams', tsize: 2, dev: 'host', where: 'head' }], ['equipes no telão', 7, { fmt: 'teams', tsize: 2, where: 'tv' }], ['todos com todos', 5, { fmt: 'rr', dev: 'player', where: 'head', turns: 2 }], ['vizinho, Rajada', 5, { fmt: 'solo', sgive: 'nx', mode: 'lr' }], ['sorteio', 5, { fmt: 'teams', tsize: 2, where: 'tv', opp: 'rand' }]]){
    const H = await nova(n, cfg), { R, mk, me } = await H.ev(VEZES(30)), head = cfg.where === 'head'; if (head && cfg.dev === 'host') delete mk[me];   // o celular do anfitrião está na testa: ele não marca if (R.length < 10) falha(`${nome}: só ${R.length} vezes`);
    for (const x of R){ if (!x.livres.includes(x.dev) || x.g.includes(x.dev) || x.d.includes(x.dev)) falha(`QUEM ${nome}: ${x.dev}`); if (head && (!x.cd || x.cd === x.dev)) falha(`CARTA ${nome}: carta ${x.cd}, controle ${x.dev}`); if (!head && x.cd) falha(`CARTA ${nome}: sobrou um segundo celular`);
      if (cfg.opp !== 'rand'){ const m = Math.min(...x.livres.map(id => x.mk[id])); if (x.mk[x.dev] !== m) falha(`RODIZIO ${nome}: marcou quem já tinha ${x.mk[x.dev]}, havia quem tinha ${m}`); if (x.dev === x.last && x.livres.some(id => id !== x.dev && x.mk[id] === m)) falha(`RODIZIO ${nome}: a mesma pessoa em seguida`); } }
    const c = Object.values(mk); console.log(nome, R.length, 'vezes; cada um marcou', c.sort((a, b) => a - b).join(' ')); if (cfg.opp !== 'rand' && Math.max(...c) - Math.min(...c) > 2) falha(`RODIZIO ${nome}: ${c}`);
    if (H.errs.length) falha('erro ' + H.errs[0]); await H.context().close(); }
  // de verdade na tela: este celular com a carta (não marca) e depois como adversário (marca)
  for (const papel of ['testa', 'controle']){ const H = await nova(5, { fmt: 'teams', tsize: 2, dev: 'host', where: 'head', time: 60 });
    await H.ev(`((${papel === 'testa'}) || (() => { const x = G.sched.find(q => q.k !== ssKeyOf(myId())); Object.assign(G.tn, {k: x.k, g: x.g, d: x.d, dev: myId(), cd: x.g[0]}); })(), gPush(), 1)`); await wait(500);
    const frase = await H.evaluate(() => [...document.querySelectorAll('.ss-axdevt')].map(e => e.textContent).join(' ')); if (!(papel === 'testa' ? /vai aparecer neste celular.*Quem marca é o adversário/ : /Desta vez você marca/).test(frase)) falha('FRASE ' + papel + ': ' + frase); await H.shot('ss-adv-' + papel);
    await H.click('[data-ss="ready"]'); await wait(300); await H.ev(`(gameAct(ssCd(G.tn), {t:'ssLay', id: G.tn.id}), 1)`); await wait(4700); const k = await H.ev(`ssKind()`);
    if (papel === 'testa'){ if (k !== 'head') falha('CARTA este celular é ' + k); await H.evaluate(() => { const s = document.querySelector('#ssPlay .ss-st'), r = s.getBoundingClientRect(); const o = { bubbles: true, clientX: r.right - 30, clientY: r.top + r.height / 2, pointerId: 1 }; s.dispatchEvent(new PointerEvent('pointerdown', o)); s.dispatchEvent(new PointerEvent('pointerup', o)); }); await wait(400); if (await H.ev(`ssLogNow()`)) falha('GESTO o celular da testa marcou'); }
    else { if (k !== 'ctl') falha('CONTROLE este celular é ' + k); else { await H.click('#ssPlay [data-ssk="o"]'); await wait(500); if (await H.ev(`G.tn.log`) !== 'o') falha('CONTROLE o toque não valeu'); } }
    await H.shot('ss-adv-' + papel + '-vez'); if (H.errs.length) falha('erro ' + H.errs[0]); await H.context().close(); }
  const H = await nova(5, { fmt: 'solo', sgive: 'all', where: 'head' }), z = await H.ev(`({dev: G.tn.dev === myId(), cd: G.tn.cd || ''})`); if (!z.dev || z.cd) falha('SOBRA sem adversário, quem marca não é o anfitrião');
  // "Escolhido": tocar em outro celular na antessala muda a tela na hora, e o do adversário não aparece na lista
  const E = await nova(5, { fmt: 'rr', dev: 'pick', where: 'head' }), dv = await E.ev(`G.tn.dev`); if (await E.$(`.mode [data-ss="dev"][data-id="${dv}"]`)) falha('CARTA o celular do adversário pode ser escolhido para a carta');
  await E.click('.mode [data-ss="dev"][aria-pressed="false"]'); await wait(400); const on = await E.evaluate(() => (document.querySelector('.mode [data-ss="dev"][aria-pressed="true"]') || { dataset: {} }).dataset.id), cd = await E.ev(`G.tn.cd`); if (on !== cd || await E.ev(`G.tn.dev`) !== dv) falha('ESCOLHA a tela não mostra o celular escolhido');
  await b.close(); console.log(bad.length ? 'bad ' + JSON.stringify(bad) : 'adversário ok'); process.exit(bad.length ? 1 : 0);
})();
