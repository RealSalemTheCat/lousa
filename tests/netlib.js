// Ajudantes para testar quedas de conexão: dois "celulares" (anfitrião e convidado) ligados por um fio falso
// em memória, que dá para cortar e religar. Não prova a rede real (relays nostr/WebRTC), prova a lógica do app
// em cima dela: reenvio, relógio, temporizadores congelados, recarga de página.
const { URL, OUT, launch, phone } = require('./lib');
const wait = ms => new Promise(r => setTimeout(r, ms));
// anfitrião (sala "online" simulada, com bots) + um convidado ligado pelo fio falso
async function pair(b, { bots = 2, mode = 'stop' } = {}){
  const W = { up: true, dropAck: false, sent: { toHost: 0, toGuest: 0 }, lost: { toHost: 0, toGuest: 0 } };
  const H = await phone(b, { scheme: 'dark' });
  const ctx = await b.newContext({ ...require('./lib').devices['Pixel 7'], deviceScaleFactor: 1 });
  const Gp = await ctx.newPage(); Gp.errs = [];
  Gp.on('pageerror', e => Gp.errs.push(e.message));
  // o fio: cada ponta chama a função exposta, que (se o fio estiver ligado) entrega na outra
  await H.exposeFunction('__toGuest', async j => { W.sent.toGuest++; if (/^{"k":"br"/.test(j)) return; /* sem ponte aqui: o teste é do fio */ if (!W.up || (W.dropAck && /"k":"gak"/.test(j))){ W.lost.toGuest++; return; } await Gp.evaluate(j => window.__ev(`NET.hostSeen = Date.now(); guestMsg(${j})`), j).catch(() => {}); });
  await Gp.exposeFunction('__toHost', async j => { W.sent.toHost++; if (!W.up){ W.lost.toHost++; return; } await H.evaluate(j => window.__ev(`__fromGuest(${j})`), j).catch(() => {}); });
  await Gp.goto(URL); await Gp.waitForTimeout(1200);
  Gp.ev = x => Gp.evaluate(x => window.__ev(x), x);
  await H.ev(`simStart(${bots})`); await H.waitForTimeout(800 + bots * 450);
  await H.ev(`window.__fromGuest = m => { let pe = NET.peers.get('gw'); if (!pe){ pe = {close(){}, open:true, st:'idle', card:null}; NET.peers.set('gw', pe); } pe.send = o => window.__toGuest(JSON.stringify(o)); pe.open = true; hostMsg(pe, m); }`);
  await wire(Gp);
  const api = { H, Gp, W, cut(){ W.up = false; }, up(){ W.up = true; }, wire: () => wire(Gp), wait };
  return api;
}
// põe a página-convidado no papel de convidado de uma sala online (como depois de entrar pelo código)
async function wire(Gp){
  await Gp.ev(`NET.role='guest'; NET.mode='online'; NET.code='9999'; NET.host={open:true, peerId:'h', send: o => window.__toHost(JSON.stringify(o)), close(){}}; NET.hostSeen = Date.now(); hostSend({k:'hello', p: meCard()}); clockSync();`);
  await Gp.waitForTimeout(700);
}
// "celular dormindo": o relógio de parede salta, os temporizadores disparam no máximo uma vez, e o relógio
// monotônico (performance.now) NÃO conta o sono, como no Android/iOS
async function clock(page){
  await page.clock.install();
  await page.evaluate(() => { const o = performance.now.bind(performance); window.__sl = 0; performance.now = () => o() - window.__sl; });
}
async function sleep(page, ms){
  await page.evaluate(ms => { window.__sl += ms; }, ms);
  await page.clock.fastForward(ms);
}
module.exports = { pair, wire, sleep, clock, wait, URL, OUT, launch, phone };
