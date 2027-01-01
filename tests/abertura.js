// Abertura do app (canvas #ab, no index.html): começa na logo, acaba sozinha, não escurece a lousa na troca e não prende a tela.
// Uso: node tests/abertura.js   (CEL=360x640)   Falha com CASA, FICA, CLAREIA, TOQUE, FORA e ERRO
const { launch, URL } = require('./lib'), [w, h] = (process.env.CEL || '412x839').split('x').map(Number);
let bad = 0; const falha = (k, m) => { bad++; console.log(k, m); };
(async () => {
  const b = await launch();
  const abre = async (q, o = {}) => { const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, ...o }), p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.goto(URL + q); return p; };
  const casos = []; for (const k of ['app', 'site', 'calma']) for (const s of ['light', 'dark']) casos.push([k, s]);
  await Promise.all(casos.map(async ([k, s]) => {
    const p = await abre('?abertura=' + k, { colorScheme: s }), nm = k + ' ' + s;
    if (!await p.$('#ab')) falha('FICA', nm + ': não começou');
    await p.waitForFunction(() => !document.getElementById('ab'), null, { timeout: 15000 }).catch(() => falha('FICA', nm + ': não saiu da tela'));
    const m = await p.evaluate(() => [__ab.on, document.querySelector('meta[name=theme-color]').content]);
    if (m[0] || m[1] !== (s === 'dark' ? '#111114' : '#f2f0eb')) falha('FICA', nm + ': cor da barra ' + m);
    if (p.errs.length) falha('ERRO', nm + ': ' + p.errs); await p.context().close();
  }));
  // quadro a quadro, em tempo de mentira: o meio da lousa nunca fica mais escuro que a folha e que a lousa
  for (const s of ['light', 'dark']){
    const c = await b.newContext({ viewport: { width: w, height: h }, colorScheme: s, hasTouch: true, isMobile: true }), p = await c.newPage(), now = Date.now();
    await p.clock.install({ time: now }); await p.clock.pauseAt(now + 10); await p.goto(URL + '?abertura=app');
    const img = await c.newPage(), luz = async () => { const B = (await p.screenshot({ clip: { x: w * .5 - 4, y: h * .2, width: 8, height: 8 } })).toString('base64'); return img.evaluate(async B => { const i = new Image(); i.src = 'data:image/png;base64,' + B; await i.decode(); const c = document.createElement('canvas'), x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(2, 2, 1, 1).data[0]; }, B); };
    let min = 255; for (let i = 0; i < 100; i++){ await p.clock.runFor(17); const t = await p.evaluate(() => __ab.t()); if (t > 680){ min = Math.min(min, await luz()); if (t >= 1000) break; } }
    const fim = await luz(); if (min < fim - 6) falha('CLAREIA', `${s}: a lousa escurece na troca (${min} contra ${fim})`);
    await c.close();
  }
  // quem tem pressa: o toque acelera, e a tela não fica presa
  { const p = await abre('?abertura=app'); const t0 = Date.now(); await p.mouse.click(w / 2, h / 2); await p.waitForFunction(() => !document.getElementById('ab')); const d = Date.now() - t0; if (d > 1500) falha('TOQUE', 'o toque não acelerou: ' + d + ' ms'); await p.context().close(); }
  // no site de verdade (http): aparece ao abrir; quem recarrega, volta para uma sala ou chega por convite não espera
  { const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
    const sv = require('http').createServer((q, r) => { const u = q.url.split('?')[0], f = path.join(R, u === '/' ? 'index.html' : u); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'application/json' }); r.end(e ? '' : d); }); }); await new Promise(z => sv.listen(0, z));
    const u = `http://localhost:${sv.address().port}/`, tem = p => p.evaluate(() => !!window.__ab);
    const vai = async (nm, quer, o = {}, h = '', ses) => { const c = await b.newContext({ viewport: { width: w, height: h ? 800 : 839 }, ...o }); if (ses) await c.addInitScript(() => localStorage.setItem('lousa.sess', JSON.stringify({ t: Date.now(), role: 'guest', code: '' }))); const p = await c.newPage(); await p.goto(u + h); if (await tem(p) !== quer) falha('FORA', nm + (quer ? ': não apareceu' : ': apareceu')); if (nm === 'site'){ await p.reload(); if (await tem(p)) falha('FORA', 'recarregar: apareceu'); } await c.close(); };
    // no app instalado, um toque ensina onde a página começa na tela, e a abertura seguinte usa
    { const c = await b.newContext({ viewport: { width: 411, height: 811 }, screen: { width: 411, height: 891 }, hasTouch: true, isMobile: true, userAgent: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 Chrome/140 Mobile Safari/537.36' }), a = await c.newPage();
      await c.addInitScript(() => { const m = window.matchMedia.bind(window); window.matchMedia = q => /display-mode: standalone/.test(q) ? { matches: true, addEventListener(){}, addListener(){} } : m(q); });
      await a.goto(u); const k = await a.evaluate(() => [__ab.k, __ab.sobe]); await a.evaluate(() => document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch', clientX: 200, clientY: 300, screenX: 200, screenY: 332 })));
      const z = await c.newPage(); await z.goto(u); const d = await z.evaluate(() => __ab.sobe); if (k[0] !== 'app' || k[1] !== 0 || d !== -8) falha('CASA', 'o toque não ensinou o lugar: ' + k + ' ' + d); await c.close(); }
    await vai('site', true); await vai('convite', false, {}, '#sala-ABCD-12'); await vai('sala aberta', false, {}, '', 1); await vai('sem movimento', false, { reducedMotion: 'reduce' }); sv.close(); }
  // app instalado: a primeira imagem cai em cima da logo parada do Android (o ícone em 274,3, no meio da tela), senão ela pisca
  { const c = await b.newContext({ viewport: { width: 411, height: 841 }, screen: { width: 411, height: 891 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }), p = await c.newPage(), now = Date.now();
    await p.clock.install({ time: now }); await p.clock.pauseAt(now + 10); await p.goto(URL + '?abertura=app'); const B = (await p.screenshot()).toString('base64'), up = await p.evaluate(() => __ab.sobe), I = require('fs').readFileSync(require('path').join(__dirname, '../icon-leque-mask-512.png')).toString('base64');
    const d = await p.evaluate(async ([B, I, up]) => { const ler = async (b, f) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = 822; c.height = 1682; const x = c.getContext('2d'); f(x, i); return x.getImageData(0, 0, 822, 1682).data; };
      const a = await ler(B, (x, i) => x.drawImage(i, 0, 0)), L = 548.6, o = await ler(I, (x, i) => x.drawImage(i, 411 - L / 2, 841 - up * 2 - L / 2, L, L)); let n = 0, s = 0; for (let k = 0; k < a.length; k += 4) if (o[k] > 70 || a[k] > 70){ n++; s += Math.abs(a[k] - o[k]) + Math.abs(a[k + 1] - o[k + 1]) + Math.abs(a[k + 2] - o[k + 2]); } return s / n / 3; }, [B, I, up]);
    console.log('diferença para o ícone', d.toFixed(2), 'sobe', up); if (d > 6 || Math.abs(up - 11.85) > .1) falha('CASA', 'a primeira imagem não cai em cima do ícone'); await c.close(); }
  // não aparece no Telão
  { const p = await abre('?abertura=app#telao'); if (await p.$('#ab')) falha('FORA', 'apareceu no Telão'); await p.context().close(); }
  // aparelho 4 vezes mais lento: quadros atrasados no movimento
  { const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), p = await c.newPage(); const k = await c.newCDPSession(p); await k.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await p.addInitScript(() => { window.__q = []; let l = 0; const f = n => { const A = window.__ab; if (A && A.on && A.t() > 0 && A.t() < 1000) __q.push([Math.round(n - l), Math.round(A.t())]); l = n; requestAnimationFrame(f); }; requestAnimationFrame(f); });
    await p.goto(URL + '?abertura=app'); await p.waitForFunction(() => window.__ab && !__ab.on, null, { timeout: 30000 }); const q = await p.evaluate(() => __q);
    console.log('quadros', q.length, 'acima de 34 ms:', q.filter(x => x[0] > 34).map(x => x.join('@')).join(' ') || 'nenhum'); await c.close(); }
  console.log(bad ? bad + ' falhas' : 'abertura ok'); await b.close(); process.exit(bad ? 1 : 0);
})();
