// Ajudantes dos testes: abre o app (file://) num navegador headless com o gancho window.__ev,
// junta erros de página e falha (exit 1) no fim se houver algum.
const path = require('path'), fs = require('fs');
const { chromium, devices } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const URL = 'file://' + path.join(ROOT, 'index.html');
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const wait = ms => new Promise(r => setTimeout(r, ms));
async function launch(){ return chromium.launch(); }
// abre uma página "celular" (Pixel 7, escala 1) já carregada; scheme: 'dark' | 'light'
async function phone(b, { scheme = 'dark', hash = '', ctx: extra = {} } = {}){
  const ctx = await b.newContext({ ...devices['Pixel 7'], deviceScaleFactor: 1, ...extra });
  const H = await ctx.newPage(); H.errs = [];
  H.on('pageerror', e => H.errs.push(e.message));
  await H.goto(URL + hash); await H.waitForTimeout(1300);
  H.ev = x => H.evaluate(x => window.__ev(x), x);
  if (scheme) await H.ev(`S.g.scheme='${scheme}'; save(); applyTheme()`);
  H.shot = (name, clip) => H.screenshot({ path: path.join(OUT, name + '.png'), ...(clip ? { clip } : {}) });
  return H;
}
// sala simulada com n jogadores de mentira (bots); espera todos entrarem
async function room(H, n){ await H.ev(`simStart(${n})`); await H.waitForTimeout(800 + n * 420); }
function done(b, pages, extra){
  const errs = pages.flatMap(p => p.errs || []);
  console.log(extra ? extra + ' ' : '', 'errs', JSON.stringify(errs));
  return b.close().then(() => process.exit(errs.length ? 1 : 0));
}
module.exports = { ROOT, URL, OUT, wait, launch, phone, room, done, devices };
