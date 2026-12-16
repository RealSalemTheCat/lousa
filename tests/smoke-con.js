// Conexões de ponta a ponta numa sala simulada: preparação, sorteio (dados e cartas), escrita,
// revelação com match, voto e veredito, placar e fim. Falha se houver erro de página.
const { launch, phone, room, done } = require('./lib');
(async () => {
  const b = await launch(), H = await phone(b);
  await room(H, 4);
  for (const roll of ['dice', 'deck']){
    await H.ev(`startMode('con')`); await H.waitForTimeout(500);
    await H.ev(`act({t:'cfg',k:'roll',v:'${roll}'}); act({t:'cfg',k:'rev',v:'tap'})`);
    await H.ev(`act({t:'start'})`); await H.waitForTimeout(4200); await H.shot(`con-${roll}-roll`);
    await H.ev(`act({t:'roll',k:1})`); await H.waitForTimeout(1800);
    await H.ev(`act({t:'go'})`); await H.waitForTimeout(700); await H.shot(`con-${roll}-write`);
    await H.ev(`gAll().forEach(id=>{G.ans[id]=Array(10).fill('Avião')}); MV.cxa=Array(10).fill('Avião'); cxCollect()`);
    await H.waitForTimeout(2600);
    // match com 3 iguais, depois voto e veredito
    await H.ev(`(()=>{ clearTimeout(cxT); const o=gAll(); G.ord=o.slice(); G.groups=[{id:++G.gseq,t:'Avião',key:cxKey('Avião'),who:o.slice(0,2),bad:false,ts:++G.tick}]; G.ri=2; G.cur={id:o[2],t:'Avião',key:cxKey('Avião'),st:'flip',at:Date.now(),n:++G.curN}; gPush(); })()`);
    await H.waitForTimeout(800);
    await H.ev(`(()=>{ clearTimeout(cxT); Object.assign(G.cur,{st:'match',gi:0,at:Date.now()}); gPush(); cxTimer(cxMatchMs(3), cxCommit); })()`);
    await H.waitForTimeout(1600); await H.shot(`con-${roll}-match`); await H.waitForTimeout(3000);
    console.log(roll, 'fase', await H.ev('G.phase'));
  }
  await H.ev(`(()=>{ clearTimeout(cxT); if (TM.run) stopTimer(); G.phase='end'; G.round=Math.max(1,G.round); G.v0=Date.now(); gPush(); })()`);
  await H.waitForTimeout(6000); await H.shot('con-end');
  await done(b, [H]);
})();
