// Todo tempo correndo aparece no relógio do app (tp-), no celular e no Telão, em todas as fases de todos os jogos.
// Falha com AUSENTE (há prazo e nenhum relógio na tela), ANTIGO (tempo escrito fora do tp-), DIFERE (o número não é o que falta),
// SOBRE (o relógio encosta em carta, texto ou botão) e FORA (sai da tela).
// Fase nova com prazo: uma linha em FASES. Uso: node tests/relogios.js [stop,con,…]   (CEL=360x560 SCH=light ESTILO=contorno TV=800x1280; quadros tests/out/rel-*.png)
const { launch } = require('./lib'), { abrir } = require('./telas'), bad = [], errs = [], E = process.env;
const [W, H] = (E.CEL || '412x839').split('x').map(Number), [TW, TH] = (E.TV || '1845x955').split('x').map(Number);
const TM = 'TM.run ? tmLeft() : 0', modo = (m, cfg) => `(startMode('${m}'), Object.assign(G.cfg, ${cfg}), 1)`, lab = k => `(L => { L.p = 6; })(LAB()), labRun('${k}'), 1`;
// cada fase: nome, passos ([código, espera em ms]) e a conta do que falta
const FASES = {
  livre: [['lousa', [[`(startTimer(60000), 1)`, 1500]], TM]],
  stop: [['escrita', [[modo('stop', `{time:90, ncat:5}`), 600], [`(act({t:'start'}), 1)`, 9000], [`(act({t:'go'}), 1)`, 1800]], TM],
    ['voto', [[`(labStop(), Object.assign(G.cfg, {review:'player', vtime:20}), G.phase = 'review', G.seq = voteSeq(), gPush(), 1)`, 2500]], `G.vtE.end - Date.now()`]],
  fluxo: [['escrita', [[`(S.g.revMode = 'timer', startMode('fluxo'), 1)`, 900], [`(act({t:'start'}), 1)`, 3000], [`(startTimer(60000), 1)`, 1500]], TM]],
  con: [['escrita', [[modo('con', `{time:90, vote:'contest', rev:'tap'}`), 600], [`(act({t:'start'}), 1)`, 5500], [`(act({t:'go'}), 1)`, 1800]], TM],
    ['contesta', [[`(gAll().forEach((id, i) => { G.ans[id] = Array(10).fill('Balão ' + i); }), MV.cxa = G.ans[myId()], cxCollect(), 1)`, 4500],
      [`(() => { hostClear(cxT); const o = gAll(); Object.assign(G, {ord: o.slice(), pend: false, groups: [], ri: 1}); G.cur = {id: o[1], t:'Batata frita com cheddar', key:'x', st:'vote', yes: [], no: [], dl: Date.now() + 5000, at: Date.now(), n: ++G.curN}; gPush(); return 1; })()`, 1400]], `G.cur.dl - Date.now()`]],
  rabisco: [['desenho', [[modo('rabisco', `{src:'app', pick:'dice', dt:60, gt:30}`), 400], [`(act({t:'start'}), 1)`, 900], [`(gAll().forEach(id => rsAct(id, {t:'dealOk', w:'Tartaruga'}, id === myId())), gPush(), 1)`, 2500]], TM],
    ['palpite', [[`(gAll().forEach(id => { if (!G.done[id]) rsAct(id, {t:'rsDraw', d: rsScribble()}, false); }), gPush(), 1)`, 2500]], TM]],
  impostor: [['voto', [[`(startMode('impostor'), 1)`, 1500, 1], [lab('imvote'), 3500]], TM], ['ultima', [[lab('imlast'), 3500]], TM], ['escrita', [[lab('imwrite'), 1500], [`(G.cfg.ctime = 60, imLap(3), 1)`, 2500]], TM]],
  traco: [['escolha', [[`(startMode('traco'), 1)`, 1500, 1], [lab('tcvez'), 3500]], TM], ['desenho', [[lab('tcquase'), 4500]], TM]],
  cara: [['voto', [[`(startMode('cara'), 1)`, 1500, 1], [lab('caask'), 4700]], TM]],
  senha: [['saco', [[`(startMode('senha'), 1)`, 1500, 1], [`(Object.assign(G.cfg, {src:['app', 'bag'], bagN:2, bagEnd:'t', bagT:90}), gPush(), act({t:'ssStart'}), 1)`, 2500]], `G.bagTEnd - Date.now()`],
    ...['ssnt', 'sstv', 'sslr'].map(k => [k, [[lab(k), 7500]], `ssTEnd(G.tn, ssView(G.tn, G.tn.log)) - Date.now()`]),
    ['adivinha', [[lab('ssnt'), 1500], [`(Object.assign(G.tn, {dev: gAll()[2], cd: gAll()[3], g: [myId()], st:'go', c0: Date.now() - 5000, t0: Date.now() - 1150}), G.phase = 'play', gPush(), 1)`, 1500]], `ssTEnd(G.tn, ssView(G.tn, G.tn.log)) - Date.now()`]],
};
const olha = tv => {
  const vis = e => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < innerHeight && !e.closest('.tv-gone,.out') && e.checkVisibility({checkOpacity: true, checkVisibilityCSS: true}); };
  const N = [...document.querySelectorAll('.tp-ps,.tp-n')].filter(vis), lido = N.map(e => e.classList.contains('tp-n') ? [...e.children].map(c => c.lastChild.textContent).join('') : [...e.children].filter(c => getComputedStyle(c).display !== 'none').map(c => c.classList.contains('tp-co') ? ':' : (c.querySelector(':scope > .tp-f') || c).textContent).join(''));
  const velho = [...document.querySelectorAll('body *')].filter(e => !e.closest('[class*="tp-"]') && [...e.childNodes].some(n => n.nodeType === 3 && /^\s*\d{1,2}:\d\d\s*$/.test(n.data)) && vis(e)).map(e => `${e.className} "${e.textContent.trim()}"`);
  const sobre = [], fora = [];
  for (const e of N){ const a = e.getBoundingClientRect(); if (a.left < 0 || a.top < 0 || a.right > innerWidth || a.bottom > innerHeight) fora.push(e.className);
    const cruza = (r, x) => { if (Math.min(a.right, r.right) - Math.max(a.left, r.left) > 1 && Math.min(a.bottom, r.bottom) - Math.max(a.top, r.top) > 1) sobre.push(x); };
    // no Telão do Junta 5 o relógio mora dentro da carta: lá o que não pode ser coberto é a resposta
    if (tv || e.closest('.mode,#ssPlay')) for (const o of (tv ? document : modeEl0()).querySelectorAll((tv ? '.tvcx-fi' : '.cxfront') + ',.vtc,.ss-card,button,input')) if (vis(o)) cruza(o.getBoundingClientRect(), o.className);
    const w = document.createTreeWalker(tv ? document.body : modeEl0(), NodeFilter.SHOW_TEXT), rg = document.createRange();
    for (let n; (n = w.nextNode());) if (n.data.trim() && !n.parentElement.closest('[class*="tp-"]') && vis(n.parentElement)){ rg.selectNodeContents(n); for (const r of rg.getClientRects()) cruza(r, '"' + n.data.trim().slice(0, 20) + '"'); } }
  function modeEl0(){ return document.querySelector('#ssPlay') || document.querySelector('.mode:not([hidden])') || document.createElement('i'); }
  return {lido, velho, sobre: [...new Set(sobre)], fora};
};
(async () => {
  const b = await launch(), quais = (process.argv[2] || Object.keys(FASES).join()).split(',');
  const um = async m => {
    const S = await abrir(b, {w: W, h: H, scheme: E.SCH || 'dark', tv: {w: TW, h: TH}}); S.cb = async () => {}; await S.room(5); await S.quiet();
    if (E.ESTILO) await S.ev(`(S.g.tSet = '${E.ESTILO}', pushRoster(), 1)`);
    for (const [nome, passos, conta] of FASES[m]){ const id = `${m}-${nome}`;
      for (const [x, ms, banco] of passos){ await S.ev(x); if (banco) for (let i = 0; i < 160 && !await S.ev('typeof SSB !== "undefined" && !!SSB'); i++) await new Promise(r => setTimeout(r, 50)); await S.step(ms); }
      if (nome === 'ssnt'){ await S.H.setViewportSize({width: H, height: W}); await S.step(5400); }   // a carta na testa é de lado: a contagem só começa com ela deitada
      const falta = Math.ceil(await S.ev(conta) / 1000);
      for (const [p, n] of [[S.H, 'cel'], [S.T, 'tv']]){ await p.screenshot({path: `${__dirname}/out/rel-${id}-${n}.png`}); const r = await p.evaluate(olha, n === 'tv'), q = `${id} ${n}`;
        if (falta <= 0) bad.push(`PASSOU ${q}: o prazo acabou antes da foto`); else if (!r.lido.length) bad.push(`AUSENTE ${q}`);
        for (const t of r.lido){ const [s, mi] = t.split(':').reverse().map(Number), v = s + 60 * (mi || 0); if (Math.abs(v - falta) > 1) bad.push(`DIFERE ${q}: mostra ${t}, faltam ${falta} s`); }
        r.velho.forEach(x => bad.push(`ANTIGO ${q}: ${x}`)); r.sobre.forEach(x => bad.push(`SOBRE ${q}: ${x}`)); r.fora.forEach(x => bad.push(`FORA ${q}: ${x}`)); }
      if (nome === 'ssnt'){ await S.H.setViewportSize({width: W, height: H}); await S.step(600); }
      console.log(id, falta + ' s'); }
    errs.push(...S.errs); await S.close();
  };
  const fila = quais.slice(); await Promise.all([0, 1, 2].map(async () => { for (let m; (m = fila.shift());) await um(m).catch(e => bad.push(`ERRO ${m}: ${e.message.slice(0, 200)}`)); }));
  bad.forEach(x => console.log(x)); console.log(bad.length ? 'FALHOU' : 'ok', 'errs', JSON.stringify(errs)); await b.close(); process.exit(bad.length || errs.length ? 1 : 0);
})().catch(e => { console.log('FALHA', e.message); process.exit(1); });
