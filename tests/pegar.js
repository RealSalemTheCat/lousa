// Pegar e soltar (juntar, separar e mover) nos quatro jogos, com dedo e mouse de verdade.
// Uso: node tests/pegar.js [con|stop|fluxo|senha|all]   (N=6 mesa, SCH=light, CEL=360x640, FOTOS=1 grava pg-<jogo>-*.png)
// Falha com: TOQUE (tocar na peça e no destino), ARRASTA (de lado, segurando, devagar), ROLA (dedo rápido na vertical tem que rolar e não pegar),
// SEPARA, DESFAZ, PRESO (sobrou peça na mão, cópia ou rodapé depois de soltar, cancelar, pôr outro dedo ou perder o foco), PASSA (toque no
// rodapé logo depois de soltar avança o jogo), FORA (rodapé ou aviso fora da tela), AZUL (realce de toque ou seleção de texto na peça).
const { launch, phone, wait, devices, URL } = require('./lib');
const WHICH = process.argv[2] || 'all', N = +process.env.N || 6;
const SIG = {con:`G.groups.map(g => g.id + ':' + g.who.join()).join('|')`, stop:`G.porder.map(id => voteGroup(0, id).slice().sort().join()).join('|')`, fluxo:`G.groups.map(g => g.label + ':' + g.ids.join()).join('|')`, senha:`G.teams.map(t => t.m.join()).join('|')`};
(async () => {
  const b = await launch(), bad = [], errs = [];
  const um = async (m, mouse) => {
    const H = mouse ? await phone(b, {scheme: process.env.SCH || 'dark', ctx: {...devices['Desktop Chrome'], viewport:{width:1280, height:800}, isMobile:false, hasTouch:false}}) : await phone(b, {scheme: process.env.SCH || 'dark'});
    const T = mouse ? null : await H.context().newCDPSession(H), tag = m + (mouse ? ' mouse' : ''), no = (k, x = '') => bad.push(`${tag}: ${k} ${x}`);
    const ev = (type, pts) => T.send('Input.dispatchTouchEvent', {type, touchPoints: pts.map(([x, y, id]) => ({x, y, id: id || 0}))});
    await H.ev(`(S.g.dev = true, S.g.lab = {fx:'enc', p:${N}, n:2, ds:'card'}, save(), 1)`);
    const abre = async () => { await H.ev(`(labRun('${{con:'ok', stop:'advote', fluxo:'flflow', senha:'ssdraw'}[m]}'), 1)`); await wait(300); while (await H.ev('labBusy')) await wait(60);
      if (m === 'con') await H.ev(`(() => { const o = G.order; cxClearLater(); hostClear(cxT); const w = ['Avião','Aviãozinho','Jato','Pássaro','Nuvem','Helicóptero']; o.forEach((id, i) => { G.ans[id] = Array(10).fill(w[i % 6] + (i > 5 ? ' ' + i : '')); }); G.cur = null; G.groups = o.map((id, i) => ({id: ++G.gseq, t: G.ans[id][0], key: cxKey(G.ans[id][0]), who:[id], bad:false, ts: 1000 - i})); G.tick = 2000; G.ri = o.length; G.pend = true; gPush(); return 1; })()`);
      if (m === 'stop') await H.ev(`(G.links = {}, G.si = G.seq.findIndex(x => x.recap), gPush(), 1)`);
      if (m === 'fluxo'){ for (let i = 0; i < 100 && await H.ev('!!FLX.on'); i++) await wait(100); await H.ev('(flxEnd(true), 1)'); }
      if (m === 'senha') for (let i = 0; i < 200 && await H.ev(`G.draw.st === 'run'`); i++) await wait(100);
      await wait(700); await H.evaluate(() => document.querySelectorAll('#labBar').forEach(e => { e.style.display = 'none'; })); };
    const sig = () => H.ev(SIG[m]), box = async (s, fica) => { const r = await H.evaluate(([s, FICA]) => { const e = typeof s === 'string' ? document.querySelector(s) : null; if (!e) return null; const p = e.getBoundingClientRect(), sc = e.closest('.cxlist,.mb'), q = sc.getBoundingClientRect(); if (!FICA && (p.top < q.top + 60 || p.bottom > q.bottom - 60)) e.scrollIntoView({block:'center'}); const r = e.getBoundingClientRect(); return [r.left + Math.min(r.width - 12, 30), r.top + Math.min(r.height / 2, 24)]; }, [s, fica]); return r; };
    const livre = async k => { const r = await H.evaluate(() => ({g: document.querySelectorAll('.pg-gh:not(.pg-off)').length, d: document.body.classList.contains('pgdrag'), b: !!document.querySelector('#pgBar:not([hidden]):not(.bye-on)'), o: document.querySelectorAll('.pg-on,.pg-dst,.pg-over').length})); if (r.g || r.d || r.b || r.o || await H.ev('!!PG.d || !!PG.pick')) no('PRESO', k + ' ' + JSON.stringify(r)); };
    const toca = async ([x, y]) => { if (mouse) await H.mouse.click(x, y); else { await ev('touchStart', [[x, y]]); await wait(40); await ev('touchEnd', []); } await wait(160); };
    const leva = async (a, z, seg, n, ms, fim = true) => { if (mouse){ await H.mouse.move(...a); await H.mouse.down(); } else await ev('touchStart', [a]); await wait(seg); for (let i = 1; i <= n; i++){ const p = [a[0] + (z[0] - a[0]) * i / n, a[1] + (z[1] - a[1]) * i / n]; if (mouse) await H.mouse.move(...p); else await ev('touchMove', [p]); await wait(ms); } if (fim){ if (mouse) await H.mouse.up(); else await ev('touchEnd', []); await wait(450); } };
    // destino fora da vista: o dedo espera na borda até a lista trazer
    const espera = async () => { for (let i = 0; i < 60; i++){ const [x, y] = await alvo(D, 1), q = await H.evaluate(s => { const r = document.querySelector(s).closest('.cxlist,.mb').getBoundingClientRect(); return [r.top + 4, r.bottom - 4]; }, P), Y = Math.max(q[0], Math.min(q[1], y)); if (mouse) await H.mouse.move(x, Y); else await ev('touchMove', [[x, Y]]); await wait(50); const y2 = (await alvo(D, 1))[1]; if (Math.abs(y2 - Y) < 9) return; } };
    // peça e destino: a segunda peça vai para o primeiro destino
    const P = {con:'#cxList .cxg:nth-child(2)', stop:'.cfr-it[data-pgi]:nth-child(2)', fluxo:'.flx-gs .flx-g:nth-child(2)', senha:'.ss-tbox:nth-child(1) .ss-dv'}[m];
    const D = {con:'#cxList .cxg:nth-child(1)', stop:'.cfr-it[data-pgi]:nth-child(1)', fluxo:'.flx-gs .flx-g:nth-child(1)', senha:'.ss-tbox:nth-child(2)'}[m], alvo = async (s, fica) => { const p = await box(s + (m === 'stop' ? ' .cfr-w' : m === 'fluxo' ? ' .flx-gl' : ''), fica); return p; };
    const foto = n => process.env.FOTOS && H.shot(`pg-${m}${mouse ? '-pc' : ''}-${n}`);
    const desfaz = async (s0, k) => { const u = await H.$('#pgMsg:not([hidden]) [data-pgx="undo"]'); if (!u){ no('DESFAZ', k + ' sem botão'); return; } const r = await u.boundingBox(); await wait(100); await toca([r.x + r.width / 2, r.y + r.height / 2]); if (await sig() !== s0) no('DESFAZ', k); await wait(500); };
    await abre(); const s0 = await sig(), ph = () => H.ev(`G.phase + (G.si || 0) + (G.pi || 0) + G.round`), p0 = await ph();
    await foto('0');
    // toque e toque
    await toca(await alvo(P)); await wait(120); await foto('1');
    const fora = await H.evaluate(() => { const r = document.querySelector('#pgBar').getBoundingClientRect(), f = [...document.querySelectorAll('.mode .mf')].pop().getBoundingClientRect(); return document.querySelector('#pgBar').hidden || r.bottom > innerHeight + 1 || r.top > f.top + 1 || [...document.querySelectorAll('#pgBar .pg-bt')].some(e => { const q = e.getBoundingClientRect(); return q.right > innerWidth + 1 || q.left < 0 || e.scrollWidth > e.clientWidth + 1; }); }); if (fora) no('FORA');
    const az = await H.evaluate(() => [...document.querySelectorAll('.pg-it')].some(e => { const c = getComputedStyle(e); return c.webkitTapHighlightColor !== 'rgba(0, 0, 0, 0)' || c.userSelect !== 'none' || c.touchAction !== 'none'; })); if (az) no('AZUL');
    await toca(await alvo(D)); if (await sig() === s0) no('TOQUE');
    // o toque a mais no rodapé não avança
    const f = await H.evaluate(() => { const e = [...document.querySelectorAll('.mode .mf .nbtn')].pop(), r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); await toca(f); if (await ph() !== p0) no('PASSA');
    await wait(150); await foto('2'); await livre('toque'); await desfaz(s0, 'toque');
    // arrastes: de lado sem segurar, segurando, começando junto com a espera, bem devagar
    for (const [k, seg, n, ms] of [['solto', 0, 14, 16], ['segura', 420, 10, 20], ['junto', 170, 24, 12], ['longo', 900, 30, 30]]){ await alvo(D); const a = await alvo(P), z = await alvo(D, 1);
      // o começo de lado diz que é arraste, não rolagem
      if (mouse) await leva(a, z, seg, n, ms, false); else { await ev('touchStart', [a]); await wait(seg); await ev('touchMove', [[a[0] + 9, a[1]]]); await wait(16); for (let i = 1; i <= n; i++){ await ev('touchMove', [[a[0] + 9 + (z[0] - a[0] - 9) * i / n, a[1] + (z[1] - a[1]) * i / n]]); await wait(ms); } }
      await espera(); await wait(60); if (k === 'segura') await foto('3'); if (mouse) await H.mouse.up(); else await ev('touchEnd', []); await wait(450);
      if (await sig() === s0) no('ARRASTA', k); await livre(k); if (await sig() !== s0) await desfaz(s0, k); }
    // soltar fora de tudo, outro dedo no meio, gesto cancelado, janela sem foco: nada muda e nada fica preso
    if (!mouse){ let a = await alvo(P);
      await ev('touchStart', [a]); await wait(260); await ev('touchMove', [[a[0] + 30, a[1]]]); await ev('touchMove', [[200, 20]]); await wait(50); await ev('touchEnd', []); await wait(300); if (await sig() !== s0) no('PRESO', 'fora mudou'); await livre('fora');
      a = await alvo(P); await ev('touchStart', [a]); await wait(260); await ev('touchMove', [[a[0] + 30, a[1]]]); await ev('touchStart', [[a[0] + 30, a[1], 0], [60, 300, 1]]); await wait(60); await ev('touchEnd', []); await wait(350); await livre('dois dedos'); if (await sig() !== s0) no('PRESO', 'dois dedos mudou');
      a = await alvo(P); await ev('touchStart', [a]); await wait(260); await ev('touchMove', [[a[0] + 30, a[1]]]); await T.send('Input.dispatchTouchEvent', {type:'touchCancel', touchPoints:[]}); await wait(350); await livre('cancelado');
      a = await alvo(P); await ev('touchStart', [a]); await wait(260); await ev('touchMove', [[a[0] + 30, a[1]]]); await H.evaluate(() => dispatchEvent(new Event('blur'))); await wait(350); await livre('sem foco'); await ev('touchEnd', []); await wait(200);
      // a tela é redesenhada com a peça na mão
      await alvo(D); a = await alvo(P); const z = await alvo(D, 1); await ev('touchStart', [a]); await wait(260); await ev('touchMove', [[a[0] + 12, a[1]]]); await H.ev(`(gPush(), renderMode(), 1)`); await wait(60); for (let i = 1; i <= 8; i++){ await ev('touchMove', [[a[0] + (z[0] - a[0]) * i / 8, a[1] + (z[1] - a[1]) * i / 8]]); await wait(20); } await espera(); await ev('touchEnd', []); await wait(450); if (await sig() === s0) no('ARRASTA', 'com redesenho'); else await desfaz(s0, 'redesenho'); await livre('redesenho');
      // dedo rápido na vertical rola
      const cab = await H.evaluate(P => { const s = document.querySelector(P).closest('.cxlist,.mb'); s.scrollTop = 0; return s.scrollHeight - s.clientHeight; }, P); if (cab > 60){ a = await alvo(P); await H.evaluate(P => { document.querySelector(P).closest('.cxlist,.mb').scrollTop = 0; }, P); a = await alvo(P); const t0 = await H.evaluate(P => document.querySelector(P).closest('.cxlist,.mb').scrollTop, P); await leva(a, [a[0], a[1] - 90], 0, 6, 14); const t1 = await H.evaluate(P => document.querySelector(P).closest('.cxlist,.mb').scrollTop, P); if (t1 <= t0 + 30) no('ROLA', t0 + '>' + t1); await livre('rolagem'); } await H.evaluate(P => { document.querySelector(P).closest('.cxlist,.mb').scrollTop = 0; }, P); await wait(500);
    }
    // separar uma pessoa de um grupo
    if (m !== 'senha'){ await toca(await alvo(P)); await toca(await alvo(D)); await wait(700); const s1 = await sig(); if (s1 === s0) no('SEPARA', 'não juntou');
      if (m === 'con'){ await toca(await alvo('#cxList .cxg:nth-child(1)')); await wait(200); await foto('4'); await toca(await box('#cxList .pg-p:nth-child(2)')); } else if (m === 'stop'){ await wait(4600); await toca(await alvo('.cfr-it[data-pgi]:nth-child(2)')); } else await toca(await box('.flx-gs .flx-g:nth-child(1) .flx-p:last-child .mav'));
      await wait(150); await foto('5'); const q = await H.$('#pgBar:not([hidden]) [data-pgx="sep"]'); if (!q) no('SEPARA', 'sem botão'); else { const r = await q.boundingBox(); await toca([r.x + r.width / 2, r.y + r.height / 2]); if (await sig() === s1) no('SEPARA'); await foto('6'); await livre('separar'); await desfaz(s1, 'separar'); } }
    errs.push(...H.errs); console.log(tag, 'feito'); await H.context().close();
  };
  const L = ['con', 'stop', 'fluxo', 'senha'].filter(m => WHICH === 'all' || m === WHICH); await Promise.all(L.map(async m => { for (const x of [0, 1]) try{ await um(m, x); }catch(e){ bad.push(m + ' QUEBROU ' + e.stack.slice(0, 700)); } }));
  console.log('com problema:', JSON.stringify(bad)); console.log('errs', JSON.stringify(errs)); await b.close(); process.exit(bad.length || errs.length ? 1 : 0);
})();
