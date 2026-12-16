// Mede o STOP da Adedonha: tarefas longas e quadros perdidos, num "celular" com CPU 4x mais lenta
const { chromium, devices } = require('playwright');
const FILE = process.argv[2] || require('path').resolve(__dirname, '..', 'index.html');
const THROTTLE = +(process.argv[3] || 4);
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['Pixel 7'] });
  const page = await ctx.newPage();
  page.on('pageerror', e => console.log('PAGEERR', e.message));
  await page.goto('file://' + FILE);
  await page.waitForTimeout(1500);
  const ev = s => page.evaluate(s => window.__ev(s), s);
  await ev(`simStart(3)`);
  await page.waitForTimeout(2200);
  await ev(`startMode('stop')`); await page.waitForTimeout(400);
  await ev(`act({t:'start'})`); await page.waitForTimeout(600);
  await ev(`act({t:'go'})`); await page.waitForTimeout(800);
  for (let round=1; round<=2; round++){
  if (round===2){ await ev(`G.phase='draw'; drawLetter(); gPush()`); await page.waitForTimeout(500); await ev(`act({t:'go'})`); await page.waitForTimeout(800); }
  await ev(`G.final.forEach((c,i)=>{MV.ans[i]=G.letter+'abc'+i}); modeEl.querySelectorAll('[data-ans]').forEach((el,i)=>el.value=MV.ans[+el.dataset.ans]??'x'); stopPlayStatus()`);
  await page.waitForTimeout(300);
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE });
  // instrumenta: quadros (rAF) e tarefas longas
  await page.evaluate(() => {
    window.__f = []; window.__lt = [];
    new PerformanceObserver(l => l.getEntries().forEach(e => window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ entryTypes: ['longtask'] });
    const loop = t => { window.__f.push(t); if (window.__f.length < 400) requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  });
  await cdp.send('Tracing.start', { categories: 'v8,disabled-by-default-v8.compile,devtools.timeline,disabled-by-default-devtools.timeline.frame,cc,viz', transferMode: 'ReturnAsStream' });
  const box = await page.locator('#stopBtn').boundingBox();
  if (!box) { console.log('no stop btn'); process.exit(1); }
  const t0 = await page.evaluate(() => performance.now());
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(3500);
  const r = await page.evaluate(() => ({ f: window.__f, lt: window.__lt, ph: window.__ev('G.phase') }));
  const done = new Promise(res => cdp.once('Tracing.tracingComplete', res));
  await cdp.send('Tracing.end'); const { stream } = await done;
  let data = ''; for (;;) { const c = await cdp.send('IO.read', { handle: stream }); data += c.data; if (c.eof) break; }
  require('fs').writeFileSync(require('./lib').OUT + '/trace'+round+'.json', data); console.log('--- round', round);
  const f = r.f.filter(t => t >= t0), gaps = [];
  for (let i = 1; i < f.length; i++) { const d = f[i] - f[i - 1]; if (d > 20) gaps.push([Math.round(f[i - 1] - t0), Math.round(d)]); }
  console.log('phase', r.ph);
  console.log('main-thread frame gaps >20ms [t desde o toque, duração]:', JSON.stringify(gaps));
  console.log('long tasks [t, dur]:', JSON.stringify(r.lt.filter(x => x[0] >= t0 - 50).map(x => [x[0] - Math.round(t0), x[1]])));
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  }
  await browser.close();
})();
