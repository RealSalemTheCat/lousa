// Teclado de mentira: troca o visualViewport por um que encolhe como o teclado do Android (330 px) e confere
// a escrita do Conexões (um par por vez e em cartas). Falha com ESPACO (sobra vão entre a caixa de texto e o teclado)
// e SALA (abrir a Sala com o teclado aberto, trocar de aba e fechar deixa a tela do jogo fora do lugar).
// SALTO (ao abrir ou fechar o teclado, de uma vez ou em etapas, a caixa ou o par anda quase tudo num quadro só),
// LISTA (teclado fechado: o par cresce e empurra a lista dos 10 pares, ou sobra espaço e ele não cresce),
// CORTA (conceito cortado, com a palavra partida no meio ou por cima da caixa de texto ou dos pontinhos). CEL=360x740 troca o celular.
// Uso: node tests/teclado.js   (quadros tests/out/kb-*.png)
const { launch, phone, room, done } = require('./lib');
const fails = [];
const [CW, CH] = (process.env.CEL || '412x839').split('x').map(Number), TAG = process.env.CEL ? '-' + process.env.CEL : '';
const FAKE = `(() => { const et = new EventTarget(); const v = {k: 0}; const B = ${CH};
  Object.defineProperty(window, 'visualViewport', {value: Object.defineProperties(et, {height:{get(){ return B - v.k; }}, width:{get(){ return ${CW}; }}, offsetTop:{get(){ return 0; }}, offsetLeft:{get(){ return 0; }}, scale:{get(){ return 1; }}})});
  window.__kb = h => { v.k = h || 0; et.dispatchEvent(new Event('resize')); }; })()`;
(async () => {
  const b = await launch(); const H = await phone(b, {}); await H.addInitScript(FAKE); await H.reload(); await H.waitForTimeout(1300);
  await room(H, 4);
  for (const lay of ['one','hand']){
    await H.ev(`startMode('con')`); await H.waitForTimeout(500);
    await H.ev(`act({t:'cfg',k:'lay',v:'${lay}'})`); await H.ev(`act({t:'start'})`); await H.waitForTimeout(4200);
    await H.ev(`act({t:'roll',k:1})`); await H.waitForTimeout(1800); await H.ev(`act({t:'go'})`); await H.waitForTimeout(900);
    // teclado fechado: o par usa a sobra sem empurrar a lista
    const cl = await H.evaluate(() => { const o = document.querySelector('#cxOne'), c = document.querySelector('#cxCard'), big = c.classList.contains('hand') ? !!c.style.getPropertyValue('--hh') : +c.style.getPropertyValue('--cs') > 1;
      return {rola: o.scrollHeight - o.clientHeight, sobra: Math.round(o.getBoundingClientRect().bottom - document.querySelector('#cxMini').getBoundingClientRect().bottom), big}; });
    // conceito tão comprido que já ocupa a largura toda: em "um par por vez" não há como crescer
    if (lay === 'one' && await H.ev(`(() => { const c = $('#cxCard'), s = getComputedStyle(c), W = cxWordW(); return (c.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) - 10 - 14 * W) / (52 + 8 * W) < 1.03; })()`)) cl.sobra = 0;
    console.log(lay, 'fechado', JSON.stringify(cl)); if (cl.big ? cl.rola > 1 : cl.sobra > 60) fails.push(`LISTA ${lay}: ${JSON.stringify(cl)}`); await H.shot('kb-'+lay+TAG+'-fechado');
    const inp = await H.$('.mode input'); await inp.focus();
    // teclado mais baixo, que deixa sobra: mede a caixa, o par e a altura do cartão a cada quadro
    for (const [nm, et] of [['abre', [260]], ['fecha', [0]], ['abre em etapas', [90, 170, 230, 260]], ['fecha em etapas', [170, 90, 0]]]){
      const r = await H.evaluate(et => new Promise(res => { const y = s => document.querySelector(s).getBoundingClientRect(), out = [], t0 = performance.now();
        const f = () => { const t = performance.now() - t0; out.push([t, y('#cxIn').top, y('#cxFq > *').top, y('#cxCard').height]); if (t < 800) requestAnimationFrame(f); else res(out); };
        f(); et.forEach((h, i) => i ? setTimeout(() => window.__kb(h), i * 50) : window.__kb(h)); }), et);
      const pior = [1, 2, 3].map(j => { let m = 0, lo = 1e9, hi = -1e9; r.forEach((x, i) => { lo = Math.min(lo, x[j]); hi = Math.max(hi, x[j]); if (i) m = Math.max(m, Math.abs(x[j] - r[i-1][j]) / Math.max(1, (x[0] - r[i-1][0]) / 16.7)); }); return [Math.round(m), Math.round(hi - lo)]; });
      console.log(lay, nm, 'maior passo/percurso', JSON.stringify(pior)); if (pior.some(([m, d]) => m > Math.max(14, d * .3))) fails.push(`SALTO ${lay} ${nm}: ${JSON.stringify(pior)}`);
    }
    await H.evaluate(() => window.__kb(330)); await H.waitForTimeout(900);
    const m = await H.evaluate(() => { const r = e => e && e.getBoundingClientRect(); const i = document.querySelector('.mode input'), M = document.querySelector('.mode');
      return {vv: visualViewport.height, mode: [Math.round(r(M).top), Math.round(r(M).bottom)], kbo: M.classList.contains('kbo'), input: i && Math.round(r(i).bottom), mf: (()=>{const f=M.querySelector('.mf'); return f && [Math.round(r(f).top), Math.round(r(f).bottom)]})()}; });
    console.log(lay, JSON.stringify(m)); if (m.input && m.vv - m.input > 40) fails.push(`ESPACO ${lay}: ${m.vv - m.input} px entre a caixa de texto e o teclado`);
    // os conceitos cabem inteiros entre os pontinhos e a caixa de texto (com o aviso de repetida também)
    const fits = async nm => { const c = await H.evaluate(() => { const q = s => document.querySelector(s).getBoundingClientRect(), top = Math.max(q('#cxDots').bottom, q('#cxOne').top), bot = q('#cxIn').top, out = [];
        // palavra partida no meio ("Aplicativ" + "o"): uma palavra só ocupando duas linhas
        const partida = t => { const n = t.firstChild; return [...n.data.matchAll(/\S+/g)].some(m => { const g = document.createRange(); g.setStart(n, m.index); g.setEnd(n, m.index + m[0].length); return g.getClientRects().length > 1; }); };
        document.querySelectorAll('#cxFq .cxp, #cxFq .cxpc').forEach(e => { const r = e.getBoundingClientRect(), t = e.querySelector('b');
          if (r.top < top - 1 || r.bottom > bot + 1 || r.left < 0 || r.right > innerWidth || t.scrollWidth > t.clientWidth + 1 || partida(t)) out.push(t.textContent + ' ' + [r.left, r.top, r.right, r.bottom].map(Math.round)); });
        const w = q('.cxwarn'); if (w.height && w.bottom > visualViewport.height) out.push('aviso atrás do teclado'); return out; });
      if (c.length) fails.push(`CORTA ${lay} ${nm}: ${c.join(' | ')}`); };
    for (let p = 0; p < 10; p++){ await H.ev(`cxGo(${p}, 1)`); await H.waitForTimeout(280); await fits('par ' + (p + 1)); }
    await H.shot('kb-'+lay+TAG);
    await H.ev(`MV.cxa[1] = 'Festa junina'`); await H.ev(`cxGo(0, 1)`); await inp.fill('Festa junina'); await H.waitForTimeout(700); await fits('com aviso'); await H.shot('kb-'+lay+TAG+'-aviso');
    // teclado aberto: abre a Sala, troca de aba, fecha (o celular fecha o teclado quando o campo perde o foco)
    await H.ev(`openSheet('room','sala')`); await H.waitForTimeout(150); await H.evaluate(() => window.__kb(0)); await H.waitForTimeout(400);
    for (const t of ['modos','rodada','placar','sala']){ await H.click(`#tabs [data-tab="${t}"]`); await H.waitForTimeout(350); }
    await H.ev(`closeSheet()`); await H.waitForTimeout(1000);
    const z = await H.evaluate(() => { const M = document.querySelector('.mode'), r = M.getBoundingClientRect(), a = document.querySelector('#app').getBoundingClientRect(); return {mode: [Math.round(r.top), Math.round(r.bottom), getComputedStyle(M).display, M.hidden], app: [Math.round(a.top), Math.round(a.bottom)], modeStyle: M.getAttribute('style'), cls: M.className}; });
    console.log('  depois da Sala', JSON.stringify(z)); if (z.mode[2] === 'none' || z.mode[3] || z.mode[1] - z.mode[0] < 400) fails.push('SALA ' + lay); await H.shot('kb-'+lay+TAG+'-sala');
  }
  fails.forEach(f => console.log('FALHA', f));
  H.errs.push(...fails);   // done() sai com erro se houver falha
  await done(b, [H]);
})();
