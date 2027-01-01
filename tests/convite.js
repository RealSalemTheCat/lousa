// O convite da lousa vazia ("Escreva aqui") aparece sempre apagadinho: mede a opacidade desenhada a cada quadro.
// Uso: node tests/convite.js (CEL, SCH; FOTOS=1 grava cv-*). Falha com OPACO (passou do tom do convite), CORTE (surgiu de uma vez), PARADO (não chegou ao tom) e ERRO.
const { launch, phone, wait } = require('./lib'); let bad = 0;
const ok = (c, m) => { if (!c) bad++; console.log(c ? '  ok ' : 'FALHA', m); };
const TOM = .16;
// a opacidade do que está à vista com o texto do convite, da troca até 700 ms depois
const mede = (p, faz) => p.evaluate(faz => new Promise(fim => {
  const q = [], t0 = performance.now(), ver = () => { const v = window.__ev(`(() => { if (!board.classList.contains('ghost')) return null; const e = isLed() ? ledWrap : tickBox.hidden ? txtBox : tickBox; return +getComputedStyle(e).opacity; })()`); if (v != null) q.push(+v.toFixed(3)); };
  const anda = () => { ver(); if (performance.now() - t0 < 700) requestAnimationFrame(anda); else fim(q); };
  window.__ev(faz); ver(); requestAnimationFrame(anda);
}), faz);
(async () => {
  const b = await launch(), p = await phone(b, { scheme: process.env.SCH || 'dark' });
  const t0 = await p.ev('P().theme');
  const limpa = `P().text = ''; P().strokes = []; txt.textContent = ''; render()`;
  const casos = [
    ['voltar do desenho', `setMode('draw')`, `setMode('text')`],
    ['apagar o texto e sair', `setMode('text'); P().text = 'Oi'; txt.textContent = 'Oi'; render()`, `P().text = ''; txt.textContent = ''; render()`],
    ['parar de escrever sem nada', `startEditing()`, `txt.blur()`],
    ['fechar o Tema', `openSheet('theme')`, `closeSheet()`],
  ];
  for (const [tema, poe] of [['comum', ''], ['LED', `P().theme = Object.keys(THEMES).find(k => THEMES[k].led || /led/i.test(k)); applyTheme(); render()`], ['letreiro', `P().theme = TM0; P().anim = 'roll'; applyTheme(); render()`]]){
    if (poe) await p.ev(`(() => { const TM0 = '${t0}'; ${poe}; return 1; })()`);
    if (tema === 'LED') ok(await p.ev('isLed()'), 'o tema LED está em uso');
    if (tema === 'letreiro') ok(await p.ev('!isLed() && !tickBox.hidden'), 'o letreiro comum está em uso');
    for (const [nm, antes, faz] of casos){
      await p.ev(`(() => { ${limpa}; return 1; })()`); await p.ev(`(() => { ${antes}; return 1; })()`); await wait(900);
      const q = await mede(p, `(() => { ${faz}; return 1; })()`), m = Math.max(...q), n = `${tema}, ${nm}`;
      ok(q.length && m <= TOM + .005, `OPACO ${n}: no máximo ${m} (${q.slice(0, 6).join(' ')})`);
      ok(q[0] < .05, `CORTE ${n}: começa em ${q[0]}`);
      ok(Math.abs(q[q.length - 1] - TOM) < .01, `PARADO ${n}: termina em ${q[q.length - 1]}`);
      if (process.env.FOTOS) await p.shot(`cv-${tema}-${casos.findIndex(c => c[0] === nm)}-${process.env.SCH || 'dark'}`);
      await wait(300);
    }
  }
  p.errs.forEach(e => { bad++; console.log('ERRO', e); });
  await b.close(); process.exit(bad ? 1 : 0);
})();
