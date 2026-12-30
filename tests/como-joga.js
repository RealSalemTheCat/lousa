// Como joga: a explicação animada antes da partida, no celular do anfitrião, no Telão e com cada combinação de regras.
// Uso: node tests/como-joga.js [casos,separados]   (CEL, SCH, TV=1280x720, N=5 pessoas, FOTOS=1 grava tests/out/cj-<caso>-<passo>.png)
// Falha com: PASSAGEM (a partida aparece antes de a tela estar coberta, a passagem falta, sobra ou deixa a preparação sair do lugar), ABRE, PASSO (dedo fora do botão ou passo que não termina), TELAO (TV em outro passo), CORTA (texto não cabe), FORA (celular de mentira fora do lugar), SUJA (mudou a partida), FECHA, COMECA e ERRO.
const { launch, hostTv, wait, OUT } = require('./lib'), path = require('path');
// JOGO=impostor muda o jogo. Nos casos de cada um: calmo = movimento reduzido na passagem, so = este celular fechou a explicação, abre = fase que vem depois
const JOGOS = {
  cara: {mapa:'CA_CJ', def:'CA_DEF', calmo:'um', so:'cego', casos: {normal: '{}', saco: `{src:['app','bag']}`, um: `{room:'off'}`, aponta: `{vt:'hand'}`, pts: `{pimw:'pts', pimx:3, pimr:'bet'}`, aposta: `{pimr:'bet'}`, cego: `{pim:0, show:false, swap:false, self:false, vtime:0, board:0, score:'flee'}`, prenda: `{prn:true, prW:['fim'], prT:['prenda','dose']}`, dose: `{prn:true, pim:0, prW:['foto'], prT:['dose'], prN:3}`, sorteio: `{prn:true, prT:['dose','prenda'], prHow:'rand'}`}, abre: 'vote',
    fim: {bag:4600, ask:2300, swap:4700, pass:3500, vote:5700, hand:8300, photo:7600, pim:8300, pay:9800, score:3700}},
  impostor: {mapa:'IM_CJ', def:'IM_DEF', calmo:'escrita', so:'fixa', casos: {normal: '{}', saco: `{src:['app','bag']}`, nota: `{cl:'note', clo:true, ctime:30, imps:2, know:true, last:'type'}`, escrita: `{cl:'write', swap:false, last:'no'}`, fixa: `{dec:'fixed', maxr:2, vtime:0, cat:false, rounds:1}`, prenda: `{prn:true, prW:['fim'], prT:['prenda','dose']}`, pego: `{prn:true, prW:['pego'], prT:['dose'], prN:3}`}, abre: /^(intro|card)$/,
    fim: {bag:4600, card:5300, clue:6600, write:6700, decide:4700, vote:5700, drop:7200, pay:9800, score:3700}},
  senha: {mapa:'SS_CJ', def:'SS_DEF', calmo:'solo', so:'tv', casos: {normal: `{room:'on'}`, saco: `{room:'on', src:['app','bag'], rounds:true, gest:'taps', skipMode:'lim'}`, tv: `{room:'on', where:'tv', tsize:3, enc:true, look:'plate', foulPts:1}`, rajada: `{room:'on', mode:'lr', fmt:'rr'}`, fases: `{...ssPresets('tf')[0][5], mode:'tf', room:'on'}`, solo: `{room:'on', fmt:'solo', who:'opp', gest:'tilt', endm:'goal'}`, inclina: `{room:'on', gest:'tilt', skipMode:'cost', endm:'both'}`}, abre: /^(teams|prep)$/,
    fim: {bag:4600, team:3600, roles:2600, play:8000, skip:8600, f3:6400, rounds:3200, enc:4400, score:4400}},
  stop: {mapa:'AD_CJ', def:'STOP_DEF', calmo:'zera', so:'bonus', casos: {normal: '{}', zera: `{review:'player', rule:'zero', time:60, endm:'rounds', draw:'reel'}`, bonus: `{review:'player', rule:'bonus', endm:'goal', swapMax:2, tieV:'host'}`, igual: `{uniq:10, rep:10, endm:'both', draw:'cards'}`}, abre: 'draw',
    fim: {letter:5600, write:4600, stop:4000, vote:7600, list:4600, pts:8000, used:7400, score:3800}},
  con: {mapa:'CX_CJ', def:'CX_DEF', calmo:'mao', so:'um', casos: {normal: '{}', cartas: `{roll:'deck', lay:'hand', vote:'live', time:120}`, mao: `{lay:'hand', rep:'free'}`, um: `{lay:'one', vote:'live', rounds:1}`}, abre: 'roll',
    fim: {roll:4800, write:4600, judge:7200, match:6500, rep:5600, score:3800}},
  rabisco: {mapa:'RS_CJ', def:'RS_DEF', calmo:'carta', so:'amigo', casos: {normal: '{}', saco: `{src:'bag', wordAt:'first'}`, carta: `{src:'cards', score:'none'}`, amigo: `{src:'app', pick:'choose', score:'friend', revBy:'owner', dt:60, gt:30}`}, abre: 'deal',
    fim: {bag:4600, word:4600, draw:5600, pass:5900, open:6600, pts:4300, score:3800}},
  traco: {mapa:'TC_CJ', def:'TC_DEF', calmo:'surpresa', so:'segredo', casos: {normal: '{}', roleta: `{tw:'draw', endm:'goal'}`, um: `{tw:'one', full:0, hm:'fix'}`, segredo: `{sl:'dica', near:false, endm:'goal', gfin:false}`, surpresa: `{tw:'mix', hm:'no'}`}, abre: 'pick',
    fim: {pick:3300, wheel:7000, twist:3200, draw:5800, guess:5000, hint:4100, pts:4300, score:3700}},
  fluxo: {mapa:'FL_CJ', def:'{}', calmo:'cada', so:'vira', casos: {normal: `{revMode:'together', rvl:'count'}`, vira: `{revMode:'timer', rvl:'host', tie:'all'}`, cada: `{revMode:'each', uniq2:false}`, direto: `{revMode:'together', rvl:'now', pool:80, poolMan:true}`}, abre: 'write',
    fim: {ask:3200, write:4700, show:4300, flow:8200, tie:6000, score:3700}},
};
const JG = process.env.JOGO || 'cara', J = JOGOS[JG], CASOS = J.casos, FIM = J.fim;
(async () => {
  const b = await launch(), bad = [], no = (k, x) => { bad.push(`${k} ${x}`); console.log('  falhou:', k, x); }, [w, h] = (process.env.TV || '1280x720').split('x').map(Number), {H, T, end} = await hostTv(b, {n: (+process.env.N || 5) - 1, w, h}), er = [];
  for (const P of [H, T]) P.on('console', m => { if (m.type() === 'error' && !/WebSocket|ERR_|net::/.test(m.text())) er.push(m.text()); });
  await H.ev(`(S.g.scheme = '${process.env.SCH || 'dark'}', S.g.mute = true, save(), applyTheme(), botThink = () => {}, 1)`); await wait((+process.env.N || 5) * 450);
  for (const [c, cfg] of Object.entries(CASOS)){
    if (process.argv[2] && !process.argv[2].split(',').includes(c)) continue; await H.ev(`(startMode('${JG}'), Object.assign(G.cfg, ${J.def}, ${cfg}), ${JG === 'fluxo' ? `Object.assign(S.g, PD_G, ${cfg}), pushRoster(),` : ''} ${c === 'um' ? `(S.g.ssNames = ['Vovó Lurdes','Tio Zé','Maria Fernanda','Bartolomeu'].map((name, i) => ({id:'nm-t' + i, name, icon:'star', accent: ACCENTS[i], on:true})))` : '(S.g.ssNames = [])'}, gPush(), 1)`); await wait(500);
    const antes = await H.ev(`JSON.stringify([G.cfg, G.totals, G.cards, G.phase])`), bt = await H.$('.mode [data-cj="go"]'); if (!bt){ no('ABRE', c + ' sem botão'); continue; } await bt.click(); await wait(700);
    const L = await H.ev(`cjList().map(x => Object.keys(${J.mapa}).find(k => ${J.mapa}[k] === x.run))`); console.log(c, L.join(' > '));
    for (let i = 0; i < L.length; i++){
      if (process.env.FOTOS) for (const k of [.35, .62]){ await wait(FIM[L[i]] * (k === .35 ? .35 : .27)); await H.shot(`cj-${process.env.TAG || JG + '-'}${c}-${i}${L[i]}-${k}`); if (k === .62) await T.shot(`cj-${process.env.TAG || JG + '-'}${c}-${i}${L[i]}-tv${k}`); }
      await wait(FIM[L[i]] * (process.env.FOTOS ? .38 : 1) + 300);
      for (const [P, nm] of [[H, 'celular'], [T, 'Telão']]){
        const r = await P.evaluate(() => { const q = s => document.querySelector(s), e = q('.cj'); if (!e) return null; const R = x => x.getBoundingClientRect(), a = R(e), f = R(q('.cj-ph')), t = q('.cj-tx:last-child'), c = R(q('.cj-cap')), tr = R(t), sp = R(q('.cj-sp'));
          return {t: q('.cj-t1').textContent, on: document.querySelectorAll('.cj-sg.on').length, corta: tr.height > c.height + 1 || [...t.children].some(x => x.scrollWidth > x.clientWidth + 1), fora: f.left < sp.left - 1 || f.right > sp.right + 1 || f.top < sp.top - 1 || f.bottom > sp.bottom + 1 || a.width < 100, k: f.width / 340, dedo: !!q('.cj-fg.on'), n: document.querySelectorAll('.cj').length}; });
        if (!r){ no('ABRE', `${c} ${L[i]} ${nm}`); continue; } if (r.on !== i + 1) no(nm === 'celular' ? 'PASSO' : 'TELAO', `${c} ${L[i]}: ${r.on} de ${i + 1}`); if (r.corta) no('CORTA', `${c} ${L[i]} ${nm}`); if (r.fora || r.k < .5) no('FORA', `${c} ${L[i]} ${nm} escala ${r.k.toFixed(2)}`); if (r.dedo && L[i] !== 'x') no('PASSO', `${c} ${L[i]} ${nm}: o dedo ficou`); if (r.n > 1) no('ABRE', 'duas telas');
      }
      if (process.env.FOTOS){ await H.shot(`cj-${process.env.TAG || JG + '-'}${c}-${i}${L[i]}-fim`); await T.shot(`cj-${process.env.TAG || JG + '-'}${c}-${i}${L[i]}-tvfim`); }
      if (i < L.length - 1) await H.click('.cj [data-cj="next"]');
    }
    if (await H.ev(`JSON.stringify([G.cfg, G.totals, G.cards, G.phase])`) !== antes) no('SUJA', c);
    if (c === 'normal'){ await H.click('.cj [data-cj="prev"]'); await wait(900); if (await H.ev('G.cj.i') !== L.length - 2) no('PASSO', 'voltar'); await H.click('.cj [data-cj="x"]'); await wait(700); if (await H.$('.cj') || await T.$('.cj') || await H.ev('!!G.cj || !!CJ.st')) no('FECHA', c); await H.click('.mode [data-cj="go"]'); await wait(500); for (let i = 1; i < L.length; i++){ await H.click('.cj [data-cj="next"]'); await wait(420); } }
    // da explicação para a partida: quadro a quadro, a tela de antes só pode sair com a cobertura por cima.
    const calmo = c === J.calmo, so = c === J.so; if (calmo) for (const P of [H, T]) await P.emulateMedia({reducedMotion:'reduce'}); let y0 = 0; if (so){ await H.ev('(MV.cjNo = G.cj.s, renderMode(), 1)'); await wait(500); y0 = await H.evaluate(() => document.querySelector('.mode .mh').getBoundingClientRect().top); }
    for (const P of [H, T]) await P.evaluate(() => { const L = window.__go = [], q = s => document.querySelector(s), tv = document.body.classList.contains('tv'), t0 = performance.now(), f = () => { const g = q('.cj-gh .mh'); L.push({t: performance.now() - t0, ou: !!q('.cj-ou'), an: !!q('.cj') || !!q('.cj-gh') || tv && !!q('#tvMain > .tv-scw[data-k^="lg-"]'), on: document.body.classList.contains('cjon'), y: g ? g.getBoundingClientRect().top : null}); if (performance.now() - t0 < 2600) requestAnimationFrame(f); }; f(); });
    if (so) await H.ev(`(act({t: CJ_M[G.mode].act || 'start'}), 1)`); else await H.click('.cj [data-cj="start"]'); await wait(1900); const f = await H.ev('G.phase');
    for (const [P, nm] of [[H, 'celular'], [T, 'Telão']]){
      const L = await P.evaluate(() => window.__go), ou = L.filter(x => x.ou), i = ou.findIndex(x => !x.an); if (calmo){ if (ou.length && P === H) no('PASSAGEM', `${c} ${nm}: movimento reduzido com passagem`); continue; } if (!ou.length || i < 0){ no('PASSAGEM', `${c} ${nm}: não apareceu`); continue; }
      const d = ou[i].t - ou[0].t, tot = ou[ou.length - 1].t - ou[0].t; if (d < 300 || tot > 2000) no('PASSAGEM', `${c} ${nm}: troca em ${d | 0} ms, fim em ${tot | 0} ms`); if (ou.slice(0, i).some(x => !x.on)) no('PASSAGEM', `${c} ${nm}: a partida apareceu antes`); if (L[L.length - 1].ou || L[L.length - 1].on) no('PASSAGEM', `${c} ${nm}: sobrou`);
      const ys = L.filter(x => x.y != null).map(x => x.y); if (so && P === H && (!ys.length || ys.some(y => Math.abs(y - y0) > 1.5))) no('PASSAGEM', `${c}: a preparação saiu do lugar (${y0 | 0}, ${ys.slice(0, 2)})`);
    }
    // o que o jogo mostra ao abrir precisa começar mesmo tendo vindo da explicação (a letra ficava no “?” para sempre)
    if (/^(stop|con)$/.test(JG)){ await wait(4600); for (const [P, nm] of [[H, 'celular'], [T, 'Telão']]) if (await P.evaluate(() => !!document.querySelector('.ltr-q') || !!document.querySelector('#cxRoll:not(.ready)'))) no('COMECA', `${c} ${nm}: o sorteio não andou`); }
    if (calmo) for (const P of [H, T]) await P.emulateMedia({reducedMotion:'no-preference'}); if (!(c === 'saco' ? /^bag$/ : new RegExp(J.abre)).test(f) || await H.ev('!!G.cj') || await H.$('.cj') || await T.$('.cj')) no('COMECA', c + ' ' + f); await H.ev('(endMode(), 1)'); await wait(400);
  }
  // começar direto da preparação, sem abrir a explicação: a mesma passagem, com a preparação parada até a tela estar coberta
  if (!process.argv[2] || process.argv[2].split(',').includes('sem')) for (const k of ['normal', 'saco', 'fases']){
    if (!CASOS[k]) continue; await H.ev(`(startMode('${JG}'), Object.assign(G.cfg, ${J.def}, ${CASOS[k]}), S.g.ssNames = [], gPush(), 1)`); await wait(700); const y0 = await H.evaluate(() => document.querySelector('.mode .mh').getBoundingClientRect().top);
    for (const P of [H, T]) await P.evaluate(() => { const L = window.__go = [], q = s => document.querySelector(s), tv = document.body.classList.contains('tv'), t0 = performance.now(), f = () => { const g = q('.cj-gh .mh'), fl = q('.flx-flash'); L.push({t: performance.now() - t0, ou: !!q('.cj-ou'), an: tv ? !!q('#tvMain > .tv-scw[data-k^="lg-"]') : !!q('.cj-gh'), fl: !!fl, y: g ? g.getBoundingClientRect().top : null}); if (performance.now() - t0 < 2600) requestAnimationFrame(f); }; f(); });
    await H.click('.mode .cj-mf .pri'); if (process.env.FOTOS) for (let i = 0; i < 9; i++) await Promise.all([H.shot(`cjs-${JG}-${k}-${i}`), T.shot(`cjs-${JG}-${k}-tv${i}`)]); await wait(2100);
    for (const [P, nm] of [[H, 'celular'], [T, 'Telão']]){
      const L = await P.evaluate(() => window.__go), ou = L.filter(x => x.ou), i = ou.findIndex(x => !x.an), c = `sem explicação, ${k}, ${nm}`; if (!ou.length || i < 1){ no('PASSAGEM', `${c}: não apareceu`); continue; }
      const d = ou[i].t - ou[0].t; if (d < 300) no('PASSAGEM', `${c}: a partida apareceu aos ${d | 0} ms`); if (L[L.length - 1].ou) no('PASSAGEM', `${c}: sobrou`); if (ou.slice(0, i).some(x => x.fl)) no('PASSAGEM', `${c}: "Rodada 1" por cima da passagem`); const ys = L.filter(x => x.y != null); if (ys.some(x => Math.abs(x.y - y0) > 1.5)) no('PASSAGEM', `${c}: a preparação saiu do lugar`);
    }
    if (!(k === 'saco' ? /^bag$/ : new RegExp(J.abre)).test(await H.ev('G.phase'))) no('COMECA', 'sem explicação ' + k); await H.ev('(endMode(), 1)'); await wait(400);
  }
  [...H.errs, ...T.errs, ...er].forEach(x => no('ERRO', x)); await end(); await b.close(); console.log(bad.length ? 'FALHOU\n' + bad.join('\n') : 'ok'); process.exit(bad.length ? 1 : 0);
})();
