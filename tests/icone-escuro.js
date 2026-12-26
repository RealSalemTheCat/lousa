// Cor de jogador muito escura: ícone, letra, rosto e nome desenhados por cima dela continuam visíveis; cor clara fica no tom de sempre.
// Uso: node tests/icone-escuro.js (SCH=light, FOTOS=1) -> tests/out/ie-*.png; falha com SOME (contraste abaixo de 3), MUDOU (cor da paleta que trocou de tom) e FALTOU VER (peça que as cenas não mostraram)
const { launch, phone, hostTv, room, wait, OUT } = require('./lib'); const path = require('path');
const CO = ['#000000', '#1a1a2e', '#3b0010', '#10240f'], CENAS = [['caone', 7300], ['cascore', 4000], ['capr', 4500], ['imhist', 6000], ['imhit', 6500], ['imhit', 9500], ['immis', 11000], ['impr', 13500]];
// lê o que está desenhado: cada peça e a cor de fundo dela
const LE = `(() => {
  const L = x => { const c = x.match(/[\\d.]+/g).slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
  const K = (a, b) => { a = L(a); b = L(b); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); }, r = [];
  const add = (sel, bg, prop) => document.querySelectorAll(sel).forEach(e => { const b = bg(e); if (b) r.push([sel, +K(getComputedStyle(e)[prop || 'color'], getComputedStyle(b).backgroundColor).toFixed(2), getComputedStyle(e)[prop || 'color']]); });
  add('.im-p .im-i', e => e.closest('.im-bo').querySelector('.im-a')); add('.im-p svg.im-i', e => e.closest('.im-bo').querySelector('.im-a'), 'stroke'); add('.im-w .im-fk', e => e.closest('.im-bo').querySelector('.im-a'), 'stroke');
  add('.im-vs', e => e.closest('.im-va')); add('.im-tli', e => e.closest('.im-tla')); add('.pr-bh', e => e); add('.tvw-ft', e => e); add('.lg-n', e => e); add('.gc-pri', e => e);
  return r; })()`;
(async () => {
  const b = await launch(), bad = new Set(), vi = new Set();
  const ve = async (P, onde, cl) => { for (const [s, k, c] of await P.evaluate(LE)){ vi.add(s); if (cl ? !/rgb\((23, 19, 12|20, 20, 20|26, 18, 5|27, 10, 22)\)/.test(c) : k < 3) bad.add(`${cl ? 'MUDOU' : 'SOME'} ${onde} ${s} ${k} ${c}`); } };
  const foto = (P, n) => process.env.FOTOS && P.screenshot({path: path.join(OUT, `ie-${n}.png`)});
  for (const cl of [0, 1]){
    const H = await phone(b, {scheme: process.env.SCH || 'dark'}); if (!cl) await H.ev(`(ACCENTS.forEach((a, i) => { ACCENTS[i] = ${JSON.stringify(CO)}[i % 4]; }), P().accent = '#000000', P().icon = null, save(), applyTheme(), 1)`);
    await H.ev(`(S.g.dev = true, S.g.lab = {fx:'enc', p:6, n:3, ds:'card'}, save(), 1)`);
    for (const [c, t] of CENAS){ H.ev(`(labRun('${c}'), 1)`).catch(() => 0); await wait(t); await ve(H, c, cl); if (!cl) await foto(H, c + t); }
    if (H.errs.length) bad.add('ERRO ' + H.errs.join(' | ')); await H.context().close();
    const Q = await phone(b, {scheme: process.env.SCH || 'dark'}); if (!cl) await Q.ev(`(P().accent = '#000000', save(), applyTheme(), 1)`); await room(Q, 3);
    await Q.ev(`(startMode('stop'), 1)`); await wait(800); await Q.ev(`(openSheet('room', 'modos'), 1)`); await wait(900); await ve(Q, 'jogos', cl); if (!cl) await foto(Q, 'jogos');
    await Q.ev(`(closeSheet('now'), NET.role = 'guest', renderMode(), 1)`); await wait(1200); await ve(Q, 'convidado', cl); if (!cl) await foto(Q, 'convidado'); await Q.context().close();
  }
  const R = await hostTv(b, {n: 4}); await R.H.ev(`(SIM.bots.forEach((x, i) => { x.card.accent = ${JSON.stringify(CO)}[i % 4]; }), NET.roster.forEach((r, i) => { r.accent = ${JSON.stringify(CO)}[i % 4]; }), startMode('rabisco'), 1)`); await wait(1000); await R.H.ev(`(G.cfg.src = 'bag', act({t:'start'}), 1)`); await wait(2500);
  await ve(R.T, 'telão', 0); await foto(R.T, 'tv'); await R.end();
  const falta = ['.im-p svg.im-i', '.im-w .im-fk', '.im-vs', '.im-tli', '.pr-bh', '.tvw-ft', '.lg-n', '.gc-pri'].filter(x => !vi.has(x)); if (falta.length) bad.add('FALTOU VER ' + falta.join(', '));
  await b.close(); console.log('conferidos: ' + [...vi].join(', ')); if (bad.size){ console.log('FALHOU\n' + [...bad].join('\n')); process.exit(1); } console.log('ok');
})();
