// O anfitrião minimiza o app e volta: congelado pelo Android, fechado no fundo (recarrega) ou aberto em outra janela.
// Uso: node tests/volta.js [gelo|recarrega|sumiu|janelas] [jogo]. FORA=segundos fora no gelo (padrão 50, acima dos 40 s de silêncio).
// Falha se alguém é dado como fora, se um prazo vencido move a partida sem a mesa, ou se o anfitrião perde o papel dele.
const http = require('http'), fs = require('fs'), path = require('path');
const { servidores, launchRede, celular, ate } = require('./servidores');
const { ROOT, devices } = require('./lib');
const [modo, jogo] = process.argv.slice(2), FORA = +(process.env.FORA || 50), fails = [], wait = ms => new Promise(r => setTimeout(r, ms));
const say = (k, ok, v) => { console.log((ok ? 'ok      ' : 'FALHOU  ') + k.padEnd(66), v == null ? '' : v); if (!ok) fails.push(k); };
// cada jogo parado numa fase em que falta gente agir, com um prazo que vence enquanto o anfitrião está fora
const J = {
  // Adedonha: votação resposta por resposta, só o anfitrião votou
  stop: [`(Object.assign(G.cfg, {review:'player', time:0}), act({t:'start'}), act({t:'go'}), G.final.forEach((_, i) => { MV.ans[i] = G.letter + 'ana'; }), act({t:'ans', a: MV.ans}), gPlayers().forEach((p, n) => { if (p.id !== myId()) gameAct(p.id, {t:'ans', a: G.final.map((_, i) => G.letter + 'ol' + n + i)}); }), act({t:'hstop'}), 1)`, `G.phase === 'review' && G.seq`,
    `(act({t:'vote', k: G.seq[G.si].id + '|' + G.seq[G.si].ci, v:1}), 1)`],
  con: [`(Object.assign(G.cfg, {time:0}), act({t:'start'}), act({t:'go'}), 1)`, `G.phase === 'write'`, `(act({t:'ans', a: Array(10).fill('Sol'), d:1}), 1)`],
  fluxo: [`(act({t:'start'}), 1)`, `G.phase === 'write'`, `1`],
  rabisco: [`(Object.assign(G.cfg, {src:'app', dt:0, gt:0}), act({t:'start'}), G.order.forEach(id => gameAct(id, {t:'dealOk'})), 1)`, `G.phase === 'step'`, `(act({t:'rsDraw', d: rsScribble()}), 1)`],
  // Super Senha: quem marca é um convidado; perder a marca era o pior caso
  senha: [`(ssBank().then(() => { Object.assign(G.cfg, {room:'on', mode:'nt', time:600, src:['app']}); act({t:'ssStart'}); }), 1)`, `G.phase === 'teams' || G.phase === 'prep'`,
    `(G.phase === 'teams' && (act({t:'ssDraw', mode:'all'}), act({t:'ssDrawSkip'}), act({t:'ssTeamsOk'})), act({t:'ssDev', id: gPlayers().find(p => p.id !== myId()).id}), 1)`],
  impostor: [`(act({t:'cfg', k:'vtime', v:0}), act({t:'start'}), 1)`, `G.phase === 'card'`, `1`],
  // Riscão: um convidado desenha e o anfitrião já mandou um palpite
  traco: [`(Object.assign(G.cfg, {ptime:90, time:240}), ssBank().then(() => act({t:'start'})), 1)`, `G.phase === 'pick'`, `1`],
  cara: [`(act({t:'cfg', k:'vtime', v:0}), act({t:'start'}), 1)`, `G.phase === 'vote'`, `(act({t:'vote', v: G.order.find(x => x !== myId()), d: G.spin, r: G.ri}), 1)`]
};
// a espera: um prazo do anfitrião vencido durante a ausência só pode rodar com a mesa ouvida
const VIGIA = `(window.__min = 99, window.__cedo = 0, window.__rodou = 0, gPush = (o => () => { window.__min = Math.min(window.__min, gPlayers().length); o(); })(gPush), pushRoster = (o => () => { o(); window.__min = Math.min(window.__min, gPlayers().length); })(pushRoster), 1)`;
const PRAZO = ms => `(hostLater(() => { window.__rodou = 1; if ([...NET.peers.values()].some(p => p.card && p.open && p.seen < window.__volta)) window.__cedo = 1; }, ${ms}), 1)`;
async function mesa(b, bH, s, n = 3){
  const H = await celular(bH, s, { nome: 'Ana' }), Gs = await Promise.all(['Beto', 'Caju', 'Duda'].slice(0, n).map(nome => celular(b, s, { nome })));
  await H.ev(`(createRoomOnline(), 1)`); await wait(800); const c = await H.ev('NET.code');
  for (const g of Gs) await g.ev(`(joinRoomOnline('${c}'), 1)`);
  if (await ate(() => H.ev(`gPlayers().length === ${n + 1}`), 20000) < 0) throw Error('a mesa não se formou');
  return { H, Gs, c };
}
const imVoto = async H => {   // Impostor na votação: o anfitrião não é o impostor e só ele votou
  if (await ate(() => H.ev(`G.phase === 'card'`), 20000) < 0) throw Error('sem cartas');
  await H.ev(`(IMD.imps = [G.order.find(x => x !== myId())], G.order.forEach(imTell), imVote(0), 1)`); await wait(2200);
  await H.ev(`(act({t:'vote', v: IMD.imps[0], d: G.spin, r: G.ri}), 1)`); await wait(400);
  return H.ev(`G.voted.length`);
};
const vis = (H, v) => H.evaluate(v => { for (const [k, x] of [['visibilityState', v], ['hidden', v === 'hidden']]) Object.defineProperty(document, k, { value: x, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, v);
const est = H => H.ev(`JSON.stringify({m: G && G.mode, f: G && G.phase, r: G && G.round, n: gPlayers().length, k: [G && G.si, G && G.step, G && G.tn && G.tn.dev].join('|')})`).then(JSON.parse);
async function comeca(H, j){
  await H.ev(`(nvClose(), startMode('${j}'), 1)`); await wait(900); await H.ev(J[j][0]); if (await ate(() => H.ev(J[j][1]), 25000) < 0) throw Error(`${j}: ficou em ` + await H.ev('G.phase')); await wait(700); await H.ev(J[j][2]); await wait(700);
  if (j === 'impostor'){ const v = await imVoto(H); if (v !== 1) throw Error('o voto do anfitrião não entrou'); }
}
async function gelo(j){
  const b = await launchRede(), bH = await launchRede(), s = await servidores(), { H, Gs } = await mesa(b, bH, s);
  await comeca(H, j); await H.ev(VIGIA); await H.ev(PRAZO(8000));
  const pids = (await (await bH.newBrowserCDPSession()).send('SystemInfo.getProcessInfo')).processInfo.map(p => p.id), a = await est(H);
  await H.ev(`(window.__volta = Date.now() + ${FORA * 1000 - 1000}, 1)`); await vis(H, 'hidden'); pids.forEach(p => process.kill(p, 'SIGSTOP')); await wait(FORA * 1000);
  pids.forEach(p => process.kill(p, 'SIGCONT')); await vis(H, 'visible');
  const livre = await ate(() => H.ev(`window.__rodou && !HW.till`), 14000), d = await est(H), w = await H.ev(`[window.__min, window.__cedo].join()`);
  say(`[gelo ${j}] ninguém é dado como fora`, w.split(',')[0] === '4' && d.n === 4, w.split(',')[0] + ' na lista');
  say(`[gelo ${j}] prazo vencido espera a mesa e depois roda`, livre >= 0 && w.split(',')[1] === '0', livre + ' ms');
  say(`[gelo ${j}] a partida não perde nada`, d.m === a.m && d.r === a.r && d.f === a.f && d.k === a.k, `${a.f} ${a.k} -> ${d.f} ${d.k}`);
  if (j === 'impostor') await fim(H, Gs, 'gelo');
  const ig = await ate(async () => (await Promise.all(Gs.map(g => g.ev(`NET.role === 'guest' && G && G.phase`)))).every(f => f === d.f) || (await est(H)).f !== d.f, 8000);
  say(`[gelo ${j}] todos os celulares na mesma fase`, ig >= 0, ig + ' ms');
  erros([H, ...Gs]); await b.close(); await bH.close(); s.close();
}
async function fim(H, Gs, tag){   // a mesa vota, pega o impostor, e quem marca a última chance continua sendo o anfitrião
  say(`[${tag} impostor] a votação não fechou só com o voto do anfitrião`, await H.ev(`G.phase === 'vote' && G.voted.length === 1 && !G.til`));
  const x = await H.ev(`IMD.imps[0]`);
  for (const g of Gs) await g.ev(`(act({t:'vote', v: myId() === '${x}' ? NET.roster.find(r => r.host).id : '${x}', d: G.spin, r: G.ri}), 1)`);
  const u = await ate(() => H.ev(`G.phase === 'last'`), 25000);
  say(`[${tag} impostor] quem marca a última chance é o anfitrião`, u >= 0 && await H.ev(`G.jd === myId()`), await H.ev('G.phase'));
}
async function recarrega(j){
  const b = await launchRede(), bH = await launchRede(), s = await servidores(), { H, Gs } = await mesa(b, bH, s);
  await comeca(H, j); const a = await est(H);
  await H.ev(`(hostSaveNow(), 1)`); const dv = await H.ev(`JSON.stringify(Object.entries(localStorage))`);
  // no file:// o navegador às vezes perde o que foi guardado: tudo volta antes de o app abrir
  await H.addInitScript(l => { if (location.href !== 'about:blank') for (const [k, v] of JSON.parse(l)) localStorage.setItem(k, v); }, dv);
  await H.goto('about:blank'); await wait(4000); await H.goto(require('./lib').URL);
  await ate(() => H.ev(`NET.role === 'host'`), 5000); const n0 = (await est(H)).n; let min = n0;
  const ok = await ate(async () => { min = Math.min(min, (await est(H)).n); return H.ev(`!HW.till && [...NET.peers.values()].filter(p => p.open && p.card && p.seen > 1).length === 3`); }, 22000), d = await est(H);
  say(`[recarrega ${j}] a mesa continua completa enquanto todos voltam`, min === 4 && ok >= 0, `${min} na lista, todos de volta em ${ok} ms`);
  say(`[recarrega ${j}] a partida não perde nada`, d.m === a.m && d.r === a.r && d.f === a.f && d.k === a.k, `${a.f} ${a.k} -> ${d.f} ${d.k}`);
  if (j === 'impostor') await fim(H, Gs, 'recarrega');
  // quem não volta sai da lista quando a espera acaba
  if (j === 'con'){ await Gs[0].context().close(); const t = await ate(() => H.ev(`gPlayers().length === 3`), 60000, 500); say('[recarrega con] quem saiu de verdade sai da lista', t >= 0, t + ' ms'); }
  erros([H, ...Gs.slice(j === 'con' ? 1 : 0)]); await b.close(); await bH.close(); s.close();
}
// alguém fechou o app enquanto o anfitrião estava fora: a espera acaba, a pessoa sai da lista e o prazo guardado roda
async function sumiu(){
  const b = await launchRede(), bH = await launchRede(), s = await servidores(), { H, Gs } = await mesa(b, bH, s);
  await comeca(H, 'con'); await H.ev(`(hostSaveNow(), 1)`); const dv = await H.ev(`JSON.stringify(Object.entries(localStorage))`);
  await H.addInitScript(l => { if (location.href !== 'about:blank') for (const [k, v] of JSON.parse(l)) localStorage.setItem(k, v); }, dv);
  await H.goto('about:blank'); await Gs[0].context().close(); await H.goto(require('./lib').URL); await ate(() => H.ev(`NET.role === 'host'`), 5000);
  await H.ev(`(window.__rodou = 0, hostLater(() => { window.__rodou = gPlayers().length; }, 500), 1)`); await wait(3000);
  say('[sumiu] enquanto espera, o prazo não roda', await H.ev(`HW.till > 0 && window.__rodou === 0`)); await H.screenshot({ path: path.join(ROOT, 'tests/out/volta-espera.png') });
  const t = await ate(() => H.ev(`window.__rodou === 3 && gPlayers().length === 3`), 20000); say('[sumiu] a espera acaba e a partida segue sem quem saiu', t >= 0, t + ' ms');
  erros([H, ...Gs.slice(1)]); await b.close(); await bH.close(); s.close();
}
// o app instalado e o Chrome abertos ao mesmo tempo: os dois dividem os dados, então a página vem por http
async function janelas(){
  const b = await launchRede(), bH = await launchRede(), s = await servidores(), srv = http.createServer((q, r) => {
    const f = path.join(ROOT, decodeURIComponent(q.url.split(/[?#]/)[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(ROOT) || !fs.existsSync(f)){ r.writeHead(404).end(); return; }
    let d = fs.readFileSync(f); if (f.endsWith('app.js')) d = String(d).replace("if (location.protocol === 'file:') window.__ev", 'window.__ev');
    r.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/json' }[path.extname(f)] || 'application/octet-stream' }).end(d); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const U = `http://127.0.0.1:${srv.address().port}/`;
  const ctx = await bH.newContext({ ...devices['Pixel 7'], deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.addInitScript(([r, q]) => { localStorage.setItem('lousa.relays', r); localStorage.setItem('lousa.brokers', q); }, [s.relays, s.brokers].map(l => JSON.stringify(l.map(x => x.url))));
  const abre = async () => { const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); p.ev = x => p.evaluate(x => window.__ev(x), x); await p.goto(U); await wait(1500); return p; };
  const A = await abre(); await A.ev(`(S.profiles[0].name = 'Ana', save(), createRoomOnline(), 1)`); await wait(800); const c = await A.ev('NET.code');
  const Gs = await Promise.all(['Beto', 'Caju', 'Duda'].map(nome => celular(b, s, { nome }))); for (const g of Gs) await g.ev(`(joinRoomOnline('${c}'), 1)`);
  await ate(() => A.ev(`gPlayers().length === 4`), 20000); await A.ev(`(nvClose(), startMode('con'), act({t:'start'}), 1)`); await wait(1500);
  const cheia = p => p.ev(`NET.role === 'host' && NET.code === '${c}' && !HW.till && gPlayers().length === 4 && G && G.mode === 'con'`), fora = p => p.ev(`!NET.role`);
  const B = await abre(), t = await ate(() => cheia(B), 20000);
  say('[janelas] a janela nova assume a sala com todos', t >= 0, t + ' ms');
  say('[janelas] a antiga solta a sala: um anfitrião só', await ate(() => fora(A), 5000) >= 0);
  await A.bringToFront(); const av = await ate(() => A.evaluate(() => document.querySelector('#toast').classList.contains('on') && /outra janela/.test(document.querySelector('#toastMsg').textContent)), 6000);
  say('[janelas] a antiga avisa e oferece a volta', av >= 0); await A.screenshot({ path: path.join(ROOT, 'tests/out/volta-janela.png') });
  if (av >= 0) await A.click('#toastAct'); const t2 = await ate(() => cheia(A), 20000);
  say('[janelas] "Usar aqui" traz a sala de volta', t2 >= 0 && await ate(() => fora(B), 5000) >= 0, t2 + ' ms');
  await wait(2000); say('[janelas] os convidados continuam na partida', (await Promise.all(Gs.map(g => g.ev(`NET.role === 'guest' && !!G && G.mode === 'con'`)))).every(Boolean));
  erros([A, B, ...Gs]); await b.close(); await bH.close(); s.close(); srv.close();
}
const erros = L => { const e = L.flatMap(p => p.errs || []); if (e.length) say('sem erros de página', false, e.slice(0, 3).join(' | ')); };
(async () => {
  const js = jogo ? [jogo] : Object.keys(J);
  if (!modo || modo === 'gelo') for (const j of js) await gelo(j);
  if (!modo || modo === 'recarrega') for (const j of js) await recarrega(j);
  if (!modo || modo === 'sumiu') await sumiu();
  if (!modo || modo === 'janelas') await janelas();
  console.log(fails.length ? `com problema: ${JSON.stringify(fails)}` : 'tudo certo'); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.log('FALHOU', e.message); process.exit(1); });
