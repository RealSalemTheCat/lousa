// Fila da mesa (avq): avatar, anel e selo de voto de cada um sem encostar no vizinho, com 2 a 16 jogadores.
// Uso: node tests/filas.js [con|stop] [celular|tv]   (sem nada: os dois jogos, nos dois lugares; MESAS=2,8,16; quadros tests/out/fila-*.png)
// Todos votam (metade Vale, metade Não vale) e, na Adedonha, várias respostas são iguais (vários anéis de autor lado a lado).
// Falha com ENCOSTA (menos de 1,5 px entre duas pessoas), SAI (alguém fora do palco), CARTA (a fila em cima da carta), SUMIU, VOTOS (selo faltando), SUMIU, VOTOS (selo faltando), PEQUENO (avatar com menos de 15 px)
// e PILHA (votos ou iguais uns por cima dos outros).
const { launch, phone, URL, OUT, wait } = require('./lib');
const [,, jogo = '', onde = ''] = process.argv, MESAS = (process.env.MESAS || '2,3,5,8,9,11,16').split(',').map(Number), bad = [];
const MEDE = `((tv, VOTOS) => {
  const box = document.querySelector((tv ? '#tv ' : '') + '.avq'), out = []; if (!box || box.getBoundingClientRect().width < 20) return ['SUMIU a fila'];
  const sc = box.getBoundingClientRect().width / box.offsetWidth, C = e => { const r = e.getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2}; };
  // cada pessoa vira círculos: avatar com o anel e o selo com o contorno dele
  const P = [...box.children].map(e => { const m = e.querySelector('.mav'); if (!m) { const r = e.getBoundingClientRect(); return {n: '+N', c: [{x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2}]}; }
    const k = m.getBoundingClientRect().width / m.offsetWidth, a = C(m), ring = Math.max(0, ...[...getComputedStyle(m).boxShadow.matchAll(/([\\d.]+)px(?=,|$)/g)].map(x => +x[1])), cs = getComputedStyle(e, '::after'), b = e.querySelector('.avq-b'), c = [{x: a.x, y: a.y, r: a.r + ring * k}];
    if (a.r * 2 / sc < 15) out.push('PEQUENO ' + (a.r * 2 / sc).toFixed(1));
    if (b){ const q = C(b); c.push({x: q.x, y: q.y, r: q.r + 2 * k}); }
    else if (cs.content !== 'none' && cs.content !== 'normal'){ const er = e.getBoundingClientRect(), w = parseFloat(cs.width); c.push({x: er.left + (parseFloat(cs.left) + w / 2) * k, y: er.top + (parseFloat(cs.top) + w / 2) * k, r: (w / 2 + 2) * k}); }
    return {n: e.dataset.k || e.dataset.ao, c}; });
  // todos os votos dados aparecem (o Conexões mostra no máximo 8 pessoas; o resto fica no +N)
  const nv = tv || VOTOS < 0 ? 0 : P.filter(p => p.c.length > 1).length; if (nv < Math.min(VOTOS, 6)) out.push('VOTOS ' + nv + ' de ' + VOTOS);
  let min = 99; for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) for (const a of P[i].c) for (const b of P[j].c) min = Math.min(min, (Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r) / sc);
  if (min < 1.5) out.push('ENCOSTA ' + min.toFixed(1) + 'px');
  const st = box.closest('.cxstage,.adx-st').getBoundingClientRect(), card = document.querySelector((tv ? '#tv ' : '') + '.cxfocus,.adx-cd'), ct = card ? card.getBoundingClientRect().top : 1e9;
  for (const p of P) for (const c of p.c){ if (c.x - c.r < st.left - .5 || c.x + c.r > st.right + .5) out.push('SAI'); if (c.y + c.r > ct + .5) out.push('CARTA ' + ((c.y + c.r - ct) / sc).toFixed(1)); }
  return [...new Set(out)].concat(min < 99 ? ['~' + min.toFixed(1)] : []);
})`;
// grupos soltos (quem votou na TV e quem escreveu igual): ninguém por cima de ninguém
const PILHA = `(sel => { const out = []; document.querySelectorAll(sel).forEach(g => { const a = [...g.querySelectorAll('.mav,.tv-av')].map(e => e.getBoundingClientRect()); for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (Math.hypot(a[i].x - a[j].x, a[i].y - a[j].y) < a[i].width) out.push('PILHA ' + g.className); }); return [...new Set(out)]; })`;
(async () => {
  const b = await launch();
  const start = async (H, j, n) => {
    await H.ev(`(simStart(${n - 1}), botThink = () => {}, 1)`); await wait(500 + n * 60);
    await H.ev(`startMode('${j}')`); await wait(300);
  };
  const votar = async (H, j) => {
    if (j === 'stop'){
      await H.ev(`(Object.assign(G.cfg, {review:'player', order:'alpha', time:0, rep:5, uniq:10, ncat:3}), G.letter = 'B', act({t:'start'}), 1)`); await wait(5200); await H.ev(`(act({t:'go'}), 1)`); await wait(500);
      // quem escreveu igual fica na fila lado a lado; sobra pelo menos um para votar
      await H.ev(`(G.letter = 'B', gAll().forEach((id, i, a) => { G.ans[id] = {0: i % 2 || a.length < 3 && i ? 'Bahia' : 'Bz' + i, 1:'Bola' + i, 2:'Bia' + i}; }), MV.ans = G.ans[myId()], stopNow(gAll()[1]), 1)`); await wait(4800);
      await H.ev(`(hostClear(voteAdvT), voteAdvT = 0, voteAdvSi = -1, G.si = G.seq.findIndex(x => !x.recap && x.ci === 0 && G.ans[x.id][0] === 'Bahia'), G.pi = G.si, gPush(), 1)`); await wait(900);
      // todos menos um: a votação não fecha e a tela para
      await H.ev(`(() => { const it = G.seq[G.si], g = voteGroup(it.ci, it.id), v = gAll().filter(x => !g.includes(x)); v.slice(0, v.length > 1 ? -1 : 1).forEach((id, i) => gameAct(id, {t:'vote', k: it.id + '|' + it.ci, v: i % 2 ? -1 : 1})); return 1; })()`);
    } else {
      await H.ev(`(act({t:'cfg', k:'rev', v:'auto'}), act({t:'cfg', k:'vote', v:'all'}), act({t:'start'}), 1)`); await wait(4200); await H.ev(`(act({t:'go'}), 1)`); await wait(500);
      await H.ev(`(gAll().forEach((id, i) => { G.ans[id] = Array(10).fill('Resposta ' + i); }), MV.cxa = G.ans[myId()], cxCollect(), 1)`);
      for (let i = 0; i < 60 && !(await H.ev(`!!(G.cur && G.cur.st === 'vote')`)); i++) await wait(150);
      await H.ev(`(() => { const v = G.cur, ids = gAll().filter(x => x !== v.id); ids.slice(0, ids.length > 1 ? -1 : 0).forEach((id, i) => gameAct(id, {t:'vote', v: i % 2 ? -1 : 1})); return 1; })()`);
    }
    await wait(900);
  };
  const cel = async (j, n, w, h) => {
    const H = await phone(b, {scheme: w === 360 ? 'light' : 'dark', ctx: {viewport: {width: w, height: h}}}); await start(H, j, n); await votar(H, j);
    const r = [...await H.evaluate(`${MEDE}(false, ${n < 3 ? 1 : j === 'con' ? n - 2 : Math.ceil(n / 2) - 1})`), ...await H.evaluate(`${PILHA}('.vtc-av.sp')`)], e = r.filter(x => x[0] !== '~');
    console.log(`${j} celular ${w} mesa ${n}`, r.join(' ')); if (e.length) bad.push(`${j} ${w} n${n}: ${e.join(', ')}`); if (H.errs.length) bad.push('erro ' + H.errs[0]);
    await H.screenshot({path: `${OUT}/fila-${j}-${w}-${n}.png`, clip: {x: 0, y: 0, width: w, height: Math.min(h, 640)}}); await H.context().close();
  };
  const tv = async (j, n) => {
    const H = await phone(b, {}), T = await (await b.newContext({viewport: {width: 1845, height: 955}})).newPage(); T.errs = []; T.on('pageerror', e => T.errs.push(e.message)); await T.goto(URL + '#telao'); await wait(900);
    const te = x => T.evaluate(x => window.__ev(x), x); await start(H, j, n);
    await H.ev(`(NET.code = '4821', window.__q = [], NET.peers.set('tvp', {open:true, st:'idle', card:null, close(){}, send(o){ window.__q.push(JSON.stringify(o)); }}), hostMsg(NET.peers.get('tvp'), {k:'hello', p:{id:'tvX', name:'Telão', tv:true}}), 1)`);
    await te(`(TV.pair && (() => { const P = TV.pair; TV.pair = null; if (TVC.R) TVC.R.unsub('p/' + P.code); })(), NET.role = 'guest', NET.host = {open:true, send(){}}, NET.code = '4821', NET.rules = {rev:'together', rvl:'count'}, 1)`);
    let run = true; (async () => { while (run){ try { const q = await H.ev(`(() => { const q = window.__q || []; window.__q = []; const p = NET.peers.get('tvp'); if (p){ p.seen = Date.now(); p.open = true; } return q; })()`); if (q.length) await te(`(${JSON.stringify(q)}).forEach(x => guestMsg(JSON.parse(x))), 1`); } catch (e){} await wait(60); } })();
    await votar(H, j); await wait(1200);
    // na TV a fila da mesa só existe no Conexões; na Adedonha quem votou fica ao lado
    const r = [...(j === 'con' ? await T.evaluate(`${MEDE}(true, -1)`) : []), ...await T.evaluate(`${PILHA}('.tvst-av,.vtc-av.sp')`)], e = r.filter(x => x[0] !== '~');
    console.log(`${j} tv mesa ${n}`, r.join(' ')); if (e.length) bad.push(`${j} tv n${n}: ${e.join(', ')}`); if (H.errs.length || T.errs.length) bad.push('erro ' + [...H.errs, ...T.errs][0]);
    await T.screenshot({path: `${OUT}/fila-${j}-tv-${n}.png`}); run = false; await wait(150); await H.context().close(); await T.context().close();
  };
  const L = []; for (const j of ['con', 'stop']) if (!jogo || jogo === j) for (const n of MESAS){ if (onde !== 'tv') for (const [w, h] of [[320, 568], [360, 640], [412, 839]]) L.push(() => cel(j, n, w, h)); if (onde !== 'celular') L.push(() => tv(j, n)); }
  await Promise.all([0, 1, 2, 3].map(async () => { while (L.length) await L.shift()(); }));
  console.log('com problema:', JSON.stringify(bad)); await b.close(); process.exit(bad.length ? 1 : 0);
})();
