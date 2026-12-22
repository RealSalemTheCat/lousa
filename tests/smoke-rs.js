global.__dc = 0;
// Rabisco Sem Fio de ponta a ponta: mesa ímpar com cartas (5) e mesa par com saco preto (4).
const { launch, phone, room, done } = require('./lib');
async function dealMine(H, tag, shot){
  if (await H.ev('G.cfg.src') === 'cards'){
    await H.waitForSelector('#rsDealIn'); await H.fill('#rsDealIn', 'Elefante na chuva'); if (shot) await H.shot(`rs-${tag}-deal`);
  } else { await H.click('[data-rs="peek"]'); await H.waitForTimeout(700); if (shot) await H.shot(`rs-${tag}-deal`); }
  await H.click('[data-rs="dealok"]');
}
async function play(H, tag, nBots, cfg){
  await room(H, nBots);
  await H.ev(`startMode('rabisco')`); await H.waitForTimeout(700); await H.shot(`rs-${tag}-setup`);
  for (const [k, v] of Object.entries(cfg)) await H.ev(`act({t:'cfg',k:${JSON.stringify(k)},v:${JSON.stringify(v)}})`);
  await H.waitForTimeout(400); await H.shot(`rs-${tag}-setup2`);
  await H.ev(`act({t:'start'})`); await H.waitForTimeout(900);
  if (await H.ev('G.phase') === 'bag'){
    await H.fill('#rsBagIn', 'Dragão voador'); await H.press('#rsBagIn', 'Enter');
    for (const w of ['Chuva de verão', 'Banana frita', 'Elevador quebrado']) { await H.fill('#rsBagIn', w); await H.press('#rsBagIn', 'Enter'); }
    await H.waitForTimeout(500); await H.shot(`rs-${tag}-bag`);
    await H.click('[data-rs="bagok"]');
    for (let i = 0; i < 30 && await H.ev('G.phase') === 'bag'; i++) await H.waitForTimeout(500);
  }
  console.log(tag, 'fase após saco', await H.ev('G.phase'), 'S', await H.ev('G.S'), 'shift', await H.ev('G.shift'));
  await H.waitForTimeout(600); await dealMine(H, tag, true);
  const rounds = cfg.rounds || 1;
  for (let guard = 0; guard < 400; guard++){
    const ph = await H.ev('G.phase');
    if (process.env.RSDBG && ph === 'deal' && ++global.__dc === 25) console.log('DEAL', await H.ev('JSON.stringify(G.deal)'), await H.ev('JSON.stringify(G.order)'), await H.ev('NET.roster.map(r=>r.id+":"+r.st).join()'));
    if (process.env.RSDBG) console.log('ph', ph, await H.ev('G.step+":"+G.ri+":"+G.rp'));
    if (ph === 'step'){
      // uma leitura só: em duas, o passo podia virar no meio e o teste esperava a tela errada
      const [dr, done] = await H.ev('[G.step % 2 === 1, !!G.done[myId()]]');
      if (!done){
        if (dr){
          await H.waitForSelector('#rsBanner'); await H.waitForTimeout(500); const box = await H.locator('#drawCv').boundingBox();
          await H.mouse.move(box.x + 60, box.y + 200); await H.mouse.down();
          for (let i = 0; i < 20; i++) await H.mouse.move(box.x + 60 + i * 8, box.y + 200 + Math.sin(i / 2) * 50 + i * 4);
          await H.mouse.up();
          if (guard % 7 === 0) await H.shot(`rs-${tag}-draw`);
          await H.click('#showBtn');
        } else {
          await H.waitForSelector('#rsGuess'); await H.fill('#rsGuess', 'Um palpite qualquer');
          if (guard % 7 === 1) await H.shot(`rs-${tag}-guess`);
          await H.click('[data-rs="submit"]');
        }
      }
      await H.waitForTimeout(500);
    } else if (ph === 'reveal'){
      let k = 0;
      while (await H.ev(`G.phase === 'reveal'`)){
        if (await H.ev('G.ri < 0')){ await H.waitForTimeout(500); if (k === 0) await H.shot(`rs-${tag}-pick`); await H.click('[data-rs="pick"]:not([disabled])'); await H.waitForTimeout(500); k++; continue; }
        await H.click('[data-rs="next"]'); await H.waitForTimeout(650); k++;
        if (k === 4) await H.shot(`rs-${tag}-reveal`);
        if (await H.ev('G.rp > G.S + 1')){ if (k < 40) await H.shot(`rs-${tag}-revend`); }
      }
    } else if (ph === 'recap'){ await H.waitForTimeout(900); await H.shot(`rs-${tag}-recap`); await H.click('[data-rs="round"]'); await H.waitForTimeout(500);
      if (await H.ev('G.phase') === 'deal'){ await H.waitForTimeout(500); await dealMine(H, tag, false); } }
    else if (ph === 'deal'){ await H.waitForTimeout(500); if (!await H.ev('G.deal[myId()].ok')) await dealMine(H, tag, false); }
    else if (ph === 'end') break;
    else await H.waitForTimeout(400);
  }
  await H.waitForTimeout(6500); await H.shot(`rs-${tag}-end`);
  console.log(tag, 'fase final', await H.ev('G.phase'), 'totais', await H.ev('JSON.stringify(G.totals)'), 'rodada', await H.ev('G.round'));
}
(async () => {
  const b = await launch(), H = await phone(b, { scheme: 'light' });
  await play(H, 'cartas5', 4, {rounds: 1, dt: 0, gt: 0});
  await H.ev(`endMode()`); await H.waitForTimeout(500);
  await H.ev(`startMode('rabisco')`);
  await play(H, 'saco4', 0, {rounds: 2, src: 'bag', bagN: 4, dt: 0, gt: 0, score: 'friend'}).catch(e => H.errs.push('saco: ' + e.message));
  await done(b, [H]);
})();
