// Ponte de reserva (v144): o convidado que não fecha a ligação direta com o anfitrião entra pela ponte do telão.
// Aqui a ligação direta nunca fecha (sem relays de sinalização), então o convidado SÓ entra se a ponte funcionar.
// Precisa de um broker MQTT local: node tests/mq-broker.js 18830 (pacote 'ws': npm i ws). Uso: node tests/ponte.js
const { chromium } = require('playwright');
const { URL } = require('./lib');
(async () => {
  const browser = await chromium.launch(), fails = [];
  const B = JSON.stringify(['ws://127.0.0.1:18830']);
  const mk = async () => { const c = await browser.newContext({viewport:{width:412,height:860}});
    // brokers locais e nenhum relay de sinalização: a ligação direta não fecha
    await c.addInitScript(b => { try{ localStorage.setItem('lousa.brokers', b); localStorage.setItem('lousa.relays', JSON.stringify(['ws://127.0.0.1:9'])); }catch(_){} }, B);
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.goto(URL); await p.waitForTimeout(1300); return p; };
  const ev = (p, s) => p.evaluate(s => window.__ev(s), s);
  const H = await mk(), C = await mk(), D = await mk();
  await ev(H, `(S.profiles[0].name='Anfitriã', createRoomOnline(), 1)`); await H.waitForTimeout(1500);
  const code = await ev(H, `NET.code`); console.log('sala', code);
  const t0 = Date.now();
  await ev(C, `joinRoomOnline('${code}')`); await ev(D, `joinRoomOnline('${code}')`);
  let ms = -1;
  while (Date.now() - t0 < 20000){ if (await ev(H, `[...NET.peers.values()].filter(p => p.card && p.open).length`) >= 2){ ms = Date.now() - t0; break; } await H.waitForTimeout(100); }
  console.log(ms < 0 ? 'FALHA: não entraram' : `os dois entraram em ${ms} ms`); if (ms < 0) fails.push('entrar');
  for (const [n, p] of [['C', C], ['D', D]]) console.log(n, await ev(p, `JSON.stringify({role: NET.role, relay: !!(NET.host && NET.host.relay), roster: NET.roster.length})`));
  // jogo: o anfitrião abre a Adedonha e os convidados recebem; um convidado age e o anfitrião vê
  await ev(H, `startMode('stop')`); await H.waitForTimeout(2500);
  const gm = await ev(C, `G && G.mode`); console.log('convidado vê o jogo:', gm); if (gm !== 'stop') fails.push('jogo');
  await ev(C, `(NET.myReady = true, hostSend({k:'ready', v:true}), 1)`); await H.waitForTimeout(1500);
  const rd = await ev(H, `[...NET.peers.values()].some(p => p.card && p.ready)`); console.log('anfitrião recebe ação:', rd); if (!rd) fails.push('ação');
  // 30 s parado: o sinal de vida pela ponte não pode derrubar ninguém
  await H.waitForTimeout(30000);
  const st = await ev(C, `NET.role + ' ' + NLOG.filter(l => l[1] === 'g-dropped').length`); console.log('depois de 30 s:', st); if (st !== 'guest 0') fails.push('queda');
  // log da rede
  console.log('log C:', JSON.stringify(await ev(C, `NLOG.slice(-6)`)));
  const errs = [H, C, D].flatMap(p => p.errs); console.log('errs', JSON.stringify(errs));
  console.log(fails.length ? 'FALHOU: ' + fails.join(', ') : 'ok');
  await browser.close(); process.exit(fails.length || errs.length ? 1 : 0);
})();
