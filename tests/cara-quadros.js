// É a Sua Cara: fotografa as cenas do laboratório em momentos fixos, no celular e (TELAO=WxH) no Telão, para olhar.
// Uso: node tests/cara-quadros.js [cenas,separadas] (N=6, CEL, SCH, TELAO=1280x720) -> tests/out/caq-<cena>.png
const { launch, phone, hostTv, wait, OUT } = require('./lib'); const path = require('path');
const T = {impr:[1500, 7600, 8200, 8900, 9200, 9600, 10200, 11200, 12200, 13100, 15000, 15900, 17600, 19500], imprpego:[1500, 6900, 7300, 7700, 8100, 8800, 9600, 10200, 11200, 13500, 15000, 16400], impracus:[7000, 7400, 7800, 8600, 10400, 11400, 13400, 14800, 16500], imprfim:[8000, 20000], capr:[1100, 1900, 2700, 3000, 3300, 3550, 3700, 4500, 5000, 5400, 5900, 6750, 6900, 7300, 8200, 8600, 9000, 9400, 11600, 12100, 12600, 13300, 13700, 14600, 16000], caprdose:[3300, 4700, 5300, 6500, 6700, 6900, 7300, 8300, 9300, 10000, 10500, 11000, 12600, 13600, 14200, 15500], caprme:[3300, 5300, 6900, 7400], caprrand:[7300, 7900, 8600, 8900, 9300, 9700, 11500], caprfoto:[900, 1200, 1500, 1700, 1900, 2700, 3400, 4600, 5200, 8000, 9500], caprduo:[2900, 3300, 3600, 4700, 5300, 6700, 9000, 9900, 10300, 10700, 11800, 12300, 12700, 13100, 13500, 14500], caask:[500, 1300, 2600, 3600, 5200], capass:[2500, 4500], cahand:[4500, 5100, 5900, 8500], catime:[9000, 14500, 17500, 20000, 24000], caone:[1500, 3000, 4600, 5800, 6700, 7300, 9000], catie:[5200, 6600, 9000], cablind:[3000, 5200, 9000], canone:[3000, 5500, 8500], cascore:[900, 2000, 4000], caend:[6000, 14000, 22000]};
(async () => {
  const b = await launch(), N = +process.env.N || 6, K = (process.argv[2] || Object.keys(T).join()).split(','), bad = [], s = await (await b.newContext()).newPage();
  for (const c of K){
    const [w0, h0] = (process.env.TELAO || '').split('x'), R = w0 ? await hostTv(b, {n: 3, w: +w0, h: +h0}) : {H: await phone(b, {scheme: process.env.SCH || 'dark'})}, {H, T: V} = R;
    await H.ev(`(S.g.dev = true, S.g.lab = {fx:'enc', p:${N}, n:3, ds:'card'}, save(), 1)`); if (V && process.env.SCH) await H.ev(`(S.g.scheme='${process.env.SCH}', save(), applyTheme(), 1)`);
    const im = [], t0 = Date.now(); H.ev(`(labRun('${c}'), 1)`).catch(e => bad.push(c + ' ' + e.message));
    for (const t of T[c]){ await wait(Math.max(0, t - (Date.now() - t0))); im.push((await (V || H).screenshot({type:'jpeg', quality:80})).toString('base64')); }
    const z = await H.evaluate(() => [innerWidth, innerHeight]); const v = V && V.viewportSize(), w = V ? 640 : 300, n = Math.min(im.length, V ? 3 : 7);
    await s.setViewportSize({width: n * (w + 6), height: Math.ceil(im.length / n) * Math.round(w * (V ? v.height / v.width : z[1] / z[0]) + 6)}); await s.setContent(`<body style="margin:0;background:#888;display:flex;flex-wrap:wrap;gap:6px">${im.map(i => `<img style="width:${w}px;display:block" src="data:image/jpeg;base64,${i}">`).join('')}`); await wait(200);
    await s.screenshot({path: path.join(OUT, `caq${process.env.TAG || ''}-${c}.png`)}); const er = [...H.errs, ...(V ? V.errs : [])]; if (er.length) bad.push(c + ': ' + er.join(' | ')); if (R.end) await R.end(); await H.context().close(); if (V) await V.context().close();
  }
  await b.close(); console.log(bad.length ? 'FALHOU\n' + bad.join('\n') : 'ok'); process.exit(bad.length ? 1 : 0);
})();
