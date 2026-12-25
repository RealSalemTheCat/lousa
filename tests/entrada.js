// Quem entra na sala ou se perde na lousa chega ao jogo: a janela da Sala sai da frente quando o anfitrião puxa um jogo, quem entra com
// partida rolando vai direto para ela, e o cartão "voltar ao jogo" (vj-) cabe em todos os jogos.
// node tests/entrada.js [rede|cartao]   (FOTOS=1 grava quadros)
// Falha com JANELA, DIRETO, CARTAO, VOLTA, PRONTO, MOSTRA, QUEDA, CORTA, COBRE, TOQUE e ERRO
const { launch, phone, wait } = require('./lib'), { pair } = require('./netlib');
const bad = [], no = (k, t) => { bad.push(k); console.log(k, t); }, F = process.env.FOTOS, so = process.argv[2];
const HOSTG = `{open:true, peerId:'h', send: o => window.__toHost(JSON.stringify(o)), close(){}}`;
const until = async (P, x, ms = 4000) => { for (const t = Date.now(); Date.now() - t < ms; await wait(60)) if (await P.ev(x)) return true; return false; };

async function rede(b){
  const { H, Gp, W } = await pair(b, { bots: 1 });
  const enter = async () => { await Gp.ev(`(closeSheet(), NET.role = null, G = null, renderMode(), window.__w = [], clearInterval(window.__wi), window.__wi = setInterval(() => window.__w.push(win || ''), 30), guestIn('9999', ${HOSTG}, 'Anfitrião'), 1)`); };
  // sala sem jogo: a janela da Sala abre
  await enter(); if (!await until(Gp, `win === 'room'`)) no('JANELA', 'não abriu ao entrar numa sala sem jogo');
  await wait(500); if (F) await Gp.screenshot({ path: 'tests/out/ent-1-sala.png' });
  // o anfitrião puxa um jogo: ela sai sozinha, e o jogo está por baixo
  await H.ev(`startMode('con')`);
  if (F) for (let i = 0; i < 6; i++){ await wait(40); await Gp.screenshot({ path: `tests/out/ent-2-sai${i}.png` }); }
  if (!await until(Gp, `!win && modeOpen() && !modeEl.hidden`)) no('JANELA', 'continuou aberta com o jogo começando');
  // reaberta na preparação: sai de novo quando a partida começa de verdade, e no meio da partida fica como a pessoa deixou
  await Gp.ev(`openSheet('room','sala')`); await wait(300); await H.ev(`gPush()`); await wait(700); if (!await Gp.ev(`win === 'room'`)) no('JANELA', 'fechou à toa na preparação');
  await H.ev(`act({t:'start'})`); if (!await until(Gp, `!win`)) no('JANELA', 'não saiu no começo da partida');
  await wait(400); await Gp.ev(`openSheet('room','placar')`); await wait(300); await H.ev(`gPush()`); await wait(700); if (!await Gp.ev(`win === 'room'`)) no('JANELA', 'fechou no meio da partida');
  await Gp.ev(`closeSheet()`);
  // entra com a partida rolando: nunca vê a janela da Sala
  await enter(); await wait(3200); const w = await Gp.ev(`window.__w.includes('room')`); if (w || !await Gp.ev(`modeOpen()`)) no('DIRETO', w ? 'a janela da Sala apareceu' : 'não foi para o jogo');
  // saiu sem querer: cartão, e o toque volta
  await Gp.ev(`(modeMin = true, renderMode(), 1)`); await wait(700); if (!await Gp.ev(`!pill.hidden && pill.classList.contains('vj')`)) no('CARTAO', 'não apareceu na lousa');
  await Gp.ev(`(NET.myReady = true, renderMode(), 1)`); if (!await Gp.ev(`!pill.hidden && rbar.hidden`)) no('PRONTO', 'quem deu Pronto na lousa ficou sem o cartão'); await Gp.ev(`(NET.myReady = false, renderMode(), 1)`);
  await Gp.mouse.click(200, 300); await wait(500); if (!await Gp.ev(`pill.classList.contains('vj-sm')`)) no('CARTAO', 'não encolheu com a pessoa usando a lousa');
  await Gp.ev(`(txt.blur(), 1)`); await wait(300); await Gp.click('.vj'); await wait(500); if (!await Gp.ev(`modeOpen() && pill.hidden`)) no('VOLTA', 'o toque não voltou ao jogo');
  // mostrando a lousa em tela cheia quando o jogo é puxado
  await H.ev(`endMode()`); await wait(500); await Gp.ev(`(P().text = 'oi', txt.textContent = 'oi', render(), present(), 1)`); await wait(1500);
  if (!await Gp.ev('presenting')) no('MOSTRA', 'o teste não entrou em tela cheia');
  await H.ev(`startMode('impostor')`); if (!await until(Gp, `!presenting && modeOpen()`)) no('MOSTRA', 'ficou preso na tela cheia');
  // página recarregada no meio da partida: o cartão diz que está voltando
  const g = await Gp.ev(`JSON.parse(localStorage.getItem(SESS)).g`); if (g !== 'impostor') no('QUEDA', 'a sessão não guardou o jogo: ' + g);
  await Gp.ev(`(NET.role = null, G = null, NV.resume = {code:'9999', base: Date.now(), until: Date.now() + 6e5, g:'impostor'}, renderMode(), 1)`); await wait(700);
  if (!await Gp.ev(`VJ.st === 'wait' && !pill.hidden`)) no('QUEDA', 'nada na tela enquanto volta'); if (await Gp.ev(`pill.classList.contains('vj-sm')`)) no('QUEDA', 'voltando, o cartão fica grande, com a explicação'); if (F) await Gp.screenshot({ path: 'tests/out/ent-3-volta.png' });
  await Gp.ev(`(guestIn('9999', ${HOSTG}, 'Anfitrião'), 1)`); if (!await until(Gp, `modeOpen() && pill.hidden && !win`)) no('QUEDA', 'não voltou para o jogo');
  // sem partida na volta: o cartão sai
  await H.ev(`endMode()`); await wait(300); await Gp.ev(`(NET.role = null, G = null, NV.resume = {code:'9999', base: Date.now(), until: Date.now() + 6e5, g:'impostor'}, renderMode(), guestIn('9999', ${HOSTG}, 'Anfitrião'), 1)`);
  if (!await until(Gp, `!VJ.st && pill.hidden && !win`)) no('QUEDA', 'o cartão ficou na tela sem partida');
  await Gp.ev(`(NET.role = null, NV.resume = {code:'9999', base: Date.now(), until: Date.now() + 6e5, g:'con'}, renderMode(), 1)`); await wait(600); await Gp.click('.vj-go'); await wait(400); if (!await Gp.ev(`!NV.resume && !VJ.st && pill.hidden`)) no('QUEDA', 'Cancelar não cancelou');
  [...H.errs, ...Gp.errs].forEach(e => no('ERRO', e));
}

async function cartao(b, cel, scheme){
  const [w, h] = cel.split('x').map(Number), H = await phone(b, { scheme, ctx: { viewport: { width: w, height: h } } });
  await H.ev('simStart(4)'); await wait(2200);
  for (const m of ['stop', 'fluxo', 'con', 'rabisco', 'senha', 'impostor', 'cara']){
    await H.ev(`startMode('${m}')`); await wait(150);
    // rodada comprida, para o texto maior
    await H.ev(`(window.__gw = window.__gw || gcWhere, G.phase = 'setup', gcWhere = () => 'Rodada 12 de 15', modeMin = true, VJ.st = '', renderMode(), 1)`).catch(() => 0); await wait(750);
    for (const sm of [0, 1]){
      if (sm){ await H.ev('vjSize(true)'); await wait(450); }
      const r = await H.evaluate(() => { const q = s => document.querySelector('.vj' + s), R = e => e.getBoundingClientRect(), c = R(q('')), g = R(q('-go')), t = [q('-n'), q('-s')].filter(e => e.offsetWidth).map(e => { const x = document.createRange(); x.selectNodeContents(e); return R(x); });
        const art = [...document.querySelectorAll('.vj .gc-a > *')].map(R).filter(x => x.width), dock = R(document.querySelector('.dock')), o = [];
        if (c.left < 8 || c.right > innerWidth - 8 || c.bottom > dock.top - 8) o.push('CORTA cartão fora do lugar ' + [c.left, c.right, c.bottom, dock.top].map(Math.round));
        for (const x of t){ if (x.right > g.left - 7) o.push('COBRE texto e botão ' + Math.round(g.left - x.right)); if (x.top < c.top + 5 || x.bottom > c.bottom - 5) o.push('CORTA texto'); for (const a of art) if (a.right > x.left - 5) o.push('COBRE arte e texto ' + Math.round(x.left - a.right)); }
        for (const a of art) if (a.left < c.left + 3 || a.top < c.top || a.bottom > c.bottom) o.push('CORTA arte ' + [a.left - c.left, a.top - c.top, c.bottom - a.bottom].map(Math.round)); return [...new Set(o)]; });
      r.forEach(x => no(x.split(' ')[0], `${cel} ${m} ${sm ? 'pequeno' : 'grande'}: ${x}`));
      // o cartão não pode fugir do dedo enquanto é apertado
      const m0 = await H.ev(`(r => r.left + r.width / 2)(pill.getBoundingClientRect())`); await H.mouse.move(w / 2, h - 90 - (sm ? 23 : 38)); await H.mouse.down(); await wait(260);
      const m1 = await H.ev(`(r => r.left + r.width / 2)(pill.getBoundingClientRect())`); await H.mouse.move(5, 200); await H.mouse.up(); if (Math.abs(m1 - m0) > 2) no('TOQUE', `${cel} ${m}: o cartão andou ${Math.round(m1 - m0)} px ao ser apertado`);
      if (F) await H.screenshot({ path: `tests/out/ent-${w}-${m}${sm ? '-sm' : ''}.png`, clip: { x: 0, y: h - 250, width: w, height: 250 } });
    }
  }
  H.errs.forEach(e => no('ERRO', e));
}
(async () => {
  const b = await launch(), L = [];
  if (so !== 'cartao') L.push(rede(b));
  if (so !== 'rede') L.push(cartao(b, '412x839', 'dark'), cartao(b, '320x568', 'light'), cartao(b, '360x740', 'light'));
  await Promise.all(L.map(p => p.catch(e => no('ERRO', e.stack))));
  console.log(bad.length ? 'FALHOU ' + [...new Set(bad)].join(' ') : 'entrada ok'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
