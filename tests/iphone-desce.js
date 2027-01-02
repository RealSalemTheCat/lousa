// A tela que desce no iPhone: o teclado já fechou, mas o Safari continua dizendo que a parte visível está mais embaixo
// (visualViewport.offsetTop preso em 24 ou 47 px) ou que a tela encolheu. O app acreditava e descia inteiro, com os botões para fora.
// Falhas conhecidas do iOS 26 e 27: developer.apple.com/forums/thread/800125 e bugs.webkit.org 329518. Falha com:
//  DESCE   a tela (lousa ou jogo) fica fora do lugar com o teclado fechado
//  VOLTA   depois de minimizar, girar ou receber aviso, a tela não se acerta sozinha
//  SEGUE   com o teclado aberto, ou com a página presa de verdade, a tela deixa de acompanhar a parte visível
//  BORDA   o jogo cobre a barra do alto quando o iPhone reserva espaço para a barra de status
//  BRIGA   o app fica tentando mexer na página sem parar
// Uso: node tests/iphone-desce.js   (quadros tests/out/ipd-*.png; SCH=light)
const { launch, phone, room, done } = require('./lib');
const W = 390, HH = 797, KB = 336, UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1';
// h = quanto a parte visível perdeu, o = deslocamento que o Safari informa, y = rolagem da página, gruda = a rolagem não volta a 0
const fake = `(() => { const et = new EventTarget(), v = window.__v = {h: 0, o: 0, y: 0, gruda: false, n: 0};
  Object.defineProperty(window, 'visualViewport', {value: Object.defineProperties(et, {height:{get(){ return ${HH} - v.h; }}, width:{get(){ return ${W}; }}, offsetTop:{get(){ return v.o; }}, offsetLeft:{get(){ return 0; }}, scale:{get(){ return 1; }}})});
  Object.defineProperty(window, 'scrollY', {get(){ return v.y; }});
  window.scrollTo = () => { v.n++; if (!v.gruda && v.y){ v.y = 0; v.o = 0; } };
  window.__vv = (o, mudo) => { Object.assign(v, {h: 0, o: 0, y: 0, gruda: false}, o); if (!mudo){ et.dispatchEvent(new Event('resize')); et.dispatchEvent(new Event('scroll')); } }; })()`;
(async () => {
  const b = await launch(), fails = [], F = (k, t) => fails.push(k + ' ' + t);
  const H = await phone(b, { scheme: process.env.SCH || 'dark', ctx: { viewport: { width: W, height: HH }, userAgent: UA } });
  await H.addInitScript(fake); await H.reload(); await H.waitForTimeout(1200);
  const vv = (o, ms = 1100, mudo) => H.evaluate(([o, m]) => window.__vv(o, m), [o, !!mudo]).then(() => H.waitForTimeout(ms));
  const ev = async (x, ms = 700) => { await H.ev(`(${x}, 1)`); await H.waitForTimeout(ms); };
  const mede = () => H.evaluate(() => { const r = s => { const e = document.querySelector(s), q = e && e.offsetHeight ? e.getBoundingClientRect() : null; return q && [Math.round(q.top), Math.round(q.bottom)]; }; return { app: r('#app'), jogo: r('.mode'), alto: r('.top') }; });
  const certo = async (k, nome, t = 0, fim = HH) => { const m = await mede(), x = m.jogo || m.app; console.log(nome, JSON.stringify(m));
    if (m.app[0] !== t || Math.abs(x[1] - fim) > (t && !nome.includes('teclado') ? 5 : 1) || m.jogo && Math.abs(m.jogo[0] - m.alto[1]) > 1) F(k, `${nome}: app em ${m.app}, jogo em ${m.jogo}, esperado ${t} a ${fim}`); };
  const casos = async onde => {
    for (const o of [24, 47]){ await vv({ o }); await certo('DESCE', `${onde}: deslocamento preso em ${o}`); if (o === 47) await H.shot('ipd-' + onde); }
    await vv({ o: 47, y: 47 }); await certo('DESCE', onde + ': página rolada que aceita voltar');
    await vv({ h: 24, o: 24 }); await certo('DESCE', onde + ': tela 24 px menor e deslocada');
    await vv({});
    // o Safari se acerta sem avisar o app
    await vv({ o: 47 }); await vv({}, 50, true);
    await vv({ h: 200 }); await vv({}, 50, true);
    await H.evaluate(() => dispatchEvent(new Event('pageshow'))); await H.waitForTimeout(1100); await certo('VOLTA', onde + ': de volta ao app');
    await vv({ h: 200 }); await vv({}, 50, true); await H.evaluate(() => dispatchEvent(new Event('orientationchange'))); await H.waitForTimeout(1100); await certo('VOLTA', onde + ': depois de girar');
    await vv({}); };
  await casos('lousa');
  await room(H, 4); await ev(`startMode('stop')`, 1200); await casos('preparacao');
  // teclado de verdade: a tela acompanha; fechou com o deslocamento preso: volta ao lugar
  await H.focus('#catIn'); await vv({ h: KB, o: 120 }); await certo('SEGUE', 'teclado aberto', 120, 120 + HH - KB);
  await H.evaluate(() => document.activeElement.blur()); await vv({ o: 24 }); await certo('DESCE', 'teclado fechado, preso em 24');
  // campo ainda com o cursor, teclado recolhido pelo sistema (aviso, troca de app)
  await H.focus('#catIn'); await vv({ h: KB, o: 120 }); await vv({ o: 47 }); await certo('DESCE', 'campo aberto sem teclado');
  await H.evaluate(() => document.activeElement.blur()); await vv({});
  // página presa de verdade (não aceita voltar): acompanha, e não fica brigando
  await vv({ h: 51, o: 47, y: 47, gruda: true }, 1500); await certo('SEGUE', 'página presa de verdade', 47, 47 + HH - 51);
  const n = await H.evaluate(() => { const a = window.__v.n; window.__v.n = 0; for (let i = 0; i < 20; i++) window.visualViewport.dispatchEvent(new Event('scroll')); return a; }); await H.waitForTimeout(900);
  const n2 = await H.evaluate(() => window.__v.n); if (n > 40 || n2 > 3) F('BRIGA', `${n} e ${n2} tentativas`); await vv({});
  // o iPhone passa a reservar espaço no alto
  await H.evaluate(() => { document.querySelector('#app').style.paddingTop = '47px'; }); await vv({ h: 1 }, 400); await vv({}); await certo('BORDA', 'barra de status por cima');
  fails.forEach(f => console.log('FALHA', f)); H.errs.push(...fails); await done(b, [H]);
})();
