// Teclado de mentira: troca o visualViewport por um que encolhe como o teclado do Android (330 px) e confere
// a escrita do Conexões (um par por vez e em cartas). Falha com ESPACO (sobra vão entre a caixa de texto e o teclado)
// e SALA (abrir a Sala com o teclado aberto, trocar de aba e fechar deixa a tela do jogo fora do lugar).
// Uso: node tests/teclado.js   (quadros tests/out/kb-*.png)
const { launch, phone, room, done } = require('./lib');
const fails = [];
const FAKE = `(() => { const et = new EventTarget(); const v = {k: 0}; const B = 839;
  Object.defineProperty(window, 'visualViewport', {value: Object.defineProperties(et, {height:{get(){ return B - v.k; }}, width:{get(){ return 412; }}, offsetTop:{get(){ return 0; }}, offsetLeft:{get(){ return 0; }}, scale:{get(){ return 1; }}})});
  window.__kb = h => { v.k = h || 0; et.dispatchEvent(new Event('resize')); }; })()`;
(async () => {
  const b = await launch(); const H = await phone(b, {}); await H.addInitScript(FAKE); await H.reload(); await H.waitForTimeout(1300);
  await room(H, 4);
  for (const lay of ['one','hand']){
    await H.ev(`startMode('con')`); await H.waitForTimeout(500);
    await H.ev(`act({t:'cfg',k:'lay',v:'${lay}'})`); await H.ev(`act({t:'start'})`); await H.waitForTimeout(4200);
    await H.ev(`act({t:'roll',k:1})`); await H.waitForTimeout(1800); await H.ev(`act({t:'go'})`); await H.waitForTimeout(900);
    const inp = await H.$('.mode input'); await inp.focus();
    await H.evaluate(() => window.__kb(330)); await H.waitForTimeout(600);
    const m = await H.evaluate(() => { const r = e => e && e.getBoundingClientRect(); const i = document.querySelector('.mode input'), M = document.querySelector('.mode');
      return {vv: visualViewport.height, mode: [Math.round(r(M).top), Math.round(r(M).bottom)], kbo: M.classList.contains('kbo'), input: i && Math.round(r(i).bottom), mf: (()=>{const f=M.querySelector('.mf'); return f && [Math.round(r(f).top), Math.round(r(f).bottom)]})()}; });
    console.log(lay, JSON.stringify(m)); if (m.input && m.vv - m.input > 40) fails.push(`ESPACO ${lay}: ${m.vv - m.input} px entre a caixa de texto e o teclado`);
    await H.shot('kb-'+lay);
    // teclado aberto: abre a Sala, troca de aba, fecha (o celular fecha o teclado quando o campo perde o foco)
    await H.ev(`openSheet('room','sala')`); await H.waitForTimeout(150); await H.evaluate(() => window.__kb(0)); await H.waitForTimeout(400);
    for (const t of ['modos','rodada','placar','sala']){ await H.click(`#tabs [data-tab="${t}"]`); await H.waitForTimeout(350); }
    await H.ev(`closeSheet()`); await H.waitForTimeout(1000);
    const z = await H.evaluate(() => { const M = document.querySelector('.mode'), r = M.getBoundingClientRect(), a = document.querySelector('#app').getBoundingClientRect(); return {mode: [Math.round(r.top), Math.round(r.bottom), getComputedStyle(M).display, M.hidden], app: [Math.round(a.top), Math.round(a.bottom)], modeStyle: M.getAttribute('style'), cls: M.className}; });
    console.log('  depois da Sala', JSON.stringify(z)); if (z.mode[2] === 'none' || z.mode[3] || z.mode[1] - z.mode[0] < 400) fails.push('SALA ' + lay); await H.shot('kb-'+lay+'-sala');
  }
  fails.forEach(f => console.log('FALHA', f));
  H.errs.push(...fails);   // done() sai com erro se houver falha
  await done(b, [H]);
})();
