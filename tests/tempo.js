// O relógio do tempo (TPC) nas telas de verdade, com teclado de mentira que fecha como no Android.
// Falha com TOQUE (efeito do tempo na frente do dedo nos segundos finais), TRACO (o desenho feito nos segundos finais se perde),
// FOCO (o teclado fecha antes da hora), SALTO (a tela de baixo muda antes de o FIM cobrir), COBRE (o FIM não cobre a tela),
// SOBRA (algo do tempo fica na tela depois), VOTO (votação com efeito de tela), PARAR (o STOP! não cobre, a tela de baixo salta antes da batida ou sobra algo), JANELA (a janela não volta para o lugar) e ERRO.
// Uso: node tests/tempo.js [livre,fluxo,con,rsd,rsg,stop,voto,parar,janela]   ESTILO=pavio SCH=dark CEL=360x640 FOTOS=1 (tiras tests/out/tp-*)
const { launch, phone, room, done } = require('./lib');
const FAKE = `(() => { const et = new EventTarget(), v = {k: 0}; Object.defineProperty(window, 'visualViewport', {value: Object.defineProperties(et, {height:{get(){ return innerHeight - v.k; }}, width:{get(){ return innerWidth; }}, offsetTop:{get(){ return 0; }}, offsetLeft:{get(){ return 0; }}, scale:{get(){ return 1; }}})});
  window.__kb = h => { v.k = h || 0; et.dispatchEvent(new Event('resize')); }; document.addEventListener('focusout', () => setTimeout(() => window.__kb(0), 60)); })()`;
const ST = process.env.ESTILO || 'jogo', SCH = process.env.SCH || 'light', FOTOS = !!process.env.FOTOS, fails = [];
const TELAS = (process.argv[2] || 'livre,fluxo,con,rsd,rsg,stop,voto,parar,janela').split(',');
(async () => {
  const b = await launch();
  await Promise.all(TELAS.map(async (k, i) => {
    await new Promise(r => setTimeout(r, i * 400));
    const H = await phone(b, {scheme: SCH}); await H.addInitScript(FAKE); await H.reload(); await H.waitForTimeout(1300);
    const bad = (t, x) => fails.push(`${t} ${k} ${ST}: ${x}`), w = ms => H.waitForTimeout(ms), shot = n => FOTOS ? H.shot(`tp-${ST}-${SCH}-${k}-${n}`) : 0;
    await H.ev(`(S.g.tSet = '${ST}', S.g.scheme = '${SCH}', applyTheme(), S.g.tEnd = 'lock', 1)`);
    if (k !== 'livre') await room(H, 3);
    if (k === 'parar'){
      for (const st of ['impacto', 'portas']){
        await H.ev(`(S.g.tStop = '${st}', startMode('stop'), 1)`); await w(500);
        await H.ev(`(labStop(), G.cfg.time = 60, G.phase = 'play', startTimer(30000), SIM.bots.forEach(b => b.dead = 1), gPush(), 1)`); await w(900);
        await (await H.$('.mode input')).focus(); await H.evaluate(() => window.__kb(296)); await w(700);
        const L = await H.evaluate(() => new Promise(res => { const m = document.querySelector('.mode'), b = document.querySelector('#stopBtn'), out = [], t0 = performance.now(); b.disabled = false; b.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, cancelable: true}));
          const f = () => { const r = m.getBoundingClientRect(), s = window.__ev('[stopFx.hidden, STP.hit, G.phase]'); out.push({t: Math.round(performance.now() - t0), h: Math.round(r.height), off: s[0], hit: s[1], ph: s[2]}); if (performance.now() - t0 < 6200) requestAnimationFrame(f); else res(out); }; f(); }));
        const pre = L.find(x => x.t < x.hit && x.h !== L[0].h); if (pre) bad('PARAR', st + ': a tela mudou antes da batida ' + JSON.stringify([L[0], pre])); if (L.find(x => x.off && x.ph !== 'review')) bad('PARAR', st + ': a tela ficou descoberta antes da conferência');
        const z = await H.ev(`JSON.stringify([stopFx.hidden, stopFx.childElementCount, stopFx.style.clipPath, document.body.classList.contains('stpon'), G.phase, NLOG.filter(x => /stp-err|tp-err/.test(x)).length])`); if (z !== '[true,0,"",false,"review",0]') bad('PARAR', st + ': sobrou ' + z);
      }
      await H.ev(`startMode('stop')`); await w(400); await H.ev(`(tjOpen(), 1)`); await w(500); await H.evaluate(() => document.querySelector('[data-seg=tstop] [data-v=impacto]').click()); await w(900);
      if (await H.ev(`stopFx.hidden || S.g.tStop !== 'impacto'`)) bad('PARAR', 'a escolha não mostrou o STOP!'); await w(4200); if (await H.ev(`!stopFx.hidden || win !== 'tp'`)) bad('PARAR', 'a amostra não voltou para a janela');
      fails.push(...H.errs.map(e => 'ERRO ' + e)); return; }
    if (k === 'janela'){
      for (const m of ['stop', 'fluxo', 'con', 'rabisco']){
        await H.ev(`startMode('${m}')`); await w(500); if (m === 'stop'){ await H.ev(`(MV.tab = 'rules', renderMode(), 1)`); await w(200); }
        await H.evaluate(() => document.querySelector('.mode [data-m=tlook]').click()); await w(600);
        if (!await H.$('.tj-o[data-s=pavio]') || !await H.ev(`$('#tabs').hidden`)) bad('JANELA', m + ' não abriu sozinha');
        await H.click('.tj-o[data-s=pavio]'); await w(200); if (await H.ev(`S.g.tSet`) !== 'pavio') bad('JANELA', m + ' não escolheu'); if (m === 'stop') await shot('1');
        await H.click('[data-tj=fine]'); await w(400); if (m === 'stop') await shot('2');
        await H.click('[data-seg=tpbig] [data-v=placa]'); await w(100); if (await H.ev(`tpCfg().fx.big`) !== 'placa') bad('JANELA', 'ajuste fino não pegou');
        await H.click('[data-tj=reset]'); await H.click('#tjBack'); await w(400); await H.click('.tj-o[data-s=' + ST + ']');
        await H.click('[data-tj=close]'); await w(80); if (!await H.ev(`!!$('#sheet')._out`)) bad('JANELA', m + ' fechou sem animar');
        await w(600); const z = await H.ev(`JSON.stringify([win, modeEl.hidden, G.phase])`); if (z !== '[null,false,"setup"]') bad('JANELA', m + ' voltou para ' + z);
      }
      await H.ev(`openSheet('settings')`); await w(500); await H.evaluate(() => document.querySelector('#sheetBody [data-tj=open]').click()); await w(700); await H.click('[data-tj=close]'); await w(700);
      if (await H.ev(`win`) !== 'settings') bad('JANELA', 'não voltou para os Ajustes'); await H.ev(`(sheetBack(), 1)`); await w(700); if (await H.ev(`modeEl.hidden || win`)) bad('JANELA', 'fechar os Ajustes não voltou ao jogo'); fails.push(...H.errs.map(e => 'ERRO ' + e)); return; }
    // leva cada jogo até a tela com tempo
    const go = {livre: `(startTimer(20000), 1)`, fluxo: `(startMode('fluxo'), S.g.revMode = 'timer', act({t:'start'}), 1)`, con: `(startMode('con'), act({t:'start'}), 1)`, stop: `(startMode('stop'), 1)`, voto: `(startMode('stop'), 1)`, rsd: `(startMode('rabisco'), act({t:'cfg', k:'src', v:'app'}), 1)`, rsg: `(startMode('rabisco'), act({t:'cfg', k:'src', v:'app'}), 1)`}[k];
    await H.ev(go); await w(700);
    if (k === 'fluxo'){ await w(1800); await H.ev(`(SIM.bots.forEach(b => b.dead = 1), startTimer(20000), 1)`); }
    if (k === 'con'){ await w(3500); await H.ev(`(act({t:'go'}), SIM.bots.forEach(b => b.dead = 1), 1)`); }
    if (k === 'stop' || k === 'voto') await H.ev(`(labStop(), G.cfg.vtime = 12, G.phase = '${k === 'voto' ? 'review' : 'play'}', ${k === 'voto' ? `G.seq = voteSeq()` : `(G.cfg.time = 60, startTimer(20000))`}, SIM.bots.forEach(b => b.dead = 1), gPush(), 1)`);
    if (k === 'rsd' || k === 'rsg') await H.ev(`(labStart('rabisco'), SIM.bots.forEach(b => b.dead = 1), act({t:'cfg', k:'dt', v:40}), act({t:'cfg', k:'gt', v:40}), act({t:'start'}), 1)`), await w(300), await H.ev(`(act({t:'dealGo'}), 1)`), await w(300);
    if (k === 'rsg') await H.ev(`(G.order.slice().forEach(id => { if (rsNbOf(id, 1) >= 0) rsAct(id, {t:'rsDraw', d: rsScribble()}, false); }), 1)`);
    await w(1200); await shot('a');
    if (k === 'voto'){
      await H.ev(`(G.vtE.end = Date.now() + 3500, renderMode(), 1)`); await w(700); await shot('b');
      const v = await H.ev(`JSON.stringify([TPC.state.where, document.querySelectorAll('.tp-rim').length, TPC.state.big])`); if (v !== '["voto",0,0]') bad('VOTO', v);
      await w(3500); await shot('c'); if (await H.evaluate(() => document.querySelectorAll('.tp-cv,.tp-rim,.tp-bp').length)) bad('VOTO', 'fim em tela cheia'); fails.push(...H.errs.map(e => 'ERRO ' + e)); return; }
    const inp = k === 'livre' || k === 'fluxo' || k === 'rsd' ? null : await H.$('.mode input'), typing = k !== 'rsd';
    if (inp) await inp.focus(); else if (typing) await H.ev(`(startEditing(), 1)`);
    if (typing){ await H.evaluate(() => window.__kb(296)); await w(900); }
    await H.ev(`(TM.end = Date.now() + 5400, 1)`); await w(700); await shot('b');
    if (k === 'rsd'){ // desenha de verdade nos segundos finais
      const n0 = await H.ev(`P().strokes.length`); await H.mouse.move(80, 300); await H.mouse.down(); for (let j = 0; j < 40; j++){ await H.mouse.move(80 + j * 6, 300 + Math.sin(j / 4) * 90); await w(16); } await H.mouse.up();
      const s = await H.ev(`JSON.stringify([P().strokes.length, P().strokes.length ? P().strokes[P().strokes.length - 1].p.length : 0])`), [n, p] = JSON.parse(s); if (await H.ev(`mode`) === 'draw' && (n !== n0 + 1 || p < 10)) bad('TRACO', `${n0} para ${s}`); }
    const hits = await H.evaluate(() => { const o = {}; for (let x = 4; x < innerWidth; x += 24) for (let y = 4; y < innerHeight; y += 24){ const e = document.elementFromPoint(x, y); if (e && /(^| )tp-/.test(e.className) && !e.closest('#timer')) o[e.className] = 1; } return Object.keys(o); });
    if (hits.length) bad('TOQUE', hits.join());
    if (inp && !await H.evaluate(() => document.activeElement && document.activeElement.tagName === 'INPUT')) bad('FOCO', 'o campo perdeu o foco antes do fim');
    // do fim até a tela nova: mede a de baixo a cada quadro
    const log = H.evaluate(() => new Promise(res => { const out = [], t0 = performance.now(), q = document.querySelector('.mode:not([hidden])') || document.querySelector('#board');
      const f = () => { const r = q.getBoundingClientRect(), s = window.__ev('[TPC.state.ended, TPC.on(), TPC.covered()]'), m = document.elementFromPoint(innerWidth / 2, innerHeight - 30);
        out.push({t: performance.now(), h: Math.round(r.height), y: Math.round(r.top), k: q.className === 'mode' ? window.__ev('MV.key') : '', on: s[1], cov: s[2], cv: !!m && m.className === 'tp-cv'}); if (performance.now() - t0 < 9000) requestAnimationFrame(f); else res(out); }; f(); }));
    if (FOTOS){ await H.waitForFunction(() => window.__ev('TPC.state.ended || TPC.on() || !TM.run'), null, {polling: 20, timeout: 9000}); const t0 = Date.now(); for (const t of [60, 380, 620, 800, 1100, 1700, 1950, 2150, 2500, 3600]){ const d = t - (Date.now() - t0); if (d > 0) await w(d); await shot(String(t).padStart(4, '0')); } }
    const L = await log, i0 = L.findIndex(x => x.on), big = await H.ev(`!!tpCfg().fx.fim`) && k !== 'stop';
    if (big !== i0 >= 0) bad('COBRE', big ? 'o FIM não veio' : 'o FIM veio sem ser pedido');
    if (i0 >= 0){ const a = L[Math.max(0, i0 - 1)], pre = L.slice(i0).filter(x => x.on && !x.cov); const p = pre.find(x => x.h !== a.h || x.y !== a.y || x.k !== a.k); if (p) bad('SALTO', JSON.stringify([a, p])); if (!L.some(x => x.cv)) bad('COBRE', 'a tela não ficou coberta'); }
    await w(300); const z = await H.evaluate(() => [...document.querySelectorAll('.tp-cv,.tp-fw,.tp-bp,.tp-bn')].map(e => e.className)); if (z.length) bad('SOBRA', z.join());
    const er = await H.ev(`NLOG.filter(x => /tp-err/.test(x)).join(' | ')`); if (er) bad('ERRO', er); fails.push(...H.errs.map(e => 'ERRO ' + k + ' ' + e));
  }));
  console.log(ST, SCH, TELAS.join(), fails.length ? '' : 'ok'); fails.forEach(f => console.log('FALHA', f)); await b.close(); process.exit(fails.length ? 1 : 0);
})();
