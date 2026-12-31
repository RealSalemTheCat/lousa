// Navegador antigo na TV (o Chromecast de 2ª e 3ª geração tem o Chromium 90): o app converte o CSS que ele não entende (cmPoly, cqCSS).
// Uso: node tests/tv-antigo.js                      finge que o navegador não entende e compara com o jeito normal
//      NAV=/caminho/chrome node tests/tv-antigo.js  roda num navegador antigo de verdade (e compara com o novo)
// Falha com SOBRA (medida nova que ficou sem converter), TAMANHO (carta, desenho ou avatar fora do tamanho normal), COR (mistura de cores
// diferente da original), PODIO (cena do fim fora do centro) e LACO (enfeite que não para com o Modo Desempenho).
const { URL, OUT } = require('./lib'), { chromium } = require('playwright');
const VELHO = `(() => { const o = CSS.supports.bind(CSS); CSS.supports = (p, v) => { const t = p + ':' + (v === undefined ? '' : v);
  return /color-mix|[\\d.](cq[wh]|[sdl]v[hw])|^mask|^background-clip/.test(t) ? false : v === undefined ? o(p) : o(p, v); }; })()`;
const CENAS = [['sslr', '.ss-card'], ['ssnt', '.ss-card'], ['ssplate', '.ss-plate'], ['adok', '.avq-i'], ['ok', '.avq-i'], ['rsrev', '.rscard .rsmini'], ['flflow', '.flx-w']];
(async () => {
  const bad = [], arg = { args: ['--allow-file-access-from-files', '--no-sandbox'] };
  const bs = [await chromium.launch(arg), await chromium.launch(process.env.NAV ? { executablePath: process.env.NAV, args: [...arg.args, '--headless'] } : arg)];
  const abre = async (i, hash = '', vp = { width: 412, height: 839 }) => { const p = await (await bs[i].newContext({ viewport: vp, isMobile: !hash, hasTouch: !hash })).newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message + (process.env.PILHA ? e.stack : "")));
    if (i && !process.env.NAV) await p.addInitScript(VELHO); await p.goto(URL + hash); await p.waitForTimeout(1300); p.ev = x => p.evaluate(x => window.__ev(x), x); return p; };
  const mede = async (i, [cena, sel]) => { const p = await abre(i); const tem = await p.ev(`LAB_SC ? JSON.stringify(LAB_SC).includes('"${cena}"') : false`).catch(() => false);
    if (!tem) return { falta: 1 }; await p.ev(`labRun('${cena}')`); let r = null;
    for (let t = 0; t < 60 && !r; t++){ await p.waitForTimeout(250); r = await p.evaluate(s => { const l = [...document.querySelectorAll(s)].filter(e => e.offsetWidth > 1); return l.length ? [l[0].offsetWidth, l[0].offsetHeight] : null; }, sel); }
    await p.waitForTimeout(1500); r = await p.evaluate(s => { const e = [...document.querySelectorAll(s)].filter(e => e.offsetWidth > 1)[0]; return e && [e.offsetWidth, e.offsetHeight]; }, sel) || r;
    await p.screenshot({ path: `${OUT}/antigo-${cena}-${i}.png` }); if (p.errs.length) bad.push('ERRO ' + p.errs[0]); await p.context().close(); return { r }; };
  await Promise.all(CENAS.map(async c => { const [a, b] = await Promise.all([mede(0, c), mede(1, c)]); if (a.falta) return bad.push('CENA ' + c[0]);
    console.log(c.join(' '), 'normal', a.r, 'antigo', b.r); if (!a.r || !b.r || a.r.some((v, i) => Math.abs(v - b.r[i]) > Math.max(2, v * .02))) bad.push('TAMANHO ' + c[0]); }));
  // cores: a mesma variável e as mesmas misturas, resolvidas dos dois jeitos
  const cor = async i => { const p = await abre(i); const r = await p.evaluate(() => { const o = {}, d = document.createElement('div'); document.body.appendChild(d);
      const lê = c => { const m = c.match(/[\d.]+/g).map(Number); return /color\(srgb/.test(c) ? [m[0] * 255, m[1] * 255, m[2] * 255, m[3] === undefined ? 1 : m[3]] : [m[0], m[1], m[2], m[3] === undefined ? 1 : m[3]]; };
      for (const k of ['adx-st', 'flx-st', 'ss-tl', 'tvrs-card', 'nbtn', 'ss-bar', 'ss-tbar']){ d.className = k; d.setAttribute('style', '--nb:#e5484d'); const cs = getComputedStyle(d); o[k] = [lê(cs.borderTopColor), lê(cs.backgroundColor)]; }
      const s = [...document.styleSheets].length && [...document.querySelectorAll('style')].map(x => x.textContent.replace(/\/\*[\s\S]*?\*\//g, '')).join(' ');
      return { o, sobra: (s.match(/[\d.]cq[wh]\b|[\d.][sdl]v[hw]\b|color-mix\([^;}]{0,60}|container-type:[^;}]*/g) || []).slice(0, 5) }; }); await p.context().close(); return r; };
  const [n, v] = await Promise.all([cor(0), cor(1)]); if (v.sobra.length) bad.push('SOBRA ' + v.sobra.join(' | '));
  for (const k in n.o) n.o[k].forEach((c, i) => { if (c[3] < .01 && v.o[k][i][3] < .01) return; const d = c.map((x, j) => Math.abs(x - v.o[k][i][j]) * (j < 3 ? 1 : 100)); if (Math.max(...d) > 4) bad.push(`COR ${k} ${c.map(x => +x.toFixed(2))} x ${v.o[k][i]}`); });
  // Telão: fim de jogo no centro e nada em laço com o Modo Desempenho
  const H = await abre(0), T = await abre(1, '#telao', { width: 1280, height: 720 });
  await H.ev('simStart(5)'); await H.waitForTimeout(1500);
  await H.ev(`(NET.code='4821', window.__q=[], NET.peers.set('tvp', {open:true, st:'idle', card:null, close(){}, send(o){ window.__q.push(JSON.stringify(o)); }}), hostMsg(NET.peers.get('tvp'), {k:'hello', p:{id:'tvX', name:'Telão', tv:true}}), 1)`);
  await T.ev(`(TV.pair=null, NET.role='guest', NET.host={open:true, send(){}}, NET.code='4821', NET.rules={rev:'together', rvl:'count'}, 1)`);
  let run = true; const pump = (async () => { while (run){ const q = await H.ev(`(()=>{const q=window.__q; window.__q=[]; const t=NET.peers.get('tvp'); if (t){ t.seen=Date.now(); t.open=true; } return q})()`); if (q.length) await T.ev(`(${JSON.stringify(q)}).forEach(x=>guestMsg(JSON.parse(x))),1`); await T.waitForTimeout(80); } })();
  const laco = async nome => { const l = await T.evaluate(() => document.getAnimations().filter(a => a.playState === 'running' && a.effect.getTiming().iterations === Infinity).map(a => a.animationName || 'waapi')); if (l.length) bad.push(`LACO ${nome} ${[...new Set(l)]}`); };
  await H.ev(`(tvCtlSet('leve', 1), 1)`); await T.waitForTimeout(2500); await laco('sala');
  await H.ev(`startMode('stop')`); await T.waitForTimeout(2500); await laco('regras');
  await H.ev(`act({t:'start'})`); await T.waitForTimeout(3000); await H.ev(`(gAll().forEach((id, i) => { G.totals[id] = 60 - i * 7; }), G.phase='end', G.v0=Date.now(), gPush(), 1)`); await T.waitForTimeout(5500); await laco('fim'); if (!await T.$('.pf:not([hidden])')) bad.push('FINAL não abriu na TV');
  await T.screenshot({ path: `${OUT}/antigo-final.png` });   // a final no Modo Desempenho; daqui em diante, o fim simples (a reserva)
  for (const p of [H, T]) await p.ev('(PF.fail = 1)'); await H.ev(`(G.v0 = Date.now(), gPush(), 1)`); await T.waitForTimeout(5500); await laco('fim simples');
  const c = await T.evaluate(() => { const e = document.querySelector('.tv-end'); if (!e) return null; const l = [...e.querySelectorAll('.cer-st')].map(x => { const r = document.createRange(); r.selectNode(x); const q = r.getBoundingClientRect(); return [q.left, q.right]; })[0]; return [getComputedStyle(e.closest('.tv-sc')).transform, l]; });
  console.log('fim', JSON.stringify(c)); if (!c) bad.push('PODIO sem cena'); else if (c[0] !== 'none' && +c[0].match(/[\d.]+/)[0] < .95) bad.push('PODIO ' + c[0]);
  await T.screenshot({ path: `${OUT}/antigo-fim.png` }); run = false; await pump; if (H.errs.length || T.errs.length) bad.push('ERRO ' + [...H.errs, ...T.errs][0]);
  for (const b of bs) await b.close(); console.log('com problema:', JSON.stringify(bad)); process.exit(bad.length ? 1 : 0);
})();
