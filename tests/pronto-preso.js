// O Pronto da lousa livre (ou a trava do tempo) que sobrou não pode prender a lousa na vez de desenhar do Riscão e do Rabisco Sem Fio.
// Anfitrião e convidado de verdade, ligados por um fio falso. Uso: node tests/pronto-preso.js [traco|rabisco] (FOTOS=1 grava pp-*)
// Falha com ANTES, SOBROU, FERRAMENTA, REACOES, TRACO e REVELA.
const { pair, launch, wait } = require('./netlib'), M = process.argv[2] ? [process.argv[2]] : ['traco', 'rabisco']; let bad = 0; const errs = [];
const ok = (c, m) => { if (!c) bad++; console.log(c ? '  ok ' : 'FALHA', m); };
const olha = p => p.ev(`(() => { const v = s => { const e = document.querySelector(s); return !!(e && !e.hidden && !e.classList.contains('bye-on') && e.offsetWidth && getComputedStyle(e).opacity > .5); }; return {tool: v('.dpanel'), rx: v('#rbar'), lk: board.classList.contains('readylock') || !!lockMode, dr: rsDrawing() || tcDrawing(), n: P().strokes.length}; })()`);
async function risca(p){ const r = await p.ev(`(() => { const r = drawCv.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()`), s = await p.context().newCDPSession(p), t = (k, ...P) => s.send('Input.dispatchTouchEvent', { type: k, touchPoints: P.map(q => ({ x: q[0], y: q[1], id: 1 })) });
  const at = k => [r[0] + r[2] * (.3 + k * .04), r[1] + r[3] * (.4 + k * .03)]; await t('touchStart', at(0)); for (let k = 1; k < 9; k++) await t('touchMove', at(k)); await t('touchEnd'); await wait(500); }
// sobra: 'antes' = Pronto dado na lousa livre; 'meio' = o celular ainda acha que está Pronto com o jogo já rolando; 'trava' = fim de tempo que travou o quadro
async function caso(mode, sobra, b){
  const { H, Gp } = await pair(b, { bots: 2 }), nm = `${mode}/${sobra}`;
  await H.ev(`(window.__p = 0, window.__ra = revealAll, revealAll = () => { window.__p++; }, tcBotThink = () => {}, rsBotThink = () => {}, 1)`);
  if (sobra === 'antes'){ await Gp.ev('(setReady(true), 1)'); await wait(700); const q = await olha(Gp); ok(q.lk && q.rx && await H.ev('NET.roster.some(r => r.ready)'), `ANTES ${nm}: o Pronto trava a lousa livre`); }
  if (sobra === 'trava'){ await H.ev(`(setLock('all'), netBroadcast({k:'lock', w:'all'}), 1)`); await wait(300); }
  await H.ev(`(startMode('${mode}'), 1)`); await wait(3200);
  if (sobra !== 'meio') ok(!await Gp.ev('NET.myReady || !!lockMode') && !await H.ev('NET.myReady || !!lockMode || NET.roster.some(r => r.ready && !SIM.bots.some(b => b.card.id === r.id))'), `SOBROU ${nm}: jogo novo começa sem Pronto e sem trava`);
  else await Gp.ev(`(readyFrom = () => {}, NET.myReady = true, updateRoomUI(), 1)`);
  const id = await Gp.ev('myId()');
  if (mode === 'traco') await H.ev(`(act({t:'start'}), G.cfg.time = 170, G.cfg.tw = 'free', G.order = ['${id}'].concat(G.order.filter(x => x !== '${id}')), G.ti = -1, tcTurn(), gPush(), 1)`);
  else await H.ev(`(G.cfg.src = 'app', act({t:'start'}), 1)`);
  await wait(900);
  if (mode === 'traco') await H.ev(`(gameAct('${id}', {t:'tcPick', i: 1}), 1)`); else for (let i = 0; i < 20 && !(await Gp.ev('rsDrawing()')); i++){ await H.ev(`(G.phase === 'deal' && G.order.forEach(x => { G.deal && gameAct(x, {t:'dealOk'}); }), 1)`); await wait(300); }
  for (let i = 0; i < 20 && !(await olha(Gp)).dr; i++) await wait(300); await wait(1800);
  let q = await olha(Gp); if (process.env.FOTOS) await Gp.screenshot({ path: `tests/out/pp-${mode}-${sobra}.png` });
  ok(q.dr && q.tool && !q.lk, `FERRAMENTA ${nm}: à vista e lousa solta ${JSON.stringify(q)}`); ok(!q.rx, `REACOES ${nm}: a barra não cobre a folha`);
  await risca(Gp); q = await olha(Gp); ok(q.n > 0, `TRACO ${nm}: o dedo desenha (${q.n})`);
  if (sobra === 'meio'){ await H.ev(`(NET.myReady = true, NET.peers.forEach(p => p.ready = true), pushRoster(), checkAutoReveal(), 1)`); await wait(1000); ok(!await H.ev('window.__p'), `REVELA ${nm}: todos com Pronto não vira os celulares no meio do jogo`); }
  errs.push(...H.errs, ...Gp.errs); await H.context().close(); await Gp.context().close();
}
(async () => { const b = await launch(); await Promise.all(M.map(async m => { for (const s of ['antes', 'meio', 'trava']) await caso(m, s, b); }));
  console.log('errs', JSON.stringify([...new Set(errs)])); await b.close(); process.exit(bad || errs.length ? 1 : 0); })().catch(e => { console.log('FALHA', String(e).slice(0, 400)); process.exit(1); });
