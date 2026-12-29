// Traço a Traço e a lupa: partida com Telão, traços ao vivo, segredo, quase, pontos, lupa com dois dedos.
// Uso: node tests/traco.js [caso] (CEL, SCH; FOTOS=1 grava quadros tc-*)
const { launch, hostTv, wait, done } = require('./lib'); const só = process.argv[2], SCH = process.env.SCH || 'dark', F = process.env.FOTOS; let bad = 0;
const ok = (c, m) => { if (!c) bad++; console.log(c ? '  ok ' : 'FALHA', m); };
(async () => {
  const b = await launch(), n = +(process.env.N || 5), { H, T, end } = await hostTv(b, { n, w: 1366, h: 768 }); await wait(n * 420);
  const foto = async k => { if (F){ await H.shot(`tc-${SCH}-${k}`); await T.shot(`tc-${SCH}-${k}-tv`); } };
  await H.ev(`S.g.scheme='${SCH}'; save(); applyTheme(); P().name='Ítalo'; pushRoster(); startMode('traco')`); await wait(900); await foto('0-prep');
  await H.ev(`window.__o = rsShuf`); await H.ev(`act({t:'start'})`); await wait(400);
  // a pessoa desenha primeiro
  await H.ev(`(G.order = [myId()].concat(G.order.filter(x => x !== myId())), G.totals = Object.fromEntries(G.order.map((x, i) => [x, i ? 9 : 2])), G.ti = -1, tcTurn(), gPush(), 1)`); await wait(900); await foto('1-escolha');
  ok(await H.ev(`TCD.opts.length === 4`), 'VIRADA: quem está atrás recebe a quarta carta');
  await H.ev(`act({t:'tcPick', i:1})`); await wait(1000); await foto('2-lousa');
  const w = await H.ev(`TCD.w`); ok(!(await T.ev(`JSON.stringify(G)`)).toLowerCase().includes('"' + w.toLowerCase() + '"') && !(await H.ev(`JSON.stringify(G)`)).includes(w), 'SEGREDO: a palavra não vai em G');
  const c = await H.ev(`(() => { const r = drawCv.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()`), at = (x, y) => [c[0] + c[2] * x, c[1] + c[3] * y];
  const s = await H.context().newCDPSession(H), tch = (t, ...p) => s.send('Input.dispatchTouchEvent', { type: t, touchPoints: p.map((q, i) => ({ x: q[0], y: q[1], id: i })) });
  const risco = async (P, foto2) => { await tch('touchStart', at(...P[0])); for (let i = 1; i < P.length; i++) for (let k = 1; k <= 6; k++){ await tch('touchMove', at(P[i-1][0] + (P[i][0] - P[i-1][0]) * k / 6, P[i-1][1] + (P[i][1] - P[i-1][1]) * k / 6)); await wait(14); if (foto2 && i === P.length - 1 && k === 3) await foto(foto2); } await tch('touchEnd'); await wait(120); };
  const circ = (x, y, r, k = 14) => Array.from({ length: k + 1 }, (_, i) => [x + Math.cos(i / k * 6.283) * r, y + Math.sin(i / k * 6.283) * r * c[2] / c[3]]);
  await H.ev(`(S.ui.tool = 'brush', S.ui.color = '#ffc53d', renderPanel(), 1)`); const corPrincipal = await H.ev('S.ui.color');
  await risco(circ(.5, .4, .28, 20)); await risco([[.36, .48], [.44, .56], [.56, .56], [.64, .48]]);
  await wait(500); ok(await T.ev(`TCM.L.length`) === 2, 'TRACO: o Telão recebeu os dois traços'); ok(await T.ev(`TCM.L.reduce((a, s) => a + s.p.length, 0)`) === await H.ev(`P().strokes.reduce((a, s) => a + s.p.length, 0)`), 'TRACO: com todos os pontos');
  await foto('3-tracos');
  // lupa
  await H.ev(`vzTog()`); await wait(600); ok(await H.ev(`Math.abs(VZ.z - 2.5) < .01`), 'LUPA: aproxima'); await risco([[.3, .3], [.38, .22], [.46, .3]], '4-lupa'); await foto('5-lupa-solta');
  ok(await H.ev(`(() => { const a = P().strokes; return Math.abs(a[2].s * 2.5 - a[0].s) < .2; })()`), 'LUPA: o traço sai fino na proporção');
  await tch('touchStart', at(.5, .5)); await wait(650); await tch('touchMove', at(.52, .5)); await tch('touchEnd'); ok(await H.ev(`!RG.open`), 'LUPA: traço parado não abre a roda de ferramentas'); await H.ev(`(undo(), 1)`);
  // pinça
  const z0 = await H.ev('VZ.z'), q0 = await H.ev('P().strokes.length'); await tch('touchStart', at(.4, .3)); await tch('touchStart', at(.4, .3), at(.6, .4)); for (let i = 1; i <= 8; i++){ await tch('touchMove', at(.4 - i * .015, .3 - i * .01), at(.6 + i * .015, .4 + i * .01)); await wait(16); } await tch('touchEnd'); await wait(300);
  ok(await H.ev('VZ.z') > z0 + .3, 'PINCA: dois dedos aproximam'); ok(await H.ev('P().strokes.length') === q0, 'PINCA: sem deixar risco');
  await H.ev(`vzTog()`); await wait(600); ok(await H.ev(`VZ.z === 1`), 'LUPA: volta'); await foto('6-volta');
  await H.ev(`(undo(), 1)`); await wait(400); ok(await T.ev(`TCM.L.length`) === await H.ev(`P().strokes.length`), 'DESFAZ: some no Telão'); await H.ev(`(redoAct(), 1)`);
  // palpites
  const bot = i => H.ev(`SIM.bots[${i}].card.id`), b0 = await bot(0), b1 = await bot(1);
  await H.ev(`(gameAct('${b0}', {t:'tcHint'}), 1)`); ok(await H.ev(`G.tn.hint`) === 0, 'DICA: só quem desenha dá letra'); await H.ev(`act({t:'tcHint'})`); ok(await H.ev(`G.tn.mk.replace(/[_ -]/g, '').length === 1`), 'DICA: mostra uma letra');
  await H.ev(`(() => { const t = Date.now(); gameAct('${b0}', {t:'tcG', x: TCD.w.toUpperCase(), at: t}); gameAct('${b1}', {t:'tcG', x: TCD.w, at: t - 900}); })()`); await wait(700);
  ok(await H.ev(`G.tn.hits[0].id`) === b1, 'ORDEM: vale a hora do toque, não a da chegada'); await foto('7-acertos');
  await H.ev(`(tcClose(G.tn.q), 1)`); await wait(2600); await foto('8-fim-da-vez'); ok(await H.ev(`G.tn.g['${b1}'] === 10 && G.tn.g['${b0}'] === 8`), 'PONTOS: 10 e 8'); ok(await H.ev(`P().strokes.length`) === 0, 'LOUSA: devolvida');
  // agora um bot desenha
  await H.ev(`act({t:'tcNext'})`); await wait(900); await foto('9-espera'); for (let i = 0; i < 40 && await H.ev(`G.phase`) !== 'draw'; i++) await wait(150); await wait(6500); await foto('10-adivinha');
  await H.ev(`(document.getElementById('tcIn').focus(), 1)`); await H.keyboard.type('batata'); await H.keyboard.press('Enter'); await wait(500); ok(await H.ev(`G.tn.feed.some(f => f.id === myId() && f.x === 'batata')`), 'PALPITE: vai para a mesa');
  await H.ev(`(TCD.w0 = TCD.w, TCD.w = 'guitarra', G.tn.feed.length)`); await H.keyboard.type('guitara'); await H.keyboard.press('Enter'); await wait(350); await foto('11-quase'); ok(await H.ev(`TC_ME.near && TC_ME.near.x === 'guitara'`), 'QUASE: avisa quem errou por pouco'); await H.ev(`(TCD.w = TCD.w0, 1)`);
  await H.keyboard.type(await H.ev('TCD.w')); await H.keyboard.press('Enter'); await wait(420); await foto('12-acertou'); ok(await H.ev(`!!document.querySelector('.tc-got')`), 'ACERTO: o campo vira o resultado');
  await wait(1200); ok(await T.ev(`TCM.L.length > 0 && TcView.all.size === 1`), 'TELAO: um quadro ao vivo');
  // perda: a TV perde um pedaço e pede tudo
  { const n = await H.ev('TCM.L.length'); await T.ev(`(TCM.s -= 3, TCM.L.pop(), window.__q0 = 0, 1)`); await H.ev(`(G.tn.d !== myId() && NET.peers.get('tvp') && hostMsg(NET.peers.get('tvp'), {k:'tcq'}), 1)`); await wait(500); ok(await T.ev('TCM.L.length') >= n, 'PERDA: pedindo de novo, o desenho volta inteiro'); }
  
  await H.ev(`(G.round = G.cfg.rounds, G.ti = G.order.length - 1, tcClose(G.tn.q), 1)`); await wait(1800); await foto('13-ultima'); await H.ev(`act({t:'tcNext'})`); await wait(3500); await foto('14-fim'); ok(await H.ev(`G.phase`) === 'end', 'FIM');
  await end(); if (bad) H.errs.push(bad + ' falhas'); await done(b, [H, T]);
})().catch(e => { console.log(e); process.exit(1); });
