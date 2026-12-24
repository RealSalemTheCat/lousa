// A final das partidas (final.js) e o placar lacrado da última rodada, no celular do anfitrião e no Telão.
// Uso: node tests/final.js [lacre|final|toques|all]   (N=6 mesa, JOGO=stop, SCH=light, CEL=360x640, TV=1280x720, NIVEL=0..2, FOTOS=1 grava fin-*.png)
// Falha com: AVISO (a mesa não foi avisada da última rodada), TOTAL (o total aparece com o placar lacrado), BOTAO (sem "Ir para a final"),
// ABRE (a final não abre), CAIXA (sobra espaço vazio ou a final sai do lugar), RESERVA (sem o arquivo, o fim simples não aparece), TELAO (a TV não abre junto), PULO (não chega ao pódio),
// CORTA (nome, botão ou linha fora da tela), RESUMO, MINIMIZA, CORRIGE (ponto corrigido depois do fim não entra), SOBRA e ERRO.
const { launch, phone, wait, URL } = require('./lib');
const WHICH = process.argv[2] || 'all', N = +process.env.N || 6, SCH = process.env.SCH || 'dark', FOTOS = !!process.env.FOTOS, NIV = process.env.NIVEL;
const FIM = {stop:'stopend', fluxo:'flend', con:'end', rabisco:'rsend', senha:'ssend', impostor:'imend'}, SOMA = {stop:'adsum', con:'sum', rabisco:'rssum', senha:'ssseal', impostor:'imseal'};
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
    for (const p of [H, T]) await p.ev('(PF.sh.pause(), 1)');
    for (const [k, x] of [['a', '-2.2'], ['b', '-0.7'], ['c', '1.5'], ['d', 'T.T0 + 1.6'], ['e', 'T.Td + 2'], ['f', 'T.Tc + 2.6'], ['g', 'T.Tp + 5']]) for (const [q, p] of [['', H], ['tv-', T]]){ await p.ev(`(() => { const s = PF.sh, T = s.T; s.draw(${x}); return 1; })()`); await shot(`${m}-${q}${k}`, p);
      const mede = () => p.evaluate(() => { const o = [], R = document.querySelector('.pf').getBoundingClientRect(); document.querySelectorAll('.pf .pf-tiw,.pf .pf-bl,.pf .pf-hr,.pf .pf-hq,.pf .pf-sub,.pf .pf-f button,.pf .pf-rwn,.pf .pf-hx2,.pf .pf-trn,.pf .pf-hnt').forEach(e => { let v = 1; for (let q = e; q && q !== document.body; q = q.parentElement){ const c = getComputedStyle(q); if (c.visibility === 'hidden' || c.display === 'none') return; v *= +c.opacity; } if (v < .6) return;
        const r = e.getBoundingClientRect(); if (r.width && (r.left < R.left - 1 || r.right > R.right + 1)) o.push(e.className + ' ' + e.textContent.slice(0, 20)); if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') o.push('dentro de ' + e.className + ' ' + e.textContent.slice(0, 20)); }); return o; });
      let f = await mede(); if (f.length){ await p.waitForTimeout(900); f = await mede(); }   // o cartão pode estar entrando de lado
      if (f.length) no('CORTA', `${m} ${q}${k}: ${[...new Set(f)].slice(0, 4).join(' · ')}`); }
  }
  if (WHICH === 'all' || WHICH === 'toques'){
    console.log('toques'); await cena('end'); if (!await till('PF.sh && PF.sh.S', 12000)) no('ABRE', 'toques');
    await H.ev('(PF.sh.skip(), 1)'); if (!await till('PF.sh.t > PF.sh.T.Tp + 2.5', 25000)) no('PULO', '');
    const t0 = await H.ev('PF.sh.t0'), aba = await H.$('.pf [data-pft="1"]'); if (aba) await aba.click(); await wait(500); await shot('classif');
    await H.click('.pf .pf-rw >> nth=1'); await wait(700); await shot('resumo'); if (!await H.ev('win === "pv" && document.body.classList.contains("settings")')) no('RESUMO', 'não abriu'); if (!await H.evaluate(() => { const r = document.querySelector('#sheet').getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, Math.min(innerHeight - 40, r.top + r.height * .6)); return !e.closest('.pf'); })) no('RESUMO', 'por baixo da final');
    await H.ev('(sheetBack(), 1)'); await wait(700); if (!await H.ev(`PF.sh && !PF.el.hidden && PF.sh.t0 === ${t0} && (PF.sh.tv || PF.sh.tb === 1)`)) no('RESUMO', 'não voltou para a mesma tela');
    const q = await H.ev('PF.sh.D.rows[1].id'); await H.ev(`(G.totals['${q}'] += 90, gPush(), 1)`); await wait(900); if (await H.ev('PF.sh.D.rows[0].id') !== q) no('CORRIGE', ''); await shot('corrige');
    await H.click('.pf [data-pff="min"]'); await wait(500); if (!await H.ev('PF.el.hidden && !document.body.classList.contains("pfon")')) no('MINIMIZA', 'não saiu'); await H.click('.mpill'); await wait(600); if (!await H.ev('!PF.el.hidden && PF.sh.raf')) no('MINIMIZA', 'não voltou');
    await H.click('.pf .pf-f .nbtn.pri'); await wait(700); if (await H.ev('G.phase') !== 'setup') no('SOBRA', 'Nova partida não começou'); for (const [k, p] of [['celular', H], ['TV', T]]) if (await p.$('.pf,.pf-cp') || await p.evaluate(() => document.body.classList.contains('pfon'))) no('SOBRA', k);
    // sem o arquivo da final: o fim simples aparece e anima
    await H.ev(`(PF.js = Promise.reject(new Error('teste')), PF.js.catch(() => {}), 1)`); await cena('end'); await wait(1200); if (!await H.ev(`!PF.el && !document.querySelector('.pf-cp') && !!document.querySelector('.mode .cer')`)) no('RESERVA', ''); await shot('reserva');
  }
  pump = 0; await fio; H.errs.forEach(e => no('ERRO', e)); console.log(bad.length ? 'FALHOU ' + bad.length : 'ok'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
