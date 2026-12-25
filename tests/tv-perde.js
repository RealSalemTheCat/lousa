// Telão com a rede ruim: celular e TV ligados pela ponte de verdade (quadros numerados e cifrados), com os servidores trocados por um fio que perde,
// atrasa e embaralha. No fim da votação, a mesa vota antes do tempo e o aviso se perde de um jeito em cada caso:
//   parar = some o quadro que para o relógio; depois = ele chega 3 s atrasado; fase = some o quadro da revelação; ruim = perda ao acaso o tempo todo;
//   lento = tudo chega 5 s depois; hora = o relógio do computador está 9 s adiantado e a resposta que o acertaria nunca chega
// Falha com RELOGIO (segundos finais ou FIM por cima da revelação), DEMORA (a TV levou mais de 3,5 s para trocar de fase), PARADA (a revelação
// chegou e ninguém se mexeu), VOLTA (a TV voltou a uma fase que já passou), SEMFX (a revelação foi tratada como passada, sem efeitos), HORA (medida ruim estragou o relógio) e ERRO.
// Uso: node tests/tv-perde.js [impostor|cara] [parar,depois,fase,ruim,lento,hora]   (V=1 mostra o passo a passo)
const { launch, phone, URL, wait } = require('./lib');
const JOGO = process.argv[2] || 'impostor', CASOS = (process.argv[3] || 'parar,depois,fase,ruim,lento,hora').split(',');
(async () => {
  const b = await launch(), bad = [];
  await Promise.all(CASOS.map(async caso => {
    const H = await phone(b), T = await (await b.newContext({ viewport: { width: 1366, height: 650 } })).newPage(), fail = (k, x) => bad.push(`${caso}: ${k} ${x}`);
    T.errs = []; T.on('pageerror', e => T.errs.push(e.message)); if (caso === 'hora') await T.addInitScript(() => { const n = Date.now; Date.now = () => n() + 9000; }); await T.goto(URL + '#telao'); await wait(1200); T.ev = x => T.evaluate(x => window.__ev(x), x);
    const fio = `{sub(){}, unsub(){}, kick(){}, close(){}, ok: () => true, pub(t, d){ window.__o.push([t, Array.from(d)]); return true; }}`;
    await H.ev('simStart(5)'); await wait(2600);
    await H.ev(`(window.__o = [], NET.code = '4821', TVR.id = 'salateste', TVR.key = 'chave', TVR.R = ${fio}, relayKey('chave').then(k => { TVR.k = k; }))`);
    await T.ev(`(window.__o = [], window.__tr = 0, addEventListener('transitionrun', () => window.__tr++, true), TVC.R = ${fio}, tvRelayJoin({r: 'salateste', key: 'chave', code: '4821', name: 'Ana'}), 1)`);
    // perto = o quadro que sai agora é o do momento que interessa
    await T.ev(`(window.__old = 0, ImStage.prototype.sync = (f => function(){ const k = this.key; f.call(this); if (this.key !== k && G.phase === 'reveal' && this.old) window.__old++; })(ImStage.prototype.sync), 1)`);
    let run = true, arm = false, hit = 0; const lat = caso === 'lento' ? 5000 : 500, rnd = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(77);
    const go = (p, fn, f, ms) => setTimeout(() => p.evaluate(([fn, t, d]) => window.__ev(`${fn}(${JSON.stringify(t)}, new Uint8Array([${d}]))`) && 0, [fn, f[0], f[1].join()]).catch(() => {}), ms);
    const pump = (async () => { while (run){ try{
      for (const f of await T.ev('(() => { const o = window.__o; window.__o = []; return o; })()')) go(H, 'tvRelayIn', f, lat);
      const [o, ph, tm] = await H.ev(`(() => { const o = window.__o; window.__o = []; return [o, G && G.phase, TM.run]; })()`);
      for (const f of o){
        let ms = lat;
        if (caso === 'ruim'){ if (arm && rnd() < .3) continue; ms += rnd() * 900; }
        else if (!/lento|hora/.test(caso) && arm && !hit && (caso === 'fase' ? ph === 'reveal' : ph === 'vote' && !tm || ph === 'reveal')){ hit = 1; if (caso !== 'depois') continue; ms += 3000; }
        go(T, 'tvcIn', f, ms); }
    }catch(e){} await wait(30); } })();
    if (caso === 'hora') await T.ev('(clockSample = () => {}, 1)'); await wait(caso === 'lento' ? 14000 : 3500); if (!await T.ev(`NET.role === 'guest' && NET.offOk`)) fail('ERRO', 'a TV não entrou pela ponte');
    await H.ev(`(startMode('${JOGO}'), 1)`); await wait(1800); await H.ev(`(Object.assign(G.cfg, {vtime: 20, rounds: 2}), act({t: 'start'}), 1)`);
    const t0 = Date.now(); let tH = 0, tT = 0, sobra = 0, tr = 0, volta = 0, velho = 0, fechou = false;
    while (Date.now() - t0 < 60000 && !(tH && Date.now() - tH > (caso === 'lento' ? 11000 : 7500))){
      const h = await H.ev(`(() => { const p = G.phase, m = myId(); if (p === 'card' && !G.seen.includes(m)) act({t: 'seen', d: G.spin}); if (p === 'clue' || p === 'decide') act({t: 'govote'}); return [p, TM.run ? tmLeft() : -1]; })()`);
      if (h[0] === 'vote' && h[1] > 0 && h[1] < 16500 && !arm) arm = true;
      if (h[0] === 'vote' && h[1] > 0 && h[1] < 5200 && !fechou){ fechou = true; await H.ev(`(${JOGO === 'cara' ? 'caAct' : 'imAct'}(myId(), {t: 'close'}, true), 1)`); }
      if (h[0] === 'reveal' && !tH) tH = Date.now(); if (h[0] !== 'vote' && h[0] !== 'reveal' && tH && caso !== 'lento') break;
      const s = await T.ev(`(() => { const q = TPC.state, n = window.__tr; window.__tr = 0; return {p: G && G.phase, fin: q.fin, rim: q.rim, old: window.__old, tm: TM.run, n}; })()`);
      if (process.env.V) console.log(caso, ((Date.now() - t0) / 1000).toFixed(1), h.join(' '), JSON.stringify(s));
      if (s.p === 'reveal' && !tT) tT = Date.now(); if (tT){ tr += s.n; if (s.p === 'reveal' && s.old) velho = s.old; if (s.p === 'vote' && h[0] !== 'vote') volta++; if (s.p === 'reveal' && (s.fin || s.rim && s.tm)) sobra++; } await wait(120);
    }
    if (!tH) fail('ERRO', 'a partida não chegou à revelação'); else if (!tT) fail('DEMORA', 'a revelação nunca chegou à TV');
    else { const d = tT - tH; if (d > (caso === 'lento' ? 8500 : 3500)) fail('DEMORA', d + ' ms'); if (sobra > 1) fail('RELOGIO', sobra + ' quadros'); if (velho && /lento|hora/.test(caso)) fail('SEMFX', 'a cena nasceu atrasada'); if (tr < 5) fail('PARADA', tr + ' transições'); if (volta) fail('VOLTA', volta + ' quadros'); console.log(`${caso}: troca em ${d} ms, ${tr} transições, relógio em cima ${sobra}`); }
    if (caso === CASOS[0]){ // medida ruim um minuto depois não vale; relógio que mudou de verdade vale
      const r = await T.ev(`(() => { const o = NET.off, n = Date.now(); NET.rtt = 400; NET.off = 0; NET.offAt = n - 90000; clockSample({t: n - 4000, h: n - 200}); const a = NET.off; clockSample({t: n - 500, h: n + 30000}); const c = NET.off; NET.off = o; return [a, c]; })()`);
      if (Math.abs(r[0]) > 50) fail('HORA', 'medida ruim mudou o relógio em ' + r[0] + ' ms'); if (Math.abs(r[1] - 30250) > 300) fail('HORA', 'o relógio mudou e a TV não acompanhou: ' + r[1]); }
    run = false; await pump; if (H.errs.length || T.errs.length) fail('ERRO', JSON.stringify([H.errs, T.errs])); await H.context().close(); await T.context().close();
  }));
  console.log('com problema:', JSON.stringify(bad, null, 1)); await b.close(); process.exit(bad.length ? 1 : 0);
})();
