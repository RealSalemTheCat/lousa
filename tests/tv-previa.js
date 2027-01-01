// Prévia do Telão no painel do celular: é o Telão de verdade em miniatura e precisa mostrar a mesma cena da TV.
// Uso: node tests/tv-previa.js   (CEL=360x640, SCH=light, TV=800x1280 para TV em pé)
// Falha com CENA (cena ou textos diferentes dos da TV), AJUSTE (margem, tamanho ou chave não chega), REFEZ (a prévia recarregou),
// ABAS (as abas saem do lugar), CORTA (algo passa da largura), PRESA (a prévia sai do topo ao rolar), AMPLIA, GRAVA (a prévia
// mexeu nos dados do celular), MEIO (número fora do meio entre o − e o +), SOBRA (a prévia continua viva com o painel fechado) e TOQUE (toque na prévia não amplia).
// Imagens: tests/out/tvmi-*.png
const { URL, OUT, launch, phone } = require('./lib');
(async () => {
  const b = await launch(), [W, HH] = (process.env.TV || '1920x1080').split('x').map(Number), bad = [], tag = (process.env.CEL || 'pixel') + (process.env.SCH || '') + (process.env.TV || '');
  const H = await phone(b, { scheme: process.env.SCH || 'dark' }), T = await (await b.newContext({ viewport: { width: W, height: HH } })).newPage();
  T.errs = []; T.on('pageerror', e => T.errs.push(e.message)); await T.goto(URL + '#telao'); await T.waitForTimeout(1200);
  const tv = x => T.evaluate(x => window.__ev(x), x), w = ms => H.waitForTimeout(ms);
  await H.ev('simStart(5)'); await w(2600);
  await H.ev(`(NET.code='4821', window.__q=[], NET.peers.set('tvp', {open:true, st:'idle', card:null, close(){}, send(o){ window.__q.push(JSON.stringify(o)); }}), hostMsg(NET.peers.get('tvp'), {k:'hello', p:{id:'tvX', name:'Telão', tv:true}}), 1)`);
  await tv(`(window.__r=[], TV.pair=null, NET.role='guest', NET.host={open:true, send(o){ window.__r.push(JSON.stringify(o)); }}, NET.code='4821', NET.off=0, NET.offOk=true, 1)`);
  let run = true;
  const pump = (async () => { while (run){
    const q = await H.ev(`(()=>{const q=window.__q; window.__q=[]; const t=NET.peers.get('tvp'); if (t){ t.seen=Date.now(); t.open=true; } return q})()`);
    if (q.length) await tv(`(${JSON.stringify(q)}).forEach(x=>guestMsg(JSON.parse(x))),1`);
    const r = (await tv(`(()=>{const r=window.__r; window.__r=[]; return r})()`)).filter(x => x.includes('"tvst"'));
    if (r.length) await H.ev(`(${JSON.stringify(r)}).forEach(x=>{const p=NET.peers.get('tvp'); if (p) hostMsg(p, JSON.parse(x))}),1`);
    await T.waitForTimeout(60); } })();
  await tv('tvState(true)'); await w(400);
  const fr = () => H.frames().find(f => f.url().includes('telao-previa'));
  const cena = f => f.evaluate(() => { const s = document.querySelector('.tv-scw:not(.out)'), t = e => e ? e.innerText.replace(/\d+:\d\d/g, '').replace(/\s+/g, ' ').trim() : '';
    return { k: s && s.dataset.k, t: t(document.querySelector('#tvTitle')), s: t(document.querySelector('#tvStrip')), w: innerWidth, h: innerHeight, pad: document.querySelector('#tv').style.padding, fs: document.querySelector('#tv').style.fontSize, leve: document.body.classList.contains('tvleve') }; });
  const igual = async n => { let a, c; for (let i = 0; i < 12; i++){ [a, c] = [await cena(T), await cena(fr())]; if (JSON.stringify(a) === JSON.stringify(c)) return; await w(250); } bad.push(`CENA ${n} ${JSON.stringify(a)} != ${JSON.stringify(c)}`); };
  const antes = await H.evaluate(() => Object.keys(localStorage).sort().join());
  await H.ev('openTvPair()'); await w(2200);
  await fr().evaluate(() => { window.__viva = 1; });
  await igual('sala'); await H.shot('tvmi-sala-' + tag);
  const abas = () => H.evaluate(() => { const r = document.querySelector('#tvmiTabs').getBoundingClientRect(), n = document.querySelector('#netov').getBoundingClientRect(); return [r.top, n.top, n.height].map(Math.round).join(); });
  const corta = async n => { const l = await H.evaluate(() => { const n = document.querySelector('#netov').getBoundingClientRect(); return [...document.querySelectorAll('#netov button,#netov .f-lb,#netov small,#netov input')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > n.right - 6 || r.left < n.left + 6 || (e.tagName === 'BUTTON' && e.scrollWidth > e.clientWidth + 1)); }).map(e => e.textContent.slice(0, 20)); }); if (l.length) bad.push(`CORTA ${n} ${l.join('|')}`); };
  const meio = async n => { const l = await H.evaluate(() => [...document.querySelectorAll('.mstep')].filter(e => e.offsetWidth).map(e => { const r = e.getBoundingClientRect(), g = document.createRange(), b = e.querySelector('b'); g.selectNodeContents(b); const t = g.getBoundingClientRect(); return [t.left + t.width / 2 - r.left - r.width / 2, t.top + t.height / 2 - r.top - r.height / 2].map(x => +x.toFixed(1)); })); if (!l.length || l.some(x => Math.abs(x[0]) > 1 || Math.abs(x[1]) > 1.5)) bad.push(`MEIO ${n} ${JSON.stringify(l)}`); else console.log('meio', n, JSON.stringify(l)); };
  await meio('painel');
  const p0 = await abas();
  for (const a of ['som', 'mos', 'img']){ await H.click(`[data-tvtab="${a}"]`); await w(200); if (await abas() !== p0) bad.push('ABAS ' + a); await corta(a); await H.shot(`tvmi-aba-${a}-${tag}`);
    await H.evaluate(() => { const e = document.querySelector('.tvmi-b'); e.scrollTop = 9999; }); if (await abas() !== p0) bad.push('PRESA ' + a); await H.evaluate(() => { document.querySelector('.tvmi-b').scrollTop = 0; }); }
  // ajustes valem na TV e na prévia
  const pad = (await cena(T)).pad, fs = (await cena(T)).fs;
  await H.click('[data-tvs="safe"][data-d="1"]'); await H.click('[data-tvs="size"][data-d="-1"]'); await w(300); await H.shot('tvmi-margem-' + tag); await H.click('[data-tvt="leve"]'); await w(600);
  const c = await cena(T); if (c.pad === pad || c.fs === fs || !c.leve) bad.push('AJUSTE ' + JSON.stringify(c)); await igual('ajustes'); await H.click('[data-tvt="leve"]');
  // ampliar e voltar
  await H.click('#tvmiBox', { position: { x: 60, y: 60 } }); await w(500); const z = await H.evaluate(() => { const r = document.querySelector('#tvmiFr').getBoundingClientRect(), n = document.querySelector('#netov').getBoundingClientRect(); return { r: [r.width, r.height], n: [n.width, n.height], v: [innerWidth, innerHeight], in: r.left > -2 && r.top > -2 && r.right < innerWidth + 2 && r.bottom < innerHeight + 2 }; });
  if (!z.in || z.n[0] < z.v[0] - 1 || z.n[1] < z.v[1] - 1 || Math.max(z.r[0] / z.v[0], z.r[1] / z.v[1]) < .97) bad.push('AMPLIA ' + JSON.stringify(z)); await H.shot('tvmi-ampliada-' + tag);
  await H.click('#tvmiZm'); await w(500); if (await abas() !== p0) bad.push('ABAS depois de ampliar');
  for (const [m, seq] of [['stop', [`act({t:'start'})`, `act({t:'go'})`]], ['fluxo', [`act({t:'start'})`]], ['con', [`act({t:'start'})`, `act({t:'go'})`]], ['rabisco', [`act({t:'start'})`]], ['senha', []]]){
    await H.ev(`startMode('${m}')`); await w(1500); await igual(m + ' regras');
    for (const x of seq){ await H.ev(x); await w(4200); await igual(m + ' ' + x); }
    await H.shot(`tvmi-${m}-${tag}`); await H.ev('endMode()'); await w(900);
  }
  if (!(await fr().evaluate(() => window.__viva))) bad.push('REFEZ');
  const dep = await H.evaluate(() => Object.keys(localStorage).sort().join()); if (/tvpair|tvcfg|tvsess/.test(dep)) bad.push('GRAVA ' + dep);
  if ((await H.ev('NET.role')) !== 'host') bad.push('GRAVA papel');
  await H.click('[data-nv="close"]'); await w(600); if (fr() || await H.ev('(tvMiSend({k:"x"}), TVM.ok)')) bad.push('SOBRA');
  await H.ev('gvOpen()'); await w(1200); await meio('vitrine'); await H.shot('tvmi-vitrine-' + tag);
  run = false; await pump; console.log('com problema:', JSON.stringify(bad), 'errs', JSON.stringify([...H.errs, ...T.errs])); await b.close(); process.exit(bad.length || H.errs.length || T.errs.length ? 1 : 0);
})();
