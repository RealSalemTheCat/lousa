// Riscão, fim de cada desenho: a contagem dos pontos só começa com a tela inteira à vista, e só o anfitrião avança antes de tudo terminar.
// Anfitrião e convidado de verdade por um fio falso, mais o Telão. Uso: node tests/riscao-entrada.js (CEL, SCH, LAT = atraso do fio em ms; FOTOS=1 grava re-*)
// Falha com CEDO (a conta já andava quando a tela abriu), CORTADA (a conta não teve o tempo todo antes do placar), BOTAO (quem pode avançar e quando),
// PULA (avançou antes da hora ou por toque repetido), TRAVA (não avança depois) e ERRO.
const { pair, launch, wait } = require('./netlib'), LAT = +(process.env.LAT || 150), F = process.env.FOTOS; let bad = 0;
const ok = (c, m) => { if (!c) bad++; console.log(c ? '  ok ' : 'FALHA', m); };
// anota, a cada quadro, a hora da tinta, se há cobertura na frente e o rodapé
const OLHO = `(() => { const L = window.__L = []; const f = () => { const t = tcTn(); if (t && G.phase === 'show'){ const x = [...modeEl.querySelectorAll('.tc-rb')].pop(), b = modeEl.querySelector('.mf [data-tc=next]'); L.push({q: t.q, ms: x && x._rx ? x._rx.ms : -1, at: performance.now(), cv: !!document.querySelector('.tp-cv'), bd: !!modeEl.querySelector('.tc-scb'), fim: tcRbP(t).end, b: b ? (b.disabled ? 2 : 1) : 0}); } requestAnimationFrame(f); }; f(); return 1; })()`;
(async () => {
  const b = await launch(), { H, Gp } = await pair(b, { bots: 2 }); const id = await Gp.ev('myId()'), me = await H.ev('myId()');
  for (const [p, k] of [[H, '__toGuest'], [Gp, '__toHost']]) await p.ev(`(() => { const o = window.${k}; window.${k} = j => { setTimeout(() => o(j), ${LAT}); }; return 1; })()`);
  await H.ev(`(tcBotThink = () => {}, startMode('traco'), 1)`); await wait(1500); await H.ev(`(act({t:'start'}), 1)`); await wait(2500); for (const p of [H, Gp]) await p.ev(OLHO);
  const vez = async (d, hits, fim) => {
    await H.ev(`(G.round = 1, G.cfg.tw = 'free', G.order = ['${d}'].concat(G.order.filter(x => x !== '${d}')), G.ti = -1, tcTurn(), gPush(), 1)`); await wait(2200);
    await H.ev(`(TCD.opts[1] = {w:'Peixe', c:'', lv:1}, tcPick(1), gPush(), 1)`); await wait(await H.ev(`Math.max(0, G.tn.t0 - Date.now()) + 600`)); for (const p of [H, Gp]) await p.ev('(window.__L.length = 0, 1)');
    await H.ev(`(() => { const L = G.order.filter(x => x !== G.tn.d).slice(0, ${hits}); L.forEach((x, i) => tcGuess(x, 'Peixe', Date.now() + i)); gPush(); return 1; })()`); await wait(600);
    if (fim === 'tempo') await H.ev(`(startTimer(1500, false, 1500), 1)`); else if (fim === 'pula') await H.ev(`(act({t:'tcSkip'}), 1)`);
    for (let i = 0; i < 80 && await H.ev('G.phase') !== 'show'; i++) await wait(100); };
  const olha = async nm => { for (const [p, o] of [[H, 'anfitrião'], [Gp, 'convidado']]){ const L = await p.ev('window.__L'), a = L.find(x => !x.cv && x.ms >= 0), k = L.find(x => x.bd), c = L.find(x => x.ms > 60 && !x.cv); ok(a && a.ms < 120, `CEDO ${nm}, no ${o}: a conta estava em ${a && Math.round(a.ms)} ms quando a tela abriu`); ok(k && c && k.at - c.at > k.fim + 1500, `CORTADA ${nm}, no ${o}: ${k && c && Math.round(k.at - c.at)} ms à vista até o placar (a conta tem ${k && k.fim})`); } };
  const casos = [['o tempo acabou', 2, 'tempo'], ['todos acertaram', 3, 'todos'], ['vez pulada', 1, 'pula']];
  for (const [nm, n, f] of casos){ await vez(id, n, f);
    // quem desenhou aperta sem parar desde o começo
    const q = await H.ev('G.tn.q'); let saiu = 0, t0 = Date.now(); while (Date.now() - t0 < 4000){ await Gp.ev(`(() => { const b = modeEl.querySelector('.mf [data-tc=next]'); if (b) b.click(); act({t:'tcNext'}); return 1; })()`); if (await H.ev('G.tn.q') !== q){ saiu = Date.now() - t0; break; } await wait(150); }
    ok(!saiu, `PULA ${nm}: o convidado aperta sem parar e a contagem segue ${saiu ? '(avançou com ' + saiu + ' ms)' : ''}`); if (saiu) continue;
    for (let i = 0; i < 200 && !(await Gp.ev(`window.__L.some(x => x.bd)`)); i++) await wait(100); await olha(nm);
    ok(await Gp.ev(`!window.__L.some(x => x.b === 1)`), `BOTAO ${nm}: sem botão para o convidado até o placar`); for (let i = 0; i < 60 && !(await Gp.ev(`!!modeEl.querySelector('.mf [data-tc=next]:not([disabled])')`)); i++) await wait(100); if (F) await Gp.screenshot({ path: `tests/out/re-${f}.png` });
    await Gp.ev(`(() => { const b = modeEl.querySelector('.mf [data-tc=next]'); b.click(); b.click(); return 1; })()`); await wait(700 + LAT * 2); ok(await H.ev(`G.phase === 'pick' && G.tn.q !== '${q}' && G.ti === 1`), `TRAVA ${nm}: terminou, um toque avança um desenho só`);
  }
  // quem vem a seguir chama a própria vez; quem não desenhou nem é o próximo só espera
  const O = await H.ev('G.order'), outros = O.filter(x => x !== id && x !== me);
  for (const [nm, ord, pode] of [['quem vem a seguir', [outros[0], id, me, outros[1]], 1], ['quem só assiste', [outros[0], outros[1], id, me], 0]]){
    await H.ev(`(G.order = ${JSON.stringify(ord)}, 1)`); await vez(ord[0], 1, 'pula'); if (!pode) await H.ev(`(G.order = ${JSON.stringify(ord)}, gPush(), 1)`); await wait(1500);
    if (F) await Gp.screenshot({ path: `tests/out/re-${pode}-antes.png` }); const a = await Gp.ev(`(modeEl.querySelector('.mf') || {}).innerText`); await wait(await H.ev(`Math.max(0, G.tn.se + tcDur(G.tn) + 1500 - Date.now())`) + LAT * 2); if (F) await Gp.screenshot({ path: `tests/out/re-${pode}-depois.png` });
    const d = await Gp.ev(`(modeEl.querySelector('.mf') || {}).innerText`), q = await H.ev('G.tn.q'); await Gp.ev(`(act({t:'tcNext', q: G.tn.q}), 1)`); await wait(600 + LAT * 2); const foi = await H.ev(`G.tn.q !== '${q}'`); ok(foi === !!pode, `BOTAO ${nm}: “${a}”, depois “${d}”, ${foi ? 'avança' : 'não avança'}`); }
  // o anfitrião avança quando quiser
  await vez(id, 2, 'pula'); await wait(1600); const q9 = await H.ev('G.tn.q'); await H.ev(`(modeEl.querySelector('#tcNx').click(), 1)`); await wait(300); ok(await H.ev(`G.tn.q !== '${q9}' && G.phase === 'pick'`), 'BOTAO anfitrião: avança no meio da contagem');
  console.log('errs', JSON.stringify([...H.errs, ...Gp.errs])); if (H.errs.length || Gp.errs.length) bad++; await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FALHA', String(e).slice(0, 400)); process.exit(1); });
