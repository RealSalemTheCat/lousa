// Adedonha, Junta 5, Segue o Fluxo, Rabisco e Impostor: partidas inteiras com regras sorteadas, gente que cai, volta e chega no meio, num relógio de mentira
// (minutos de jogo em segundos), para achar o que trava ou estraga a partida. O Super Senha tem o teste dele: ss-sorte.js.
// Uso: node tests/sorte.js [stop|con|fluxo|rabisco|impostor|cara|all] [partidas]   (padrão 25 de cada; SEMENTE=7 repete uma; ANTES=1 mostra as regras de cada falha)
// Falha com PRESA (ninguém consegue mover a partida), SUMIU (resposta, página ou peixe que se perdeu), PONTOS (conta quebrada), PALAVRA (a própria, repetida ou a que acabou de ser trocada),
// SOBRA (algo da partida anterior na nova) e ERRO.
const { launch, phone } = require('./lib');
const QUAL = !process.argv[2] || process.argv[2] === 'all' ? ['stop', 'con', 'fluxo', 'rabisco', 'impostor', 'cara'] : [process.argv[2]], N = +process.argv[3] || 25, S0 = +process.env.SEMENTE || 1;
const JOGO = () => {
  const J = window.__j = {}; let s = 0; const R = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const um = a => a[Math.floor(R() * a.length)], F = m => { if (J.F.length < 6 && !J.F.includes(m)) J.F.push(m); }, soma = o => Object.values(o || {}).reduce((a, b) => a + b, 0);
  const on = () => gPlayers().map(p => p.id), bots = () => [...NET.peers.values()].filter(p => p.card), ga = (id, a) => gameAct(id, a), pe = id => bots().find(p => p.card.id === id);
  const PAL = ['Banana', 'bananas', 'Sol', 'O sol', 'Mar', 'Maré', 'Fogo', 'fogueira', 'Correr', 'corrida', 'Rei', 'Gelo', 'Pão', 'Lua'];
  const E = {
    stop: {ncat:[0, 1, 4], time:[0, 20], uniq:[10, 3], rep:[5, 0, 10], swapMax:[0, 1], vote:['yn', 'rank'], review:['cat', 'player'], order:['rand', 'alpha', 'most', 'least'], rule:['normal', 'zero', 'bonus'], bonus:[1, 5], vtime:[0, 10], mem:[true, false], draw:['flip'], tieV:['ok', 'no', 'host'], endm:['free', 'rounds', 'goal', 'both'], rounds:[1, 2], goal:[20, 60]},
    con: {rounds:[1, 2], time:[0, 30], set:['rand', 'a', 'b'], rep:['once', 'free'], lay:['list', 'one', 'hand'], rev:['auto', 'tap'], vote:['live', 'contest'], mfx:['enc', 'fan'], roll:['dice', 'deck']},
    fluxo: {pool:[4, 9, 14], tie:['none', 'all'], uniq2:[true, false], inter:[true, false]},
    rabisco: {src:['cards', 'bag', 'app'], pop:[true, false], pick:['dice', 'choose'], rounds:[1, 2, 3], dt:[0, 20], gt:[0, 15], score:['comp', 'friend', 'none'], bagN:[1, 2, 4], swaps:[0, 1, 3], own:[true, false], revBy:['owner', 'host'], maxp:[2, 4, 8], wordAt:['last', 'first']},
    impostor: {rounds:[1, 2, 3], imps:[0, 1, 2, 5], maxr:[0, 1, 3], dec:['table', 'fixed'], cl:['say', 'note', 'write'], clo:[true, false], ctime:[0, 0, 5, 20], vtime:[0, 30], last:['voice', 'type', 'no'], ltime:[10, 20], cat:[true, false], know:[true, false], swap:[true, false], src:[['app'], ['app', 'dic'], ['bag'], ['app', 'bag']], tipo:[['s'], ['s', 'c'], ['s', 'c', 'e']], diff:[[1, 2], [3], [1, 2, 3]], bagN:[1, 2, 3], bagOld:[0, 2], norep:[true, false]},
    cara: {rounds:[1, 2, 5], vt:['cel', 'cel', 'hand'], vtime:[0, 5, 30], self:[true, false], show:[true, false], score:['maj', 'cards', 'flee'], board:[0, 1, 2], lv:[[1], [2, 3], [1, 2, 3], [4], [3, 4]], cats:[['dia'], []], src:[['app'], ['bag'], ['app', 'bag']], bagN:[1, 2], bagOld:[0, 2], norep:[true, false], swap:[true, false], p18:[true, false], pimw:['ini', 'pts'], pimr:['x2', 'bet', 'no'], pimx:[1, 2, 5], pim:[0, 1, 1, 3]}};
  J.start = async (m, sem) => { s = sem * 7919; J.F = []; J.m = m; J.fez = []; J.parado = 0; J.sig = ''; J.x = {}; J.n = 0;
    bots().forEach(p => { if (!p.open) J.volta(p); }); while (gPlayers().length > 5){ const p = bots().pop(), k = [...NET.peers].find(e => e[1] === p)[0]; p.open = false; NET.peers.delete(k); SIM.bots = SIM.bots.filter(b => b.pe !== p); pushRoster(); }
    // metade das vezes a partida nova nasce do fim da anterior, na mesma sala
    if (G && G.mode === m && G.phase === 'end' && R() < .5){ J.fez.push('nova-partida'); J.x.gid = G.gid; if (m === 'stop') startMode(m); else act({t:'again'}); } else { S.g.modes = {}; if (G) endMode(); startMode(m); }
    if (m === 'impostor') await ssBank(); if (m === 'cara') await caBank(); if (G.phase !== 'setup') F('PRESA a partida nova não voltou à preparação');
    for (const k in E[m]) if (R() < .6){ const v = um(E[m][k]); J.fez.push(k + '=' + v); act({t:'cfg', k, v}); }
    if (m === 'fluxo'){ S.g.revMode = um(['together', 'timer', 'each']); S.g.rvl = um(['count', 'now', 'host']); S.g.timerDur = 20; J.fez.push(S.g.revMode + '/' + S.g.rvl); }
    if (m === 'stop'){ on().forEach(id => G.cats.forEach(c => { if (R() < .5) ga(id, {t:'catVote', id: c.id, v: um([1, 1, -1])}); })); if (R() < .3) LETTERS.slice(3).forEach(L => act({t:'letter', L})); if (!stopCats().length) act({t:'catSt', id: G.cats[0].id, v:'in'}); }
    act({t:'start'}); if (m === 'cara') await 0; return 1; };
  J.volta = p => { p.open = true; hostMsg(p, {k:'hello', p: p.card}); };
  // quem sai, quem volta, quem chega
  const gente = () => { if (R() > .05) return; const p = um(bots()), r = R(); if (r < .5){ if (p && p.open && gPlayers().length > (J.m === 'impostor' ? 4 : J.m === 'cara' ? 3 : 2)){ J.fez.push('sai@' + G.phase); p.open = false; pushRoster(); } } else if (r < .9){ const q = bots().find(x => !x.open); if (q){ J.fez.push('volta@' + G.phase); J.volta(q); } } else if (bots().length < 6 && J.m !== 'fluxo'){ J.fez.push('chega@' + G.phase); simAddBot(); } };
  const P1 = {
    stop(){ const g = G, x = J.x, L = g.letter;
      if (g.phase === 'draw'){ x.v = 0; if (R() < .15){ on().forEach(id => { if (G.phase === 'draw' && R() < .6) ga(id, {t:'swap'}); }); return; } if (letterOut(L) && lettersOut().length < LETTERS.length) F('PALAVRA letra que estava fora'); act({t:'go'}); return; }
      if (g.phase === 'play'){ on().forEach(id => { if (R() < .5) return; const a = {}; g.final.forEach((_, i) => { a[i] = R() < .1 ? '' : R() < .08 ? 'Zzz' : L + um(['ana', 'anas', 'ato', 'ola', 'ola', 'elo']); }); if (id === myId()) MV.ans = a; ga(id, {t:'ans', a}); x.esc = Object.assign(x.esc || {}, {[id]: JSON.stringify(a)}); }); if (R() < .25){ const id = um(on()); if (g.ans[id]) ga(id, R() < .8 ? {t:'stop'} : {t:'x'}); else act({t:'hstop'}); } x.r1 = g.round; return; }
      if (g.phase === 'review'){ if (x.r1 === g.round){ x.r1 = 0; for (const id in x.esc) if (JSON.stringify(g.ans[id]) !== x.esc[id]) F('SUMIU resposta de alguém'); x.esc = {}; }
        if (g.rv && R() < .5){ act({t:'sum'}); return; }
        if (!g.seq){ const id = um(on()), k = um(Object.keys(g.ans)) + '|' + g.ci; if (R() < .4) ga(id, {t:'bad', k}); else if (R() < .1) act({t:'ov', k, v: um([0, 3, null])}); else act({t:'ci', d: R() < .1 ? -1 : 1}); return; }
        const it = g.seq[g.si]; if (!it){ F('PRESA votação sem resposta'); return; }
        if (it.recap){ const r = R(), k = um(Object.keys(g.ans)) + '|' + it.ci; if (r < .15 && (x.v = (x.v || 0) + 1) < 8 && String((g.ans[k.split('|')[0]] || {})[it.ci] || '')[0] === L){ act({t:'reopen', k}); return; } if (r < .25){ act({t:'force', k, v: um(['ok', 'no', ''])}); return; } if (r < .35){ const ids = Object.keys(g.ans); if (ids.length > 1) act({t:'link', k: pairKey(it.ci, ids[0], ids[1]), eq: R() < .5}); return; } act({t:'si', d: R() < .05 && g.si ? -1 : 1}); return; }
        const k = it.id + '|' + it.ci; if (R() < .03){ act({t:'si', d:1}); return; } voteVoters(voteExcl(it.ci, it.id)).filter(gOnline).forEach(id => { const m = g.marks[k] || {}; if (G.phase === 'review' && G.si === g.seq.indexOf(it) && !(m.ok || []).includes(id) && !(m.bad || []).includes(id) && R() < .6) ga(id, {t:'vote', k, v: R() < .7 ? 1 : -1}); }); return; }
      if (g.phase === 'summary'){ const r = R(); if (r < .1){ act({t:'cat', ci: 0}); return; } if (r < .15){ act({t:'back'}); return; } if (r < .18){ act({t:'nextLast', v: R() < .5}); return; } if (r < .25){ act({t:'radj', id: um(on()), d: um([5, -5])}); return; }
        const S = stopScores(), adj = g.radj || {}, quer = Object.assign({}, g.totals); for (const id in Object.assign({}, S.tot, adj)) quer[id] = (quer[id] || 0) + (S.tot[id] || 0) + (adj[id] || 0);
        S.res.forEach(q => q.forEach(w => { const u = g.cfg.uniq, p = g.cfg.rep; if (!isFinite(w.pts)) F('PONTOS sem número'); if (w.st !== 'ok' && w.pts) F('PONTOS anulada que vale pontos'); if (w.st === 'ok' && w.ov == null && !w.zero && w.pts - w.bon !== (w.dup.length ? p : u)) F('PONTOS da resposta'); if (w.dup.some(o => !q.find(z => z.id === o).dup.includes(w.id))) F('PONTOS igual só para um dos dois'); }));
        if (g.cfg.endm === 'rounds' && g.round > g.cfg.rounds + 3) F('PRESA passou do limite de rodadas');
        act({t: g.last || g.round >= 6 ? 'finish' : 'next'}); for (const id in quer) if (G.totals[id] !== quer[id]) F('PONTOS ' + G.totals[id] + ' em vez de ' + quer[id]); const lg = G.plog[G.plog.length - 1]; for (const id in lg.it) if (lg.it[id].reduce((a, q) => a + q.p, 0) + ((lg.adj || {})[id] || 0) !== lg.tot[id]) F('PONTOS resumo'); } },
    con(){ const g = G, ph = g.phase, x = J.x;
      if (ph === 'roll'){ if (R() < .3) act({t:'roll', k: um([null, 0, 3])}); x.done = 0; x.t0 = 0; act({t:'go'}); return; }
      if (ph === 'write'){ on().forEach(id => { if (g.done.includes(id) || R() < .3) return; const a = Array.from({length:10}, () => R() < .15 ? '' : um(PAL)); if (id === myId()) MV.cxa = a; ga(id, {t:'ans', a, d: R() < .8 ? 1 : 0}); }); return; }
      if (ph === 'reveal'){ const c = g.cur;
        if (c && c.st === 'vote'){ on().forEach(id => { if (R() < .6 && G.cur === c && c.st === 'vote' && !c.yes.includes(id) && !c.no.includes(id)) ga(id, {t:'vote', v: R() < .7 ? 1 : -1}); }); if (G.cur === c && c.st === 'vote' && g.groups.length && R() < .1) act({t:'join', gi: Math.floor(R() * g.groups.length)}); return; }
        if (c && c.st === 'ask'){ act({t:'same', v: R() < .5 ? 1 : 0}); return; }
        if (c){ if (c.re && R() < .3) x.dois = 1, J.next(); return; }
        if (!g.pend){ if (g.cfg.rev === 'tap') ga(on().includes(g.ord[g.ri]) ? g.ord[g.ri] : myId(), {t:'rev'}); return; }
        // par completo: cada resposta escrita está em um grupo, e só em um
        const todos = g.groups.flatMap(q => q.who).sort().join(), quer = g.ord.slice().sort().join(); if (todos !== quer) F('SUMIU resposta no par: ' + g.groups.flatMap(q => q.who).length + ' de ' + g.ord.length);
        const r = R(), n = g.groups.length;
        if (n && r < .15 && (x.rv = (x.rv || 0) + 1) < 12){ act({t:'revote', gi: Math.floor(R() * n)}); return; } if (n > 1 && r < .3){ act({t:'merge', from: 0, to: 1}); return; } if (n && r < .4){ const q = um(g.groups); act({t:'mv', ids:[um(q.who)], to: R() < .5 ? 'new' : um(g.groups).id}); return; } if (n && r < .45){ act({t:'set', gi: 0, bad: R() < .5}); return; }
        J.next(); return; }
      if (ph === 'score'){ if (x.sc !== g.round){ x.sc = g.round; const lg = g.plog[g.plog.length - 1]; for (const id in g.rt){ const p = (lg.p && lg.p[id] || lg.it && lg.it[id] || []).reduce((a, q) => a + (q.p || 0), 0); if ((lg.p || lg.it) && p !== g.rt[id]) F('PONTOS resumo ' + p + ' e placar ' + g.rt[id]); }
          x.tot = x.tot || {}; for (const id in g.rt) x.tot[id] = (x.tot[id] || 0) + g.rt[id]; for (const id in x.tot) if (g.totals[id] !== x.tot[id]) F('PONTOS total ' + g.totals[id] + ' em vez de ' + x.tot[id]); if (R() < .3){ const id = um(on()); act({t:'adj', id, d:1}); x.tot[id] = (x.tot[id] || 0) + 1; } return; }
        act(g.round >= g.cfg.rounds ? {t:'finish'} : {t:'nextround'}); } },
    fluxo(){ const g = G, x = J.x, conf = () => { if (g.left !== Math.max(0, g.cfg.pool - soma(g.fish))) F('SUMIU peixe: ' + g.left + ' no cardume e ' + soma(g.fish) + ' nas mãos, de ' + g.cfg.pool); };
      if (g.phase === 'write'){ conf(); if (g.left <= 0) F('PRESA rodada nova com o cardume vazio');
        if (R() < .04 && g.hist.length && !NET.collect && NET.phase === 'writing'){ J.fez.push('corrigir'); act({t:'undo'}); return; }
        if (NET.phase !== 'writing'){ if (presenting){ if (coverOn) unveilAll(); else if (NET.gallery) exitPresent(); } return; }
        P().text = um(PAL); SIM.bots.forEach(b => { b.text = b.text && R() < .7 ? b.text : um(PAL); });
        const rm = revModeNow(); if (rm === 'timer'){ if (!TM.run) startTimer(20000); return; }
        if (rm === 'each'){ if (R() < .4) collectAll(false); return; }
        bots().forEach(p => { if (p.open && !p.ready && R() < .6) hostMsg(p, {k:'ready', v:true}); }); if (!NET.myReady && R() < .6){ NET.myReady = true; pushRoster(); } return; }
      if (g.phase === 'judge'){ if (presenting){ if (coverOn) unveilAll(); else exitPresent(); return; } x.jo = g.jo === 0 ? (x.jo || 0) + 1 : 0; if (x.jo > 40) F('PRESA o Telão nunca sai das respostas'); const r = R(), n = g.groups.length, ids = g.groups.flatMap(q => q.ids);
        if (new Set(ids).size !== ids.length || ids.length !== Object.keys(g.ans).length) F('SUMIU resposta na conferência: ' + ids.length + ' de ' + Object.keys(g.ans).length);
        if (r < .15 && ids.length) act({t:'move', id: um(ids), to: R() < .5 ? 'new' : Math.floor(R() * n)}); else if (r < .25 && n > 1) act({t:'merge', from:0, to:1}); else if (r < .3) act({t:'split', g:0}); else if (r < .4 && ids.length) act({t:'fov', id: um(ids), v: um([0, 1, 2])}); else act({t:'confirm'}); return; }
      if (g.phase === 'break'){ conf(); const r = R(); if (r < .15 && g.hist.length){ J.fez.push('corrigir'); act({t:'undo'}); return; } if (r < .3){ J.fez.push('peixe'); act({t:'fishAdj', id: um(on()), d: um([1, -1])}); return; } act({t:'next'}); } },
    rabisco(){ const g = G, x = J.x, c = g.cfg;
      if (g.phase === 'bag'){ on().forEach((id, i) => { const l = g.bag[id] || []; if (l.length < c.bagN) ga(id, {t:'bagAdd', w: um(RS_WORDS)}); else if (!g.bagOk[id] && R() < .7) ga(id, {t:'bagOk'}); }); x.sac = JSON.parse(JSON.stringify(g.bag)); return; }
      if (g.phase === 'deal'){ g.order.filter(gOnline).forEach(id => { const d = g.deal[id]; if (G.phase !== 'deal' || d.ok) return;
          if (R() < .4 && d.used < c.swaps){ const w = d.w; ga(id, {t:'swap'}); if (w && d.w === w) F('PALAVRA a troca devolveu a mesma'); return; } if (d.opts && d.idx < 0){ ga(id, {t:'pickw', i: 2}); return; } if (R() < .7) ga(id, {t:'dealOk', w: um(RS_WORDS)}); }); return; }
      if (g.phase === 'step'){ if (x.st !== g.round + '.' + g.step){ x.st = g.round + '.' + g.step; if (g.step === 1 && c.src !== 'cards'){ const w = g.nb.map(n => coreT(n.w)); if (new Set(w).size < w.length) F('PALAVRA repetida na rodada'); } }
        g.order.filter(gOnline).forEach(id => { if (G.phase !== 'step' || G.done[id] || R() < .3) return; const nb = g.nb[rsNbOf(id, g.step)]; if (g.step % 2) ga(id, {t:'rsDraw', d: rsScribble()}); else ga(id, {t:'rsGuess', x: um([nb.w, 'nada', ''])}); if (R() < .05) ga(id, {t:'rsRedo'}); }); return; }
      if (g.phase === 'reveal'){ if (x.rv !== g.round){ x.rv = g.round; g.nb.forEach((n, i) => { for (let p = 0; p < g.S; p++) if (!n.pg[p]) F('SUMIU página ' + (p + 1)); else if (g.order.indexOf(n.pg[p].by) !== (i + p + g.shift) % g.order.length) F('SUMIU página trocada'); else if (n.pg[p].k === 'd' && !n.pg[p].skip && !RSD[rsKey(i, p + 1)]) F('SUMIU desenho'); }); }
        if (g.ri < 0){ const L = g.nb.map((_, i) => i).filter(i => !g.rdone.includes(i)); ga(rsChooser(), {t:'rsPick', i: um(L)}); return; } if (g.rp > g.S + 1 && R() < .3){ act(c.score === 'friend' ? {t:'rsFav', p: 0} : {t:'rsJudge', p: um(['o', 0, 1])}); return; } act({t: R() < .1 ? 'rsBack' : 'rsNext'}); return; }
      if (g.phase === 'recap'){ const t = {}; if (x.rc !== g.round){ x.rc = g.round; x.tot = x.tot || {}; g.nb.forEach(n => { for (const id in n.pts) x.tot[id] = (x.tot[id] || 0) + n.pts[id]; }); for (const id in x.tot) if (x.tot[id] !== g.totals[id]) F('PONTOS ' + g.totals[id] + ' em vez de ' + x.tot[id]); if (c.score !== 'none'){ const e = g.plog[g.plog.length - 1]; } } act({t:'rsRound'}); } },
    impostor(){ const g = G, x = J.x, p = g.phase, vivos = g.pl.filter(gOnline);
      if (p === 'bag'){ if (JSON.stringify(g.bag).match(/saco/)) F('PALAVRA do saco foi parar na partida'); if (g.bagShut) return; vivos.forEach(id => { if (R() < .4) ga(id, (g.bag[id] || []).length < g.cfg.bagN ? {t:'ssBagAdd', w:'saco ' + id.slice(0, 3) + ' ' + J.n} : {t:'ssBagOk'}); else if (R() < .05) ga(id, {t:'ssBagDel', i:0}); }); if (R() < .03) act({t:'ssBagClose'}); return; }
      if (p === 'card'){ if (IMD.imps.length !== g.nimp || IMD.imps.length * 2 >= vivos.length + 1 && vivos.length > 3) x.k = 1; vivos.forEach(id => { if (R() < .3 && !g.seen.includes(id)) ga(id, {t:'seen', d: g.spin}); else if (R() < .03) ga(id, {t:'rq', d: G.spin}); }); return; }
      if (p === 'clue'){ const id = g.order[g.ci]; if (id && gOnline(id) && !g.til) ga(R() < .7 ? id : myId(), {t:'clue', i: g.ci, s: g.step, x: R() < .7 ? 'dica ' + J.n : ''}); if (g.cfg.cl === 'say' && g.cl.length) F('SOBRA dica escrita no jogo falado'); if (R() < .04) act({t:'prev'}); if (R() < .02) act({t:'govote'}); return; }
      if (p === 'write'){ if (JSON.stringify(g).includes('segredo')) F('VAZOU dica antes da hora'); vivos.forEach(id => { if (G.phase === 'write' && G.step === g.step && R() < .3) ga(id, {t:'cl', s: g.step, x: 'segredo ' + J.n}); }); if (R() < .03) act({t:'close'}); return; }
      if (p === 'read'){ const n = g.cl.filter(c => c[0] === g.step).length; if (n < g.voted.filter(id => g.order.includes(id)).length) F('SUMIU dica escrita'); if (R() < .4) act({t:'next'}); g.cl.forEach(c => { c[2] = c[2].replace('segredo', 'lida'); }); return; }
      if (p === 'decide'){ vivos.forEach(id => { if (G.phase === 'decide' && R() < .5 && !(id in g.dec)) ga(id, {t:'dec', v: um([0, 1]), s: g.step}); }); return; }
      if (p === 'vote'){ vivos.forEach(id => { if (G.phase === 'vote' && R() < .4 && !g.voted.includes(id)){ const C = (g.tie.length ? g.tie : g.pl).filter(y => y !== id); if (C.length) ga(id, {t:'vote', v: um(C), d: g.spin, r: g.ri}); } }); return; }
      if (p === 'reveal'){ if (R() < .01){ J.fez.push('revota'); act({t:'govote'}); } return; }
      if (p === 'last'){ if (g.rp){ if (R() < .2) act({t:'mark', v: g.rp !== 'ok'}); else act({t:'next'}); return; } if (g.cfg.last === 'type'){ const id = g.imps.find(gOnline); if (id && !g.gs){ if (R() < .3) ga(id, {t:'guess', x: R() < .4 ? IMD.w : 'chuveiro'}); return; } } if (gOnline(g.jd) && R() < .5 && !g.til) ga(g.jd, {t:'mark', v: R() < .5}); return; }
      if (p === 'score'){ if (x.sc !== g.round){ x.sc = g.round; x.tot = x.tot || {}; for (const id in g.gain) x.tot[id] = (x.tot[id] || 0) + g.gain[id]; for (const id of g.order){ if (g.gain[id] == null) F('PONTOS alguém sem linha no placar'); if ((x.tot[id] || 0) !== g.totals[id]) F('PONTOS ' + g.totals[id] + ' em vez de ' + x.tot[id]); } return; } act({t:'next'}); } },
    cara(){ const g = G, x = J.x, p = g.phase, vivos = g.pl.filter(gOnline);
      if (p === 'setup') return; if (p === 'bag'){ if (JSON.stringify(g.bag).match(/saco/)) F('PALAVRA do saco foi parar na partida'); if (g.bagShut) return; vivos.forEach(id => { if (R() < .4) ga(id, (g.bag[id] || []).length < g.cfg.bagN ? {t:'ssBagAdd', w:'Quem levou o saco ' + id.slice(0, 3) + ' ' + J.n} : {t:'ssBagOk'}); }); if (R() < .03) act({t:'ssBagClose'}); return; }
      if (/^(vote|reveal|score)$/.test(p) && R() < .06){ ga(um(on()), {t:'pim'}); return; } if (g.pm && p !== 'pim' && R() < .05){ act({t:'pimx'}); return; } if (Object.values(g.pmu || {}).some(n => n < 0 || n > g.cfg.pim)) F('PONTOS pimentas a mais');
      if (p === 'pim'){ if (g.pm.sel < 0){ if (R() < .1) act({t: R() < .5 ? 'pimv' : 'pimr'}); else if (R() < .3) ga(g.pm.by, {t:'pimk', v: um([0, 1, 2])}); } return; }
      if (p === 'vote'){ if ('votes' in g || g.rv) F('VAZOU voto antes da hora'); if (x.sp !== g.spin){ x.sp = g.spin; const q = normT(g.q.t); x.qs = x.qs || []; if (x.qs.includes(q)) F('PALAVRA pergunta repetida na partida'); x.qs.push(q); }
        if (R() < .02){ ga(um(on()), {t:'rq', d: g.spin}); return; } if (R() < .01){ act({t:'swap'}); return; }
        if (g.cfg.vt === 'hand'){ if (!g.ct) act({t:'count'}); else if (hostNow() - g.ct > 3400) act({t:'mark', v: [um(g.order), um(g.order)]}); return; }
        vivos.forEach(id => { if (G.phase === 'vote' && R() < .3 && !g.voted.includes(id)) ga(id, {t:'vote', v: um(g.order), d: g.spin, r: g.ri}); }); return; }
      const conf = () => { const t = {}; g.plog.forEach(e => { for (const id in e.tot) t[id] = (t[id] || 0) + e.tot[id]; }); for (const id in g.totals) if ((t[id] || 0) !== g.totals[id]) F('PONTOS ' + g.totals[id] + ' em vez de ' + (t[id] || 0)); if (g.plog.length !== g.round) F('PONTOS resumo com ' + g.plog.length + ' de ' + g.round); };
      if (p === 'reveal'){ conf(); const V = g.rv, c = {}; Object.values(V.to).forEach(v => { c[v] = (c[v] || 0) + 1; }); const mx = Math.max(0, ...Object.values(c)); if (g.cfg.vt !== 'hand' && V.win.some(w => c[w] !== mx || mx < 2)) F('PONTOS foto de quem não teve a maioria'); if (!g.cfg.show && (V.hit.length || Object.keys(V.to).some(k => g.pl.includes(k)))) F('VAZOU voto sem rosto'); if (R() < .1){ J.fez.push('revota'); act({t:'govote'}); return; } if (R() < .1){ act({t:'adj', id: um(g.order), v: 1}); return; } if (R() < .3) act({t:'next'}); return; }
      if (p === 'score'){ conf(); act({t:'next'}); } }
  };
  // fecha o par conferindo o que cada um devia ganhar (toque em Próximo)
  J.next = () => { const g = G, quer = {}, tem = Object.assign({}, g.rt), pi = g.pi, ok = !g.cur; if (ok) g.groups.forEach(q => { if (!q.bad) q.who.forEach(id => { quer[id] = (quer[id] || 0) + (q.who.length > 1 ? 2 : 1); }); }); act({t:'next'});
    if (!ok){ if (G.pi !== pi) F('SUMIU fechou o par com uma resposta ainda em votação'); return; } if (G.pi === pi) return; for (const id in Object.assign({}, quer, tem)) if ((G.rt[id] || 0) - (tem[id] || 0) !== (quer[id] || 0)) F('PONTOS do par'); };
  J.step = () => { if (!G || G.mode !== J.m){ F('PRESA o jogo sumiu'); return {fim:1, F:J.F, fez:J.fez}; } J.n++; bots().forEach(p => { if (p.open) p.seen = Date.now(); });   // no relógio de mentira ninguém dá sinal sozinho
    if (G.phase !== 'setup' && !J.x.lim){ J.x.lim = 1; if (J.x.gid === G.gid) F('SOBRA partida nova com o código da anterior'); if (soma(G.totals) || soma(G.fish) || (G.plog || []).length || (G.hist || []).length) F('SOBRA pontos da anterior'); }
    if (G.phase !== 'end'){ gente(); P1[J.m](); }
    const k = JSON.stringify([G.phase, G.round, G.step, G.ci, G.ri, G.rp, G.pi, G.spin, G.til, G.done, G.seen, G.voted, G.dec, G.si, G.marks, G.vdone, G.letter, Object.keys(G.ans || {}).length, G.deal, G.bag, G.bagOk, G.cur, G.groups, G.fov, G.fish, G.gs, G.jo, (G.cl || []).length, !!G.sh, NET.phase, presenting, TM.run, TM.run && Math.ceil(tmLeft() / 1000), NET.roster.map(r => r.ready)]);
    if (k === J.sig) J.parado++; else { J.sig = k; J.parado = 0; }
    if (J.parado > 90) F('PRESA em ' + G.phase + (G.mode === 'fluxo' ? '/' + NET.phase : '') + (G.cur ? '/' + G.cur.st : ''));
    return {fim: G.phase === 'end' || J.parado > 90, F: J.F, fez: J.fez, f: G.phase, r: G.round}; };
};
// casos que o sorteio não alcança: o anfitrião recarrega a página em cada fase curta, sai quem faltava ou quem marcaria, desenho cheio demais, e quem cai bem na hora de revelar
async function casos(b, falha){
  const espera = async (H, x, ms) => { const t = Date.now(); while (Date.now() - t < ms){ if (await H.ev(`!!(${x})`)) return true; await H.waitForTimeout(150); } return false; };
  const nova = async (n, x) => { const H = await phone(b); await H.ev(`(simStart(${n}), S.g.mute = true, 1)`); await H.waitForTimeout(700 + n * 400); await H.ev(`(botThink = () => {}, SIM.bots.forEach(b => { b.t.forEach(clearTimeout); b.t = []; }), ${x}, 1)`); return H; };
  const fora = `[...NET.peers.values()].filter(p => p.card).pop()`, L = [], caso = (m, n, x, f) => { if (QUAL.includes(m)) L.push((async () => { const H = await nova(n, x); await f(H); if (H.errs.length) falha(m, 'ERRO ' + H.errs[0]); await H.context().close(); })()); };
  const volta = async (H, ms) => { await H.waitForTimeout(ms); await H.reload(); await H.waitForTimeout(1300); };
  const con = `startMode('con'), Object.assign(G.cfg, {time:0}), act({t:'start'}), act({t:'go'}), MV.cxa = Array(10).fill('Sol')`, resp = f => `gPlayers()${f}.forEach(p => gameAct(p.id, {t:'ans', a: Array(10).fill('Sol'), d:1}))`;
  caso('con', 3, `${con}, ${resp('')}`, async H => { await volta(H, 500); if (!await espera(H, `G && G.phase === 'reveal' && G.order.length === 4`, 9000)) falha('con', 'PRESA recarregou enquanto juntava as respostas'); });
  caso('con', 3, `${con}, ${resp('.slice(0, -1)')}, ${fora}.open = false, pushRoster(), renderMode()`, async H => { if (!await espera(H, `MV.cxGo`, 4000)) falha('con', 'PRESA só faltava quem saiu'); await H.ev(`(MV.cxGo -= 50000, 1)`); if (!await espera(H, `G.phase !== 'write'`, 4000)) falha('con', 'PRESA só faltava quem saiu'); });
  for (const ms of [800, 3000]) caso('stop', 3, `startMode('stop'), act({t:'start'}), act({t:'go'}), G.final.forEach((_, i) => { MV.ans[i] = G.letter + 'ana'; }), act({t:'ans', a: MV.ans}), act({t:'hstop'})`, async H => { await volta(H, ms); if (!await espera(H, `G && G.phase === 'review'`, 9000)) falha('stop', 'PRESA recarregou depois do STOP!'); else if (await H.ev(`G.ans[myId()][0] !== G.letter + 'ana'`)) falha('stop', 'SUMIU resposta do anfitrião que recarregou'); });
  for (const [x, ms] of [['collectAll(false)', 500], ['revealAll()', 900]]) caso('fluxo', 3, `startMode('fluxo'), act({t:'start'}), ${x}`, async H => { await volta(H, ms); if (!await espera(H, `G && (G.phase === 'judge' || G.phase === 'write' && NET.phase === 'writing')`, 3000)) falha('fluxo', 'PRESA recarregou enquanto recolhia as respostas'); });
  caso('rabisco', 2, `startMode('rabisco'), Object.assign(G.cfg, {src:'app', dt:0, gt:0}), act({t:'start'}), G.order.forEach(id => gameAct(id, {t:'dealOk'})), P().strokes = Array.from({length:700}, (_, i) => ({t:'pen', c:'#fff', w:4, p: Array.from({length:40}, (_, j) => [i % 300 + j, j * 3 + i % 200, .5])})), rsSubmit()`, async H => { if (!await H.ev(`G.done[myId()] && Object.values(RSD)[0].strokes.length === 700`)) falha('rabisco', 'SUMIU desenho cheio de detalhes'); });
  caso('impostor', 4, `startMode('impostor'), Object.assign(G.cfg, {last:'voice', vtime:0}), act({t:'start'})`, async H => { await espera(H, `G.phase === 'card'`, 9000); await H.ev(`(IMD.imps = [myId()], act({t:'goclue'}), act({t:'govote'}), G.pl.forEach(id => { if (id !== myId()) gameAct(id, {t:'vote', v: myId(), d: G.spin, r: G.ri}); }), act({t:'close'}), 1)`);
    if (!await espera(H, `G.phase === 'last'`, 30000)) return falha('impostor', 'PRESA não chegou à última chance'); await H.ev(`((p => { p.open = false; })([...NET.peers.values()].find(p => p.card && p.card.id === G.jd)), pushRoster(), 1)`); if (!await espera(H, `gOnline(G.jd) && G.jd !== myId()`, 7000)) falha('impostor', 'PRESA quem marcaria a última chance saiu'); });
  caso('impostor', 4, `startMode('impostor'), act({t:'start'})`, async H => { await espera(H, `G.phase === 'card'`, 9000); await H.ev(`(G.order.sort((a, b) => (b !== myId()) - (a !== myId())), IMD.imps = [G.order[1]], (p => { p.open = false; })([...NET.peers.values()].find(p => p.card && p.card.id === G.order[0])), pushRoster(), act({t:'goclue'}), 1)`); if (!await espera(H, `G.ci > 0`, 7000)) falha('impostor', 'PRESA a vez ficou em quem já tinha saído'); });
  if (QUAL.includes('fluxo')) L.push((async () => { const P = await require('./netlib').pair(b, {bots: 1}), {H, Gp} = P; await H.ev(`(botThink = () => {}, startMode('fluxo'), act({t:'start'}), 1)`); await H.waitForTimeout(500); await Gp.ev(`(P().text = 'Girafa', 1)`); P.cut(); await H.ev(`(collectAll(false), 1)`); await H.waitForTimeout(600); P.up(); await P.wire();
    if (!await espera(H, `G.phase === 'judge'`, 12000) || await H.ev(`G.ans[NET.peers.get('gw').card.id] !== 'Girafa'`)) falha('fluxo', 'SUMIU resposta de quem caiu na hora de revelar'); await H.context().close(); await Gp.context().close(); })());
  await Promise.all(L);
}
(async () => {
  const b = await launch(), T = new Map(); let falhas = 0;
  for (const m of QUAL){
    const H = await phone(b), t0 = Date.now(); let passos = 0; await H.ev(`(simStart(4), S.g.mute = true, 1)`); await H.waitForTimeout(2600); await H.ev(`(botThink = () => {}, SIM.bots.forEach(b => { b.t.forEach(clearTimeout); b.t = []; }), clearInterval(SIM.iv), 1)`);
    await H.clock.install(); await H.ev(`(${JOGO})()`);
    for (let i = 0; i < N; i++){ const e0 = H.errs.length; let r = { F: [], fez: [] }; const sem = S0 + i;
      try{ await H.ev(`__j.start('${m}', ${sem})`); for (let k = 0; k < 6000; k++){ r = await H.ev(`__j.step()`); passos++; if (r.fim) break; await H.clock.fastForward(500); } if (!r.fim) r.F.push('PRESA não acabou: ' + r.f + ' rodada ' + r.r); await H.clock.fastForward(1500); }catch(e){ r.F.push('ERRO ' + e.message.split('\n')[0]); }
      if (H.errs.length > e0) r.F.push('ERRO ' + H.errs[e0]);
      for (const f of r.F){ const k = m + ' ' + f.replace(/\d+/g, 'n').slice(0, 110); if (!T.has(k)) T.set(k, []); T.get(k).push(sem); if (process.env.ANTES) console.log(m, sem, f, '|', r.fez.join(' ')); } }
    console.log(m, N, 'partidas,', passos, 'passos,', Math.round((Date.now() - t0) / 1000) + ' s'); await H.context().close(); }
  if (!process.env.SEMENTE) await casos(b, (m, f) => T.set(m + ' ' + f, [0]));
  await b.close(); for (const [k, v] of T){ falhas++; console.log(k, '·', v.length + ' partidas, sementes ' + v.slice(0, 8).join(' ')); }
  console.log(falhas ? `bad ["${falhas} defeitos"]` : 'sorte ok'); process.exit(falhas ? 1 : 0);
})();
