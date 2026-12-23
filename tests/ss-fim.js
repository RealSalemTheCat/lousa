// Super Senha: encerrar a vez à força e tela cheia.
// Falha com PONTA (depois da queda ainda se vê carta ou letreiro no palco), VOLTA (uma marca atrasada traz as cartas de volta)
// e TELA (o primeiro toque na tela da testa não entra em tela cheia, ou o botão continua aparecendo depois de entrar).
// DEITADO: depois da Carta na Testa a tela não volta para em pé. O giro do aparelho é de mentira (trava lenta, trava que nunca responde,
// celular ainda de lado, sem sensor, tela cheia que já era da pessoa).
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
  await Promise.all([['lenta', 700, 1], ['muda', 1e9, 1], ['rapida', 20, 1], ['semsensor', 20, 0], ['propria', 20, 1]].map(async ([k, ms, sensor]) => {
    const P = await phone(b, {ctx: {viewport: {width: 412, height: 839}}}); await room(P, 4);
    await P.evaluate(ms => { const o = screen.orientation; window.__o = {lock: '', calls: []};   // a trava vale na hora em que responde; sair da tela cheia solta
      const put = (k, v) => Object.defineProperty(o, k, {configurable: true, value: v}); let n = 0;
      put('lock', x => { const me = ++n; window.__o.calls.push(x); if (!document.fullscreenElement) return Promise.reject(new Error('sem tela cheia'));
        return new Promise((ok, no) => setTimeout(() => { if (me !== n){ no(new Error('trocada')); return; } window.__o.lock = x; ok(); }, x === 'landscape' ? ms : 20)); });
      put('unlock', () => { n++; window.__o.lock = ''; window.__o.calls.push('solta'); });
      document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) window.__o.lock = ''; }); }, ms);
    if (k === 'propria'){ await P.evaluate(() => { document.body.addEventListener('pointerdown', () => document.documentElement.requestFullscreen(), {once: true}); }); await P.touchscreen.tap(200, 500); await P.waitForTimeout(500); }
    const lado = (up, ms2) => sensor ? P.evaluate(([up, ms2]) => new Promise(ok => { const t = setInterval(() => dispatchEvent(new DeviceOrientationEvent('deviceorientation', {alpha: 0, beta: up ? 70 : 5, gamma: up ? 4 : -80})), 60); setTimeout(() => { clearInterval(t); ok(); }, ms2); }), [up, ms2]) : P.waitForTimeout(ms2);
    const st = () => P.evaluate(() => ({fs: !!document.fullscreenElement, lock: window.__o.lock, calls: window.__o.calls.join(' ')}));
    await lab(P, 'ssnt'); await P.waitForTimeout(400); await P.touchscreen.tap(200, 400); await P.waitForTimeout(k === 'lenta' || k === 'muda' ? 150 : 900); const s0 = await st();
    await P.ev(`act({t:'ssEndTurn'})`); await P.waitForFunction(() => window.__ev(`G.phase !== 'play'`), null, {timeout: 9000}); await lado(false, 1700); const s1 = await st(); await lado(true, 1500); const s2 = await st();
    console.log('GIRO', k, JSON.stringify([s0, s1, s2]));
    if (!s0.fs) bad.push(`DEITADO ${k} a vez não entrou em tela cheia`);
    if (sensor && !(s1.fs && s1.lock === 'portrait')) bad.push(`DEITADO ${k} celular de lado: a tela não ficou em pé`);
    if (k === 'propria' ? !s2.fs || s2.lock === 'landscape' : s2.fs || s2.lock) bad.push(`DEITADO ${k} no fim`);
    errs.push(...P.errs); await P.context().close(); }));
  errs.push(...H.errs); bad.forEach(x => console.log(x)); console.log(bad.length ? 'FALHOU' : 'ok', 'errs', JSON.stringify(errs));
  await b.close(); process.exit(bad.length || errs.length ? 1 : 0);
})();
