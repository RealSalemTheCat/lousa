// Controles do anfitrião e pausa em todos os jogos, no app de verdade, com jogadores de mentira.
// Para cada jogo: o botão é um só e está à vista, o menu abre com ícone em toda linha, a pausa para tudo (tempo, prazos, bots e fase), e o
// tempo só volta a correr quando as placas pousam no relógio, com o que faltava igual ao de antes.
// Falha com BOTAO, ICONE, CORTA, PAROU (algo andou na pausa), CEDO (o tempo correu antes do pouso), PERDEU (o tempo que faltava mudou), POUSO
// (placa fora do lugar), SOBRA, ACAO, CONVIDADO, TELAO, CAIU, RECARREGA e ERRO.
// node tests/anfitriao.js [jogo,jogo][,acoes][,telao][,sala]   (CEL=320x568, SCH=light, FOTOS=1 grava tests/out/anf-*)
const { launch, phone, wait, hostTv, OUT } = require('./lib'), path = require('path');
const bad = [], no = (k, t) => { bad.push(k); console.log('FALHOU', k, t); }, arg = (process.argv[2] || '').split(',').filter(Boolean), F = process.env.FOTOS;
const JOGOS = ['stop', 'con', 'fluxo', 'rabisco', 'senha', 'impostor', 'cara', 'traco'];
const clica = (P, s) => P.evaluate(s => { const e = [...document.querySelectorAll(s)].filter(e => e.offsetWidth && !e.inert)[0]; if (!e) return 0; e.click(); return 1; }, s);
/* leva o jogo até uma hora em que há tempo correndo */
async function cena(H, k){
  await H.ev(`labRun('${{ con: 'write', senha: 'sstv', impostor: 'imclue', cara: 'caask', traco: 'tcvez' }[k] || 'write'}')`);
  for (let i = 0; i < 40 && await H.ev('labBusy'); i++) await wait(150); await wait(400);
  if (/stop|fluxo|rabisco/.test(k)){
    await H.ev(`(labStart('${k}'), act({t:'start'}), 1)`); await wait(k === 'stop' ? 3900 : 900);
    if (k === 'stop') await H.ev(`(G.cfg.time = 120, act({t:'go'}), 1)`); if (k === 'rabisco') await H.ev(`(act({t:'dealGo'}), 1)`);
    if (k === 'fluxo'){ await wait(1500); await H.ev(`(TM.run || startTimer(60000), 1)`); } }
  await H.ev(`(MV.labOn = false, labBar(), hideToast(), SIM.bots.forEach(b => { b.t.forEach(clearTimeout); b.t = []; }), 1)`); await wait(900);
  if (k === 'senha') for (let i = 0; i < 20 && await H.ev('hostNow() < G.tn.t0 + 300'); i++) await wait(300);
}
const EST = `(() => { const t = G.tn; return {ph: [G.mode, G.phase, G.round, G.step, G.ci, G.si, t && t.id].join('|'), run: TM.run, left: G.mode === 'senha' ? Math.round(ssTEnd(t, ssView(t, t.log)) - gNow()) : Math.round(TM.run ? tmLeft() : TM.paused ? TM.left : 0), tem: TM.run || TM.paused || G.mode === 'senha', pz: !!G.pz, now: hostNow(), hl: HLT.size}; })()`;
/* vigia a volta quadro a quadro: onde estão as placas e quando o tempo volta a correr */
const VIG = `(() => { const V = window.__vz = {L: [], t0: performance.now()}, f = () => { const q = [...document.querySelectorAll('.pz-w1')].filter(e => e.style.visibility !== 'hidden' && +getComputedStyle(e).opacity > .5).map(e => { const r = e.firstChild.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.height]; }), c = [...document.querySelectorAll('.pz-hid > .tp-t')].map(e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.height]; }); V.L.push({t: performance.now() - V.t0, q, c, run: window.__ev('TM.run || !!(G && G.mode === "senha" && !G.pz)'), pz: !!document.querySelector('.pz-root')}); if (performance.now() - V.t0 < 4200) requestAnimationFrame(f); }; f(); return 1; })()`;
async function joga(H, k){
  await cena(H, k); const foto = async n => { if (F) await H.shot(`anf-${k}-${n}`); };
  const bt = await H.evaluate(() => [...document.querySelectorAll('[data-hm=open]')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 20 && r.right <= innerWidth && r.top >= 0 && !e.inert && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('[data-hm]') === e; }).length);
  if (bt !== 1) no('BOTAO', `${k}: ${bt} botões à vista`); await foto(1);
  await clica(H, '[data-hm=open]'); await wait(700); await foto(2);
  const m = await H.evaluate(() => { const c = document.querySelector('.hm-c'); if (!c) return null; const r = c.getBoundingClientRect(); return { sem: [...c.querySelectorAll('.hm-r,.hm-p')].filter(e => !e.querySelector('svg')).length, n: c.querySelectorAll('.hm-r').length, agora: c.querySelectorAll('[data-hm^=a]').length, sai: [...c.querySelectorAll('*')].filter(e => e.getBoundingClientRect().right > r.right + 1).length, topo: r.top }; });
  if (!m){ no('BOTAO', k + ': o menu não abriu'); return; } if (m.sem) no('ICONE', `${k}: ${m.sem} linhas sem ícone`); if (!m.agora) no('ACAO', k + ': nenhuma ação da hora'); if (m.sai || m.topo < 8) no('CORTA', `${k}: ${m.sai} peças para fora, topo ${m.topo}`);
  const a = await H.ev(EST); await clica(H, '[data-hm=pause]'); await wait(1100); await foto(3); const b = await H.ev(EST); await wait(2600); const c = await H.ev(EST);
  if (!b.pz || b.run || b.ph !== a.ph || c.ph !== a.ph || c.now !== b.now || c.left !== b.left) no('PAROU', `${k}: ${JSON.stringify([a, b, c])}`);
  const cx = await H.evaluate(() => { const R = s => { const e = document.querySelector(s); return e && e.getBoundingClientRect(); }, p = R('.pz-pl'), f = R('.pz-f'), t = R('.pz-t'), v = [...document.querySelectorAll('.pz-w1')].map(e => e.getBoundingClientRect()); return [f && p && p.height ? f.top - p.bottom : 9, t && v.length ? t.top - Math.max(...v.map(r => r.bottom)) : 9, Math.min(...v.map(r => r.top), 9), Math.min(...v.map(r => r.left), 9), innerWidth - Math.max(...v.map(r => r.right), 0)].map(Math.round); });
  if (cx[0] < 0 || cx[1] < 4 || cx[2] < 4 || cx[3] < 4 || cx[4] < 4) no('CORTA', `${k}: tela da pausa ${cx}`);
  await H.ev(VIG); await clica(H, '[data-hm=go]'); if (F) for (const t of [350, 900, 1900, 2250, 2450]){ const d = t - await H.evaluate(() => performance.now() - window.__vz.t0); if (d > 0) await wait(d); await foto('v' + t); }
  await wait(4300); await foto(4); const d = await H.ev(EST), V = await H.evaluate(() => window.__vz.L), agora = await H.evaluate(() => performance.now() - window.__vz.t0);
  const i = V.findIndex(x => x.run), L = V.slice(0, i < 0 ? V.length : i + 1).filter(x => x.q.length && x.c.length), u = L[L.length - 1];
  if (a.tem && i < 0) no('SOBRA', k + ': o tempo não voltou'); if (d.pz || V[V.length - 1].pz) no('SOBRA', k + ': a pausa ficou na tela');
  let e = 0; if (u && u.c.length === u.q.length){ e = Math.max(...u.q.map((q, j) => Math.hypot(q[0] - u.c[j][0], q[1] - u.c[j][1]))); if (e > 2.5) no(V[i].t - u.t < 40 ? 'POUSO' : 'CEDO', `${k}: placa a ${e.toFixed(1)} px do lugar quando o tempo correu`); }
  const t = i < 0 ? 0 : V[i].t, g = b.left - (d.left + agora - t); if (a.tem && Math.abs(g) > 450) no('PERDEU', `${k}: faltavam ${b.left} ms, voltou com diferença de ${Math.round(g)} ms`);
  console.log(k.padEnd(9), `menu ${m.n} linhas, ${m.agora} da hora | volta em ${Math.round(t)} ms, pouso a ${e.toFixed(1)} px${u ? '' : ' (sem relógio de placas)'} | diferença ${Math.round(g)} ms`);
}
/* cada ação do menu faz o que diz; a confirmação é tocada */
const ACOES = { con: ['Sortear outros conceitos', 'Encerrar a escrita'], stop: ['Trocar a letra', 'Encerrar a escrita'], fluxo: ['Recolher as respostas'], rabisco: ['Seguir sem esperar'], senha: ['Recomeçar a vez', 'Encerrar a vez'], traco: ['Dar outras palavras', 'Pular a vez'], impostor: ['Pular esta pessoa', 'Trocar a palavra'], cara: ['Vetar a pergunta', 'Encerrar a votação'] };
async function acoes(H, k){
  await cena(H, k); const tx = () => H.ev(`JSON.stringify([G.phase, G.round, G.step, G.ci, G.spin, G.si, G.letter, G.pairs, G.q && G.q.t, G.tn && [G.tn.id, G.tn.q, G.tn.st], G.at, typeof TCD === 'object' && TCD && TCD.opts, NET.phase, NET.collect && 1])`), abre = async () => { await clica(H, '[data-hm=open]'); await wait(650); }, out = [];
  await abre(); if (await clica(H, '[data-hm=pts]')){ await wait(500); const v = () => H.evaluate(() => document.querySelector('.hm-in1:last-child .hm-pv').textContent), a = +await v(); await clica(H, '[data-hm="p+"]'); await clica(H, '[data-hm="p+"]'); await wait(300); if (+(await v()).replace('+', '') !== a + 2) no('ACAO', `${k}: corrigir pontos ${a} -> ${await v()}`); if (F) await H.shot(`anf-${k}-pts`); await H.ev('(topBack(), 1)'); await wait(500); }
  if (await clica(H, '[data-hm=last]')){ if (!await H.ev('hmLastOn()')) no('ACAO', k + ': última rodada não ligou'); await clica(H, '[data-hm=last]'); if (await H.ev('hmLastOn()')) no('ACAO', k + ': última rodada não desligou'); }
  for (const n of ACOES[k]){ if (!await H.evaluate(() => !!document.querySelector('.hm'))) await abre(); const a = await tx();
    if (!await H.evaluate(n => { const e = [...document.querySelectorAll('.hm-r')].find(e => e.textContent.includes(n)); if (!e) return 0; e.click(); return 1; }, n)){ no('ACAO', `${k}: falta “${n}”`); continue; } await wait(500); await clica(H, '#cfm [data-c=ok]'); await wait(2600); const d = await tx(); if (a === d) no('ACAO', `${k}: “${n}” não fez nada`); out.push(n); if (/^(senha|stop|con)$/.test(k) && n === ACOES[k][0]) await cena(H, k); }
  // a Sala e o convite abrem por cima da pausa (e da vez do Super Senha), e o voltar do celular fecha só eles
  await H.ev(`(gPause('host', myId()), 1)`); await wait(1000); await H.ev('(hmOpen(), 1)'); await wait(600); await clica(H, '[data-hm=room]'); await wait(900); const ve = s => H.evaluate(s => { const e = document.querySelector(s), r = e.getBoundingClientRect(), x = document.elementFromPoint(r.x + r.width / 2, r.y + 30); return !!x && e.contains(x); }, s);
  if (!await ve('#sheet')) no('COBRE', k + ': a Sala abriu por baixo da pausa'); await H.ev('(openInviteOnline(), 1)'); await wait(800); if (!await ve('#netov')) no('COBRE', k + ': o convite abriu por baixo da pausa'); await H.ev('(topBack(), 1)'); await wait(500); await H.ev('(win && topBack(), 1)'); await wait(800);
  if (!await H.ev(`!win && nv.hidden && !!pzS && !document.body.classList.contains('hmup')`)) no('SOBRA', k + ': a Sala não fechou por cima da pausa'); await H.ev('(gResume(), 1)'); await wait(3300);
  await abre(); await clica(H, '[data-hm=end]'); await wait(400); await clica(H, '#cfm [data-c=ok]'); await wait(900); if (await H.ev('G && G.phase') !== 'end') no('ACAO', k + ': encerrar não foi ao resultado'); await wait(500); if (await H.evaluate(() => document.querySelector('#hmFl').getBoundingClientRect().width > 2)) no('SOBRA', k + ': o botão ficou no resultado');
  console.log(k.padEnd(9), out.join(', '), ', encerrar');
}
/* celulares de verdade: convidados cobertos, ação guardada, quem cai, chamar e o anfitrião que recarrega no meio da pausa */
async function sala(){
  const { servidores, launchRede, celular, ate } = require('./servidores'), b = await launchRede(), s = await servidores(), H = await celular(b, s, { nome: 'Ana' }), Q = await Promise.all(['Beto', 'Caju'].map(nome => celular(b, s, { nome })));
  await H.ev(`(createRoomOnline(), 1)`); await wait(800); const c = await H.ev('NET.code'); for (const g of Q) await g.ev(`(joinRoomOnline('${c}'), 1)`); if (await ate(() => H.ev(`gPlayers().length === 3`), 20000) < 0) throw Error('a mesa não se formou');
  await H.ev(`(nvClose(), startMode('stop'), Object.assign(G.cfg, {time:90}), act({t:'start'}), 1)`); await wait(4200); await H.ev(`(act({t:'go'}), 1)`); await wait(1500);
  await H.ev('(hmCall(), 1)'); await wait(400); if (!/esperando/.test(await Q[0].evaluate(() => document.querySelector('#toast').textContent))) no('CONVIDADO', 'quem falta não foi chamado');
  const pz = p => p.ev(`!!pzS && pzFull() && !TM.run && Math.round(TM.left)`);
  await H.ev(`(gPause('host', myId()), 1)`); await wait(1500); const L = await Promise.all([H, ...Q].map(pz)); if (L.some(x => !x) || Math.max(...L) - Math.min(...L) > 300) no('CONVIDADO', 'pausa ' + L); await Q[0].screenshot({ path: path.join(OUT, 'anf-sala-1.png') });
  await Q[0].ev(`(act({t:'ans', a: G.final.map(() => 'Zebra')}), 1)`); await wait(800); if (await H.ev(`JSON.stringify(G.ans || {}).includes('Zebra')`)) no('PAROU', 'a ação do convidado valeu na pausa');
  await H.ev(`(peOut([...NET.peers.values()].find(p => p.card && p.card.name === 'Caju')), 1)`); await wait(500); if (!/Esperando Caju/.test(await H.evaluate(() => document.querySelector('.pz-s').textContent))) no('CAIU', 'a pausa não diz quem falta'); await H.screenshot({ path: path.join(OUT, 'anf-sala-2.png') }); await ate(() => H.ev(`gPlayers().length === 3`), 20000);
  await H.ev(`(hostSaveNow(), 1)`); const dv = await H.ev(`JSON.stringify(Object.entries(localStorage))`); await H.addInitScript(l => { if (location.href !== 'about:blank') for (const [k, v] of JSON.parse(l)) localStorage.setItem(k, v); }, dv); await H.goto('about:blank'); await wait(2500); await H.goto(require('./lib').URL);
  const t = await ate(() => H.ev(`NET.role === 'host' && !!pzS && !HW.till && gPlayers().length === 3`), 25000); const r = await H.ev('pzS ? Math.round(TM.left) : 0'); if (t < 0 || Math.abs(r - L[0]) > 300) no('RECARREGA', `pausa depois de recarregar: ${t} ms, ${r} de ${L[0]}`);
  await wait(3500); if (!await Q[0].ev('!!pzS')) no('RECARREGA', 'o convidado saiu da pausa sozinho');
  for (const p of [H, ...Q]) await p.ev(`(window.__r = 0, (() => { const i = setInterval(() => { if (TM.run && !pzFull()){ window.__r = Date.now(); window.__l = tmLeft(); clearInterval(i); } }, 5); })(), 1)`);
  await clica(H, '[data-hm=go]'); await wait(3600); const R = await Promise.all([H, ...Q].map(p => p.ev('[window.__r, window.__l, !!pzS, !!document.querySelector(".pz-root")]'))); if (R.some(x => !x[0] || x[2] || x[3]) || Math.max(...R.map(x => x[0])) - Math.min(...R.map(x => x[0])) > 400) no('CONVIDADO', 'volta ' + JSON.stringify(R));
  if (await ate(() => H.ev(`JSON.stringify(G.ans || {}).includes('Zebra')`), 8000) < 0) no('CONVIDADO', 'a ação guardada na pausa se perdeu');
  console.log('sala      faltavam', L.join(', '), '| recarregou em', t, 'ms com', r, '| voltou com diferença de', Math.max(...R.map(x => x[0])) - Math.min(...R.map(x => x[0])), 'ms'); const e = [H, ...Q].flatMap(p => p.errs); if (e.length) no('ERRO', JSON.stringify(e.slice(0, 4))); await b.close(); s.close();
}
async function telao(b){
  for (const [k, w, h] of [['stop', 1366, 650], ['impostor', 800, 1280], ['cara', 1920, 1080]]){ const { H, T, end } = await hostTv(b, { n: k === 'cara' ? 12 : 5, w, h }); await H.ev(`(startMode('${k}'), act({t:'cfg', k:'vtime', v:60}), act({t:'start'}), 1)`); await wait(k === 'cara' ? 9000 : 4500); if (k === 'stop'){ await H.ev(`(G.cfg.time = 90, act({t:'go'}), 1)`); await wait(1800); }
    const f = await H.ev('G.phase'); await H.ev(`(gPause('host', myId()), 1)`); await wait(1500); if (F) await T.shot(`anf-tv-${k}-1`); const o = await T.evaluate(() => { const e = [...document.querySelectorAll('.pz-bars,.pz-t,.pz-s,.pz-p')].map(e => e.getBoundingClientRect()); return e.length && e.every(r => r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight); }); if (!o) no('TELAO', `${k}: a pausa não aparece inteira`);
    await wait(1500); if (await H.ev('G.phase') !== f) no('PAROU', `${k} com Telão: a fase andou`); await H.ev('(gResume(), 1)'); await wait(2350); if (F) await T.shot(`anf-tv-${k}-2`); await wait(1000); if (await T.evaluate(() => !!document.querySelector('.pz-root')) || await T.ev('!!G.pz')) no('TELAO', k + ': a pausa ficou na TV'); if (F) await T.shot(`anf-tv-${k}-3`);
    const e = [...H.errs, ...T.errs]; if (e.length) no('ERRO', k + ' TV ' + JSON.stringify(e.slice(0, 3))); console.log('telão    ', k, 'ok'); await end(); await H.context().close(); await T.context().close(); }
}
(async () => {
  const b = await launch(), P = [], js = arg.filter(x => JOGOS.includes(x)), tudo = !arg.length;
  if (tudo || js.length && !arg.includes('acoes')){ const H = await phone(b, { scheme: process.env.SCH || 'dark' }); P.push(H); for (const k of js.length ? js : JOGOS) await joga(H, k).catch(e => no('ERRO', k + ': ' + e.message.slice(0, 200))); }
  if (tudo || arg.includes('acoes')){ const H = await phone(b, { scheme: process.env.SCH || 'dark' }); P.push(H); for (const k of JOGOS) if (!js.length || js.includes(k)) await acoes(H, k).catch(e => no('ERRO', k + ': ' + e.message.slice(0, 200))); }
  if (tudo || arg.includes('telao')) await telao(b).catch(e => no('ERRO', 'telão: ' + e.message.slice(0, 200))); if (tudo || arg.includes('sala')) await sala().catch(e => no('ERRO', 'sala: ' + e.message.slice(0, 200)));
  const er = P.flatMap(p => p.errs); if (er.length) no('ERRO', JSON.stringify(er.slice(0, 4))); console.log(bad.length ? 'FALHOU ' + [...new Set(bad)].join(', ') : 'ok'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
