// Para cada tema × situação, conta quantas camadas de texto ficam visíveis no quadro.
const { chromium, devices } = require('playwright');
const OUT = require('./lib').OUT + '/';
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({...devices['iPhone 13'], deviceScaleFactor:1});
  const H = await ctx.newPage(); H.errs = []; H.on('pageerror', e => H.errs.push(e.message));
  await H.goto(require('./lib').URL); await H.waitForTimeout(1500);
  const themes = await H.evaluate(() => window.__ev('THEME_ORDER'));
  const layers = () => H.evaluate(() => {
    const vis = el => { if (!el || el.hidden) return 0; let o = 1, n = el; while (n && n !== document.body){ const cs = getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden') return 0; o *= +cs.opacity; n = n.parentElement; } return +o.toFixed(2); };
    const tb = document.querySelector('.txt-box'), tk = document.querySelector('.tick-box'), lw = document.querySelector('#ledWrap');
    const txtOn = tb && tb.textContent.trim() && getComputedStyle(tb.querySelector('*') || tb).color !== 'rgba(0, 0, 0, 0)' ? vis(tb) : 0;
    const ttxt = document.querySelector('.ledit') ? 0 : txtOn;
    return {txt: ttxt, tick: tk && tk.textContent.trim() ? vis(tk) : 0, led: vis(lw), text: (tb && tb.textContent.trim().slice(0, 20))};
  });
  const bad = [];
  const check = async (tag, k, anim) => {
    const L = await layers();
    const n = [L.txt, L.tick, L.led].filter(x => x > 0.01).length;
    if (n > 1){ bad.push([tag, k, anim, L]); await H.locator('#board, .board').first().screenshot({path: OUT + `bad_${tag}_${k}_${anim}.png`}).catch(()=>{}); }
  };
  for (const anim of ['none', 'roll']){
    for (const k of themes){
      await H.evaluate(([k, anim]) => window.__ev(`(()=>{ P().theme='${k}'; P().variant=0; P().anim='${anim}'; P().text=''; applyTheme(); openSheet('theme'); })()`), [k, anim]);
      await H.waitForTimeout(700);
      await check('sheet', k, anim);
      await H.evaluate(() => window.__ev('closeSheet()')); await H.waitForTimeout(450);
      await check('idle', k, anim);
      await H.evaluate(() => window.__ev(`(()=>{ P().text='Olá turma'; save(); render(); })()`)); await H.waitForTimeout(200);
      await check('text', k, anim);
      await H.evaluate(() => window.__ev(`(()=>{ P().text=''; save(); setMode('draw'); render(); })()`)); await H.waitForTimeout(200);
      await check('draw', k, anim);
      await H.evaluate(() => window.__ev(`(()=>{ setMode('text'); render(); })()`)); await H.waitForTimeout(100);
    }
  }
  console.log('bad', JSON.stringify(bad, null, 1));
  console.log('errs', H.errs); await b.close();
})();
