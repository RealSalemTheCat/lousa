// Predefinições dos cinco jogos e cópia dos dados (Ajustes). Falha com:
//  BARRA (falta na preparação, aparece para convidado ou sai da tela), SALVA, IGUAL (acabou de salvar ou aplicar e já aparece alterada),
//  APLICA (regra não voltou), DESFAZ, NOME (repetido), APAGA, VOLTAR (gesto do celular), CORTA, COPIA (arquivo não volta igual), ERRADO (arquivo
//  ruim entrou), PRONTA (não aplica, deixa regra da anterior, mexe na aparência ou já nasce alterada), GUARDA (dado que quebra a página não devolveu o de antes).   Uso: node tests/predefinicoes.js   (CEL=320x568; quadros tests/out/pd-*)
const fs = require('fs'), { launch, phone, room, done } = require('./lib');
const F = [], ck = (c, m) => { if (!c) F.push(m); };
const MUDA = {   // [mexe numa regra, lê o que foi mexido]
  stop: [`(act({t:'catSt', id:G.cats[0].id, v:'out'}), act({t:'letter', L:'B'}), act({t:'cfg', k:'time', v:140}), act({t:'cfg', k:'tieV', v:'no'}), 1)`, `JSON.stringify([stopCats().map(c => c.name).sort(), lettersOut(), G.cfg.time, G.cfg.tieV || 'ok'])`],
  fluxo: [`(act({t:'cfg', k:'pool', v:77}), act({t:'cfg', k:'uniq2', v:true}), S.g.revMode = 'timer', S.g.timerDur = 45, S.g.rvl = 'now', gPush(), 1)`, `JSON.stringify([G.cfg.pool, !!G.cfg.uniq2, S.g.revMode || 'together', S.g.timerDur, S.g.rvl || 'count'])`],
  con: [`(act({t:'cfg', k:'rounds', v:4}), act({t:'cfg', k:'lay', v:'one'}), 1)`, `JSON.stringify([G.cfg.rounds, G.cfg.lay])`],
  rabisco: [`(G.cfg.src = 'bag', G.cfg.dt = 90, G.cfg.score = 'none', gPush(), 1)`, `JSON.stringify([G.cfg.src, G.cfg.dt, G.cfg.score])`],
  senha: [`(act({t:'ssCfg', k:'mode', v:'lr'}), act({t:'ssCfg', k:'cats', v:[1,3]}), act({t:'ssCfg', k:'lrTime', v:95}), 1)`, `JSON.stringify([G.cfg.mode, G.cfg.cats, G.cfg.lrTime])`],
  impostor: [`(act({t:'cfg', k:'rounds', v:9}), act({t:'cfg', k:'dec', v:'fixed'}), act({t:'cfg', k:'cats', v:['animais', 'comidas']}), 1)`, `JSON.stringify([G.cfg.rounds, G.cfg.dec, G.cfg.cats])`],
  traco: [`(act({t:'cfg', k:'rounds', v:4}), act({t:'cfg', k:'time', v:55}), act({t:'cfg', k:'tw', v:'draw'}), 1)`, `JSON.stringify([G.cfg.rounds, G.cfg.time, G.cfg.tw])`],
  cara: [`(act({t:'cfg', k:'rounds', v:9}), act({t:'cfg', k:'vtime', v:45}), act({t:'cfg', k:'lv', v:[1]}), 1)`, `JSON.stringify([G.cfg.rounds, G.cfg.vtime, G.cfg.lv])`],
};
(async () => {
  const b = await launch(), SCH = process.env.SCH || 'dark', H = await phone(b, { scheme: SCH }), W = ms => H.waitForTimeout(ms), ev = H.ev;
  const bar = () => ev(`(modeEl.querySelector('.pd-b') || {}).textContent || ''`), tap = s => H.click(s);
  const corta = async onde => { const r = await H.evaluate(() => [...document.querySelectorAll('.pd-b *,.pd-l *,.pd-f *,.pd-dg *,.bk-sec *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1 || (e.matches('button,.pd-s,.pd-n,.pd-cf,.pd-cr') && e.scrollWidth > e.clientWidth + 1)); }).map(e => e.className || e.tagName)); ck(!r.length, `CORTA ${onde}: ${r}`); };
  const salva = async n => { await tap('.mode [data-pd="save"]'); await W(350); await H.fill('.pd-in', n); await corta('nome'); if (n === 'Sexta em família') await H.shot('pd-nome-' + SCH); await H.press('.pd-in', 'Enter'); await W(500); };
  await room(H, 4); await ev(`(botThink = () => {}, SIM.bots.forEach(b => { b.t.forEach(clearTimeout); b.t = []; }), 1)`);
  for (const m of Object.keys(MUDA)){
    const [muda, le] = MUDA[m];
    await ev(`(startMode('${m}'), 1)`); await W(900); ck(/Predefini/.test(await bar()), `BARRA ${m}`); await corta(m); await H.shot(`pd-${m}-0-${SCH}`);
    const a = await ev(le); await salva('Sexta em família'); ck(/Sexta em família/.test(await bar()) && /em uso/.test(await bar()), `IGUAL ${m} ao salvar: ${await bar()}`);
    await ev(muda); await W(350); const c = await ev(le); ck(a !== c && /alterada/.test(await bar()), `SALVA ${m}: não viu a mudança (${await bar()})`); await H.shot(`pd-${m}-1-${SCH}`);
    await tap('.mode [data-pd="save"]'); await W(300); ck(await H.textContent('.pd-dg [data-c="ok"]') === 'Atualizar', `NOME ${m}: nome repetido não avisa`);
    await H.fill('.pd-in', 'Só as difíceis'); await H.press('.pd-in', 'Enter'); await W(500); ck(await ev(`pdList('${m}').length`) === 2, `SALVA ${m}: segunda`);
    await tap('.mode [data-pd="open"]'); await W(600); await corta(m + ' lista'); await H.shot(`pd-${m}-2-${SCH}`);
    await H.click('.pd-it >> nth=1 >> [data-pd="use"]'); await W(150); await H.shot(`pd-${m}-3-${SCH}`); await W(500);
    ck(await ev(le) === a, `APLICA ${m}: ${a} virou ${await ev(le)}`); ck(/em uso/.test(await bar()), `IGUAL ${m} ao aplicar`);
    await tap('#toastAct'); await W(400); ck(await ev(le) === c && /difíceis/.test(await bar()) && /em uso/.test(await bar()), `DESFAZ ${m}: ${await ev(le)} ${await bar()}`);
    // as regras aplicadas são as da próxima partida, e a predefinição continua a mesma
    await ev(`(startMode('${m}'), 1)`); await W(500); ck(await ev(le) === c && /em uso/.test(await bar()), `APLICA ${m}: partida nova ${await ev(le)} ${await bar()}`);
  }
  // prontas: aplicam, não nascem alteradas, não deixam regra da anterior nem mexem na aparência; valem na próxima partida
  for (const m of ['stop', 'fluxo', 'con', 'rabisco', 'impostor', 'cara', 'traco']){
    await ev(`(startMode('${m}'), 1)`); await W(400); const r = await ev(`(() => { const m = '${m}', out = [], k = x => pdKey(m, x), R = pdReady(m); (PD_VIS[m] || []).forEach((v, i) => { G.cfg[v] = {draw:'reel', roll:'deck', mfx:'fan'}[v]; });
      const vis = () => (PD_VIS[m] || []).map(v => G.cfg[v]).join(); const v0 = vis();
      for (const a of R) for (const b of R){ if (a === b) continue; pdUse(a.id); pdUse(b.id); const c = pdCur(); if (!c || c.id !== b.id || pdDirty(c)) out.push(a.n + ' > ' + b.n); if (vis() !== v0) out.push('aparência em ' + b.n); }
      return JSON.stringify([R.length, new Set(R.map(x => k(x.v))).size, out]); })()`), [n, u, o] = JSON.parse(r);
    ck(n > 3 && n === u && !o.length, `PRONTA ${m}: ${r}`); await W(500);
    await tap('.mode [data-pd="open"]'); await W(600); await corta(m + ' prontas'); await H.shot(`pd-prontas-${m}-${SCH}`); await H.click('.pd-g [data-id="r:' + ({stop:'relam', fluxo:'corr', con:'rapid', rabisco:'app', impostor:'escuro', cara:'rapid', traco:'escuro'})[m] + '"]'); await W(700); await H.shot(`pd-pronta-${m}-${SCH}`);
    await ev(`(startMode('${m}'), 1)`); await W(400); ck(/em uso/.test(await bar()), `PRONTA ${m}: partida nova ${await bar()}`); }
  await ev(`(startMode('fluxo'), pdUse('r:corr'), 1)`); await W(300); const N = () => ev('gPlayers().length'), n4 = await N(), p4 = await ev('G.cfg.pool'); await ev(`(simAddBot(), simAddBot(), simAddBot(), 1)`); await W(600); ck(/em uso/.test(await bar()), 'PRONTA fluxo: entrou gente ' + await bar());
  await ev(`(act({t:'start'}), 1)`); await W(400); ck(p4 === n4 * 4 && await ev('G.cfg.pool') === await N() * 4 && await N() === n4 + 3, `PRONTA fluxo: cardume ${p4} e ${await ev('G.cfg.pool')}`);
  await ev(`(startMode('senha'), 1)`); await W(900); const sr = await ev(`(() => { const out = []; for (const md of ['nt', 'lr']){ act({t:'ssCfg', k:'mode', v:md}); const P = ssPresets(md).filter(p => p[0] !== 'custom'), ref = {}, K = () => JSON.stringify(Object.keys(SS_DEF).filter(k => !SS_KEEP.includes(k)).map(k => G.cfg[k])); if (P.length % 2 === 0) out.push('grade ímpar ' + md);
      for (const p of P){ act({t:'ssCfg', preset:p[0]}); ref[p[0]] = K(); } for (const a of P) for (const b of P){ act({t:'ssCfg', k:'lrHide', v:true}); act({t:'ssCfg', k:'bagOld', v:33}); act({t:'ssCfg', preset:a[0]}); act({t:'ssCfg', preset:b[0]}); if (K() !== ref[b[0]] || G.cfg.preset !== b[0]) out.push(a[1] + ' > ' + b[1]); } P.forEach(p => { if (!ssI(p[2]).includes('<path') && !ssI(p[2]).includes('<circle')) out.push('ícone ' + p[1]); if (!(p[5].src || []).includes('bag') && !ssBankFit(Object.assign({}, SS_DEF, p[5])).length) out.push('sem senha ' + p[1]); }); } return out.join(); })()`); ck(!sr, 'PRONTA senha: ' + sr); await W(500); await H.shot('pd-prontas-senha-lr-' + SCH); await ev(`(act({t:'ssCfg', k:'mode', v:'nt'}), 1)`); await W(400); await H.shot('pd-prontas-senha-' + SCH);
  // lista: opções, renomear, apagar e desfazer, voltar do celular; doze salvas com nome comprido
  await ev(`(pdList('senha').push(...Array.from({length:10}, (_, i) => ({id:'x' + i, n:'Predefinição comprida ' + (i + 1), v: pdSnap()}))), gPush(), 1)`);
  await tap('.mode [data-pd="open"]'); await W(500); await H.click('.pd-it >> nth=3 >> [data-pd="menu"]'); await W(500); await corta('opções'); await H.shot(`pd-opcoes-${SCH}`);
  await tap('[data-pd="ren"]'); await W(300); await H.fill('.pd-in', 'Só as difíceis'); ck(await H.isDisabled('.pd-dg [data-c="ok"]'), 'NOME repetido ao renomear'); await H.fill('.pd-in', '<b>Casa</b> & "cia"'); await H.press('.pd-in', 'Enter'); await W(400);
  ck(/<b>Casa<\/b> & "cia"/.test(await H.textContent('.pd-l')), 'NOME com sinais não aparece como texto');
  await H.click('.pd-it >> nth=0 >> [data-pd="menu"]'); await W(300); await tap('[data-pd="del"]'); await W(300); ck(await ev(`pdList('senha').length`) === 11 && !await ev(`!!pdCur()`), 'APAGA'); await H.shot(`pd-apagada-${SCH}`);
  await tap('[data-pd="back"]'); await W(300); ck(await ev(`pdList('senha').length === 12 && pdList('senha')[0].n === 'Só as difíceis' && !!pdCur()`), 'DESFAZ apagar');
  await tap('.pd-f [data-pd="new"]'); await W(300); await H.evaluate(() => history.back()); await W(500); ck(await ev(`!$('#cfm') && win === 'pd'`), 'VOLTAR na caixa do nome'); await H.evaluate(() => history.back()); await W(500); ck(await ev(`!win && modeOpen()`), 'VOLTAR na lista');
  await ev(`(NET.role = 'guest', renderMode(), 1)`); await W(300); ck(!await bar(), 'BARRA para convidado'); await ev(`(NET.role = 'host', renderMode(), 1)`); await W(300);
  // a categoria sugerida pela mesa continua na lista quando se troca de predefinição
  await ev(`(startMode('stop'), gameAct('bot-x', {t:'catAdd', name:'Coisa da praia'}), 1)`); await W(400); await ev(`(pdUse(pdList('stop')[1].id), 1)`); await W(500);
  ck(await ev(`(() => { const c = G.cats.find(x => x.name === 'Coisa da praia'); return !!c && !stopCats().includes(c); })()`), 'APLICA stop: sugestão da mesa');

  // cópia dos dados: salva num celular, recupera em outro
  await ev(`(S.g.ssBan = [{w:"copo d'água", c:'Objetos', q:'h', at:1}], S.g.ssSack = [{w:"pão d'alho", at:1, n:2, in:3}], S.g.ssUsed = ["pé-d'água"], P().name = 'Zé', P().text = 'a < b', endMode(), simStop && simStop(), 1)`).catch(() => {}); await W(400);
  const X = await phone(b, { scheme: SCH, ctx: { acceptDownloads: true } }), xv = X.ev;
  const txt = await ev(`bkFile().text()`), j = JSON.parse(txt); ck(!('dev' in j.dados), 'COPIA leva a identidade do aparelho');
  await xv(`(openSheet('settings'), 1)`); await X.waitForTimeout(500); await X.locator('.bk-sec').scrollIntoViewIfNeeded(); await X.waitForTimeout(300); await X.shot('bk-ajustes-' + SCH);
  const cortaX = await X.evaluate(() => [...document.querySelectorAll('.bk-sec button')].filter(e => e.scrollWidth > e.clientWidth + 1).length); ck(!cortaX, 'CORTA nos Ajustes');
  const [dl] = await Promise.all([X.waitForEvent('download'), X.click('[data-bk="save"]')]); ck(/^lousa-copia-\d{4}-\d\d-\d\d\.json$/.test(dl.suggestedFilename()) && JSON.parse(fs.readFileSync(await dl.path(), 'utf8')).app === 'lousa', 'COPIA arquivo ' + dl.suggestedFilename());
  await X.waitForTimeout(300); ck(!/nenhuma/.test(await X.textContent('.bk-sec')), 'COPIA sem a data');
  const poe = async (t, ok = true) => { const [fc] = await Promise.all([X.waitForEvent('filechooser'), X.click('[data-bk="load"]')]); await fc.setFiles({ name: 'c.json', mimeType: 'application/json', buffer: Buffer.from(t) }); await X.waitForTimeout(500); return !!await X.$('#cfm'); };
  const dev = await xv('S.dev');
  for (const t of ['nada', '{}', '{"app":"lousa","dados":{"profiles":[]}}', '{"app":"lousa","dados":[1]}']) ck(!await poe(t), 'ERRADO ' + t);
  ck(await poe(txt), 'COPIA não abriu'); await X.shot('bk-confirma-' + SCH);
  await Promise.all([X.waitForNavigation(), X.click('#cfm [data-c="ok"]')]); await X.waitForTimeout(1600);
  { const v = JSON.parse(await xv('JSON.stringify(S)')), dif = []; const cmp = (a, b, k) => { if (a && b && typeof a === 'object' && typeof b === 'object') Object.keys(a).forEach(q => cmp(a[q], b[q], k + '.' + q)); else if (a !== b) dif.push(`${k}: ${a} virou ${b}`); }; cmp(j.dados, v, ''); ck(!dif.length, 'COPIA voltou diferente: ' + dif.slice(0, 5)); } ck(await xv('S.dev') === dev, 'COPIA trocou a identidade'); ck(await xv(`!localStorage.getItem('lousa.imp') && $('#toastMsg').textContent === 'Cópia recuperada'`), 'COPIA sem aviso');
  // voltar aos dados de antes
  await xv(`(openSheet('settings'), 1)`); await X.waitForTimeout(500); await X.click('[data-bk="undo"]'); await X.waitForTimeout(300); await Promise.all([X.waitForNavigation(), X.click('#cfm [data-c="ok"]')]); await X.waitForTimeout(1400);
  ck(await xv(`P().name !== 'Zé' && !bkAntes()`), 'DESFAZ a recuperação');
  // arquivo mal-intencionado ou de outro formato: entra só o que tem a forma certa, e tudo abre
  const mau = JSON.parse(txt), M = '"><img src=x onerror="window.__xss=1">'; mau.dados.profiles.forEach(p => { p.id = M; p.accent = M; p.name = M; p.icon = M; p.strokes = [1, { p: 3 }]; p.grad = 5; }); Object.assign(mau.dados.g, { vol: 'a', timerDur: M, modes: { con: { cfg: { rounds: M } }, stop: { cfg: {}, out: 3 }, senha: { cfg: { cats: 'x', time: 'z' } } }, ssBan: [1, { w: M, c: M }], ssSack: [2, { w: 5 }], ssUsed: 4 }); mau.dados.g.pres = { con: [{ id: M, n: M, v: { cfg: { rounds: 'q' } } }, 3], xx: [1] }; mau.dados.ui = 7;
  await xv(`(openSheet('settings'), 1)`); await X.waitForTimeout(500); ck(await poe(JSON.stringify(mau)), 'ERRADO: não abriu para limpar'); await Promise.all([X.waitForNavigation(), X.click('#cfm [data-c="ok"]')]); await X.waitForTimeout(1500);
  for (const w of ['player', 'theme', 'settings']){ await xv(`(openSheet('${w}'), 1)`); await X.waitForTimeout(300); await xv(`(closeSheet(), 1)`); }
  await room(X, 2); for (const m of Object.keys(MUDA)){ await xv(`(startMode('${m}'), 1)`); await X.waitForTimeout(400); await xv(`(openSheet('pd'), 1)`); await X.waitForTimeout(300); await xv(`(closeSheet(), 1)`); }
  await xv(`(ssBanOpen(), 1)`); await X.waitForTimeout(300); ck(!await X.evaluate(() => window.__xss) && !await X.$('img[src="x"]'), 'ERRADO: código do arquivo rodou');
  // a página não chegou ao fim com os dados novos: os de antes voltam
  await X.close({ runBeforeUnload: false }); const Y = await phone(b, { scheme: SCH }); await Y.ev(`(P().name = 'Antes', save(), 1)`); await Y.waitForTimeout(500);
  await Y.evaluate(() => { localStorage.setItem('lousa.antes', JSON.stringify({ at: 1, s: localStorage.getItem('lousa.v2') })); localStorage.setItem('lousa.v2', '{"profiles":[{"name":"Ruim"}]}'); localStorage.setItem('lousa.imp', '2'); });
  await Y.reload(); await Y.waitForTimeout(1400); ck(await Y.ev(`P().name`) === 'Antes', 'GUARDA');
  F.forEach(f => console.log('FALHA', f)); H.errs.push(...F, ...X.errs);
  await done(b, [H, Y]);
})();
