// A passagem do placar para a final, quadro a quadro, no celular e no Telão: a final nasce da tela que estava à vista.
// Uso: node tests/final-passagem.js [stopL,stopU,…]   (L = última rodada lacrada, U = partida encerrada antes; N=6 mesa, SCH=light, CEL=360x640, TV=1280x720, NIVEL=0..2)
// Falha com: ABRE (a final não abre), PISCA (a tela do jogo some antes de a luz cobrir tudo), MUDA (a tela do jogo é refeita antes disso),
// SURGE (cadeado, estrela ou lista que não estavam na tela), LUGAR (alguém começa a voar fora do lugar em que estava), CADEADO (o que abre não é o da tela),
// SOBRA (ícone escondido, tela travada ou final sem botões depois da passagem) e ERRO.
const { launch, hostTv, wait } = require('./lib');
const C = {
  stopL: ['adsum', `(G.round = 4, G.last = 1, gPush(), 1)`, `act({t:'finish'})`], stopU: ['adsum', '', `act({t:'finish'})`],
  fluxo: ['flflow', `(G.cfg.pool = 2, G.left = 2, gPush(), 1)`, `act({t:'confirm'})`],
  conL: ['sum', `(G.round = G.cfg.rounds = 3, gPush(), 1)`, `act({t:'finish'})`], conU: ['sum', '', `act({t:'finish'})`],
  rsL: ['rssum', `(G.round = G.cfg.rounds = 3, gPush(), 1)`], rsU: ['rssum', `(G.round = G.cfg.rounds = 1, gPush(), 1)`],
  ssL: ['ssseal', ''], ssU: ['ssscore', '', `(ssFinish(), gPush(), 1)`], ssF: ['ssf3s', '', `(ssFinish(), gPush(), 1)`],
  imL: ['imseal', ''], imU: ['imsum', '', `act({t:'finish'})`],
  caL: ['caone', `(G.round = G.cfg.rounds = 10, gPush(), 1)`], caU: ['cascore', '', `act({t:'finish'})`],
  tcL: ['tcall', `(G.round = 2, G.ti = G.order.length - 1, gPush(), 1)`], tcU: ['tcall', '', `(tcEnd(), gPush(), 1)`]};
const N = +process.env.N || 6, [w, h] = (process.env.TV || '1280x720').split('x').map(Number), so = (process.argv[2] || Object.keys(C).join(',')).split(',');
// olha cada quadro de dentro do app
const VE = `(() => { const R = window.__ps = {n:0, pisca:0, muda:0, tr:0, lugar:[], voa:0, lock:null, on:true, cob:0}, tv = TV.on, jogo = () => tv ? document.querySelector('#tvMain') : modeEl, tx = () => jogo().textContent.replace(/[\\d\\s+−]+/g, ''), T0 = tx(), seen = new Set();
  const f = () => { if (!R.on) return; if (PF.k && !R.cob){ R.n++; const s = PF.sh, cob = PF.ok === PF.k; if (cob) R.cob = 1; else {
      if (getComputedStyle(jogo()).visibility === 'hidden' || modeEl.hidden && !tv) R.pisca++; if (tx() !== T0) R.muda++; if (document.querySelector('.pf-tr')) R.tr++;
      if (s && s.from && s.fl0){ if (R.lock === null) R.lock = s.lks ? 1 : 0; const z = PF.el.getBoundingClientRect(); s.fl0.forEach(g => { if (!g.a || seen.has(g.i) || !(+g.n.style.opacity > 0)) return; seen.add(g.i); R.voa++; if (g.s) return; const q = g.n.getBoundingClientRect(), d = Math.hypot(q.left + q.width / 2 - z.left - g.a[0] * s.k, q.top + q.height / 2 - z.top - g.a[1] * s.k); if (d > 3) R.lugar.push(Math.round(d)); }); } } }
    requestAnimationFrame(f); }; f(); return 1; })()`;
(async () => {
  const b = await launch(), bad = [];
  for (const k of so){
    const [cena, pre, go] = C[k], no = (x, m) => { bad.push(x); console.log('  ' + x, k, m); }, { H, T, end } = await hostTv(b, {n:2, w, h}); console.log(k);
    await H.ev(`(S.g.dev = true, S.g.lab = {fx:'enc', p:${N}, n:2, ds:'card'}, S.g.scheme = '${process.env.SCH || 'dark'}', save(), applyTheme(), 1)`);
    for (const p of [H, T]) await p.ev(`(PF.q = ${process.env.NIVEL || 1}, 1)`);
    await H.ev(`(labRun('${cena}'), 1)`); await wait(300); for (let i = 0; i < 400 && await H.ev('labBusy'); i++) await wait(100);
    if (pre) await H.ev(pre); await wait(k === 'fluxo' ? 7000 : 2500); const sel = [], ld = [];   // a correnteza do Segue o Fluxo ainda está contando os peixes
    for (const p of [H, T]){ sel.push(await p.ev('gSealed()')); ld.push(await p.ev(`!!pfFrom([]).lock`)); await p.ev(VE); }
    if (go) await H.ev(`(${go}, 1)`); else await H.evaluate(() => { const l = document.querySelectorAll('.mode .mf .nbtn.pri,.mode .im-ft .im-pri'); l[l.length - 1].click(); });
    for (const [i, p] of [H, T].entries()){
      const onde = i ? 'Telão' : 'celular'; let ok = 0; for (const t = Date.now(); Date.now() - t < 20000 && !ok; await wait(100)) ok = await p.ev('!!(PF.sh && PF.sh.gone === 2 && PF.ok === PF.k)');
      const r = await p.ev('(window.__ps.on = false, window.__ps)'); if (!ok){ no('ABRE', onde + ' ' + JSON.stringify(r)); continue; }
      if (r.pisca) no('PISCA', `${onde}: ${r.pisca} de ${r.n} quadros`); if (r.muda) no('MUDA', `${onde}: ${r.muda} quadros`); if (r.tr) no('SURGE', onde); if (r.lugar.length) no('LUGAR', `${onde}: ${r.lugar} px`);
      if (!r.voa) no('LUGAR', onde + ': ninguém saiu da tela'); if (!!r.lock !== ld[i]) no('CADEADO', `${onde}: ${r.lock}, na tela ${ld[i]}`);
      await wait(300); const s = await p.evaluate(() => [document.querySelectorAll('[data-pfh]').length, document.querySelector('.mode').inert, document.querySelectorAll('.pf-thru,.pf-dim').length, document.body.classList.contains('pfon')]); if (s[0] || s[1] || s[2] || !s[3]) no('SOBRA', `${onde}: ${s}`);
      if (!i && !await p.ev('PF.sh.D.foot.includes("button")')) no('SOBRA', 'sem os botões do fim');
      console.log(`  ${onde}: ${r.voa} pessoas saíram do lugar, ${sel[i] ? 'lacrado' : 'aberto'}${r.lock ? ', cadeado' : ''}`);
    }
    await end(); [...H.errs, ...T.errs].forEach(e => no('ERRO', e)); await H.context().close(); await T.context().close();
  }
  console.log(bad.length ? 'FALHOU ' + bad.length : 'ok'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
