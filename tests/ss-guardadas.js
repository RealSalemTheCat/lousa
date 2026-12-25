// Super Senha: palavras guardadas no saco preto e a tela do saco com o teclado aberto (visualViewport de mentira, como no Android).
// Falha com CHOVE (as guardadas não entram ao abrir, ou a conta fica errada), VAZOU (a palavra guardada aparece para a mesa antes da hora),
// TECLADO (saco, campo ou papel fora da parte visível), SALTO (o saco pula ao abrir ou fechar o teclado), PUXA (puxar uma guardada), CHEGA ("Já chega"),
// SOZINHO (com zero palavras de cada um o saco não enche e segue), GUARDA (o que a mesa escreveu não fica guardado, ou a derrubada fica),
// FIM (cartão do fim da partida) e JANELA (lista: mostrar, tirar, esvaziar).
// Uso: node tests/ss-guardadas.js   (quadros tests/out/ssgd-*.png; CEL=360x640)
const { launch, phone, room, wait } = require('./lib');
const [CW, CH] = (process.env.CEL || '412x839').split('x').map(Number), KB = Math.round(CH * .4), TAG = process.env.CEL ? '-' + CW : '';
const FAKE = `(() => { const et = new EventTarget(), v = {k: 0}; Object.defineProperty(window, 'visualViewport', {value: Object.defineProperties(et, {height:{get(){ return ${CH} - v.k; }}, width:{get(){ return ${CW}; }}, offsetTop:{get(){ return 0; }}, offsetLeft:{get(){ return 0; }}, scale:{get(){ return 1; }}})});
  window.__kb = h => { v.k = h || 0; et.dispatchEvent(new Event('resize')); }; })()`;
const PAL = ['Chinelo virado', 'Pastel de feira', 'Tio do pavê', 'Fila de banco', 'Dormir de meia', 'Vizinha fofoqueira', 'Pão de queijo', 'Caneta sem tampa', 'Gato no telhado', 'Festa junina', 'Rede na varanda', 'Bolo de cenoura'];
(async () => {
  const b = await launch(), bad = [], no = (k, x = '') => bad.push(k + ' ' + x);
  await Promise.all(['dark', 'light'].map(async scheme => { try {
    const H = await phone(b, {scheme}); await H.addInitScript(FAKE); await H.reload(); await wait(1300); await H.ev(`(S.g.scheme = '${scheme}', save(), applyTheme(), 1)`); await room(H, 5); await H.ev(`(botThink = () => {}, SIM.bots.forEach(b => { b.t.forEach(clearTimeout); b.t = []; }), 1)`);
    const ate = async (f, ms = 9000) => { for (const t = Date.now(); Date.now() - t < ms;){ if (await f().catch(() => false)) return true; await wait(80); } return false; };
    const shot = n => H.shot(`ssgd-${scheme}${TAG}-${n}`), num = () => H.evaluate(() => +document.querySelector('.ss-bagc').textContent), box = s => H.evaluate(s => { const e = document.querySelector(s); if (!e || !e.offsetParent) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }, s);
    const open = async cfg => { await H.ev(`(Object.assign(G.cfg, {room:'on', mode:'nt', fmt:'teams', tsize:2, src:['app', 'bag'], bagN:2, bagOld:8, bagEnd:'all', turns:1, endm:'turns', judge:'vote', enc:false, rounds:false}, ${cfg}), act({t:'ssStart'}), 1)`); };
    await H.ev(`(startMode('senha'), ssBank(), 1)`); await wait(1300);
    await H.ev(`(S.g.ssSack = ${JSON.stringify(PAL)}.map((w, i) => ({w, at: i < 3 ? Date.now() - 1e6 : 0, n: i < 3 ? 2 : 0, in: 1})), 1)`);
    // abre com as guardadas
    await open('{}'); await wait(1000); await shot('1-chove'); const meio = await num(); if (!await ate(async () => await num() === 8, 4000)) no('CHOVE', `${scheme} ${await num()} de 8`); if (meio > 8) no('CHOVE', scheme + ' passou');
    if (!await H.ev(`(() => { const t = JSON.stringify(G); return ${JSON.stringify(PAL)}.every(w => !t.includes(w)); })()`)) no('VAZOU', scheme + ' palavra em G');
    if (await H.ev(`SSD.old.some(w => ${JSON.stringify(PAL.slice(0, 3))}.includes(w))`)) no('CHOVE', scheme + ' saiu primeiro uma que já tinha saído');
    await wait(900); await shot('2-aberto');
    // teclado
    await H.focus('#ssBagIn'); const mede = h => H.evaluate(h => new Promise(res => { const out = [], t0 = performance.now(), f = () => { const r = document.querySelector('.ss-bagw').getBoundingClientRect(), t = performance.now() - t0; out.push([t, r.top + r.height / 2]); if (t < 650) requestAnimationFrame(f); else res(out); }; f(); window.__kb(h); }), h);
    const salto = (r, q) => { let m = 0; for (let i = 1; i < r.length; i++) m = Math.max(m, Math.abs(r[i][1] - r[i-1][1]) / Math.max(1, (r[i][0] - r[i-1][0]) / 16.7)); const d = Math.abs(r[r.length-1][1] - r[0][1]); if (m > Math.max(14, d * .4)) no('SALTO', `${scheme} ${q}: ${Math.round(m)} de ${Math.round(d)}`); };
    salto(await mede(KB), 'abre'); await wait(200); await shot('3-teclado'); const vis = CH - KB, B = await box('.ss-bagw'), I = await box('.ss-addf');
    if (!B || B[1] < 50 || B[3] > I[1] + 2 || B[3] - B[1] < 90) no('TECLADO', `${scheme} saco ${B} campo ${I}`); if (!I || I[3] > vis || vis - I[3] > 90) no('TECLADO', `${scheme} campo ${I} teclado em ${vis}`);
    await H.fill('#ssBagIn', 'Rapadura da vó'); await H.click('.ss-addf button'); const via = []; for (let i = 0; i < 7; i++){ await shot('4-cai-' + i); via.push(await H.evaluate(() => { const s = document.querySelector('.ss-slip'); if (!s) return null; const r = s.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom), !!s.closest('.ss-slipw')]; })); }
    if (!via.some(Boolean) || via.some(v => v && (v[0] < 0 || (!v[2] && v[1] > vis)))) no('TECLADO', `${scheme} papel ${JSON.stringify(via)}`);
    if (!await ate(async () => await num() === 9, 3000)) no('CHOVE', scheme + ' depois de escrever ' + await num());
    // puxar uma guardada: a pessoa não vê qual é
    await H.click('[data-ss="bagpull"]'); if (!await ate(async () => await num() === 10, 3000)) no('PUXA', scheme + ' conta ' + await num());
    if (!await H.ev(`(() => { const l = G.bag[myId()]; return l.length === 2 && l[1][0] === '#' && !!SSD.pull[l[1]] && !SSD.old.includes(SSD.pull[l[1]]) && G.sk === 3; })()`)) no('PUXA', scheme + ' ' + JSON.stringify(await H.ev('[G.bag, G.sk]')));
    salto(await mede(0), 'fecha'); await wait(500); await shot('5-puxou'); if (!/De outra partida/.test(await H.evaluate(() => document.querySelector('.ss-mine').textContent))) no('PUXA', scheme + ' sem aviso');
    // os outros: um escreve, os demais dizem que já chega; o saco fecha sozinho
    await H.ev(`(G.pl.filter(x => x !== myId()).forEach((id, i) => { gameAct(id, {t:'ssBagAdd', w:'Mesa ' + 'abcdefg'[i] + 'na'}); if (i) gameAct(id, {t:'ssBagOk'}); }), 1)`); await wait(1700); await shot('6-mesa'); if (await H.ev('!!G.bagShut')) no('CHEGA', scheme + ' fechou antes');
    await H.ev(`(gameAct(G.pl.find(x => x !== myId()), {t:'ssBagOk'}), 1)`); if (!await H.ev('!!G.bagShut')) no('CHEGA', scheme + ' não fechou'); for (let i = 0; i < 12; i++){ await shot('7-fecha-' + String(i).padStart(2, '0')); await wait(200); }
    if (!await ate(async () => await H.ev('G.phase') === 'teams', 12000)) no('CHEGA', scheme + ' parou em ' + await H.ev('G.phase'));
    const nS = await H.ev('ssSack().length'), nT = await H.ev('G.pl.length'); if (nS !== PAL.length + nT) no('GUARDA', `${scheme} ${nS}, esperado ${PAL.length + nT}`);
    // cartas: a de outra partida se apresenta; a derrubada na contestação não fica
    await H.ev(`(act({t:'ssDraw', mode:'all'}), act({t:'ssDrawSkip'}), act({t:'ssTeamsOk'}), 1)`); if (!await H.ev(`SSD.bag.concat(G.tn.q).filter(x => x.s === 'bag' && x.old).length === 9`)) no('GUARDA', scheme + ' cartas de outra partida');
    await H.ev(`(G.hist.push({k:G.tn.k, g:G.tn.g, d:G.tn.d, round:1, rule:-1, cards:[{w:'Rapadura da vó', s:'bag', by:[myId()], r:'f', x:1, i:0}], bonus:0, dur:1, ts:[]}), act({t:'ssEndNow'}), 1)`); await wait(500);
    if (await H.ev(`ssSack().some(x => x.w === 'Rapadura da vó')`)) no('GUARDA', scheme + ' derrubada ficou');
    // o cartão que vale é o da final (o do fim simples fica por baixo)
    for (let k = 0; k < 60 && !await H.ev('!!(PF.sh && PF.sh.S)'); k++) await wait(200); await H.ev('(PF.sh.skip(), 1)'); for (let k = 0; k < 120 && !await H.ev('PF.sh.t > PF.sh.T.Tp + 2.5'); k++) await wait(200);
    await H.click('.pf .pf-gob'); if (!await ate(() => H.evaluate(() => !!document.querySelector('.pf .ss-gd')))) no('FIM', scheme + ' o cartão não aparece na tela de destaques'); await wait(900);
    await H.evaluate(() => document.querySelector('.pf .ss-gd').scrollIntoView({block:'end'})); await wait(700); await shot('8-fim-a'); await wait(1500); await shot('8-fim');
    const t0 = await H.ev('ssSack().length'); await H.click('.pf .ss-gdx'); await wait(300); if (await H.ev('ssSack().length') !== PAL.length || !/não foram/.test(await H.evaluate(() => document.querySelector('.pf .ss-gd').textContent))) no('FIM', scheme + ' não guardar ' + await H.ev('ssSack().length + " " + JSON.stringify(G.sack)')); await H.click('.pf .ss-gdx'); await wait(300); if (await H.ev('ssSack().length') !== t0) no('FIM', scheme + ' guardar de novo');
    // ninguém escreve: enche, fecha e segue
    await H.ev(`(act({t:'again'}), 1)`); await wait(400); await open('{bagN:0, bagOld:6}'); await wait(1900); await shot('9-sozinho'); if (await H.$('#ssBagIn')) no('SOZINHO', scheme + ' mostra o campo'); if (!await ate(async () => await H.ev('G.phase') === 'teams', 14000)) no('SOZINHO', scheme + ' parou');
    // janela
    await H.ev(`(act({t:'ssEndNow'}), act({t:'again'}), 1)`); await wait(500); await H.evaluate(() => document.querySelector('[data-ss="sack"]').scrollIntoView({block:'center'})); await wait(200); await shot('10-ajustes'); await H.click('[data-ss="sack"]'); await wait(500); await shot('11-janela');
    const A = await H.ev('ssSack().length'); await H.click('[data-sk="show"]'); await wait(400); await shot('12-mostra'); await H.click('[data-sk="del"]'); await wait(600); if (await H.ev('ssSack().length') !== A - 1) no('JANELA', scheme + ' tirar'); await H.click('[data-sk="all"]'); await wait(300); await H.click('#cfm .pri, #cfm [data-ok], #cfm button:last-child'); await wait(400); if (await H.ev('ssSack().length')) no('JANELA', scheme + ' esvaziar'); await H.click('#ssSk .nbtn.pri'); await wait(400);
    if (await H.$('#ssSk')) no('JANELA', scheme + ' não fecha');
    H.errs.forEach(e => bad.push('ERRO ' + e));
  } catch(e){ bad.push(scheme + ' QUEBROU ' + e.stack.slice(0, 500)); } }));
  bad.forEach(x => console.log(x)); console.log(bad.length ? 'FALHOU' : 'ok'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
