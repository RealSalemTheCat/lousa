// Aviso de cada minuto ("Salto") nas telas de verdade: Adedonha, Conexões, lousa livre, estilo sem placas e a amostra dos Ajustes finos.
//  SURGE  o aviso não apareceu (ou apareceu com a opção desligada)   SALTO  o algarismo dá um tranco entre dois quadros   PARTIDA/CHEGADA  não sai do relógio ou não volta para ele
//  SOLTA  a palavra some ou se afasta do algarismo
//  FORA   passa da tela   SOBRA  fica algo na tela depois   APAGADO  o minuto do relógio não volta   TOQUE  recebe toque   CEDO  toca no começo da contagem
// Uso: node tests/minuto.js [stop,con,livre,contorno,fluxo,rabisco,opcao,muda]   (SCH=light; CEL=360x640; LENTO=6 = celular lento; FOTOS=1 grava a tira tests/out/min-<tela>-NN.jpg)
const fs = require('fs'), path = require('path'), { launch, phone, room, done, wait, OUT } = require('./lib');
// o lugar é medido com a hora do quadro em que foi desenhado (este laço roda antes do desenho do quadro, então vê o anterior).
// Com performance.now() a hora variava com a carga do computador e o teste acusava trancos que não existiam
const REC = `(() => { const R = window.__r = []; let pt = performance.now(); const f = now => { const ts = pt; pt = now; const g = document.querySelector('.tp-mg'), d = document.querySelector('.tp-md .tp-t');
  if (d){ const b = d.getBoundingClientRect(), w = document.querySelector('.tp-mw').getBoundingClientRect(), v = getComputedStyle(document.querySelector('.tp-mw')).visibility !== 'hidden'; R.push([ts, b.left + b.width / 2, b.top + b.height / 2, b.height, v ? Math.min(b.left, w.left) : b.left, v ? Math.max(b.right, w.right) : b.right, v ? w.left - b.right : 0, v ? 1 : 0]); } window.__rf = requestAnimationFrame(f); }; window.__rf = requestAnimationFrame(f); })()`;
(async () => {
  const b = await launch(), only = (process.argv[2] || 'stop,con,livre,contorno,fluxo,rabisco,opcao,muda').split(','), pages = [];
  const um = async k => {
    const H = await phone(b, { scheme: process.env.SCH || 'dark' }), F = t => H.errs.push(`${k}: ${t}`); pages.push(H); if (process.env.LENTO) await (await H.context().newCDPSession(H)).send('Emulation.setCPUThrottlingRate', { rate: +process.env.LENTO }); // celular lento: LENTO=6
    const arm = (n, ms = 700) => H.ev(`(startTimer(300000),TM.end=Date.now()+${n * 60000}+${ms},TM.lastSec=${n * 60 + 1},1)`);
    if (k === 'stop'){ await room(H, 4); await H.ev(`(startMode('stop'),1)`); await wait(500); await H.ev(`(labStop(),G.phase='play',G.cfg.time=300,SIM.bots.forEach(b=>b.dead=1),gPush(),1)`); }
    if (k === 'con' || k === 'muda'){ await room(H, 4); await H.ev(`(botThink=()=>{},startMode('con'),act({t:'start'}),1)`); await wait(4200); await H.ev(`(act({t:'roll',k:1}),1)`); await wait(1800); await H.ev(`(act({t:'go'}),1)`); await wait(1200); }
    if (k === 'contorno') await H.ev(`(S.g.tSet='contorno',1)`);
    if (k === 'fluxo'){ await room(H, 4); await H.ev(`(startMode('fluxo'), act({t:'start'}), 1)`); await wait(1800); await H.ev(`(SIM.bots.forEach(b => b.dead = 1), 1)`); }
    if (k === 'rabisco'){ await room(H, 4); await H.ev(`(startMode('rabisco'), act({t:'cfg', k:'src', v:'app'}), labStart('rabisco'), SIM.bots.forEach(b => b.dead = 1), act({t:'start'}), 1)`); await wait(300); await H.ev(`(act({t:'dealGo'}), 1)`); await wait(5000); }
    const wat = () => H.evaluate(() => { const t = [...document.querySelectorAll('.tp-ps .tp-t, .tp-n .tp-nc')].filter(e => e.offsetWidth && getComputedStyle(e).visibility !== 'hidden' && !e.closest('.tp-mn'))[0], r = t && t.getBoundingClientRect(); if (!t) return t; const nc = t.classList.contains('tp-nc'), h = nc ? parseFloat(getComputedStyle(t).fontSize) * r.height / t.offsetHeight / .74 : r.height; return { x: r.left + r.width / 2, y: r.top + r.height / 2 + (nc ? h * .03 : 0), h, o: getComputedStyle(t).opacity }; });
    if (k === 'opcao'){
      for (const [v, n, ok] of [['todo', 3, 1], ['dois', 3, 0], ['dois', 2, 1], ['dois', 1, 1], ['', 1, 0]]){ await H.ev(`(tpSet('min','${v}'),1)`); await arm(n, 500); await wait(1100); const on = await H.evaluate(() => !!document.querySelector('.tp-mn')); if (on !== !!ok) F(`SURGE min=${v || 'nunca'} faltando ${n}: ${on}`); await H.ev(`(stopTimer(),1)`); await wait(400); }
      await H.ev(`(tpSet('min','todo'),startTimer(120000),1)`); await wait(1300); if (await H.evaluate(() => !!document.querySelector('.tp-mn'))) F('CEDO'); await H.ev(`(stopTimer(),1)`);
      await H.ev(`(tjOpen(),tjGo(1),1)`); await wait(700); await H.evaluate(() => { const e = document.querySelector('[data-seg=tpmin]'); e.scrollIntoView({ block: 'center' }); }); await wait(300); await H.screenshot({ path: path.join(OUT, 'min-ajuste.png') });
      await H.click('[data-seg=tpmin] [data-v=dois]'); await wait(1300); await H.screenshot({ path: path.join(OUT, 'min-amostra.png') }); if (!await H.evaluate(() => !!document.querySelector('.tp-mn'))) F('SURGE amostra'); await wait(2300); if (await H.evaluate(() => !!document.querySelector('.tp-mn'))) F('SOBRA amostra'); return; }
    for (const n of [2, 1]){
      await arm(n); await wait(150); const c0 = await wat(); await H.evaluate(REC); let C, fr = [];
      if (process.env.FOTOS){ C = await H.context().newCDPSession(H); C.on('Page.screencastFrame', f => { fr.push([f.metadata.timestamp * 1000, f.data]); C.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); }); await C.send('Page.startScreencast', { format: 'jpeg', quality: 80 }); }
      const T0 = Date.now(); await wait(1700);
      if (k === 'muda'){ // a tela muda no meio do aviso: ele sai junto, sem sobrar nada
        await H.ev(`(cxCollect(),1)`); await wait(700); if (await H.evaluate(() => !!document.querySelector('.tp-mn'))) F('SOBRA quando a fase mudou'); break; }
      const hit = await H.evaluate(() => { const e = document.querySelector('.tp-md'); if (!e) return null; const r = e.getBoundingClientRect(), x = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!(x && x.closest('.tp-mn')); });
      if (hit === null) F(`SURGE ${n}`); if (hit) F('TOQUE'); await wait(2300);
      if (fr.length){ await C.send('Page.stopScreencast'); const z = T0 + (await H.evaluate(() => window.__r[0] ? window.__r[0][0] + performance.timeOrigin : 0)) - T0; for (let i = 0; i < 24; i++){ const f = fr.filter(f => f[0] <= z + i * 115).pop() || fr[0]; fs.writeFileSync(path.join(OUT, `min-${k}${n}-${String(i).padStart(2, '0')}.jpg`), Buffer.from(f[1], 'base64')); } }
      const R = await H.evaluate(() => { cancelAnimationFrame(window.__rf); return { r: window.__r, w: innerWidth, h: innerHeight, s: !!document.querySelector('.tp-mn') }; }), r = R.r, c1 = await wat(); if (R.s) F(`SOBRA ${n}`); if (r.length < 20){ F(`SURGE ${n}: ${r.length} quadros`); continue; }
      const p = r[0], q = r[r.length - 1], near = (a, c) => Math.hypot(a[1] - c.x, a[2] - c.y); if (near(p, c0) > 1.5 || Math.abs(p[3] - c0.h) > 1.5) F(`PARTIDA ${n}: ${near(p, c0).toFixed(1)} px, altura ${p[3].toFixed(1)} de ${c0.h.toFixed(1)}`);
      const pe = Math.max(...r.filter(x => x[0] - p[0] < 190).map(x => x[2] + x[3] / 2)) - c0.y - c0.h / 2; if (pe > 1.5) F(`PARTIDA ${n}: desce ${pe.toFixed(1)} px abaixo do relógio antes de saltar`); // o pé fica na linha do relógio
      if (q[0] - r[r.length - 2][0] < 26 && (near(q, c1) > 2.5 || Math.abs(q[3] - c1.h) > 3)) F(`CHEGADA ${n}: ${near(q, c1).toFixed(1)} px, altura ${q[3].toFixed(1)} de ${c1.h.toFixed(1)}`); if (+c1.o < 1) F(`APAGADO ${n}`);
      // tranco: aceleração por quadro muito acima do que o próprio gesto tem (velocidade em px por ms)
      const w0 = r.find(x => x[7]), t0 = w0 ? w0[0] - 650 : r[0][0]; // começo do pulo: a palavra abre aos 650 ms
      let mx = 0, at = 0; // o impulso da saída (até 200 ms) é um arranque de verdade: lá o limite é maior
      for (let i = 2; i < r.length; i++){ const d1 = r[i][0] - r[i - 1][0], d0 = r[i - 1][0] - r[i - 2][0]; if (d1 > 60 || d0 > 60 || d1 < 8 || d0 < 8) continue; const v = j => (r[i][j] - r[i - 1][j]) / d1 - (r[i - 1][j] - r[i - 2][j]) / d0, a = Math.max(Math.hypot(v(1), v(2)), Math.abs(v(3))) * (r[i][0] - t0 < 200 ? .6 : 1); if (a > mx){ mx = a; at = r[i][0] - r[0][0]; } }
      const over = Math.max(...r.map(x => Math.max(-x[4], x[5] - R.w, x[2] + x[3] / 2 - R.h))); if (over > 0) F(`FORA ${n}: ${over.toFixed(0)} px`); if (mx > 1) F(`SALTO ${n}: ${mx.toFixed(2)} px/ms em ${at.toFixed(0)} ms`);
      // a palavra fica aberta sem piscar e presa ao algarismo. Conta a partir do quadro em que ela aparece, não do começo: com o aparelho lento o primeiro quadro pode atrasar
      const a = r.findIndex(x => x[7]), z = r.length - 1 - [...r].reverse().findIndex(x => x[7]), op = a < 0 ? [] : r.slice(a, z + 1), dur = op.length ? op[op.length - 1][0] - op[0][0] : 0, gap = Math.max(...op.map(x => x[6] / x[3]), -1);
      if (op.some(x => !x[7])) F(`SOLTA ${n}: a palavra piscou`); if (gap > .16) F(`SOLTA ${n}: a palavra se afastou do algarismo (${gap.toFixed(2)})`); if (dur < (n > 1 ? 1000 : 1400)) F(`SOLTA ${n}: a palavra ficou só ${dur.toFixed(0)} ms`);
      console.log(k, n, `quadros ${r.length}, maior variação ${mx.toFixed(2)} em ${at.toFixed(0)} ms, folga ${(-over).toFixed(0)} px, palavra ${dur.toFixed(0)} ms, vão ${gap.toFixed(2)}`);
    }
  };
  for (let i = 0; i < only.length; i += 2) await Promise.all(only.slice(i, i + 2).map(um)); // dois por vez: com mais, os quadros se perdem
  await done(b, pages);
})();
