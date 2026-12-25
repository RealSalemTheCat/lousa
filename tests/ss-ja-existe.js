// Senha, palavra ou pergunta digitada no saco preto que já existe no banco. Falha com AVISO (não avisa, avisa à toa, ou some e aparece fora de hora),
// LUGAR (o aviso empurra a tela, corta ou fica por cima do erro), CARTA (no Três Fases não virou carta comum; nos outros perdeu a roupa do saco),
// GUARDA (a que já existe foi guardada, ou a nova não foi), DUAS (sai pelo saco e pelo banco), CONVIDADO e ERRO.
// Uso: node tests/ss-ja-existe.js   (quadros tests/out/ssje-*.png; CEL=320x568)
const { launch, phone, room, wait } = require('./lib'), { pair } = require('./netlib');
const [CW, CH] = (process.env.CEL || '412x839').split('x').map(Number), KB = Math.round(CH * .4);
const FAKE = `(() => { const et = new EventTarget(), v = {k: 0}; Object.defineProperty(window, 'visualViewport', {value: Object.defineProperties(et, {height:{get(){ return ${CH} - v.k; }}, width:{get(){ return ${CW}; }}, offsetTop:{get(){ return 0; }}, offsetLeft:{get(){ return 0; }}, scale:{get(){ return 1; }}})});
  window.__kb = h => { v.k = window.__kbh = h || 0; et.dispatchEvent(new Event('resize')); }; })()`;
(async () => {
  const b = await launch(), bad = [], no = (k, x = '') => { bad.push(k); console.log(k, x); };
  const on = H => H.evaluate(() => { const e = document.getElementById('ssBagHas'), c = e && getComputedStyle(e), r = e && e.getBoundingClientRect(); return e ? {on: e.classList.contains('on') && +c.opacity > .9 && c.visibility === 'visible', r: r.right, sw: e.scrollWidth, w: e.clientWidth, vis: Math.min(innerHeight, (window.__kbh || 0) ? innerHeight - window.__kbh : 1e9, e.closest('.mb').getBoundingClientRect().bottom) - r.bottom, top: r.top, form: document.querySelector('.ss-addf input').getBoundingClientRect().bottom, next: (document.querySelector('.ss-mine') || e).getBoundingClientRect().top} : null; });
  const put = async (H, t) => { await H.fill('#ssBagIn', t); await wait(350); return (await on(H)).on; };
  const send = async H => { await H.click('.ss-addf button'); await wait(500); };
  // o convidado carrega o banco sozinho, ao tocar no campo
  const convidado = async () => { const {H, Gp} = await pair(b, {bots: 2}); await H.ev(`(startMode('senha'), 1)`); await wait(1200); await H.ev(`(Object.assign(G.cfg, {room:'on', mode:'nt', src:['app', 'bag'], bagN:2, bagOld:0}), act({t:'ssStart'}), 1)`); await wait(1500);
    if (await Gp.ev('!!SSB')) no('CONVIDADO', 'carregou antes da hora'); await Gp.fill('#ssBagIn', 'cachorro'); await wait(1500); if (!(await on(Gp)).on) no('CONVIDADO', 'sem aviso'); await Gp.click('.ss-addf button'); await wait(900);
    if (await H.ev(`Object.values(G.bag).flat().join()`) !== 'cachorro' && !(await H.ev(`Object.values(G.bag).flat().includes('cachorro')`))) no('CONVIDADO', 'não chegou'); if ((await on(Gp)).on) no('AVISO', 'ficou no convidado'); H.errs.concat(Gp.errs).forEach(e => no('ERRO', e)); };
  // as partes não dependem uma da outra: cada uma no seu navegador de bolso, ao mesmo tempo
  await Promise.all([['dark', 'nt'], ['light', 'tf'], ['light', 'outros'], ['dark', 'convidado']].map(async ([scheme, parte]) => { try {
    if (parte === 'convidado') return await convidado();
    const H = await phone(b, {scheme}); await H.addInitScript(FAKE); await H.reload(); await wait(1200); await H.ev(`(S.g.scheme = '${scheme}', save(), applyTheme(), 1)`); await room(H, 5); await H.ev(`(botThink = () => {}, SIM.bots.forEach(b => { b.t.forEach(clearTimeout); b.t = []; }), 1)`);
    const outros = ws => H.ev(`(G.pl.filter(x => x !== myId()).forEach((id, i) => { const w = ${JSON.stringify(ws)}[i]; if (w) gameAct(id, {t:'ssBagAdd', w}); gameAct(id, {t:'ssBagOk'}); }), 1)`);
    const start = async (jogo, cfg) => { await H.ev(`(S.g.ssSack = [{w:'girafa', at:0, n:0, in:1}], S.g.caSack = [], startMode('${jogo}'), 1)`); await wait(1200); await H.ev(`(Object.assign(G.cfg, ${cfg}), act({t:'${jogo === 'senha' ? 'ssStart' : 'start'}'}), 1)`); await wait(1500); };
    if (parte === 'nt'){
    // Carta na Testa, saco e banco juntos
    await start('senha', `{room:'on', mode:'nt', fmt:'teams', tsize:2, src:['app', 'bag'], bagN:3, bagOld:0, bagEnd:'all', turns:1, endm:'turns', enc:false, rounds:false, norep:false}`);
    const a = await on(H); if (!a || a.on) no('AVISO', 'com o campo vazio'); await H.shot(`ssje-${scheme}-0`);
    for (const [t, q] of [['Xícara voadora', false], ['cachor', false], ['cachorro', true], ['LEAO', true], ['Leão', true], ['guarda chuva', true], ['cachôrro', false], ['Elefante ', true]]) if (await put(H, t) !== q) no('AVISO', `${scheme} "${t}" devia ser ${q}`);
    const m = await on(H); await H.shot(`ssje-${scheme}-1`); if (Math.abs(m.next - m.form - a.next + a.form) > .5 || m.vis < 0 || m.sw > m.w || m.top < m.form) no('LUGAR', JSON.stringify([a, m]));
    // teclado aberto: o aviso fica entre o campo e o teclado
    await H.focus('#ssBagIn'); await H.evaluate(k => window.__kb(k), KB); await wait(700); const k = await on(H); await H.shot(`ssje-${scheme}-t`); if (!k.on || k.vis < 0 || k.top < k.form) no('LUGAR', 'teclado ' + JSON.stringify(k)); await H.evaluate(() => window.__kb(0)); await wait(600);
    await send(H); if ((await on(H)).on) no('AVISO', 'ficou depois de enviar');
    // erro e aviso não se cobrem
    await put(H, 'elefante'); await H.click('.ss-addf button'); await wait(500); await H.shot(`ssje-${scheme}-2`); if ((await on(H)).on) no('LUGAR', 'por cima do erro');
    if (!await put(H, 'Tigre')) no('AVISO', 'não volta depois do erro'); if (await H.ev(`document.getElementById('ssBagErr').getAnimations().some(a => a.playState === 'running')`)) no('LUGAR', 'erro por baixo do aviso');
    await H.ev(`(gPush(), 1)`); await wait(400); if (!(await on(H)).on) no('AVISO', 'some quando a mesa escreve'); await H.fill('#ssBagIn', 'Xícara voadora'); await send(H);
    await H.ev(`(act({t:'ssBagOk'}), 1)`); await outros(['zebra', 'Pudim do tio', 'coelho']); await wait(300); if (await H.ev('G.phase') === 'bag'){ await H.ev(`(act({t:'ssBagClose'}), act({t:'ssBagGo'}), 1)`); } await wait(400);
    let g = await H.ev(`({s: ssSack().map(x => x.w), bag: SSD.bag.map(x => x.w + ':' + x.s), dk: SSD.deck.map(x => normT(x.w))})`);
    if (g.s.sort().join() !== ['Pudim do tio', 'Xícara voadora', 'girafa'].join()) no('GUARDA', g.s.join()); if (g.bag.length !== 5 || !g.bag.every(x => x.endsWith(':bag'))) no('CARTA', g.bag.join());
    if (['elefante', 'zebra', 'coelho'].some(w => g.dk.includes(w)) || g.dk.length < 500) no('DUAS', g.dk.length);
    // baralho refeito no meio da partida, e o saco sozinho que o banco completa
    if (await H.ev(`ssBuildDeck().concat((G.cfg.src = ['bag'], ssBuildDeck(true))).some(x => ['elefante', 'zebra', 'coelho'].includes(normT(x.w)))`)) no('DUAS', 'baralho refeito');
    }
    if (parte === 'tf'){
    // Três Fases: digitada igual à do banco é carta comum; duas pessoas com a mesma não derrubam nada
    await start('senha', `{room:'on', mode:'tf', src:['app'], tfW:'all', rCards:12, norep:false}`); await H.ev(`(act({t:'ssDraw', mode:'all'}), act({t:'ssDrawSkip'}), act({t:'ssTeamsOk'}), 1)`); await wait(900);
    if (await H.ev('G.phase') !== 'bag') no('ERRO', 'Três Fases em ' + await H.ev('G.phase'));
    if (!await put(H, 'leao')) no('AVISO', 'Três Fases'); await H.shot(`ssje-${scheme}-3`); await send(H); await H.fill('#ssBagIn', 'Xícara voadora'); await send(H);
    await H.ev(`(() => { const o = G.pl.filter(x => x !== myId()), x = G.sg[o[0]][0]; gameAct(o[0], {t:'ssSgPick', n: x.n}); gameAct(o[1], {t:'ssBagAdd', w: x.w}); window.__sg = x.w; act({t:'ssBagClose'}); act({t:'ssBagGo'}); })()`); await wait(500);
    g = await H.ev(`({d: SSD.deck.map(x => [x.w, x.s, x.c]), s: ssSack().map(x => x.w), sg: window.__sg})`); const ca = w => g.d.filter(x => x[0].toLowerCase() === w.toLowerCase());
    if (ca('leão').length !== 1 || ca('leão')[0][1] !== 'app' || ca('leão')[0][2] !== 0) no('CARTA', 'Três Fases: ' + JSON.stringify(g.d)); if ((ca('Xícara voadora')[0] || [])[1] !== 'bag') no('CARTA', 'a nova perdeu a roupa do saco'); if (ca(g.sg).length !== 1 || g.d.length !== 12) no('DUAS', `Três Fases: ${g.d.length} cartas`);
    if (g.s.sort().join() !== 'Xícara voadora,girafa') no('GUARDA', 'Três Fases: ' + g.s);
    }
    if (parte === 'outros'){
    // Impostor e É a Sua Cara
    await start('impostor', `{src:['app', 'bag'], bagN:2, bagOld:0, norep:false}`); if (!await put(H, 'girafa')) no('AVISO', 'Impostor'); await H.shot(`ssje-${scheme}-4`); await H.fill('#ssBagIn', 'cachorro'); await send(H); await H.fill('#ssBagIn', 'Pudim do tio'); await send(H);
    if (!await H.ev(`(() => { imAfterBag(); const s = ssSack().map(x => x.w); return s.includes('Pudim do tio') && !s.includes('cachorro'); })()`)) no('GUARDA', 'Impostor');
    if (await H.ev(`(() => { const G0 = G.cfg.rounds; G.cfg.rounds = 1e9; SSD.bag = [{w:'cachorro', s:'bag', by:[]}]; IMD = {gid: G.gid, imps:[], votes:{}, out:[]}; const f = SSB; SSB = SSB.filter(x => ['cachorro', 'gato'].includes(x.w)); let r = 0; for (let i = 0; i < 40; i++) if (imWord(G.pl, 1).x.w === 'cachorro') r++; SSB = f; G.cfg.rounds = G0; return r; })()`)) no('DUAS', 'Impostor');
    await start('cara', `{src:['app', 'bag'], bagN:2, bagOld:0}`); const q = await H.ev(`CAB[0].t`); if (!await put(H, q.replace('?', '').toLowerCase())) no('AVISO', 'É a Sua Cara: ' + q); await H.shot(`ssje-${scheme}-5`); await send(H); await H.fill('#ssBagIn', 'Quem dança melhor com o tio do pudim'); await send(H);
    if (await H.ev(`(() => { imAfterBag(); return ssSack().map(x => x.w).join(); })()`) !== 'Quem dança melhor com o tio do pudim?') no('GUARDA', 'É a Sua Cara: ' + await H.ev(`JSON.stringify(ssSack())`));
    }
    H.errs.forEach(e => no('ERRO', e)); await H.close();
  } catch(e){ no('QUEBROU', parte + ' ' + e.stack.slice(0, 400)); } }));
  console.log(bad.length ? 'FALHOU' : 'ok'); await b.close(); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.log('QUEBROU', e); process.exit(1); });
