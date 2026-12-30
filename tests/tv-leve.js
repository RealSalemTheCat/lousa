// Modo Desempenho do Telão: desligado de fábrica, liga e desliga pelo painel do anfitrião e só alivia o fundo.
// Uso: node tests/tv-leve.js   (MEDE=1 também mostra os quadros por segundo dos dois jeitos; W=1920)
// Falha com LIGADO (vem ligado), CHAVE (a chave não chega na TV), FUNDO (o fundo não para), VOLTA (não volta ao normal),
// JOGO (a cena muda de lugar com o modo ligado) e FPS (o painel não recebe os quadros por segundo).
// Imagens: tests/out/tvleve-<cena>-<0|1>.png e tvleve-painel.png
const { URL, OUT, launch, phone } = require('./lib');
(async () => {
  const b = await launch(), W = +process.env.W || 1280, bad = [];
  const H = await phone(b), T = await (await b.newContext({ viewport: { width: W, height: Math.round(W * 9 / 16) } })).newPage();
  T.errs = []; T.on('pageerror', e => T.errs.push(e.message)); await T.goto(URL + '#telao'); await T.waitForTimeout(1300);
  const tv = x => T.evaluate(x => window.__ev(x), x);
  await H.ev('simStart(5)'); await H.waitForTimeout(2500);
  // fio falso nos dois sentidos: a TV recebe da fila __q e responde pela __r
  await H.ev(`(NET.code='4821', window.__q=[], NET.peers.set('tvp', {open:true, st:'idle', card:null, close(){}, send(o){ window.__q.push(JSON.stringify(o)); }}), hostMsg(NET.peers.get('tvp'), {k:'hello', p:{id:'tvX', name:'Telão', tv:true}}), 1)`);
  await tv(`(window.__r=[], TV.pair=null, NET.role='guest', NET.host={open:true, send(o){ window.__r.push(JSON.stringify(o)); }}, NET.code='4821', NET.rules={rev:'together', rvl:'count'}, 1)`);
  let run = true;
  const pump = (async () => { while (run){
    const q = await H.ev(`(()=>{const q=window.__q; window.__q=[]; const t=NET.peers.get('tvp'); if (t){ t.seen=Date.now(); t.open=true; } return q})()`);
    if (q.length) await tv(`(${JSON.stringify(q)}).forEach(x=>guestMsg(JSON.parse(x))),1`);
    const r = (await tv(`(()=>{const r=window.__r; window.__r=[]; return r})()`)).filter(x => x.includes('"tvst"'));
    if (r.length) await H.ev(`(${JSON.stringify(r)}).forEach(x=>{const p=NET.peers.get('tvp'); if (p) hostMsg(p, JSON.parse(x))}),1`);
    await T.waitForTimeout(80); } })();
  const st = () => T.evaluate(() => { const g = (s, p) => getComputedStyle(document.querySelector(s))[p];
    return { on: document.body.classList.contains('tvleve'), ani: g('.tv-bg > i', 'animationName'), bits: g('.tv-bits', 'display'), nos: [...document.querySelectorAll('.tv-top,.tv-main,#tvStrip,.tv-foot,.tv-sc > *')].map(e => [e.offsetLeft, e.offsetTop, e.offsetWidth, e.offsetHeight].join()).join(' ') }; });
  const fps = () => T.evaluate(() => new Promise(r => { let n = 0, t0 = 0; const f = t => { if (!t0) t0 = t; else n++; t - t0 < 3000 ? requestAnimationFrame(f) : r(Math.round(n * 1000 / (t - t0))); }; requestAnimationFrame(f); }));
  const chave = async () => { await H.click('[data-tvt="leve"]'); await T.waitForTimeout(700); };
  await H.ev('openTvPair()'); await H.waitForTimeout(700);
  const cena = async nome => {
    const a = await st(); if (a.on) bad.push('LIGADO ' + nome); if (a.ani !== 'tvblob') bad.push('VOLTA ' + nome);
    const f0 = process.env.MEDE ? await fps() : 0; await T.screenshot({ path: `${OUT}/tvleve-${nome}-0.png` });
    await chave(); const c = await st(); if (!c.on) bad.push('CHAVE ' + nome); if (c.ani !== 'none' || c.bits !== 'none') bad.push('FUNDO ' + nome); if (c.nos !== a.nos) bad.push('JOGO ' + nome);
    const f1 = process.env.MEDE ? await fps() : 0; await T.screenshot({ path: `${OUT}/tvleve-${nome}-1.png` });
    if (process.env.MEDE) console.log(nome, 'completo', f0, 'leve', f1);
    if (nome === 'sala'){ await T.waitForTimeout(16500); const tx = await H.evaluate(() => document.querySelector('#tvStD').textContent); console.log('painel:', tx); if (!/\d+ quadros\/s/.test(tx)) bad.push('FPS ' + tx);
      const over = await H.evaluate(() => { const e = document.querySelector('#tvStD'); return e.scrollWidth - e.clientWidth; }); console.log('sobra', over); await H.shot('tvleve-painel'); }
    await chave();
  };
  await cena('sala');
  for (const m of ['stop', 'fluxo', 'con', 'rabisco', 'senha', 'impostor', 'cara', 'traco']){ await H.ev(`startMode('${m}')`); await T.waitForTimeout(2600); await H.ev('openTvPair()'); await H.waitForTimeout(500); await cena(m); }
  const f = await st(); if (f.on || f.ani !== 'tvblob' || f.bits === 'none') bad.push('VOLTA fim');
  run = false; await pump;
  console.log('com problema:', JSON.stringify(bad), 'errs', JSON.stringify([...H.errs, ...T.errs]));
  await b.close(); process.exit(bad.length || H.errs.length || T.errs.length ? 1 : 0);
})();
