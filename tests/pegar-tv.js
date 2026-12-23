// Pegar e soltar visto de fora: o anfitrião junta, separa e move; o celular de um convidado e o Telão têm que mostrar as pessoas deslizando.
// Uso: node tests/pegar-tv.js [con|stop|fluxo|senha|all]   (N=6; quadros pgtv-<jogo>-<convidado|tv>-*.png)
// Falha com: FASE (não chegou à mesma tela), VOA (ninguém desliza), PRESO (cópia que fica), SUMIU (avatar escondido no fim), LUGAR (não ficou igual ao
// anfitrião), AVISO (o Telão não diz o que mudou ou o aviso não sai).
const { launch, phone, wait, URL } = require('./lib');
const WHICH = process.argv[2] || 'all', N = +process.env.N || 6;
(async () => {
  const b = await launch(), bad = [], errs = [];
  await Promise.all(['con', 'stop', 'fluxo', 'senha'].filter(m => WHICH === 'all' || m === WHICH).map(async m => { try{
    const no = (k, x = '') => bad.push(`${m}: ${k} ${x}`), H = await phone(b), C = await phone(b), T = await phone(b, {hash:'#telao', scheme:'', ctx:{viewport:{width:1280, height:720}, isMobile:false, hasTouch:false}});
    await H.ev(`(S.g.dev = true, S.g.lab = {fx:'enc', p:${N}, n:2, ds:'card'}, save(), labRun('${{con:'ok', stop:'advote', fluxo:'flflow', senha:'ssdraw'}[m]}'), 1)`);
    await wait(300); while (await H.ev('labBusy')) await wait(60);
    const id = await H.ev(`G.mode === 'senha' ? G.pl[1] : NET.roster[1].id`);
    await H.ev(`(NET.code = '4821', window.__q = {c:[], t:[]}, ['c', 't'].forEach(k => NET.peers.set('p' + k, {open:true, st:'idle', card:null, close(){}, send(o){ window.__q[k].push(JSON.stringify(o)); }})), hostMsg(NET.peers.get('pt'), {k:'hello', p:{id:'tvX', name:'Telão', tv:true}}), 1)`);
    await T.ev(`(TV.pair && (() => { const P = TV.pair; TV.pair = null; if (TVC.R) TVC.R.unsub('p/' + P.code); })(), NET.role = 'guest', NET.host = {open:true, send(){}}, NET.code = '4821', NET.rules = {rev:'together', rvl:'count'}, 1)`);
    await C.ev(`(NET.role = 'guest', NET.host = {open:true, send(){}}, NET.code = '4821', NET.rules = {rev:'together', rvl:'count'}, 1)`);
    let run = true; const pump = (async () => { while (run){ const q = await H.ev(`(() => { const q = window.__q; window.__q = {c:[], t:[]}; ['c', 't'].forEach(k => { const p = NET.peers.get('p' + k); if (p){ p.seen = Date.now(); p.open = true; } }); return q; })()`); for (const [k, p] of [['c', C], ['t', T]]) if (q[k].length) await p.ev(`(${JSON.stringify(q[k])}.forEach(x => guestMsg(JSON.parse(x))), 1)`); await wait(25); } })();
    if (m === 'con') await H.ev(`(() => { const o = G.order; cxClearLater(); hostClear(cxT); const w = ['Avião','Aviãozinho','Jato','Pássaro','Nuvem','Helicóptero']; o.forEach((id, i) => { G.ans[id] = Array(10).fill(w[i % 6] + (i > 5 ? ' ' + i : '')); }); G.cur = null; G.groups = o.map((id, i) => ({id: ++G.gseq, t: G.ans[id][0], key: cxKey(G.ans[id][0]), who:[id], bad:false, ts: 1000 - i})); G.tick = 2000; G.ri = o.length; G.pend = true; return 1; })()`);
    if (m === 'stop') await H.ev(`(G.links = {}, G.si = G.seq.findIndex(x => x.recap), 1)`);
    if (m === 'senha') for (let i = 0; i < 200 && await H.ev(`G.draw.st === 'run'`); i++) await wait(100);
    if (m === 'fluxo') for (let i = 0; i < 100 && await H.ev('!!FLX.on'); i++) await wait(100);
    await H.ev('(gPush(), 1)'); await wait(3500); for (const p of [C, T]) await p.ev('(FLX.on && flxEnd(true), 1)'); await wait(600);
    for (const [n, p] of [['convidado', C], ['tv', T]]){ if (await p.ev('G && G.phase') !== await H.ev('G.phase')) no('FASE', n); await p.shot(`pgtv-${m}-${n}-0`); }
    const K = {con:['g:', `(() => { const g = G.groups; return ['g:' + g[1].id, String(g[0].id)]; })()`], stop:['', `(() => { const r = [...modeEl.querySelectorAll('.cfr-it[data-pgi]')]; return [r[1].dataset.pgi, r[0].dataset.pgt]; })()`], fluxo:['', `['g:1', '0']`], senha:['', `['s:' + G.teams[0].m[0], '1']`]}[m][1];
    const olha = p => p.evaluate(() => { window.__f = 0; const t0 = performance.now(), f = () => { window.__f = Math.max(window.__f, document.querySelectorAll('.pg-fly,.flx-ov *,.flx-fly').length + [...document.querySelectorAll('.ss-dv')].filter(e => e.getAnimations().length).length); if (performance.now() - t0 < 6000) requestAnimationFrame(f); }; f(); });
    // o aviso fica 4,5 s no Telão: quem marca quando ele entrou e saiu é a própria TV, não a hora em que o teste chega para olhar (com a máquina
    // ocupada as fotos demoram mais que o aviso)
    await T.evaluate(() => { window.__av = {}; const f = () => { const t = document.querySelector('#tvTitle span'), m = t ? t.textContent.trim().toLowerCase() : '', now = Date.now(); if (m) (__av[m] || (__av[m] = {de: now})).ate = now; }; f(); new MutationObserver(f).observe(document.querySelector('#tvTitle'), {childList:true, subtree:true, characterData:true}); setInterval(f, 50); });
    const passo = async (k, js) => { await T.evaluate(() => { for (const k in __av) delete __av[k]; }); await Promise.all([olha(C), olha(T)]); await H.ev(js); await wait(330); await C.shot(`pgtv-${m}-convidado-${k}`); await T.shot(`pgtv-${m}-tv-${k}`); await wait(2300);
      for (const [n, p] of [['convidado', C], ['tv', T]]){ if (!await p.evaluate(() => window.__f) && !(m === 'stop')) no('VOA', n + ' ' + k); if (await p.evaluate(() => document.querySelectorAll('.pg-fly').length)) no('PRESO', n + ' ' + k); if (await p.evaluate(() => [...document.querySelectorAll('[data-pgp],[data-fm] > .tv-av,[data-dv] > .mav')].some(e => e.style.opacity === '0'))) no('SUMIU', n + ' ' + k); await p.shot(`pgtv-${m}-${n}-${k}-fim`); }
      if (m === 'senha') for (const [n, p] of [['convidado', C], ['tv', T]]){ const f = () => [...document.querySelectorAll('.ss-tbox')].map(t => [...t.querySelectorAll('[data-dv]')].map(e => e.dataset.dv).sort().join()).join('|'); if (await p.evaluate(f) !== await H.evaluate(f)) no('LUGAR', n + ' ' + k); }
      const msg = await H.ev('G.pgm && G.pgm.m'), at = await H.ev('G.pgm && G.pgm.at'); if (!msg) return;
      const vi = () => T.evaluate(m => ({...(__av[m] || {}), na: document.querySelector('#tvTitle span').textContent.trim().toLowerCase() === m}), msg.toLowerCase());
      let a = await vi(); for (let i = 0; i < 100 && (!a.de || a.na); i++){ await wait(100); a = await vi(); }
      if (!a.de) no('AVISO', k + ' não aparece: ' + msg); else if (a.na) no('AVISO', k + ' não sai');
      else if (process.env.LOG) console.log(`${m} ${k}: entrou ${a.de - at} ms depois do gesto, ficou ${a.ate - a.de} ms`); };
    // o Desfazer vale por 9 s de verdade; aqui ele espera o teste, que com a máquina ocupada passa disso (o prazo não é assunto deste teste)
    await passo('junta', `(() => { const [k, to] = ${K}; pgTake(k); pgDrop(to); if (PG.un){ clearTimeout(PG.unT); PG.un.end += 120000; } return 1; })()`);
    await passo('desfaz', `(document.querySelector('#pgMsg [data-pgx="undo"]').click(), 1)`);
    run = false; await pump; errs.push(...H.errs, ...C.errs, ...T.errs);
  }catch(e){ bad.push(m + ' QUEBROU ' + e.stack.slice(0, 500)); } }));
  console.log('com problema:', JSON.stringify(bad)); console.log('errs', JSON.stringify(errs)); await b.close(); process.exit(bad.length || errs.length ? 1 : 0);
})();
