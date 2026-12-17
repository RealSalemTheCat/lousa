// Telão em vários aparelhos: pareamento, sala de espera, Adedonha e Rabisco em cada tamanho de tela.
// Confere: nada sai da tela, o conteúdo fica centralizado e não há erro de página.
// Uso: node tests/tv-sizes.js [all | filtro-de-tela]   (sem argumento: 3 formatos principais, ~4 min; imagens em tests/out/tvs-*.png)
const { chromium } = require('playwright');
const { URL, OUT } = require('./lib');
const SIZES = [
  ['tv1080', 1920, 1080], ['print', 1842, 970], ['tv720', 1280, 720], ['note768', 1366, 768],
  ['tv4k-2x', 1920, 1080, 2], ['ultra', 2560, 1080], ['quatro3', 1024, 768],
  ['tablet-retrato', 800, 1280], ['tv-retrato', 1080, 1920], ['celular-paisagem', 844, 390],
];
const arg = process.argv[2], only = arg === 'all' ? '' : arg, QUICK = ['tv1080', 'print', 'tablet-retrato'];
(async () => {
  const browser = await chromium.launch();
  const hErrs = [];
  const ev = (p, s) => p.evaluate(s => window.__ev(s), s);
  let bad = 0; const errs = [];
  const check = async (T, tag, w, h) => {
    const r = await T.evaluate(() => {
      const sc = document.querySelector('.tv-scw:not(.out) .tv-sc'); if (!sc) return {none: true};
      let l = 1e9, t = 1e9, r = -1e9, b = -1e9;
      for (const k of sc.children){ const cs = getComputedStyle(k); if (cs.position === 'absolute' || cs.position === 'fixed' || k.classList.contains('tv-gone')) continue;
        const q = k.getBoundingClientRect(); if (!q.width && !q.height) continue; l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); b = Math.max(b, q.bottom); }
      return {l, t, r, b, W: innerWidth, H: innerHeight};
    });
    if (r.none || r.l > 1e8) return;
    const cx = (r.l + r.r) / 2, off = Math.abs(cx - r.W / 2) / r.W, out = r.l < -2 || r.r > r.W + 2 || r.t < -2 || r.b > r.H + 2;
    const flag = off > .03 || out;
    if (flag){ bad++; console.log('  X', tag, w + 'x' + h, `desvio ${(off * 100).toFixed(1)}%`, out ? `FORA [${r.l | 0},${r.t | 0} ${r.r | 0},${r.b | 0}]` : ''); }
  };
  for (const [name, w, h, dpr] of SIZES){
    if (only ? !name.includes(only) : (arg !== 'all' && !QUICK.includes(name))) continue;
    // celular novo a cada tela, para a sala não acumular jogadores de mentira
    const H = await (await browser.newContext({viewport:{width:420,height:860}})).newPage();
    H.on('pageerror', e => hErrs.push(e.message)); await H.goto(URL); await H.waitForTimeout(900);
    const T = await (await browser.newContext({viewport:{width:w,height:h}, deviceScaleFactor: dpr || 1})).newPage();
    T.errs = []; T.on('pageerror', e => T.errs.push(e.message));
    await T.goto(URL + '#telao'); await T.waitForTimeout(1500);
    const shot = async n => { await T.waitForTimeout(1400); await check(T, n, w, h); await T.screenshot({path: OUT + '/tvs-' + name + '-' + n + '.png'}); };
    await shot('1pair');
    // liga a TV a uma sala de mentira, com um fio falso entre os dois
    await ev(H, `(window.__q = [], 1)`);
    await ev(H, `simStart(${process.env.N || 10})`); await H.waitForTimeout(3500);
    await ev(H, `(NET.code='4821', NET.peers.set('tvp', {open:true, st:'idle', card:null, close(){}, send(o){ window.__q.push(JSON.stringify(o)); }}), hostMsg(NET.peers.get('tvp'), {k:'hello', p:{id:'tvX', name:'Telão', tv:true}}), 1)`);
    await ev(T, `(TV.pair && (()=>{const P=TV.pair;TV.pair=null;if(TVC.R)TVC.R.unsub('p/'+P.code);})(), NET.role='guest', NET.host={open:true,send(){}}, NET.code='4821', NET.hostSeen=Date.now(), NET.rules={rev:'together', rvl:'count'}, 1)`);
    let run = true;
    const pump = (async () => { while (run){ try{ const q = await ev(H, `(()=>{const q=window.__q||[]; window.__q=[]; const tp=NET.peers.get('tvp'); if (tp){ tp.seen=Date.now(); tp.open=true; } return q})()`); if (q.length) await ev(T, `(${JSON.stringify(q)}).forEach(x=>guestMsg(JSON.parse(x))),(NET.hostSeen=Date.now()),1`); }catch(e){} await new Promise(r => setTimeout(r, 120)); } })();
    await shot('2lobby');
    await ev(H, `startMode('stop')`); await shot('3stop-setup');
    await ev(H, `act({t:'start'})`); await H.waitForTimeout(2500); await ev(H, `act({t:'go'})`); await shot('4stop-play');
    await ev(H, `endMode()`); await H.waitForTimeout(500);
    await ev(H, `startMode('rabisco')`); await shot('5rs-setup');
    await ev(H, `act({t:'cfg',k:'rounds',v:1})`); await ev(H, `act({t:'start'})`); await shot('6rs-deal');
    await ev(H, `act({t:'dealOk', w:'Tartaruga'})`); await shot('7rs-step');
    await ev(H, `endMode()`); await H.waitForTimeout(400);
    run = false; await pump;
    if (T.errs.length){ bad++; console.log('  erros', name, T.errs.slice(0, 3)); }
    console.log(name, w + 'x' + h + (dpr ? '@' + dpr : ''), 'ok');
    await T.context().close(); await H.context().close();
  }
  console.log('celular', hErrs); if (hErrs.length) bad++;
  await browser.close();
  console.log(bad ? `FALHOU: ${bad} problema(s)` : 'tudo certo');
  process.exit(bad ? 1 : 0);
})();
