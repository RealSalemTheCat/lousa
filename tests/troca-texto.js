// Trocar uma opção (preparação dos jogos, Ajustes, Sala, prendas): o texto muda sem cortar o cartão nem passar por cima de outro.
//  FRESTA  o fundo do cartão some em algum ponto enquanto o texto troca (o vão escuro do vídeo do dono; duas divisórias que se fecham dão até 8 px)
//  JUNTO   o texto que sai e o que entra legíveis ao mesmo tempo no mesmo lugar     SOBRA  peça da passagem que ficou     VAZIO  nada foi testado
// Uso: node tests/troca-texto.js [jogo|ajustes|sala|tempo|prendas]   (CEL, SCH=light, FOTOS=1: tiras tests/out/troca-*.png)
const { launch, phone, room, wait } = require('./lib');
const JG = ['stop', 'fluxo', 'con', 'rabisco', 'senha', 'impostor', 'cara', 'traco'], JAN = { ajustes: "openSheet('settings')", sala: "openSheet('room', 'rodada')", tempo: "tjOpen()", prendas: "(startMode('cara'), G.cfg.prn = true, renderMode(), openSheet('pr'))" };
const Q = '.seg button,.mn-g button,[role=switch],.ss-gpick button', MAX = +process.env.MAX || 60, TS = [30, 75, 120, 200];
(async () => {
  const b = await launch(), F = new Set(), px = await (await b.newContext()).newPage(); let n = 0;
  const ler = buf => px.evaluate(async s => { const i = new Image(); i.src = s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, i.width, i.height).data, o = []; for (let y = 0; y < i.height; y++) o.push([d[y * i.width * 4], d[y * i.width * 4 + 1], d[y * i.width * 4 + 2]]); return o; }, 'data:image/png;base64,' + buf.toString('base64'));
  const um = async m => {
    const H = await phone(b, { scheme: process.env.SCH || 'dark' }); await room(H, 5); await H.ev(`(S.g.desc = true, S.g.fx = 'full', applyScheme(), botThink = () => {}, 1)`);
    if (JAN[m]) await H.ev(`(${JAN[m]}, 1)`); else await H.ev(`(startMode('${m}'), ${m === 'stop' ? "MV.tab = 'rules'" : '0'}, renderMode(), 1)`);
    await wait(900); const raiz = m === 'prendas' ? '.pr-wb' : JAN[m] ? '.sheet-body' : '.mode .mb', feitos = []; let k = 0;
    for (; k < MAX; k++){
      const r = await H.evaluate(async ({ raiz, Q, feitos }) => {
        const mb = document.querySelector(raiz); if (!mb) return null;
        const id = e => { const l = e.closest('.mrow'); return (l && l.firstElementChild !== e ? l.firstElementChild.textContent : '') + '|' + ((e.closest('[data-seg]') || e).dataset.seg || '') + '|' + (e.matches('[role=switch]') ? 'chave' + e.getAttribute('aria-checked') : e.textContent.trim()); };
        const e = [...mb.querySelectorAll(Q)].find(x => x.getClientRects().length && !x.closest('.fl-out') && !x.disabled && !x.closest('.adp-tb,[data-seg=tstop]') && !feitos.includes(id(x)) && (x.matches('[role=switch]') || x.getAttribute('aria-pressed') === 'false')); if (!e) return null;
        const i = id(e), c = mb.getBoundingClientRect(); mb.scrollTop += e.getBoundingClientRect().top - c.top - c.height * .35; await new Promise(f => setTimeout(f, 60)); e.click();
        window.__an = document.getAnimations().filter(a => a.effect.target && mb.contains(a.effect.target)); window.__an.forEach(a => a.pause());
        const g = e.isConnected && e.closest('.mgroup'); return { i, mexe: !!document.querySelector('.fl-out') || window.__an.length > 0, x: Math.round(g ? g.getBoundingClientRect().left + 5 : -1) }; }, { raiz, Q, feitos });
      if (!r) break; feitos.push(r.i);
      if (r.mexe){ n++; for (const t of TS){
        const z = await H.evaluate(({ raiz, t }) => { window.__an.forEach(a => { try { a.currentTime = t; } catch(_){} });
          const mb = document.querySelector(raiz), c = mb.getBoundingClientRect(), R = [], op = (e, o = 1) => { for (let p = e; p && p !== mb; p = p.parentElement) o *= +getComputedStyle(p).opacity; const m = getComputedStyle(e).color.match(/[\d.]+\)?$/), k = /rgba|\//.test(getComputedStyle(e).color) ? parseFloat(m) : 1; return o * k; };
          for (const o of mb.querySelectorAll('.fl-out:not(.fl-bg)')) if (op(o) > .3) for (const e of mb.querySelectorAll('.mdesc:not(.fl-out)')){ const q = o.getBoundingClientRect(), s = e.getBoundingClientRect(); if (Math.min(q.bottom, s.bottom) - Math.max(q.top, s.top) > 8 && o.matches('.mdesc') && op(e) > .3) R.push(e.textContent.slice(0, 40)); }
          return { junto: R, g: [...mb.querySelectorAll('.mgroup')].filter(g => op(g) > .99 && !g.closest('.fl-out')).map(g => { const q = g.getBoundingClientRect(); return { x: q.left + 5, y: Math.max(q.top + 18, c.top + 2), b: Math.min(q.bottom - 18, c.bottom - 2), g }; }).map(q => { while (q.b > q.y && !q.g.contains(document.elementFromPoint(q.x, q.b))) q.b -= 4; while (q.y < q.b && !q.g.contains(document.elementFromPoint(q.x, q.y))) q.y += 4; return q; }).filter(q => q.b - q.y > 12).filter(q => q.b - q.y > 12).map(({ x, y, b }) => ({ x, y, b })) }; }, { raiz, t });
        z.junto.forEach(x => F.add(`JUNTO ${x} (${m}, ${r.i}, ${t} ms)`));
        for (const g of z.g){ const L = await ler(await H.screenshot({ clip: { x: g.x, y: g.y, width: 1, height: g.b - g.y } }));
          const v = {}; L.forEach(p => v[p] = (v[p] || 0) + 1); const ref = Object.entries(v).sort((a, b) => b[1] - a[1])[0][0].split(',').map(Number); let run = 0, mx = 0;
          for (const p of L){ run = Math.max(...p.map((q, i) => Math.abs(q - ref[i]))) > 6 ? run + 1 : 0; mx = Math.max(mx, run); } if (mx > 9) F.add(`FRESTA ${mx} px (${m}, ${r.i}, ${t} ms)`); }
        if (process.env.FOTOS) await H.shot(`troca-${m}-${k}-${t}`);
      } }
      await H.evaluate(() => window.__an.forEach(a => { try { a.play(); } catch(_){} })); await wait(360);
      for (let i = 0; i < 10 && await H.evaluate(() => !!document.querySelector('.fl-out')); i++) await wait(80);
      if (await H.evaluate(() => !!document.querySelector('.fl-out'))) F.add(`SOBRA (${m}, ${r.i})`);
    }
    if (!k) F.add('VAZIO ' + m); H.errs.forEach(e => F.add('ERRO ' + e)); console.log(m, k, 'escolhas'); await H.context().close();
  };
  const L = [...JG, ...Object.keys(JAN)].filter(x => !process.argv[2] || x === process.argv[2]), run = async () => { while (L.length) await um(L.shift()); };
  await Promise.all([run(), run(), run()]); if (!n) F.add('VAZIO nada se mexeu');
  console.log(F.size ? `FALHOU ${F.size}:\n` + [...F].join('\n') : 'troca-texto ok'); await b.close(); process.exit(F.size ? 1 : 0);
})();
