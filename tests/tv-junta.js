// Junta 5 no Telão: sorteio, escrita, revelação, votação, dúvida, match e par fechado, com mesas de tamanhos diferentes, deitado e em pé.
// Falha com MAIS (o “+” encosta num conceito ou sai do meio), SAI (peça fora do palco), CORTA (texto maior que a caixa), COBRE (bloco por cima de bloco), VOTOS (rosto faltando na votação) e ERRO.
// Uso: node tests/tv-junta.js   (TELAS=1366x650,1920x1080,800x1280  MESAS=2,8,16  CENAS=voto,lista  FOTOS=1  P=prefixo das fotos)
const { launch, hostTv, wait, done } = require('./lib');
const lst = (k, d) => (process.env[k] || d).split(','), TELAS = lst('TELAS', '1366x650,1920x1080,800x1280'), MESAS = lst('MESAS', '2,8,16').map(Number), P = process.env.P || 'tvj';
const NM = ['Maria Eduarda', 'Ana', 'Beto Carvalho', 'Caju', 'Duda', 'Enzo Gabriel', 'Fafá', 'Gui', 'Heloísa', 'Iago', 'Juju', 'Kiko', 'Lara', 'Bernadete Luz', 'Nina', 'Otávio', 'Pepe'];
const WD = ['Avião', 'Torre de controle', 'Castelo mal-assombrado', 'Hogwarts', 'Chapéu', 'Merlin', 'Escola de magia e bruxaria', 'Pedra'];
// pares de larguras bem diferentes: é onde o "+" saía do meio
const base = `(() => { cxClearLater(); hostClear(cxT); const o = gPlayers().map(p => p.id), n = o.length, W = ${JSON.stringify(WD)}; window.__o = o; window.__W = W;
  o.forEach((id, i) => { G.ans[id] = Array(10).fill(W[i % 8]); }); Object.assign(G, {phase:'reveal', order:o, ord:o.slice(), tick:G.tick || 0, gseq:G.gseq || 0, curN:G.curN || 0, cur:null, pend:false, groups:[]}); G.cfg.rev = 'tap'; G.cfg.vote = 'live';
  window.__g = (t, who, bad) => ({id: ++G.gseq, t, key: cxKey(t), who, bad: !!bad, ts: ++G.tick}); return 1; })()`;
const cur = (st, x) => `Object.assign(G.cur, {st:'${st}', at:Date.now()${x ? ', ' + x : ''}}), gPush(), 1`;
const flip = `G.cur = {id: window.__o[G.ri], t: G.ans[window.__o[G.ri]][G.pi], key:'k' + G.ri, st:'flip', at:Date.now(), n: ++G.curN}, gPush(), 1`;
const pi = (p, ri, gs) => `(${base}, G.pi = ${p}, G.ri = Math.min(${ri}, window.__o.length - 1), G.groups = (${gs || '[]'}), gPush(), 1)`;
const some = `window.__o.slice(0, Math.min(5, window.__o.length - 1)).map((id, i) => window.__g(window.__W[(i + 1) % 8], [id], i === 2))`;
const CENAS = {
  escrita: [[`(G.phase = 'write', G.cfg.time = 120, startTimer(120000), G.done = [gPlayers()[1].id], gPush(), 1)`, 1800]],
  vez: [['stopTimer(), 1', 50], [pi(0, 1, `[window.__g('Avião', [window.__o[0]])]`), 1800]],
  voto: [[pi(3, 5, some), 700], [`(${flip})`, 1100], [`(${cur('vote', `yes:window.__o.filter((x, i) => i % 3 === 0 || x === G.cur.id), no:window.__o.filter((x, i) => i % 3 === 1 && x !== G.cur.id)`)})`, 1200]],
  contesta: [[pi(5, 1, some), 700], [`(G.cfg.vote = 'contest', ${flip})`, 1100], [`(${cur('vote', `yes:[], no:[window.__o[0]], dl:Date.now() + 5000`)})`, 1200]],
  duvida: [[pi(6, 1, some), 700], [`(${flip})`, 1100], [`(${cur('ask', `ask:{why:'used', t:'Castelos mal-assombrados', l:'Mago + Edificação', r:1}`)})`, 900]],
  vale: [[pi(7, 1, some), 700], [`(${flip})`, 1100], [`(${cur('verdict', 'ok:true')})`, 700]],
  naovale: [[pi(8, 1, some), 700], [`(${flip})`, 1100], [`(${cur('verdict', 'ok:false')})`, 1100]],
  match: [[pi(1, 99, `[window.__g('Avião', window.__o.slice(0, -1))]`), 700], [`(${flip})`, 1100], [`(${cur('match', 'gi:0')})`, 1700]],
  lista: [[pi(2, 99, `[window.__g('Avião', window.__o.slice(0, Math.ceil(window.__o.length / 2))), ...window.__o.slice(Math.ceil(window.__o.length / 2)).map((id, i) => window.__g(window.__W[i % 8], [id], i === 1))]`), 60], ['(G.pend = true, G.ri = window.__o.length, gPush(), 1)', 1500]],
};
const MEDE = `((() => { const out = [], sc = document.querySelector('.tv-scw:not(.out) .tv-sc'), M = document.querySelector('.tv-main').getBoundingClientRect(), r = e => e.getBoundingClientRect(), n = e => String(e.className).split(' ')[0] + ' "' + e.textContent.trim().slice(0, 18) + '"', q = s => [...sc.querySelectorAll(s)].filter(e => r(e).width && getComputedStyle(e).visibility !== 'hidden');
  document.getAnimations().forEach(a => { try{ if (sc.contains(a.effect.target) && a.effect.getTiming().iterations === 1) a.finish(); }catch(e){} });   // aparelho de teste lento: mede no lugar final
  const over = (a, b, g) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > g && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > g;
  // o "+" fica entre os dois conceitos, com o mesmo vão dos dois lados
  q('.cxknot,.tvx-plus').forEach(e => { const a = r(e.previousElementSibling), b = r(e.nextElementSibling), m = r(e), x = m.left - a.right, y = b.left - m.right; if (x < 2 || y < 2 || Math.abs(x - y) > 2) out.push('MAIS ' + x.toFixed(0) + '/' + y.toFixed(0)); });
  // e todos os "+" de uma coluna na mesma linha
  ['.tvrp', '.tvx-col'].forEach(s => q(s).forEach(c => { const l = [...c.querySelectorAll('.tvx-plus')].map(e => r(e).left); if (l.length && Math.max(...l) - Math.min(...l) > 1) out.push('MAIS desalinhado'); }));
  q('.cxmc,.tvx-die,.cxstage,.cxg,.tvcx-qi,.tvcx-vm,.cxrow').forEach(e => { const b = r(e); if (b.left < 0 || b.right > innerWidth || b.top < M.top - 1 || b.bottom > M.bottom + 1) out.push('SAI ' + n(e)); });
  q('.cxmc-b,.tvx-die-b,.cxg-t,.cxg-s,.tvcx-qn,.cxans-t,.cxask-q,.cxask-s').forEach(e => { if (e.scrollWidth > e.clientWidth + 1.5) out.push('CORTA ' + n(e)); });
  const B = q('.tvcxt,.cxstage,.cxlh,.cxg,.tvcx-qi'); B.forEach((a, i) => B.slice(i + 1).forEach(b => { if (over(r(a), r(b), 1)) out.push('COBRE ' + n(a) + ' ' + n(b)); }));
  q('.cxg').forEach(g => { const L = [...g.querySelectorAll('.avs,.w,.pts')]; L.forEach((a, i) => L.slice(i + 1).forEach(b => { if (over(r(a), r(b), 1)) out.push('COBRE na lista ' + n(b)); })); });
  const t = sc.querySelector('.cxtally.on'), a = sc.querySelector('.tvcx-fi'); if (t && a && r(a).bottom > r(t).top + 1) out.push('COBRE a resposta e os votos'); if (t && a && r(a).top < r(sc.querySelector('.cxstage')).top + 4) out.push('SAI a resposta da carta');
  const v = G.cur && G.cur.st === 'vote' ? G.cur : null; if (v && t){ const e = G.cfg.vote === 'contest' ? v.no.length : v.yes.length + v.no.length, k = q('.tvcx-vm').length; if (k !== e) out.push('VOTOS ' + k + ' de ' + e); }
  return out; })())`;
(async () => { const b = await launch(), pages = [], bad = [], quer = process.env.CENAS ? lst('CENAS') : Object.keys(CENAS);
  await Promise.all(TELAS.flatMap(t => MESAS.map(n => [t, n])).map(async ([tela, n]) => { const [w, h] = tela.split('x').map(Number), { H, T, end } = await hostTv(b, { n: 0, w, h }); pages.push(H, T);
    await H.ev(`(botThink = () => {}, P().name = 'Ítalo', BOT_NAMES.splice(0, BOT_NAMES.length, ...${JSON.stringify(NM)}), 1)`); for (let i = 1; i < n; i++) await H.ev('(simAddBot(), 1)');
    await wait(600 + n * 60); await H.ev(`(startMode('con'), 1)`); await wait(400); await H.ev(`(act({t:'start'}), 1)`); await wait(300); await H.ev(`(G.roll.face = [0, 1, 2, 3, 4].map(k => { let b = 0; for (let f = 0; f < 6; f++) { G.roll.face[k] = f; const L = cxWord(k).length; if (k % 2 ? L > b : f === 0 || L < b) b = L, window.__f = f; } return window.__f; }), gPush(), 1)`); await wait(3600);
    const tag = `${tela} ${n}j `, foto = async c => { if (process.env.FOTOS) await T.shot(`${P}-${tela}-${String(n).padStart(2, 0)}-${c}`); const l = await T.ev(MEDE); if (l.length) bad.push(tag + c + ': ' + l.slice(0, 6).join(' | ')); };
    if (quer.includes('sorteio') || !process.env.CENAS) await foto('sorteio');
    await H.ev(`(act({t:'go'}), 1)`); await wait(500);
    for (const c of quer){ if (!CENAS[c]) continue; for (const [x, ms] of CENAS[c]){ await H.ev(x); await wait(ms); } await foto(c); }
    await end(); }));
  bad.sort().forEach(x => console.log('  ' + x)); console.log('com problema:', bad.length); await done(b, bad.length ? [...pages, { errs: ['telão do Junta 5'] }] : pages, 'tv-junta'); })().catch(e => { console.log(e); process.exit(1); });
