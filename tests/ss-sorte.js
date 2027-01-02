// Super Senha: partidas inteiras com regras sorteadas, jogadas depressa no aparelho do anfitrião, para achar combinação que trava ou estraga o jogo.
// Uso: node tests/ss-sorte.js [partidas]   (padrão 120; SEMENTE=7 repete uma; ANTES=1 mostra as regras de cada falha)
// Falha com ACABA (a partida não termina), VAZIA (vez sem nenhuma senha), VISTA (a vez começa com a senha que ficou à mostra na anterior), REGRA (rodadas diferentes que não passam pelas três),
// VEZES (uns adivinham mais que outros), ENCOMENDA (pedida onde não vale ou perdida), PONTOS (conta quebrada), ERRO,
// IGUAIS (a mesma senha de duas pessoas não virou uma carta só), CAIU (quem marcava saiu: antes da vez outro assume; no meio, a vez espera o anfitrião escolher) e RECARREGA (o anfitrião recarrega e a partida fica presa).
const { launch, phone, wait } = require('./lib');
const N = +process.argv[2] || 120, S0 = +process.env.SEMENTE || 1;
const JOGA = `(async sem => { let s = sem * 7919; const R = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, um = a => a[Math.floor(R() * a.length)], F = [], fez = [];
  const E = {tfT:[2,3], tfW:['all','app'], tfSk:[true,false], tfD:['each','one'], tfM:['giver','host'], tfS:[true,false], tfBr:[true,false], where:['head','tv'], room:['on','off'], dev:['host','player','pick'], who:['self','opp'], opp:['rot','rand'], fmt:['teams','rr','solo'], tsize:[2,3,4], tmake:['s','m'], tguess:['r','s'], rrrole:[1,2], rrpts:['b','g'], sgive:['all','nx','rd'], endm:['turns','goal','both'], skipMode:['free','lim','cost'], skipTo:['deck','out'],
    bagEmpty:['fill','end'], bagDup:['join','keep'], judge:['vote','host','no'], encWho:['last','once'], encWhere:['first','mix'], encSkip:['no','yes'], rounds:[true,false], rSame:[true,false], enc:[true,false], tBonus:[true,false], norep:[true,false], src:[['app'],['bag'],['app','bag'],['app','dic'],['app','dic','bag']], turns:[1,2,3], goal:[5,10,20], bagN:[1,2,5], bagOld:[0,5], lrN:[4,8,15], skips:[1,3], time:[20,60]};
  S.g.modes = {}; if (G) endMode(); startMode('senha'); await ssBank(); G.cfg = Object.assign({}, SS_DEF, {src: SS_DEF.src.slice()}); const poe = (k, v) => { fez.push(k + '=' + v); act(k === 'preset' ? {t:'ssCfg', preset: v} : {t:'ssCfg', k, v}); };
  for (let i = 0; i < 2; i++){ if (R() < .4) poe('mode', um(['nt', 'lr', 'tf'])); if (R() < .5) poe('preset', um(ssPresets(G.cfg.mode))[0]); for (let j = Math.floor(R() * 9); j--;){ const k = um(Object.keys(E)); poe(k, um(E[k])); } }
  if (G.cfg.room === 'off') ssNames().splice(0, 99, ...['Ana', 'Beto', 'Caio', 'Duda', 'Edu'].map((name, i) => ({id:'n' + i, name, icon:'', accent:'#f80', on:true}))); else ssNames().length = 0;
  const c = G.cfg; act({t:'ssStart'}); let vezes = 0, passos = 0, visto = '', regras = new Set(), conta = {}, enc = 0, pulou = false; if (G.phase === 'setup') return {F: [], fez, nada: 1};
  const lim = () => (c.endm === 'turns' ? 60 : 45) * Math.max(4, G.sched.length);
  while (G.phase !== 'end' && passos++ < 4000 && vezes < lim()){
    const f = G.phase; if (f === 'setup'){ F.push('ACABA voltou aos ajustes'); break; }
    if (f === 'fase'){ act({t:'ssFaseGo'}); continue; }
    if (f === 'bag' && c.mode === 'tf'){ const q = G.pl.map(id => ssQt(id)); if (q.reduce((a, x) => a + x, 0) !== c.rCards || Math.max(...q) - Math.min(...q) > 1) F.push('COTA ' + q); G.pl.forEach(id => { while ((G.bag[id] || []).length < ssQt(id) && R() < .97) gameAct(id, R() < .8 ? {t:'ssSgPick', n: um(G.sg[id]).n} : {t:'ssBagAdd', w:'bicho ' + Math.floor(R() * 1e4)}); }); act({t:'ssBagClose'}); act({t:'ssBagGo'}); if (G.phase === 'bag') ssAfterBag(); if (SSD.deck.length !== c.rCards) F.push('COTA o saco ficou com ' + SSD.deck.length + ' de ' + c.rCards); continue; }
    if (f === 'bag'){ G.pl.forEach((id, i) => { for (let j = 0; j < c.bagN; j++) gameAct(id, {t:'ssBagAdd', w: ['banana', 'cadeira', 'foguete', 'girafa', 'panela', 'sorvete', 'violão'][(i + j) % 7] + (R() < .3 ? '' : ' ' + ['azul', 'velho', 'torto', 'maluco', 'gigante'][i % 5] + 'abcde'[j])}); }); act({t:'ssBagClose'}); act({t:'ssBagGo'}); continue; }
    if (f === 'teams'){ act({t:'ssDraw', mode:'all'}); act({t:'ssDrawSkip'}); act({t:'ssTeamsOk'}); continue; }
    if (f === 'prep'){ const tn = G.tn; vezes++; if (!tn.q.length){ F.push('VAZIA na vez ' + vezes); if (F.length > 3) break; }
      if (visto && tn.q[0] && tn.q[0].s !== 'enc' && tn.q[0].w === visto && SSD.deck.length + tn.q.length > 2) F.push('VISTA ' + visto); visto = ''; regras.add(tn.rule);
      if (R() < .06){ if (tn.q.some(x => x.s === 'enc')) enc = -9; const tinha = tn.q.some(x => x.s === 'enc'), k = tn.k; act({t:'ssSkipTurn'}); if (tinha && !G.enc[k] && !(G.tn && G.tn.k === k && G.tn.q.some(x => x.s === 'enc'))) F.push('ENCOMENDA sumiu ao pular a vez'); pulou = true; continue; }
      conta[tn.g[0]] = (conta[tn.g[0]] || 0) + 1; ssGo(); let log = '', n = Math.floor(R() * (tn.lr ? 20 : 12)); while (n--){ const v = ssView(tn, log); if (v.out) break; const x = um(c.mode === 'tf' && tn.rule ? ['o', 'o', 's', 'f', 'e'] : ['o', 'o', 's', 'f']); if (x === 's' && (ssSkipsLeft(v) <= 0 || (tn.lr && v.Q.length < 2))) continue; log += x; }
      tn.t0 = hostNow() - 15000; tn.log = log; tn.lv = log.length; tn.st = 'end'; const v = ssView(tn, log); if (v.Q.length && !tn.lr && c.mode !== 'tf') visto = tn.q[v.Q[0]].w; ssClose(); renderMode(); continue; }
    if (f === 'vez'){ const h = G.hist[G.vz.h]; h.cards.forEach((e, i) => { if (R() < .3){ act({t:'ssContest', i}); if (G.vz.vote){ ssVerdict(R() < .5); G.vz.vote = null; } } }); if (h.cards.length && R() < .3) act({t:'ssFix', i: 0, r: um(['o', 's', 'f'])}); act({t:'ssNext'}); continue; }
    if (f === 'score'){ if (Object.values(ssTotals()).some(x => !isFinite(x))) F.push('PONTOS'); renderMode(); act({t:'ssScoreGo'}); continue; }
    if (f === 'enc'){ enc++; if (c.mode === 'lr') F.push('ENCOMENDA na Rajada não aparece para ninguém'); act({t:'ssEncAdd', w:'elefante cor de rosa'}); act(R() < .8 ? {t:'ssEncSend'} : {t:'ssEncSkip'}); continue; }
    F.push('ERRO fase ' + f); break; }
  if (G.phase !== 'end') F.push('ACABA não terminou: ' + vezes + ' vezes, fase ' + G.phase);
  if (c.rounds && c.mode !== 'lr' && c.endm === 'turns' && (c.rSame || c.fmt !== 'teams' && c.turns > 0) && G.phase === 'end' && c.rSame && [0, 1, 2].some(x => !regras.has(x))) F.push('REGRA só ' + [...regras]);
  if (c.endm === 'turns' && !(c.rounds && c.rSame) && !pulou && c.fmt === 'solo' && G.phase === 'end' && !(c.src.join() === 'bag' && c.bagEmpty === 'end') && new Set(Object.values(conta)).size > 1) F.push('VEZES ' + JSON.stringify(conta));
  renderMode(); return {F: [...new Set(F.map(x => x))].slice(0, 5), fez, vezes, nt: c.mode}; })`;
(async () => {
  const b = await launch(), H = await phone(b); await H.ev(`(simStart(4), S.g.mute = true, 1)`); await wait(1500); await H.ev(`(botThink = () => {}, SIM.bots.forEach(b => { b.t.forEach(clearTimeout); b.t = []; }), gPush = () => {}, 1)`);
  const T = new Map(); let nada = 0, tot = 0;
  for (let i = 0; i < N; i++){ const e0 = H.errs.length; let r; try{ r = await H.ev(JOGA + `(${S0 + i})`); }catch(e){ r = { F: ['ERRO ' + e.message.split('\n')[0]], fez: [] }; } if (H.errs.length > e0) r.F.push('ERRO ' + H.errs[e0]); if (r.nada) nada++; tot += r.vezes || 0;
    for (const f of r.F){ const k = f.split(' ')[0] + (/ERRO|ENCOM|ACABA/.test(f) ? ' ' + f.slice(6, 90).replace(/\d+/g, 'n') : ''); if (!T.has(k)) T.set(k, []); T.get(k).push(S0 + i); if (process.env.ANTES) console.log(S0 + i, f, '|', r.fez.join(' ')); } }
  // casos que o sorteio não alcança: senha igual de duas pessoas, quem marca cai, e o anfitrião recarrega no meio
  const falha = x => T.set(x, [0]);
  const nova = (cfg, mais = '') => H.ev(`(endMode(), startMode('senha'), ssBank().then(() => { G.cfg = Object.assign({}, SS_DEF, {src: ['app'], room:'on', norep:false}, ${JSON.stringify(cfg)}); act({t:'ssStart'}); ${mais}; return 1; }))`);
  await nova({ src: ['bag'], fmt: 'rr', bagN: 1, bagOld: 0, bagEnd: 'h' }, `ssPl().forEach((id, i) => gameAct(id, {t:'ssBagAdd', w: i < 2 ? 'Girafa' : 'bicho' + 'abcdef'[i]}))`);
  const ig = await H.ev(`(ssBagCards().filter(x => normT(x.w) === 'girafa').map(x => x.by.length).join())`); if (ig !== '2') falha('IGUAIS a senha de duas pessoas virou ' + ig);
  for (const fase of ['prep', 'play']){ await nova({ fmt: 'rr', who: 'opp', where: 'head', dev: 'player' }, `const o = ssPl().filter(x => x !== myId()); Object.assign(G.tn, {g:[o[0]], d:[o[1]], cd:o[0], dev:o[2]}); ${fase === 'play' ? `ssGo(); G.tn.t0 = hostNow() - 3000; G.tn.log = 'oo'; G.tn.lv = 2;` : ''}`);
    const r = await H.ev(`(() => { const id = G.tn.dev, pe = [...NET.peers.values()].find(p => p.card && p.card.id === id); pe.open = false; pushRoster(); const z = {dev: ssHasDev(G.tn.dev) && G.tn.dev !== id, cd: ssHasDev(ssCd(G.tn)), log: G.tn.log}; if (G.phase === 'play'){ z.dev = !!G.pz && G.pz.why === 'gone' && G.tn.dev === id; act({t:'ssTake'}); gResume(1, 0); pzEnd(); z.dev = z.dev && !G.pz && ssHasDev(G.tn.dev); ssMark('o'); z.log = G.tn.log; } pe.open = true; pushRoster(); return z; })()`);
    if (!r.dev || !r.cd || (fase === 'play' && r.log !== 'ooo')) falha('CAIU ' + fase + ' ' + JSON.stringify(r)); }
  await H.ev(`(G.tn.st = 'end', G.tn.te = hostNow() - 3000, hostClear(ssWT), ssWT = 0, renderMode(), 1)`); await wait(600); if (await H.ev(`G.phase`) !== 'vez') falha('RECARREGA a vez não fechou');
  await nova({ fmt: 'teams' }, `act({t:'ssDraw', mode:'one'}); hostClear(MV.ssDrawT); MV.ssDrawT = 0; G.draw.t0 = hostNow() - 60000; renderMode()`); await wait(700); if (await H.ev(`G.draw.st`) !== 'done') falha('RECARREGA o sorteio ficou preso');
  await b.close(); for (const [k, v] of T) console.log(k, v.length + ' partidas, sementes ' + v.slice(0, 8).join(' '));
  console.log(N, 'partidas,', tot, 'vezes,', nada, 'recusadas no começo'); console.log(T.size ? 'bad ["' + T.size + ' defeitos"]' : 'sorte ok'); process.exit(T.size ? 1 : 0);
})();
