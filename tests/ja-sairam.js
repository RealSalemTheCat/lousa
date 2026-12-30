// O que já saiu neste aparelho (janela hs-, nos três jogos com banco) e “Mais famosos e memes” no Três Fases.
// Falha com LISTA (falta, ordem ou texto errado), TIRA (não volta ao sorteio), BANE (continua saindo ou não desfaz), BUSCA, ROLA (lista longa não completa),
// CORTA (botão ou texto fora da janela ou por cima de outro), PARTE (famosos e memes fora da proporção), IGUAL (desligada, muda o sorteio), CATEGORIA e ERRO.
// Uso: node tests/ja-sairam.js   (CEL=320x568; quadros tests/out/hs-*.png)
const { launch, phone, room, wait } = require('./lib');
(async () => {
  const b = await launch(), bad = [], no = (k, x = '') => { bad.push(k); console.log(k, x); }, cel = process.env.CEL || '412x839';
  for (const scheme of ['dark', 'light']){
    const H = await phone(b, {scheme}); await room(H, 5); await H.ev(`(botThink = () => {}, 1)`); const shot = n => H.shot(`hs-${cel}-${scheme}-${n}`);
    const corta = async onde => { const r = await H.evaluate(() => { const w = document.querySelector('#hsW .ss-lkwin').getBoundingClientRect(), o = []; document.querySelectorAll('#hsW .hs-i').forEach(i => { const L = [...i.querySelectorAll('.hs-w,.hs-c,.hs-b')].filter(e => e.textContent).map(e => [e.textContent, e.getBoundingClientRect(), e]); L.forEach(([t, r, e], k) => { if (r.left < w.left + 8 || r.right > w.right - 8 || e.scrollWidth > e.clientWidth + 1 && e.clientWidth) o.push('sai: ' + t); L.slice(k + 1).forEach(([u, q]) => { if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 1 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 1) o.push(t + ' x ' + u); }); }); }); return o.slice(0, 4); }); if (r.length) no('CORTA', onde + ' ' + r.join(' | ')); };
    for (const [jogo, K, ban, bank, tx, fit] of [['senha', 'ssUsed', 'ssBan', 'ssBank()', 'SSB.map(x => x.w)', `ssBankFit(Object.assign({}, G.cfg, {diff:[1, 2, 3]})).map(x => x.w)`], ['impostor', 'imUsed', 'ssBan', 'ssBank()', 'SSB.map(x => x.w)', `imPool(Object.assign({}, G.cfg, {diff:[1, 2, 3], tipo:['s', 'c', 'e']})).map(x => x.w)`], ['cara', 'caUsed', 'caBan', 'caBank()', 'CAB.map(x => x.t)', '']]){
      await H.ev(`(startMode('${jogo}'), 1)`); await H.ev(`${bank}.then(() => 1)`); await wait(700);
      const W = await H.ev(`(() => { const T = ${tx}, L = [...new Set(T)].filter((x, i) => i % 7 === 0).slice(0, 150); S.g.${K} = L.map(normT); S.g.ssBan = []; S.g.caBan = []; MV.lastHtml = ''; renderMode(); return L; })()`); const rows = () => H.$$eval('#hsW .hs-w', L => L.map(e => e.textContent));
      await H.evaluate(() => document.querySelector('.mn-qr').scrollIntoView({block:'center'})); await wait(300); await shot(jogo + '-0');
      const lin = await H.evaluate(() => { const r = document.querySelector('.mn-qr'), q = r.getBoundingClientRect(); return [...r.children].some(e => e.getBoundingClientRect().right > q.right + 1 || e.scrollWidth > e.clientWidth + 1); }); if (lin) no('CORTA', jogo + ' linha da preparação');
      await H.click('.mn-qr .mn-qb'); await wait(600); await shot(jogo + '-1'); await corta(jogo);
      let R = await rows(); if (R[0] !== W[149] || R[1] !== W[148] || R.length !== 60) no('LISTA', `${jogo} ${R.length} ${R[0]}`);
      // tirar: volta ao sorteio e a linha sai
      await H.click('#hsW [data-hs="del"]'); await wait(700); R = await rows(); if (R[0] !== W[148] || await H.ev(`S.g.${K}.includes(normT(${JSON.stringify(W[149])}))`)) no('TIRA', jogo);
      // banir, desfazer e banir de novo
      const B = () => H.ev(`S.g.${ban}.map(x => x.w).join('|')`); await H.click('#hsW [data-hs="ban"]'); await wait(400); if (await B() !== W[148]) no('BANE', jogo + ' ' + await B()); await shot(jogo + '-2'); await corta(jogo + ' banida');
      if (fit && await H.ev(`${fit}.includes(${JSON.stringify(W[148])})`)) no('BANE', jogo + ' continua no sorteio');
      await H.click('#hsW [data-hs="un"]'); await wait(400); if (await B()) no('BANE', jogo + ' não desfaz');
      // rolar traz o resto; buscar acha uma do fim da lista
      for (let i = 0; i < 8; i++){ await H.evaluate(() => { const e = document.querySelector('#hsW .ss-bnbd'); e.scrollTop = e.scrollHeight; }); await wait(120); } if ((await rows()).length !== 149) no('ROLA', jogo + ' ' + (await rows()).length);
      await H.fill('#hsW .ss-bnin', W[3].toUpperCase()); await wait(200); if (!(await rows()).includes(W[3])) no('BUSCA', jogo); await H.fill('#hsW .ss-bnin', 'zzzz'); await wait(200); if ((await rows()).length) no('BUSCA', jogo + ' nada');
      await H.click('#hsW [data-hs="close"].nbtn'); await wait(600); if (await H.$('#hsW')) no('LISTA', jogo + ' não fecha'); if (await H.$eval('.mn-qr .mn-qn', e => e.textContent) !== '149') no('LISTA', jogo + ' conta');
      await H.ev(`(S.g.${K} = [], MV.lastHtml = '', renderMode(), 1)`); if (!await H.$eval('.mn-qr .mn-qb', e => e.disabled)) no('LISTA', jogo + ' vazia');
      await H.ev(`(endMode(), 1)`); await wait(500);
    }
    // famosos e memes no Três Fases
    await H.ev(`(startMode('senha'), act({t:'ssCfg', k:'mode', v:'tf'}), 1)`); await wait(700); const parte = () => H.ev(`(() => { const X = new Set(SSB.filter(x => x.x).map(x => x.w)), d = ssMixDeck(G.cfg, ssBankFit(G.cfg), new Map(), 300); return [d.filter(x => X.has(x.w)).length / d.length, new Set(d.map(x => x.w)).size]; })()`), p0 = await parte();
    const eq = await H.ev(`(() => { const r = Math.random; const f = () => { let s = 7; Math.random = () => (s = s * 16807 % 2147483647) / 2147483647; return JSON.stringify(ssMixDeck(G.cfg, ssBankFit(G.cfg), new Map(), 300).map(x => x.w)); }, g = () => { let s = 7; Math.random = () => (s = s * 16807 % 2147483647) / 2147483647; return JSON.stringify(mixDeck('senha', G.cfg, ssBankFit(G.cfg), new Map(), 300).map(x => x.w)); }; const o = f() === g(); Math.random = r; return o; })()`); if (!eq) no('IGUAL');
    await H.evaluate(() => { const e = document.querySelector('[data-sst="tfBr"]'); e.scrollIntoView({block:'center'}); e.click(); }); await wait(700); await shot('tf'); if (!await H.ev('G.cfg.tfBr')) no('PARTE', 'chave'); await H.evaluate(() => document.querySelector('.mix-ex').scrollIntoView({block:'center'})); await wait(300); await shot('tf-ex');
    const p1 = await parte(); console.log(scheme, 'desligada', p0[0].toFixed(2), 'ligada', p1[0].toFixed(2)); if (p1[0] < .5 || p1[0] > .7 || p0[0] > .3 || p1[1] !== 300) no('PARTE', JSON.stringify([p0, p1]));
    // com Famosos, Personagens e Cultura pop desligadas, as marcadas ainda entram, e o resto respeita as categorias; a banida não volta
    const c = await H.ev(`(() => { G.cfg.cats = [0]; const w = SSB.find(x => x.x && x.d === 1).w; S.g.ssBan = [{w, q:'h', at:1}]; const L = ssBankFit(G.cfg); S.g.ssBan = []; return {x: L.filter(x => x.x).length, f: L.filter(x => !x.x && x.c !== 0).length, d: L.filter(x => x.d === 3).length, b: L.some(x => x.w === w)}; })()`); if (!c.x || c.f || c.d || c.b) no('CATEGORIA', JSON.stringify(c));
    // as sugestões da mesa, na tela
    await H.ev(`(act({t:'ssCfg', preset:'f3'}), G.cfg.room = 'on', G.cfg.tfBr = true, act({t:'ssStart'}), act({t:'ssDraw', mode:'all'}), act({t:'ssDrawSkip'}), act({t:'ssTeamsOk'}), 1)`); await wait(1500); await shot('sug'); if (await H.ev('G.phase') !== 'bag') no('PARTE', 'fase ' + await H.ev('G.phase'));
    H.errs.forEach(e => no('ERRO', e)); await H.close();
  }
  console.log(bad.length ? 'FALHOU' : 'ok'); await b.close(); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.log('QUEBROU', e.stack.slice(0, 900)); process.exit(1); });
