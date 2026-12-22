// Super Senha: encerrar a vez à força e tela cheia.
// Falha com PONTA (depois da queda ainda se vê carta ou letreiro no palco), VOLTA (uma marca atrasada traz as cartas de volta)
// e TELA (o primeiro toque na tela da testa não entra em tela cheia, ou o botão continua aparecendo depois de entrar).
// Uso: node tests/ss-fim.js   (quadros tests/out/ssfim-*.png)
const { launch, phone, room } = require('./lib');
const TELAS = [[412, 915], [360, 640], [320, 568], [839, 412]], bad = [];
const CENAS = {rajada: ['sslr', ''], testa: ['sstv', ''], letreiro: ['sstv', `G.cfg.look = 'plate', G.tn.id += 'p'`], assiste: ['sstv', `G.tn.dev = G.pl.find(x => x !== myId()), G.tn.g = [G.pl.find(x => x !== myId() && x !== G.tn.dev)]`]};
const seen = H => H.evaluate(() => { const s = document.querySelector('.ss-stage'); if (!s) return null; const R = s.getBoundingClientRect();
  return [...s.querySelectorAll('.ss-card,.ss-plate')].map(c => { const q = c.getBoundingClientRect(); return getComputedStyle(c).visibility === 'hidden' || +getComputedStyle(c).opacity === 0 ? -99 : Math.round(Math.min(q.bottom, R.bottom) - Math.max(q.top, R.top)); }).filter(x => x > -12); });   // 12 px: o desfoque do fundo
async function lab(H, what){ await H.evaluate(w => { window.__ev(`ssLab('${w}', ms => new Promise(r => setTimeout(r, ms)))`); }, what); await H.waitForFunction(() => document.querySelector('#ssPlay'), null, {timeout: 9000}); }
(async () => {
  const b = await launch(), errs = [];
  await Promise.all(Object.keys(CENAS).map(async k => {
    for (const [w, h] of TELAS) for (const scheme of w === 412 ? ['dark', 'light'] : ['dark']){
      const H = await phone(b, {scheme, ctx: {viewport: {width: w, height: h}}}), id = `${k} ${w}x${h} ${scheme}`; await room(H, 4);
      await lab(H, CENAS[k][0]); if (CENAS[k][1]) await H.ev(`(${CENAS[k][1]}, gPush())`);
      await H.waitForTimeout(6200); await H.ev(`act({t:'ssEndTurn'})`); await H.waitForTimeout(1450);
      const r = await seen(H); if (!r || r.length) bad.push(`PONTA ${id} ${JSON.stringify(r)}`);
      await H.shot(`ssfim-${k}-${w}x${h}-${scheme}`);
      await H.ev(`(G.tn.log = (G.tn.log || '') + 'o', G.tn.lv = (G.tn.lv || 0) + 5, gPush())`); await H.waitForTimeout(450);
      const r2 = await seen(H); if (r2 && r2.length) bad.push(`VOLTA ${id} ${JSON.stringify(r2)}`);
      errs.push(...H.errs); await H.context().close();
    }
  }));
  // tela cheia: a vez abriu sem toque neste aparelho; um toque em qualquer lugar entra e o botão some
  const H = await phone(b, {ctx: {viewport: {width: 839, height: 412}}}); await room(H, 4); await lab(H, 'ssnt'); await H.waitForTimeout(900);
  const fs = () => H.evaluate(() => { const x = document.querySelector('.ss-fsb'); return {fs: !!document.fullscreenElement, btn: !!x && getComputedStyle(x).display !== 'none'}; });
  if (await H.evaluate(() => !!document.fullscreenElement)) await H.evaluate(() => document.exitFullscreen());
  await H.waitForTimeout(300); await H.ev(`(MV.ssFsNo = '', MV.ssFs = false)`); const a0 = await fs();
  await H.touchscreen.tap(300, 200); await H.waitForTimeout(500); const a1 = await fs();
  await H.evaluate(() => document.exitFullscreen()); await H.waitForTimeout(400); await H.touchscreen.tap(300, 200); await H.waitForTimeout(400); const a2 = await fs();
  console.log('TELA antes', JSON.stringify(a0), 'toque', JSON.stringify(a1), 'saiu de propósito', JSON.stringify(a2));
  if (!a0.btn || !a1.fs || a1.btn || a2.fs || !a2.btn) bad.push('TELA');
  errs.push(...H.errs); bad.forEach(x => console.log(x)); console.log(bad.length ? 'FALHOU' : 'ok', 'errs', JSON.stringify(errs));
  await b.close(); process.exit(bad.length || errs.length ? 1 : 0);
})();
