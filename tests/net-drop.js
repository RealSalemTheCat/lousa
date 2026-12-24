// Mede (e depois vigia) o que acontece com a sala quando o celular cai: anfitrião no fundo, convidado voltando,
// ação perdida, cronômetro depois de reconectar, anfitrião recarregando. Uso: node tests/net-drop.js [cenário]
const { pair, sleep, clock, launch, wait } = require('./netlib');
const only = process.argv[2];
const R = [];
const say = (k, v) => { R.push([k, v]); console.log(k.padEnd(52), v); };
async function setupStop(P, time){
  const { H } = P;
  await H.ev(`startMode('stop')`); await H.waitForTimeout(400);
  await H.ev(`act({t:'cfg',k:'time',v:${time}}); act({t:'start'})`); await H.waitForTimeout(1500);
  await H.ev(`act({t:'go'})`); await H.waitForTimeout(800);
}
const left = (p) => p.ev(`TM.run ? Math.round(tmLeft()/1000) : -999`);
(async () => {
  const b = await launch();
  // relógio simulado nas duas páginas (precisa instalar antes de carregar o app)
  const mk = async () => { const P = await pair(b, { bots: 2 }); return P; };

  if (!only || only === 'host-sleep'){
    for (const s of [10, 30, 60]){
      const P = await mk(); const { H, Gp } = P;
      await clock(H); await clock(Gp);
      await setupStop(P, 30);
      say(`[host-sleep ${s}s] antes: restante host/convidado`, `${await left(H)} / ${await left(Gp)}`);
      P.cut(); await sleep(H, s * 1000); await H.waitForTimeout(150);
      say(`[host-sleep ${s}s] logo ao voltar: fase / restante`, `${await H.ev('G.phase')} / ${await left(H)}`);
      P.up(); await H.waitForTimeout(4000);
      const f = await H.ev('G.phase'), ok = s < 29 ? f === 'play' : f !== 'play';   // ouvido o convidado, o prazo vencido roda
      say(`[host-sleep ${s}s] 4 s depois: fase`, f + (ok ? '' : ' FALHOU')); if (!ok) process.exitCode = 1;
      await b.contexts().at(-1).close(); await H.context().close();
    }
  }
  if (!only || only === 'guest-sleep'){
    for (const s of [60, 300]){
      const P = await mk(); const { H, Gp } = P;
      await clock(H); await clock(Gp);
      await setupStop(P, 600);
      const h0 = await left(H), g0 = await left(Gp);
      P.cut(); await sleep(Gp, s * 1000); await sleep(H, s * 1000); await Gp.waitForTimeout(200);
      P.up(); await Gp.waitForTimeout(100);
      say(`[guest-sleep ${s}s] restante antes (h/g)`, `${h0} / ${g0}`);
      say(`[guest-sleep ${s}s] restante depois (h/g, esperado ${h0 - s})`, `${await left(H)} / ${await left(Gp)}`);
      await H.context().close(); await Gp.context().close();
    }
  }
  if (!only || only === 'lost-action'){
    const P = await mk(); const { H, Gp } = P;
    await setupStop(P, 0);
    const gid = await Gp.ev('myId()');
    P.cut(); await Gp.ev(`act({t:'ans', a:{0:'Gato',1:'Casa'}})`); await Gp.waitForTimeout(300);
    await Gp.ev(`act({t:'stop'})`).catch(() => {});
    await wait(9000); P.up(); await Gp.waitForTimeout(4000);
    say('[lost-action] resposta chegou ao anfitrião depois de religar', await H.ev(`JSON.stringify((G.ans||{})['${gid}']||null)`));
    await H.context().close(); await Gp.context().close();
  }
  if (!only || only === 'host-reload'){
    const P = await mk(); const { H } = P;
    await clock(H);
    await setupStop(P, 120);
    say('[host-reload] antes: fase / restante', `${await H.ev('G.phase')} / ${await left(H)}`);
    await H.waitForTimeout(1200); // deixa salvar a sessão
    await H.reload(); await H.waitForTimeout(3000);
    say('[host-reload] depois: papel / fase / jogo', `${await H.ev('NET.role')} / ${await H.ev('G&&G.phase')} / ${await H.ev('G&&G.mode')}`);
    say('[host-reload] depois: cronômetro rodando? restante', `${await H.ev('TM.run')} / ${await left(H)}`);
    await H.context().close();
  }
  if (!only || only === 'dedupe'){
    // o anfitrião recebe e executa, mas a confirmação se perde: o reenvio não pode desfazer o voto (liga/desliga)
    const P = await mk(); const { H, Gp } = P;
    await H.ev(`startMode('stop')`); await H.waitForTimeout(500);
    await H.ev(`act({t:'catAdd', name:'Cor'})`);
    const cid = await H.ev(`G.cats.find(c=>c.name==='Cor').id`), gid = await Gp.ev('myId()');
    await H.waitForTimeout(500);
    P.W.dropAck = true;
    await Gp.ev(`act({t:'catVote', id:'${cid}', v:1})`); await H.waitForTimeout(400);
    const after1 = await H.ev(`G.cats.find(c=>c.id==='${cid}').yes.includes('${gid}')`);
    await wait(9000); // 3 reenvios sem confirmação
    const after2 = await H.ev(`G.cats.find(c=>c.id==='${cid}').yes.includes('${gid}')`);
    P.W.dropAck = false; await wait(7000);
    say('[dedupe] voto contado / depois de reenvios sem ack / fila no fim', `${after1} / ${after2} / ${await Gp.ev('OQ.q.length')}`);
    await H.context().close(); await Gp.context().close();
  }
  if (!only || only === 'strip'){
    const P = await mk(); const { H, Gp } = P;
    P.cut(); await wait(16500);
    say('[strip] aviso de queda visível depois de 16 s sem sinal', await Gp.ev(`!!(document.getElementById('netStrip')&&document.getElementById('netStrip').classList.contains('on'))`));
    await Gp.screenshot({ path: require('path').join(require('./lib').OUT, 'net-strip.png') });
    P.up(); await wait(8500);
    say('[strip] aviso some depois de voltar', await Gp.ev(`!document.getElementById('netStrip').classList.contains('on')`));
    await H.context().close(); await Gp.context().close();
  }
  if (!only || only === 'catchup'){
    const P = await mk(); const { H } = P;
    await H.ev(`window.__f = 0; hostLater(() => window.__f++, 60000); [...HLT.values()].forEach(o => o.due = Date.now() - 1)`);
    const n = await H.ev('hostCatchUp()');
    say('[catchup] vencidos rodados / rodou / de novo (não repete)', `${n} / ${await H.ev('window.__f')} / ${await H.ev('hostCatchUp()')}`);
    await H.context().close();
  }
  await b.close(); process.exit(0);
})();
