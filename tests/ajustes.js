// Fechar Ajustes, Tema e Jogador no meio de uma partida do Conexões devolve a pessoa ao jogo, de qualquer jeito de fechar.
// Falha com VOLTA (ficou na lousa ou em outra tela), TEXTO (perdeu o que estava digitado), TOQUES (tocar várias vezes no X
// marcou Pronto, abriu a tela cheia ou começou a escrever), FASE (o jogo andou e a janela ficou aberta escondida atrás dele)
// e LOUSA (quem minimizou o jogo por conta própria não continuou na lousa). Uso: node tests/ajustes.js   (quadros tests/out/aj-*.png)
const { launch, phone, room, done } = require('./lib');
const fails = [], W = (H, ms) => H.waitForTimeout(ms);
const mid = async (H, s) => { const r = await H.locator(s).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
const CLOSE = {
  x: H => H.click('#doneBtn'),
  fundo: async H => H.touchscreen.tap(200, await H.ev('win') === 'player' ? 4 : 200),   // a lousa atrás ou o fundo escuro
  voltar: H => H.evaluate(() => history.back()),
  arrastar: async H => { const [x, y] = await mid(H, '#sheetTitle'); await H.mouse.move(x, y); await H.mouse.down(); for (let i = 1; i <= 8; i++) await H.mouse.move(x, y + i * 25); await H.mouse.up(); },
};
const OPEN = {
  settings: async H => { await H.click('#moreBtn'); await H.click('#settingsBtn'); },
  theme: H => H.click('#themeBtn'),
  player: H => H.click('#playerBtn'),
};
const st = H => H.ev(`({win, open: modeOpen(), vis: !modeEl.hidden, min: modeMin, pres: presenting, ed: !!editing, rdy: !!NET.myReady, net: NET.phase, phase: G.phase, inp: (modeEl.querySelector('input') || {}).value})`);
const ok = z => !z.win && z.open && z.vis && !z.pres && !z.ed && !z.rdy && z.net === 'writing';
(async () => {
  const b = await launch(), H = await phone(b); await room(H, 3);
  await H.ev(`startMode('con')`); await W(H, 500); await H.ev(`act({t:'cfg',k:'lay',v:'one'})`); await H.ev(`act({t:'start'})`); await W(H, 4200);
  await H.ev(`act({t:'roll',k:1})`); await W(H, 1800); await H.ev(`act({t:'go'})`); await W(H, 900);
  await H.locator('.mode input').fill('Festa junina');
  for (const w of Object.keys(OPEN)) for (const how of Object.keys(CLOSE)){
    await OPEN[w](H); await W(H, 550); const a = await st(H); if (a.win !== w || a.vis) fails.push(`ABRE ${w}: ${JSON.stringify(a)}`);
    await CLOSE[how](H); await W(H, 650); const z = await st(H); console.log(w, how, JSON.stringify(z));
    if (!ok(z)) fails.push(`VOLTA ${w} (${how}): ${JSON.stringify(z)}`); else if (z.inp !== 'Festa junina') fails.push(`TEXTO ${w} (${how}): ${z.inp}`);
    if (w === 'settings' && how === 'x') await H.shot('aj-voltou');
    await H.ev(`(closeSheet(), modeMin = false, renderMode(), 1)`); await W(H, 200);   // uma falha não atrapalha a próxima
  }
  // Tema aberto por cima dos Ajustes e a Sala depois dele: ainda volta ao jogo
  await OPEN.settings(H); await W(H, 300); await H.ev(`openSheet('theme')`); await W(H, 300); await H.ev(`openSheet('room','sala')`); await W(H, 500); await CLOSE.x(H); await W(H, 600);
  { const z = await st(H); if (!ok(z)) fails.push('VOLTA trocando de janela: ' + JSON.stringify(z)); }
  // toques a mais no X, com o jogo atrás e com a lousa atrás
  const taps = async () => { await OPEN.settings(H); await W(H, 550); const [x, y] = await mid(H, '#doneBtn'); for (let i = 0; i < 4; i++){ await H.touchscreen.tap(x, y); await W(H, 130); } await W(H, 1500); return st(H); };
  { const z = await taps(); console.log('toques', JSON.stringify(z)); if (!ok(z)) fails.push('TOQUES no jogo: ' + JSON.stringify(z)); }
  await H.ev(`(modeMin = true, renderMode(), 1)`); await W(H, 400);
  { const z = await taps(); console.log('toques na lousa', JSON.stringify(z)); if (z.win || z.open || !z.min) fails.push('LOUSA ' + JSON.stringify(z)); if (z.pres || z.ed || z.rdy || z.net !== 'writing') fails.push('TOQUES na lousa: ' + JSON.stringify(z)); }
  await H.ev(`(modeMin = false, renderMode(), 1)`); await W(H, 400);
  // o tempo acaba com os Ajustes abertos
  await OPEN.settings(H); await W(H, 400); await H.ev(`(TM.end = Date.now() + 200, 1)`); await W(H, 2500);
  { const z = await st(H); console.log('fase', JSON.stringify(z)); if (z.win || !z.vis || z.phase === 'write') fails.push('FASE ' + JSON.stringify(z)); await H.shot('aj-fase'); }
  fails.forEach(f => console.log('FALHA', f)); H.errs.push(...fails);
  await done(b, [H]);
})();
