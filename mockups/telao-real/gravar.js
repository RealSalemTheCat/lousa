// Mockup do Telão sobre o app de verdade: grava as mensagens de partidas de mentira, uma cena por vez (node gravar.js 5), e o montar.py junta as duas
// versões do app (python3 montar.py <pasta da main>) em tests/out/demo, com a página que troca entre hoje e nova.
const { launch, hostTv, wait } = require('../../tests/lib'), fs = require('fs');
const NM = ['Ana', 'Beto Carvalho', 'Caju', 'Duda', 'Enzo Gabriel', 'Fafá', 'Gui', 'Heloísa', 'Iago', 'Juju', 'Kiko', 'Lara', 'Bernadete Luz'];
(async () => {
  const n = +process.argv[2], cheia = n > 8, b = await launch(), cenas = {};
  const { H, end } = await hostTv(b, { n: 0, w: 1366, h: 768 }); await end();
  const ev = x => H.ev(`((() => { ${x} })(), 1)`), pull = () => H.ev(`(() => { const q = window.__q; window.__q = []; return [Date.now(), q]; })()`);
  // cena: estado inteiro no começo, depois os passos [ms, código] no instante marcado
  const cena = async (k, dur, passos) => { await ev(`window.__q = []; pushRoster(); hostMsg(NET.peers.get('tvp'), {k:'tvsync'}); pushRoster()`); const m = [], s = Date.now(); let t0 = 0; passos = passos.slice();
    while (Date.now() - s < dur){ if (passos.length && Date.now() - s >= passos[0][0]) await ev(passos.shift()[1]); const [t, q] = await pull(); if (!t0) t0 = t; q.forEach(x => m.push([t - t0, JSON.parse(x)])); await wait(40); }
    cenas[k] = { t0, dur, m }; console.log(n, k, m.length); };
  await ev(`P().name = 'Maria Eduarda'; BOT_NAMES.splice(0, BOT_NAMES.length, ...${JSON.stringify(NM)}); pushRoster()`); for (let i = 1; i < n - 1; i++){ await ev('simAddBot()'); } await wait(1500);
  await cena('espera', 9000, [[2500, 'simAddBot()']]);
  await ev(`startMode('stop')`); await wait(300); await ev(`G.cfg.time = 60; G.cfg.ncat = ${cheia ? 15 : 8}; gPush()`);
  await cena('regras', 9000, []); await wait(1500);
  if (cheia) await ev(`G.xc = G.xc || []; 0`);
  await cena('sorteio', 9000, [[700, `act({t:'start'}); ${cheia ? `G.final = ['Nome', 'Animal', 'Cidade, estado ou país', 'Fruta, verdura ou legume', 'Objeto', 'Cor', 'Marca', 'Profissão', 'Filme, série ou desenho', 'Parte do corpo', 'Comida', 'Cantor, cantora ou banda', 'Meu chefe é', 'Time ou esporte', 'Coisa que tem na praia'];` : ''} G.round = 2; gPlayers().forEach((r, i) => G.totals[r.id] = [45, 40, 65, 30, 20, 55][i % 6]); gPush()`]]);
  await cena('escrita', 34000, [[600, `act({t:'go'})`], [29000, `stopNow(gPlayers()[2].id)`]]); await wait(3500);
  await ev(`if (G.phase !== 'review') 0`);
  await cena('correcao', 9000, [[600, `G.cfg.review = 'cat'; G.phase = 'review'; G.ci = 0; gPush()`], [5000, `act({t:'ci', d:1})`]]);
  await cena('placar', 9000, [[700, `G.ci = G.final.length - 1; act({t:'ci', d:1})`]]);
  await ev('endMode()'); await wait(500); await ev(`startMode('fluxo')`); await wait(500);
  await cena('fluxo', 12000, [[600, `act({t:'start'})`]]);
  await cena('galeria', 13000, [[600, 'revealAll()']]);
  await ev('endMode()'); await wait(500); await ev(`startMode('con')`); await wait(500);
  await cena('junta', 9000, [[600, `act({t:'start'})`]]);
  await cena('juntaescrita', 12000, [[600, `act({t:'go'})`]]);
  await ev('endMode()'); await wait(500); await ev(`startMode('rabisco')`); await wait(500); await ev(`act({t:'cfg', k:'dt', v:60}); act({t:'start'})`); await wait(2500);
  await cena('rabisco', 11000, [[600, `act({t:'dealOk', w:'Tartaruga'}); G.order.forEach(id => rsAct(id, {t:'dealOk', w:'Tartaruga'}, false))`]]);
  await ev('endMode()'); await wait(500);
  fs.writeFileSync(`${__dirname}/../../tests/out/jogo-${n}.json`, JSON.stringify({ sala: { k: 'sala', code: '4821', name: 'Maria Eduarda' }, cenas })); await b.close(); process.exit(0);
})().catch(e => { console.log(e); process.exit(1); });
