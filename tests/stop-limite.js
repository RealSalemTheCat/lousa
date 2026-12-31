// Limites opcionais da Adedonha: por rodadas, por pontos ou o que vier antes, no celular do anfitrião e no Telão.
// Uso: node tests/stop-limite.js   (N=5 mesa, SCH=light, CEL=360x640, TV=1280x720, FOTOS=1 grava lim-*.png)
// Falha com: FABRICA (partida nova com limite), RODADA (a última não veio na rodada certa), META (chegou à meta e nada mudou, ou mudou antes),
// CHAVE (o anfitrião não consegue mudar a próxima), AVISO (a mesa não foi avisada), TITULO (texto da rodada errado), UMA (partida de uma rodada só) e ERRO.
const { launch, phone, wait, URL } = require('./lib');
const N = +process.env.N || 5, SCH = process.env.SCH || 'dark', FOTOS = !!process.env.FOTOS, [TW, TH] = (process.env.TV || '1280x720').split('x').map(Number);
(async () => {
  const b = await launch(), H = await phone(b, {scheme: SCH}), bad = [], no = (k, m) => { bad.push(k); console.log('  ' + k, m); };
  const T = await (await b.newContext({viewport:{width:TW, height:TH}})).newPage(); T.on('pageerror', e => H.errs.push('TV ' + e.message)); T.ev = x => T.evaluate(x => window.__ev(x), x);
  const shot = async (n, p = H) => { if (FOTOS) await p.screenshot({path: require('path').join(__dirname, 'out', `lim-${n}-${SCH}.png`)}); };
  await T.goto(URL + '#telao'); await wait(1200);
  await H.ev(`(simStart(${N}), 1)`); await wait(400); await H.ev('(simTick = () => {}, botThink = () => {}, 1)').catch(() => {});
  await H.ev(`(window.__q = [], NET.peers.set('tvp', {open:true, st:'idle', card:null, close(){}, send(o){ window.__q.push(JSON.stringify(o)); }}), hostMsg(NET.peers.get('tvp'), {k:'hello', p:{id:'tvX', name:'Telão', tv:true}}), 1)`);
  await T.ev(`(TV.pair && (() => { const P = TV.pair; TV.pair = null; if (TVC.R) TVC.R.unsub('p/' + P.code); })(), NET.role = 'guest', NET.host = {open:true, send(){}}, NET.code = '4821', 1)`);
  let pump = 1; const fio = (async () => { while (pump){ try{ const q = await H.ev(`(() => { const q = window.__q; window.__q = []; const t = NET.peers.get('tvp'); if (t){ t.seen = Date.now(); t.open = true; } return q; })()`); if (q.length) await T.ev(`(${JSON.stringify(q)}.forEach(m => guestMsg(JSON.parse(m))), 1)`); }catch(_){} await wait(60); } })();
  const comeca = async c => { await H.ev(`(startMode('stop'), Object.assign(G.cfg, ${JSON.stringify(c)}), act({t:'start'}), 1)`); await wait(200);
    await H.waitForFunction(() => !document.querySelector('.cj-gh'), null, {timeout:6000}); };   // a preparação fica numa cópia parada até a passagem sair: antes disso a partida está escondida
  // uma rodada: cada um escreve palavras que só ele deu; quem = quantas categorias a primeira pessoa acerta
  const joga = async quem => { await H.ev(`(act({t:'go'}), gPlayers().forEach((p, i) => { G.ans[p.id] = {}; for (let c = 0; c < (i ? 1 : ${quem}); c++) G.ans[p.id][c] = G.letter + 'xy'.repeat(i + 1) + G.round + 'abcdef'[c]; }), G.phase = 'summary', gPush(), 1)`); await wait(350); };
  const tit = (p = H) => p.evaluate(() => (document.querySelector('.tv-top') || document.querySelector('.mode .mh, .mode header, .mode')).innerText.replace(/\s+/g, ' '));
  const nx = () => H.ev('JSON.stringify([stNext().on, stNext().why, !!G.last])').then(JSON.parse), segue = async () => { await H.ev('(MV, 1)'); await H.click('.mf .nbtn.pri'); await wait(300); };

  await H.ev(`(delete (S.g.modes || {}).stop, 1)`); await comeca({}); if (await H.ev('G.cfg.endm') !== 'free') no('FABRICA', '');
  for (let r = 0; r < 7; r++){ await joga(6); if ((await nx())[0]) no('FABRICA', 'última na rodada ' + (r + 1)); await segue(); }
  if (/ de \d/.test(await tit())) no('TITULO', 'sem limite, mas mostra total');

  await comeca({endm:'rounds', rounds:3}); if (!/rodada 1 de 3/i.test(await tit())) no('TITULO', await tit()); await shot('sorteio');
  await joga(2); if ((await nx())[0]) no('RODADA', 'cedo'); await shot('placar1'); await segue();
  await joga(2); let x = await nx(); if (!x[0]) no('RODADA', 'a 3ª de 3 não é a última'); await wait(1500); await shot('placar2'); await shot('placar2-tv', T); await H.evaluate(() => { const m = document.querySelector('.mode .mb'); m.scrollTop = m.scrollHeight; }); await shot('chave');
  // o anfitrião desliga (mais uma antes) e liga de novo
  await H.click('[data-m="nextlast"]'); await wait(250); if ((await nx())[0]) no('CHAVE', 'não desliga'); await H.click('[data-m="nextlast"]'); await wait(250); if (!(await nx())[0]) no('CHAVE', 'não liga');
  await segue(); const a = await Promise.all([H, T].map(p => p.waitForSelector('.pf-lr', {timeout:3000}).catch(() => null))); if (!a[0] || !a[1]) no('AVISO', a.map(Boolean).join());
  await wait(3400); if (!/última rodada/i.test(await tit())) no('TITULO', 'última: ' + await tit()); await joga(2); if (!await H.ev('gSealed()')) no('RODADA', 'não lacrou'); if (!/final/.test(await H.textContent('.mf .nbtn.pri'))) no('RODADA', 'sem Ir para a final');

  await comeca({endm:'rounds', rounds:2}); await joga(2); await H.click('[data-m="nextlast"]'); await wait(200); await segue(); await joga(2);
  if (await H.ev('!!G.last')) no('CHAVE', 'desligada, mas foi a última'); if (!(await nx())[0]) no('CHAVE', 'passou do limite e não volta a ligar'); 

  await comeca({endm:'goal', goal:100}); await joga(4); if ((await nx())[0]) no('META', 'com 40'); await segue(); await joga(5); if ((await nx())[0]) no('META', 'com 90'); await shot('meta-antes');
  await H.ev(`(act({t:'radj', id: gPlayers()[0].id, d: 10}), 1)`); await wait(300); x = await nx(); if (!x[0] || !/meta de 100/.test(x[1])) no('META', 'o ajuste que chega à meta não conta: ' + x); await wait(1500); if (await H.textContent('.stab .st') !== '100') no('META', 'ponto ajustado durante a contagem ficou velho na tela'); await shot('meta'); await shot('meta-tv', T);
  await H.ev(`(act({t:'radj', id: gPlayers()[0].id, d: -5}), 1)`); await wait(200); if ((await nx())[0]) no('META', 'o ajuste que tira da meta não volta'); await H.ev(`(act({t:'radj', id: gPlayers()[0].id, d: 5}), 1)`); await segue(); if (!await H.ev('G.last')) no('META', 'a próxima não é a última');

  await comeca({endm:'both', goal:100, rounds:2}); await joga(1); if (!/2 rodadas/.test((await nx())[1])) no('RODADA', 'o que vier antes, por rodadas'); await comeca({endm:'both', goal:50, rounds:9}); await joga(6); if (!/meta/.test((await nx())[1])) no('META', 'o que vier antes, por pontos');
  await comeca({endm:'rounds', rounds:1}); if (await H.$('.pf-lr')) no('UMA', 'avisou'); await joga(2); if (await H.ev('gSealed()') || !/final/.test(await H.textContent('.mf .nbtn.pri'))) no('UMA', 'lacrou ou não oferece a final');

  // a regra na tela, com cada escolha
  await H.ev(`(startMode('stop'), MV.tab = 'rules', renderMode(), 1)`); await wait(300);
  for (const v of ['free', 'rounds', 'goal', 'both']){ const s = await H.$(`[data-seg="mendm"] [data-v="${v}"]`); await s.scrollIntoViewIfNeeded(); await s.click(); await wait(500); if (await H.ev('G.cfg.endm') !== v) no('CHAVE', 'a escolha ' + v + ' não pegou'); await H.evaluate(() => document.querySelector('[data-seg="mendm"]').scrollIntoView({block:'center'})); await wait(200); await shot('regra-' + v); }
  await wait(900); await shot('regra-tv', T);
  pump = 0; await fio; H.errs.forEach(e => no('ERRO', e)); console.log(bad.length ? 'FALHOU ' + bad.length : 'ok'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
