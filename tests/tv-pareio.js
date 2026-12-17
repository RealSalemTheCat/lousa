// Quanto demora para o telão parear (celular digita as 4 letras → TV mostra o jogo), com um servidor MQTT local.
// Precisa de um broker MQTT local: LAT=250 node tests/mq-broker.js 18830 (precisa do pacote 'ws': npm i ws; LAT = atraso em ms por salto). Uso: node tests/tv-pareio.js
const { chromium } = require('playwright');
const { URL } = require('./lib');
(async () => {
  const browser = await chromium.launch();
  const B = JSON.stringify(['ws://127.0.0.1:18830']);
  const mk = async (w, h, hash) => { const c = await browser.newContext({viewport:{width:w,height:h}}); await c.addInitScript(b => { try{ localStorage.setItem('lousa.brokers', b); }catch(_){} }, B); const p = await c.newPage(); p.errs=[]; p.on('pageerror', e => p.errs.push(e.message)); await p.goto(URL + hash); await p.waitForTimeout(1500); return p; };
  const ev = (p, s) => p.evaluate(s => window.__ev(s), s);
  const H = await mk(420, 860, ''), T = await mk(1920, 1080, '#telao');
  await ev(H, `simStart(4)`); await H.waitForTimeout(1500);
  await ev(H, `(NET.mode='online', NET.code=NET.code||'4821', 1)`);
  const code = await ev(T, `(TV.pair && TV.pair.code) || ''`);
  console.log('código na TV:', code);
  // anfitrião abre o painel do telão (liga a ponte) e demora um pouco digitando
  await ev(H, `openTvPair()`); await H.waitForTimeout(+process.env.TIPO || 1500);
  const t0 = Date.now(); await ev(H, `tvPairHost('${code}')`);
  let ms = -1; const lim = 30000;
  while (Date.now() - t0 < lim){ const ok = await ev(T, `NET.role==='guest' && NET.roster.length>=4`).catch(() => false); if (ok){ ms = Date.now() - t0; break; } await new Promise(r => setTimeout(r, 50)); }
  console.log(ms < 0 ? 'FALHOU: não pareou' : `pareou em ${ms} ms`);
  await browser.close(); process.exit(ms < 0 || ms > 2500 ? 1 : 0);
})();
