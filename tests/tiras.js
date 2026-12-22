// Tiras de quadros dos mesmos momentos no Conexões, na Adedonha e no Segue o Fluxo, para comparar o polimento.
// node tests/tiras.js [con|stop|fluxo|all]  (SCH=light para o tema claro). Saída: tests/out/tira-<momento>-<jogo>.png
// A tela é gravada sem parar pelo próprio navegador e cada quadro é o mais próximo do tempo pedido (em ms).
const { launch, phone, room, done, wait, OUT } = require('./lib');
const path = require('path');
const WHICH = process.argv[2] || 'all', SCH = process.env.SCH || 'dark', N = +process.env.N || 4;
(async () => {
  const b = await launch(), pages = [];
  const cam = async H => {
    const c = await H.context().newCDPSession(H), fr = [];
    c.on('Page.screencastFrame', f => { fr.push({t: f.metadata.timestamp * 1000, d: f.data}); c.send('Page.screencastFrameAck', {sessionId: f.sessionId}).catch(() => {}); });
    await c.send('Page.startScreencast', {format: 'jpeg', quality: 80, everyNthFrame: 1});
    return fr;
  };
  const sheet = await (await b.newContext({viewport: {width: 1200, height: 600}})).newPage();
  // dispara a ação e monta a tira com um quadro para cada tempo
  const strip = async (H, fr, name, action, times) => {
    fr.length = 0; await wait(120); const t0 = Date.now();
    await H.ev(`(${action}, 1)`); await wait(Math.max(0, times[times.length - 1] + 250 - (Date.now() - t0)));
    const pick = times.map(t => { const c = fr.filter(f => f.t <= t0 + t); return c[c.length - 1] || fr[0]; });
    await sheet.setContent(`<body style="margin:0;background:#333;display:inline-flex;gap:6px;padding:6px;font:700 15px sans-serif;color:#fff">${pick.map((f, i) => `<div>${times[i]} ms<br><img width=230 src="data:image/jpeg;base64,${f ? f.d : ''}"></div>`).join('')}</body>`);
    await sheet.locator('body').screenshot({path: path.join(OUT, `tira-${name}.png`)});
    console.log(name, 'quadros gravados', fr.length);
  };
  const open = async () => { const H = await phone(b, {scheme: SCH}); pages.push(H); await room(H, N - 1); await H.ev('(botThink = () => {}, 1)'); return [H, await cam(H)]; };
  const bots = `gAll().filter(id => id !== myId())`;

  if (/con|all/.test(WHICH)){
    const [H, fr] = await open();
    await H.ev(`startMode('con')`); await wait(700); await H.ev(`(G.cfg.rev = 'tap', G.cfg.vote = 'live', G.cfg.time = 0, 1)`);
    await strip(H, fr, 'entrada-con', `act({t:'start'})`, [0, 100, 200, 350, 600, 1000]);
    await wait(3500); await strip(H, fr, 'escrita-con', `act({t:'go'})`, [0, 100, 200, 350, 600, 1000]);
    await H.ev(`(gAll().forEach((id, i) => { G.ans[id] = Array(10).fill(['Avião','Avião','Foguete','Balão'][i % 4]); }), MV.cxa = G.ans[myId()], 1)`);
    await strip(H, fr, 'corrige-con', `cxCollect()`, [0, 200, 500, 900, 1500, 2300]);
    await H.ev(`(G.order = [...${bots}, myId()], G.ord = G.order.slice(), G.ans[G.ord[0]] = Array(10).fill('Avião'), G.ans[G.ord[1]] = Array(10).fill('Pedra'), G.ans[G.ord[2]] = Array(10).fill('Avião'), G.pi = 0, gPush(), 1)`); await wait(700);
    await strip(H, fr, 'resposta-con', `cxReveal()`, [0, 120, 240, 380, 560, 900]);
    await wait(500); await strip(H, fr, 'voto-con', `modeEl.querySelector('[data-cxv="1"]').click()`, [0, 60, 120, 200, 320, 600]);
    await strip(H, fr, 'vale-con', `cxDecide(true)`, [100, 300, 450, 700, 1100, 1500, 1950, 2400]);
    await wait(700); await H.ev(`(cxReveal(), 1)`); await wait(1500);
    await strip(H, fr, 'naovale-con', `cxDecide(false)`, [100, 300, 600, 800, 1100, 1500, 2050, 2500]);
    await wait(700); await H.ev(`(cxReveal(), 1)`); await wait(850);
    await strip(H, fr, 'igual-con', `1`, [200, 700, 1000, 1300, 1800, 2400, 3100, 3800, 4500]);
    await H.ev(`(hostClear(cxT), G.cur = null, G.pend = true, G.pi = 9, gPush(), 1)`); await wait(600);
    await strip(H, fr, 'placar-con', `(cxClosePair(), gPush())`, [0, 100, 250, 450, 800, 1500]);
  }
  if (/stop|all/.test(WHICH)){
    const [H, fr] = await open();
    await H.ev(`startMode('stop')`); await wait(700); await H.ev(`(G.cfg.review = 'player', G.cfg.order = 'alpha', G.cfg.time = 0, G.cfg.rep = 5, G.cfg.uniq = 10, G.cfg.ncat = 3, 1)`);
    await strip(H, fr, 'entrada-stop', `act({t:'start'})`, [0, 100, 200, 350, 600, 1000]);
    await wait(7500); await strip(H, fr, 'escrita-stop', `act({t:'go'})`, [0, 100, 200, 350, 600, 1000]);
    // cada categoria tem uma resposta que vale, uma anulada, duas iguais
    await H.ev(`(G.letter = 'B', gAll().forEach((id, i) => { G.ans[id] = {0:['Bolívia','Banana','Bahia','Bahia'][i % 4], 1:'Bola' + i, 2:'Bia' + i}; }), MV.ans = G.ans[myId()], 1)`);
    await strip(H, fr, 'corrige-stop', `stopNow(${bots}[0])`, [100, 500, 1000, 1900, 2600, 3600, 4350, 4500, 4700, 5000]);
    const at = async t => { await H.ev(`(hostClear(voteAdvT), voteAdvT = 0, voteAdvSi = -1, G.si = G.seq.findIndex(x => !x.recap && x.ci === 0 && G.ans[x.id][0] === '${t}'), G.pi = G.si, gPush(), 1)`); await wait(900); };
    const all = v => `(() => { const it = G.seq[G.si]; gAll().filter(id => id !== it.id && id !== myId()).forEach(id => gameAct(id, {t:'vote', k: it.id + '|' + it.ci, v: ${v}})); if (it.id !== myId()) act({t:'vote', k: it.id + '|' + it.ci, v: ${v}}); })()`;
    await at('Banana'); await strip(H, fr, 'voto-stop', `modeEl.querySelector('[data-vote][data-v="1"]').click()`, [0, 60, 120, 200, 320, 600]);
    await strip(H, fr, 'vale-stop', all(1), [60, 150, 250, 400, 700, 1100, 1600, 1950, 2050, 2200, 2500]);
    await at('Bolívia'); await strip(H, fr, 'naovale-stop', all(-1), [60, 150, 250, 400, 700, 1100, 1600, 1950, 2050, 2200, 2500]);
    await at('Bahia'); await strip(H, fr, 'igual-stop', all(1), [150, 400, 900, 1400, 1800, 2200, 2700, 3300, 4000, 4300]);
    await H.ev(`(G.si = G.seq.findIndex(x => x.recap), gPush(), 1)`); await wait(1200); await H.shot('tira-conferencia-stop');
    await H.ev(`(G.si = G.seq.length - 1, gPush(), 1)`); await wait(600);
    await strip(H, fr, 'placar-stop', `act({t:'si', d:1})`, [0, 100, 250, 450, 800, 1500]);
    await strip(H, fr, 'proxima-stop', `act({t:'next'})`, [0, 100, 250, 450, 800, 1500]);
  }
  if (/fluxo|all/.test(WHICH)){
    const [H, fr] = await open();
    await H.ev(`startMode('fluxo')`); await wait(900);
    await strip(H, fr, 'entrada-fluxo', `act({t:'start'})`, [0, 100, 200, 350, 600, 1000, 1700]);
    await H.ev(`(txt.textContent = 'Pizza', P().text = 'Pizza', myContentChanged(), 1)`);
    const list = ws => `gAll().map((id, i) => ({id, text: ${JSON.stringify(ws)}[i % 4]}))`;
    await H.ev(`(SIM.bots.forEach((x, i) => { x.text = ['Pizza','Lasanha','Pizza'][i % 3]; }), 1)`);
    await strip(H, fr, 'corrige-fluxo', `revealAll()`, [200, 1000, 2000, 3000, 3600, 4200, 5000, 6500]);
    for (let i = 0; i < 40 && await H.ev('G.phase') !== 'judge'; i++) await wait(300);
    // depois da revelação a resposta fica em tela cheia; dois toques levam à conferência
    await strip(H, fr, 'sai-fluxo', `exitPresent()`, [0, 150, 300, 500, 800, 1200, 2000]);
    await H.ev(`(G.phase = 'write', gPush(), 1)`); await wait(900);
    await strip(H, fr, 'vale-fluxo', `fluxoAfterReveal(${list(['Pizza', 'Pizza', 'Lasanha', 'Pizza'])})`, [0, 100, 250, 450, 700, 1000, 1500]);
    await H.shot('tira-conferencia-fluxo');
    await H.ev(`(G.phase = 'write', gPush(), 1)`); await wait(900);
    await strip(H, fr, 'naovale-fluxo', `fluxoAfterReveal(${list(['Pizza', 'Sopa', 'Lasanha', 'Bolo'])})`, [0, 100, 250, 450, 700, 1000, 1500]);
    await H.ev(`(G.phase = 'write', gPush(), 1)`); await wait(600); await H.ev(`(fluxoAfterReveal(${list(['Pizza', 'Pizza', 'Lasanha', 'Pizza'])}), 1)`); await wait(1500);
    await strip(H, fr, 'igual-fluxo', `act({t:'merge', from:1, to:0})`, [0, 60, 120, 200, 320, 600]);
    await strip(H, fr, 'placar-fluxo', `act({t:'confirm'})`, [0, 100, 250, 450, 800, 1500]);
    await strip(H, fr, 'proxima-fluxo', `act({t:'next'})`, [0, 100, 250, 450, 800, 1500]);
  }
  await done(b, pages);
})();
