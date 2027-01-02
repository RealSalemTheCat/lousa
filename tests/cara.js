// É a Sua Cara: banco de perguntas, segredo dos votos, quedas, quem chega no meio, um celular só, saco preto e posição de tudo na tela.
// Uso: node tests/cara.js [banco|quebra|sozinho|repete|ordem|segredo|entra|passa|saco|pimenta|lugar|all]   (lugar: MESAS=3,8,16 CELS=320x568,412x839,844x390 SCH=light FOTOS=1)
// Falha com: BANCO (pergunta fora do padrão ou repetida), VAZOU (voto antes da hora ou de quem é), VOLTA (voto dado sem sinal se perdeu, anfitrião recarregou), ENTRA (quem chegou não vota),
// PIMENTA (quem pediu primeiro, devolução, veto, escolha, quem saiu, banidas), PASSA (a vez de quem está sem celular), SACO, ORDEM (a contagem com suspense perde voto, erra a ficha que decide ou ameaça quem não devia), FORA (algo saiu do palco), COBRE (rosto ou nome por cima de outro, da pergunta ou do relógio), FIM e ERRO.
const { pair, launch, phone, wait, OUT } = require('./netlib'), fs = require('fs'), path = require('path');
const WHICH = process.argv[2] || 'all', bad = [], no = (k, x = '') => { bad.push(`${k} ${x}`); console.log('  falhou:', k, x); };
const till = async (P, x, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms){ if (await P.ev(`!!(${x})`)) return true; await wait(80); } return false; };
const start = async (H, cfg = '{}') => { await H.ev(`(botThink = () => {}, startMode('cara'), caBank(), Object.assign(G.cfg, ${cfg}), 1)`); await till(H, '!!CAB'); await H.ev(`(act({t:'start'}), 1)`); if (!await till(H, `G.phase === 'vote' || G.phase === 'bag'`)) no('FIM', 'não começou'); };
const CASE = {
  async banco(){
    const w = {}; new Function('window', fs.readFileSync(path.join(__dirname, '..', 'perguntas.js'), 'utf8'))(w); const seen = new Set(), n = {1:0, 2:0, 3:0, 4:0}, norm = t => t.normalize('NFD').replace(/[^a-zA-Z ]/g, '').toLowerCase();
    for (const [id, nome, cor, , txt0, lv] of [...w.CA_BANK, ...w.CA_HOT]){ const L = txt0.split('\n').filter(Boolean).map(l => lv ? l + '|' + lv : l); if (L.length < (lv ? 14 : 20)) no('BANCO', nome + ' com ' + L.length); if (!/^#[0-9a-f]{6}$/.test(cor)) no('BANCO', 'cor de ' + id);
      for (const l of L){ const [t, h, v, x] = l.split('|'); if (x !== undefined || !n.hasOwnProperty(v)) no('BANCO', 'linha: ' + l); n[v]++; if (!/^Quem .+\?$/.test(t) || t.length > 74 || t.split(' ').some(p => p.length > 16)) no('BANCO', 'pergunta: ' + t + ' ' + t.length); if (!h || h.length > 26) no('BANCO', 'título: ' + h); for (const k of [norm(t), 'h ' + norm(h)]){ if (seen.has(k)) no('BANCO', 'repetida: ' + l); seen.add(k); } } }
    console.log('banco', JSON.stringify(n)); return [];
  },
  // a predefinição do quebra-gelo: só os dois temas dela, revezando, sem picante e sem pimenta
  async quebra(b){
    const H = await phone(b); await H.ev(`(simStart(3), S.g.mute = true, 1)`); await wait(1500); await H.ev(`(startMode('cara'), caBank(), 1)`); await till(H, '!!CAB'); await H.ev(`(pdApply(pdReady('cara').find(x => x.id === 'r:prim').v), botThink = () => {}, act({t:'start'}), 1)`); if (!await till(H, `G.phase === 'vote'`)) no('FIM', 'não começou');
    const L = JSON.parse(await H.ev(`(() => { const L = [[G.q.k, G.q.t]]; for (let i = 1; i < 12; i++){ caDeal(0); L.push([G.q.k, G.q.t]); } return JSON.stringify({L, pim: caPimOn(), n: caPool(G.cfg).map(x => x.n + x.k)}); })()`));
    if (L.pim || L.L.some(([k], i) => !['pcara', 'nhora'].includes(k) || i && k === L.L[i - 1][0]) || new Set(L.L.map(x => x[1])).size < 12 || L.n.some(x => !/^[12](pcara|nhora)$/.test(x))) no('QUEBRA', JSON.stringify(L.L)); console.log('quebra', L.n.length, 'perguntas'); return [H];
  },
  // votou sozinho: paga só quem foi o único da rodada; com mais de um, ou com voto sem rosto, ninguém
  async sozinho(b){
    const H = await phone(b); await H.ev(`(simStart(5), S.g.mute = true, 1)`); await wait(1800); await start(H, `{vtime:0, board:0, rounds:9, prn:true, prW:['so'], prT:['prenda']}`);
    const caso = async (v, want, show = true) => { const r = JSON.parse(await H.ev(`(() => { const O = G.order, v = ${JSON.stringify(v)}; G.cfg.show = ${show}; CAD.votes = {}; v.forEach((x, i) => { CAD.votes[O[i]] = O[x]; }); caTally(-60000); act({t:'next'}); const r = {ph: G.phase, who: G.pr && G.phase === 'pay' ? O.indexOf(G.pr.who[0]) : -1, n: G.pr && G.phase === 'pay' ? G.pr.who.length : 0, lb: G.pr && G.pr.lb}; if (G.phase === 'pay'){ G.pr.v = 1; act({t:'next'}); } r.dp = G.phase; return JSON.stringify(r); })()`)); if (r.who !== want || r.dp !== 'vote' || want >= 0 && (r.n !== 1 || r.lb.join() !== 'Votou,sozinho')) no('SOZINHO', JSON.stringify([v, show, r])); };
    await caso([1, 1, 1, 2, 1], 3); await caso([1, 1, 1, 2, 3], -1); await caso([1, 1, 1, 1, 1], -1); await caso([1, 1, 1, 2, 1], -1, false); await caso([2, 2, 0, 0, 1], 4); return [H];
  },
  // com um tema só e só as de maiores de 18 há 3 perguntas: trocando 30 vezes, nenhuma pode voltar na mesma partida
  async repete(b){
    const H = await phone(b); await H.ev(`(simStart(3), S.g.mute = true, 1)`); await wait(1500); await start(H, `{vtime:0, cats:['dia'], lv:[4]}`);
    const L = JSON.parse(await H.ev(`(() => { const L = [G.q.t]; for (let i = 0; i < 30; i++){ caDeal(1); L.push(G.q.t); } return JSON.stringify(L); })()`)); if (new Set(L).size !== L.length) no('REPETE', L.filter((x, i) => L.indexOf(x) !== i).join(' ')); return [H];
  },
  // 8.000 mesas sorteadas: a ordem das fichas é teatro, mas os votos são os mesmos e a ficha marcada é a última que muda quem está na frente
  async ordem(b){
    const H = await phone(b); await H.ev(`(simStart(3), startMode('cara'), 1)`); await wait(1500); const r = JSON.parse(await H.ev(`(() => { const o0 = G.order, bad = [], sc = {}; let mx = 0; for (let it = 0; it < 8000; it++){
      const n = 3 + it % 14, O = Array.from({length:n}, (_, i) => 'p' + i), f = Math.random() * .8, one = {}, c = {}; G.order = O; O.forEach(i => { if (Math.random() < .93) one[i] = Math.random() < f ? 'p1' : pick(O); }); Object.values(one).forEach(x => { c[x] = (c[x] || 0) + 1; });
      const m = Math.max(0, ...Object.values(c)), sus = O.filter(x => c[x]), win = m > 1 ? sus.filter(x => c[x] === m) : []; if (!sus.length) continue; CAH.sc = ''; const o = caOrder(one, sus, win), T = caTimes({to: one, ...o, win}), s = CAH.sc; mx = Math.max(mx, T.vE); if (s) sc[s] = (sc[s] || 0) + 1;
      if (o.ord.slice().sort().join() !== Object.keys(one).sort().join() || sus.some(x => !o.cand.includes(x))) bad.push('perde voto'); if (T.k.length !== o.ord.length || T.k.some((x, i) => i && x <= T.k[i - 1]) || T.vE < T.k[T.k.length - 1] + 480) bad.push('tempo');
      if (o.key < 0) continue; const g = {}; let at = -1, pv = ''; o.ord.forEach((i, k) => { g[one[i]] = (g[one[i]] || 0) + 1; const q = Math.max(...Object.values(g)), l = Object.keys(g).filter(x => g[x] === q).join(); if (l !== pv) at = k; pv = l; }); if (s !== 'susto' && at !== o.key || !c[o.riv] || o.riv === one[o.ord[o.key]]) bad.push(s + ' ficha errada'); }
      G.order = o0; return JSON.stringify({bad, sc, mx}); })()`)); [...new Set(r.bad)].forEach(x => no('ORDEM', x)); if (Object.keys(r.sc).length < 3) no('ORDEM', 'faltou roteiro'); if (r.mx > 9500) no('ORDEM', 'contagem comprida: ' + r.mx); console.log('ordem', JSON.stringify(r.sc), 'até', r.mx, 'ms'); return [H];
  },
  async segredo(b){
    const P = await pair(b, {bots: 3}), {H, Gp} = P; await H.ev(`(window.__out = [], (() => { const pe = NET.peers.get('gw'), s = pe.send; Object.defineProperty(pe, 'send', {configurable:true, get: () => o => { window.__out.push(JSON.stringify(o)); return s(o); }, set(){}}); })(), 1)`);
    await start(H, '{vtime:0, show:false}'); await wait(400); const me = await Gp.ev('myId()');
    await H.ev(`(window.__out.splice(0), G.pl.filter(i => i !== '${me}').forEach((id, i, L) => gameAct(id, {t:'vote', v: L[1], d: G.spin, r: G.ri}, id === myId())), 1)`); await wait(400);
    const o = await H.ev(`JSON.stringify(window.__out)`); if (/"votes"|"to":/.test(o) || await Gp.ev(`G.voted.length !== 4 || !!G.rv`)) no('VAZOU', 'votos na votação');
    // voto dado sem sinal chega depois
    if (!await till(Gp, `IMS && IMS.voting`, 9000)) no('VOLTA', 'convidado sem votação'); P.cut(); await wait(200); await Gp.evaluate(() => { document.querySelectorAll('.im-f[tabindex="0"]')[1].click(); document.querySelector('[data-im="vote"]').click(); }); await wait(700); P.up();
    if (!await till(H, `G.phase === 'reveal'`, 9000)) no('VOLTA', 'voto dado sem sinal se perdeu'); await wait(400); const rv = await Gp.ev(`JSON.stringify({r: G.rv, p: G.pl, l: G.plog, c: CAD})`), R = JSON.parse(rv); if (R.c || R.r.hit.length || Object.keys(R.r.to).some(k => R.p.includes(k)) || Object.values(R.l[0].it).some(q => q.some(x => x.a && x.a !== 'Voto sem rosto'))) no('VAZOU', 'voto sem rosto diz quem votou');
    // o anfitrião recarrega no meio da votação
    await H.ev(`(CAD.votes = {}, caBack(), 1)`); await wait(300); await H.ev(`(act({t:'vote', v: G.order[0], d: G.spin, r: G.ri}), 1)`); const ok = await H.ev(`(() => { CAD = null; caLoad(); return !!CAD && CAD.votes[myId()] === G.order[0]; })()`); if (!ok) no('VOLTA', 'anfitrião perdeu os votos'); return [H, Gp];
  },
  async entra(b){
    const H = await phone(b); await H.ev(`(simStart(3), S.g.mute = true, 1)`); await wait(2200); await start(H, '{vtime:0}'); await wait(3600); const n = await H.ev('G.pl.length'); await H.ev(`(simAddBot(), 1)`); if (!await till(H, `G.pl.length === ${n + 1} && G.order.length === ${n + 1}`, 5000)) no('ENTRA', 'fora da votação');
    await wait(900); if (await H.ev(`Object.keys(IMS.P).length`) !== n + 1) no('ENTRA', 'sem rosto na tela'); await H.ev(`(G.pl.slice(0, -1).forEach(id => gameAct(id, {t:'vote', v: G.pl[0], d: G.spin, r: G.ri}, id === myId())), 1)`); await wait(300); if (await H.ev('G.til')) no('ENTRA', 'fechou sem quem chegou');
    await H.ev(`((p => { p.open = false; })([...NET.peers.values()].find(p => p.card && p.card.id === G.pl[G.pl.length - 1])), pushRoster(), 1)`); if (!await till(H, `G.phase === 'reveal'`, 6000)) no('ENTRA', 'quem saiu segurou a mesa'); return [H];
  },
  // um celular só: três nomes, sem ninguém na sala, tudo pelos botões
  async passa(b){
    const H = await phone(b); await H.ev(`(createRoom(), S.g.ssNames = ['Vovó Lurdes', 'Tio Zé', 'Maximiliano José'].map((name, i) => ({id:'nm-' + i, name, icon:'heart', accent: ACCENTS[i], on: true})), 1)`); await wait(900); await H.ev(`(nvClose(), 1)`); await wait(300); await start(H, `{room:'off', rounds:2, board:0}`);
    if (await H.ev(`G.pl.length !== 3 || TM.run`)) no('PASSA', 'quem joga'); const toca = async k => { if (!await till(H, `document.querySelector('[data-im="${k}"]:not([disabled])')`, 14000)) return no('PASSA', 'sem botão ' + k); await wait(60); await H.click(`[data-im="${k}"]`); };
    for (let r = 0; r < 2; r++){ for (let i = 0; i < 3; i++){ await toca('sou'); if (!await till(H, `IMS.voting`, 4000)) no('PASSA', 'votação de ' + i); await wait(800); if (await H.ev(`!!document.querySelector('.im-p.pk')`)) no('VAZOU', 'escolha de quem votou antes'); await H.click('[data-imp="nm-1"]', {timeout: 4000}); await wait(120); await H.click('[data-im="vote"]'); await wait(150); if (i < 2 && await H.ev(`!!document.querySelector('.im-p.pk')`)) no('VAZOU', 'escolha à vista ao passar'); }
      if (!await till(H, `G.phase === 'reveal'`, 5000)) no('FIM', 'sem revelação'); await toca('next'); await wait(400); }
    if (!await till(H, `G.phase === 'end' && G.totals['nm-0'] === 2`, 5000)) no('FIM', 'final'); return [H];
  },
  async saco(b){
    const P = await pair(b, {bots: 2}), {H, Gp} = P; await start(H, `{src:['bag'], bagN:1, rounds:4, vtime:0}`); await wait(700); if (await H.ev(`G.phase`) !== 'bag') no('SACO', 'não abriu');
    await Gp.ev(`(act({t:'ssBagAdd', w:'quem  esconde chocolate no armário'}), 1)`); await H.ev(`(gPlayers().forEach((p, i) => { if (p.id !== NET.peers.get('gw').card.id) gameAct(p.id, {t:'ssBagAdd', w:'Quem fez a coisa número ' + 'abcdef'[i] + 'ta'}, p.id === myId()); }), 1)`); await wait(500);
    if (await Gp.ev(`JSON.stringify(G).includes('chocolate')`)) no('VAZOU', 'pergunta do saco na partida'); await H.ev(`(act({t:'ssBagClose'}), 1)`); if (!await till(H, `G.phase === 'vote'`, 9000)) no('SACO', 'não fechou'); const Q = [];
    for (let i = 0; i < 4; i++){ Q.push(await H.ev('G.q.t')); if (i < 3) await H.ev(`(act({t:'swap'}), 1)`); } if (!Q.includes('Quem esconde chocolate no armário?') || new Set(Q).size < 4) no('SACO', Q.join(' / ')); if (await H.ev(`(S.g.caSack || []).length`) !== 4 || await H.ev(`(S.g.ssSack || []).length`)) no('SACO', 'guardadas'); return [H, Gp];
  },
  async pimenta(b){
    const P = await pair(b, {bots: 3}), {H, Gp} = P; await start(H, '{vtime:0, rounds:9, board:0, pim:1, lv:[1, 2]}'); const g = await Gp.ev('myId()'), bot = await H.ev(`G.pl.find(i => i !== '${g}' && i !== myId())`), nx = `(G.phase === 'vote' && caLoad(), CAD.votes = {}, G.pl.forEach(id => gameAct(id, {t:'vote', v: G.pl[0], d: G.spin, r: G.ri}, id === myId())), 1)`;
    const roda = async f => { await H.ev(nx); if (!await till(H, `G.phase === 'reveal'`, 9000)) no('FIM', 'sem revelação'); await H.ev(`(act({t:'next'}), 1)`); if (f && !await till(H, `G.phase === '${f}'`, 5000)) no('PIMENTA', 'não abriu ' + f); };
    // dois pedem quase juntos: vale o primeiro, e o segundo não gasta
    await Gp.ev(`(act({t:'pim'}), 1)`); if (!await till(H, `G.pm && G.pm.by === '${g}'`, 4000)) no('PIMENTA', 'pedido do convidado'); await H.ev(`(gameAct('${bot}', {t:'pim'}, false), 1)`); if (await H.ev(`G.pm.by !== '${g}' || !!G.pmu['${bot}']`)) no('PIMENTA', 'o segundo pedido valeu');
    await Gp.ev(`(act({t:'pimx'}), 1)`); if (!await till(H, `!G.pm && caPimLeft('${g}') === 1`, 4000)) no('PIMENTA', 'desistir não devolveu');
    await H.ev(`(gameAct('${bot}', {t:'pim'}, false), gameAct('${bot}', {t:'pimf'}, false), act({t:'pimx'}), 1)`); if (await H.ev(`!!G.pm || caPimLeft('${bot}') !== 1`)) no('PIMENTA', 'veto do anfitrião não devolveu');
    // o convidado escolhe pelo toque; nada da pergunta viaja antes
    await Gp.ev(`(act({t:'pim'}), 1)`); await till(H, '!!G.pm', 4000); await roda('pim'); const E = JSON.parse(await H.ev('JSON.stringify(G.pm.E)')); if (E.length !== 3 || E.some(x => x.length !== 5)) no('PIMENTA', 'envelopes ' + JSON.stringify(E)); await H.ev(`(gameAct('${bot}', {t:'pimk', v:0}, false), 1)`); if (await H.ev('G.pm.sel') !== -1) no('PIMENTA', 'outra pessoa escolheu');
    if (!await till(Gp, `!!document.querySelector('.ca-hc.on') && IMS.rd === IMS.key`, 9000)) no('PIMENTA', 'envelopes do convidado'); await Gp.click('.ca-hc.on[data-v="1"]', {timeout: 5000}); if (!await till(H, `G.phase === 'vote'`, 6000)) no('PIMENTA', 'escolha não virou pergunta');
    const q = JSON.parse(await H.ev(`JSON.stringify({k: G.q.k, by: G.q.pm && G.q.pm.by, n: (CAB.find(x => x.t === G.q.t) || {}).n, pi: (CAB.find(x => x.t === G.q.t) || {}).pi, l: caPimLeft('${g}')})`)); if (q.k !== E[1][0] || q.by !== g || q.n !== 3 || !q.pi || q.l !== 0) no('PIMENTA', 'pergunta errada ' + JSON.stringify(q));
    // vetada pela maioria: sai outra do mesmo tema, ainda apimentada
    const t0 = await H.ev('G.q.t'); await H.ev(`(G.pl.slice(0, 2).forEach(i => gameAct(i, {t:'rq', d: G.spin}, false)), 1)`); if (await H.ev('G.q.t') !== t0) no('PIMENTA', 'caiu sem maioria'); await H.ev(`(G.pl.slice(2).forEach(i => gameAct(i, {t:'rq', d: G.spin}, false)), 1)`); if (!await till(H, `G.q.t !== ${JSON.stringify(t0)} && G.q.pm && G.q.k === '${E[1][0]}'`, 4000)) no('PIMENTA', 'veto da maioria');
    // quem ia escolher sai: o sorteio decide
    await H.ev(`(gameAct('${bot}', {t:'pim'}, false), 1)`); await roda('pim'); await H.ev(`((p => { p.open = false; })([...NET.peers.values()].find(p => p.card && p.card.id === '${bot}')), pushRoster(), 1)`); if (!await till(H, `G.phase === 'vote' && !!G.q.pm`, 9000)) no('PIMENTA', 'quem saiu segurou a mesa');
    // o anfitrião apimenta sem gastar e pode vetar na cena
    await H.ev(`(act({t:'pimf'}), 1)`); await roda('pim'); await H.ev(`(act({t:'pimv'}), 1)`); if (!await till(H, `G.phase === 'vote' && !G.q.pm && !G.pm && caPimLeft(myId()) === 1`, 4000)) no('PIMENTA', 'veto na cena');
    // banir, devolver e banir depois, sem mexer nas senhas
    const t1 = await H.ev('G.q.t'); await H.ev(`(S.g.ssBan = [{w:'Senha', c:'x', q:'h', at:1}], act({t:'ban'}), 1)`); if (await H.ev(`(S.g.caBan || []).length`) !== 1) no('PIMENTA', 'não baniu'); await H.ev(`(ssBanOpen(), 1)`); await wait(500); await H.click('[data-bn="back"]'); await wait(700); if (await H.ev(`S.g.caBan.length || S.g.ssBan.length !== 1`)) no('PIMENTA', 'devolver');
    await H.click('[data-bn="ban"]'); await wait(300); if (await H.ev(`S.g.caBan.length !== 1 || S.g.ssBan.length !== 1`)) no('PIMENTA', 'banir depois'); if (process.env.FOTOS) await H.screenshot({path: path.join(OUT, 'ca-banidas.png')});
    // tema da pimenta nunca sai no sorteio comum; por pontos, a conta segue os pontos, inclusive a correção
    if (await H.ev(`caPool({...G.cfg, lv:[1, 2, 3, 4], cats:[]}).some(x => x.pi)`)) no('PIMENTA', 'tema quente no sorteio comum');
    const pp = await H.ev(`(() => { const c = {...G.cfg}, T = {...G.totals}, u = G.pmu, i = myId(); Object.assign(G.cfg, {pimw:'pts', pimx:3}); G.pmu = {}; const r = [2, 3, 7, 5].map(v => { G.totals[i] = v; return caPimLeft(i); }); G.pmu[i] = 1; r.push(caPimLeft(i)); G.cfg = c; G.totals = T; G.pmu = u; return r.join(); })()`); if (pp !== '0,1,2,1,0') no('PIMENTA', 'por pontos: ' + pp);
    // recompensa: dobro só de quem pediu; na aposta, quem não pontua perde 1, nunca abaixo de zero; o ponto a mais não rende pimenta
    const bo = await H.ev(`(() => { const K = ['gain', 'totals', 'q', 'bo', 'pmb', 'cfg', 'order'], o = {}; K.forEach(k => { o[k] = G[k]; }); const r = [['x2', 1, 0], ['x2', 0, 2], ['bet', 1, 0], ['bet', 0, 2], ['bet', 0, 0], ['no', 1, 0]].map(([w, ok, T]) => { G.cfg = {...o.cfg, pimr: w, pimw:'pts', pimx:2}; G.order = ['a', 'b']; G.q = {pm:{by:'a'}}; G.pmb = {}; G.gain = {a: ok, b: 1}; G.totals = {a: T + ok, b: 1}; caBonus(ok ? ['a', 'b'] : ['b'], ['b']); return [G.totals.a, G.gain.a, G.totals.b, caPimLeft('a')].join(); }); K.forEach(k => { G[k] = o[k]; }); return r.join(' '); })()`); if (bo !== '2,2,1,0 2,0,1,1 2,2,1,0 1,-1,1,1 0,0,1,0 1,1,1,0') no('PIMENTA', 'recompensa: ' + bo);
    // sem celular: o anfitrião apimenta e toca por alguém
    const Z = await phone(b); await Z.ev(`(createRoom(), S.g.ssNames = ['Vovó', 'Tio', 'Prima'].map((name, i) => ({id:'nm-' + i, name, icon:'heart', accent: ACCENTS[i], on: true})), 1)`); await wait(900); await Z.ev(`(nvClose(), 1)`); await wait(300); await start(Z, `{room:'off', rounds:3, board:0, pim:1}`); await Z.ev(`(act({t:'pimf'}), 1)`); if (!await Z.ev(`!!G.pm && /^nm-/.test(G.pm.by)`)) no('PIMENTA', 'mesa sem celular');
    await Z.ev(nx); await till(Z, `G.phase === 'reveal'`, 9000); await Z.ev(`(act({t:'next'}), 1)`); if (!await till(Z, `!!document.querySelector('.ca-hc.on') && IMS.rd === IMS.key`, 9000)) no('PIMENTA', 'envelopes sem celular'); await Z.click('.ca-hc.on[data-v="0"]', {timeout: 5000}); if (!await till(Z, `G.phase === 'vote' && !!G.q.pm`, 6000)) no('PIMENTA', 'escolha sem celular'); return [H, Gp, Z];
  },
  async lugar(b){
    const cels = (process.env.CELS || '320x568,360x640,412x839,844x390,820x1180').split(','), mesas = (process.env.MESAS || '3,8,16').split(','), out = [];
    await Promise.all(cels.map(async c => { const [width, height] = c.split('x').map(Number), H = await phone(b, {scheme: process.env.SCH || 'dark', ctx: {viewport: {width, height}}}); out.push(H); await H.ev(`(S.g.dev = true, hostRoster = (o => () => o().map((r, i) => i % 3 === 1 ? {...r, name:'Maximiliano José'} : r))(hostRoster), 1)`);
      for (const n of mesas) for (const k of ['caask', 'capimeu', 'capass', 'cahand', 'caone', 'catie', 'canone', 'cascore']){
        await H.ev(`(S.g.lab = {fx:'enc', p:${n}, n:3, ds:'card'}, labRun('${k}').catch(() => {}), 1)`); await wait(600); if (!await till(H, `IMS && IMS.rd === IMS.key && !labBusy`, 26000)) no('FIM', `${k} ${n} ${c}`); await wait(900);
        const r = await H.evaluate(G_ => { const V = e => { let o = 1; for (let p = e; p && p.nodeType === 1; p = p.parentElement) o *= +getComputedStyle(p).opacity; return o > .2; }, R = e => { const r = e.getBoundingClientRect(); return {l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, e}; }, st = R(document.querySelector('.im')), o = [], nm = e => e.className + ' ' + (e.textContent || e.dataset.imp || '').slice(0, 14);
          const rola = G_ === 'cascore', T = e => { const g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(); return {l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, e}; }, f = [...document.querySelectorAll('.im-f')].filter(V).map(R).filter(r => r.w > 2), n = [...document.querySelectorAll('.im-n')].filter(e => V(e) && e.textContent).map(T), q = [...document.querySelectorAll('.ca-q,.ca-hc')].map(R), x = [...document.querySelectorAll('.ca-qt,.ca-hn,.ca-pc,.ca-pn,.im-tx')].filter(V).map(T), ft = [...document.querySelectorAll('.im-ft')].map(R), ph = [...document.querySelectorAll('.ca-ph')].map(R), ck = [...document.querySelectorAll('.im .tp-num')].filter(V).map(R);
          for (const r of [...f, ...n, ...q, ...x, ...ph]) if (r.l < st.l - 1 || r.r > st.r + 1 || !rola && (r.t < st.t - 1 || r.b > st.b + 1)) o.push('FORA ' + nm(r.e)); const hit = (a, b, m = 1.5) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > m && Math.min(a.b, b.b) - Math.max(a.t, b.t) > m;
          const par = (A, B, k) => { for (const a of A) for (const b of B) if (a.e !== b.e && hit(a, b)) o.push(`COBRE ${k}: ${nm(a.e)} / ${nm(b.e)}`); }; par(f, f, 'rostos'); par(n, n, 'nomes'); par(f, n, 'rosto e nome'); par([...f, ...n, ...ph], q, 'pergunta'); par([...f, ...n], ck, 'relógio'); if (!rola) par([...f, ...n, ...ph], ft, 'rodapé'); par(n, ph, 'foto'); par(ck, q, 'relógio e pergunta');
          for (const e of document.querySelectorAll('.ca-qf,.ca-pc')) if (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1) o.push('COBRE texto maior que a caixa ' + nm(e)); return [...new Set(o)].slice(0, 4); }, k);
        r.forEach(x => no(x, `[${k} ${n} ${c}]`)); if (process.env.FOTOS || r.length) await H.screenshot({path: path.join(OUT, `ca-${k}-${n}-${c}${process.env.SCH ? '-' + process.env.SCH : ''}.png`)});
      } })); return out;
  }
};
(async () => {
  const b = await launch(), K = WHICH === 'all' ? Object.keys(CASE) : [WHICH];
  await Promise.all(K.map(async k => { try{ (await CASE[k](b)).forEach(p => p.errs && p.errs.forEach(e => no('ERRO', k + ': ' + e))); console.log(k, 'terminou'); }catch(e){ no('ERRO', k + ': ' + e.message.slice(0, 300)); } }));
  await b.close(); console.log(bad.length ? `\n${bad.length} FALHA(S)` : '\nok'); process.exit(bad.length ? 1 : 0);
})();
