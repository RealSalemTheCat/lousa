// Proporção das senhas (Super Senha) e das palavras (Impostor): faixas, sorteio, janela das categorias e o saco preto do Impostor.
// Uso: node tests/proporcao.js [faixas|sorteio|saco|all]   (SCH=light, CEL=360x740, FOTOS=1)
// Falha com: SOMA (as faixas não somam 100), ARRASTA, TOQUE, PADRAO (ligou ou desligou algo), IGUAL, NUMERO, TECLA, ULTIMA, PESO, FLUI, SORTEIO (a proporção não saiu),
// VAZOU (a palavra do saco chegou a quem não escreveu), PROPRIA (saiu a palavra do impostor), VOLTA, TELAO, FIM, LARGO, ERRO.
const { pair, launch, phone, wait } = require('./netlib'), { room, done } = require('./lib');
const QUAL = process.argv[2] || 'all', sch = process.env.SCH || 'dark', [CW, CH] = (process.env.CEL || '360x740').split('x').map(Number), FOTOS = !!process.env.FOTOS, bad = [], no = (k, x = '') => { bad.push(`${k} ${x}`); console.log('  falhou:', k, x); };
const till = async (P, x, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms){ if (await P.ev(`!!(${x})`)) return true; await wait(80); } return false; };
const CASE = {
  async faixas(b){
    const L = []; for (const m of ['senha', 'impostor']){
      const H = await phone(b, {scheme: sch}); L.push(H); await H.setViewportSize({width: CW, height: CH}); await room(H, 4); await H.ev(`(startMode('${m}'), ssBank(), 1)`); await wait(1200);
      const cfg = k => H.ev(`JSON.stringify(G.cfg.${k})`).then(JSON.parse), fx = (g, i) => H.locator(`[data-mixg="${g}"] .mix-l`).nth(i), D0 = await cfg('diff'), T0 = await cfg('tipo');
      const conf = async o => { for (const k of ['wd', 'wt']){ const v = await cfg(k); if (v.reduce((a, c) => a + c, 0) !== 100) no('SOMA', `${m} ${o} ${v}`); } const w = await H.ev(`(e => e.scrollWidth - e.clientWidth)(document.querySelector('.mode .mb'))`); if (w > 1) no('LARGO', `${m} ${o} ${w}px`); };
      await fx('d', 0).scrollIntoViewIfNeeded(); await H.evaluate(() => document.querySelector('[data-mixg="d"]').scrollIntoView({block: 'center'})); await conf('ao abrir');
      const box = async (g, i) => fx(g, i).boundingBox(), arrasta = async (g, i, f) => { const r = await box(g, i), y = r.y + r.height / 2; await H.mouse.move(r.x + r.width * .3, y); await H.mouse.down(); for (let k = 1; k <= 8; k++) await H.mouse.move(r.x + r.width * (.3 + f * k / 8), y); await H.mouse.up(); await wait(350); };
      let a = await cfg('wd'); await arrasta('d', 0, .25); let v = await cfg('wd'); if (v[0] < a[0] + 15 || v[0] > a[0] + 30) no('ARRASTA', `${m} ${a} → ${v}`); if ('' + await cfg('diff') !== '' + D0) no('ARRASTA', 'ligou ou desligou'); await conf('arrastando');
      // toque no nome liga a que estava desligada; de novo, desliga
      const toca = async (g, i, f = .2) => { const r = await box(g, i); await H.mouse.click(r.x + r.width * f, r.y + r.height / 2); await wait(350); };
      await toca('d', 2); v = await cfg('wd'); if (!v[2] || !(await cfg('diff')).includes(3)) no('TOQUE', `${m} não ligou ${v}`); await conf('três ligadas'); if (FOTOS) await H.shot(`prop-${m}-${sch}`);
      // Igualar e Padrão só mexem na porcentagem
      const lk = (g, k) => H.evaluate(([g, k]) => document.querySelector(`[data-mix="${k}"][data-g="${g}"]`).click(), [g, k]).then(() => wait(350));
      await lk('d', 'eq'); v = await cfg('wd'); if (Math.max(...v) - Math.min(...v) > 1) no('IGUAL', `${m} ${v}`); await conf('igualar'); await lk('d', 'pad'); if ((await cfg('diff')).length !== 3) no('PADRAO', m); await conf('padrão');
      await toca('d', 0); if ((await cfg('diff')).includes(1)) no('TOQUE', `${m} não desligou`); await lk('d', 'pad'); if ('' + await cfg('diff') !== '2,3') no('PADRAO', `${m} religou ${await cfg('diff')}`); await conf('padrão com duas');
      // a última não desliga
      await toca('d', 1); await toca('d', 2); if ('' + await cfg('diff') !== '3') no('ULTIMA', `${m} ${await cfg('diff')}`); await conf('uma só'); await toca('d', 1); await toca('d', 0);
      // número digitado e teclado
      await fx('t', 0).scrollIntoViewIfNeeded(); { const r = await fx('t', 0).locator('.mix-n').first().boundingBox(); await H.mouse.click(r.x + r.width / 2, r.y + r.height / 2); await wait(400); }
      const i = H.locator('input[inputmode="numeric"]:visible').last(); if (!await i.count()) no('NUMERO', `${m} não abriu`); else { await i.fill('62'); await H.keyboard.press('Enter'); await wait(500); if ((await cfg('wt'))[0] !== 62) no('NUMERO', `${m} ${await cfg('wt')}`); } await conf('número');
      await fx('t', 0).focus(); await H.keyboard.press('ArrowRight'); await wait(300); if ((await cfg('wt'))[0] <= 62) no('TECLA', `${m} ${await cfg('wt')}`); await conf('teclado');
      // janela das categorias: um toque em cada, e o que está ligado não se perde
      await H.evaluate(() => document.querySelector('[data-mix="cats"]').click()); await wait(500); await H.evaluate(() => { const S = document.querySelectorAll('#mixCw .seg button'), C = document.querySelectorAll('#mixCw [data-cat]'); S[1].click(); C[1].click(); S[2].click(); C[3].click(); S[0].click(); C[5].click(); }); await wait(300); if (FOTOS) await H.shot(`prop-${m}-${sch}-cats`);
      const cw = Object.values(await cfg('cw')).sort().join(); if (cw !== '1,3') no('PESO', `${m} ${cw}`); await H.evaluate(() => document.querySelector('#mixCw [data-c="close"]').click()); await wait(500); if (await H.evaluate(() => !!document.querySelector('#mixCw'))) no('PESO', 'a janela não fechou');
      // as seções que entram e saem com a fonte não podem travar nem sobrar apagadas
      for (const s of ['bag', 'app', 'app', 'bag']){ await H.evaluate(s => document.querySelector(`[data-mix="src"][data-v="${s}"]`).click(), s); await wait(750); } if (await H.evaluate(() => [...document.querySelectorAll('.mode .mb > *')].some(e => +getComputedStyle(e).opacity < .5 && e.offsetHeight))) no('FLUI', m); await conf('fontes');
      // fica guardado para a próxima partida
      const g = await H.ev(`JSON.stringify([G.cfg.wd, G.cfg.wt, G.cfg.cw])`); await H.ev(`(saveModeRules(), endMode(), 1)`); await wait(400); await H.ev(`(startMode('${m}'), 1)`); await wait(400); if (await H.ev(`JSON.stringify([G.cfg.wd, G.cfg.wt, G.cfg.cw])`) !== g) no('PADRAO', `${m} não guardou`);
    }
    console.log('faixas ok até aqui'); return L;
  },
  async sorteio(b){
    const H = await phone(b, {scheme: sch}); await room(H, 4); await H.ev(`(startMode('senha'), ssBank(), 1)`); await wait(1200);
    const conta = c => H.ev(`(() => { Object.assign(G.cfg, ${JSON.stringify(c)}); const D = ssBuildDeck().slice(0, 1000), M = {}; SSB.forEach(x => { M[x.w] = x; }); const d = [0,0,0], t = {s:0,c:0,e:0}; D.forEach(x => { const y = M[x.w]; d[y.d - 1]++; t[y.t]++; }); return JSON.stringify([...d, t.s, t.c, t.e].map(n => Math.round(n / D.length * 100))); })()`).then(JSON.parse);
    for (const [c, q] of [[{src:['app','dic'], diff:[1,2], tipo:['s','c','e'], wd:[45,55,0], wt:[70,25,5]}, [45,55,0,70,25,5]], [{diff:[1,2,3], wd:[10,20,70], wt:[20,20,60]}, [10,20,70,20,20,60]], [{tipo:['s'], wt:[100,0,0], diff:[3], wd:[0,0,100]}, [0,0,100,100,0,0]]]){ const r = await conta(c); console.log('pedido', q.join(' '), '| saiu', r.join(' ')); if (r.some((x, i) => Math.abs(x - q[i]) > 5)) no('SORTEIO', `${q} saiu ${r}`); }
    await H.ev(`(endMode(), startMode('impostor'), S.g.imUsed = [], 1)`); await wait(400);
    const r = await H.ev(`(() => { Object.assign(G.cfg, {diff:[1,2,3], tipo:['s','c'], wd:[20,30,50], wt:[60,40,0]}); const M = {}, V = new Set(); SSB.forEach(x => { M[x.w] = x; }); const d = [0,0,0], t = {s:0,c:0,e:0}; let rep = 0; G.pl = gPlayers().map(x => x.id); if (!IMD) IMD = {}; for (let i = 0; i < 400; i++){ const x = imWord(G.pl, 1).x; if (V.has(x.w)) rep++; V.add(x.w); d[M[x.w].d - 1]++; t[M[x.w].t]++; } return JSON.stringify([...d, t.s, t.c, t.e].map(n => Math.round(n / 4)).concat(rep)); })()`).then(JSON.parse), q = [20,30,50,60,40,0];
    console.log('Impostor pedido', q.join(' '), '| saiu', r.join(' ')); if (q.some((x, i) => Math.abs(x - r[i]) > 8) || r[6]) no('SORTEIO', `Impostor ${r}`); return [H];
  },
  async saco(b){
    const P = await pair(b, {bots: 3}), {H, Gp} = P; await H.ev(`(window.__out = [], window.__tv = [], (() => { const pe = NET.peers.get('gw'), s = pe.send; Object.defineProperty(pe, 'send', {configurable:true, get: () => o => { window.__out.push(JSON.stringify(o)); return s(o); }, set(){}}); NET.peers.set('tvp', {open:true, tv:true, st:'idle', close(){}, send: o => window.__tv.push(JSON.stringify(o))}); })(), 1)`);
    await H.ev(`(startMode('impostor'), ssBank(), 1)`); await wait(900); await H.ev(`(Object.assign(G.cfg, {src:['bag'], bagN:2, rounds:5}), act({t:'start'}), 1)`); if (!await till(H, `G.phase === 'bag'`, 5000)) no('FIM', 'o saco não abriu');
    await till(Gp, `G && G.phase === 'bag' && document.querySelector('#ssBagIn')`); const poe = async (X, w) => { await X.fill('#ssBagIn', w); await X.keyboard.press('Enter'); await wait(500); }; await poe(Gp, 'girafa roxa'); await poe(H, 'nuvem quadrada');
    await Gp.reload(); await wait(1200); await P.wire(); if (!await till(Gp, `G && G.phase === 'bag' && imBagMine()[0] === 'girafa roxa'`, 8000)) no('VOLTA', 'convidado perdeu o que escreveu'); if (FOTOS) await Gp.shot?.('prop-saco');
    await till(Gp, `document.querySelector('#ssBagIn')`); await poe(Gp, 'girafa azul'); await poe(H, 'nuvem redonda');
    const v = await H.ev(`JSON.stringify([window.__out.filter(m => m.includes('nuvem') && !/"k":"(imr)"/.test(m)), window.__tv.filter(m => /girafa|nuvem/.test(m))])`).then(JSON.parse); if (v[0].length || v[1].length) no('VAZOU', (v[0][0] || v[1][0]).slice(0, 160));
    if (await Gp.ev(`JSON.stringify(G).includes('nuvem')`)) no('VAZOU', 'na partida');
    await Gp.ev(`(act({t:'ssBagOk'}), 1)`); await H.ev(`(act({t:'ssBagOk'}), 1)`); if (!await till(H, `G.phase === 'card'`, 25000)){ await H.ev(`(act({t:'ssBagClose'}), 1)`); if (!await till(H, `G.phase === 'card'`, 9000)) no('FIM', 'o saco não fechou'); }
    if (!await till(Gp, `!!imMine()`, 5000)) no('FIM', 'convidado sem carta');
    // nunca sai a palavra de quem é impostor na rodada, e a do saco não se repete
    const r = await H.ev(`(() => { const N = {}; Object.entries(SSD.w).forEach(([id, L]) => L.forEach(w => { N[normT(SSD.pull[w] || w)] = id; })); const V = new Set(); let own = 0, fora = 0, rep = 0, n = 0; const ve = () => { const k = normT(IMD.w); n++; if (!N[k]) fora++; else if (IMD.imps.includes(N[k])) own++; if (V.has(k)) rep++; V.add(k); }; ve(); for (let i = 0; i < 4; i++){ G.round = i + 1; imRound(); ve(); } return JSON.stringify({own, fora, rep, n, tot: Object.keys(N).length}); })()`).then(JSON.parse);
    console.log('saco', JSON.stringify(r)); if (r.own) no('PROPRIA', r.own); if (r.rep) no('PROPRIA', 'repetiu'); if (r.fora) no('SORTEIO', 'saiu palavra de fora do saco'); return [H, Gp];
  }
};
(async () => {
  const b = await launch(); for (const k in CASE) if (QUAL === 'all' || QUAL === k){ try{ for (const p of await CASE[k](b)) if (p.errs.length) no('ERRO', p.errs[0]); }catch(e){ no('ERRO', `${k} ${e.message.slice(0, 300)}`); } }
  console.log(bad.length ? 'com problema: ' + bad.join(' | ') : 'proporcao ok'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
