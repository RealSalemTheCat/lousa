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
  // CEL=360x740 troca o tamanho do celular em qualquer teste
  const cel = process.env.CEL && { viewport: Object.fromEntries(process.env.CEL.split('x').map((n, i) => [i ? 'height' : 'width', +n])) };
  const ctx = await b.newContext({ ...devices['Pixel 7'], deviceScaleFactor: 1, ...(cel || {}), ...extra });
  const H = await ctx.newPage(); H.errs = [];
  if (process.env.GRADE) await H.addInitScript(GRADE_JS);
  H.on('pageerror', e => H.errs.push(e.message));
  await H.goto(URL + hash); await H.waitForTimeout(1300);
  H.ev = x => H.evaluate(x => window.__ev(x), x);
  if (scheme) await H.ev(`S.g.scheme='${scheme}'; save(); applyTheme()`);
  H.shot = (name, clip) => H.screenshot({ path: path.join(OUT, name + '.png'), ...(clip ? { clip } : {}) });
  return H;
}
// GRADE=1: a cada 150 ms procura grade cuja trilha ficou mais larga que a caixa (um filho largo,
// como brilho ou anel, alarga a coluna implícita e tira tudo do centro; armadilha 12 do CLAUDE.md)
const GRADE_JS = `(() => {
  window.__grid = {};
  const nm = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + [...e.classList].map(c => '.' + c).join('');
  setInterval(() => {
    for (const e of document.querySelectorAll('body *')){
      const cs = getComputedStyle(e);
      if (!/grid/.test(cs.display) || !e.offsetWidth) continue;
      const tr = cs.gridTemplateColumns.split(' ').map(parseFloat).filter(n => n > 0); // auto-fit: trilha vazia vale 0 e o vão dela some
      const gap = parseFloat(cs.columnGap) || 0;
      const sum = tr.reduce((a, n) => a + n, 0) + gap * Math.max(0, tr.length - 1);
      const box = e.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      if (sum > box + 1.5){
        const k = nm(e); const big = [...e.children].sort((a, b) => b.offsetWidth - a.offsetWidth)[0];
        window.__grid[k] = 'trilha ' + Math.round(sum) + ' > caixa ' + Math.round(box) + (big ? ' (maior filho ' + nm(big) + ' ' + big.offsetWidth + ')' : '');
      }
    }
  }, 150);
})()`;
// sala simulada com n jogadores de mentira (bots); espera todos entrarem
async function room(H, n){ await H.ev(`simStart(${n})`); await H.waitForTimeout(800 + n * 420); }
async function gradeOut(pages){
  if (!process.env.GRADE) return;
  const all = {};
  for (const p of pages){ try { Object.assign(all, await p.evaluate(() => window.__grid || {})); } catch(e){} }
  const k = Object.keys(all);
  console.log('GRADE', k.length ? '' : 'ok'); k.forEach(x => console.log('  GRADE', x, all[x]));
}
async function done(b, pages, extra){
  await gradeOut(pages);
  const errs = pages.flatMap(p => p.errs || []);
  console.log(extra ? extra + ' ' : '', 'errs', JSON.stringify(errs));
  return b.close().then(() => process.exit(errs.length ? 1 : 0));
}
module.exports = { GRADE_JS, gradeOut, ROOT, URL, OUT, wait, launch, phone, room, done, devices };
