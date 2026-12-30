// A final das partidas (final.js) e o placar lacrado da última rodada, no celular do anfitrião e no Telão.
// Uso: node tests/final.js [lacre|final|toques|som|all]   (N=6 mesa, JOGO=stop, SCH=light, CEL=360x640, TV=1280x720, NIVEL=0..2, FOTOS=1 grava fin-*.png)
// Falha com: AVISO (a mesa não foi avisada da última rodada), TOTAL (o total aparece com o placar lacrado), BOTAO (sem "Ir para a final"),
// ABRE (a final não abre), CAIXA (sobra espaço vazio ou a final sai do lugar), RESERVA (sem o arquivo, o fim simples não aparece), TELAO (a TV não abre junto), PULO (não chega ao pódio),
// CORTA (nome, botão ou linha fora da tela), RESUMO, MINIMIZA, CORRIGE (ponto corrigido depois do fim não entra), DESTAQUES (a tela de destaques do celular não abre inteira, não volta ou deixa a cena 3D rodando por baixo), SOBRA e ERRO.
// Na disputa pelo topo: ENTREGA (algo mostra quem venceu antes da coroação) e COBRE (uma torre passa por cima da pergunta).
// TROCA (na revelação dá para ver a cena trocar atrás das peças que limpam a tela),
// PRIMEIRO (na coroação aparece outra pessoa antes de quem venceu, ou quem venceu sai do quadro na queda) e TRANCO (câmera ou torre dá um pulo entre dois quadros).
// Nos sons: MUDO (um som da linha do tempo não se ouve numa caixa de som sem graves), CRESCE (o vento da subida não cresce até o fim),
// PERDE (um engasgo da cena engole sons), DOBRA (a cena refeita no meio repete sons) e SALTO (pular solta os sons todos de uma vez).
const { launch, phone, wait, URL } = require('./lib');
const WHICH = process.argv[2] || 'all', N = +process.env.N || 6, SCH = process.env.SCH || 'dark', FOTOS = !!process.env.FOTOS, NIV = process.env.NIVEL;
const FIM = {stop:'stopend', fluxo:'flend', con:'end', rabisco:'rsend', senha:'ssend', impostor:'imend', cara:'caend', traco:'tcend'}, SOMA = {stop:'adsum', con:'sum', rabisco:'rssum', senha:'ssseal', impostor:'imseal'};
const [TW, TH] = (process.env.TV || '1280x720').split('x').map(Number), so = k => !process.env.JOGO || process.env.JOGO.split(',').includes(k);
(async () => {
  const b = await launch(), H = await phone(b, {scheme: SCH}), bad = [], no = (k, m) => { bad.push(k + ' ' + m); console.log('  ' + k, m); };
  const T = await (await b.newContext({viewport:{width:TW, height:TH}})).newPage(); T.on('pageerror', e => H.errs.push('TV ' + e.message)); T.ev = x => T.evaluate(x => window.__ev(x), x);
  const shot = async (n, p = H) => { if (FOTOS) await p.screenshot({path: require('path').join(__dirname, 'out', `fin-${n}-${SCH}.png`)}); };
  const till = async (x, ms = 9000, p = H) => { for (const t = Date.now(); Date.now() - t < ms; await wait(80)) if (await p.ev(`!!(${x})`)) return true; return false; };
  await H.ev(`(S.g.dev = true, S.g.lab = {fx:'enc', p:${N}, n:2, ds:'card'}, save(), 1)`); await T.goto(URL + '#telao'); await wait(1200);
  if (NIV) for (const p of [H, T]) await p.ev(`(PF.q = ${+NIV}, 1)`);
  await H.ev('(simStart(0), 1)'); await wait(500);
  await H.ev(`(window.__q = [], NET.peers.set('tvp', {open:true, st:'idle', card:null, close(){}, send(o){ window.__q.push(JSON.stringify(o)); }}), hostMsg(NET.peers.get('tvp'), {k:'hello', p:{id:'tvX', name:'Telão', tv:true}}), 1)`);
  await T.ev(`(TV.pair && (() => { const P = TV.pair; TV.pair = null; if (TVC.R) TVC.R.unsub('p/' + P.code); })(), NET.role = 'guest', NET.host = {open:true, send(){}}, NET.code = '4821', NET.rules = {rev:'together', rvl:'count'}, 1)`);
  let pump = 1; const fio = (async () => { while (pump){ try{ const q = await H.ev(`(() => { const q = window.__q; window.__q = []; const t = NET.peers.get('tvp'); if (t){ t.seen = Date.now(); t.open = true; } return q; })()`); if (q.length) await T.ev(`(${JSON.stringify(q)}).forEach(s => guestMsg(JSON.parse(s)))`); }catch(e){ if (pump) H.errs.push('fio ' + e.message.slice(0, 200)); } await wait(50); } })();
  const cena = async k => { await H.ev(`(labRun('${k}'), 1)`); await wait(200); await till('!labBusy', 40000); await wait(300); };
  // nada do que está à vista pode ser o total de alguém (os totais do teste são números que não aparecem em mais nada)
  const olha = p => p.evaluate(() => { const l = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); for (let n; (n = w.nextNode());){ const e = n.parentElement; if (!n.nodeValue.trim() || /SCRIPT|STYLE/.test(e.tagName) || !e.getClientRects().length || getComputedStyle(e).visibility === 'hidden') continue; l.push(n.nodeValue.trim()); } return l.join('|'); });
  const GRANDE = i => 431 + i * 37;
  if (WHICH === 'all' || WHICH === 'lacre') for (const m of Object.keys(SOMA).filter(so)){
    console.log('lacre', m); await cena(SOMA[m]);
    if (m === 'stop'){
      await H.ev(`(G.round = 4, gAll().forEach((id, i) => { G.totals[id] = 431 + i * 37; }), gPush(), 1)`); await wait(400); await shot('chave');
      const tg = await H.$('[data-m="nextlast"]'); if (!tg){ no('AVISO', 'sem a chave'); continue; }
      await tg.scrollIntoViewIfNeeded(); await tg.click(); await wait(300); await shot('chave-ligada'); await H.click('[data-m="next"]');
      const a = await Promise.all([H, T].map(p => p.waitForSelector('.pf-lr', {timeout:3000}).catch(() => null))); if (!a[0] || !a[1]) no('AVISO', a.map(Boolean).join()); await wait(1300); await shot('aviso'); await shot('aviso-tv', T);
      await wait(2200); for (const p of [H, T]) if (await p.$('.pf-lr')) no('SOBRA', 'aviso');
      if (!await H.ev('G.last && G.phase === "draw"')) no('AVISO', 'a rodada não é a última');
      await H.ev(`(act({t:'go'}), G.porder.forEach((id, i) => { G.ans[id] = {0:'Banana' + i, 1:'Bola', 2:'Bia'}; }), G.phase = 'summary', gPush(), 1)`);
    } else await H.ev(m === 'senha' ? `(G.cfg.endm = 'turns', G.cfg.turns = 2, G.hist.forEach(h => { h.round = 2; }), G.round = 9, G.scoreEnd = true, G.hist.forEach(h => { h.round = 9; }), G.hist.unshift({...G.hist[0], round:1, cards:[], bonus:0}), ssKeys().forEach((k, i) => { G.adj[k] = 0; G.hist.unshift({...G.hist[0], k, round:1, cards:[], bonus: 431 + i * 37, d:[]}); }), ssSyncTotals(), gPush(), 1)`
      : `(G.round = 3, G.cfg.rounds = 3, gAll().forEach((id, i) => { const r = (G.rt || G.rgain || G.gain || {})[id] || 0; G.totals[id] = 431 + i * 37 + r; }), gPush(), 1)`);
    await wait(1800); await shot('lacre-' + m); await shot('lacre-tv-' + m, T);
    if (!await H.ev('gSealed()')) no('TOTAL', 'não lacrou');
    const ts = await H.ev(m === 'senha' ? 'Object.values(ssTotals())' : `(() => { const x = G.mode === 'stop' ? stopScores().tot : {}; return gAll().flatMap(id => [G.totals[id], G.totals[id] + (x[id] || 0)]); })()`);
    await H.ev(`(openSheet('room', 'placar'), 1)`); await wait(500); const aba = await olha(H); await shot('lacre-aba-' + m); await H.ev(`(closeSheet(), 1)`); await wait(300);
    await H.ev(`(openPv(gAll()[1]), 1)`); await wait(500); const res = await olha(H); await H.ev(`(closeSheet(), 1)`); await wait(300);
    for (const [q, x] of [['celular', await olha(H)], ['TV', await olha(T)], ['aba', aba], ['resumo', res]]) for (const t of ts) if (new RegExp(`(^|[^\\d])${t}([^\\d]|$)`).test(x)){ no('TOTAL', `${m}, ${q}: ${t}`); break; }
    const bt = await H.$('.mode .mf .nbtn.pri, .mode .im-ft .im-bt.im-pri'); if (!bt || !/final/.test(await bt.textContent())) no('BOTAO', m);
    if (bt){ await bt.click(); if (!await till('PF.sh && PF.sh.S')) no('ABRE', m); else if (!/lacrado/i.test(await H.textContent('.pf-tr'))) no('ABRE', m + ': a passagem não mostra o lacre'); if (!await till('PF.sh && PF.sh.S', 12000, T)) no('TELAO', m); }
  }
  if (WHICH === 'all' || WHICH === 'final') for (const m of Object.keys(FIM).filter(so)){
    console.log('final', m); await cena(FIM[m]);
    if (!await till('PF.sh && PF.sh.S', 12000)){ no('ABRE', m); await shot(m + '-falha'); continue; } if (!await till('PF.sh && PF.sh.S', 12000, T)) no('TELAO', m);
    // a final ocupa a tela do jogo inteira (celular) ou a TV inteira, por cima de tudo, também depois de a tela mudar de tamanho
    const caixa = async (p, onde) => { const x = await p.evaluate(tv => { const r = e => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom].map(Math.round); }, f = document.querySelector('.pf'), q = document.querySelector('.pf-in'); return {a: r(document.querySelector(tv ? '#tv' : '.mode')), f: r(f), q: r(q), p: getComputedStyle(f).position}; }, p === T);
      if (!/fixed|absolute/.test(x.p) || [x.f, x.q].some(r => r.some((v, i) => Math.abs(v - x.a[i]) > 2))) no('CAIXA', `${m} ${onde}: ${JSON.stringify(x)}`); };
    await caixa(H, 'celular'); await caixa(T, 'TV'); const vp = H.viewportSize(); await H.setViewportSize({width: vp.width, height: vp.height - 130}); await wait(500); await caixa(H, 'tela menor'); await H.setViewportSize(vp); await wait(500); await caixa(H, 'tela de volta');
    const d = Math.abs(await H.ev('Date.now() - (performance.now() - PF.sh.t0)') - await T.ev('Date.now() - (performance.now() - PF.sh.t0)')); if (d > 400) no('TELAO', `${m}: ${Math.round(d)} ms de diferença`);
    for (const p of [H, T]) await p.ev(`(PF.sh.pause(), PF.sh.build(), 1)`);
    for (const [k, x] of [['a', '-2.2'], ['b', '-0.7'], ['c', '1.5'], ['d', 'T.T0 + 1.6'], ['e', 'T.Td + 2'], ['f', 'T.Tc + 2.6'], ['g', 'T.Tp + 5'], ['h', 'T.Tp + 5']]) for (const [q, p] of [['', H], ['tv-', T]]){ await p.ev(`(() => { const s = PF.sh, T = s.T; s.draw(${x}); if ('${k}' === 'h' && s.sep) s.page(1); return 1; })()`); await shot(`${m}-${q}${k}`, p);
      const mede = () => p.evaluate(() => { const o = [], R = document.querySelector('.pf').getBoundingClientRect(); document.querySelectorAll('.pf .pf-tiw,.pf .pf-bl,.pf .pf-hr,.pf .pf-hq,.pf .pf-sub,.pf .pf-f button,.pf .pf-rwn,.pf .pf-hx2,.pf .pf-trn,.pf .pf-hnt,.pf .pf-gob,.pf .pf-dqn,.pf .pf-dqt2,.pf .pf-dql').forEach(e => { let v = 1; for (let q = e; q && q !== document.body; q = q.parentElement){ const c = getComputedStyle(q); if (c.visibility === 'hidden' || c.display === 'none') return; v *= +c.opacity; } if (v < .6) return;
        const r = e.getBoundingClientRect(); if (r.width && (r.left < R.left - 1 || r.right > R.right + 1)) o.push(e.className + ' ' + e.textContent.slice(0, 20)); if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') o.push('dentro de ' + e.className + ' ' + e.textContent.slice(0, 20)); }); return o; });
      let f = await mede(); if (f.length){ await p.waitForTimeout(900); f = await mede(); }   // o cartão pode estar entrando de lado
      if (f.length) no('CORTA', `${m} ${q}${k}: ${[...new Set(f)].slice(0, 4).join(' · ')}`); }
    await H.ev('(PF.sh.dq && PF.sh.dq.remove(), PF.sh.dq = null, PF.sh.pg = 0, 1)');
    // a disputa: movimento sem tranco, ninguém é apontado como vencedor antes da coroação, e as torres não encostam na pergunta
    for (const [onde, p] of [['celular', H], ['TV', T]]){
      const r = await p.ev(`(() => { const s = PF.sh, T = s.T, e = [], c = []; if (T.tie) return {e, c, tie: 1}; s.draw(T.Td + 1); const nm = s.dl.map(i => s.D.rows[i].nm.replace(/ /g, '\u00a0')), tq = s.hq.textContent; if (nm.length === 2 && !(tq.indexOf(nm[0]) === 0) || s.dl.some((i, k) => k && s.duel[i][0] < s.duel[s.dl[k - 1]][0])) e.push('ordem dos nomes');
        for (let t = T.Ts + .05; t < T.Tx - .02; t += .08){ s.draw(t); const D = s.S.P.filter(o => T.fin.includes(o.i)); if (D.some(o => o.dim || !o.lead)) e.push('torre apagada'); if (new Set(D.map(o => s.lbs[o.i].v)).size > 1) e.push('números diferentes'); if (+s.hr.style.opacity > .05) e.push('cartão de lugar');
          const q = +s.hq.style.opacity > .3 && s.hq.getBoundingClientRect(), R = s.root.getBoundingClientRect(); if (q) D.forEach(o => { const y = s.S.pr(o.x, o.h + o.ty + 1.05 * o.s, o.z)[1] * s.k + R.top; if (y < q.bottom - 2) c.push(t.toFixed(1) + ' ' + Math.round(q.bottom - y)); }); }
        return {e: [...new Set(e)], c}; })()`);
      const f = await p.ev(`(() => { const s = PF.sh, T = s.T, R = s.D.rows, o = {p: [], t: []}, ve = (S, q) => { if (!(q.s > .05)) return 0; const x = S.pr(q.x, q.h + q.ty + .5 * q.s, q.z); return x[2] > 0 && x[0] > -20 && x[0] < s.W + 20 && x[1] > -20 && x[1] < s.H + 20; };
        for (let t = T.Tc; t < T.Tc + s.LD + .85; t += 1 / 30){ const S = s.state(t); S.P.forEach(q => { const w = R[q.i].rk === 1; if (w && q.i < 3 && !ve(S, q)) o.p.push('sem ' + R[q.i].nm + ' em Tc' + (t - T.Tc).toFixed(2)); if (!w && t >= T.Tc && ve(S, q)) o.p.push(R[q.i].nm + ' em Tc+' + (t - T.Tc).toFixed(2)); }); }
        let a, b; for (let t = T.Td; t < T.Tc + s.LD - .05; t += 1 / 60){ if (t > T.Tx - .02 && t < T.Tx + .3){ a = b = null; continue; } const S = s.state(t), c = S.c, m = [c.x - c.lx, c.y - c.ly, c.z, c.fov / 4, c.roll * 8, ...S.P.filter(q => R[q.i].rk === 1 && q.i < 3).flatMap(q => S.pr(q.x, q.h + q.ty + .5, q.z).slice(0, 2).map(v => v / 60))];
          if (a && b){ const j = Math.max(...m.map((x, i) => Math.abs(x - 2 * b[i] + a[i]))); if (j > .2) o.t.push('Tb' + (t - T.Tb).toFixed(2) + ' ' + j.toFixed(2)); } a = b; b = m; }
        // a troca de cena fica atrás das peças: a imagem é a mesma um instante antes e no instante em que troca
        const cv = document.createElement('canvas'), x = cv.getContext('2d', {willReadFrequently: true}); cv.width = 48; cv.height = 48; const im = t => { s.draw(t); x.clearRect(0, 0, 48, 48); x.drawImage(s.root.querySelector('.pf-cn'), 0, 0, 48, 48); return x.getImageData(0, 0, 48, 48).data; }, A = im(T.Tx - 1e-6), B = im(T.Tx); let d = 0, y = 0; for (let i = 0; i < A.length; i++){ d += Math.abs(A[i] - B[i]) > 24; y += A[i]; } o.w = y < 1e5 ? 'sem imagem' : d > 90 ? d + ' pontos mudam' : ''; return o; })()`);
      if (f.w) no('TROCA', `${m} ${onde}: ${f.w}`); if (f.p.length) no('PRIMEIRO', `${m} ${onde}: ${f.p.slice(0, 4).join(' · ')}`); if (f.t.length) no('TRANCO', `${m} ${onde}: ${f.t.slice(0, 6).join(' · ')}`);
      if (r.e.length) no('ENTREGA', `${m} ${onde}: ${r.e.join(', ')}`); if (r.c.length) no('COBRE', `${m} ${onde}: ${r.c.slice(0, 5).join(' · ')}`);
      await p.ev('(PF.sh.draw(PF.sh.T.Tb + 1.6), 1)'); await shot(`${m}-${p === T ? 'tv-' : ''}subida`, p); for (const [k, x] of [['antes', -.2], ['limpa', 0], ['revela', .3], ['cai', .8]]){ await p.ev(`(PF.sh.draw(PF.sh.T.Tx + ${x}), 1)`); await shot(`${m}-${p === T ? 'tv-' : ''}${k}`, p); } }
  }
  if (WHICH === 'all' || WHICH === 'som') for (const m of Object.keys(FIM).filter(so)){
    console.log('som', m); await cena(FIM[m]); if (!await till('PF.sh && PF.sh.S', 12000)){ no('ABRE', 'som ' + m); continue; }
    // cada som é gerado de verdade, fora do tempo, e medido sem os graves que a caixa de som da TV não toca
    const r = await H.ev(`(async () => { const s = PF.sh, T = s.T, o = {mudo: [], n: s.ev.length}, A = AC, M = master; s.pause();
      const roda = async (t0, passos, seg) => { const c = new OfflineAudioContext(1, 22050 * seg, 22050), f = c.createBiquadFilter(), f2 = c.createBiquadFilter(); f.type = f2.type = 'highpass'; f.frequency.value = f2.frequency.value = 150; AC = c; master = c.createGain(); master.connect(f).connect(f2).connect(c.destination); try{ passos(); }finally{ AC = A; master = M; } return (await c.startRendering()).getChannelData(0); };
      const pico = (d, a = 0, b = 1) => { let m = 0; for (let i = Math.floor(d.length * a); i < d.length * b; i++) m = Math.max(m, Math.abs(d[i])); return m; }, todos = s.ev;
      for (const [k, e] of todos.entries()){ s.ev = [e]; s.sn = e[0] - 1; const d = await roda(0, () => s.sound(e[0]), 3); if (pico(d) < .012) o.mudo.push(k + ' em ' + e[0].toFixed(2) + ' s: ' + pico(d).toFixed(4)); }
      const L = T.Tx - T.Tb; s.ev = todos.filter(e => e[0] === T.Tb); s.sn = T.Tb - 1; const d = await roda(0, () => s.sound(T.Tb), L); o.sobe = [[.3, .5], [.5, .7], [.75, .95]].map(x => +pico(d, ...x).toFixed(3));
      // conta os toques: com engasgos de meio segundo, com a cena refeita e ao pular
      const conta = f => { const c = todos.map(() => 0); s.ev = todos.map((e, i) => [e[0], () => c[i]++]); s.sn = -9; f(); return c; };
      o.perde = conta(() => { for (let t = -3; t < T.Tp + 9; t += .55) s.sound(t); }).filter(x => x !== 1).length;
      const t0 = s.t0; o.dobra = conta(() => { for (let t = -3; t < T.Tp + 9; t += .1){ s.sound(t); s.t0 = performance.now() - t * 1000; s.play(); s.pause(); } }).filter(x => x > 1).length;
      o.salto = conta(() => { s.sn = 4.3; s.t = 4; s.t0 = performance.now() - 4000; s.skip(); s.sound(T.Tx - .7); }).slice().reduce((a, b) => a + b, 0); s.ev = todos; s.t0 = t0; return o; })()`);
    console.log('  ' + JSON.stringify(r)); if (r.mudo.length) no('MUDO', m + ': ' + r.mudo.join(' · ')); if (!(r.sobe[0] > .02 && r.sobe[1] > r.sobe[0] && r.sobe[2] > r.sobe[1])) no('CRESCE', m + ': ' + r.sobe); if (r.perde) no('PERDE', `${m}: ${r.perde}`); if (r.dobra) no('DOBRA', `${m}: ${r.dobra}`); if (r.salto > 6) no('SALTO', `${m}: ${r.salto}`);
  }
  if (WHICH === 'all' || WHICH === 'toques'){
    console.log('toques'); await cena('end'); if (!await till('PF.sh && PF.sh.S', 12000)) no('ABRE', 'toques');
    await H.ev('(PF.sh.skip(), 1)'); if (!await till('PF.sh.t > PF.sh.T.Tp + 2.5', 25000)) no('PULO', '');
    const t0 = await H.ev('PF.sh.t0'), sep = await H.ev('PF.sh.sep'), abre = async () => { await H.click('.pf [data-pff="dq"]'); await wait(1600); await till('!document.querySelector(".pf-dqf")', 6000); await wait(400); };
    // celular em pé: o botão do pódio leva à tela de destaques, que cobre tudo, e a cena para por baixo; voltar (botão ou tecla do celular) traz o pódio
    if (sep){
      await abre(); await shot('destaques'); const x = await H.evaluate(() => { const a = document.querySelector('.pf').getBoundingClientRect(), b = document.querySelector('.pf-dqb').getBoundingClientRect(); return [document.querySelectorAll('.pf-dqf').length, Math.round(Math.abs(a.width - b.width) + Math.abs(a.height - b.height)), [...document.querySelectorAll('.pf-dqm')].filter(e => getComputedStyle(e).visibility === 'hidden').length, document.querySelectorAll('.pf-dq [data-pv]').length]; });
      if (x[0] || x[1] > 2 || x[2] || x[3] !== await H.ev('PF.sh.D.rows.length')) no('DESTAQUES', JSON.stringify(x)); if (await H.ev('!!PF.sh.raf')) no('DESTAQUES', 'a cena não parou');
      await H.click('.pf [data-pff="pod"]'); if (!await till('!document.querySelector(".pf-dq") && !!PF.sh.raf', 6000)) no('DESTAQUES', 'não voltou ao pódio'); await shot('volta');
      await abre(); await H.evaluate(() => history.back()); if (!await till('!document.querySelector(".pf-dq") && !PF.el.hidden', 6000)) no('DESTAQUES', 'voltar do celular'); await abre();
    }
    await H.click(sep ? '.pf-dq [data-pv] >> nth=0' : '.pf .pf-rw >> nth=1'); await wait(700); await shot('resumo'); if (!await H.ev('win === "pv" && document.body.classList.contains("settings")')) no('RESUMO', 'não abriu'); if (!await H.evaluate(() => { const r = document.querySelector('#sheet').getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, Math.min(innerHeight - 40, r.top + r.height * .6)); return !e.closest('.pf'); })) no('RESUMO', 'por baixo da final');
    await H.ev('(sheetBack(), 1)'); await wait(700); if (!await H.ev(`PF.sh && !PF.el.hidden && PF.sh.t0 === ${t0} && (PF.sh.tv || PF.sh.pg === 1)`)) no('RESUMO', 'não voltou para a mesma tela');
    const q = await H.ev('PF.sh.D.rows[1].id'); await H.ev(`(G.totals['${q}'] += 90, gPush(), 1)`); await wait(900); if (await H.ev('PF.sh.D.rows[0].id') !== q || sep && !await H.ev(`document.querySelector('.pf-dqi[data-i="0"]').dataset.pv === '${q}'`)) no('CORRIGE', ''); await shot('corrige');
    await H.click(sep ? '.pf-dq [data-pff="min"]' : '.pf [data-pff="min"]'); await wait(500); if (!await H.ev('PF.el.hidden && !document.body.classList.contains("pfon")')) no('MINIMIZA', 'não saiu'); await H.click('.mpill'); await wait(600); if (!await H.ev('!PF.el.hidden && (PF.sh.sep ? !!document.querySelector(".pf-dq") : !!PF.sh.raf)')) no('MINIMIZA', 'não voltou');
    await H.click('.pf .pf-f .nbtn.pri'); await wait(700); if (await H.ev('G.phase') !== 'setup') no('SOBRA', 'Nova partida não começou'); for (const [k, p] of [['celular', H], ['TV', T]]) if (await p.$('.pf,.pf-cp') || await p.evaluate(() => document.body.classList.contains('pfon'))) no('SOBRA', k);
    // sem o arquivo da final: o fim simples aparece e anima
    await H.ev(`(PF.js = Promise.reject(new Error('teste')), PF.js.catch(() => {}), 1)`); await cena('end'); await wait(1200); if (!await H.ev(`!PF.el && !document.querySelector('.pf-cp') && !!document.querySelector('.mode .cer')`)) no('RESERVA', ''); await shot('reserva');
  }
  pump = 0; await fio; H.errs.forEach(e => no('ERRO', e)); console.log(bad.length ? 'FALHOU ' + bad.length : 'ok'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
