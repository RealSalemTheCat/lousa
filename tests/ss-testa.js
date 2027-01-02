// Carta na testa: inclinação nos dois lados do celular, celular ainda em pé, rotação bloqueada, dono do celular que sai da sala e a janela do ângulo.
// Uso: node tests/ss-testa.js [inclina|deita|saiu|janela]   (FOTOS=1 grava quadros, SCH=light)
// Falha com INCLINA (gesto trocado, perdido ou marcado sem querer), TEMPO (contou com o celular em pé), GIRA (rotação bloqueada e a tela não girou),
// TOQUE (metade trocada na tela girada), PAUSA (o dono saiu e a vez seguiu ou trocou de celular), VOLTA (o tempo voltou diferente), DEPOIS, ASSUME, JANELA e ERRO.
const { launch, phone, wait } = require('./lib');
const SO = process.argv[2], bad = [], falha = x => { bad.push(x); console.log('  ', x); }, FOTOS = !!process.env.FOTOS;
// sensor de mentira: el = quanto a tela olha para cima (graus), lado = 1 ou -1 (alto do celular para a esquerda ou para a direita), 0 = em pé
const SENSOR = `window.__sen = (el, lado, torto = 4) => { const D = Math.PI / 180, z = Math.sin(el * D), c = Math.cos(el * D), x = lado ? lado * c * Math.cos(torto * D) : c * Math.sin(torto * D), y = lado ? c * Math.sin(torto * D) : c * Math.cos(torto * D), s = z < 0 ? -1 : 1;
  const e = new Event('deviceorientation'); e.gamma = Math.atan(-x / (z || 1e-9)) / D; e.beta = Math.atan2(y, s * Math.hypot(x, z)) / D; dispatchEvent(e); };
  window.__seg = (el, lado) => { clearInterval(window.__si); window.__si = setInterval(() => window.__sen(el, lado), 16); };
  window.__vai = (a, b, lado, ms = 320) => new Promise(r => { clearInterval(window.__si); const t0 = performance.now(), f = () => { const u = Math.min(1, (performance.now() - t0) / ms); window.__sen(a + (b - a) * u, lado); if (u < 1) setTimeout(f, 16); else { window.__seg(b, lado); r(); } }; f(); })`;
(async () => {
  const b = await launch();
  const nova = async (n, cfg, vp) => { const H = await phone(b, { scheme: process.env.SCH || 'dark', ...(vp ? { ctx: { viewport: vp } } : {}) }); await H.evaluate(SENSOR); await H.ev(`(simStart(${n}), S.g.mute = true, 1)`); await wait(1500);
    await H.ev(`(window.__G = () => G, botThink = () => {}, SIM.bots.forEach(b => { b.t.forEach(clearTimeout); b.t = []; }), startMode('senha'), 1)`); await wait(900);
    await H.ev(`ssBank().then(() => { Object.assign(G.cfg, ${JSON.stringify({ room: 'on', who: 'self', fmt: 'rr', src: ['app'], enc: false, rounds: false, dev: 'host', where: 'head', time: 60, norep: false, ...cfg })}); act({t:'ssStart'}); return 1; })`); await wait(500); return H; };
  const fim = async (H, n) => { if (H.errs.length) falha(`ERRO ${n}: ${H.errs[0]}`); await H.context().close(); };
  const cai = (H, id, on) => H.ev(`(() => { for (const pe of NET.peers.values()) if (pe.card && pe.card.id === ${JSON.stringify(id)}) pe.open = ${!!on}; pushRoster(); return 1; })()`);
  const estado = H => H.ev(`({ph: G.phase, pz: G.pz, left: ssPzLeft(), dev: G.tn && G.tn.dev, cd: G.tn && ssCd(G.tn), log: G.tn && G.tn.log, me: myId(), kind: G.phase === 'play' ? ssKind() : '', rot: ssRot(), id: G.tn && G.tn.id})`);
  const BOT = `(() => { const bot = SIM.bots[1].card.id; const i = G.sched.findIndex(x => x.g[0] === bot); G.sched.unshift(G.sched.splice(i, 1)[0]); G.si = 0; ssTnBack(); ssPrep(); gPush(); return bot; })()`;

  if (!SO || SO === 'inclina') for (const lado of [1, -1]) for (const desc of [6, -6]){ const nm = `lado ${lado}, descanso ${desc}`, H = await nova(4, { gest: 'tilt', sens: 45 }, { width: 839, height: 412 });
    await H.evaluate(([d, l]) => __seg(d, l), [desc, lado]); await H.ev(`(act({t:'ssReady'}), 1)`); await wait(5800);
    if ((await estado(H)).pz) falha(`TEMPO ${nm}: deitado e a contagem não começou`);
    let quer = ''; for (const [a, r] of [[-62, 'o'], [62, 's'], [62, 's'], [-25, ''], [25, ''], [-62, 'o'], [62, 's'], [-62, 'o'], [-85, 'o'], [80, 's']]){ await H.evaluate(([d, a, l]) => __vai(d, a, l), [desc, a, lado]); await wait(120); await H.evaluate(([d, a, l]) => __vai(a, d, l), [desc, a, lado]); await wait(300); quer += r; const t = await H.ev(`ssLogNow()`); if (t !== quer){ falha(`INCLINA ${nm}: foi a ${a}°, veio "${t}", devia ser "${quer}"`); break; } }
    console.log('inclina', nm, quer); await fim(H, nm); }

  if (!SO || SO === 'deita'){ for (const lado of [1, -1]){ const H = await nova(4, { gest: 'halves' }); await H.evaluate(() => __seg(0, 0)); await H.ev(`(act({t:'ssReady'}), 1)`); await wait(5500);
      let e = await estado(H); if (!e.pz || e.pz.why !== 'lay' || Math.abs(e.left - 60000) > 50) falha(`TEMPO em pé: ${JSON.stringify(e)}`); if (FOTOS) await H.shot('sst-em-pe');
      await H.evaluate(l => __seg(0, l), lado); await wait(1500); e = await estado(H); if (e.rot !== lado * 90) falha(`GIRA lado ${lado}: ${e.rot}`); if (e.pz) falha(`GIRA lado ${lado}: girou e a contagem não começou`);
      await wait(4300); if (FOTOS) await H.shot('sst-girada' + lado);
      const r = await H.evaluate(() => { const r = document.querySelector('#ssPlay .ss-st').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top, h: r.height, w: r.width, W: innerWidth, Hh: innerHeight }; }); if (Math.abs(r.w - r.W) > 2 || Math.abs(r.h - r.Hh) > 2) falha('GIRA a tela girada não cobre o celular ' + JSON.stringify(r));
      // metade direita da pessoa = acertou: girado para a direita do relógio, a direita fica embaixo
      const tap = async f => { await H.mouse.move(r.x, r.y + r.h * f); await H.mouse.down(); await H.mouse.up(); await wait(700); }; await tap(lado > 0 ? .8 : .2); await tap(lado > 0 ? .2 : .8); const lg = await H.ev(`ssLogNow()`); if (lg !== 'os') falha(`TOQUE lado ${lado}: "${lg}"`);
      await H.evaluate(() => __seg(0, 0)); await wait(3200); e = await estado(H); if (!e.pz || e.pz.why !== 'lay') falha('PAUSA ficou em pé no meio e o tempo correu'); const l0 = e.left; await wait(1500); await H.evaluate(l => __seg(0, l), lado); await wait(1900); if (FOTOS) await H.shot('sst-volta' + lado); await wait(2600); e = await estado(H); if (e.pz || l0 - e.left > 1800 || l0 < e.left) falha(`VOLTA ${l0} → ${e.left}`);
      await fim(H, 'deita'); }
    // sem sensor nenhum: o botão resolve
    const H = await nova(4, { gest: 'halves' }); await H.ev(`(act({t:'ssReady'}), 1)`); await wait(4500); await H.click('#ssPlay [data-ss="turnme"]'); await wait(1400); const e = await estado(H); if (e.pz || !e.rot && await H.evaluate(() => innerWidth < innerHeight)) falha('GIRA sem sensor: ' + JSON.stringify(e)); await fim(H, 'sem sensor'); }

  if (!SO || SO === 'saiu'){ const H = await nova(5, { dev: 'player' }), bot = await H.ev(BOT); await wait(500);
    await cai(H, bot, false); await wait(700); let e = await estado(H); if (e.dev !== bot) falha(`PAUSA na antessala o celular passou para ${e.dev === e.me ? 'o anfitrião' : e.dev}`); if (FOTOS) await H.shot('sst-saiu-antes');
    await H.ev(`(act({t:'ssReady'}), 1)`); await wait(300); if ((await estado(H)).ph !== 'prep') falha('PAUSA a vez começou sem o dono');
    await H.click('.mode [data-ss="later"]'); await wait(500); e = await H.ev(`({g: G.tn.g[0], last: G.sched[G.sched.length - 1].g[0], n: G.sched.length})`); if (e.g === bot || e.last !== bot || e.n !== 30) falha('DEPOIS ' + JSON.stringify(e));
    await cai(H, bot, true); await H.ev(BOT); await wait(300); await H.ev(`(act({t:'ssReady'}), gameAct('${bot}', {t:'ssLay', id: G.tn.id}), 1)`); await wait(6200); e = await estado(H); if (e.pz || e.left > 59000) falha('PAUSA a vez do outro não andou ' + JSON.stringify(e));
    await cai(H, bot, false); await wait(400); const a = await estado(H); await wait(1500); e = await estado(H); if (!e.pz || e.pz.why !== 'gone' || e.cd !== bot || e.left !== a.left) falha('PAUSA ' + JSON.stringify([a, e])); if (FOTOS) await H.shot('sst-saiu-vez');
    await cai(H, bot, true); await wait(500); if (!(await estado(H)).pz) falha('VOLTA andou antes da hora'); if (FOTOS) await H.shot('sst-voltou'); await H.ev(`(gameAct('${bot}', {t:'ssLay', id: G.tn.id}), 1)`); await wait(1500); if (FOTOS) await H.shot('sst-contagem'); await wait(300); e = await estado(H); if (e.left !== a.left) falha('VOLTA o tempo andou na contagem'); await wait(1900); e = await estado(H); if (e.pz || a.left - e.left > 1500 || a.left <= e.left) falha(`VOLTA ${a.left} → ${e.left}`);
    await cai(H, bot, false); await wait(500); await H.click('#ssPlay [data-ss="take"]'); await wait(600); e = await estado(H); if (e.kind !== 'head' || !e.pz || e.pz.why !== 'lay') falha('ASSUME ' + JSON.stringify(e));
    await H.evaluate(() => __seg(0, 1)); await wait(5200); e = await estado(H); if (e.pz) falha('ASSUME o tempo não voltou');
    await fim(H, 'saiu'); }

  if (!SO || SO === 'janela') for (const cel of [{ width: 360, height: 640 }, { width: 412, height: 839 }]){ const H = await phone(b, { scheme: process.env.SCH || 'dark', ctx: { viewport: cel } }); await H.evaluate(SENSOR); await H.ev(`(simStart(4), S.g.mute = true, 1)`); await wait(1500); await H.ev(`(startMode('senha'), G.cfg.gest = 'tilt', G.cfg.where = 'head', gPush(), 1)`); await wait(900);
    await H.click('.mode [data-ss="ang"]'); await wait(900); const k = 'sst-janela' + cel.width; if (FOTOS) for (let i = 0; i < 5; i++){ await H.shot(k + '-' + i); await wait(480); } else await wait(2500);
    const o = await H.evaluate(() => { const w = document.querySelector('#ssAg .ss-lkwin').getBoundingClientRect(), L = [...document.querySelectorAll('#ssAg .ss-ag-l,#ssAg .ss-ag-d')].map(e => e.getBoundingClientRect()), v = document.querySelector('#ssAg .ss-lkbd'); return { fora: L.some(r => r.right > w.right || r.top < w.top), rola: v.scrollHeight - v.clientHeight, cobre: L.some((a, i) => L.some((b, j) => i < j && a.bottom > b.top && b.bottom > a.top)) }; }); if (o.fora || o.cobre) falha('JANELA ' + JSON.stringify(o)); console.log('janela', cel.width, JSON.stringify(o));
    await H.click('#ssAg [data-v="60"]'); await wait(500); if (await H.ev(`G.cfg.sens`) !== 60) falha('JANELA a distância não mudou'); await H.evaluate(() => __seg(-65, 0)); await H.click('#ssAg [data-ag="try"]'); await wait(900); if (!await H.evaluate(() => !!document.querySelector('#ssAg .ss-ag-o.on'))) falha('JANELA o teste ao vivo não acendeu'); if (FOTOS) await H.shot(k + '-teste');
    await H.click('#ssAg .ss-lkx'); await wait(700); if (await H.$('#ssAg')) falha('JANELA não fechou'); await fim(H, 'janela'); }
  await b.close(); console.log(bad.length ? 'bad ' + JSON.stringify(bad) : 'testa ok'); process.exit(bad.length ? 1 : 0);
})();
