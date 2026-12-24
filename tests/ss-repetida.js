// Super Senha: senha já marcada (acertada, pulada ou anulada) não volta na partida seguinte.
// Falha com VOLTOU (saiu de novo numa partida nova), FORA (foi marcada e não entrou no histórico), DEMAIS (entrou sem ter sido marcada: à mostra no fim,
// não alcançada na Rajada, da mesa, ou com a opção desligada), ANTIGA (faltando novas, não voltam primeiro as mais antigas), ACABOU (baralho pequeno demais),
// CONVIDADO (o celular dos outros não anota, ou anota errado) e LAB (o laboratório mexe no histórico).
// Uso: node tests/ss-repetida.js
const { launch, phone, room, wait } = require('./lib');
(async () => {
  const b = await launch(), bad = [], no = (k, x = '') => bad.push(k + ' ' + x);
  const H = await phone(b), abre = async () => { await room(H, 4); await H.ev(`(botThink = () => {}, startMode('senha'), 1)`); await H.ev(`ssBank().then(() => 1)`); await wait(400); };
  await abre(); const used = () => H.ev(`ssUsed().slice()`);
  const start = async cfg => { await H.ev(`(G.phase === 'setup' || act({t:'again'}), Object.assign(G.cfg, {room:'on', mode:'nt', fmt:'solo', src:['app', 'dic'], turns:1, endm:'turns', enc:false, rounds:false, norep:true, dev:'host', who:'self', skipMode:'free', skipTo:'out', lrHide:false, time:60, lrTime:60}, ${cfg}), act({t:'ssStart'}), 1)`); if (await H.ev(`G.phase`) !== 'prep') no('ERRO', 'não começou: ' + await H.ev('G.phase')); };
  // uma vez com o registro dado (o = acertou, s = pulou, f = anulada); devolve as marcadas e as que só apareceram
  const turn = async log => { await H.ev(`(ssGo(), G.tn.c0 = hostNow() - 9000, G.tn.t0 = hostNow() - 5000, G.tn.log = ${JSON.stringify(log)}, G.tn.lv++, 1)`); await wait(500);
    const r = await H.ev(`(() => { const tn = G.tn, v = ssView(tn, tn.log), m = new Set(v.done.map(x => x.i)), w = i => normT(tn.q[i].w); return {m: [...m].map(w), v: (tn.lr ? tn.q.map((_, i) => i) : v.Q.slice(0, 1)).filter(i => !m.has(i)).map(w)}; })()`);
    await H.ev(`(G.tn.st = 'end', G.tn.te = hostNow(), ssClose(), gPush(), 1)`); return r; };
  const end = () => H.ev(`(act({t:'ssEndNow'}), act({t:'again'}), 1)`);
  const confere = async (r, x) => { const u = new Set(await used()), f = r.m.filter(w => !u.has(w)), d = r.v.filter(w => u.has(w)); if (f.length) no('FORA', x + ': ' + f.join(', ')); if (d.length) no('DEMAIS', x + ': ' + d.join(', ')); };

  await H.ev(`(S.g.ssUsed = [], 1)`); const all = [];
  for (const [n, cfg, log] of [['Carta na Testa', `{mode:'nt'}`, 'osf'], ['sem marcar nada', `{mode:'nt'}`, ''], ['Rajada', `{mode:'lr'}`, 'os'], ['Rajada às cegas', `{mode:'lr', lrHide:true}`, 'os']]){
    await start(cfg); const r = await turn(log); all.push(...r.m); await confere(r, n); await end(); }
  // o dia seguinte: nenhuma das marcadas está no baralho novo, nem depois de recarregar a página
  await wait(500); await H.reload(); await wait(1300); await abre(); await confere({m: all, v: []}, 'depois de recarregar');
  await start(`{mode:'nt'}`); const back = await H.ev(`(() => { const a = new Set(${JSON.stringify(all)}); return SSD.deck.concat(G.tn.q).map(x => normT(x.w)).filter(w => a.has(w)); })()`); if (back.length) no('VOLTOU', back.join(', ')); await end();
  const seen = new Set(all); for (let i = 0; i < 10; i++){ await start(`{mode:'${i % 2 ? 'lr' : 'nt'}'}`); for (const w of (await turn('ossoof'.slice(0, 1 + i % 6))).m){ if (seen.has(w)) no('VOLTOU', 'partida ' + i + ': ' + w); seen.add(w); } await end(); }
  // opção desligada e senha da mesa não entram
  let n = (await used()).length; await start(`{norep:false}`); await turn('oo'); if ((await used()).length !== n) no('DEMAIS', 'opção desligada'); await end();
  await start(`{mode:'nt'}`); await H.ev(`(G.tn.q[0].s = 'bag', 1)`); const r = await turn('o'); await confere({m: [], v: r.m}, 'senha da mesa'); await end();
  // só 10 novas: elas saem primeiro, depois as mais antigas; as mais recentes ficam para o fim
  const old = await H.ev(`(() => { const K = {cats:[6], diff:[1, 2], tipo:['s']}, F = ssBankFit(Object.assign({}, G.cfg, K)).map(x => normT(x.w)); S.g.ssUsed = F.slice(10); Object.assign(G.cfg, K, {norep:true}); const d = ssBuildDeck().map(x => normT(x.w)), n = new Set(F.slice(0, 10)), a = new Set(F.slice(10, 70)); return {f: F.length, d: d.length, u: new Set(d).size, novas: d.slice(0, 10).every(w => n.has(w)), antigas: d.slice(10, 70).every(w => a.has(w))}; })()`);
  console.log('poucas novas', JSON.stringify(old)); if (!old.novas || !old.antigas || old.f < 80) no('ANTIGA', JSON.stringify(old)); if (old.d !== Math.min(600, old.f) || old.u !== old.d) no('ACABOU', JSON.stringify(old));
  // convidado: anota o que foi marcado, porque amanhã o anfitrião pode ser ele
  const g = await H.ev(`(() => { const r = NET.role, h = G.hist; S.g.ssUsed = []; G.hist = [{cards:[{w:'Caixinha de música', r:'s'}, {w:'Rádio', r:'o'}, {w:'Disco', r:'m'}, {w:'Tio do pavê', s:'bag', r:'o'}]}]; NET.role = 'guest'; if (typeof ssNoteGuest !== 'undefined'){ ssNoteGuest(); ssNoteGuest(); G.hist.push({cards:[{w:'Girassol', r:'f'}]}); ssNoteGuest(); } const u = ssUsed().slice(); NET.role = r; G.hist = h; return u; })()`);
  if (g.join() !== 'caixinha de musica,radio,girassol') no('CONVIDADO', g.join());
  const l = await H.ev(`(() => { const a = [MV.labOn, MV.labG]; MV.labOn = true; MV.labG = G.gid; typeof ssNote === 'undefined' || ssNote(['Girafa']); [MV.labOn, MV.labG] = a; return ssUsed().includes('girafa'); })()`); if (l) no('LAB');
  H.errs.forEach(e => no('ERRO', e)); bad.forEach(x => console.log(x)); console.log(bad.length ? 'FALHOU' : 'ok'); await b.close(); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.log('QUEBROU', e.stack); process.exit(1); });
