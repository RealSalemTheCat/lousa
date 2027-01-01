// Gasto à toa: com a tela parada, o aparelho também precisa parar.
//   node tests/peso.js            celular e Telão (~1 min)
//   node tests/peso.js cel|tv     só um dos dois
// Falha com:
//   PARADA  a página refaz a conta do estilo muitas vezes por segundo sem nada mudar (animação que roda fora da placa de vídeo, laço esquecido)
//   VAZIO   o contorno do relógio limpa uma tela vazia a cada quadro
//   ATRAS   animação em laço continua por baixo de uma tela que cobre tudo
const { chromium } = require('playwright');
const { phone, hostTv, wait } = require('./lib');
const errs = [], bad = (k, m) => { errs.push(k); console.log(k, m); };
const ONLY = process.argv[2];
const conta = async (p, ms = 2500) => { const c = await p.context().newCDPSession(p); await c.send('Performance.enable'); const g = async () => (await c.send('Performance.getMetrics')).metrics.find(m => m.name === 'RecalcStyleCount').value, a = await g(); await wait(ms); const r = Math.round((await g() - a) / ms * 1000); await c.detach(); return r; };
const cena = async (H, s, ms) => { await H.ev(`(labRun('${s}'),1)`); for (let i = 0; i < 100; i++){ await wait(150); if (!await H.ev('labBusy')) break; } await wait(ms); };
const LIMPA = () => { const f = CanvasRenderingContext2D.prototype.clearRect; window.__lp = 0; CanvasRenderingContext2D.prototype.clearRect = function(...a){ if (this.canvas.classList.contains('tp-rim')) window.__lp++; return f.apply(this, a); }; };
(async () => {
  const b = await chromium.launch();
  const cel = async () => {
    const H = await phone(b, { scheme: 'dark', ctx: { viewport: { width: 412, height: 800 } } }); await H.ev('(S.g.dev = true, S.g.fx = "full", 1)'); await H.evaluate(LIMPA);
    for (const s of ['advote', 'rspts']){ await cena(H, s, 6000); const n = await conta(H); console.log(`celular ${s}: ${n} contas de estilo por segundo`); if (n > 8) bad('PARADA', `celular ${s}: ${n}/s`); }
    for (const s of ['write', 'ssnt']){ await cena(H, s, 2500); const a = await H.evaluate(() => window.__lp); await wait(1500); const n = await H.evaluate(() => window.__lp) - a; console.log(`celular ${s}: ${n} limpezas do contorno vazio`); if (n > 2) bad('VAZIO', `${s}: ${n} em 1,5 s`); }
    await cena(H, 'stopend', 3000);
    const v = await H.evaluate(() => document.body.classList.contains('pfon') ? document.getAnimations().filter(a => a.playState === 'running' && a.effect.getComputedTiming().iterations === Infinity && a.effect.target.closest('.cer')).length : -1);
    console.log('fim simples por baixo da final:', v < 0 ? 'a final não abriu aqui' : v + ' animações'); if (v > 0) bad('ATRAS', `${v} animações do fim simples`);
  };
  const tv = async () => {
    const { H, T, end } = await hostTv(b, { n: 5, w: 1280, h: 720 }); await H.ev('(S.g.dev = true, 1)');
    for (const s of ['advote', 'rsrev']){ await cena(H, s, 4000); const n = await conta(T); console.log(`Telão ${s}: ${n} contas de estilo por segundo`); if (n > 12) bad('PARADA', `Telão ${s}: ${n}/s`); }
    await cena(H, 'imdec', 3000); const n = await T.evaluate(() => { const g = document.querySelector('.tv-bg'); return !!document.querySelector('.im-ontv') && !!g && g.getClientRects().length; }); if (n) bad('ATRAS', 'fundo do Telão vivo por baixo do palco');
    await cena(H, 'advote', 1500); if (!await T.evaluate(() => document.querySelector('.tv-bg').getClientRects().length)) bad('ATRAS', 'o fundo do Telão não voltou depois do palco');
    await end();
  };
  await Promise.all([ONLY === 'tv' ? 0 : cel(), ONLY === 'cel' ? 0 : tv()]);
  await b.close(); console.log(errs.length ? 'FALHOU' : 'ok'); process.exit(errs.length ? 1 : 0);
})();
