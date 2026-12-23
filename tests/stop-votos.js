// Adedonha, votação uma resposta por vez no celular: a carta vira, o carimbo, a moeda ou a perda de pontos, o voo para a lista.
// Uso: node tests/stop-votos.js [jogadores]   (tiras em tests/out/adx-*.png; SCH=light, CEL=360x740, IG=4 = quantas respostas iguais)
// Falha com erro de página, efeito preso na tela, alguma coisa mais larga que o celular carta que muda de altura no veredito ou carimbo em cima de avatar (CARIMBO)
// ou pontos atrás dos botões (ESCONDE).
const { launch, phone, room, wait, OUT } = require('./lib');
(async () => {
  const n = +process.argv[2] || 5, b = await launch(), H = await phone(b, {scheme: process.env.SCH || 'dark'}), bad = []; await room(H, n - 1); await H.ev('(botThink = () => {}, 1)');
  const c = await H.context().newCDPSession(H), fr = []; c.on('Page.screencastFrame', f => { fr.push({t: f.metadata.timestamp * 1000, d: f.data}); c.send('Page.screencastFrameAck', {sessionId: f.sessionId}).catch(() => {}); });
  await c.send('Page.startScreencast', {format:'jpeg', quality:80}); const sheet = await (await b.newContext({viewport:{width:1500, height:600}})).newPage();
  const card = () => H.ev(`(() => { const c = modeEl.querySelector('.adx-st .vtc-card'); return c ? c.offsetHeight : 0; })()`);
  const strip = async (k, act, T) => {
    fr.length = 0; const t0 = Date.now(); await H.ev(`(${act}, 1)`); await wait(T[T.length - 1] + 900 - (Date.now() - t0));
    const pk = T.map(t => fr.filter(f => f.t <= t0 + t).pop() || fr[0]);
    await sheet.setContent(`<body style="margin:0;background:#333;display:grid;grid-template-columns:repeat(6,auto);width:max-content;gap:6px;padding:6px;font:700 14px sans-serif;color:#fff">${pk.map((f, i) => `<div>${T[i]}<br><img width=236 src="data:image/jpeg;base64,${f ? f.d : ''}"></div>`).join('')}</body>`);
    await sheet.locator('body').screenshot({path: `${OUT}/adx-${k}-${n}.png`});
    const r = await H.ev(`({ov: (document.getElementById('adxOv') || {childElementCount:0}).childElementCount, larg: [...modeEl.querySelectorAll('.adx-st,.adx-st *,.adx-ls *,.adx-f *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1) && !e.closest('.vtc-dust'); }).length})`);
    // o carimbo já parado no canto não pode cobrir ninguém
    const cob = await H.ev(`(() => { const s = modeEl.querySelector('.adx-st .vtc-st b'); if (!s) return 0; const a = s.getBoundingClientRect(); return [...modeEl.querySelectorAll('.adx-st .vtc-card .mav')].filter(e => { const r = e.getBoundingClientRect(); return Math.min(a.right, r.right) - Math.max(a.left, r.left) > 1 && Math.min(a.bottom, r.bottom) - Math.max(a.top, r.top) > 1; }).length; })()`);
    // e os pontos aparecem inteiros, acima dos botões
    const esc = await H.ev(`(() => { const p = modeEl.querySelector('.adx-st .vtc-card .vtc-pts'), f = modeEl.querySelector('.mf,.adx-f,[data-vote]'); if (!p || !f) return -1; return Math.round(p.getBoundingClientRect().bottom - f.getBoundingClientRect().top); })()`);
    if (esc > 0) bad.push(k + ': ESCONDE pontos ' + esc);
    if (cob) bad.push(k + ': CARIMBO cobre ' + cob);
    if (r.ov) bad.push(k + ': efeito preso'); if (r.larg) bad.push(k + ': sai da tela (' + r.larg + ')'); };
  await H.ev(`startMode('stop')`); await wait(500);
  await H.ev(`(Object.assign(G.cfg, {review:'player', order:'alpha', time:0, rep:5, uniq:10, ncat:3}), act({t:'start'}), 1)`); await wait(5500); await H.ev(`(act({t:'go'}), 1)`); await wait(600);
  await H.ev(`(G.letter = 'B', gAll().forEach((id, i) => { G.ans[id] = {0: ${+process.env.IG || 0} ? (i < 2 ? ['Bolívia', 'Banana'][i] : i < 2 + ${+process.env.IG || 0} ? 'Bahia' : 'Bia' + i) : ['Bolívia', 'Banana', 'Bahia', 'Bahia'][i % 4] + (i > 3 && i % 4 < 2 ? i : ''), 1:'Bola' + i, 2:'Bia' + i}; }), MV.ans = G.ans[myId()], stopNow(gAll()[1]), 1)`); await wait(5200);
  const at = async t => { await H.ev(`(hostClear(voteAdvT), voteAdvT = 0, voteAdvSi = -1, G.si = G.seq.findIndex(x => !x.recap && x.ci === 0 && G.ans[x.id][0] === '${t}'), G.pi = G.si, gPush(), 1)`); await wait(1700); };
  const all = v => `(() => { const it = G.seq[G.si]; gAll().filter(id => id !== it.id && id !== myId()).forEach(id => gameAct(id, {t:'vote', k: it.id + '|' + it.ci, v: ${v}})); if (it.id !== myId()) act({t:'vote', k: it.id + '|' + it.ci, v: ${v}}); })()`;
  const T = [100, 300, 600, 1000, 1200, 1400, 1700, 2000, 2400, 2700, 2900, 3400];
  for (const [k, w, v] of [['vale', 'Banana', 1], ['naovale', 'Bolívia', -1], ...(n > 3 ? [['iguais', 'Bahia', 1]] : [])]){
    await at(w); const h0 = await card(); let h = 0; setTimeout(async () => { h = await card().catch(() => 0); }, k === 'iguais' ? 3300 : 2000);
    await strip(k, all(v), k === 'iguais' ? T.map(t => Math.round(t * 1.25)) : T); if (h && Math.abs(h - h0) > 2) bad.push(`${k}: carta mudou de altura ${h0} > ${h}`); }
  console.log('com problema:', JSON.stringify(bad)); console.log('errs', H.errs); await b.close(); process.exit(bad.length || H.errs.length ? 1 : 0);
})();
