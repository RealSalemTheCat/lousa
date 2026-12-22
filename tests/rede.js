// Bateria de rede: celulares de verdade (abas) com servidores de mentira e ligação direta real entre as abas.
// Uso: node tests/rede.js [cenário]. Cenários: teste, direta, convidado
const { servidores, launchRede, celular, ate } = require('./servidores');
const { OUT } = require('./lib'), path = require('path');
const only = process.argv[2], fails = [];
const say = (k, ok, v) => { console.log((ok ? 'ok      ' : 'FALHOU  ') + k.padEnd(62), v == null ? '' : v); if (!ok) fails.push(k); };
const dentro = (H, n) => H.ev(`[...NET.peers.values()].filter(p => p.card && p.open && !p.tv).length >= ${n}`);
const via = p => p.ev(`NET.role === 'guest' && NET.host ? (NET.host.relay ? 'ponte' : 'direto') : 'fora'`);
const log = (p, k) => p.ev(`NLOG.filter(l => l[1] === '${k}').length`);
const C = {
  // teste de rede dentro do app: tudo no ar, um servidor fora, nada no ar
  async teste(b){
    const s = await servidores({ relays: 3, brokers: 3 }), p = await celular(b, s, { nome: 'Ana' });
    const roda = async nome => { await p.ev(`(openNetTest(), 1)`); await ate(() => p.ev(`NT.t && !NT.on`), 20000); await p.screenshot({ path: path.join(OUT, `rede-${nome}.png`) }); return p.ev(`JSON.stringify({k: ntVerdict().k, r: ntOk(NT.rel).length, b: ntOk(NT.br).length, l: NT.loop.ok})`).then(JSON.parse); };
    await p.ev(`(S.g.scheme = 'light', save(), applyTheme(), 1)`);
    let v = await roda('tudo'); say('[teste] todos os servidores respondem', v.r === 3 && v.b === 3 && v.l, JSON.stringify(v));
    s.brokers[0].cai(); s.relays[0].cai(); await p.ev(`(S.g.scheme = 'dark', save(), applyTheme(), 1)`);
    v = await roda('parte'); say('[teste] acusa um servidor fora de cada tipo', v.r === 2 && v.b === 2, JSON.stringify(v));
    s.relays.forEach(r => r.cai()); v = await roda('sem-encontro'); say('[teste] sem encontro: só pela ponte', v.k === 'bridge-only', v.k);
    s.brokers.forEach(r => r.cai()); v = await roda('nada'); say('[teste] nada no ar: rede bloqueia', v.k === 'none', v.k);
    const t = await p.ev(`netLogTxt()`); say('[teste] texto copiado sem endereço IP', !/\d+\.\d+\.\d+\.\d+(?!:\d)/.test(t.split('\n').slice(1).join('\n').replace(/127\.0\.0\.1:\d+/g, '')), t.split('\n').length + ' linhas');
    s.close(); return [p];
  },
  // ligação direta real; a lista da Sala diz por onde cada um está
  async direta(b){
    const s = await servidores(), H = await celular(b, s, { nome: 'Ana' }), G1 = await celular(b, s, { nome: 'Beto' }), G2 = await celular(b, s, { nome: 'Caju', semDireta: true });
    await H.ev(`(createRoomOnline(), 1)`); await H.waitForTimeout(800); const code = await H.ev('NET.code');
    await G1.ev(`(joinRoomOnline('${code}'), 1)`); const ms = await ate(() => dentro(H, 1), 15000);
    say('[direta] convidado entra', ms >= 0, ms + ' ms · ' + await via(G1));
    await G2.ev(`(joinRoomOnline('${code}'), 1)`); const m2 = await ate(() => dentro(H, 2), 20000);
    say('[direta] quem não fecha a direta entra pela ponte', m2 >= 0 && await via(G2) === 'ponte', m2 + ' ms');
    await H.ev(`(nvClose(), openSheet('room', 'sala'), 1)`); await H.waitForTimeout(700);
    const way = await H.evaluate(() => [...document.querySelectorAll('.pway')].map(e => e.textContent).sort().join(','));
    say('[direta] a Sala do anfitrião mostra o caminho de cada um', way === 'direto,pela ponte', way);
    await H.screenshot({ path: path.join(OUT, 'rede-sala.png') });
    s.close(); return [H, G1, G2];
  },
  // o segundo convidado fecha com o primeiro, mas não com o anfitrião (o caso relatado): não pode esperar por quem não manda na sala
  async convidado(b){
    const s = await servidores(), [H, G1, G2] = await Promise.all([['Ana'], ['Beto'], ['Caju']].map(([nome]) => celular(b, s, { nome })));
    await H.ev(`(createRoomOnline(), 1)`); await H.waitForTimeout(800); const code = await H.ev('NET.code');
    await G1.ev(`(joinRoomOnline('${code}'), 1)`); await ate(() => dentro(H, 1), 15000);
    await H.ev(`(window.__nd = true, 1)`);
    await G2.ev(`(joinRoomOnline('${code}'), 1)`); const ms = await ate(() => dentro(H, 2), 20000);
    say('[convidado] entra sem ficar preso a outro convidado', ms >= 0 && ms < 4000 && await log(G2, 'g-nothost') === 1, `${ms} ms · ${await via(G2)}`);
    s.close(); return [H, G1, G2];
  },
};
(async () => {
  const b = await launchRede(); let errs = [];
  for (const k of Object.keys(C)) if (!only || only === k){
    const ps = await C[k](b).catch(e => { say(`[${k}]`, false, e.message); return []; });
    for (const p of ps){ errs.push(...p.errs); if (process.env.LOG) console.log(await p.ev(`JSON.stringify(NLOG.slice(-30))`).catch(() => '')); await p.context().close(); }
  }
  console.log(fails.length ? `FALHOU: ${fails.length}` : 'tudo ok', 'errs', JSON.stringify(errs));
  await b.close(); process.exit(fails.length || errs.length ? 1 : 0);
})();
