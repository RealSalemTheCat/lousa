// Impostor: segredo dos papéis, quedas, quem entra e sai, pontos, partida inteira e posição de tudo na tela.
// Uso: node tests/impostor.js [segredo|queda|entra|sai|roda|tempo|dica|pontos|partida|lugar|all]   (lugar: MESAS=3,8,16 CELS=320x568,412x839,844x390 SCH=light FOTOS=1)
// Falha com: VAZOU (a palavra ou o impostor chegou a quem não podia), PAPEL, VOLTA (recarregou e não recebeu a carta), ENTRA (voltou e ficou fora da rodada), PASSA (a vez não andou), TEMPO (o relógio da dica não zera, corta a vez de outro ou sobra na fase seguinte),
// DICA (dica escrita que vaza, some, não mostra ou prende a vez), SORTEIA (o impostor saiu e nada mudou), RODA (na nova volta, um rosto encosta em outro, no texto ou na borda), PONTOS, FIM, FORA (alguém saiu do palco), COBRE (rosto ou nome por cima de outro), ERRO.
const { pair, launch, phone, wait, OUT } = require('./netlib');
const WHICH = process.argv[2] || 'all', bad = [], no = (k, x = '') => { bad.push(`${k} ${x}`); console.log('  falhou:', k, x); };
const till = async (P, x, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms){ if (await P.ev(`!!(${x})`)) return true; await wait(80); } return false; };
const start = async H => { await H.ev(`(startMode('impostor'), 1)`); await wait(300); await H.ev(`(act({t:'start'}), 1)`); if (!await till(H, `G.phase === 'card'`)) no('FIM', 'não chegou às cartas'); };
const CASE = {
  async segredo(b){
    const P = await pair(b, {bots: 3}), {H, Gp} = P, logs = []; await Gp.ev(`(window.__in = [], window.__gm = 1, 1)`);
    await H.ev(`(window.__out = [], (() => { const pe = NET.peers.get('gw'), s = pe.send; Object.defineProperty(pe, 'send', {configurable:true, get: () => o => { window.__out.push(JSON.stringify(o)); return s(o); }, set(){}}); })(), NET.peers.set('tvp', {open:true, st:'idle', card:{id:'tvX', name:'Telão'}, tv:true, close(){}, send(o){ (window.__tv = window.__tv || []).push(JSON.stringify(o)); }}), 1)`);
    await start(H);
    for (let r = 0; r < 4; r++){
      await wait(500); const D = await H.ev(`JSON.stringify({w: IMD.w, i: IMD.imps, me: NET.peers.get('gw').card.id})`).then(JSON.parse), R = await Gp.ev(`JSON.stringify(imMine())`).then(JSON.parse), im = D.i.includes(D.me);
      if (!R || !!R.i !== im || (im ? R.w : R.w !== D.w)) no('PAPEL', JSON.stringify({D, R})); if (R && im && R.m.length) no('VAZOU', 'impostores que não deviam se conhecer');
      const q = await H.ev(`(() => { const o = window.__out.splice(0), t = (window.__tv || []).splice(0); return JSON.stringify([o, t]); })()`).then(JSON.parse), W = JSON.stringify(D.w).slice(1, -1);
      const v = q[1].filter(m => m.includes('"imr"') || m.includes(W) || /"imps":\[/.test(m)), g = q[0].filter(m => m.includes('"imr"') ? im && m.includes(W) : m.includes(W) || /"imps":\["/.test(m)); if (v.length || g.length) no('VAZOU', (v[0] || g[0]).slice(0, 160));
      logs.push(im ? 'impostor' : 'inocente'); await H.ev(`(imDeal(1), 1)`);
    }
    // votando: ninguém recebe quem votou em quem antes da apuração
    await H.ev(`(window.__out.splice(0), act({t:'goclue'}), act({t:'govote'}), 1)`); await wait(300); await H.ev(`(act({t:'vote', v: G.pl.find(x => x !== myId()), d: G.spin, r: G.ri}), 1)`); await wait(300);
    if (await Gp.ev(`G.phase !== 'vote' || !!G.rv || !!G.imps || 'votes' in G`)) no('VAZOU', 'votos na votação'); console.log('segredo ok até aqui', logs.join(', ')); return [H, Gp];
  },
  async queda(b){
    const P = await pair(b, {bots: 3}), {H, Gp} = P; await start(H); await till(Gp, `!!imMine()`);
    await Gp.reload(); await wait(1200); await P.wire(); if (!await till(Gp, `G && G.phase === 'card' && imMine() && IMS`, 9000)) no('VOLTA', 'convidado recarregou nas cartas');
    // o anfitrião recarrega: o sorteio volta do aparelho dele
    const w = await H.ev(`(() => { const w = IMD.w; IMD = null; IMR = null; imTell(); return IMD && IMD.w === w && !!imMine(); })()`); if (!w) no('VOLTA', 'anfitrião sem o sorteio');
    await H.ev(`(act({t:'goclue'}), act({t:'govote'}), 1)`); await wait(900); P.cut(); await H.ev(`(act({t:'vote', v: G.pl.find(x => x !== myId()), d: G.spin, r: G.ri}), 1)`); await wait(200);
    await Gp.evaluate(() => { document.querySelector('.im-f[tabindex="0"]').click(); document.querySelector('[data-im="vote"]').click(); }); await wait(1000); P.up(); if (!await till(H, `G.voted.includes(NET.peers.get('gw').card.id) || G.phase === 'reveal'`, 9000)) no('VOLTA', 'voto dado sem sinal se perdeu');
    console.log('queda ok até aqui'); return [H, Gp];
  },
  // sai e volta com a rodada andando: entra nela na hora (cartas, dicas, decisão); da votação em diante, espera a próxima
  async entra(b){
    const P = await pair(b, {bots: 4}), {H, Gp} = P, gw = `(NET.peers.get('gw') || {card:{}}).card.id`; await H.ev(`(botThink = () => {}, 1)`);
    const sai = async () => { P.cut(); await H.ev(`(NET.peers.get('gw').open = false, NET.peers.delete('gw'), pushRoster(), 1)`); }, volta = async () => { P.up(); await Gp.reload(); await wait(1200); await P.wire(); };
    const dentro = async (onde, x) => { if (!await till(H, `${gw} && G.pl.includes(${gw}) && G.order.includes(${gw}) && imRole(${gw})`, 5000) || !await till(Gp, `G && imMine() && !imMine().i && IMS && IMS.rd === IMS.key && ${x}`, 6000)) no('ENTRA', onde); const c = await Gp.ev(`JSON.stringify([IMS.cd && IMS.cd.textContent.includes(imMine() && imMine().w), Object.keys(IMS.P).length === G.order.length])`); if (c !== '[true,true]') no('ENTRA', onde + ': carta ou palco ' + c); if (await Gp.evaluate(() => document.body.innerText.includes('você entra na próxima'))) no('ENTRA', onde + ': aviso de que só entra na próxima'); if (await Gp.ev(`G.mr`) !== 3) no('ENTRA', onde + ': o limite de voltas mudou'); };
    await sai(); await start(H); await volta(); await dentro('nas cartas', `document.querySelector('.im-ft [data-im="seen"]')`);
    await sai(); await H.ev(`(imRound(), G.round = 1, imDeal(), act({t:'goclue'}), 1)`); if (await H.ev(`G.pl.length !== 5`)) no('ENTRA', 'cenário: quem saiu ficou na lista'); await volta(); await dentro('nas dicas', `G.phase === 'clue'`); if (await H.ev(`G.order[G.order.length - 1] !== ${gw}`)) no('ENTRA', 'não entrou no fim da fila');
    // o relógio do celular dele está 1 minuto atrás: a volta nova de dicas não pode ficar esperando
    await Gp.addInitScript(() => { const n = Date.now; Date.now = () => n() - 60000; }); await sai(); await H.ev(`(imGo('clue', {step:2, ci:0}), 1)`); await volta(); if (!await till(Gp, `G && IMS && IMS.rd === IMS.key && IMS.ci >= 0`, 4000)) no('VOLTA', 'relógio atrasado: o palco parou no começo da fase');
    await sai(); await H.ev(`(imRound(), G.round = 1, imDeal(), act({t:'goclue'}), imGo('decide', {dec:{}, dw:null, dby:0}), 1)`); await volta(); await dentro('na decisão', `document.querySelector('[data-im="d1"]')`);
    await sai(); await H.ev(`(imRound(), G.round = 1, imDeal(), act({t:'goclue'}), act({t:'govote'}), 1)`); await volta(); await till(Gp, `G && G.phase === 'vote' && IMS && IMS.rd === IMS.key`); if (await H.ev(`G.pl.includes(${gw})`) || !await Gp.evaluate(() => document.body.innerText.includes('Você vota na próxima rodada'))) no('ENTRA', 'votação: devia esperar a próxima');
    await H.ev(`(act({t:'close'}), 1)`); await till(H, `G.phase !== 'reveal'`, 30000); await H.ev(`(G.phase === 'last' && imMark(false), 1)`); await wait(300); await H.ev(`(G.phase === 'last' && act({t:'next'}), 1)`); await wait(300); await H.ev(`(act({t:'next'}), 1)`);
    if (!await till(H, `G.round === 2 && G.pl.includes(${gw})`, 5000) || !await till(Gp, `!!imMine()`, 5000)) no('ENTRA', 'não entrou na rodada seguinte'); console.log('entra ok até aqui'); return [H, Gp];
  },
  async sai(b){
    const P = await pair(b, {bots: 4}), {H, Gp} = P; await H.ev(`(botThink = () => {}, 1)`); const off = `(() => { const p = NET.peers.get('gw'); p.open = false; pushRoster(); return 1; })()`; await start(H); const id = await H.ev(`NET.peers.get('gw').card.id`);
    await H.ev(`(IMD.imps = [G.pl.find(x => x !== '${id}' && x !== myId())], G.order = ['${id}', ...G.order.filter(x => x !== '${id}')], act({t:'goclue'}), 1)`); await wait(200); P.cut(); await wait(100); await H.ev(off); if (!await till(H, `G.phase !== 'clue' || G.ci > 0`, 8000)) no('PASSA'); const s = await H.ev(`(IMD.imps = ['${id}'], G.spin)`); await H.ev(`(imCheck(), 1)`);
    if (!await till(H, `G.spin > ${s}`, 30000) || await H.ev(`G.sw !== 2 || IMD.imps.includes('${id}')`)) no('SORTEIA'); 
    // a volta de dicas começa justo por quem já tinha saído: a vez passa sozinha
    await H.ev(`(IMD.imps = [G.pl.find(x => x !== '${id}' && x !== myId())], G.order = ['${id}', ...G.order.filter(x => x !== '${id}')], imGo('clue', {step:2, ci:0}), 1)`); if (!await till(H, `G.ci > 0`, 7000)) no('PASSA', 'a volta começou por quem saiu e parou');
    // quem marca a última chance saiu: outra pessoa assume
    await H.ev(`(IMD.votes = {}, G.rv = {acc: IMD.imps[0], hit:true, to:{}, sus:[], top:[]}, G.imps = IMD.imps.slice(), imLast(), G.jd = '${id}', gPush(), imCheck(), 1)`); if (!await till(H, `G.jd !== '${id}'`, 7000)) no('PASSA', 'quem marca saiu e ninguém assumiu'); console.log('sai ok até aqui'); return [H, Gp];
  },
  // nova volta de dicas: a roda gira sem ninguém encostar no vizinho, sair da tela ou passar por cima do texto, e a vez chega no fim
  async roda(b){
    const L = []; for (const [N, C] of [[3, '320x568'], [9, '412x839'], [16, '320x568'], [16, '844x390'], [12, '820x1180']]){
      const [width, height] = C.split('x').map(Number), H = await phone(b); await H.setViewportSize({width, height}); await H.ev(`(S.g.dev = true, S.g.lab = {fx:'enc', p:${N}, n:3, ds:'card'}, save(), labRun('imagain'), 1)`);
      const r = await H.evaluate(() => new Promise(ok => { const o = {n:0, min:9, fora:0, texto:0}, t0 = performance.now(), f = () => {
        const g = window.__ev(`G && G.phase === 'clue' && IMS ? hostNow() - G.at : -1`); if (g > 950 && g < 2700){ o.n++; const F = [...document.querySelectorAll('.im-bo')].map(e => e.getBoundingClientRect()), A = document.querySelector('.im').getBoundingClientRect(), v = document.querySelector('.im-nvt'), q = v && (() => { const d = document.createRange(); d.selectNodeContents(v); const h = d.getBoundingClientRect(), b = v.getBoundingClientRect(); return {left:h.left, right:h.right, top:b.top, bottom:b.bottom}; })();   // altura da linha: a caixa do algarismo que rola passa dela, mas só com a sobra vazia da letra
          F.forEach((a, i) => { const x = a.x + a.width / 2, w = a.width * .6; if (x - w < A.left - 1 || x + w > A.right + 1) o.fora++; if (q && x + w > q.left && x - w < q.right && a.bottom > q.top && a.top < q.bottom) o.texto++; F.slice(i + 1).forEach(c => { o.min = Math.min(o.min, Math.hypot(c.x - a.x, c.y - a.y) / a.width); }); }); }
        if (g > 2700 || performance.now() - t0 > 20000) return ok(o); requestAnimationFrame(f); }; f(); }));
      if (!r.n || r.min < 1.2 || r.fora || r.texto) no('RODA', `${N} em ${C} ${JSON.stringify(r)}`); if (!await till(H, `IMS && IMS.rd === IMS.key && IMS.ci === 0`, 4000)) no('PASSA', 'a vez não chegou depois da roda'); L.push(H);
    }
    console.log('roda ok até aqui'); return L;
  },
  // tempo para a dica: passa sozinho no fim, recomeça quando alguém passa antes e não sobra para a decisão
  async tempo(b){
    const P = await pair(b, {bots: 1}), {H, Gp} = P; await H.ev(`(botThink = () => {}, 1)`); await start(H); await H.ev(`(G.cfg.ctime = 5, act({t:'goclue'}), 1)`);
    if (!await till(H, `TM.run`, 4000) || !await till(Gp, `TM.run && IMS.e.classList.contains('ckon')`, 2000)) no('TEMPO', 'o relógio não começou'); if (await H.ev(`G.ci`)) no('TEMPO', 'a vez andou antes da hora');
    if (!await till(H, `G.ci === 1`, 7500)) no('PASSA', 'o tempo acabou e a vez não andou'); if (!await till(H, `TM.run && tmLeft() > 4000`, 3000)) no('TEMPO', 'a vez nova não ganhou o próprio tempo');
    await wait(3300); await H.ev(`(act({t:'clue', i:1, s:1}), 1)`); await wait(1800); const r = await H.ev(`JSON.stringify([G.ci, TM.run, tmLeft()])`).then(JSON.parse); if (r[0] !== 2 || !r[1] || r[2] < 3000) no('TEMPO', 'passou antes e o tempo antigo continuou ' + r);
    await H.ev(`(act({t:'clue', i:2, s:1}), 1)`); if (!await till(H, `G.phase === 'decide'`, 4000) || await H.ev(`TM.run`)) no('TEMPO', 'sobrou relógio na decisão'); await wait(5500); if (await H.ev(`G.phase !== 'decide'`)) no('TEMPO', 'mexeu na decisão');
    console.log('tempo ok até aqui'); return [H, Gp];
  },
  /* dica escrita: por vez (com a pausa para a mesa ler, o anfitrião recarregando no meio) e todos juntos (ninguém vê antes da hora) */
  async dica(b){
    const P = await pair(b, {bots: 1}), {H, Gp} = P; await H.ev(`(botThink = () => {}, 1)`); await start(H); await H.ev(`(G.cfg.cl = 'note', act({t:'goclue'}), 1)`); await till(Gp, `G.phase === 'clue'`); const vez = `(gameAct(G.order[G.ci], {t:'clue', i: G.ci, s: G.step, x:'  Dica   um '}), 1)`;
    await wait(700); await H.ev(vez); if (!await till(Gp, `G.sh && G.cl.length === 1 && G.cl[0][2] === 'Dica um'`, 2500)) no('DICA', 'não chegou ao convidado'); if (await H.ev(`G.ci`)) no('DICA', 'a vez passou antes de a mesa ler'); if (!await till(H, `G.ci === 1 && !G.sh`, 4000)) no('DICA', 'a vez não passou');
    if (!await till(Gp, `(document.querySelector('.im-lb.on .im-lbx') || {}).textContent === 'Dica um'`, 3000)) no('DICA', 'a aba das dicas não mostrou a última'); await Gp.evaluate(() => document.querySelector('.im-lb').click()); await wait(600); if (!await Gp.evaluate(() => [...document.querySelectorAll('.im-hs.on .im-tlw')].some(e => e.textContent === 'Dica um'))) no('DICA', 'a lista não mostra a dica');
    await H.ev(vez); await wait(300); await H.ev(`(act({t:'prev'}), 1)`); await wait(2700); if (await H.ev(`G.ci !== 0 || G.cl.length !== 1`)) no('DICA', 'voltar uma vez não tirou a dica certa ' + await H.ev(`JSON.stringify([G.ci, G.cl])`)); await H.ev(`(act({t:'clue', i:0, s:1}), 1)`); await wait(300); if (await H.ev(`G.ci !== 1`)) no('DICA', 'só falou e a vez não passou');
    await H.ev(`(act({t:'swap'}), G.cfg.cl = 'write', act({t:'goclue'}), 1)`); if (await H.ev(`G.cl.length`)) no('DICA', 'a palavra trocou e as dicas ficaram'); if (!await till(Gp, `G.phase === 'write'`, 4000)) no('DICA', 'não abriu a escrita');
    await H.ev(`(act({t:'cl', s:1, x:'Segredo'}), 1)`); await Gp.ev(`(act({t:'cl', s:1, x:'Outra'}), 1)`); await wait(900); if (await Gp.ev(`JSON.stringify(G).includes('Segredo')`)) no('VAZOU', 'dica antes da hora'); if (await H.ev(`G.voted.length`) !== 2) no('DICA', 'entrega não contou');
    await H.ev(`(gameAct(G.order.find(i => !G.voted.includes(i)), {t:'cl', s:1, x:'Mais uma'}), 1)`); if (!await till(Gp, `G.phase === 'read' && G.cl.length === 3`, 4000)) no('DICA', 'as dicas não abriram juntas'); await H.ev(`(act({t:'next'}), 1)`); if (!await till(Gp, `G.phase === 'decide'`, 2000)) no('DICA', 'não seguiu para a decisão');
    await H.ev(`(G.cfg.ctime = 5, act({t:'force', v:0}), 1)`); if (!await till(Gp, `G.phase === 'write' && G.step === 2 && TM.run`, 6000)) no('DICA', 'sem relógio na segunda volta'); await H.ev(`(act({t:'cl', s:2, x:'No prazo'}), 1)`); if (!await till(Gp, `G.phase === 'read' && G.cl.length === 4`, 9000)) no('DICA', 'o tempo acabou e as dicas não abriram');
    console.log('dica ok até aqui'); return [H, Gp];
  },
  async pontos(b){
    const H = await phone(b); await H.ev(`(simStart(4), 1)`); await wait(2600); await start(H);
    const go = async (f, last, want) => { await H.ev(`(TM.run && stopTimer(), G.totals = {}, G.pl.forEach(x => { G.totals[x] = 0; }), Object.assign(G.cfg, {last:'${last}'}), IMD.imps = [G.order[0]], IMD.votes = {}, G.ri = 1, 1)`); const r = await H.ev(`(() => { const o = G.order; (${f})(IMD.votes, o); imTally(0); G.rp = '${last === 'ok' ? 'ok' : 'no'}'; imScore(); return G.order.map(x => G.totals[x]).join(); })()`); if (r !== want) no('PONTOS', `${last} ${r} em vez de ${want}`); await H.ev(`(imDeal(0), 1)`); await wait(150); };
    await go(`(v, o) => { v[o[1]] = v[o[2]] = v[o[3]] = o[0]; v[o[4]] = o[1]; }`, 'voice', '0,2,2,2,1'); await go(`(v, o) => { v[o[1]] = v[o[2]] = v[o[3]] = o[0]; }`, 'ok', '2,1,1,1,0'); await go(`(v, o) => { v[o[1]] = o[0]; v[o[2]] = v[o[3]] = o[4]; }`, 'voice', '3,1,0,0,0'); await go(`(v, o) => {}`, 'voice', '3,0,0,0,0'); console.log('pontos ok até aqui'); return [H];
  },
  /* partida inteira só com toques e bots, até o pódio e a partida nova */
  async partida(b){
    const H = await phone(b); await H.ev(`(simStart(${+process.env.N || 4}), 1)`); await wait(2800); await H.ev(`(startMode('impostor'), 1)`); await wait(400); await H.ev(`(Object.assign(G.cfg, {rounds:1, dec:'fixed', maxr:1}), 1)`); const seen = new Set(), t0 = Date.now(); await H.evaluate(() => document.querySelector('.mode [data-im="start"]').click());
    while (Date.now() - t0 < 100000){
      const p = await H.ev(`G.phase`); seen.add(p); if (p === 'end') break;
      await H.evaluate(() => { const q = s => document.querySelector(s); if (document.querySelector('.go-out')) return; for (const s of ['[data-im="seen"]', '.im-bt.im-pri[data-im="clue"]', '[data-im="next"]']){ const e = q(s); if (e){ e.click(); return; } } const v = q('[data-im="vote"]'); if (v){ if (v.disabled) q('.im-f[tabindex="0"]').click(); else v.click(); } });
      if (await H.ev(`G.phase === 'last' && !G.rp && G.jd === myId()`)){ await wait(700); await H.evaluate(() => { const e = document.querySelector('[data-im="no"]'); if (e) e.click(); }); } await wait(350);
    }
    if (!seen.has('end') || !['intro', 'card', 'clue', 'vote', 'reveal', 'score'].every(x => seen.has(x))) no('FIM', [...seen].join() + ' parou em ' + await H.ev(`JSON.stringify([G.phase, G.ci, G.til, G.voted.length, G.rp])`));
    // a final nasce da tela do placar: o palco só sai depois de a luz cobrir tudo
    for (let i = 0; i < 100 && await H.evaluate(() => !!document.querySelector('.im')); i++) await wait(100); if (await H.evaluate(() => !!document.querySelector('.im'))) no('FIM', 'o palco ficou por cima do fim'); await H.evaluate(() => document.querySelector('[data-im="again"]').click()); await wait(500); if (await H.ev(`G.phase !== 'setup' || G.plog.length || !!IMD`)) no('FIM', 'partida nova não começou limpa'); console.log('partida ok até aqui', Math.round((Date.now() - t0) / 1000) + ' s'); return [H];
  },
  /* todas as cenas paradas: ninguém sai do palco, nenhum rosto ou nome por cima de outro */
  async lugar(b){
    const pages = [], jobs = []; for (const cel of (process.env.CELS || '320x568,412x839,844x390').split(',')) for (const n of (process.env.MESAS || '3,8,16').split(',')) jobs.push([cel, +n]);
    const run = async () => { while (jobs.length){ const [cel, n] = jobs.shift(), [w, h] = cel.split('x').map(Number), H = await phone(b, {scheme: process.env.SCH || 'dark', ctx: {viewport:{width:w, height:h}}}); pages.push(H);
      await H.ev(`(BOT_NAMES.splice(0, 6, 'Maria Fernanda S', 'Wellington Jún.', 'Constantinopla1', 'Ana', 'Guilherme Augus', 'Bartolomeu Neto'), S.g.dev = true, S.g.lab = {fx:'enc', p:${n}, n:3, ds:'card'}, save(), 1)`);
      for (const s of ['imcard', 'imclue', 'imdec', 'imvote', 'imtie', 'imlast', 'imsum']){
        await H.ev(`(labRun('${s}'), 1)`); await till(H, `!document.getElementById('labCv') && !labBusy`, 25000); await wait(1500); const r = await H.evaluate(MEDE); r.forEach(x => no(x[0], `${cel} ${n} ${s}: ${x[1]}`)); if (process.env.FOTOS || r.length) await H.screenshot({path: `${OUT}/imp-${cel}-${n}-${s}.png`}); }
      console.log('lugar', cel, n); } }; await Promise.all([run(), run(), run()]); return pages;
  }
};
const MEDE = `(() => {
  const S = document.querySelector('.im'); if (!S) return [['FORA', 'sem palco']]; const B = S.getBoundingClientRect(), out = [], P = [];
  const op = e => { let o = 1; for (let p = e; p && p !== S; p = p.parentElement) o *= +getComputedStyle(p).opacity; return o; };
  const roll = !!S.querySelector('.im-cp').style.clipPath;
  S.querySelectorAll('.im-p').forEach(p => { if (op(p) < .05) return; const f = p.querySelector('.im-f'), r = f.getBoundingClientRect(), n = p.querySelector('.im-n'), id = f.getAttribute('aria-label'); P.push([id, 'rosto', r]); if (op(n) > .05 && n.textContent){ const g = document.createRange(); g.selectNodeContents(n); P.push([id, 'nome', g.getBoundingClientRect()]); } });
  const T = [...S.querySelectorAll('.im-ck2,.x')]; S.querySelectorAll('.im-db,.im-t1,.im-tx,.im-bl,.im-snn').forEach(e => { if (op(e) > .3 && e.textContent.trim() && !e.closest('.go-out')){ const g = document.createRange(); g.selectNodeContents(e); P.push([e.textContent.trim().slice(0, 14), 'texto', g.getBoundingClientRect()]); } });
  for (const [a, k, r] of P) if (r.left < B.left - 1 || r.right > B.right + 1 || !roll && (r.top < B.top - 1 || r.bottom > B.bottom + 1)) out.push(['FORA', k + ' ' + a]);
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++){ const [a, k, r] = P[i], [b, q, s] = P[j]; if (a === b) continue; const x = Math.min(r.right, s.right) - Math.max(r.left, s.left), y = Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top); const f = k === 'rosto' && q === 'rosto' ? .12 * Math.min(r.width, s.width) : 2.5; if (x > f && y > f + 1.5 && !(roll && (r.top < B.top + 60 || s.top < B.top + 60))) out.push(['COBRE', k + ' ' + a + ' x ' + q + ' ' + b + ' (' + Math.round(x) + ',' + Math.round(y) + ')']); }
  return out.slice(0, 6);
})()`;
(async () => {
  const b = await launch(), L = WHICH === 'all' ? Object.keys(CASE).filter(k => k !== 'lugar') : WHICH.split(','); const E = await Promise.all(L.map(k => CASE[k](b).catch(e => { no('ERRO', k + ' ' + e.message.slice(0, 300)); return []; })));
  E.flat().forEach(p => [...new Set(p.errs)].forEach(e => no('ERRO', e))); await b.close(); console.log(bad.length ? 'FALHOU: ' + bad.length : 'impostor ok'); process.exit(bad.length ? 1 : 0);
})();
