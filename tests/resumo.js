// Resumo do jogador: abre pelo placar da rodada e pelo pódio dos cinco jogos, fecha de cada jeito (Pronto, fundo escuro,
// voltar do celular, arrastar) e confere que a pessoa volta para onde estava. Falha com VOLTA (foi para a lousa ou outra tela),
// ROLOU (a tela voltou em outra altura), REFEZ (a tela do jogo foi escondida ou refeita, e o pódio recomeçaria) e
// SALA (aberto pela aba Placar da Sala, não voltou para ela), PULA (trocar de jogador moveu a janela ou a fila),
// CORTA (contorno do escolhido cortado ou fora da vista, ou cartão por baixo da fila), AVATAR (ícone do cartão pequeno ou de outra cor) e
// SOME (a janela sumiu sem animação de saída). PANES=center|side com CEL=1280x800 testa a tela grande. Uso: node tests/resumo.js   (quadros tests/out/pv-*.png)
const { launch, phone, room, done } = require('./lib');
const fails = [], W = (H, ms) => H.waitForTimeout(ms);
const CLOSE = {
  pronto: H => H.click('#doneBtn'),
  fundo: H => H.mouse.click(200, 4),
  voltar: H => H.evaluate(() => history.back()),
  arrastar: async H => { const r = await H.locator('#sheetTitle').boundingBox(); const x = r.x + 10, y = r.y + r.height / 2;
    await H.mouse.move(x, y); await H.mouse.down(); for (let i = 1; i <= 8; i++) await H.mouse.move(x, y + i * 25); await H.mouse.up(); },
};
const st = H => H.ev(`({win, gtab, open: modeOpen(), hidden: modeEl.hidden, min: modeMin, phase: G.phase, sc: Math.round((modeEl.querySelector('.mb') || {}).scrollTop || 0)})`);
// toca em cada jogador da fila: janela e fila paradas, contorno inteiro, ícone do cartão proporcional
async function swap(H, nome){
  const m = () => H.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), s = r('#sheet'), w = r('.pv-who'), on = r('.pv-who .on'), a = document.querySelector('.pv-hd .mav'), v = a.querySelector('svg');
    return {h: [s.top, s.height, w.top].map(Math.round).join(), cut: r('.pv-hd').top < r('.pv-top').bottom - .5 || on.top - 2.3 < w.top || on.bottom + 2.3 > w.bottom || on.left - 2.3 < w.left || on.right + 2.3 > w.right,
      av: v && (v.getBoundingClientRect().width / a.getBoundingClientRect().width < .5 || getComputedStyle(v).color !== getComputedStyle(a).color || getComputedStyle(a).color !== getComputedStyle(document.querySelector('.pv-who .on .mav')).color)}; });
  const L = H.locator('.pv-who [data-pv]'), n = await L.count(), h0 = (await m()).h;
  for (let i = n - 1; i >= 0; i--){ await L.nth(i).click(); await W(H, 60); const a = await m(); await W(H, 440); const z = await m();
    if (a.h !== h0 || z.h !== h0) fails.push(`PULA ${nome} jogador ${i}: ${h0} para ${a.h} / ${z.h}`);
    if (z.cut) fails.push(`CORTA ${nome} jogador ${i}`); if (z.av) fails.push(`AVATAR ${nome} jogador ${i}`); }
}
// quanto da saída já andou, a cada quadro (0 = parada, 1 = fora)
const exit = H => H.evaluate(() => new Promise(ok => { const s = document.querySelector('#sheet'), b = document.body, L = [], t = performance.now();
  const f = () => { const an = s.getAnimations().find(a => a.effect.getKeyframes().some(k => k.translate && k.translate !== '0px')); L.push(!an && !b.classList.contains('settings') ? 1 : an ? +(an.effect.getComputedTiming().progress || 0).toFixed(2) : 0); performance.now() - t < 340 ? requestAnimationFrame(f) : ok(L); }; f(); }));
// abre o resumo do último da lista (com a tela rolada) e fecha
async function game(H, nome, how, shot){
  if (process.env.PANES && (how === 'arrastar' || how === 'fundo')) how = 'pronto';
  await H.ev(`(() => { const L = modeEl.querySelectorAll('[data-pv]'); L[L.length - 1].scrollIntoView({block:'center'}); window.__nd = L[0]; window.__hid = 0;
    window.__mo && window.__mo.disconnect(); window.__mo = new MutationObserver(() => { if (modeEl.hidden) window.__hid++; }); window.__mo.observe(modeEl, {attributes:true, attributeFilter:['hidden']}); return 1; })()`);
  await W(H, 250); const a = await st(H);
  if (shot) await H.shot(`pv-${nome}-1antes`);
  await H.locator('.mode [data-pv]').last().click(); await W(H, 600);
  if ((await st(H)).win !== 'pv'){ fails.push(`ABRE ${nome}: o resumo não abriu`); return; }
  a.sc = (await st(H)).sc; // o toque pode ter rolado a lista até o jogador
  if (shot) await H.shot(`pv-${nome}-2resumo`);
  await swap(H, nome);   // trocar de jogador não move nada nem muda o caminho de volta
  await CLOSE[how](H); const L = await exit(H); await W(H, 900);
  if (how !== 'arrastar' && !L.some(x => x > 0 && x < 1)) fails.push(`SOME ${nome} (${how}): ${L.join(' ')}`); const z = await st(H);
  if (shot) await H.shot(`pv-${nome}-3depois`);
  const same = await H.ev(`window.__nd.isConnected && !window.__hid`);
  console.log(nome, how, JSON.stringify(z));
  if (z.win || z.hidden || !z.open || z.phase !== a.phase) fails.push(`VOLTA ${nome} (${how}): ${JSON.stringify(z)}`);
  else { if (Math.abs(z.sc - a.sc) > 2) fails.push(`ROLOU ${nome} (${how}): ${a.sc} para ${z.sc}`); if (!same) fails.push(`REFEZ ${nome} (${how})`); }
  await H.ev(`(closeSheet(), modeMin = false, renderMode(), 1)`); await W(H, 300);
}
// abre pela aba Placar da Sala e fecha: volta para a mesma aba, na mesma altura
async function sala(H, nome, how, shot){
  if (process.env.PANES && how === 'arrastar') return; if (process.env.PANES === 'side' && how === 'fundo') how = 'pronto';   // ao lado não há fundo escuro
  await H.ev(`openSheet('room','placar')`); await W(H, 600);
  const L = H.locator('#sheet [data-pv]'); if (!await L.count()){ fails.push(`SALA ${nome}: sem jogadores para tocar`); return; }
  await L.last().scrollIntoViewIfNeeded(); await W(H, 100); const s0 = await H.ev('sheetBody.scrollTop'), o0 = await H.ev('modeOpen()');
  await L.last().click(); await W(H, 600); await CLOSE[how](H); await W(H, 900);
  const z = await st(H), s1 = await H.ev('sheetBody.scrollTop'), vis = await H.ev(`(() => { const r = $('#sheet').getBoundingClientRect(); return r.top < innerHeight / 2 && (r.bottom > innerHeight - 40 || innerWidth > 899); })()`);
  if (shot) await H.shot(`pv-${nome}-4sala`);
  console.log(nome, 'sala', how, JSON.stringify(z), s0, s1);
  if (z.win !== 'room' || z.gtab !== 'placar' || !vis) { fails.push(`SALA ${nome} (${how}): ${JSON.stringify(z)}`); await H.ev(`(closeSheet(), modeMin = false, renderMode(), 1)`); return; }
  if (Math.abs(s1 - s0) > 2) fails.push(`ROLOU ${nome} sala (${how}): ${s0} para ${s1}`);
  await CLOSE[how](H); await W(H, 700); const f = await st(H);
  if (f.win || f.open !== o0) fails.push(`VOLTA ${nome} depois da Sala (${how}): ${JSON.stringify(f)}`);
  await H.ev(`(closeSheet(), modeMin = false, renderMode(), 1)`); await W(H, 300);
}
(async () => {
  const b = await launch(), H = await phone(b); if (process.env.PANES) await H.ev(`(S.g.panes = '${process.env.PANES}', save(), applyTheme(), 1)`); const all = Object.keys(CLOSE);
  await H.ev('PF.fail = 1');   // aqui valem as telas do fim simples; o resumo aberto pela final em 3D é do final.js
  await room(H, 10);   // mesa de 11: as listas rolam
  // Conexões: os quatro jeitos de fechar no placar; nos outros jogos, um de cada
  await H.ev(`labRun('end')`); await W(H, 800); await H.ev(`(G.phase = 'score', gPush(), 1)`); await W(H, 1500);
  for (const h of all) await game(H, 'con-placar', h, h === 'pronto');
  for (const h of all) await sala(H, 'con', h, h === 'pronto');
  await H.ev(`(G.phase = 'end', G.v0 = Date.now() - 20000, gPush(), 1)`); await W(H, 1200); await game(H, 'con-fim', 'voltar');
  // Adedonha
  await H.ev(`startMode('stop')`); await W(H, 500); await H.ev(`act({t:'start'})`); await W(H, 7000); await H.ev(`act({t:'go'})`); await W(H, 900);
  await H.ev(`stopNow(NET.roster[1].id)`); await W(H, 5000); await H.ev(`(G.ci = G.final.length - 1, act({t:'ci', d:1}), 1)`); await W(H, 2500);
  await game(H, 'stop-placar', 'pronto', true); await sala(H, 'stop', 'fundo');
  await H.ev(`act({t:'finish'})`); await W(H, 7000); await game(H, 'stop-fim', 'arrastar');
  // Segue o Fluxo: conferência (tabela), intervalo e fim; na escrita, o placar abre pela Sala
  await H.ev(`startMode('fluxo')`); await W(H, 600); await H.ev(`act({t:'start'})`); await W(H, 2200);
  await sala(H, 'fluxo-escrita', 'pronto');
  await H.ev(`(txt.textContent='Pizza', P().text='Pizza', myContentChanged(), 1)`); await H.ev(`setReady(true)`);
  for (let i = 0; i < 40 && await H.ev('G.phase') === 'write'; i++){ await W(H, 700); if (await H.ev(`roomPlayers().every(r=>r.ready||r.spect)`)) await H.ev('revealAll()'); }
  for (let i = 0; i < 40 && await H.ev('G.phase') !== 'judge'; i++) await W(H, 500);
  await W(H, 1500); await H.ev(`presenting && exitPresent()`); await W(H, 1500);
  // a correnteza termina antes: ao assentar, o palco encolhe e a rolagem se acerta sozinha para nada pular na tela
  await H.ev('(flxEnd(true), 1)'); await W(H, 700); await game(H, 'fluxo-conferencia', 'fundo');
  await H.ev(`act({t:'confirm'})`); await W(H, 2500); await game(H, 'fluxo-intervalo', 'pronto', true);
  await H.ev(`(G.left = 0, G.phase = 'end', G.v0 = Date.now() - 20000, gPush(), 1)`); await W(H, 1500); await game(H, 'fluxo-fim', 'voltar');
  // Rabisco
  await H.ev(`labRun('rsend')`); await W(H, 2500); await H.ev(`(G.phase = 'recap', gPush(), 1)`); await W(H, 1500);
  await game(H, 'rabisco-placar', 'pronto', true); await sala(H, 'rabisco', 'pronto');
  await H.ev(`(G.phase = 'end', G.v0 = Date.now() - 20000, gPush(), 1)`); await W(H, 1500); await game(H, 'rabisco-fim', 'fundo');
  // Super Senha: o resumo abre pelo pódio
  await H.ev(`labRun('ssend')`); await W(H, 12000);   // o pódio rola sozinho até os destaques; espera ele parar
  if (await H.locator('.mode [data-pv]').count()) await game(H, 'senha-fim', 'pronto', true); else console.log('senha-fim: pódio sem toque');
  fails.forEach(f => console.log('FALHA', f)); H.errs.push(...fails);
  await done(b, [H]);
})();
