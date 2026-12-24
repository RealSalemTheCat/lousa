// Escrita da Adedonha no Telão com mesa cheia e muitas categorias: de 2 a 16 jogadores, de 1 a 15 categorias, com e sem relógio, deitado e em pé.
// Falha com CORTA (texto maior que a caixa dele), SAI (peça fora do palco), ENCOSTA (blocos ou linhas por cima uns dos outros), MIUDO (letra pequena demais para ler de longe), VAZIO (sobra palco demais sem uso) e ESCALA (a cena precisou encolher inteira).
// Uso: node tests/tv-cheia.js   (TELAS=1366x768,800x1280  MESAS=2,5,9,16  CATS=1,4,8,12,15  FOTOS=1)
const { launch, hostTv, wait, done } = require('./lib');
const TELAS = (process.env.TELAS || '1366x768,800x1280').split(','), MESAS = (process.env.MESAS || '2,5,9,16').split(',').map(Number), CATS = (process.env.CATS || '1,4,8,12,15').split(',').map(Number);
const NM = ['Maria Eduarda', 'Ana', 'Beto Carvalho', 'Caju', 'Duda', 'Enzo Gabriel', 'Fafá', 'Gui', 'Heloísa', 'Iago', 'Juju', 'Kiko', 'Lara', 'Bernadete Luz', 'Nina', 'Otávio Augusto', 'Pepe'];
const CT = ['Nome', 'Animal', 'Cidade, estado ou país', 'Fruta, verdura ou legume', 'Objeto', 'Cor', 'Marca', 'Profissão', 'Filme, série ou desenho', 'Parte do corpo', 'Comida', 'Cantor, cantora ou banda', 'Meu chefe é', 'Time ou esporte', 'Coisa que tem na praia'];
const MEDE = `(() => { const out = [], sc = document.querySelector('.tv-scw:not(.out) .tv-sc'), M = document.querySelector('.tv-main').getBoundingClientRect(), H = innerHeight, r = e => e.getBoundingClientRect(), n = e => String(e.className).split(' ')[0] + ' "' + e.textContent.trim().slice(0, 18) + '"';
  document.getAnimations().forEach(a => { try{ if (sc.contains(a.effect.target) && a.effect.getTiming().iterations === 1) a.finish(); }catch(e){} });
  const tf = new DOMMatrix(getComputedStyle(sc).transform).a; if (tf < .99) out.push('ESCALA ' + tf.toFixed(2));
  sc.querySelectorAll('.tvst-ch,.tvst-ct,.tvr-nm,.tvr-n,.tvst-cn,.tvr-pt').forEach(e => { if (e.scrollWidth > e.clientWidth + 1.5 && getComputedStyle(e).display !== 'inline') out.push('CORTA ' + n(e)); const q = r(e); if (q.bottom > M.bottom + 1 || q.top < M.top - 1 || q.right > innerWidth || q.left < 0) out.push('SAI ' + n(e)); const f = parseFloat(getComputedStyle(e).fontSize) / Math.min(innerWidth, innerHeight * 1.05); if (f < (e.matches('.tvr-pt,.tvst-cn') ? .013 : .0165)) out.push('MIUDO ' + n(e) + ' ' + (f * 100).toFixed(2)); });
  const over = (a, b, g) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > -g;
  const B = [...sc.children].filter(e => r(e).width); B.forEach((a, i) => B.slice(i + 1).forEach(b => { if (over(r(a), r(b), 4)) out.push('ENCOSTA ' + n(a) + ' ' + n(b)); }));
  for (const s of ['.tvst-c', '.tvr']){ const L = [...sc.querySelectorAll(s)]; L.forEach((a, i) => L.slice(i + 1).forEach(b => { if (over(r(a), r(b), -1)) out.push('ENCOSTA ' + n(a) + ' ' + n(b)); })); }
  const c = sc.querySelector('.tvst-cats'), g = sc.querySelector('.tvst-cg'); if (g && r(g).bottom > r(c).bottom + 1) out.push('SAI categorias ' + Math.round(r(g).bottom - r(c).bottom));
  const bot = Math.max(...B.map(e => r(e).bottom)); if (M.bottom - bot > M.height * .12) out.push('VAZIO embaixo ' + Math.round((M.bottom - bot) / M.height * 100) + '%');
  return out; })()`;
(async () => { const b = await launch(), pages = [], bad = [];
  await Promise.all(TELAS.map(async tela => { const [w, h] = tela.split('x').map(Number);
    for (const n of MESAS){ const { H, T, end } = await hostTv(b, { n: 0, w, h }); pages.push(H, T);
      await H.ev(`(BOT_NAMES.splice(0, BOT_NAMES.length, ...${JSON.stringify(NM)}), 1)`); for (let i = 1; i < n; i++) await H.ev(`(simAddBot(), 1)`);
      await wait(500 + n * 60); await H.ev(`(startMode('stop'), 1)`); await wait(300); await H.ev(`(act({t:'start'}), 1)`); await wait(300); await H.ev(`(act({t:'go'}), 1)`); await wait(400);
      let rd = 2; for (const nc of CATS) for (const tm of nc === CATS[1] || nc === CATS[CATS.length - 1] ? [1, 0] : [1]){ rd++;
        await H.ev(`(G.phase = 'play', G.round = ${rd}, G.letter = 'M', G.cfg.time = ${tm * 90}, G.final = ${JSON.stringify(CT.slice(0, nc))}, gPlayers().forEach((p, i) => G.totals[p.id] = [45, 140, 65, 30, 220, 55][i % 6]), G.full = [], ${tm ? 'startTimer(90000)' : 'stopTimer()'}, gPush(), 1)`);
        await T.ev(`(TV.prog = Object.fromEntries(tvIds().map((id, i) => [id, i % (${nc} + 1)])), tvRender(), 1)`); await wait(2300);
        const l = await T.ev(MEDE), tag = `${tela} ${n}j ${nc}c${tm ? '' : ' sem relógio'}`; if (l.length) bad.push(tag + ': ' + l.slice(0, 5).join(' | ') + (l.length > 5 ? ' +' + (l.length - 5) : ''));
        if (process.env.FOTOS) await T.shot(`tvch-${tela}-${String(n).padStart(2, 0)}-${String(nc).padStart(2, 0)}${tm ? '' : 's'}`); }
      await end(); } }));
  bad.sort().forEach(x => console.log('  ' + x)); console.log('com problema:', bad.length); await done(b, bad.length ? [...pages, {errs: ['tela cheia']}] : pages, 'tv-cheia'); })().catch(e => { console.log(e); process.exit(1); });
