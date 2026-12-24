// Banco do Super Senha: escolha por tipo (simples, compostas, expressões), categorias novas, banidas e palavra comprida na carta.
// Uso: node tests/ss-banco.js   (CEL=360x640 muda o celular). Falha com TIPO, CATEGORIA, TOQUE, SALVA, BANIDA, BARALHO e CORTA.
const { launch, phone, room, done } = require('./lib');
const W = (H, ms) => H.waitForTimeout(ms);
(async () => {
  const b = await launch(), bad = [], pages = [];
  for (const sch of ['dark', 'light']){
    const H = await phone(b, {scheme: sch}); pages.push(H); await room(H, 4);
    await H.ev(`startMode('senha')`); await H.ev(`ssBank().then(() => { MV.lastHtml = ''; renderMode(); })`); await W(H, 700);
    // cada palavra tem um tipo, e os três juntos dão o banco inteiro
    const n = await H.ev(`(() => { const c = Object.assign({}, G.cfg, {diff:[1,2,3], cats: SS_CATS.map((_, i) => i)}), f = t => ssBankFit(Object.assign({}, c, {tipo: t})); const o = {all: f(['s','c','e']).length, s: f(['s']).length, c: f(['c']).length, e: f(['e']).length, sp: f(['s']).filter(x => / /.test(x.w)).length, old: ssBankFit(Object.assign({}, c, {tipo: undefined})).length, bank: SSB.length, semcat: SSB.filter(x => !SS_CATS[x.c]).length, vazias: SS_CATS.filter((_, i) => !SSB.some(x => x.c === i)).length}; return o; })()`);
    console.log(sch, JSON.stringify(n));
    if (n.s + n.c + n.e !== n.all || n.sp || !n.s || !n.c || !n.e || n.old !== n.all || n.all !== n.bank) bad.push('TIPO');
    if (n.semcat || n.vazias) bad.push('CATEGORIA');
    // os botões: desligar dois, o último não desliga
    const chip = v => H.ev(`(b => { const l = b.querySelectorAll('.mix-l')[{s:0, c:1, e:2}['${v}']]; mixTap(mixCtx(), 't', +l.dataset.i, b); })(document.querySelector('[data-mixg="t"]'))`);
    await H.ev(`document.querySelector('[data-mixg="t"]').scrollIntoView({block:'center'})`); await W(H, 200); await H.shot(`ssb-${sch}-tipos`);
    await H.ev(`document.querySelector('[data-mix="cats"]').click()`); await W(H, 700); await H.shot(`ssb-${sch}-cats`); await H.ev(`mixCatClose(true)`);
    await chip('s'); await W(H, 150); await chip('c'); await W(H, 150); await chip('e'); await W(H, 300);
    if (await H.ev(`G.cfg.tipo.join('')`) !== 'e' || await H.ev(`G.cfg.preset`) !== 'custom') bad.push('TOQUE');
    if (await H.ev(`document.querySelector('[data-mixg="t"] .mix-l').classList.contains('off')`) !== true) bad.push('TOQUE tela');
    // baralho só com expressões, e a palavra banida continua fora
    const x = await H.ev(`(() => { const w = ssBankFit(G.cfg)[0]; ssBans().push({w: w.w, c:'', q:'h', at:1}); const d = ssBuildDeck(); const T = {}; SSB.forEach(y => T[y.w] = y.t); return {ban: d.some(y => y.w === w.w) || ssBankFit(G.cfg).some(y => y.w === w.w), out: d.filter(y => T[y.w] !== 'e').length, n: d.length}; })()`);
    if (x.ban) bad.push('BANIDA'); if (x.out || !x.n) bad.push('BARALHO');
    await H.ev(`ssBans().length = 0`);
    // a escolha fica guardada para a próxima partida
    await H.ev(`saveModeRules()`); await H.ev(`endMode()`); await W(H, 400); await H.ev(`startMode('senha')`); await W(H, 400);
    if (await H.ev(`G.cfg.tipo.join('')`) !== 'e') bad.push('SALVA');
    await H.ev(`act({t:'ssCfg', preset:'classic'})`); if (await H.ev(`G.cfg.tipo.join('')`) !== 'sce') bad.push('SALVA regra pronta');
    // as 12 mais compridas e as 12 maiores palavras inteiriças, na carta e no letreiro, nos dois tamanhos de letra
    const cut = await H.ev(`(async () => { const L = SSB.slice().sort((a, b) => b.w.length - a.w.length).slice(0, 12).concat(SSB.slice().sort((a, b) => Math.max(...b.w.split(/[ -]/).map(s => s.length)) - Math.max(...a.w.split(/[ -]/).map(s => s.length))).slice(0, 12)), out = [];
      const box = document.createElement('div'); box.id = 'ssbt'; box.className = 'ss-pile'; box.style.cssText = 'position:fixed;inset:60px 6px auto;height:230px;z-index:9999;background:var(--panel)'; document.body.append(box);
      for (const fit of ['std', 'fill']) for (const x of L){ const cfg = Object.assign({}, G.cfg, {fit}); box.innerHTML = '<div class="ss-card up" style="transform:translate(-50%,-50%)"><div class="ss-cin"><div class="ss-face">' + ssFace(x) + '</div></div></div>'; await new Promise(r => requestAnimationFrame(r)); const e = box.querySelector('.ss-wd > b'); ssFitWd(e, cfg);
        const p = e.parentElement.getBoundingClientRect(), q = e.getBoundingClientRect(), px = parseFloat(getComputedStyle(e).fontSize); if (!p.width || e.scrollWidth > e.clientWidth + 2 || q.top < p.top - 1 || q.bottom > p.bottom + 1 || px < 15) out.push(fit + ' ' + x.w + ' ' + px.toFixed(1)); }
      return out; })()`);
    if (cut.length) bad.push('CORTA ' + cut.join(', '));
    for (const [i, w] of ['o que os olhos não veem o coração não sente', 'engolir sapo'].entries()){ await H.ev(`(() => { const box = document.querySelector('#ssbt'), x = SSB.find(y => y.w === ${JSON.stringify(w)}); box.innerHTML = '<div class="ss-card up" style="transform:translate(-50%,-50%)"><div class="ss-cin"><div class="ss-face">' + ssFace(x) + '</div></div></div>'; ssFitIn(box); })()`); await W(H, 200); await H.shot(`ssb-${sch}-carta${i}`); }
    await H.ev(`document.querySelector('#ssbt').remove()`);
  }
  console.log('com problema:', JSON.stringify(bad)); pages[0].errs.push(...bad); await done(b, pages);
})();
