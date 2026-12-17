// Telão perde mensagens (a ponte é "no máximo uma vez"): o batimento do anfitrião faz a TV notar que está em outra fase,
// pedir tudo de novo e voltar para a tela certa. Também confere o estado que o celular mostra do telão.
// Uso: node tests/tv-sync.js
const { chromium } = require('playwright');
const { URL } = require('./lib');
(async () => {
  const browser = await chromium.launch();
  const H = await (await browser.newContext({viewport:{width:420,height:860}})).newPage();
  const T = await (await browser.newContext({viewport:{width:1920,height:1080}})).newPage();
  const errs = []; for (const p of [H, T]) p.on('pageerror', e => errs.push(e.message));
  await H.goto(URL); await T.goto(URL + '#telao'); await H.waitForTimeout(900); await T.waitForTimeout(900);
  const ev = (p, s) => p.evaluate(s => window.__ev(s), s);
  let bad = 0; const ok = (c, m) => { console.log(c ? 'ok     ' : 'FALHOU ', m); if (!c) bad++; };
  await ev(H, `simStart(4)`); await H.waitForTimeout(2500);
  await ev(H, `(NET.code='4821', window.__q=[], NET.peers.set('tvp', {open:true, st:'idle', card:null, close(){}, send(o){ window.__q.push(JSON.stringify(o)); }}), hostMsg(NET.peers.get('tvp'), {k:'hello', p:{id:'tvX', name:'Telão', tv:true}}), 1)`);
  await ev(T, `(TV.pair && (()=>{const P=TV.pair;TV.pair=null;})(), window.__tq=[], NET.role='guest', NET.host={open:true,send(o){ window.__tq.push(JSON.stringify(o)); }}, NET.code='4821', NET.hostSeen=Date.now(), 1)`);
  let drop = false;
  const pump = (async () => { for (;;){ try{
    const q = await ev(H, `(()=>{const q=window.__q||[]; window.__q=[]; const tp=NET.peers.get('tvp'); if (tp){ tp.seen=Date.now(); tp.open=true; } return q})()`);
    const keep = q.filter(x => !(drop && JSON.parse(x).k === 'gs'));
    if (keep.length) await ev(T, `(${JSON.stringify(keep)}).forEach(x=>guestMsg(JSON.parse(x))),(NET.hostSeen=Date.now()),1`);
    const u = await ev(T, `(()=>{const q=window.__tq||[]; window.__tq=[]; return q})()`);
    if (u.length) await ev(H, `(${JSON.stringify(u)}).forEach(x=>hostMsg(NET.peers.get('tvp'), JSON.parse(x))),1`);
  }catch(e){} await new Promise(r => setTimeout(r, 100)); } })();
  const T_ = s => ev(T, s);
  await ev(H, `startMode('stop')`); await T.waitForTimeout(1500);
  ok(await T_(`G && G.mode`) === 'stop', 'TV entra no jogo junto com o anfitrião');
  // 1) a TV recebe o estado do telão (tela e conexão) e o celular mostra
  await T_(`tvState(true)`); await T.waitForTimeout(600);
  const info = await ev(H, `JSON.stringify(tvInfo())`); const I = JSON.parse(info);
  ok(I.n === 1 && I.lv !== 'off' && /1920×1080/.test(I.det), 'celular mostra o telão com a tela da TV: ' + I.det);
  // 2) o anfitrião avança e a TV perde a mensagem
  drop = true; await ev(H, `act({t:'start'})`); await T.waitForTimeout(1200);
  ok(await ev(H, `G.phase`) !== await T_(`G.phase`), 'mensagem perdida: TV ficou numa fase atrás');
  drop = false;
  // 3) o batimento chega e a TV se corrige sozinha
  await ev(H, `tvPeers().forEach(pe => pe.send({k:'tvhb', sig: tvSig()}))`); await T.waitForTimeout(2200);
  ok(await ev(H, `G.phase`) === await T_(`G.phase`), 'depois do batimento a TV volta para a fase certa (' + await T_(`G.phase`) + ')');
  // 4) guia de bordas liga e desliga no telão
  await ev(H, `tvCtlSet('cal', 1)`); await T.waitForTimeout(700);
  ok(await T.evaluate(() => !document.getElementById('tvCal').hidden), 'guia de bordas aparece na TV');
  await ev(H, `tvCtlSet('cal', 0)`); await T.waitForTimeout(700);
  ok(await T.evaluate(() => document.getElementById('tvCal').hidden), 'guia de bordas some');
  // 5) esconder andamento: nenhuma cena entrega quem terminou
  await ev(H, `act({t:'go'})`); await T.waitForTimeout(1500);
  await ev(H, `tvCtlSet('priv', 1)`); await T.waitForTimeout(1500);
  const priv = await T.evaluate(() => ({names: document.querySelectorAll('.tvr').length, all: !!document.querySelector('.tvr-all'), ok: document.querySelectorAll('.tv-p.ok').length}));
  ok(priv.names === 0 && priv.all && priv.ok === 0, 'com "esconder andamento" a corrida vira só o total');
  console.log('erros', JSON.stringify(errs)); if (errs.length) bad++;
  await browser.close(); process.exit(bad ? 1 : 0);
})();
