// Super Senha: o aviso dos minutos (Salto) e o fim do tempo na vez, com cartas e com letreiro, na testa, no controle e na Rajada.
// Falha com: SALTO (não apareceu, saiu da tela ou cobriu a carta, um rosto ou os pontos), DUAS (o mesmo minuto avisou duas vezes),
// COBRE (o FIM não cobriu, ou a cobertura abriu antes de a tela Fim da vez estar embaixo), RESUMO (números errados, fora da tela ou encostados no FIM),
// GIRO (celular girado com a tela coberta deixa o FIM torto), PECA (com o FIM desligado, a carta ou o letreiro não diz FIM ou o texto não cabe), PASSA (a peça não vira o painel de Fim da vez, ou algo fica escondido) e SOBRA.
// Uso: node tests/ss-tempo-fim.js   (quadros tests/out/sstf-*.png)
const { launch, phone, room } = require('./lib');
const TELAS = [[412, 839, 'dark'], [360, 600, 'light']], bad = [];
const CENAS = [['testa', 'ssnt', ''], ['letreiro', 'ssplate', ''], ['controle', 'sstv', ''], ['controle-letreiro', 'sstv', `G.cfg.look = 'plate', G.tn.id += 'p'`], ['rajada', 'sslr', '']];
const R = (H, q) => H.evaluate(q => [...document.querySelectorAll(q)].map(e => { const b = e.getBoundingClientRect(); return b.width && getComputedStyle(e).visibility !== 'hidden' ? [b.left, b.top, b.right, b.bottom].map(Math.round) : 0; }).filter(Boolean), q);
const fora = H => H.evaluate(() => document.fullscreenElement ? document.exitFullscreen().then(() => new Promise(r => setTimeout(r, 150))) : 0);   // em tela cheia o teste não consegue mudar o tamanho
const cruza = (a, b, f = 0) => a[0] < b[2] + f && b[0] < a[2] + f && a[1] < b[3] + f && b[1] < a[3] + f;
(async () => {
  const b = await launch(), errs = [];
  await Promise.all(CENAS.map(async ([k, cena, ex]) => { for (const [w0, h0, scheme] of TELAS){
    const deit = cena === 'ssnt' || cena === 'ssplate', w = deit ? h0 : w0, h = deit ? w0 : h0, id = `${k} ${w}x${h}`;
    const H = await phone(b, {scheme, ctx: {viewport: {width: w, height: h}}}); await room(H, 4);
    await H.evaluate(c => { window.__ev(`ssLab('${c}', ms => new Promise(r => setTimeout(r, ms)))`); }, cena); await H.waitForFunction(() => document.querySelector('#ssPlay'), null, {timeout: 9000});
    const vez = (dur, left, log) => H.ev(`(G.cfg.tBonus = false, G.tn.dur = ${dur}, G.tn.log = '${log}', G.tn.lv = 9, G.tn.c0 = 1, G.tn.t0 = hostNow() - ${dur - left}, gPush(), 1)`);
    await H.waitForTimeout(5600); if (ex) await H.ev(`(${ex}, gPush(), 1)`); await H.waitForTimeout(300);
    await vez(120000, 60900, 'osoofo'); await H.waitForTimeout(2000); let s = await R(H, '.tp-mg .tp-t, .tp-mg .tp-mw');
    if (!s.length) bad.push(`SALTO ${id} não apareceu`);
    const viz = await R(H, '#ssPlay .ss-card.up, #ssPlay .ss-plate, #ssPlay .mav, #ssPlay .ss-sc, #ssPlay .ss-lrl');
    if (s.some(a => a[0] < 0 || a[1] < 0 || a[2] > w || a[3] > h)) bad.push(`SALTO ${id} fora da tela ${JSON.stringify(s)}`);
    if (s.some(a => viz.some(v => cruza(a, v)))) bad.push(`SALTO ${id} cobre ${JSON.stringify([s, viz])}`);
    await H.shot(`sstf-${k}-${h0}-salto`); await H.waitForTimeout(2200); if ((await R(H, '.tp-mn')).length) bad.push(`SOBRA ${id} salto`);
    await H.ev(`(G.tn.t0 += 6000, gPush(), 1)`); await H.waitForTimeout(3900); if ((await R(H, '.tp-mn')).length) bad.push(`DUAS ${id}`);
    // FIM em tela cheia: some com a tela só quando a próxima está pronta
    await H.evaluate(() => { window.__o = []; const f = () => { const c = !!document.querySelector('.tp-cv'), t = c && getComputedStyle(document.querySelector('.tp-cv')).pointerEvents === 'none'; window.__o.push([c, t, window.__ev(`G.phase`)]); requestAnimationFrame(f); }; f(); });
    await vez(60000, 700, 'osoofo'); await H.waitForTimeout(2350);
    for (const giro of deit && h0 === 839 ? [0, 1] : [0]){
      if (giro){ await fora(H); await H.setViewportSize({width: h, height: w}); await H.waitForTimeout(250); }
      const W = giro ? h : w, HH = giro ? w : h, f = await R(H, '.tp-fw'), r = await R(H, '.tp-smi'), cv = await R(H, '.tp-cv'), nm = giro ? 'GIRO' : 'RESUMO';
      if (!cv.length || cv[0][2] < W || cv[0][3] < HH) bad.push(`${giro ? 'GIRO' : 'COBRE'} ${id} ${JSON.stringify(cv)}`);
      if (!f.length || !r.length || [...f, ...r].some(a => a[0] < 8 || a[1] < 8 || a[2] > W - 8 || a[3] > HH - 8) || r.some(a => cruza(a, f[0], 8)) || r.some((a, i) => r.some((c, j) => j > i && cruza(a, c, 6)))) bad.push(`${nm} ${id} ${JSON.stringify([f, r])}`);
    }
    const t = await H.evaluate(() => [...document.querySelectorAll('.tp-smi')].map(e => e.textContent).join(' ')), quer = cena === 'sslr' ? /^4 de \d+senhas \d+pontos?$/ : /^4acertos 1pulo 1anulada$/; if (!quer.test(t)) bad.push(`RESUMO ${id} "${t}"`);
    await H.shot(`sstf-${k}-${h0}-fim`); await H.waitForTimeout(3300);
    const o = await H.evaluate(() => window.__o), ab = o.findIndex(x => x[1]); if (ab < 0 || o[ab][2] !== 'vez') bad.push(`COBRE ${id} abriu em ${ab < 0 ? 'nunca' : o[ab][2]}`);
    if ((await R(H, '.tp-cv, .tp-fw, .tp-sm, #ssPlay')).length) bad.push(`SOBRA ${id} fim`);
    // FIM desligado: quem diz é a carta ou o letreiro
    if (deit && h0 === 839) await fora(H), await H.setViewportSize({width: w, height: h});
    await H.ev(`(S.g.tSet = 'jogo', S.g.tFx = {jogo: Object.assign({}, TP_FX.jogo, {fim: 0})}, TPC.sync(1), 1)`);
    await H.evaluate(c => { window.__ev(`ssLab('${c}', ms => new Promise(r => setTimeout(r, ms)))`); }, cena); await H.waitForTimeout(6400); if (ex) await H.ev(`(${ex}, gPush(), 1)`); await H.waitForTimeout(200);
    await vez(60000, 500, 'osoofo'); await H.waitForTimeout(2300); const q = await H.evaluate(() => [...document.querySelectorAll('.ss-fmw,.ss-fms')].map(e => { const p = e.parentElement.getBoundingClientRect(), a = e.getBoundingClientRect(); return [e.textContent, a.left - p.left, p.right - a.right, a.top - p.top, p.bottom - a.bottom].map(x => typeof x === 'number' ? Math.round(x) : x); }));
    if (q.length !== 2 || q[0][0] !== 'FIM' || q.some(x => x.slice(1).some(n => n < 6)) || (await R(H, '.tp-cv')).length) bad.push(`PECA ${id} ${JSON.stringify(q)}`);
    await H.shot(`sstf-${k}-${h0}-peca`);
    await H.waitForFunction(() => window.__ev(`G.phase`) === 'vez', null, {timeout: 5000}); await H.waitForTimeout(150); if (!(await R(H, '.ss-fg')).length) bad.push(`PASSA ${id} a peça não seguiu para o painel`);
    await H.waitForTimeout(2400); const z = await H.evaluate(() => { const t = document.querySelector('.mode .ss-tl') || document.querySelector('.ss-tl'); return t && [...t.parentElement.children].map(e => { const c = getComputedStyle(e); return c.visibility === 'visible' && +c.opacity === 1 ? 1 : 0; }); });
    if (!z || z.includes(0) || (await R(H, '.ss-fg')).length) bad.push(`PASSA ${id} no fim ${JSON.stringify(z)}`); errs.push(...H.errs); await H.context().close(); } }));
  bad.forEach(x => console.log(x)); console.log(bad.length ? 'FALHOU' : 'ok', 'errs', JSON.stringify(errs));
  await b.close(); process.exit(bad.length || errs.length ? 1 : 0);
})();
