// Preparação dos jogos rolada para baixo: trocar uma opção não pode mostrar texto fora da lista nem empurrar o que está à vista.
//  (no fim da lista, quando ela encolhe, não há o que rolar: não conta)
//  ESCAPA  a linha que sai aparece fora da lista que rola (por cima das predefinições ou do rodapé)
//  EMPURRA a opção tocada muda de lugar, embora só tenha mudado o que está acima dela   SOBRA  linha da saída que ficou   VAZIO  o caso não testou nada
// Uso: node tests/preparacao.js [jogo]   (CEL=360x640 SCH=light FOTOS=1: quadros tests/out/prep-*.png)
const { launch, phone, room, wait } = require('./lib');
const JOGOS = ['stop', 'fluxo', 'con', 'rabisco', 'senha', 'impostor', 'cara', 'traco'].filter(m => !process.argv[2] || m === process.argv[2]);
(async () => {
  const b = await launch(), F = new Set(); let saiu = 0;
  const um = async m => {
    const H = await phone(b, { scheme: process.env.SCH || 'dark' }); await room(H, 5); await H.ev(`(S.g.desc = true, S.g.fx = 'full', applyScheme(), botThink = () => {}, 1)`);
    await H.ev(`(startMode('${m}'), ${m === 'stop' ? "MV.tab = 'rules'" : '0'}, renderMode(), 1)`); await wait(900);
    const feitos = [];
    for (let i = 0; i < 70; i++){
      const r = await H.evaluate(async ({ feitos, foto }) => {
        const mb = document.querySelector('.mode .mb'), q = '.seg button,.mn-g button,[role=switch],.ss-gpick button';
        const id = e => { const l = e.closest('.mrow'); return (l && l.firstElementChild !== e ? l.firstElementChild.textContent : '') + '|' + ((e.closest('[data-seg]') || e).dataset.seg || '') + '|' + (e.matches('[role=switch]') ? 'chave' + e.getAttribute('aria-checked') : e.textContent.trim()); };
        const e = [...mb.querySelectorAll(q)].find(x => x.getClientRects().length && !x.closest('.fl-out') && !feitos.includes(id(x)) && (x.matches('[role=switch]') || x.getAttribute('aria-pressed') === 'false')); if (!e) return null;
        const k = id(e), caixa = mb.getBoundingClientRect(); mb.scrollTop += e.getBoundingClientRect().top - caixa.top - 30;   // a linha de cima fica cortada pela borda
        await new Promise(f => setTimeout(f, 60));
        const y0 = e.getBoundingClientRect().top, st = mb.scrollTop, R = { k, saiu: 0, bad: [] }; e.click();
        await new Promise(ok => { const t = performance.now(), f = () => {
          for (const o of document.querySelectorAll('.fl-out')){ R.saiu++; const c = o.getBoundingClientRect(); if ((c.top < caixa.top - 1 || c.bottom > caixa.bottom + 1) && !mb.contains(o.offsetParent)) R.bad.push('ESCAPA ' + o.textContent.trim().slice(0, 40)); }
          performance.now() - t < 330 ? requestAnimationFrame(f) : ok(); }; f(); });
        const n = [...mb.querySelectorAll(q)].find(x => x.textContent === e.textContent && Math.abs(x.getBoundingClientRect().top - y0) < 2);
        if (st > 0 && mb.scrollTop > 0 && mb.scrollTop < mb.scrollHeight - mb.clientHeight - 1 && !e.matches('[role=switch]') && !n) R.bad.push('EMPURRA ' + Math.round(([...mb.querySelectorAll(q)].filter(x => x.textContent === e.textContent).map(x => x.getBoundingClientRect().top - y0).sort((a, b) => Math.abs(a) - Math.abs(b))[0] || 0)) + ' px');
        for (let i = 0; i < 20 && document.querySelector('.fl-out'); i++) await new Promise(f => setTimeout(f, 60));   // computador ocupado atrasa o fim da passagem
        if (document.querySelector('.fl-out')) R.bad.push('SOBRA');
        return R; }, { feitos });
      if (!r) break; feitos.push(r.k); saiu += r.saiu; r.bad.forEach(x => F.add(`${x} (${m}, ${r.k})`));
    }
    if (!feitos.length) F.add('VAZIO ' + m);
    if (m === 'senha') for (const k of ['lr', 'tf', 'nt']){   // o relato do dono: introdução já fora da tela, toque nos cartões de "Jogo"
      const d = await H.ev(`(modeEl.querySelector('.mb').scrollTop += modeEl.querySelector('.od-b').getBoundingClientRect().top - modeEl.querySelector('.mb').getBoundingClientRect().top - 4, modeEl.querySelector('.ss-gpick').getBoundingClientRect().top)`);
      await wait(80); await H.ev(`(act({t:'ssCfg', k:'mode', v:'${k}'}), document.getAnimations().forEach(a => { if (a.effect.target && a.effect.target.closest('.mode')){ a.pause(); a.currentTime = 40; } }), 1)`);
      const fora = await H.evaluate(() => [...document.querySelectorAll('.fl-out')].filter(o => !document.querySelector('.mode .mb').contains(o.offsetParent)).map(o => o.textContent.trim().slice(0, 40))); fora.forEach(x => F.add(`ESCAPA ${x} (cartões de Jogo, ${k})`));
      if (process.env.FOTOS) await H.shot('prep-senha-' + k);
      await H.ev(`(document.getAnimations().forEach(a => a.play()), 1)`); await wait(400);
      const z = await H.ev(`modeEl.querySelector('.ss-gpick').getBoundingClientRect().top`); if (Math.abs(z - d) > 1.5) F.add(`EMPURRA cartões de Jogo, ${k}: ${Math.round(d)} para ${Math.round(z)}`);
    }
    H.errs.forEach(e => F.add('ERRO ' + e)); console.log(m, feitos.length, 'escolhas'); await H.context().close();
  };
  await Promise.all(JOGOS.map(um)); if (!saiu) F.add('VAZIO nenhuma linha saiu');
  console.log(F.size ? `FALHOU ${F.size}:\n` + [...F].join('\n') : 'preparacao ok'); await b.close(); process.exit(F.size ? 1 : 0);
})();
