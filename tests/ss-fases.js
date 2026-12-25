// Três Fases do Super Senha: partida inteira com jogadores de mentira, no celular e no Telão.
// COTA (a divisão das senhas não fecha), SACO (saco errado), FASES (as senhas mudam de uma fase para a outra), PULA (pulou na 1ª fase),
// VAZOU (senha à vista de quem não deu a dica, no celular ou no Telão), REGRA (falta uma regra que continua valendo), CELULAR (aparelho errado), LISTA (a lista da equipe está incompleta), ERRO.
// Uso: [N=6] [SCH=light] [CEL=360x640] [TV=800x1280] [FOTOS=1] node tests/ss-fases.js [cada|um|media|app|so|lista]
const { launch, phone, hostTv, room, done } = require('./lib');
const MODOS = { cada: {}, um: { tfD: 'one' }, media: { tfM: 'host' }, app: { tfW: 'app' }, so: { room: 'off' }, lista: { tfS: true } };
const N = +(process.env.N || 7), FOTOS = !!process.env.FOTOS, S = process.env.SCH || 'dark', [TW, TH] = (process.env.TV || '1366x650').split('x').map(Number);
const bad = []; const fail = (k, t) => { bad.push(k + ' ' + t); console.log('  ' + k, t); };
// textos soltos na página que são iguais a uma das senhas
const SEES = L => { const n = s => s.trim().toLowerCase(), S = new Set(L.map(n)), o = []; const w = document.createTreeWalker(document.body, 4); while (w.nextNode()){ const p = w.currentNode.parentElement; if (S.has(n(w.currentNode.data)) && p.offsetWidth && !/SCRIPT|STYLE/.test(p.tagName)) o.push(w.currentNode.data + ' em .' + p.className); } return o; };
(async () => {
  const b = await launch(), errs = [];
  for (const m of process.argv[2] ? [process.argv[2]] : Object.keys(MODOS)){
    console.log(m); const { H, T } = await hostTv(b, { n: N, w: TW, h: TH }), W = ms => H.waitForTimeout(ms), ev = x => H.ev(x);
    await ev(`S.g.scheme='${S}'; save(); applyTheme()`);
    const sh = async (n, tv) => { if (!FOTOS) return; await H.shot(`f3-${m}-${n}`); if (tv !== 0) await T.screenshot({ path: `${__dirname}/out/f3-${m}-${n}-tv.png` }); };
    await ev(`startMode('senha')`); await W(700); await ev(`act({t:'cfg', k:'mode', v:'tf'})`).catch(() => 0);
    if (await ev('G.cfg.mode') !== 'tf') await ev(`G.cfg.mode = 'tf'; ssPreset(G.cfg, ssPresets('tf')[0]); gPush()`);
    if (m === 'so') await ev(`S.g.ssNames = ['Bia','Caio','Duda','Edu','Fê'].map((n, i) => ({id:'nm-' + i, name:n, icon:'', accent:'', on:true}))`);
    const TOT = 13; await ev(`Object.assign(G.cfg, ${JSON.stringify({ rCards: TOT, time: 60, ...MODOS[m] })}); gPush()`); await W(500); await sh('ajustes');
    await ev(`ssBank().then(() => act({t:'ssStart'}))`); await W(1000);
    if (await ev('G.phase') !== 'teams') fail('ERRO', 'não abriu as equipes: ' + await ev('G.phase'));
    await ev(`act({t:'ssDraw', v:'all'})`); if (await ev('G.draw.st') === 'wait' || await ev('G.draw.st') !== 'run') await H.click('[data-ss="drawgo"][data-v="all"]').catch(() => 0);
    for (let i = 0; i < 40 && await ev('G.draw.st') === 'run'; i++) await W(300);
    await W(500); await sh('equipes'); await ev(`act({t:'ssTeamsOk'})`); await W(300); if (await ev('G.phase') === 'teams') await H.click('[data-ss="teamsok"]'); await W(1200);
    if (await ev('G.phase') === 'bag'){
      const q = await ev('Object.values(G.qt)'); if (q.reduce((a, x) => a + x, 0) !== TOT || Math.max(...q) - Math.min(...q) > 1) fail('COTA', q.join());
      await sh('senhas');
      for (let i = 0; i < 90 && await ev('G.phase') === 'bag' && !await ev('!!G.bagShut'); i++){ await ev(`(() => { for (const id of G.pl){ if (ssHasDev(id) && id !== myId()) continue; const L = G.sg[id]; if ((G.bag[id] || []).length < ssQt(id) && L.length){ act({t:'ssSgPick', n:L[0].n, for:id}); break; } } })()`); await W(450); if (i === 2) await sh('senhas2'); }
      for (let i = 0; i < 40 && await ev('G.phase') === 'bag'; i++) await W(300);
    }
    if (await ev('G.phase') !== 'fase'){ fail('ERRO', 'não chegou à abertura da fase: ' + await ev('G.phase')); await H.shot('f3-erro'); continue; }
    const all = await ev('SSD.deck.map(x => x.w)'), key = L => L.slice().sort().join('|'); if (all.length !== TOT || new Set(all).size !== TOT) fail('SACO', all.length + ' senhas');
    const tv = async t => { const o = await T.evaluate(SEES, all); if (o.length) fail('VAZOU', `Telão, ${t}: ${o[0]}`); };
    let last = -1, seen = {}, turns = 0;
    for (let g = 0; g < 120 && await ev('G.phase') !== 'end'; g++){
      const ph = await ev('G.phase'), rd = await ev('G.rd || 0');
      if (ph === 'fase'){ if (FOTOS && rd) for (let i = 0; i < 4; i++){ await sh(`fase${rd}-q${i}`, i); await W(120); } await W(2600); await sh('fase' + rd); await tv('abertura');
        const kp = await T.evaluate(() => document.querySelectorAll('.ss-f3-l.kp .ss-f3-li').length); if (kp !== [0, 2, 3][rd]) fail('REGRA', `fase ${rd + 1}: ${kp} regras continuam`);
        await ev(`act({t:'ssFaseGo'})`); await W(500); last = -1; continue; }
      if (ph === 'prep'){ const t = await ev(`({dev:G.tn.dev, cd:G.tn.cd || '', d:G.tn.d, g:G.tn.g, me:myId(), team:G.teams.find(t => t.m.includes(G.tn.d[0])).m.length})`);
        if (t.d.length !== 1 || t.g.length !== t.team - 1) fail('CELULAR', 'quem dá a dica ou adivinha está errado');
        const want = m === 'um' || m === 'so' ? t.me : m === 'media' && !t.g.includes(t.me) ? t.me : t.d[0]; if (t.dev !== want) fail('CELULAR', `marca ${t.dev}, era ${want}`);
        if (last !== rd){ await W(1500); await sh('vez' + rd); } await tv('antessala');
        await ev(`G.tn.dev !== myId() && (G.tn.cd = G.tn.cd || '', 0); act({t:'ssReady'})`); await W(300); continue; }
      if (ph === 'play'){ const mine = await ev('G.tn.dev === myId()'), id = await ev('G.tn.id');
        if (!mine){ if (last !== rd){ last = rd; await W(5200); await sh('assiste' + rd); } const o = await H.evaluate(SEES, all); if (o.length) fail('VAZOU', 'celular de quem assiste: ' + o[0]); await tv('vez'); await ev(`(G.tn.log = 'o'.repeat(Math.min(3, G.tn.q.length)), G.tn.lv = (G.tn.lv || 0) + 1, gPush(), 1)`); await W(900); await tv('acerto da outra equipe'); await ev(`G.tn && G.tn.st === 'go' && act({t:'ssEndTurn'})`); }
        else { await W(4600); if (!rd){ await ev(`ssMark('s')`); await W(350); if (await ev(`(G.tn.log || '').includes('s')`)) fail('PULA', 'pulou na 1ª fase'); }
          for (const c of rd ? ['o', 's', 'o', 'o'] : ['o', 'o', 'o']){ await ev(`ssMark('${c}')`); await W(200); if (c === 'o') await tv('acerto'); if (last !== rd){ last = rd; await sh('joga' + rd); } await W(500); }
          await ev(`G.tn && G.tn.st === 'go' && act({t:'ssEndTurn'})`); }
        for (let i = 0; i < 25 && await ev('G.phase') === 'play' && await ev('G.tn && G.tn.id') === id; i++) await W(200); turns++; continue; }
      if (ph === 'vez'){ await W(700); const own = await ev('ssF3Own(G.hist[G.vz.h])'), k = `${rd}${own}`; await tv('fim da vez'); if (!own){ const team = m === 'lista' ? await ev(`G.hist.filter(h => h.rule === ${rd} && h.k === ssKeyOf(myId())).flatMap(h => h.cards).filter(e => e.r === 'o').map(e => e.w)`) : [], o = await H.evaluate(SEES, all.filter(w => !team.includes(w))); if (o.length) fail('VAZOU', 'fim da vez: ' + o[0]); if (team.length && (await H.evaluate(SEES, team)).length < team.length) fail('LISTA', 'falta senha da própria equipe'); }
        if (!seen[k]){ seen[k] = 1; await W(2200); await sh(`fim${rd}${own ? 'meu' : ''}`); }
        const h = await ev('(() => { const h = G.hist[G.vz.h]; return {o:h.cards.filter(e => e.r === "o").map(e => e.w), d:SSD.deck.map(x => x.w)}; })()'); if (h.o.some(w => h.d.includes(w))) fail('SACO', 'acertada voltou para o saco');
        const f = await ev(`G.hist.filter(h => h.rule === ${rd}).flatMap(h => h.cards).filter(e => e.r === 'o').length + SSD.deck.length`); if (f !== TOT) fail('SACO', `fase ${rd + 1}: ${f} de ${TOT}`);
        await ev(`act({t:'ssNext'})`); await W(400); continue; }
      if (ph === 'score'){ const w = await ev(`G.hist.filter(h => h.rule === ${rd}).flatMap(h => h.cards).filter(e => e.r === 'o').map(e => e.w)`); if (key(w) !== key(all)) fail('FASES', `fase ${rd + 1}: ${w.length} senhas`);
        if (rd < 2){ await tv('placar'); const o = m === 'lista' ? [] : await H.evaluate(SEES, all); if (o.length) fail('VAZOU', 'placar: ' + o[0]); } await W(2200); await sh('placar' + rd); await ev(`act({t:'ssScoreGo'})`); await W(500); continue; }
      await W(300);
    }
    const ph = await ev('G.phase'); console.log('  fim:', ph, 'vezes', turns, JSON.stringify(await ev('ssTotals()'))); if (ph !== 'end') fail('ERRO', 'não acabou: ' + ph);
    else if (Object.values(await ev('ssTotals()')).reduce((a, x) => a + x, 0) !== 3 * TOT) fail('FASES', 'a soma não é três vezes o saco');
    errs.push(...H.errs, ...(T.errs || [])); await H.close(); await T.close();
  }
  errs.forEach(e => fail('ERRO', e)); console.log(bad.length ? 'FALHOU ' + bad.length : 'tudo certo'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
