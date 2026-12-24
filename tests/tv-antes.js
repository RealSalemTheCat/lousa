// O Telão não pode contar antes do celular: abre cada cena do laboratório com um convidado e um Telão ligados ao anfitrião e anota, nos dois,
// quando cada linha do placar chega ao número final, quando a ordem muda e quando cada lugar do pódio aparece. Falha se a TV passa mais de TOL ms à frente.
// Também mostra (sem falhar) os textos que surgem antes na TV: é pista, não prova, porque número e nome se repetem em lugares diferentes.
// Uso: node tests/tv-antes.js [stop|fluxo|con|rabisco|senha|all]   (CENA=adsum,adok · N=6 · TOL=450 · TUDO=1 mostra também o que a TV mostra depois)
const { launch, phone, wait } = require('./lib');
const WHICH = process.argv[2] || 'all', N = +process.env.N || 6, TOL = +process.env.TOL || 450;
// anota a primeira vez que cada texto fica visível (opacidade de toda a cadeia, dentro da tela), por momento do jogo
const OLHO = () => {
  window.__t = {}; let st = new Map();
  const vis = e => { let o = 1; for (let p = e; p && p.nodeType === 1; p = p.parentElement){ const c = st.get(p) || getComputedStyle(p); st.set(p, c); if (c.visibility === 'hidden' || c.display === 'none') return 0; o *= +c.opacity; if (o < .35) return 0; } return o; };
  const tick = () => { st = new Map(); const now = Date.now(), w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode());){ const s = n.nodeValue.trim().toLowerCase(); if (!s || s.length > 40 || !n.parentElement || /SCRIPT|STYLE/.test(n.parentElement.tagName)) continue; if (__t[s]) continue;
      const r = n.parentElement.getBoundingClientRect(); if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue; if (vis(n.parentElement)) __t[s] = now; } };
  setInterval(tick, 60);
  // placar: em que momento cada linha chega ao número final e a ordem fica a final; o texto não diz de quem é o número
  window.__p = {}; setInterval(() => { const y = [], now = Date.now(); document.querySelectorAll('.stab .srow[data-pv], .tv-scw:not(.out) .tvk[data-k]').forEach(e => { const id = e.dataset.pv || e.dataset.k, n = e.querySelector('.st, .tvk-n'), r = e.getBoundingClientRect(), v = n ? n.textContent.trim() : ''; if (!r.height || +getComputedStyle(e).opacity < .35) return; y.push([r.top + (e.matches('.tvk') && r.left > innerWidth * .45 ? 1e5 : 0), id]); if (!__p[id] || __p[id][0] !== v) __p[id] = [v, now]; });
    const o = y.sort((a, b) => a[0] - b[0]).map(x => x[1]).join(); if (y.length && (!__p.ordem || __p.ordem[0] !== o)) __p.ordem = [o, now];
    // pódio: quando os pontos de cada coluna começam a aparecer
    document.querySelectorAll('.cer-pt[data-cer]').forEach(e => { const k = 'pódio ' + (+e.dataset.cer + 1); if (e.textContent && !__p[k]) __p[k] = [1, now]; }); }, 40); };
(async () => {
  const b = await launch(), bad = [], errs = [];
  const H = await phone(b), C = await phone(b), T = await phone(b, {hash:'#telao', scheme:'', ctx:{viewport:{width:1280, height:720}, isMobile:false, hasTouch:false}});
  await H.ev(`(S.g.dev = true, S.g.lab = {fx:'enc', p:${N}, n:2, ds:'card'}, save(), 1)`);
  for (const p of [C, T]) await p.evaluate(OLHO);
  for (const p of [H, C, T]) await p.ev('PF.fail = 1');   // mede o pódio do fim simples; a final em 3D parte da mesma hora nos dois (final.js, TELAO)
  const L = JSON.parse(await H.ev('JSON.stringify(LAB_SC)')), cenas = Object.keys(L).filter(m => WHICH === 'all' || m === WHICH).flatMap(m => L[m].map(x => [m, x[0]])).filter(x => !process.env.CENA || process.env.CENA.split(',').includes(x[1]));
  let run = false; const pump = (async () => { for (;;){ if (run === null) return; if (run){ const q = await H.ev(`(() => { const q = window.__q || {c:[], t:[]}; window.__q = {c:[], t:[]}; ['c', 't'].forEach(k => { const p = NET.peers.get('p' + k); if (p){ p.seen = Date.now(); p.open = true; } }); return q; })()`); await Promise.all([['c', C], ['t', T]].map(([k, p]) => q[k].length ? p.ev(`(${JSON.stringify(q[k])}.forEach(x => guestMsg(JSON.parse(x))), 1)`) : 0)); } await wait(20); } })();
  const liga = p => p.ev(`(TV.pair && (() => { const P = TV.pair; TV.pair = null; if (TVC.R) TVC.R.unsub('p/' + P.code); })(), NET.role = 'guest', NET.host = {open:true, send(){}}, NET.code = '4821', NET.rules = {rev:'together', rvl:'count'}, 1)`);
  await liga(C); await liga(T);
  for (const [m, k] of cenas){
    for (const p of [C, T]) await p.evaluate(() => { window.__t = {}; window.__p = {}; });
    await H.ev(`(window.__run = labRun('${k}'), 1)`); await wait(120);
    await H.ev(`(NET.code = '4821', window.__q = window.__q || {c:[], t:[]}, ['c', 't'].forEach(k => NET.peers.set('p' + k, {open:true, st:'idle', card:null, close(){}, send(o){ window.__q[k].push(JSON.stringify(o)); }})), hostMsg(NET.peers.get('pt'), {k:'hello', p:{id:'tvX', name:'Telão', tv:true}}), 1)`); run = true;
    for (let i = 0; i < 300 && await H.ev('labBusy'); i++) await wait(100);
    await wait(+process.env.FIM || 7000);
    const [c, t] = await Promise.all([C, T].map(p => p.evaluate(() => window.__t))), d = Object.keys(t).filter(s => c[s]).map(s => [s, t[s] - c[s]]).sort((a, b) => a[1] - b[1]), a = d.filter(x => x[1] < -TOL);
    console.log(m, k, 'iguais', d.length, a.length ? 'pistas: ' + a.map(x => `“${x[0]}” ${x[1]}`).join(' · ') : 'ok', process.env.TUDO ? ' DEPOIS ' + d.filter(x => x[1] > TOL).map(x => `“${x[0]}” ${x[1]}`).join(' · ') : '');
    const [cp, tp] = await Promise.all([C, T].map(p => p.evaluate(() => window.__p))), q = Object.keys(tp).filter(x => cp[x]).map(x => [x, tp[x][1] - cp[x][1], tp[x][0] === cp[x][0]]), pa = q.filter(x => (x[2] && x[1] < -TOL) || (x[0] === 'ordem' && !x[2]));
    if (q.length) console.log('   placar e pódio (TV menos celular, ms):', q.map(x => (x[0].length > 12 ? 'linha' : x[0]) + ' ' + x[1] + (x[2] ? '' : ' (outro momento)')).join(' · ')); if (pa.length) bad.push(k + ' placar');
  }
  run = null; await pump; errs.push(...H.errs, ...C.errs, ...T.errs);
  console.log('com problema:', JSON.stringify(bad), 'errs', JSON.stringify(errs)); await b.close(); process.exit(bad.length || errs.length ? 1 : 0);
})();
