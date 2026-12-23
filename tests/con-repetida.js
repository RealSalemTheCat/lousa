// Conexões: quando uma palavra conta como repetida, recusada ou só parecida, e quem decide.
// Falha com JUNTA (palavra que a mesa já juntou com a minha: pergunta, e nunca anula sozinha), EXATA, DUVIDA (escrita diferente anulada sem perguntar),
// OUTRO (a repetida de uma pessoa derruba a de outra), AVISO (texto ao escrever), PALAVRA (mesma palavra ou não) e CORTA (pergunta fora do palco).
// Uso: node tests/con-repetida.js   (CEL=320x568, SCH=light; quadros con-duvida*.png)
const { launch, phone, room, wait, done } = require('./lib');
(async () => {
  const b = await launch(), H = await phone(b, { scheme: process.env.SCH || 'dark' }), bad = [];
  const ok = (k, v, d) => { console.log(v ? 'ok  ' : 'FALHA', k, v ? '' : d); if (!v) bad.push(k); };
  await room(H, 4);
  await H.ev(`(startMode('con'), 1)`); await wait(400);
  await H.ev(`(act({t:'cfg',k:'rev',v:'tap'}), act({t:'cfg',k:'rep',v:'once'}), act({t:'cfg',k:'rounds',v:2}), act({t:'start'}), 1)`); await wait(300);
  await H.ev(`(botThink = () => {}, 1)`);
  // monta um par: respostas na ordem da mesa, sem esperar o sorteio
  const par = (pi, resp) => H.ev(`(() => { hostClear(cxT); const o = gAll(), r = ${JSON.stringify(resp)}; G.phase = 'reveal'; G.order = o.slice(); G.tick = G.tick || 0; G.gseq = G.gseq || 0; G.curN = G.curN || 0; G.pi = ${pi};
    o.forEach((id, i) => { (G.ans[id] = G.ans[id] || Array(10).fill(''))[${pi}] = r[i] || ''; }); cxStartPair(); G.ord = o.filter((id, i) => r[i]); gPush(); })()`);
  // vira a próxima carta e devolve no que deu
  const vira = async () => { await H.ev(`(cxReveal(), 1)`); await wait(1150); return H.ev(`G.cur && (G.cur.st + (G.cur.why ? ':' + G.cur.why : ''))`); };
  const voto = async v => { await H.ev(`(cxDecide(${v}), 1)`); await wait(2300); }, espera = () => wait(2300), fecha = () => H.ev(`(cxClosePair(), gPush(), 1)`);
  const corta = async n => { await wait(450); const r = await H.ev(`(() => { const a = document.querySelector('#cxStage').getBoundingClientRect(), t = [...document.querySelectorAll('.cxask-q,.cxask-s')].map(e => e.getBoundingClientRect()), c = document.querySelector('#cxFc').getBoundingClientRect();
    const bt = [...document.querySelectorAll('#cxFoot button')].filter(e => e.scrollWidth > e.clientWidth + 1).length;
    return t.length === 2 && !bt && t.every(x => x.left >= a.left && x.right <= a.right && x.bottom <= a.bottom && x.top >= c.bottom - 1) ? '' : JSON.stringify([a.bottom, c.bottom, bt, t.map(x => [x.left, x.top, x.right, x.bottom])]); })()`); await H.shot(n); ok('CORTA ' + n, !r, r); };

  // o caso relatado: "correr" e "corrida" juntadas pelo anfitrião; depois quem escreveu "correr" escreve "corrida"
  await par(0, ['Correr', 'Corrida']); await vira(); await voto(true); await vira();
  await H.ev(`(act({t:'join', gi:0}), 1)`); await wait(4300); await fecha();
  await par(1, ['Corrida', 'Correr']);
  let r = await vira(); ok('JUNTA correr, depois corrida', r === 'ask', r); await corta('con-duvida-juntada');
  await H.ev(`(act({t:'same', v:0}), 1)`); r = await H.ev('G.cur.st'); ok('JUNTA "É outra"', r === 'vote', r); await voto(true);
  r = await vira(); ok('JUNTA corrida, depois correr', r === 'ask', r); await H.ev(`(act({t:'same', v:1}), 1)`); r = await H.ev('G.cur.st + G.cur.why'); ok('JUNTA "É a mesma"', r === 'verdictused', r); await espera(); await fecha();
  // sem ninguém juntar, são palavras diferentes: votação normal
  await par(9, ['', '', '', 'Correr']); await vira(); await voto(true); await fecha(); await H.ev(`(G.phase = 'reveal', G.pi = 0, 1)`);
  await par(9, ['', '', '', 'Corrida']); r = await vira(); ok('JUNTA sem juntar, vota', r === 'vote', r); await voto(false); await H.ev(`(hostClear(cxT), G.cur = null, G.groups = [], 1)`);
  // a mesma escrita continua anulada na hora
  await par(2, ['corrida!']); r = await vira(); ok('EXATA', r === 'verdict:used', r); await espera(); await fecha();
  // só o plural muda: pergunta antes de anular
  await par(3, ['Corridas']); r = await vira(); ok('DUVIDA plural pergunta', r === 'ask', r); await corta('con-duvida');
  await H.ev(`(document.querySelector('[data-cx="other"]').click(), 1)`); await wait(200); r = await H.ev('G.cur.st'); ok('DUVIDA "É outra" vai à votação', r === 'vote', r); await voto(true); await fecha();
  await par(4, ['A corrida']); await vira(); await H.ev(`(document.querySelector('[data-cx="same"]').click(), 1)`); await wait(200); r = await H.ev('G.cur.st + G.cur.why'); ok('DUVIDA "É a mesma" anula', r === 'verdictused', r); await espera(); await fecha();
  // repetida de um não derruba a de quem escreve pela primeira vez
  await par(5, ['Correr', 'x', 'Correr']); await vira(); await espera(); await vira(); await voto(true);
  r = await vira(); ok('OUTRO', r === 'vote', r); await voto(true); await fecha();
  // recusada pela mesa: igual cai na hora, parecida pergunta
  await par(6, ['Avó', 'Avó', 'Avô']); await vira(); await voto(false); r = await vira(); ok('EXATA recusada', r === 'verdict:rej', r); await espera();
  r = await vira(); ok('DUVIDA recusada pergunta', r === 'ask', r); await corta('con-duvida-recusada');
  await H.ev(`(act({t:'same', v:0}), 1)`); r = await H.ev('G.cur.st'); ok('DUVIDA recusada, "É outra"', r === 'vote', r); await voto(true); await fecha();
  // palavras compridas na pergunta
  const L = 'Paralelepípedo desgovernado na ladeira X'; await par(7, [L]); await vira(); await voto(true); await fecha();
  await par(8, [L + 's']); r = await vira(); ok('DUVIDA comprida', r === 'ask', r); await corta('con-duvida-comprida'); await H.ev(`(act({t:'same', v:0}), 1)`); await voto(true); await fecha();
  // aviso ao escrever
  const av = v => H.ev(`(MV.cxa = Array(10).fill(''), JSON.stringify(cxDup(0, ${JSON.stringify(v)})))`);
  r = await av('CORRER'); ok('AVISO igual', /anterior",true/.test(r), r); r = await av('Corridas de rua'); ok('AVISO nenhum', r === 'null', r); r = await av('Avôs'); ok('AVISO parecida', r === 'null', r);
  r = await av('Os correr'); ok('AVISO parecida com a minha', /anterior",false,"Correr"/.test(r), r);
  for (const [x, y, v] of [['Mãe', 'Mães', 1], ['Mão', 'Mães', 0], ['Mão', 'Mãos', 1], ['Pão', 'Pães', 1], ['Correr', 'Corrida', 0], ['Correr', 'Corredor', 0]]){ r = await H.ev(`sameT('${x}', '${y}')`); ok(`PALAVRA ${x} / ${y}`, r === !!v, r); }
  if (bad.length){ console.log('FALHOU', bad.join(', ')); process.exitCode = 1; }
  await done(b, [H]);
})();
