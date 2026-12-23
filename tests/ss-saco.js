// Super Senha: saco preto e lista da Rajada, com anfitrião, um convidado de verdade e o Telão.
// Falha com PAROU (a palavra entrou e a tela de alguém não mudou), PAPEL (o papel de quem escreveu não voa), FECHA (o saco não fecha nas telas),
// SAIU (palavra da mesa que não sai na partida), PROPRIA (o sorteio favorece ou evita quem escreveu), IR (tocar na palavra não vai para ela), PRESO (a segunda partida abre com o
// saco fechado, ou ele não segue), LIMITE (não gasta
// pulo, ou passa do limite), DESFAZ, VAZOU (palavra que ainda vem aparece com a lista escondida) e CORTA.
// Uso: node tests/ss-saco.js   (quadros tests/out/sssc-*.png; CEL=360x640)
const { launch, phone, room, wait } = require('./lib');
(async () => {
  const b = await launch(), bad = [], no = (k, x = '') => bad.push(k + ' ' + x);
  await Promise.all(['dark', 'light'].map(async scheme => { try {
    const H = await phone(b, {scheme}), C = await phone(b, {scheme}), T = await phone(b, {hash:'#telao', scheme:'', ctx:{viewport:{width:1280, height:720}, isMobile:false, hasTouch:false}});
    await room(H, 5); await H.ev(`(botThink = () => {}, SIM.bots.forEach(b => { b.t.forEach(clearTimeout); b.t = []; }), 1)`);
    await H.ev(`(window.__q = {c:[], t:[]}, ['c', 't'].forEach(k => NET.peers.set('p' + k, {open:true, st:'idle', card:null, close(){}, send(o){ window.__q[k].push(JSON.stringify(o)); }})), hostMsg(NET.peers.get('pt'), {k:'hello', p:{id:'tvX', name:'Telão', tv:true}}), 1)`);
    await T.ev(`(TV.pair && (() => { const P = TV.pair; TV.pair = null; if (TVC.R) TVC.R.unsub('p/' + P.code); })(), NET.role = 'guest', NET.host = {open:true, send(){}}, NET.code = '4821', NET.rules = {rev:'together', rvl:'count'}, 1)`);
    await C.ev(`(window.__o = [], NET.role = 'guest', NET.host = {open:true, send(o){ window.__o.push(JSON.stringify(o)); }}, NET.code = '4821', NET.rules = {rev:'together', rvl:'count'}, 1)`);
    const me = await C.ev('myId()'); await H.ev(`(hostMsg(NET.peers.get('pc'), {k:'hello', p:{id:${JSON.stringify(me)}, name:'Rita', icon:'star', accent:'#5aa9ff'}}), 1)`);
    let run = true; const pump = (async () => { while (run){
      const q = await H.ev(`(() => { const q = window.__q; window.__q = {c:[], t:[]}; ['c', 't'].forEach(k => { const p = NET.peers.get('p' + k); if (p){ p.seen = Date.now(); p.open = true; } }); return q; })()`), o = await C.ev(`(() => { const o = window.__o; window.__o = []; return o; })()`);
      for (const [k, p] of [['c', C], ['t', T]]) if (q[k].length) await p.ev(`(${JSON.stringify(q[k])}.forEach(x => guestMsg(JSON.parse(x))), 1)`);
      if (o.length) await H.ev(`(${JSON.stringify(o)}.forEach(x => hostMsg(NET.peers.get('pc'), JSON.parse(x))), 1)`); await wait(40); } })().catch(e => { if (run) bad.push(scheme + ' FIO ' + e.message.slice(0, 200)); });
    const shot = async (n, l = [H, C, T]) => { for (const p of l) await p.shot(`sssc-${scheme}-${n}-${p === H ? 'anf' : p === C ? 'conv' : 'tv'}`); };
    const ate = async (f, ms = 9000) => { for (const t = Date.now(); Date.now() - t < ms;){ if (await f().catch(() => false)) return true; await wait(100); } return false; };   // espera acontecer: com a máquina cheia, tempo fixo engana
    // saco
    await H.ev(`(startMode('senha'), ssBank(), 1)`); await wait(1500); await H.ev(`(Object.assign(G.cfg, {room:'on', mode:'lr', fmt:'teams', tsize:2, tmake:'s', src:['app', 'bag'], bagN:2, bagEnd:'h', lrN:8, turns:1, endm:'turns', skipMode:'free', norep:false, time:300, lrHide:false, dev:'host', others:'all', banM:true}), act({t:'ssStart'}), 1)`); await wait(900);
    if (!await C.$('#ssBagIn')) throw new Error('convidado fora do saco: ' + await C.ev('G && G.phase'));
    const voa = p => p.evaluate(() => { window.__s = 0; clearInterval(window.__si); window.__si = setInterval(() => { window.__s = Math.max(window.__s, document.querySelectorAll('.ss-slip').length); }, 30); }), tela = p => p.evaluate(() => ({on: document.querySelectorAll('.ss-dots > i.on').length, tot: +((document.querySelector('.ss-bagn [data-k="bn"], .ss-tvbn b') || {}).textContent || -1)}));
    const N = () => H.ev(`G.pl.length`), conta = async (quem, n) => { for (const [k, p] of [['anfitrião', H], ['convidado', C], ['tv', T]]){ const r = await tela(p); if (r.on !== n || r.tot !== n) no('PAROU', `${scheme} ${quem}: ${k} mostra ${JSON.stringify(r)}, eram ${n}`); if (!await p.evaluate(() => window.__s)) no('PAPEL', `${scheme} ${quem}: ${k}`); } };
    await Promise.all([H, C, T].map(voa)); await C.fill('#ssBagIn', 'Pão de queijo'); await C.click('.ss-addf button'); await wait(420); await shot('voa'); await wait(1100); await conta('convidado escreveu', 1);
    if (!/Pão de queijo/.test(await C.evaluate(() => document.querySelector('.ss-mine').textContent))) no('PAROU', scheme + ' a própria palavra não aparece para quem escreveu');
    await Promise.all([H, C, T].map(voa)); await H.ev(`(G.pl.filter(x => x !== ${JSON.stringify(me)} && x !== myId()).forEach((id, i) => gameAct(id, {t:'ssBagAdd', w:'mesa ' + i})), 1)`); await wait(500); await shot('varios'); await wait(1500); await conta('três de uma vez', await N() - 1);
    await C.fill('#ssBagIn', 'Saci'); await C.click('.ss-addf button'); await wait(900); if (!await C.evaluate(() => document.querySelector('#ssBagIn').disabled)) no('PAROU', scheme + ' o campo não fecha depois da última palavra');
    await C.click('.ss-mine button'); await wait(700); if (await C.evaluate(() => document.querySelectorAll('.ss-mine button').length) !== 1) no('PAROU', scheme + ' tirar a palavra');
    await H.ev(`(act({t:'ssBagClose'}), 1)`); const tb = await H.ev('ssBagTot()');
    await Promise.all([['anfitrião', H], ['convidado', C], ['tv', T]].map(async ([k, p]) => { let m = ''; if (!await ate(async () => { m = await p.evaluate(() => document.querySelector('.ss-bagmt').textContent + (document.body.classList.contains('tv') || /fechado/.test(document.querySelector('.ss-bagm .mstate').textContent) ? '' : ' aberto')); return m.startsWith(tb + ' ') && !/aberto/.test(m); }, 3500)) no('FECHA', `${scheme} ${k} fecha com "${m}", são ${tb}`); }));
    await wait(600); await shot('fecha'); if (!await ate(async () => await H.ev('G.phase') === 'teams' && await C.ev('G.phase') === 'teams', 15000)) no('FECHA', scheme + ' ' + await H.ev('G.phase'));
    // Rajada: lista
    await H.ev(`(act({t:'ssDraw', mode:'all'}), act({t:'ssDrawSkip'}), 1)`); await wait(400); await H.ev(`(act({t:'ssTeamsOk'}), 1)`); await wait(400);
    const go = async cfg => { await H.ev(`(Object.assign(G.cfg, ${cfg}), G.phase === 'play' && (hostClear(ssWT), G.tn = null, ssPrep()), G.tn.dev = myId(), G.tn.st = 'go', G.tn.t0 = hostNow() - 3000, G.tn.c0 = G.tn.t0 - 3850, G.phase = 'play', ssWatch(), gPush(), 1)`); await wait(1100); };
    const lista = p => p.evaluate(() => [...document.querySelectorAll('.ss-lri')].map(e => [e.className.replace(/ss-lri|press/g, '').trim(), e.querySelector('.w').textContent])), carta = () => H.evaluate(() => { const c = [...document.querySelectorAll('#ssPlay .ss-card')].find(e => e.classList.contains('up')); return c && c._o && c._o.w; }), q = i => H.ev(`G.tn.q[${i}].w`), tap = i => H.click(`.ss-lri[data-ssgo="${i}"]`);
    await go(`{lrHide:false, skipMode:'free'}`); await shot('lista', [H, T]); await tap(4); await wait(250); await shot('indo', [H, T]); await wait(1100); await shot('foi', [H, T]);
    if (!await ate(async () => (await lista(H))[4][0] === 'cur' && (await lista(T))[4][0] === 'cur' && (await lista(H))[0][0] === 's')) no('IR', scheme + ' ' + JSON.stringify(await lista(H))); if (!await ate(async () => await carta() === await q(4))) no('IR', `${scheme} carta ${await carta()} no lugar de ${await q(4)}`);
    await H.click('[data-ssk="o"]'); await wait(1100); if (!await ate(async () => (await lista(H))[1][0] === 'cur' && await carta() === await q(1))) no('IR', scheme + ' depois do acerto devia vir a 2ª');
    await H.click('[data-ssk="u"]'); await wait(700); await H.click('[data-ssk="u"]'); await wait(900); if ((await lista(H))[0][0] !== 'cur' || await H.ev(`G.tn.log`) !== '') no('DESFAZ', scheme);
    await go(`{skipMode:'lim', skips:2}`); await tap(3); await wait(1100); if (!/1 restante/.test(await H.evaluate(() => document.querySelector('.ss-kb-sk').textContent))) no('LIMITE', scheme + ' não gastou'); await tap(5); await wait(1100); if (await H.$('[data-ssgo]')) no('LIMITE', scheme + ' ainda dá para tocar sem pulos'); await shot('limite', [H]);
    await go(`{lrHide:true, skipMode:'free'}`); await ate(async () => (await lista(T))[0][1] === await q(0) && (await lista(H))[0][1] === await q(0)); for (const [k, p] of [['controle', H], ['tv', T]]){ const l = await lista(p); if (l.slice(1).some(x => x[1] !== '•••') || l[0][1] === '•••') no('VAZOU', `${scheme} ${k} ${JSON.stringify(l)}`); } if (await H.$('[data-ssgo]')) no('VAZOU', scheme + ' toque com a lista escondida');
    await H.click('[data-ssk="s"]'); await wait(1000); const l = await lista(H); if (l[0][1] === '•••' || l[1][1] === '•••' || l[2][1] !== '•••') no('VAZOU', scheme + ' depois do pulo ' + JSON.stringify(l)); await shot('escondida', [H, T]);
    for (const p of [H, C, T]){ const c = await p.evaluate(() => [...document.querySelectorAll('.ss-lri .w, .ss-prog *, .ss-mine *')].filter(e => e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline').map(e => e.className + ' ' + e.textContent).slice(0, 3)); if (c.length) no('CORTA', scheme + ' ' + c); }
    run = false; await pump;
    // nova partida: o saco abre vazio e aberto, nos dois jogos; fechado, segue mesmo se o anfitrião recarregar (o relógio some)
    for (const m of ['lr', 'nt']){ await H.ev(`(G.cfg.mode = '${m}', act({t:'ssEndNow'}), act({t:'again'}), act({t:'ssStart'}), 1)`); await wait(700);
      const r = await H.evaluate(() => [!!document.querySelector('#ssBagIn:not([disabled])'), document.querySelectorAll('.ss-dots > i.on').length]); if (!r[0] || r[1]) no('PRESO', `${scheme} ${m} segunda partida ${JSON.stringify(r)}`);
      await H.fill('#ssBagIn', 'Violão'); await H.click('.ss-addf button'); await wait(500); if (await H.ev('ssBagTot()') !== 1) no('PRESO', `${scheme} ${m} não aceita palavra`);
      await H.ev(`(act({t:'ssBagClose'}), hostClear(MV.ssBagT), MV.ssBagT = 0, MV.ssBagK = '', renderMode(), 1)`); await ate(async () => await H.ev('G.phase') === 'teams', 12000); const f = await H.ev('G.phase'); if (f !== 'teams') no('PRESO', `${scheme} ${m} parou em ${f}`); }
    // partidas inteiras de mentira: as palavras da mesa têm que sair
    if (scheme === 'dark') for (const o of [`{mode:'lr', lrN:8, turns:1, endm:'turns'}`, `{mode:'lr', lrN:8, goal:20, endm:'goal'}`, `{mode:'nt', time:60, turns:2, endm:'turns'}`]){
      const n = await H.ev('G.pl.length'), r = await H.ev(`(() => { let want = 0, got = 0, own = 0; for (let z = 0; z < 60; z++){ Object.assign(G.cfg, {room:'on', fmt:'teams', tsize:2, rounds:false, enc:false, norep:false, skipMode:'free', lrHide:false, src:['app', 'bag'], diff:[1, 2, 3], bagN:3}, ${o}); G.gid = 'z' + z; G.phase = 'setup'; ssBegin(); G.pl.forEach((id, i) => G.bag[id] = ['aa', 'bb', 'cc'].map(x => x + i)); ssAfterBag(); ssDrawRun('all'); hostClear(MV.ssDrawT); ssNextPass();
        const s = new Set(); for (let t = 0; t < 200; t++){ const tn = G.tn, g = tn.g[0]; tn.log = tn.lr ? 'ooosof' : 'o'.repeat(6 + z % 5); tn.st = 'go'; tn.t0 = hostNow(); ssClose(); G.hist[G.hist.length - 1].cards.forEach(e => { if (e.s === 'bag' && (tn.lr || e.r !== 'm')){ s.add(e.w); if (e.by.includes(g)) own++; } }); ssAfterVez(); if (G.phase === 'score'){ if (G.scoreEnd) break; ssNextPass(); } } want += G.pl.length * 3; got += s.size; } return [got / want, own / got]; })()`);
      console.log(o, 'saíram', (r[0] * 100).toFixed(1) + '%', 'para o próprio autor', (r[1] * 100).toFixed(1) + '%, o esperado é', (100 / n).toFixed(1) + '%'); if (r[0] < .97) no('SAIU', o + ' ' + r[0]); if (Math.abs(r[1] * n - 1) > .4) no('PROPRIA', o + ' ' + r[1]); }
    for (const p of [H, C, T]) p.errs.forEach(e => bad.push('ERRO ' + e));
  } catch(e){ bad.push(scheme + ' QUEBROU ' + e.stack.slice(0, 400)); } }));
  bad.forEach(x => console.log(x)); console.log(bad.length ? 'FALHOU' : 'ok'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
