// Super Senha: equipes à mão, palavras banidas e placar.
// Falha com ARRASTE (soltar numa equipe ou em "Na mesa" não move), PRESA (arraste interrompido deixa a cópia na tela), ROLA (a lista não anda
// perto da borda), ATRASO (quem entra com as equipes abertas fica de fora), VOTO (marca da mesa errada ou bane cedo), BANE (a palavra banida
// ainda é sorteada), DEVOLVE (não volta), CORRIGE (consertar uma vez antiga não refaz os pontos), ORDEM (placar parado fora da ordem) e CORTA.
// Uso: node tests/ss-mesa.js   (quadros tests/out/ssms-*.png)
const { launch, phone, room } = require('./lib');
const TELAS = [[412, 839, 8, 'light'], [360, 640, 16, 'dark'], [320, 568, 8, 'dark']], bad = [];
const LARGO = () => [...document.querySelectorAll('.mode *, #ssBn *')].filter(e => e.offsetWidth && !e.closest('svg') && getComputedStyle(e).position !== 'fixed').map(e => [e, e.getBoundingClientRect()]).filter(([e, r]) => r.right > innerWidth + 1 || r.left < -1).map(([e]) => String(e.className)).slice(0, 4);
(async () => {
  const b = await launch(), errs = [];
  await Promise.all(TELAS.map(async ([w, h, n, scheme]) => {
    const id = `${w}x${h}-${n}`, no = (k, x = '') => bad.push(`${k} ${id} ${x}`), H = await phone(b, {scheme, ctx: {viewport: {width: w, height: h}}}); await room(H, n);
    const W = ms => H.waitForTimeout(ms), lab = s => H.ev(`(ssLab('${s}', ms => new Promise(r => setTimeout(r, ms))), 1)`), cdp = await H.context().newCDPSession(H);
    const T = (type, x, y) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : [{x, y}]}), corta = async t => { const l = await H.evaluate(LARGO); if (l.length) no('CORTA', t + ' ' + l); };
    const mid = async s => { const e = await H.$(s); if (!e) return null; const r = await e.boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
    // equipes
    await lab('ssdraw'); await H.waitForFunction(() => window.__ev('G && G.phase === "teams" && G.draw.st === "run"'), null, {timeout: 9000}); await H.ev(`(act({t:'ssDrawSkip'}), 1)`); await W(500);
    const who = await H.ev(`G.teams[0].m[0]`), chip = `.ss-dv[data-dv="${who}"]`, team = () => H.ev(`ssTeamOf(${JSON.stringify(who)})`);
    await H.shot(`ssms-${id}-0`); await corta('equipes');
    const drag = async (to, end = 'touchEnd') => { const a = await mid(chip), z = await mid(to); await T('touchStart', ...a); await W(240); for (let i = 1; i <= 6; i++){ await T('touchMove', a[0] + (z[0] - a[0]) * i / 6, a[1] + (z[1] - a[1]) * i / 6); await W(20); } await T(end); await W(650); };
    await H.evaluate(() => { document.querySelector('.ss-drawm').scrollTop = 0; }); await drag('.ss-dpool'); if (await team() !== -1) no('ARRASTE', 'para a mesa'); await H.shot(`ssms-${id}-1`);
    await drag('.ss-tbox[data-ssdrop="1"]', 'touchCancel'); if (await H.$('.pg-gh:not(.pg-off)') || await H.$('.ss-dv.pg-on')) no('PRESA'); if (await team() !== -1) no('ARRASTE', 'interrompido moveu');
    await drag('.ss-tbox[data-ssdrop="1"]'); if (await team() !== 1) no('ARRASTE', 'para a equipe');
    if (await H.evaluate(() => { const m = document.querySelector('.ss-drawm'); m.scrollTop = 0; return m.scrollHeight - m.clientHeight > 40; })){ const a = await mid('.ss-tbox[data-ssdrop="0"] .ss-dv'), y = await H.evaluate(() => document.querySelector('.ss-drawm').getBoundingClientRect().bottom - 8);
      await T('touchStart', ...a); await W(240); await T('touchMove', a[0], a[1] + 20); await T('touchMove', a[0], y); await W(700); if (await H.evaluate(() => document.querySelector('.ss-drawm').scrollTop) < 30) no('ROLA'); await T('touchCancel'); }
    const k = await H.ev(`G.pl.length`); await H.ev(`(simAddBot(), 1)`); await W(1600); if (await H.ev(`G.pl.length`) !== k + 1 || !await H.$('.ss-dpool .ss-dv')) no('ATRASO');
    await H.ev(`(gameAct(myId(), {t:'ssTeam', id: ${JSON.stringify(who)}, to: 0}), 1)`); await W(700); if (!await H.$(`.ss-tbox[data-ssdrop="0"] ${chip}`)) no('ARRASTE', 'mudança de fora não aparece');
    // banir
    await lab('ssvez'); await H.waitForSelector('.ss-tl', {timeout: 9000}); await W(2600); await H.ev(`(SIM.bots.forEach(b => b.key = 'x'), G.ban = {}, S.g.ssBan = [], 1)`);
    const word = await H.ev(`G.hist[0].cards[2].w`), need = await H.ev(`ssBanNeed()`), mark = (m, v) => H.ev(`(gameAct(ssBanVoters().filter(x => x !== myId())[${m}], {t:'ssBan', h:0, i:2, v:${v}}), 1)`), q = () => H.ev(`(G.ban[normT(${JSON.stringify(word)})] || {}).q || ''`);
    await H.ev(`(window.__bt = ssBotThink, 1)`).catch(() => 0); await H.click('.ss-bnk'); await H.ev(`(SIM.bots.forEach(b => b.dead = true), 1)`);
    for (let m = 0; m < need - 1; m++) await mark(m, 1); await mark(0, 1); if (await q()) no('VOTO', 'baniu cedo'); await mark(0, 0); if (await H.ev(`G.ban[normT(${JSON.stringify(word)})].v.length`) !== need - 2) no('VOTO', 'não desmarca'); await mark(0, 1); await W(300); await H.shot(`ssms-${id}-2`); await corta('banir');
    await mark(need - 1, 1); if (await q() !== 'm') no('VOTO', 'maioria não baniu'); await H.click('.ss-bnb'); await W(700); await H.shot(`ssms-${id}-3`);
    const left = await H.ev(`(() => { const s = new Set(S.g.ssBan.map(x => normT(x.w))), d = ssBuildDeck(); return [s.size, d.filter(x => s.has(normT(x.w))).length + SSD.deck.filter(x => s.has(normT(x.w))).length, d.length]; })()`); if (left[0] !== 2 || left[1] || left[2] < 100) no('BANE', left);
    await H.ev(`(ssBanOpen(), 1)`); await W(400); await corta('gerenciar'); await H.click('[data-bn="back"]'); await W(600); await H.click('[data-bn="all"]'); await W(350); await H.click('#cfm [data-c="ok"]'); await W(700); if (await H.ev(`S.g.ssBan.length`)) no('DEVOLVE'); await H.click('.ss-bnwin .nbtn[data-bn="close"]'); await W(300);
    // placar
    await lab('ssscore'); await H.waitForSelector('.ss-board', {timeout: 9000}); await W(5200); await corta('placar');
    const ord = () => H.evaluate(() => { const r = [...document.querySelectorAll('.ss-trow')], y = r.map(x => x.getBoundingClientRect().top), p = r.map(x => +x.querySelector('.ss-ptb').textContent), t = r.map(x => x.querySelector('.ss-pos').textContent); return y.every((v, i) => !i || v > y[i - 1]) && p.every((v, i) => !i || v <= p[i - 1]) && t.every((v, i) => v === i + 1 + 'º'); });
    if (!await ord()) no('ORDEM', 'entrada'); await H.shot(`ssms-${id}-4`); await H.click('.ss-pastm'); await W(200);
    const i0 = await H.ev(`G.hist.findIndex(h => h.round === 1 && h.cards.some(e => e.r === 'o'))`), t0 = await H.ev(`ssTotals()[G.hist[${i0}].k]`); await H.click(`[data-ss="past"][data-i="${i0}"]`); await W(400); await H.click(`.ss-pastb [data-ss="fix"][data-r="s"][aria-pressed="false"]`); await W(1000);
    if (await H.ev(`ssTotals()[G.hist[${i0}].k]`) !== t0 - 1) no('CORRIGE'); if (!await ord()) no('ORDEM', 'correção'); await H.shot(`ssms-${id}-5`); await corta('vez antiga');
    errs.push(...H.errs); await H.context().close();
  }));
  bad.forEach(x => console.log(x)); console.log(bad.length ? 'FALHOU' : 'ok', 'errs', JSON.stringify(errs));
  await b.close(); process.exit(bad.length || errs.length ? 1 : 0);
})();
