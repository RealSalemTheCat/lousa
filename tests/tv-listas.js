// Listas do Telão: tudo que o anfitrião põe aparece, e o esfumado fica no fim da caixa, nunca em cima do que acabou de entrar.
// Falha com FALTA (categoria escolhida no celular que não está na TV, ou fora de ordem), SOBRE (uma categoria por cima da outra), DESBOTA (o item mais novo pega o esfumado),
// CAIXA (a lista esfuma antes do fim do lugar dela) e SEM LISTA (o teste não achou o que medir).
// Uso: node tests/tv-listas.js   (W=1366 HT=650)
const { launch, hostTv, wait } = require('./lib');
(async () => {
  const b = await launch(), bad = [], { H, T, end } = await hostTv(b, { n: 5, w: +process.env.W || 1366, h: +process.env.HT || 650 });
  await H.ev(`startMode('stop')`); await wait(1200); await H.ev(`(G.cfg.ncat = 0, gPush(), 1)`);
  const cats = async nm => { let a, z; for (let i = 0; i < 6; i++){ await wait(900);   // os bots continuam votando: só vale se não acertar nenhuma vez
      a = await H.ev('stopCats().map(c => c.name)'); z = await T.ev(`[...TV.el.querySelectorAll('.tvl-cats > :not(.tv-gone)')].sort((a, b) => a.style.order - b.style.order).map(e => e.textContent)`); if (JSON.stringify(a) === JSON.stringify(z)) break; }
    if (JSON.stringify(a) !== JSON.stringify(z)) bad.push(`FALTA ${nm}: celular ${a.length}, TV ${z.length} (${a.filter(x => !z.includes(x))})`);
    const out = await T.ev(`(() => { const m = document.querySelector('#tvMain').getBoundingClientRect(); return [...TV.el.querySelectorAll('.tvl-cats > :not(.tv-gone)')].filter(e => { const r = e.getBoundingClientRect(); return r.bottom > m.bottom + 1 || r.right > innerWidth; }).length; })()`); if (out) bad.push(`FALTA ${nm}: ${out} fora da tela`);
    const ov = await T.ev(`(() => { const L = [...TV.el.querySelectorAll('.tvl-cats > :not(.tv-gone)')].map(e => { const g = document.createRange(); g.selectNodeContents(e); return [e.textContent, g.getBoundingClientRect()]; }), o = []; L.forEach(([a, r], i) => L.slice(i + 1).forEach(([b, q]) => { if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 1 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 2) o.push(a + ' x ' + b); })); return o; })()`); if (ov.length) bad.push(`SOBRE ${nm}: ${ov}`); };
  for (const n of ['Personagem de novela antiga', 'Coisa que se perde', 'País', 'Verbo']) await H.ev(`act({t: 'catAdd', name: '${n}'})`);
  const ids = await H.ev('G.cats.map(c => c.id)');
  for (const i of ids) await H.ev(`act({t: 'catSt', id: '${i}', v: 'in'})`); await cats('todas fixadas'); await T.shot('tvli-cats');
  for (const i of ids.slice(0, 5)) await H.ev(`act({t: 'catSt', id: '${i}', v: 'out'})`); await cats('cinco vetadas');
  for (const i of ids.slice(0, 5).reverse()){ await H.ev(`act({t: 'catSt', id: '${i}', v: 'in'})`); await wait(120); } await cats('cinco de volta');
  // o esfumado: onde ele começa (em px do topo da lista) contra o item mais novo, que é sempre o primeiro
  const fade = async (sel, nm) => { const r = await T.ev(`(() => { const l = [...TV.el.querySelectorAll('${sel}')].find(e => e.offsetHeight && e.children.length); if (!l) return null; const s = getComputedStyle(l), m = s.maskImage || s.webkitMaskImage || '', h = l.offsetHeight, px = m.match(/100% - ([\\d.]+)px/), pc = m.match(/\\) ([\\d.]+)%/);
      const at = px ? h - px[1] : pc ? h * pc[1] / 100 : h, a = l.firstElementChild, p = l.parentElement, q = getComputedStyle(p); return {n: l.children.length, at: Math.round(at), new: Math.round(a.offsetTop - l.offsetTop + a.offsetHeight), alt: a.offsetTop + a.offsetHeight, gap: Math.round(p.clientHeight - parseFloat(q.paddingBottom) - (l.offsetTop - (l.offsetParent === p ? 0 : p.offsetTop)) - h)}; })()`);
    if (!r) return bad.push('SEM LISTA ' + nm); console.log(nm, JSON.stringify(r)); if (Math.min(r.new, r.alt) > r.at + 1) bad.push(`DESBOTA ${nm}: esfuma em ${r.at}, item até ${r.new}`); if (r.gap > 12) bad.push(`CAIXA ${nm}: sobram ${r.gap} px embaixo`); };
  const cena = async (c, sel, nm, ms) => { await H.ev(`(labRun('${c}'), 1)`); for (let i = 0; i < 40; i++){ await wait(500); if (await T.ev(`[...TV.el.querySelectorAll('${sel}')].some(e => e.offsetHeight && e.children.length)`)) break; } await wait(ms || 1500); await fade(sel, nm); await T.shot('tvli-' + c); };
  await H.ev(`(labRun('sstv'), 1)`); await wait(9000);
  for (const [i, k] of [...'osoooo'].entries()){ await H.ev(`ssMark('${k}')`); await wait(1400); if (!i || i === 1 || i === 5) await fade('.ss-lst', `Super Senha, ${i + 1} na lista`); } await T.shot('tvli-ss');
  await cena('ok', '.cxlist', 'Junta 5'); await H.ev(`(labRun('adok'), 1)`); await wait(6000); await H.ev(`act({t: 'si', d: 1})`); await wait(2500); await fade('.tvst-hist', 'Adedonha'); await cena('rsrev', '.tvrs-list', 'Rabisco');
  await end(); const errs = H.errs.concat(T.errs); console.log('com problema:', JSON.stringify(bad, null, 1), 'errs', JSON.stringify(errs)); await b.close(); if (bad.length || errs.length) process.exit(1);
})();
