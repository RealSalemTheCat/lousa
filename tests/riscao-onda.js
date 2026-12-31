// Riscão, a carta em onda e a passagem até a folha, para quem desenha, para a mesa e no Telão.
// Uso: node tests/riscao-onda.js (CEL, SCH, TV, N). Falha com TEMPO (o relógio anda antes de a passagem sair, ou falta tempo depois dela),
// SOBRA (a passagem não sai na hora, ou deixa algo na página), PALAVRA (não pousa no lugar), ROTULO (nível sem nome, cortado ou grande demais) e CARTA.
const { launch, hostTv, wait } = require('./lib'); const [CW, CH] = (process.env.CEL || '360x640').split('x').map(Number), [TW, TH] = (process.env.TV || '1366x768').split('x').map(Number), N = +(process.env.N || 6), SCH = process.env.SCH || 'dark'; let bad = 0;
const ok = (c, m) => { if (!c) bad++; console.log(c ? '  ok ' : 'FALHA', m); };
(async () => {
  const b = await launch(), { H, T, end } = await hostTv(b, { n: N, w: TW, h: TH }); await H.setViewportSize({ width: CW, height: CH }); await wait(1200 + N * 200);
  await H.ev(`(S.g.scheme = '${SCH}', save(), applyTheme(), startMode('traco'), 1)`); await wait(700); await H.ev(`(tcBotThink = () => {}, act({t:'start'}), 1)`); await wait(500);
  for (const [me, lv, calmo] of [[1, 0], [1, 2], [0, 1], [0, 3], [1, 1, 1]]){ const nm = `${me ? 'quem desenha' : 'a mesa'}, nível ${lv}${calmo ? ', sem movimento' : ''}`;
    if (calmo) await H.emulateMedia({ reducedMotion: 'reduce' });
    await H.ev(`(G.order = [myId()].concat(G.order.filter(x => x !== myId())), G.ti = ${me ? -1 : 0}, tcTurn(), TCD.opts[0] = {w:'Escada rolante', c:'Lugares', lv:${lv}}, G.tn.n = ${lv === 3 ? 4 : 3}, me = 0, 1)`.replace(', me = 0', '')); await H.ev('(gPush(), tcTell && 1)').catch(() => {}); await wait(2600);
    if (me){ const c = await H.ev(`(() => { const o = []; document.querySelectorAll('.mode .tc-c').forEach(e => { const r = e.getBoundingClientRect(); for (const q of e.querySelectorAll('.tc-cl,.tc-cw')){ const s = q.getBoundingClientRect(); if (s.right > r.right + 1 || s.bottom > r.bottom + 1) o.push(q.textContent); } }); return o; })()`); ok(!c.length, `CARTA: tudo dentro, ${nm} ${c.join(' · ')}`); }
    await H.ev(`(tcPick(0), gPush(), 1)`); const L = []; let fora = 0, sai = 0, tsai = 0;
    for (const t0 = Date.now(); Date.now() - t0 < 5200;){ const [q, z] = await Promise.all([H.ev(`[!!document.querySelector('.tc-wvo'), hostNow() - G.tn.t0, tmLeft(), TM.dur, document.querySelector('.mode [data-tps], #tcBan [data-tps]') ? 1 : 0]`), T.ev(`[!!document.querySelector('.tc-wvo'), hostNow() - G.tn.t0]`)]); L.push(q); if (q[0]) sai = q[1]; if (z[0]) tsai = z[1]; if (q[1] < 0 && Math.min(q[2], q[3]) < q[3]) fora++; if (q[1] > 0 && Math.abs(q[3] - q[1] - q[2]) > 120) fora++; await wait(40); }
    ok(L.some(q => q[0]) && !fora, `TEMPO: cheio até a folha aparecer, ${nm}`); ok(sai < 260 && tsai < 400, `SOBRA: a passagem sai na hora, ${nm} (${Math.round(sai)} e ${Math.round(tsai)} ms)`);
    for (const [P, o] of [[H, 'celular'], [T, 'Telão']]) ok(await P.ev(`!document.querySelector('.tc-wvo,.tc-gh') && !TWV.s && ![...document.querySelectorAll('.tc-dw,.tc-lvx')].some(e => e.style.opacity === '0')`), `SOBRA: nada fica na página, ${nm}, no ${o}`);
    if (me) ok(await H.ev(`[...document.querySelectorAll('#tcIhd .tc-dw, #tcBan .tc-dw')].some(e => e.getBoundingClientRect().width > 20 && +getComputedStyle(e).opacity === 1)`), `PALAVRA: no lugar dela, ${nm}`);
    else { const r = await H.ev(`(() => { const e = document.querySelector('.mode .tc-lv'), s = e.parentNode.parentNode, q = e.getBoundingClientRect(), h = s.getBoundingClientRect(), t = [...document.querySelectorAll('.mode .mh [data-tps]')].map(e => e.getBoundingClientRect()).sort((a, b) => b.left - a.left)[0], n = e.querySelector('.tc-lvn').textContent, k = e.nextElementSibling.getBoundingClientRect(); return [n === TC_LV[${lv}][0], q.height <= 20, k.right <= t.left - 6, k.top < q.bottom]; })()`); ok(r.every(x => x), `ROTULO: ${nm} ${r}`); }
    await H.ev(`(tcClose(G.tn.q), gPush(), 1)`); await wait(500); }
  const er = [...H.errs, ...T.errs]; if (er.length) bad++; console.log(' errs', JSON.stringify(er.concat(bad ? [bad + ' falhas'] : []))); await end().catch(() => {}); await b.close(); process.exit(bad ? 1 : 0);
})();
