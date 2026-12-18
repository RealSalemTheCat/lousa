// Super Senha de ponta a ponta com jogadores de mentira: saco preto, sorteio das equipes, antessala,
// a vez (este celular marca), conferência com contestação, placar, encomenda e pódio.
// Uso: node tests/smoke-senha.js [nt|plate|lr|tv]   (sem argumento: os quatro)
const { launch, phone, room, done } = require('./lib');
const W = (H, ms) => H.waitForTimeout(ms);
async function play(H, tag, cfg){
  await H.ev(`startMode('senha')`); await W(H, 900); await H.shot(`ss-${tag}-setup`);
  await H.ev(`Object.assign(G.cfg, ${JSON.stringify(cfg)}); gPush()`); await W(H, 300);
  await H.ev(`ssBank().then(() => act({t:'ssStart'}))`); await W(H, 900);
  if (await H.ev('G.phase') === 'bag'){
    for (const w of ['Dragão voador', 'Elevador quebrado', 'Pastel de vento'].slice(0, cfg.bagN || 3)){ await H.fill('#ssBagIn', w); await H.press('#ssBagIn', 'Enter'); await W(H, 250); }
    await H.shot(`ss-${tag}-bag`);
    for (let i = 0; i < 40 && await H.ev('G.phase') === 'bag'; i++){ if (i === 4) await H.shot(`ss-${tag}-bagclose`); await W(H, 400); }
  }
  console.log(tag, 'depois do saco', await H.ev('G.phase'), 'baralho', await H.ev('SSD.deck.length'));
  if (await H.ev('G.phase') === 'teams'){
    await H.shot(`ss-${tag}-teams0`);
    await H.click('[data-ss="drawgo"][data-v="all"]'); await W(H, 900); await H.shot(`ss-${tag}-teams1`);
    for (let i = 0; i < 30 && await H.ev('G.draw.st') === 'run'; i++) await W(H, 300);
    await W(H, 500); await H.shot(`ss-${tag}-teams2`);
    await H.click('[data-ss="teamsok"]'); await W(H, 600);
  }
  let shots = 0, contested = false;
  for (let guard = 0; guard < 200; guard++){
    const ph = await H.ev('G.phase');
    if (ph === 'end') break;
    if (ph === 'prep'){
      if (shots < 1) await H.shot(`ss-${tag}-prep`);
      await H.ev(`act({t:'ssDev', id: myId()})`); await W(H, 200); await H.click('[data-ss="ready"]'); await W(H, 300);
      continue;
    }
    if (ph === 'play'){
      const land = !shots && await H.ev(`ssKind() === 'head'`); if (land){ await H.ev(`document.fullscreenElement && document.exitFullscreen()`); await W(H, 300); await H.setViewportSize({width: 839, height: 412}); }
      await W(H, 1600); if (!shots) await H.shot(`ss-${tag}-count`);
      await W(H, 2700); if (!shots) await H.shot(`ss-${tag}-play0`);
      const seq = ['o', 'o', 's', 'o', 'f', 'o', 's'];
      for (let i = 0; i < seq.length; i++){ await H.ev(`ssMark('${seq[i]}')`); await W(H, i === 0 ? 260 : 700); if (!shots && i === 0) await H.shot(`ss-${tag}-mark-ok`); if (!shots && i === 2) await H.shot(`ss-${tag}-mark-skip`); if (!shots && i === 4) await H.shot(`ss-${tag}-mark-foul`); }
      await W(H, 500); if (!shots) await H.shot(`ss-${tag}-play1`);
      await H.ev(`ssUndo()`); await W(H, 700);
      await H.ev(`act({t:'ssEndTurn'})`); await W(H, 900); if (!shots) await H.shot(`ss-${tag}-endturn`);
      if (land){ await H.ev(`document.fullscreenElement && document.exitFullscreen()`); await W(H, 300); await H.setViewportSize({width: 412, height: 839}); }
      for (let i = 0; i < 20 && await H.ev('G.phase') === 'play'; i++) await W(H, 300);
      shots++; continue;
    }
    if (ph === 'vez'){
      await W(H, 500); if (shots === 1) await H.shot(`ss-${tag}-vez`);
      const ci = await H.ev(`(() => { const h = G.hist[G.vz.h]; return h.cards.findIndex(e => (e.s === 'bag') && e.r !== 'o' && e.r !== 'm' && !e.judged); })()`);
      if (!contested && ci >= 0){ contested = true; await H.ev(`act({t:'ssContest', i:${ci}})`); await W(H, 1500); await H.shot(`ss-${tag}-vote`); await H.ev(`act({t:'ssVote', v:0})`); for (let i = 0; i < 30 && await H.ev('!!G.vz.vote'); i++) await W(H, 400); }
      await H.ev(`act({t:'ssFix', i:0, r:'s'})`); await W(H, 300); await H.ev(`act({t:'ssFix', i:0, r:'o'})`); await W(H, 300);
      await H.ev(`act({t:'ssNext'})`); await W(H, 500); continue;
    }
    if (ph === 'score'){ await W(H, 500); await H.shot(`ss-${tag}-score`); await H.ev(`act({t:'ssAdj', k: ssKeys()[0], d: 1})`); await W(H, 200); await H.ev(`act({t:'ssScoreGo'})`); await W(H, 600); continue; }
    if (ph === 'enc'){ await W(H, 400); await H.shot(`ss-${tag}-enc`); await H.ev(`act({t:'ssEncAdd', w:'Paralelepípedo'})`); await W(H, 200); await H.ev(`act({t:'ssEncSend'})`); await W(H, 600); continue; }
    await W(H, 400);
  }
  await W(H, 6500); await H.shot(`ss-${tag}-end`);
  const r = await H.ev(`JSON.stringify({ph: G.phase, vezes: G.hist.length, tot: ssTotals(), plog: (G.plog || []).length})`);
  console.log(tag, r);
  await H.ev(`endMode()`); await W(H, 500);
}
(async () => {
  const which = process.argv[2], b = await launch(), H = await phone(b, {scheme: 'dark'});
  await room(H, 5);
  const base = {room:'on', dev:'host', fmt:'teams', tsize:2, tmake:'s', endm:'turns', turns:1, time:60, tBonus:true, skipMode:'lim', skips:2, src:['app', 'bag'], bagN:2, bagEnd:'all', judge:'vote', enc:true, norep:false};
  const C = {nt: Object.assign({}, base, {mode:'nt', where:'head', look:'pile', gest:'halves'}),
    plate: Object.assign({}, base, {mode:'nt', where:'head', look:'plate', fmt:'rr', rrrole:1, enc:false, src:['app']}),
    lr: Object.assign({}, base, {mode:'lr', lrN:6, lrTime:60, fmt:'solo', sgive:'nx', src:['app']}),
    tv: Object.assign({}, base, {mode:'nt', where:'tv', look:'pile'})};
  for (const k of which ? [which] : Object.keys(C)) await play(H, k, C[k]);
  await done(b, [H]);
})();
