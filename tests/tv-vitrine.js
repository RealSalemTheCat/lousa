// Vitrine de jogos no Telão (gv-): cada jogo com mesas de 2 a 20, deitado e em pé, e o controle no celular. MAIS=5 finge jogos a mais na estante. Falha com CORTA (texto sai do
// cartaz, da capa ou da ponta), SOBRE (peças encostam), ORDEM, SOBRA (a vitrine não sai da TV), SETA e JOGO. TELAS=1366x768,800x1280 FOTOS=1 grava quadros.
const { launch, hostTv, wait, OUT } = require('./lib');
const TELAS = (process.env.TELAS || '1366x768,1920x1080,800x1280').split(','), F = process.env.FOTOS;
(async () => {
  let bad = 0; const err = (...a) => { bad++; console.log(...a); };
  for (const tela of TELAS){
    const [w, h] = tela.split('x').map(Number), b = await launch(), { H, T, end } = await hostTv(b, { n: 3, w, h });
    if (process.env.SCH) await H.emulateMedia({ colorScheme: process.env.SCH });
    await H.ev(`(openSheet('room', 'modos'), 1)`); await wait(500);
    if (F) await H.shot('gv-cel-jogos');
    if (+process.env.MAIS) for (const p of [H, T]) await p.ev(`(() => { const b = ['fluxo', 'senha', 'con', 'impostor', 'rabisco', 'cara'], nm = ['Desenho ao Vivo', 'Blefe', 'Sintonia', 'Quem Sou Eu', 'Mímica']; for (let i = 0; i < ${+process.env.MAIS}; i++){ const k = 'x' + i, o = b[i % 6]; MODES.push([k, ...MODES.find(m => m[0] === o).slice(1)]); GV_I[k] = GV_I[o]; MODE_NM[k] = nm[i % 5]; GTAG[k] = GTAG[o]; GC_BG[k] = GC_BG[o]; GC_ACT[k] = () => {}; } return 1; })()`);
    await H.click('.gv-op'); await wait(1800); if (F) await H.shot('gv-cel');
    const keys = await H.ev('gvOrd(12)');
    for (const n of [2, 5, 12, 20]){
      await H.ev(`(gvSet({n:${n}}), 1)`); await wait(700);
      const lv = await T.ev(`gvOrd(${n}).map(k => GV_I[k].fit(${n})[0])`); if (lv.some((x, i) => i && x > lv[i - 1])) err('ORDEM', n, lv);
      await H.ev(`(gvSet({k:null}), 1)`); await wait(1100);
      const es = await T.evaluate(() => { const out = [], R = e => e.getBoundingClientRect(), b = R(document.querySelector('.gv')), D = [...document.querySelectorAll('.gv-d')], V = 1.5;
        D.forEach((d, i) => { const q = R(d); if (q.left < b.left - V || q.right > b.right + V || q.top < b.top - V || q.bottom > b.bottom + V) out.push('CORTA capa fora do palco'); if (getComputedStyle(d).visibility !== 'visible') out.push('CORTA capa escondida');
          for (const c of ['.gv-dn', '.gv-dl']){ const r = document.createRange(); r.selectNodeContents(d.querySelector(c)); const a = r.getBoundingClientRect(); if (a.width > q.width + V) out.push('CORTA ' + d.textContent); }
          D.slice(i + 1).forEach(o => { const a = R(o); if (a.left < q.right - V && q.left < a.right - V && a.top < q.bottom - V && q.top < a.bottom - V) out.push('SOBRE capas'); }); });
        if (document.querySelector('.gv-p,.gv-sd')) out.push('SOBRA cartaz na estante'); return out; });
      es.forEach(x => err(tela, n, 'estante', x)); if (F) await T.shot(`gv-${tela}-${n}-estante`);
      for (const k of keys){
        await H.ev(`(gvSet({k:'${k}'}), 1)`); await wait(F ? 1900 : 1300);
        const r = await T.evaluate(() => { const R = e => e.getBoundingClientRect(), out = [], P = [...document.querySelectorAll('.gv-p')].pop(), p = R(P), V = 1.5;
          const inside = (e, q, nm) => { const a = R(e); if (!a.width || !a.height) return; if (a.left < q.left - V || a.right > q.right + V || a.top < q.top - V || a.bottom > q.bottom + V) out.push(`CORTA ${nm} ${e.className} ${Math.round(a.bottom - q.bottom)}/${Math.round(a.right - q.right)}`); };
          P.querySelectorAll('.gv-nm,.gv-tg,.gv-g,.gv-sx,.gv-fa,.gv-fb,.gv-fi').forEach(e => inside(e, p, 'cartaz'));
          const sd = [...document.querySelectorAll('.gv-sd')]; if (sd.length !== 2) out.push('SOBRA pontas ' + sd.length);
          sd.forEach(d => { const a = R(d.querySelector('.gv-sm')), q = R(d); if (a.height > q.height - 8 || a.width > q.width - 8) out.push('CORTA ponta ' + d.textContent); if (q.left < p.right && q.right > p.left && q.top < p.bottom) out.push('SOBRE ponta e cartaz'); });
          const ar = R(P.querySelector('.gv-art > .gc-a')), tl = R(P.querySelector('.gv-tx')); if (ar.left < p.left + 8 || ar.right > p.right - 8 || ar.right > tl.left - 8 && ar.bottom > tl.top) out.push(`SOBRE arte ${Math.round(ar.left - p.left)} ${Math.round(tl.left - ar.right)}`);
          const chain = ['.gv-nm', '.gv-tg', '.gv-fs'].map(q => P.querySelector(q)), tx = P.querySelector('.gv-tx'), fs = P.querySelector('.gv-fs');
          for (let i = 1; i < chain.length; i++) if (R(chain[i]).top < R(chain[i - 1]).bottom - 4) out.push('SOBRE ' + chain[i].className);
          const lt = tx.querySelector('.gv-st'); if (R(lt).bottom > R(fs).top - 4 || R(tx).top < p.top + 8) out.push('SOBRE texto e fatos ' + Math.round(R(tx).bottom - R(fs).top));
          if (document.querySelectorAll('.gv-p').length > 1) out.push('SOBRA cartaz antigo');
          return out; });
        r.forEach(x => err(tela, n, k, x)); if (F && (n === 12 || k === 'senha' && n === 20)) await T.shot(`gv-${tela}-${n}-${k}`);
      }
    }
    if (tela === TELAS[0]){
      await H.click('#sheet .x, #sheetClose').catch(() => H.ev('(sheetBack(), 1)')); await wait(700);
      if (await T.ev('!!TV.gv') || await H.ev('win') !== 'room') err('SOBRA a vitrine não fechou');
      await H.click('.gv-op'); await wait(1200);
      const o = await H.ev('gvOrd(GV.n)'); if (await T.ev('TV.gv.k')) err('SETA abre sem a estante'); for (const [d, i] of [[1, 0], [1, 1], [-1, 0], [-1, o.length - 1]]){ await H.click(`[data-gv="go1"][data-d="${d}"]`); await wait(900); if (await T.ev('TV.gv.k') !== o[i] || await T.evaluate(() => document.querySelectorAll('.gv-p').length) !== 1) err('SETA', d, o[i]); }
      if (F) await H.shot('gv-cel-seta');
      await H.click('[data-gv="k"][data-k="rabisco"]'); await wait(300); await H.click('[data-gv="go"]'); await wait(900);
      if (await H.ev('G && G.mode') !== 'rabisco' || await T.ev('!!TV.gv')) err('JOGO não começou');
    }
    const e = [...H.errs, ...T.errs]; if (e.length) err('ERRO', e); await end(); await b.close(); console.log(tela, 'ok');
  }
  console.log(bad ? `FALHOU ${bad}` : 'TUDO CERTO'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log(e); process.exit(1); });
