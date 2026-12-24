// Super Senha: senha que já apareceu não volta na partida seguinte, tenha sido acertada ou não.
// Falha com VOLTOU (saiu de novo numa partida nova), FORA (apareceu na tela e não entrou no histórico), DESLIGADA (com a opção desligada nada é anotado),
// FECHOU (app fechado no meio da vez), ANTIGA (sem novas, não voltam primeiro as mais antigas), ACABOU (baralho pequeno demais), SACO (senha da mesa
// que também está no banco), CONVIDADO (o celular dos outros não anota) e LAB (o laboratório mexe no histórico).
// Uso: node tests/ss-repetida.js
const { launch, phone, room, wait } = require('./lib');
(async () => {
  const b = await launch(), bad = [], no = (k, x = '') => bad.push(k + ' ' + x);
  const H = await phone(b); await room(H, 4); await H.ev(`(botThink = () => {}, SIM.bots.forEach(b => { b.t && b.t.forEach && b.t.forEach(clearTimeout); }), 1)`);
  await H.ev(`(startMode('senha'), 1)`); await H.ev(`ssBank().then(() => 1)`); await wait(500);
  const used = () => H.ev(`ssUsed().slice()`);
  // uma partida: as vezes são jogadas com o registro dado (o = acertou, s = pulou, f = anulada); devolve o que ficou à mostra
  const start = async cfg => { await H.ev(`(G.phase === 'setup' || act({t:'again'}), Object.assign(G.cfg, {room:'on', mode:'nt', fmt:'solo', src:['app', 'dic'], turns:1, endm:'turns', enc:false, rounds:false, norep:true, dev:'host', who:'self', skipMode:'free', skipTo:'out', lrHide:false, time:60, lrTime:60}, ${cfg}), act({t:'ssStart'}), 1)`); if (await H.ev(`G.phase`) !== 'prep') no('ERRO', 'não começou: ' + await H.ev('G.phase')); };
  // conta o que aparece pelo próprio desenho da vez, não pelo histórico
  const turn = async (log, close = true) => { await H.ev(`(ssGo(), G.tn.c0 = hostNow() - 9000, G.tn.t0 = hostNow() - 5000, G.tn.log = ${JSON.stringify(log)}, G.tn.lv++, 1)`); await wait(600);
    const s = await H.ev(`(() => { const tn = G.tn, v = ssView(tn, tn.log); return (tn.lr && !G.cfg.lrHide ? tn.q.map((_, i) => i) : [...new Set(v.done.map(x => x.i).concat(v.Q.slice(0, 1)))]).map(i => normT(tn.q[i].w)); })()`);
    if (close) await H.ev(`(G.tn.st = 'end', G.tn.te = hostNow(), ssClose(), gPush(), 1)`); return s; };
  const end = () => H.ev(`(act({t:'ssEndNow'}), act({t:'again'}), 1)`);
  const falta = async (l, k, x) => { const u = new Set(await used()), f = l.filter(w => !u.has(w)); if (f.length) no(k, x + ': ' + f.join(', ')); };

  // Carta na Testa e Rajada: acertada, pulada, anulada, à mostra no fim e a lista inteira
  await H.ev(`(S.g.ssUsed = [], 1)`); const all = [];
  for (const [n, cfg, log] of [['Carta na Testa', `{mode:'nt'}`, 'osf'], ['Carta na Testa sem marcar nada', `{mode:'nt'}`, ''], ['Rajada', `{mode:'lr'}`, 'os'], ['Rajada às cegas', `{mode:'lr', lrHide:true}`, 'os']]){
    await start(cfg); const s = await turn(log); all.push(...s); await falta(s, 'FORA', n); await end(); }
  // o dia seguinte: nenhuma das que apareceram está no baralho novo, nem depois de recarregar a página
  await wait(500); await H.reload(); await wait(1300); await room(H, 4); await H.ev(`(botThink = () => {}, startMode('senha'), 1)`); await H.ev(`ssBank().then(() => 1)`); await wait(400); await falta(all, 'FORA', 'depois de recarregar');
  await start(`{mode:'nt'}`); const back = await H.ev(`(() => { const a = new Set(${JSON.stringify(all)}); return SSD.deck.concat(G.tn.q).map(x => normT(x.w)).filter(w => a.has(w)); })()`); if (back.length) no('VOLTOU', back.join(', ')); await end();
  // dez partidas seguidas sem nenhuma repetida
  const seen = new Set(all); for (let i = 0; i < 10; i++){ await start(`{mode:'${i % 2 ? 'lr' : 'nt'}'}`); for (const w of await turn('ossoof'.slice(0, 1 + i % 6))){ if (seen.has(w)) no('VOLTOU', 'partida ' + i + ': ' + w); seen.add(w); } await end(); }
  // com a opção desligada também anota, para valer quando ela for ligada
  await start(`{norep:false}`); await falta(await turn('oo'), 'DESLIGADA', ''); await end();
  // app fechado no meio da vez
  await start(`{mode:'nt'}`); const mid = await turn('os', false); await wait(700); const disk = await H.ev(`JSON.parse(localStorage.getItem(KEY)).g.ssUsed`); if (mid.some(w => !disk.includes(w))) no('FECHOU', mid.filter(w => !disk.includes(w)).join(', ')); await end();
  // senha da mesa que também existe no banco
  await start(`{mode:'nt'}`); await H.ev(`(G.tn.q[0].s = 'bag', 1)`); await falta(await turn('o'), 'SACO', ''); await end();
  // só 10 novas: elas saem primeiro, depois as mais antigas; as mais recentes ficam para o fim
  const old = await H.ev(`(() => { const K = {cats:[6], diff:[1, 2], tipo:['s']}, F = ssBankFit(Object.assign({}, G.cfg, K)).map(x => normT(x.w)); S.g.ssUsed = F.slice(10); Object.assign(G.cfg, K, {norep:true}); const d = ssBuildDeck().map(x => normT(x.w)), n = new Set(F.slice(0, 10)), a = new Set(F.slice(10, 70)); return {f: F.length, d: d.length, u: new Set(d).size, novas: d.slice(0, 10).every(w => n.has(w)), antigas: d.slice(10, 70).every(w => a.has(w))}; })()`);
  console.log('poucas novas', JSON.stringify(old)); if (!old.novas || !old.antigas || old.f < 80) no('ANTIGA', JSON.stringify(old)); if (old.d !== Math.min(600, old.f) || old.u !== old.d) no('ACABOU', JSON.stringify(old));
  // convidado: anota o que saiu nas vezes, porque amanhã o anfitrião pode ser ele
  const g = await H.ev(`(() => { const r = NET.role, h = G.hist, m = G.mode; S.g.ssUsed = []; G.hist = [{cards:[{w:'Caixinha de música', r:'m'}, {w:'Rádio', r:'o'}], sn:'Disco'}]; NET.role = 'guest'; if (typeof ssNoteGuest !== 'undefined'){ ssNoteGuest(); ssNoteGuest(); } const u = ssUsed().slice(); NET.role = r; G.hist = h; return u; })()`);
  if (g.join() !== 'caixinha de musica,radio,disco') no('CONVIDADO', g.join());
  // laboratório
  const l = await H.ev(`(() => { const a = [MV.labOn, MV.labG]; MV.labOn = true; MV.labG = G.gid; typeof ssNote === 'undefined' || ssNote(['Girafa']); [MV.labOn, MV.labG] = a; return ssUsed().includes('girafa'); })()`); if (l) no('LAB');
  H.errs.forEach(e => no('ERRO', e)); bad.forEach(x => console.log(x)); console.log(bad.length ? 'FALHOU' : 'ok'); await b.close(); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.log('QUEBROU', e.stack); process.exit(1); });
