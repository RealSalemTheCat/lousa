// Ajudantes dos testes: abre o app (file://) num navegador headless com o gancho window.__ev,
// junta erros de página e falha (exit 1) no fim se houver algum.
const path = require('path'), fs = require('fs');
const { chromium, devices } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const URL = 'file://' + path.join(ROOT, 'index.html');
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const wait = ms => new Promise(r => setTimeout(r, ms));
// NAV=/caminho/do/chrome roda o teste num navegador antigo (o do Chromecast de 2ª e 3ª geração é o Chromium 90)
async function launch(){ return chromium.launch(process.env.NAV ? { executablePath: process.env.NAV, args: ['--no-sandbox', '--headless', '--allow-file-access-from-files'] } : {}); }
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
// moedas e selos de pontos do Conexões contra todo ancestral que recorta (con-pontos.js e tv-con-anim.js); resultado em window.__pts
const PTS_JS = `(() => {
  const R = window.__pts = {cut: {}, seen: {}, out: {}, on: true};
  const vis = e => { let o = 1; for (let p = e; p && p.nodeType === 1; p = p.parentElement) o *= +getComputedStyle(p).opacity; return o; };
  const clipBy = e => { const l = []; for (let p = e.parentElement; p && p !== document.documentElement; p = p.parentElement) if (getComputedStyle(p).overflowX !== 'visible') l.push(p); return l; };
  const tick = () => {
    if (!R.on) return;
    document.querySelectorAll('.cxpip,.cxcoin,.cxfan-p,.tvcxp .cxg:first-child .mtag').forEach(e => {
      if (vis(e) < .15) return; const r = e.getBoundingClientRect(); if (r.width < 4) return;
      const k = e.classList[0]; R.seen[k] = (R.seen[k] || 0) + 1;
      const n = p => Math.max(p.top - r.top, r.bottom - p.bottom, p.left - r.left, r.right - p.right);
      for (const p of clipBy(e)){ const v = n(p.getBoundingClientRect()); if (v > .5) R.cut[k + ' por ' + (p.id || p.className)] = Math.max(R.cut[k + ' por ' + (p.id || p.className)] || 0, Math.round(v)); }
      const w = n({left:0, top:0, right:innerWidth, bottom:innerHeight}); if (w > .5) R.cut[k + ' pela tela'] = Math.round(w);
    });
    const st = document.querySelector('#cxStage'); if (st) st.querySelectorAll('.cxcf,.cxflash,.cxred,.cxdust').forEach(e => { if (!clipBy(e).some(p => st.contains(p))) R.out[e.classList[0]] = 1; });
    requestAnimationFrame(tick);
  }; tick(); })()`;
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
// celular anfitrião + Telão ligados por um fio de mentira. lat = atraso do fio em ms (a ponte de verdade passa de 1 s às vezes)
// volta: o que a TV fala (som liberado, sinal de vida) também chega ao anfitrião; st.mudo corta esse caminho
async function hostTv(b, { n = 4, w = 1366, h = 650, lat = 0, som = false, volta = false } = {}){
  const H = await phone(b), T = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(), st = { run: true, lat };
  T.errs = []; T.on('pageerror', e => T.errs.push(e.message)); if (process.env.GRADE) await T.addInitScript(GRADE_JS);
  await T.goto(URL + '#telao'); await T.waitForTimeout(1200); T.ev = x => T.evaluate(x => window.__ev(x), x);
  T.shot = name => T.screenshot({ path: path.join(OUT, name + '.png') });
  await H.ev(`simStart(${n})`); await H.waitForTimeout(1500);
  await H.ev(`(NET.code='4821', window.__q=[], NET.peers.set('tvp', {open:true, st:'idle', card:null, close(){}, send(o){ window.__q.push(JSON.stringify(o)); }}), hostMsg(NET.peers.get('tvp'), {k:'hello', p:{id:'tvX', name:'Telão', tv:true}}), 1)`);
  await T.ev(`(TV.pair=null, NET.role='guest', window.__v=[], NET.host={open:true, send(o){ if (${volta}) window.__v.push(JSON.stringify(o)); }}, NET.code='4821', NET.rules={rev:'together', rvl:'count'}, 1)`);
  const pump = (async () => { while (st.run){ try{
    if (volta){ const v = await T.ev(`(()=>{const q=window.__v; window.__v=[]; return q})()`); if (v.length && !st.mudo) await H.ev(`(${JSON.stringify(v)}.forEach(x => hostMsg(NET.peers.get('tvp'), JSON.parse(x))), 1)`); }
    const q = await H.ev(`(()=>{const q=window.__q; window.__q=[]; const t=NET.peers.get('tvp'); if (t){ if (!${volta}) t.seen=Date.now(); t.open=true; } return q})()`);
    if (q.length) await T.ev(`(L => setTimeout(() => L.forEach(x => guestMsg(JSON.parse(x))), ${st.lat}) && 1)(${JSON.stringify(q)})`);
  }catch(e){ if (st.run) T.errs.push(e.message); } await wait(50); } })();
  await wait(500); if (som){ await T.mouse.click(w / 2, h / 2); await T.ev('(TV.snd = true, ac(), tvApplyCfg(), 1)'); await wait(300); }
  return { H, T, st, end: async () => { st.run = false; await pump; } };
}
module.exports = { GRADE_JS, PTS_JS, gradeOut, ROOT, URL, OUT, wait, launch, phone, hostTv, room, done, devices };
