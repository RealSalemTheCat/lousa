// Juntar e mover respostas na conferência: Adedonha (votação) e Segue o Fluxo.
// Uso: node tests/juntar.js   Falha com VOTO (quem virou autor continua votando na própria resposta), PARADA (todos já votaram e a
// votação não anda) e PEIXE (mexer num grupo apaga o ajuste feito à mão em outra pessoa).
const { launch, phone, wait } = require('./lib');
(async () => {
  const b = await launch(), H = await phone(b), bad = [];
  await H.ev(`(S.g.dev = true, S.g.lab = {fx:'enc', p:5, n:2, ds:'card'}, save(), 1)`);
  const lab = async s => { await H.ev(`(labRun('${s}'), 1)`); await wait(300); while (await H.ev('labBusy')) await wait(50); await wait(300); };
  await lab('advote');
  // B vota contra A e depois as respostas são juntadas; os outros já tinham votado
  const k = await H.ev(`(() => { const A = G.seq[0].id, B = G.porder.find(x => x !== A && x !== myId()); G.ans[A][0] = 'Banana'; G.ans[B][0] = 'Bananna'; G.seq = voteSeq();
    G.marks[A + '|0'] = {bad:[B], ok: voteCand().filter(x => x !== A && x !== B), ov:null}; gameAct(myId(), {t:'link', k: pairKey(0, A, B), eq:true}); window.__b = B; return A + '|0'; })()`);
  await wait(400);
  if (await H.ev(`G.marks['${k}'].bad.includes(window.__b)`)) bad.push('VOTO');
  if (!await H.ev(`!!(G.vdone || {})['${k}']`)) bad.push('PARADA');
  await lab('flflow'); await wait(200);
  const r = await H.ev(`(() => { const fl = fluxoFlow(), q = G.groups[fl].ids[0], o = G.groups.findIndex((g, i) => i !== fl), m = G.groups[o].ids[0];
    G.fov = {[q]:3, [m]:2}; act({t:'merge', from:o, to:fl}); const a = Object.assign({}, G.fov); act({t:'move', id:m, to:'new'}); return [a[q] === 3 && !(m in a), G.fov[q] === 3]; })()`);
  if (r.includes(false)) bad.push('PEIXE ' + r);
  console.log('com problema:', JSON.stringify(bad)); console.log('errs', JSON.stringify(H.errs)); await b.close(); process.exit(bad.length || H.errs.length ? 1 : 0);
})();
