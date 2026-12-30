// Teclado do iPhone de mentira: a página continua do tamanho da tela e só o visualViewport encolhe (no Android a página encolhe junto).
// Abre toda tela com campo de texto, põe o teclado e falha com:
//  APERTO  a lista de campos fica com menos de dois campos à vista (Adedonha) ou de 100 px
//  ESCONDE o campo aberto fica atrás do teclado ou fora da tela
//  PAGINA  um arraste que o iPhone usaria para mover a página inteira (título, rodapé, lista curta, lista já na ponta)
//  ROLA    arrastar a lista, o título ou o rodapé não rola a lista
//  PUXA    a lista volta sozinha para o campo enquanto a pessoa rola
//  FOLGA   título e rodapé encolhem com espaço sobrando
//  VOLTA   depois de fechar o teclado, ou com a página ampliada, a tela do jogo não ocupa o lugar dela
// O que só o aparelho prova está em tests/quedas-manual.md. Uso: node tests/iphone.js   (quadros tests/out/ip-*.png; SCH=light; TELA=0 a 3 roda um tamanho só)
const { launch, phone, room, done, wait } = require('./lib');
const TELAS = [[375, 553, 260], [390, 664, 290], [390, 797, 336], [430, 750, 306]]; // iPhone SE e 13 no Safari; 13 na tela de início; 15 Pro Max no Safari (medidas aproximadas)
const fake = (W, HH) => `(() => { const et = new EventTarget(), v = window.__v = {k: 0, o: 0, z: 1};
  Object.defineProperty(window, 'visualViewport', {value: Object.defineProperties(et, {height:{get(){ return (${HH} - v.k) / v.z; }}, width:{get(){ return ${W} / v.z; }}, offsetTop:{get(){ return v.o; }}, offsetLeft:{get(){ return 0; }}, scale:{get(){ return v.z; }}})});
  window.__kb = (k, o, z) => { v.k = k || 0; v.o = o || 0; v.z = z || 1; et.dispatchEvent(new Event('resize')); et.dispatchEvent(new Event('scroll')); };
  // o app segurou o arraste (e a página não anda) ou deixou para o navegador?
  window.__mv = []; addEventListener('touchmove', e => window.__mv.push(e.defaultPrevented ? 1 : 0), {passive: true}); })()`;
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1';
(async () => {
  const b = await launch(), fails = [], pages = [];
  for (const [W, HH, KB] of TELAS.filter((_, i) => !process.env.TELA || +process.env.TELA === i)){
    const tg = `${W}x${HH}`, F = (k, t) => { fails.push(`${k} ${tg} ${t}`); };
    const H = await phone(b, { scheme: process.env.SCH || 'dark', ctx: { viewport: { width: W, height: HH }, userAgent: UA } }); pages.push(H);
    await H.addInitScript(fake(W, HH)); await H.reload(); await H.waitForTimeout(1200);
    const C = await H.context().newCDPSession(H), kb = (...a) => H.evaluate(a => window.__kb(...a), a);
    const drag = async (x, y, dy, segura) => { await H.evaluate(() => { window.__mv = []; }); const P = yy => [{ x, y: yy }];
      await C.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: P(y) });
      for (let i = 1; i <= 8; i++){ await C.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: P(y + dy * i / 8) }); await wait(16); }
      if (segura) await wait(segura); await C.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await wait(350);
      return H.evaluate(() => window.__mv.length && window.__mv.every(v => v)); };
    const box = s => H.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { t: r.top, b: r.bottom, h: r.height, x: r.left + r.width / 2, y: r.top + r.height / 2, sc: e.scrollTop, max: e.scrollHeight - e.clientHeight }; }, s);
    const ev = async (x, ms = 700) => { await H.ev(`(${x}, 1)`); await H.waitForTimeout(ms); };
    // abre o campo com o teclado e confere que ele fica à vista
    const campo = async (nome, sel, off = 0) => {
      if (!await H.$(sel)){ F('ESCONDE', nome + ': campo não existe'); return; }
      await H.focus(sel); await kb(KB, off); await H.waitForTimeout(750); const r = await box(sel);
      if (r.t < off - 1 || r.b > off + HH - KB + 1) F('ESCONDE', `${nome}: campo em ${Math.round(r.t)}-${Math.round(r.b)}, visível ${off}-${off + HH - KB}`);
      const cob = await H.evaluate(([s, y0, y1]) => { const e = document.querySelector(s), r = e.getBoundingClientRect(), o = document.elementFromPoint(r.left + r.width / 2, Math.max(y0, Math.min(y1, r.top + r.height / 2))); return o && o !== e && !e.contains(o) && !o.contains(e) ? o.className || o.tagName : ''; }, [sel, off, off + HH - KB]); if (cob) F('ESCONDE', `${nome}: coberto por ${cob}`);
      await H.shot(`ip-${nome}-${tg}`); };
    const fecha = async () => { await H.evaluate(() => document.activeElement && document.activeElement.blur()); await kb(0); await H.waitForTimeout(1000); };
    // título e rodapé não movem a página; com lista para rolar, rolam a lista
    const zonas = async nome => { const mb = await box('.mode .mb'); if (!mb) return; console.log(tg, nome, 'lista à vista', Math.round(mb.h), 'para rolar', mb.max);
      if (mb.h < 100) F('APERTO', `${nome}: lista com ${Math.round(mb.h)} px`);
      for (const z of ['.mode .mh .mt', '.mode .mf']){ const r = await box(z); if (!r || !r.h) continue;
        await H.evaluate(() => { document.querySelector('.mode .mb').scrollTop = 0; }); if (!await drag(z.endsWith('mf') ? 12 : r.x, r.y, -60)) F('PAGINA', `${nome} ${z}`);
        const s = await box('.mode .mb'); if (mb.max > 60 && s.sc < 40) F('ROLA', `${nome} ${z}: andou ${Math.round(s.sc)}`); }
      // uma sugestão dos bots pode chegar no meio e a lista deixar de estar no fim: aí vale tentar de novo
      let fim = false; for (let i = 0; i < 3 && !fim; i++){ const alt = () => H.evaluate(() => document.querySelector('.mode .mb').scrollHeight), a = await alt();
        await H.evaluate(() => { const m = document.querySelector('.mode .mb'); m.scrollTop = m.scrollHeight; }); const p = await box('.mode .mb');
        fim = await drag(6, p.b - 20, -50); if (!fim && await alt() === a) break; }
      if (!fim) F('PAGINA', nome + ': lista já no fim'); };
    const inteira = async nome => { const m = await box('.mode'); if (Math.abs(m.b - HH) > 1 || m.t > 64) F('VOLTA', `${nome}: jogo em ${Math.round(m.t)}-${Math.round(m.b)} de ${HH}`); };

    await campo('jogador-lousa', '#txt, .txt').catch(() => {}); await fecha();
    await ev(`(S.g.netMode = 'online', openJoinOnline())`, 900); await campo('codigo', '#nvCode'); await fecha(); await ev('nvClose()');
    await room(H, 4);
    // Adedonha: sugestão de categoria e escrita
    await ev(`startMode('stop')`, 900);
    if (await H.$('#catIn')){ await campo('stop-categoria', '#catIn'); await zonas('stop-categoria'); await fecha(); }
    await ev(`(G.cfg.time = 0, act({t:'start'}))`, 5500); await ev(`act({t:'go'})`, 900);
    const ult = await H.ev('G.final.length') - 1;
    await campo('stop-escrita', '[data-ans="2"]'); await zonas('stop-escrita');
    const ct = await H.evaluate(() => { const g = document.createRange(); g.selectNodeContents(document.querySelector('#mFill')); const r = g.getBoundingClientRect(), n = document.querySelector('.mode .mf > button').getBoundingClientRect(); return r.bottom <= n.top ? 0 : Math.round(r.right - n.left); }); if (ct > 0) F('APERTO', `stop: a contagem entra ${ct} px no botão`);
    // título e rodapé só encolhem quando falta espaço
    const min = await H.evaluate(() => document.querySelector('.mode').classList.contains('kb-min')); if (min !== HH - KB < 405) F('FOLGA', `stop: ${min ? 'encolheu com espaço sobrando' : 'não encolheu'}`);
    const mb = await box('.mode .mb'), an = await box('.ans'); if (mb.h < an.h * 2 - 4) F('APERTO', `stop: ${Math.round(mb.h)} px para campos de ${Math.round(an.h)}`);
    await H.evaluate(() => { document.querySelector('.mode .mb').scrollTop = 0; }); await drag(W / 2, mb.b - 12, -90); let s = await box('.mode .mb'); if (s.sc < 40) F('ROLA', 'stop: arrastar a partir de um campo andou ' + Math.round(s.sc));
    for (let i = 0; i <= ult; i++) await campo('stop-campo', `[data-ans="${i}"]`);
    for (let i = 0; i < ult; i++){ if (!i) await campo('stop-campo', '[data-ans="0"]'); await H.press(`[data-ans="${i}"]`, 'Enter'); await H.waitForTimeout(450); const r = await box(`[data-ans="${i + 1}"]`), m = await box('.mode .mb'); if (r.t < m.t || r.b > m.b) F('ESCONDE', 'stop: Próximo no campo ' + (i + 2)); }
    // toca num campo e já rola: a lista não pode voltar para ele
    await H.focus('[data-ans="0"]'); await H.waitForTimeout(500); await H.focus('[data-ans="1"]'); await H.waitForTimeout(60); await drag(6, mb.b - 12, -100); const p0 = (await box('.mode .mb')).sc; await H.waitForTimeout(600); s = await box('.mode .mb'); if (p0 < 30 || Math.abs(s.sc - p0) > 30) F('PUXA', `stop: ${Math.round(p0)} virou ${Math.round(s.sc)}`);
    await campo('stop-deslocada', '[data-ans="4"]', 60);   // o iPhone já tinha empurrado a página 60 px
    await fecha(); await inteira('stop'); await kb(24); await H.waitForTimeout(300); await inteira('stop, iOS 26 com 24 px a menos'); await kb(0, 0, 1.4); await H.waitForTimeout(300); await inteira('stop ampliado');
    await kb(0); await H.waitForTimeout(300); if (await drag(W / 2, HH / 2, -40)) F('ROLA', 'teclado fechado: o app segurou o arraste');
    await ev('endMode()', 900);
    // Conexões nas três disposições
    for (const lay of ['list', 'one', 'hand']){ await ev(`startMode('con')`); await ev(`(act({t:'cfg', k:'lay', v:'${lay}'}), act({t:'start'}))`, 4200); await ev(`act({t:'roll', k:1})`, 1800); await ev(`act({t:'go'})`, 900);
      await campo('con-' + lay, lay === 'list' ? '[data-cxa="4"]' : '#cxIn'); await zonas('con-' + lay); await fecha(); await inteira('con-' + lay); await ev('endMode()', 900); }
    // Rabisco: saco preto, palavra da carta e palpite
    await ev(`startMode('rabisco')`); await ev(`(act({t:'cfg', k:'src', v:'bag'}), act({t:'start'}))`, 900); await campo('rs-saco', '#rsBagIn'); await zonas('rs-saco'); await fecha(); await inteira('rs-saco'); await ev('endMode()', 900);
    await ev(`startMode('rabisco')`); await ev(`(act({t:'cfg', k:'src', v:'cards'}), act({t:'start'}))`, 900); await campo('rs-palavra', '#rsDealIn'); await zonas('rs-palavra'); await fecha(); await ev('endMode()', 900);
    // Riscão: o palpite
    await ev(`(ssBank(), startMode('traco'))`, 900); await ev(`(S.g.dev = true, labRun('tcquase'), 1)`, 6500); await campo('traco-palpite', '#tcIn'); await zonas('traco-palpite'); await fecha(); await ev('endMode()', 900);
    // Super Senha: nomes, saco preto, encomenda e palavras banidas
    await ev(`startMode('senha')`, 1200); await ev(`(G.cfg.room = 'off', gPush())`); if (await H.$('#ssNmIn')){ await campo('ss-nome', '#ssNmIn'); await zonas('ss-nome'); await fecha();
      const v = await H.evaluate(() => ['.pd-b', '.cj-b'].filter(q => { const e = document.querySelector('.mode ' + q); return !e || e.offsetHeight < 40 || getComputedStyle(e).opacity < 1; })); if (v.length) F('VOLTA', 'ss-nome: não voltou ' + v); }
    await ev(`numBox({title:'Tempo', v:60, min:10, max:300, unit:'segundos', onOk(){}})`); await campo('numero', '.cfm-n');
    const ok = await box('#cfm [data-c="ok"]'); if (ok.b > HH - KB) F('ESCONDE', 'numero: botão OK atrás do teclado'); await fecha(); await H.click('#cfm [data-c="no"]'); await H.waitForTimeout(300);
    await ev(`(S.g.ssBan = Array.from({length:30}, (_, i) => ({w:'palavra' + i, c:'Animais', q:'h', at:Date.now()})), ssBanOpen())`); await campo('ss-banidas', '.ss-bnin');
    const w = await box('.ss-bnwin'); if (w.b > HH - KB + 1 || w.t < 0) F('ESCONDE', `ss-banidas: janela em ${Math.round(w.t)}-${Math.round(w.b)}`);
    const bn = await box('.ss-bnbd'); if (bn.h < 60) F('APERTO', 'ss-banidas: ' + Math.round(bn.h)); await drag(W / 2, bn.b - 10, -60); s = await box('.ss-bnbd'); if (s.sc < 25) F('ROLA', 'ss-banidas'); await fecha(); await ev('ssBanClose()');
    await ev(`(S.g.ssUsed = Array.from({length:30}, (_, i) => 'palavra' + i), hsOpen())`); await campo('ja-sairam', '#hsW .ss-bnin');
    const hw = await box('#hsW .ss-bnwin'); if (hw.b > HH - KB + 1 || hw.t < 0) F('ESCONDE', `ja-sairam: janela em ${Math.round(hw.t)}-${Math.round(hw.b)}`); await fecha(); await ev('hsClose()');
    await ev('endMode()', 900);
    // nome do jogador, na folha que sobe
    await ev(`openSheet('player')`, 900); if (await H.$('#nameIn')){ await campo('nome', '#nameIn'); const sh = await box('.sheet'); if (sh.b > HH - KB + 1) F('ESCONDE', 'nome: folha atrás do teclado'); } await fecha(); await ev('closeSheet()');
  }
  fails.forEach(f => console.log('FALHA', f)); pages[0].errs.push(...fails); await done(b, pages);
})();
