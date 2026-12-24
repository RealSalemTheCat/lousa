// Som do Telão: o painel do anfitrião manda. Mede o som que sai de verdade na TV, com as chaves tocadas no celular.
// Falha com CALADA (a TV não toca quando deveria), DESLIGADO (toca com "Som do telão" desligado), CELULARES (toca com "Só nos celulares"),
// VOLUME (o volume do painel não vale depois de um som), CELULAR (o celular ficou mudo junto) e CORTA (texto cortado no painel).
// NIVEL: som geral do Telão fraco ou forte demais perto dos outros jogos (sem sair da TV: desenhado num áudio à parte e medido em dB).
// Uso: node tests/tv-som.js   (CEL=320x568)
const { URL, launch, phone } = require('./lib');
(async () => {
  const b = await launch(), bad = [], H = await phone(b), T = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  T.errs = []; T.on('pageerror', e => T.errs.push(e.message)); await T.goto(URL + '#telao'); await T.waitForTimeout(1200);
  const tv = x => T.evaluate(x => window.__ev(x), x);
  await H.ev('simStart(4)'); await H.waitForTimeout(1500);
  await H.ev(`(NET.code='4821', window.__q=[], NET.peers.set('tvp', {open:true, st:'idle', card:null, close(){}, send(o){ window.__q.push(JSON.stringify(o)); }}), hostMsg(NET.peers.get('tvp'), {k:'hello', p:{id:'tvX', name:'Telão', tv:true}}), 1)`);
  await tv(`(TV.pair=null, NET.role='guest', NET.host={open:true, send(){}}, NET.code='4821', NET.rules={rev:'together', rvl:'count'}, 1)`);
  let run = true;
  const pump = (async () => { while (run){
    const q = await H.ev(`(()=>{const q=window.__q; window.__q=[]; const t=NET.peers.get('tvp'); if (t){ t.seen=Date.now(); t.open=true; } return q})()`);
    if (q.length) await tv(`(${JSON.stringify(q)}).forEach(x=>guestMsg(JSON.parse(x))),1`);
    await T.waitForTimeout(60); } })();
  await T.waitForTimeout(600); await T.mouse.click(640, 300); await tv('(TV.snd = true, ac(), 1)'); await T.waitForTimeout(500);
  const ouve = pg => pg.evaluate(() => window.__ev(`(async () => { const an = AC.createAnalyser(); an.fftSize = 2048; master.connect(an); const d = new Float32Array(2048); let m = 0;
    for (const f of [() => TV.on && tvSnd('stop'), () => sfx('show'), () => cxSnd(() => tone({f:440, dur:.3, vol:.2})), () => flxSnd(() => tone({f:330, dur:.3, vol:.2})), () => { if (dSnd()) dNoise(AC.currentTime, {dur:.2}); }]){
      f(); for (let i = 0; i < 9; i++){ await new Promise(r => setTimeout(r, 30)); an.getFloatTimeDomainData(d); for (const x of d) m = Math.max(m, Math.abs(x)); } }
    await new Promise(r => setTimeout(r, 500)); master.disconnect(an); return +m.toFixed(3); })()`));
  await H.ev('openTvPair()'); await H.waitForTimeout(500); await H.click('[data-tvtab="som"]'); await H.waitForTimeout(250);
  const chave = async s => { await H.click(s); await T.waitForTimeout(600); }, L = {};
  L.normal = await ouve(T); if (L.normal < .02) bad.push('CALADA no começo');
  await chave('[data-tvt="snd"]'); L.desligado = await ouve(T); if (L.desligado) bad.push('DESLIGADO');
  await chave('[data-tvt="snd"]'); L.religado = await ouve(T); if (L.religado < .02) bad.push('CALADA ao religar');
  await chave('[data-tvc="fx"] [data-v="cel"]'); L.celulares = await ouve(T); if (L.celulares) bad.push('CELULARES');
  const cut = await H.evaluate(() => [...document.querySelectorAll('[data-tvc="fx"] button')].filter(e => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1).map(e => e.textContent)); if (cut.length) bad.push('CORTA ' + cut);
  await H.shot('tvsom-painel'); L.celular = await ouve(H); if (L.celular < .02) bad.push('CELULAR');
  await chave('[data-tvc="fx"] [data-v="all"]'); L.dois = await ouve(T); if (L.dois < .02) bad.push('CALADA nos dois');
  await H.evaluate(() => { const e = document.querySelector('#tvVol'); e.value = 20; e.dispatchEvent(new Event('input', {bubbles: true})); e.dispatchEvent(new Event('change', {bubbles: true})); }); await T.waitForTimeout(900);
  await ouve(T); L.vol = await tv('+master.gain.value.toFixed(2)'); if (L.vol !== .2) bad.push('VOLUME ' + L.vol);
  // força de cada som, no volume cheio, sem o grave que caixa de TV não toca; a mesma conta para todos
  const N = JSON.parse(await tv(`(async () => { const A0 = AC, m0 = master, out = {}, med = async f => { const O = new OfflineAudioContext(1, 44100 * 4, 44100), hp = O.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 150;
      AC = O; master = O.createGain(); master.connect(hp).connect(O.destination); TV.sndAt = {}; try{ f(); }catch(_){} master.gain.value = 1; let d; try{ d = (await O.startRendering()).getChannelData(0); }finally{ AC = A0; master = m0; }
      let mx = 0; for (let i = 0; i + 4410 < d.length; i += 1100){ let s = 0; for (let j = i; j < i + 4410; j++) s += d[j] * d[j]; mx = Math.max(mx, s / 4410); } return Math.round(10 * Math.log10(mx + 1e-9)); };
    for (const k of ['whoosh', 'pop', 'ok', 'no', 'match', 'bye', 'chord', 'sad', 'rank', 'cd']) out[k] = await med(() => tvSnd(k));
    for (const k of ['ok', 'no', 'coin', 'lose', 'zero']) out['voto ' + k] = await med(() => adS[k](1)); for (const k of ['join', 'hit', 'dry']) out['fluxo ' + k] = await med(() => flxS[k](1, 5));
    return JSON.stringify(out); })()`));
  for (const k in N) if (N[k] < -36 || N[k] > -15) bad.push(`NIVEL ${k} ${N[k]} dB`);
  run = false; await pump; console.log(JSON.stringify(L), JSON.stringify(N)); console.log('com problema:', JSON.stringify(bad), 'errs', JSON.stringify(T.errs.concat(H.errs || [])));
  await b.close(); if (bad.length || T.errs.length) process.exit(1);
})();
