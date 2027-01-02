// Roteiro das telas do app, usado por quadros.js (imagem antes/depois) e classes.js (vazamento de CSS).
// O relógio, o acaso e as animações são de mentira: o mesmo roteiro dá sempre a mesma tela, no mesmo instante.
//  - Date, performance.now, setTimeout, setInterval e requestAnimationFrame só andam quando o teste manda (S.step);
//  - Math.random, crypto.getRandomValues e randomUUID usam semente fixa;
//  - a linha do tempo das animações fica parada (Animation.setPlaybackRate 0) e cada passo empurra todas juntas;
//  - animação que se repete sem fim (o ponto verde do topo, brilhos) fica parada num ponto fixo;
//  - WebSocket e RTCPeerConnection não ligam a nada.
// Tela nova: ponha no roteiro do modo dela, com S.take('modo-tela'). Nome é único e não muda (é a chave da comparação).
// O roteiro não pode citar classes do app: elas mudam de nome. Use act(), G e atributos data-*.
const fs = require('fs'), path = require('path');
const { devices } = require('playwright');
const { ROOT } = require('./lib');
const MODOS = ['base', 'stop', 'fluxo', 'con', 'rabisco', 'senha', 'impostor', 'cara', 'traco'];

const FAKE = () => {
  const real = { raf: window.requestAnimationFrame.bind(window), D: Date }, EP = 1767268800000; // 2026-01-01 12:00 UTC
  let now = EP, seq = 1, rafs = []; const q = new Map();
  const dado = () => { let s = 1; const f = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; f.semente = n => { s = n | 0; }; return f; };
  // a criptografia (sala, pareamento) responde quando quer: tem sorteio próprio, e o da tela recomeça a cada chamada, pela hora
  const tela = dado(), rnd = dado(); Math.random = () => tela(); window.__semente = () => tela.semente((now - EP) * 7919 + 77);
  crypto.getRandomValues = a => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); for (let i = 0; i < u.length; i++) u[i] = rnd() * 256; return a; };
  crypto.randomUUID = () => 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => (rnd() * 16 | 0).toString(16));
  class FD extends real.D { constructor(...a){ if (a.length) super(...a); else super(now); } static now(){ return now; } }
  window.Date = FD; performance.now = () => now - EP;
  window.setTimeout = (f, ms, ...a) => { const id = seq++; q.set(id, { at: now + Math.max(0, +ms || 0), f, a, id }); return id; };
  window.setInterval = (f, ms, ...a) => { const id = seq++, iv = Math.max(10, +ms || 0); q.set(id, { at: now + iv, f, a, id, iv }); return id; };
  window.clearTimeout = window.clearInterval = id => { q.delete(id); };
  window.requestAnimationFrame = f => { const id = seq++; rafs.push({ id, f }); return id; };
  window.cancelAnimationFrame = id => { rafs = rafs.filter(r => r.id !== id); };
  window.requestIdleCallback = f => window.setTimeout(() => f({ didTimeout: false, timeRemaining: () => 9 }), 1); window.cancelIdleCallback = window.clearTimeout;
  class Off extends EventTarget { constructor(){ super(); this.readyState = 0; } send(){} close(){} }
  window.WebSocket = Off;
  const never = () => new Promise(() => {});
  window.RTCPeerConnection = class extends Off { constructor(){ super(); this.connectionState = this.iceConnectionState = this.signalingState = 'new'; } createDataChannel(){ return new Off(); } createOffer(){ return never(); } createAnswer(){ return never(); } setLocalDescription(){ return never(); } setRemoteDescription(){ return never(); } addIceCandidate(){ return never(); } getStats(){ return never(); } };
  Element.prototype.requestFullscreen = () => Promise.reject(new Error('sem tela cheia no teste')); // tela cheia de verdade impede mudar o tamanho da janela
  try{ Object.defineProperty(navigator, 'onLine', { get: () => true }); }catch(_){}
  const ch = new MessageChannel(), wq = []; ch.port1.onmessage = () => { const r = wq.shift(); r && r(); };
  const macro = () => new Promise(r => { wq.push(r); ch.port2.postMessage(0); });     // esvazia as promessas em espera
  const call = (f, a) => { window.__semente(); try{ typeof f === 'function' ? f(...a) : (0, eval)(f); }catch(e){ window.reportError(e); } };
  Animation.prototype.updatePlaybackRate = function(r){ this.playbackRate = r; };   // o original só vale quando o navegador quiser
  const tempo = new WeakMap();
  window.__step = async (ms, sl = 50) => {
    const end = now + ms;
    while (now < end){
      const to = Math.min(end, now + sl), d = to - now;
      for (;;){ let n = null; for (const t of q.values()) if (t.at <= to && (!n || t.at < n.at || (t.at === n.at && t.id < n.id))) n = t;
        if (!n) break; now = Math.max(now, n.at); if (n.iv) n.at = now + n.iv; else q.delete(n.id); call(n.f, n.a); await macro(); }
      now = to;
      for (const a of document.getAnimations()) if (a.playState === 'running') try{   // conta própria: o navegador às vezes começa a animação com um atraso
        const g = a.effect.getComputedTiming(); if (g.iterations === Infinity){ a.currentTime = Math.max(0, g.delay) + g.duration * .4; a.pause(); continue; }   // pulsa sem parar: fica sempre no mesmo ponto
        const c = +a.currentTime || 0, t = (tempo.has(a) && c >= tempo.get(a) - 1 ? tempo.get(a) : 0) + d * a.playbackRate; tempo.set(a, t); a.currentTime = t; }catch(_){}
      const r = rafs; rafs = []; r.forEach(x => call(x.f, [now - EP])); await macro();
      await new Promise(real.raf); await macro();                                       // quadro de verdade: layout, observadores, fim de animação
    }
  };
};

/* quem pulsa sem parar e pede camada própria (will-change) é desenhado com a nitidez do primeiro quadro, que varia: aqui fica sem a camada */
const semCamada = root => { const S = (fs.readFileSync(path.join(root, 'app.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').match(/[^{}]+\{[^{}]*\}/g) || []).filter(x => /infinite/.test(x) && /will-change/.test(x)).map(x => x.slice(0, x.indexOf('{')).trim());
  return S.length ? S.join(',') + '{will-change:auto!important}' : ''; };

/* abre um celular (e uma TV ligada a ele, se tv = {w, h}) com o app que está em root */
async function abrir(b, { root = ROOT, scheme = 'dark', w = 412, h = 839, tv = null, avisa = () => {} } = {}){
  const url = 'file://' + path.join(root, 'index.html'), errs = [];
  const page = async (o, hash) => {
    const ctx = await b.newContext({ ...o, deviceScaleFactor: 1, locale: 'pt-BR', timezoneId: 'America/Bahia' }), p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await ctx.route(/^https?:/, r => r.abort());                                        // nada de fora: fonte ou servidor que responde às vezes muda a tela
    await p.addInitScript(FAKE);
    await p.addInitScript(css => addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = css; document.head.append(s); }), semCamada(root));
    const c = await ctx.newCDPSession(p); await c.send('Animation.enable'); await c.send('Animation.setPlaybackRate', { playbackRate: 0 });
    await p.goto(url + hash); await c.send('Animation.setPlaybackRate', { playbackRate: 0 });
    await p.evaluate(() => document.fonts.ready.then(() => 1));
    p.ev = x => p.evaluate(x => { window.__semente(); const r = window.__ev(x); return r && typeof r.then === 'function' ? 1 : r; }, x);
    return p; };
  const H = await page({ ...devices['Pixel 7'], viewport: { width: w, height: h } }, ''), T = tv && await page({ viewport: { width: tv.w, height: tv.h } }, '#telao');
  const S = { H, T, errs, ev: H.ev, shots: [], modo: '' };
  const pipe = async () => {
    const m = await H.ev(`(() => { const q = window.__q || []; window.__q = []; const p = NET.peers.get('tvp'); if (p){ p.seen = Date.now(); p.open = true; } return q; })()`);
    if (m.length) await T.ev(`(${JSON.stringify(m)}.forEach(x => guestMsg(JSON.parse(x))), 1)`); };
  S.step = async ms => { for (let t = 0, d; t < ms; t += d){ const longe = ms - t > 900; d = Math.min(longe ? 400 : 200, ms - t);   // espera longa anda em passos maiores; o fim, em passos curtos
    if (T && S.on) await pipe(); await Promise.all([H.evaluate(([d, s]) => window.__step(d, s), [d, longe ? 100 : 50]), T && T.evaluate(([d, s]) => window.__step(d, s), [d, longe ? 200 : 100])]); } };
  // take: entrega cada tela a quem chamou (cb) e lembra a ordem; only = 'cel' ou 'tv'
  S.take = async (nome, { only } = {}) => { avisa(nome); if (only !== 'tv') await S.cb('cel', nome, H); if (T && S.on && only !== 'cel') await S.cb('tv', nome, T); };
  // tela que rola: um quadro por altura de tela; gasta sempre o mesmo tempo, senão uma tela mais comprida muda a hora e o sorteio de todas as seguintes
  S.long = async nome => { await S.take(nome); const sel = `(document.body.classList.contains('settings') ? sheetBody : [...modeEl.querySelectorAll('*')].find(e => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 8))`;
    let i = 2; for (; i < 7; i++){ if (!await H.ev(`(() => { const e = ${sel}; if (!e) return 0; const a = e.scrollTop; e.scrollTop = a + e.clientHeight - 60; return e.scrollTop > a + 4 ? 1 : 0; })()`)) break; await S.step(200); await S.take(`${nome}-${i}`, { only: 'cel' }); }
    await H.ev(`(() => { const e = ${sel}; if (e) e.scrollTop = 0; return 1; })()`); for (; i < 7; i++) await S.step(200); };
  S.until = async (cond, max = 60000) => { for (let t = 0; t < max; t += 400){ if (await H.ev(cond)) return; await S.step(400); } throw new Error('não chegou: ' + cond); };
  S.quiet = () => H.ev(`(botThink = () => {}, SIM.bots.forEach(b => { b.t.forEach(clearTimeout); b.t = []; }), 1)`);
  await S.step(1300);
  await H.ev(`(S.g.scheme = '${scheme}', S.g.fx = 'full', S.g.mute = true, save(), applyTheme(), 1)`); await S.step(300);
  // a final em 3D não dá o mesmo quadro duas vezes: aqui vale o fim simples (a final é do final.js)
  for (const p of [H, T]) if (p) await p.ev(`(typeof PF === 'object' && (PF.fail = 1), 1)`);
  S.room = async n => { await H.ev(`(simStart(${n}), 1)`); await S.step(700 + n * 380); await H.ev(`(hideToast(), 1)`); await S.step(4000);
    if (T){ await H.ev(`(NET.peers.set('tvp', {open:true, st:'idle', card:null, close(){}, send(o){ (window.__q ||= []).push(JSON.stringify(o)); }}), hostMsg(NET.peers.get('tvp'), {k:'hello', p:{id:'tvX', name:'Telão', tv:true}}), 1)`);
      await T.ev(`(TV.pair && (() => { const P = TV.pair; TV.pair = null; if (TVC.R) TVC.R.unsub('p/' + P.code); })(), NET.role = 'guest', NET.host = {open:true, send(){}}, NET.code = '4821', NET.rules = {rev:'together', rvl:'count'}, 1)`); S.on = true; await S.step(2500); } };
  S.close = async () => { await H.context().close(); if (T) await T.context().close(); };
  return S;
}

/* o que um convidado vê enquanto o anfitrião configura */
const espera = async (S, nome) => { await S.ev(`(NET.role = 'guest', renderMode(), 1)`); await S.step(1500); await S.take(nome, { only: 'cel' }); await S.ev(`(NET.role = 'host', clearInterval(SIM.iv), SIM.iv = setInterval(simPulse, 1500), renderMode(), 1)`); await S.step(600); }; // sem o pulso, os de mentira caem da sala
const NOMES = ['Bolívia', 'Banana', 'Bahia', 'Bahia'];

const ROTEIRO = {
  /* a lousa, as janelas e o que é comum a todos os jogos */
  async base(S){
    const { ev, step, take, long } = S;
    await take('base-vazia');
    await ev(`(toggleMore(true), 1)`); await step(500); await take('base-mais'); await ev(`(toggleMore(false), 1)`); await step(400);
    await ev(`(txt.textContent = 'Boa noite', P().text = 'Boa noite', P().name = 'Rita', changed(), 1)`); await step(800); await take('base-texto');
    for (const [w, t] of [['player'], ['settings'], ['theme'], ['room', 'sala'], ['room', 'modos'], ['room', 'rodada'], ['room', 'placar']]){
      await ev(`(openSheet('${w}'${t ? `, '${t}'` : ''}), 1)`); await step(1200); await long(`base-folha-${t || w}`); await ev(`(closeSheet(), 1)`); await step(700); }
    await ev(`(openNetTest(), 1)`); await step(1200); await take('base-teste-rede'); await ev(`(nvClose(), document.querySelectorAll('body > [role=dialog]').forEach(e => e.remove()), 1)`); await step(400);
    await ev(`(S.g.netMode = 'online', openJoinOnline(), 1)`); await step(900); await take('base-entrar'); await ev(`(nvClose(), 1)`); await step(400);
    await ev(`(confirmBox({title:'Recomeçar a partida?', text:'O placar volta a zero.', ok:'Recomeçar', no:'Voltar', warn:true, onOk(){}}), 1)`); await step(600); await take('base-confirma');
    await S.H.click('#cfm [data-c="no"]'); await step(500);
    await ev(`(numBox({title:'Tempo', v:60, min:10, max:300, unit:'segundos', onOk(){}}), 1)`); await step(600); await take('base-numero'); await S.H.click('#cfm [data-c="no"]'); await step(500);
    await S.H.click('#modeSeg button:last-child'); await step(900); await take('base-desenho'); await S.H.click('#modeSeg button:first-child'); await step(700);
    await S.room(5); await S.quiet();
    await take('base-sala');
    for (const t of ['sala', 'modos', 'rodada', 'placar']){ await ev(`(openSheet('room', '${t}'), 1)`); await step(1200); await long(`base-sala-${t}`); await ev(`(closeSheet(), 1)`); await step(700); }
    await ev(`(startTimer(60000), 1)`); await step(1500); await take('base-cronometro'); await ev(`(stopTimer(), 1)`); await step(600);
    await ev(`(openInviteOnline(), 1)`); await step(900); await take('base-convite'); await ev(`(nvClose(), 1)`); await step(500);
    await ev(`(openTvPair(), 1)`); await step(900); await take('base-parear'); await ev(`(nvClose(), 1)`); await step(500);
    await ev(`(revealAll(), 1)`); await step(1500); await take('base-contagem'); await step(9000); await take('base-galeria');
    await ev(`(newRound(), 1)`); await step(1500); await take('base-rodada');
  },
  async stop(S){
    const { ev, step, take, long } = S; await S.room(5); await S.quiet();
    await ev(`(startMode('stop'), 1)`); await step(1500); await long('stop-regras'); await desc(S, 'stop');
    await ev(`(G.cfg.review = 'player', G.cfg.time = 90, G.cfg.vtime = 20, G.cfg.vote = 'rank', gPush(), 1)`); await step(600); await long('stop-regras-b');
    await ev(`(pdStore(null, 'Sexta em família'), G.cfg.time = 120, pdStore(null, 'Só as difíceis'), hideToast(), openSheet('pd'), 1)`); await step(1500); await take('stop-predefinicoes', { only: 'cel' }); await ev(`(closeSheet(), S.g.pres = {}, S.g.pdc = {}, G.cfg.time = 90, 1)`); await step(700);
    await espera(S, 'stop-espera');
    await ev(`(G.cfg.vote = 'yn', G.cfg.time = 0, G.cfg.vtime = 0, G.cfg.order = 'alpha', G.cfg.ncat = 5, G.cfg.rep = 5, G.cfg.uniq = 10, 1)`);
    for (const st of ['reel', 'spot', 'card', 'flip']){ await ev(`(G.phase === 'setup' || (G = null, startMode('stop')), G.cfg.review = 'player', G.cfg.ncat = 5, G.cfg.draw = '${st}', act({t:'start'}), 1)`); await step(1800); await take(`stop-sorteio-${st}-1`); await step(6500); await take(`stop-sorteio-${st}-2`); }
    await ev(`(act({t:'go'}), 1)`); await step(1500); await take('stop-escrita'); await step(5000); await take('stop-escrita-2');
    const bots = `gAll().filter(id => id !== myId())`;
    await ev(`(G.letter = 'B', gAll().forEach((id, i) => { G.ans[id] = {0:${JSON.stringify(NOMES)}[i % 4], 1:'Bola ' + i, 2:'Bia ' + i, 3: i % 3 ? 'Boi' : '', 4:'Bife'}; }), MV.ans = G.ans[myId()], stopNow(${bots}[0]), 1)`);
    await step(600); await take('stop-stop-1'); await step(1000); await take('stop-stop-2'); await step(2300); await take('stop-verdade'); await step(2600); await take('stop-voto');
    const at = async (t, me) => { await ev(`(hostClear(voteAdvT), voteAdvT = 0, voteAdvSi = -1, G.si = G.seq.findIndex(x => !x.recap && x.ci === 0 && G.ans[x.id][0] === '${t}'), G.pi = G.si, gPush(), 1)`); await step(1100); };
    const vota = v => ev(`(() => { const it = G.seq[G.si]; gAll().filter(id => id !== it.id && id !== myId()).forEach(id => gameAct(id, {t:'vote', k: it.id + '|' + it.ci, v: ${v}})); if (it.id !== myId()) act({t:'vote', k: it.id + '|' + it.ci, v: ${v}}); return 1; })()`);
    for (const [n, w, v] of [['vale', 'Banana', 1], ['nao', 'Bolívia', -1], ['iguais', 'Bahia', 1]]){ await at(w); await vota(v); await step(250); await take(`stop-${n}-1`); await step(700); await take(`stop-${n}-2`); await step(1000); await take(`stop-${n}-3`); }
    await ev(`(G.si = G.seq.findIndex(x => x.recap), gPush(), 1)`); await step(1500); await take('stop-conferencia');
    await ev(`(G.cfg.review = 'cat', G.seq = null, G.ci = 0, gPush(), 1)`); await step(1500); await long('stop-lista');
    await ev(`(act({t:'bad', k: ${bots}[1] + '|0'}), 1)`); await step(900); await take('stop-lista-anulada');
    await ev(`(G.ci = G.final.length - 1, act({t:'ci', d:1}), 1)`); await step(2500); await long('stop-placar');
    await ev(`(act({t:'finish'}), 1)`); await step(2000); await take('stop-fim-1'); await step(8000); await long('stop-fim-2');
    await resumo(S, 'stop');
  },
  async fluxo(S){
    const { ev, step, take, long } = S; await S.room(5); await S.quiet();
    await ev(`(startMode('fluxo'), 1)`); await step(1500); await long('fluxo-regras'); await desc(S, 'fluxo'); await espera(S, 'fluxo-espera');
    await ev(`(act({t:'start'}), 1)`); await step(700); await take('fluxo-rodada'); await step(6000); await take('fluxo-escrita');
    const list = ws => `gAll().map((id, i) => ({id, text: ${JSON.stringify(ws)}[i % ${ws.length}]}))`;
    for (const [n, ws] of [['achou', ['Pizza', 'Lasanha', 'Pizza', 'Pizza']], ['sem', ['Pizza', 'Sopa', 'Lasanha', 'Bolo', 'Açaí', 'Suco']]]){
      await ev(`(G.phase = 'write', G.round++, gPush(), 1)`); await step(2600); await ev(`(fluxoAfterReveal(${list(ws)}), 1)`);
      await step(700); await take(`fluxo-${n}-1`); await step(1000); await take(`fluxo-${n}-2`); await step(6000); await long(`fluxo-${n}-3`); }
    await ev(`(G.phase = 'write', gPush(), 1)`); await step(500); await ev(`(fluxoAfterReveal(${list(['Pizza', 'Pizza', 'Lasanha'])}), flxEnd(true), 1)`); await step(1200);
    await ev(`(act({t:'confirm'}), 1)`); await step(800); await take('fluxo-intervalo-1'); await step(2500); await long('fluxo-intervalo-2');
    await ev(`(G.left = 0, G.phase = 'end', G.v0 = Date.now(), gPush(), 1)`); await step(10000); await long('fluxo-fim');
    await resumo(S, 'fluxo');
    await ev(`(NET.roster.find(r => r.id === gAll()[1]).st = 'off', openSheet('room', 'placar'), 1)`); await step(900); await take('fluxo-placar-saiu', { only: 'cel' }); await ev(`(closeSheet(), 1)`); await step(500);
  },
  async con(S){
    const { ev, step, take, long } = S; await S.room(5); await S.quiet();
    await ev(`(startMode('con'), 1)`); await step(1500); await long('con-regras'); await desc(S, 'con'); await espera(S, 'con-espera');
    for (const roll of ['deck', 'dice']){ await ev(`(G.phase === 'setup' || startMode('con'), act({t:'cfg', k:'roll', v:'${roll}'}), act({t:'cfg', k:'rev', v:'tap'}), G.cfg.time = 0, act({t:'start'}), 1)`); await step(450); await take(`con-sorteio-${roll}-1`); await step(5000); await take(`con-sorteio-${roll}-2`); }
    await ev(`(act({t:'go'}), 1)`); await step(1500); await take('con-escrita-lista');
    for (const l of ['one', 'hand']){ await ev(`(G.cfg.lay = '${l}', MV.key = '', gPush(), 1)`); await step(900); await take(`con-escrita-${l}`);
      const vp = S.H.viewportSize(); for (const h of [520, 380, 300]){ await S.H.setViewportSize({ width: vp.width, height: h }); await ev(`(modeEl.classList.add('kbo'), cxFit(), 1)`); await step(900); await take(`con-escrita-${l}-baixa-${h}`, { only: 'cel' }); }
      await S.H.setViewportSize(vp); await ev(`(modeEl.classList.remove('kbo'), cxFit(), 1)`); await step(500); }
    await ev(`(gAll().forEach((id, i) => { G.ans[id] = Array(10).fill(['Avião', 'Avião', 'Foguete', 'Balão'][i % 4]); }), MV.cxa = G.ans[myId()], cxCollect(), 1)`); await step(700); await take('con-recolhe'); await step(2500); await take('con-revela');
    const cur = (st, x = '') => `(hostClear(cxT), Object.assign(G.cur, {st:'${st}', at:Date.now()${x}}), gPush(), 1)`;
    const nova = (n, t) => ev(`(() => { hostClear(cxT); const o = gAll(); G.cfg.rev = 'tap'; G.ord = o.slice(); G.pend = false; G.groups = ${n} > 1 ? [{id:++G.gseq, t:'${t}', key:cxKey('${t}'), who:o.slice(0, ${n} - 1), bad:false, ts:++G.tick}] : []; G.ri = Math.max(0, ${n} - 1); G.cur = {id:o[G.ri], t:'${t}', key:cxKey('${t}'), st:'flip', at:Date.now(), n:++G.curN}; gPush(); return 1; })()`);
    await nova(1, 'Avião'); await step(200); await take('con-vira'); await step(900); await ev(cur('vote', `, yes:[gAll()[0]], no:[gAll()[2]]`)); await step(900); await take('con-voto');
    await ev(`(G.cfg.vote = 'contest', 1)`); await nova(1, 'Navio'); await step(1000); await ev(cur('vote', `, yes:[], no:[gAll()[2]], dl:Date.now() + 9e6`)); await step(900); await take('con-contesta'); await ev(`(G.cfg.vote = 'live', 1)`);
    await nova(1, 'Aviões'); await step(1000); await ev(cur('ask', `, ask:{why:'used', t:'Avião', l:cxPairLbl(1), r:1}`)); await step(900); await take('con-duvida');
    for (const ok of [true, false]){ await nova(1, 'Batata frita com cheddar'); await step(1000); await ev(cur('verdict', ', ok:' + ok)); await step(400); await take(`con-${ok ? 'vale' : 'nao'}-1`); await step(900); await take(`con-${ok ? 'vale' : 'nao'}-2`); }
    for (const fx of ['enc', 'fan']) for (const n of [2, 5]){ await ev(`(G.cfg.mfx = '${fx}', 1)`); await nova(n, 'Avião'); await step(1000); await ev(cur('match', ', gi:0')); await step(700); await take(`con-${fx}${n}-1`); await step(900); await take(`con-${fx}${n}-2`); await step(1000); await take(`con-${fx}${n}-3`); }
    await ev(`(hostClear(cxT), G.cur = null, G.pend = true, G.groups.push({id:++G.gseq, t:'Trem', key:'trem', who:[gAll()[4]], bad:true, ts:++G.tick}), gPush(), 1)`); await step(1200); await take('con-lista');
    await ev(`(G.pi = 9, G.ri = G.ord.length, cxClosePair(), gPush(), 1)`); await step(2500); await long('con-placar');
    await ev(`(act({t:'finish'}), 1)`); await step(2000); await take('con-fim-1'); await step(8000); await long('con-fim-2');
    await resumo(S, 'con');
  },
  async rabisco(S){
    const { ev, step, take, long } = S; await S.room(3); await S.quiet();
    await ev(`(startMode('rabisco'), 1)`); await step(1500); await long('rabisco-regras'); await desc(S, 'rabisco'); await espera(S, 'rabisco-espera');
    await ev(`(act({t:'cfg', k:'src', v:'bag'}), gPush(), 1)`); await step(400); await long('rabisco-regras-saco');
    await ev(`(act({t:'start'}), 1)`); await step(1200); await take('rabisco-saco');
    for (const src of ['app', 'cards']){ await ev(`(startMode('rabisco'), G.cfg.src = '${src}', G.cfg.rounds = 1, G.cfg.dt = 0, G.cfg.gt = 0, act({t:'start'}), 1)`); await step(900); await take(`rabisco-palavra-${src}-1`); if (src === 'app') await S.H.click('[data-rs="peek"]'); await step(2200); await take(`rabisco-palavra-${src}-2`); }
    await ev(`(startMode('rabisco'), G.cfg.src = 'app', G.cfg.pick = 'choose', G.cfg.rounds = 1, G.cfg.dt = 0, G.cfg.gt = 0, act({t:'start'}), 1)`); await step(900); await S.H.click('[data-rs="peek"]'); await step(2200); await take('rabisco-palavra-escolhe');
    await ev(`(startMode('rabisco'), G.cfg.src = 'cards', G.cfg.pick = 'dice', G.cfg.rounds = 1, G.cfg.dt = 0, G.cfg.gt = 0, act({t:'start'}), 1)`); await step(900);
    await ev(`(gAll().forEach(id => rsAct(id, {t:'dealOk', w:'Tartaruga'}, id === myId())), gPush(), 1)`); await step(1800); await take('rabisco-desenho');
    const outros = `gAll().filter(id => id !== myId())`, faz = ids => ev(`(${ids}.forEach(id => { if (!G.done[id]) rsAct(id, G.step % 2 ? {t:'rsDraw', d: rsScribble()} : {t:'rsGuess', x:'Tartaruga marinha'}, false); }), gPush(), 1)`);
    await faz('[myId()]'); await step(1200); await take('rabisco-entregue'); await faz(outros); await step(1800); await take('rabisco-palpite');
    await faz('[myId()]'); await step(1000); await take('rabisco-palpite-entregue');
    for (let i = 0; i < 12 && await ev(`G.phase`) === 'step'; i++){ await faz('gAll()'); await step(1200); }
    await step(900); await take('rabisco-escolha'); await ev(`(act({t:'rsPick', i:0}), 1)`); await step(1300); await take('rabisco-verso');
    const S2 = await ev('G.S'); for (let k = 1; k <= S2 + 2; k++){ await ev(`(act({t:'rsNext'}), 1)`); await step(200); if (k === 2) await take('rabisco-vira'); await step(1500); await take(`rabisco-cartao-${k}`); }
    await ev(`(G.cfg.score = 'friend', gPush(), 1)`); await step(900); await take('rabisco-conta-amistosa'); await ev(`(G.cfg.score = 'comp', gPush(), 1)`); await step(3200); await take('rabisco-pontos'); await espera(S, 'rabisco-conta-espera');
    await ev(`(G.nb[G.ri].pg[1].t = '', G.nb[G.ri].pg[0].skip = true, G.rp = 1, gPush(), 1)`); await step(1800); await take('rabisco-branco-1'); await ev(`(act({t:'rsNext'}), 1)`); await step(1800); await take('rabisco-branco-2'); await ev(`(act({t:'rsNext'}), 1)`); await step(1800); await take('rabisco-branco-3');
    await ev(`(G.rdone = G.order.map((x, i) => i).slice(0, -1), G.ri = G.order.length - 1, G.rp = G.S + 2, gPush(), act({t:'rsNext'}), 1)`); await step(2500); await long('rabisco-placar');
    await ev(`(act({t:'rsRound'}), 1)`); await step(2000); await take('rabisco-fim-1'); await step(8000); await long('rabisco-fim-2');
    await resumo(S, 'rabisco');
  },
  async senha(S){
    const { ev, step, take, long } = S; await S.room(5); await S.quiet();
    await ev(`(startMode('senha'), 1)`); await S.H.waitForFunction(() => !!(window.PALAVRAS || window.__ev('typeof SSB !== "undefined" && SSB') || document.querySelector('script[src*="palavras"]'))); await S.H.waitForLoadState('networkidle'); await step(1500);
    await long('senha-regras'); await desc(S, 'senha'); await espera(S, 'senha-espera');
    await ev(`(ssLkOpen(), 1)`); await step(900); await take('senha-letra', { only: 'cel' }); await ev(`(MV.ssLk.look = 'plate', MV.ssLk.ctx = 'v', act({t:'ssCfg', k:'fit', v:'fill'}), ssLkDraw(), 1)`); await step(600); await take('senha-letra-letreiro', { only: 'cel' }); await ev(`(act({t:'ssCfg', k:'fit', v:'std'}), ssLkClose(true), 1)`); await step(500);
    await ev(`(Object.assign(G.cfg, {src:['app', 'bag'], bagN:2, bagEnd:'h'}), gPush(), 1)`); await step(600); await ev(`(modeEl.querySelector('[data-ssn="bagN"]').scrollIntoView({block:'start'}), 1)`); await step(200); await take('senha-regras-saco', { only: 'cel' });
    await ev(`(act({t:'ssStart'}), 1)`); await step(1500); await take('senha-saco'); await ev(`(G.pl.forEach((id, i) => gameAct(id, {t:'ssBagAdd', w: ['Rapadura', 'Pipa no poste', 'Vaga-lume', 'Rede na varanda', 'Bolo de fubá'][i]})), gPush(), 1)`); await step(2500); await take('senha-saco-meio');
    await ev(`(act({t:'ssBagClose'}), 1)`); await step(2400); await take('senha-saco-fecha');
    const lab = async (k, ms) => { await ev(`(L => { L.p = 6; })(LAB()), labRun('${k}'), 1`); await step(ms); };
    await lab('ssdraw', 1800); await take('senha-equipes-1'); await step(4000); await take('senha-equipes-2');
    const v = S.H.viewportSize(), vira = async d => { await S.H.setViewportSize(d ? { width: v.height, height: v.width } : v); await step(900); };
    for (const k of ['ssnt', 'ssplate', 'sstv', 'sslr']){ const testa = k === 'ssnt' || k === 'ssplate';
      await lab(k, 2500); if (k === 'ssnt') await take('senha-deite', { only: 'cel' }); if (testa) await vira(1);
      await take(`senha-${k}-conta`); await step(4500); await take(`senha-${k}-vez`); await ev(`(ssMark('o'), 1)`); await step(400); await take(`senha-${k}-acerto`); await step(700); await ev(`(ssMark('s'), 1)`); await step(400); await take(`senha-${k}-pulo`); await step(800);
      if (!testa){ await vira(1); await take(`senha-${k}-deitado`, { only: 'cel' }); } await vira(0); }
    await lab('ssvez', 3500); await long('senha-vez'); await ev(`(act({t:'ssContest', i:1}), 1)`); await step(900); await take('senha-contesta');
    await lab('ssscore', 4000); await long('senha-placar'); await lab('ssend', 4500); await take('senha-fim-1'); await step(7000); await long('senha-fim-2');
    for (const k of ['ssf3a', 'ssf3b', 'ssf3s']){ await lab(k, 5500); await take(`senha-${k}`); }
  },
  async impostor(S){
    const { ev, step, take, long } = S; await S.room(5); await S.quiet(); const toca = k => ev(`(modeEl.querySelector('[data-im="${k}"]').click(), 1)`);
    await ev(`(startMode('impostor'), 1)`); for (let i = 0; i < 100 && !await ev('typeof SSB !== "undefined" && !!SSB'); i++) await new Promise(r => setTimeout(r, 50));   // o banco vem de um arquivo: tempo de verdade
    await step(1500); await long('impostor-regras'); await desc(S, 'impostor'); await espera(S, 'impostor-espera');
    const lab = async (k, ms) => { await ev(`(L => { L.p = 6; })(LAB()), labRun('${k}'), 1`); await step(ms); };
    await lab('imintro', 2500); await take('impostor-entrada'); await lab('imcard', 2500); await take('impostor-carta'); await ev('(typeof hmOpen === "function" ? hmOpen() : 0, 1)'); await step(700); await take('impostor-controles', { only: 'cel' }); await ev('(typeof hmShut === "function" ? hmShut() : 0, 1)'); await step(500);
    for (const [k, a, b] of [['imclue', 3500], ['imnote', 1500, 1500], ['imwrite', 1500], ['imread', 6500], ['imhist', 3000], ['imdec', 3000], ['imvote', 2500], ['imhit', 5000, 7000], ['immis', 9500, 5000], ['imtie', 6500], ['imlast', 3000], ['imok', 3500, 3000], ['imno', 3500, 3000], ['imsum', 2500, 5000]]){ await lab(k, a); await take(`impostor-${k}`); if (b){ await step(b); await take(`impostor-${k}-2`); } }
    await ev('(typeof hmOpen === "function" ? hmOpen() : 0, 1)'); await step(600); await ev(`((document.querySelector('.hm [data-hm="pts"]') || document.createElement('i')).click(), 1)`); await step(600); await take('impostor-corrigir', { only: 'cel' }); await ev('(typeof hmShut === "function" ? hmShut() : 0, 1)'); await step(500);
    const v = S.H.viewportSize(); await S.H.setViewportSize({ width: v.height, height: v.width }); for (const k of ['imcard', 'imclue', 'imvote', 'imlast']){ await lab(k, 3000); await take(`impostor-${k}-deitado`, { only: 'cel' }); } await S.H.setViewportSize(v); await step(900);
    await lab('imend', 10000); await long('impostor-fim'); await resumo(S, 'impostor');
    // escolha das palavras: janela das categorias e saco preto
    await ev(`(startMode('impostor'), Object.assign(G.cfg, {src:['app', 'bag'], bagN:2}), gPush(), 1)`); await step(900); await ev(`(modeEl.querySelector('[data-mix="cats"]').click(), 1)`); await step(900); await take('impostor-categorias', { only: 'cel' }); await ev(`(mixCatClose(true), 1)`);
    await ev(`(act({t:'start'}), 1)`); await step(1500); await take('impostor-saco'); await ev(`(G.pl.forEach((id, i) => gameAct(id, {t:'ssBagAdd', w: ['Rapadura', 'Pipa no poste', 'Vaga-lume', 'Rede na varanda', 'Bolo de fubá'][i]})), gPush(), 1)`); await step(2500); await take('impostor-saco-meio');
    await ev(`(act({t:'ssBagClose'}), 1)`); await step(2400); await take('impostor-saco-fecha');
  },
  async cara(S){
    const { ev, step, take, long } = S; await S.room(5); await S.quiet(); const toca = k => ev(`(modeEl.querySelector('[data-im="${k}"]').click(), 1)`);
    await ev(`(startMode('cara'), caBank(), 1)`); for (let i = 0; i < 100 && !await ev('!!CAB'); i++) await new Promise(r => setTimeout(r, 50));
    await step(1500); await long('cara-regras'); await desc(S, 'cara'); await espera(S, 'cara-espera');
    const lab = async (k, ms) => { await ev(`(L => { L.p = 6; })(LAB()), labRun('${k}'), 1`); await step(ms); };
    for (const [k, a, b] of [['caask', 2000, 3500], ['capimeu', 7000], ['capass', 5000], ['cahand', 8500], ['caone', 9500], ['catie', 9500], ['canone', 7500], ['cascore', 4000]]){ await lab(k, a); await take(`cara-${k}`); if (b){ await step(b); await take(`cara-${k}-2`); } }
    await ev('(typeof hmOpen === "function" ? hmOpen() : 0, 1)'); await step(700); await take('cara-controles', { only: 'cel' }); await ev('(typeof hmShut === "function" ? hmShut() : 0, 1)'); await step(500);
    const v = S.H.viewportSize(); await S.H.setViewportSize({ width: v.height, height: v.width }); for (const k of ['caask', 'capimeu', 'caone', 'cascore']){ await lab(k, 9500); await take(`cara-${k}-deitado`, { only: 'cel' }); } await S.H.setViewportSize(v); await step(900);
    await lab('caend', 10000); await long('cara-fim'); await resumo(S, 'cara');
    await ev(`(startMode('cara'), Object.assign(G.cfg, {src:['app', 'bag'], bagN:2}), gPush(), act({t:'start'}), 1)`); await step(1500); await take('cara-saco'); await ev(`(G.pl.forEach((id, i) => gameAct(id, {t:'ssBagAdd', w: CA_BOTQ[i]})), gPush(), 1)`); await step(2500); await take('cara-saco-meio');
  },
  async traco(S){
    const { ev, step, take, long } = S; await S.room(5); await S.quiet();
    await ev(`(startMode('traco'), ssBank(), 1)`); await step(1800); await long('traco-regras'); await desc(S, 'traco'); await espera(S, 'traco-espera');
    const lab = async (k, ms) => { await ev(`(L => { L.p = 6; })(LAB()), labRun('${k}'), 1`); await step(ms); };
    for (const [k, a] of [['tcvez', 4500], ['tcvivo', 9000], ['tcquase', 5000], ['tchit', 6500], ['tcall', 11000], ['tczero', 7000]]){ await lab(k, a); await take(`traco-${k}`); }
    const v = S.H.viewportSize(); await S.H.setViewportSize({ width: v.height, height: v.width }); for (const k of ['tcvez', 'tcquase', 'tcall']){ await lab(k, 11000); await take(`traco-${k}-deitado`, { only: 'cel' }); } await S.H.setViewportSize(v); await step(900);
    await lab('tcend', 10000); await long('traco-fim'); await resumo(S, 'traco');
  },
};
/* as descrições das opções (od-), abertas e fechadas de novo */
async function desc(S, m){ const t = () => S.ev(`((modeEl.querySelector('[data-od],[data-cx="help"],[data-im="desc"]') || document.createElement('i')).click(), 1)`), ab = k => m === 'stop' ? S.ev(`(MV.tab = '${k}', renderMode(), 1)`) : 0, era = m === 'stop' ? await S.ev('MV.tab') : '';
  await ab('rules'); await t(); await S.step(600); await S.long(`${m}-regras-descricoes`); await t(); await ab(era); await S.step(600); }
async function resumo(S, m){ await S.ev(`(openPv(gAll()[1]), 1)`); await S.step(900); await S.long(`${m}-resumo`); await S.ev(`(closeSheet(), 1)`); await S.step(500);
  await S.ev(`(openSheet('room', 'placar'), 1)`); await S.step(900); await S.take(`${m}-sala-placar`, { only: 'cel' }); await S.ev(`(closeSheet(), 1)`); await S.step(500); }

module.exports = { MODOS, ROTEIRO, abrir };
