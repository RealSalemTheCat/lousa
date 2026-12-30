// Riscão, tela de quem adivinha e Telão: a folha toma a forma da folha de quem desenha sem saltar, e segue o teclado.
// Uso: node tests/riscao-adivinha.js (CEL, SCH, TV; FOTOS=1 grava quadros ra-*). Falha com SALTO (anda quase tudo num quadro só),
// FORA (maior que a tela), LUGAR (com o teclado aberto a disposição muda com a forma da folha), CANTO (o desenho escorrega na passagem), LEMBRA (na segunda vez da pessoa a folha ainda muda) e SOBRA.
const { launch, hostTv, wait } = require('./lib'); const SCH = process.env.SCH || 'dark', F = process.env.FOTOS, [CW, CH] = (process.env.CEL || '412x839').split('x').map(Number), [TW, TH] = (process.env.TV || '1366x768').split('x').map(Number); let bad = 0; const KB = Math.min(300, CH - CW - 20);
const ok = (c, m) => { if (!c) bad++; console.log(c ? '  ok ' : 'FALHA', m); };
// a cada quadro: a folha, a lista embaixo (ou ao lado) e onde está o ponto 0,0 e a escala do desenho
const REC = ms => new Promise(res => { const R = [], t0 = performance.now(), f = () => { const v = document.querySelector('.mode:not([hidden]) .tc-v, .tc-tv .tc-v'), c = v && v.querySelector('canvas'), l = document.querySelector('#tcLog'), t = performance.now() - t0; if (v && c){ const r = v.getBoundingClientRect(), q = c.getBoundingClientRect(), g = l && l.getBoundingClientRect(); R.push([t, r.left, r.top, r.width, r.height, q.left - r.left, q.top - r.top, q.width, g ? g.top : 0]); } if (t < ms) requestAnimationFrame(f); else res(R); }; f(); });
const salto = (R, js = [1, 2, 3, 4]) => js.map(j => { let m = 0, lo = 1e9, hi = -1e9; R.forEach((x, i) => { lo = Math.min(lo, x[j]); hi = Math.max(hi, x[j]); if (i) m = Math.max(m, Math.abs(x[j] - R[i-1][j]) / Math.max(1, (x[0] - R[i-1][0]) / 16.7)); }); return [Math.round(m), Math.round(hi - lo)]; });
const liso = (R, nm, js) => { const s = salto(R, js); ok(s.every(([m, d]) => m <= Math.max(8, d * .34)), `SALTO: ${nm} (passo/percurso ${s.map(x => x.join('/')).join(' ')})`); };
(async () => {
  const b = await launch(), { H, T, end } = await hostTv(b, { n: 4, w: TW, h: TH }); await wait(1900);
  const foto = async (k, p = H) => { if (F) await p.shot(`ra-${CW}${SCH}-${k}`); };
  await H.ev(`(S.g.scheme = '${SCH}', save(), applyTheme(), startMode('traco'), 1)`); await wait(600); await H.ev(`(window.__bt = tcBotThink, tcBotThink = () => {}, act({t:'start'}), 1)`); await wait(400);
  const vez = async i => { await H.ev(`(G.order = [myId()].concat(G.order.filter(x => x !== myId())), G.ti = ${i - 1}, G.cfg.tw = 'free', G.cfg.time = 170, tcTurn(), gPush(), 1)`); await wait(2300); await H.ev(`(gameAct(G.tn.d, {t:'tcPick', i:0}), 1)`); await wait(500); };
  const manda = (s, ref, o = '[]', pap = '') => H.ev(`(tcIn({k:'tcd', q: G.tn.q, s:${s}, o:${o}, look:{theme:'papel', variant:0, ink:'#222222', bg:'#f6f1e4'}, ref:{w:${ref[0]}, h:${ref[1]}}}), 1)`);
  const grava = async (ms, f) => { const a = H.evaluate(REC, ms), t = T.evaluate(REC, ms); await wait(60); await f(); return [await a, await t]; };
  // 1. a forma chega depois de a vez começar
  await vez(1); await foto('0-antes'); let [h, t] = await grava(1100, async () => { await manda(1, [388, 367]); if (F) for (const k of [80, 120, 120]){ await wait(k); await foto('1-' + k); } });
  liso(h, 'a folha toma a forma nova, no celular'); liso(h, 'a lista acompanha', [8]); liso(t, 'a folha toma a forma nova, no Telão'); ok(Math.max(...h.map(x => x[3])) <= CW && Math.max(...h.map(x => x[4])) <= CH, 'FORA: nunca maior que a tela'); await foto('2-depois'); await foto('2-depois-tv', T);
  const L = h.at(-1); ok(Math.abs(L[3] / L[4] - 388 / 367) < .02 && Math.abs(L[7] - L[3]) < 3, 'SOBRA: a folha termina na forma certa, com o desenho nela');
  // 2. com desenho, quem desenha ganha espaço embaixo: o traço não escorrega
  const tr = JSON.stringify([['n', {t:'brush', c:'#e5484d', s:9, p: Array.from({length:50}, (_, i) => [60 + i * 5, 180 + Math.sin(i / 5) * 90])}]]); await manda(2, [388, 367], tr); await wait(500);
  [h, t] = await grava(1100, async () => { await manda(3, [388, 520]); if (F){ await wait(160); await foto('3-meio'); } }); for (const [R, nm] of [[h, 'celular'], [t, 'Telão']]){ liso(R, `ganhou espaço, no ${nm}`); liso(R, `escala do desenho, no ${nm}`, [7]); ok(R.every(x => Math.abs(x[5]) < 3 && Math.abs(x[6]) < 3), `CANTO: o desenho fica preso ao canto, no ${nm}`); } await foto('4-espaco');
  // 3. o teclado abre e fecha, de uma vez e em etapas
  const kb = async (hs, nm) => { const [a] = await grava(900, async () => { for (const x of hs){ await H.setViewportSize({ width: CW, height: CH - x }); await wait(40); } }); liso(a, nm); return a; };
  await H.setViewportSize({ width: CW, height: CH }); await wait(500); await H.focus('#tcIn'); await kb([KB], 'teclado abre'); await foto('5-teclado'); await kb([0], 'teclado fecha'); await kb([KB * .35 | 0, KB * .7 | 0, KB], 'teclado abre em etapas');
  // a forma muda com o teclado aberto, e logo depois ele fecha, no meio da passagem
  await kb([KB], 'parado'); [h] = await grava(1000, async () => { await manda(4, [388, 400]); await wait(150); await H.setViewportSize({ width: CW, height: CH }); }); liso(h, 'forma e teclado ao mesmo tempo'); await wait(300);
  ok(await H.ev(`(() => { const v = modeEl.querySelector('.tc-vi'), c = v.querySelector('canvas'); return !v._v.fz && !c.style.width && v.querySelectorAll('.mini').length === 1 && !v.parentNode.getAnimations().length; })()`), 'SOBRA: nada fica da passagem');
  // 4. acabou a vez: a folha vai de onde está até o lugar dela no resultado
  await H.focus('#tcIn'); await H.setViewportSize({ width: CW, height: CH - KB }); await wait(600); [h] = await grava(1100, () => H.ev(`(tcClose(G.tn.q), 1)`)); liso(h, 'acabou a vez, com o teclado aberto', [1, 2, 3]); await H.setViewportSize({ width: CW, height: CH }); await wait(400); await foto('6-fim');
  // 4b. teclado aberto: a lista fica no mesmo lugar com a folha deitada, quase quadrada e em pé
  await vez(1); await H.ev(`(G.order.slice(1, 4).forEach((id, i) => tcGuess(id, ['terra', 'planeta terra', 'sino'][i], Date.now())), gPush(), 1)`); await H.focus('#tcIn'); await H.setViewportSize({ width: CW, height: CH - KB }); await wait(500); const Lg = []; let sq = 0;
  for (const r of [[388, 270], [388, 300], [388, 296], [388, 480]]){ [h] = await grava(900, () => manda(++sq, r)); liso(h, `folha ${r.join(' por ')} com o teclado aberto`); await foto('7-teclado-' + r[1]); Lg.push(await H.ev(`(() => { const a = document.querySelector('.tc-dr .tc-lw').getBoundingClientRect(), v = document.querySelector('.tc-dr .tc-v').getBoundingClientRect(); return [Math.round(a.left), Math.round(a.width), Math.round(a.height), v.right <= a.left && v.left >= 0 && v.bottom <= a.bottom + 1 ? 1 : 0].join(); })()`)); }
  ok(new Set(Lg).size === 1 && Lg[0].endsWith(',1'), 'LUGAR: folha de um lado, palpites do outro, sempre iguais ' + [...new Set(Lg)].join(' | '));
  // 4c. acertou com o teclado aberto e o tamanho em segredo: a palavra aparece, o teclado fecha e tudo anda junto. A última linha da lista também
  await H.ev(`(window.__last = [], (function f(){ const e = document.querySelector('#tcLog .tc-ll'), l = e && e.lastElementChild; if (l) window.__last.push([performance.now(), l.getBoundingClientRect().top]); if (window.__last) requestAnimationFrame(f); })(), G.tn.mk = '', TCD.w = 'Quem não tem cão caça com gato', gPush(), 1)`); await wait(300);
  [h] = await grava(2300, async () => { await H.ev(`(window.__last = [], act({t:'tcG', x: TCD.w, at: Date.now()}), 1)`); await wait(740); await H.setViewportSize({ width: CW, height: CH }); if (F) for (const k of [60, 100, 100]){ await wait(k); await foto('8-acerto-' + k); } }); liso(h, 'acertou: a folha', [1, 2, 3, 4]); const U = (await H.ev('window.__last')).map(x => [x[0], x[1]]); liso(U, 'acertou: a última linha da lista', [1]); await H.ev('(window.__last = null, 1)'); await wait(600); await foto('9-acertou');
  // 5. na vez seguinte da mesma pessoa a folha já nasce certa
  await vez(1); await wait(900); [h, t] = await grava(800, () => manda(1, [388, 480])); ok(salto(h).every(x => x[1] < 2) && salto(t).every(x => x[1] < 5), `LEMBRA: na segunda vez a folha já nasce na forma certa (${salto(h).map(x => x[1])} e ${salto(t).map(x => x[1])})`);
  console.log(' errs', JSON.stringify(bad ? [bad + ' falhas'] : [])); if (end) await end().catch(() => {}); await b.close(); process.exit(bad ? 1 : 0);
})();
