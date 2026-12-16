const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const [nm, opt] of [['phone', {...devices['Pixel 7']}], ['pc', {viewport:{width:1280,height:800}}]]){
    const ctx = await b.newContext(opt); const H = await ctx.newPage(); const errs=[]; H.on('pageerror', e => errs.push(e.message));
    await H.goto(require('./lib').URL); await H.waitForTimeout(1200);
    console.log(nm, 'dock backdrop:', await H.evaluate(() => getComputedStyle(document.querySelector('.dock')).backdropFilter));
    if (nm === 'pc'){ await ctx.close(); continue; }
    const cdp = await ctx.newCDPSession(H); await cdp.send('Emulation.setCPUThrottlingRate', {rate: 4});
    const ev = s => H.evaluate(s => window.__ev(s), s);
    await ev(`P().text='Olá turma'; txt.textContent=P().text; render()`);
    const trs = await ev(`TRANS.map(x=>x[0])`); const bad = [];
    for (const t of trs){
      await ev(`P().trans='${t}'; save()`);
      await ev(`wantShow()`); await H.waitForTimeout(1600);
      const a = await H.evaluate(() => ({p: document.body.classList.contains('presenting'), s: document.body.classList.contains('settled'), op: getComputedStyle(document.getElementById('board')).opacity, f: document.getElementById('board').style.filter}));
      await ev(`exitPresent()`); await H.waitForTimeout(1300);
      const z = await H.evaluate(() => ({p: document.body.className, bc: document.getElementById('board').className, op: getComputedStyle(document.getElementById('board')).opacity, top: getComputedStyle(document.querySelector('.top')).visibility, f: document.getElementById('board').style.filter}));
      const ok = a.p && a.s && a.op === '1' && !a.f && !z.p.includes('presenting') && z.bc === 'board' && z.op === '1' && z.top === 'visible' && !z.f;
      if (!ok) bad.push([t, a, z]);
    }
    console.log('transições com problema:', JSON.stringify(bad)); console.log('errs', errs);
    await ctx.close();
  }
  await b.close();
})();
