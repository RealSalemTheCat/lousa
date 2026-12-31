// O estojo de desenho (pl-) e o aviso (toast), em três celulares: node tests/estojo.js [FOTOS=1]
//  AVISO   texto do aviso fora do centro    COBRE  aviso por cima das ferramentas   ALTURA  painel muda de tamanho ao trocar de ferramenta
//  SAI     peça fora do painel              JUNTO  texto encostado ou por cima do vizinho   TOCA  ferramenta que o toque não escolhe
//  COR     cor que o toque não escolhe      SOME   branco na folha clara sem aviso
//  VAO     balde numa forma quase fechada escapa para a folha, ou a forma aberta deixa de pintar o fundo   VOLTA  a paleta volta cedo demais
//  RODA    janela da roda de cores fora do lugar ou cor errada   PONTO  toque que não vira ponto, risco que vira ponto ou toque sem querer que marca
const { launch, phone, wait } = require('./lib.js');
const bad = [];
async function cel(b, w, h, scheme){
  const H = await phone(b, { scheme, ctx: { viewport: { width: w, height: h }, deviceScaleFactor: 2 } }), nm = `${w}x${h}`, fail = (k, x) => bad.push(`${k} ${nm} ${x}`);
  const centro = () => H.ev(`(() => { const t = $('#toast').getBoundingClientRect(), m = $('#toastMsg').getBoundingClientRect(); return Math.abs((m.left - t.left) - (t.right - m.right)); })()`);
  await H.ev(`toast('Cópia recuperada')`); await H.waitForTimeout(450); if (await centro() > 1) fail('AVISO', 'sem botão');
  await H.ev(`hideToast(); setMode('draw'); plTool('pen')`); await H.waitForTimeout(600);
  await H.ev(`toast('Quadro limpo', 'Desfazer', () => {})`); await H.waitForTimeout(450);
  const vao = await H.ev(`dpanel.getBoundingClientRect().top - $('#toast').getBoundingClientRect().bottom`); if (vao < 6) fail('COBRE', Math.round(vao));
  await H.ev('hideToast()'); await H.waitForTimeout(250);
  const med = async q => {
    const r = await H.ev(`(() => { const P = dpanel.getBoundingClientRect(), out = [], L = [...dpanel.querySelectorAll('.pl-on,.pl-tn,.pl-tx,.pl-p,.dp-btn')].filter(e => e.offsetWidth).map(e => [e.textContent.trim() || e.id || e.dataset.pen || e.getAttribute('aria-label'), e.getBoundingClientRect(), /pl-(on|tn|tx)/.test(e.className)]);
      for (const [n, r] of L) if (r.left < P.left + 4 || r.right > P.right - 4 || r.top < P.top || r.bottom > P.bottom) out.push('SAI ' + n);
      L.forEach(([n, a, ta], i) => L.slice(i + 1).forEach(([m, b, tb]) => { const g = ta && tb ? 3 : 1; if (Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1 && Math.min(a.right, b.right) - Math.max(a.left, b.left) > -g) out.push('JUNTO ' + n + ' e ' + m); }));
      return [out, P.height]; })()`);
    r[0].forEach(x => bad.push(`${x.replace(' ', ` ${nm} ${q}: `)}`)); return r[1];
  };
  const alt = new Set(), F = { tr: ['pen', 'brush', 'marker', 'spray'], fo: ['line', 'rect', 'ellipse'], ba: ['fill'], ap: ['erase', 'del'], mo: ['move'] };
  for (const f in F) for (const k of F[f]){
    await H.tap(`[data-fam=${f}]`); if (F[f].length > 1) await H.tap(`#plOp [data-tool=${k}]`); await H.waitForTimeout(60);
    if (await H.ev('S.ui.tool') !== k) fail('TOCA', k); alt.add(Math.round(await med(k)));
  }
  await H.tap('[data-fam=tr]'); await H.tap('[data-plpk]'); if (await H.ev('S.ui.tool') !== 'pick') fail('TOCA', 'pick'); await H.waitForTimeout(60); alt.add(Math.round(await med('pick')));
  await H.tap('[data-plpk]'); await H.tap('[data-plmo]'); await H.waitForTimeout(500);
  // a roda: tudo dentro da janela, nada encostado, e a cor vale na hora
  const cw = await H.ev(`(() => { const B = $('.cw-bx').getBoundingClientRect(), o = []; if (B.left < 4 || B.right > innerWidth - 4 || B.top < 4 || B.bottom > innerHeight - 4) o.push('janela fora da tela'); const L = [...document.querySelectorAll('.cw-p,.cw-w,.cw-v,.cw-ba,.cw-ok,.cw-t')].map(e => [e.className, e.getBoundingClientRect()]);
    L.forEach(([n, a], i) => { if (a.left < B.left + 6 || a.right > B.right - 6 || a.bottom > B.bottom - 6) o.push(n + ' sai'); L.slice(i + 1).forEach(([m, b]) => { if (Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > -2 && Math.min(a.right, b.right) - Math.max(a.left, b.left) > -2) o.push(n + ' encosta em ' + m); }); }); return [...new Set(o)]; })()`); cw.forEach(x => fail('RODA', x));
  if (process.env.FOTOS) await H.shot(`estojo-${nm}-cores`);
  await H.tap('[data-cw="#0fb5a6"]'); await H.waitForTimeout(300); if (await H.ev('S.ui.color') !== '#0fb5a6' || await H.ev(`!!$('#cwBox')`)) fail('COR', 'cor pronta');
  await H.tap('[data-plmo]'); await H.waitForTimeout(450); const wr = await H.ev(`(() => { const r = $('.cw-w').getBoundingClientRect(); return [r.left, r.top, r.width]; })()`);
  await H.mouse.click(wr[0] + wr[2] * .5, wr[1] + wr[2] * .06); const verm = await H.ev('S.ui.color'); if (!/^#[a-f0-9]{2}[0-3][0-9a-f][0-3]/.test(verm)) fail('RODA', 'no alto devia ser vermelho: ' + verm);
  await H.ev('topBack()'); await H.waitForTimeout(250); if (await H.ev(`!!$('#cwBox') || S.ui.rc[0] !== S.ui.color`)) fail('RODA', 'voltar não fecha ou não guarda a cor');
  await H.tap('#dpColors [data-pen="#ffffff"]'); await H.waitForTimeout(350); if (!await H.ev(`$('#toast').classList.contains('on') && /não aparece/.test($('#toastMsg').textContent)`)) fail('SOME', 'branco');
  await H.ev(`hideToast(); S.ui.color = '#ff3b3b'; renderPanel()`); await H.waitForTimeout(400); if (process.env.FOTOS) await H.shot(`estojo-${nm}`);
  // balde: anel com vão de 10 px segura a tinta; com vão de 60 px, não
  const pinta = vao => H.ev(`(() => { const p = P(), n = 60, r = 70, cx = bw/2, cy = 170, g = ${vao} / r; p.strokes = []; p.ref = {w:bw, h:bh}; hist[p.id] = {u:[], r:[]};
    p.strokes.push({t:'pen', c:'ink', s:6, p: Array.from({length: n + 1}, (_, i) => { const a = g/2 + (6.283 - g) * i / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, .5]; })});
    const t = performance.now(); doFill([cx, cy]); const f = p.strokes[1]; return [f.w / f.fs, f.h / f.fs, performance.now() - t]; })()`);
  const f1 = await pinta(16), f2 = await pinta(70); if (f1[0] > 160 || f1[0] < 125 || f1[1] > 160) fail('VAO', 'fechada ' + f1.map(Math.round)); if (f2[0] < w * .8) fail('VAO', 'aberta ' + f2.map(Math.round));
  if (process.env.FOTOS){ await pinta(16); await H.waitForTimeout(200); await H.shot(`estojo-${nm}-balde`); console.log(nm, 'balde ms', Math.round(f1[2])); }
  await H.ev(`plTool('pen')`); const tr = async y => { await H.mouse.move(w/2 - 40, y); await H.mouse.down(); await H.mouse.move(w/2 + 40, y, {steps: 4}); await H.mouse.up(); await H.waitForTimeout(700); return H.ev(`dpanel.classList.contains('ghost')`); };
  if (await tr(200)) fail('VOLTA', 'longe, demorou'); const y0 = await H.ev('dpanel.getBoundingClientRect().top'); if (!await tr(y0 - 20)) fail('VOLTA', 'perto, voltou cedo');
  // toques: cada um vira um ponto redondo e cheio, mesmo escorregando; um risco de verdade continua risco
  const C = await H.context().newCDPSession(H), T = (type, L) => C.send('Input.dispatchTouchEvent', { type, touchPoints: L.map(([x, y], id) => ({ x, y, id })) });
  const toca = async (x, y, dx = 0, ms = 60) => { await T('touchStart', [[x, y]]); if (dx) for (let i = 1; i < 4; i++) await T('touchMove', [[x + dx * i / 3, y]]); await wait(ms); await T('touchEnd', []); await wait(110); }, tr1 = () => H.ev('P().strokes.map(s => s.p.length)');
  for (const k of ['pen', 'brush', 'marker']){ await H.ev(`P().strokes = []; plTool('${k}'); TAP.ui = 0`); for (const dx of [0, 3, 6]) await toca(90 + dx * 25, 180, dx); const L = await tr1(); if (L.join() !== '1,1,1') fail('PONTO', `${k}: ${L}`); await toca(90, 230, 30); if ((await tr1())[3] < 3) fail('PONTO', k + ': risco virou ponto');
    const r = await H.ev(`(() => { const s = P().strokes[1], m = mapping(), X = (s.p[0][0] * m.s + m.ox) * dpr, Y = (s.p[0][1] * m.s + m.oy) * dpr, g = drawCv.getContext('2d'); let a = 0, b = 0; for (let i = -60; i < 60; i++){ if (g.getImageData(X + i, Y, 1, 1).data[3] > 60) a++; if (g.getImageData(X, Y + i, 1, 1).data[3] > 60) b++; } return [a / dpr, b / dpr, s.s]; })()`); if (Math.abs(r[0] - r[1]) > 2 || r[0] < r[2] * .75) fail('PONTO', `${k} torto ou pequeno: ${r}`); }
  await H.ev(`P().strokes = []; plTool('pen'); TAP.ui = 0`); await toca(120, 180); await toca(170, 180, 0, 700); if ((await tr1()).length !== 2 || await H.ev('RG.open')) fail('PONTO', 'demorado abriu a roda');
  // dois dedos, um depois do outro: dois olhos. Juntos: desfazer
  await wait(300); await T('touchStart', [[120, 220]]); await wait(120); await T('touchStart', [[120, 220], [190, 220]]); await wait(30); await T('touchEnd', [[190, 220]]); await T('touchEnd', []); await wait(200); if ((await tr1()).length !== 4) fail('PONTO', 'dois dedos: ' + await tr1());
  await wait(300); await T('touchStart', [[120, 260], [190, 260]]); await wait(50); await T('touchEnd', []); await wait(200); if ((await tr1()).length !== 3) fail('PONTO', 'gesto de desfazer: ' + await tr1());
  // logo depois de mexer nas ferramentas, encostado nelas, é sem querer; ferramenta recolhida com escolha feita, o primeiro toque já vale
  await H.ev(`P().strokes = []; TAP.ui = 0`); await wait(1200); const pt = await H.ev('dpanel.getBoundingClientRect().top'); await H.tap('[data-fam=tr]'); await toca(w / 2, pt - 16); if ((await tr1()).length) fail('PONTO', 'toque sem querer marcou');
  await H.ev(`S.ui.dpMin = true; dpPeek = false; placePanel()`); await wait(400); await H.tap('#dfab'); await wait(350); await H.tap('#plOp [data-tool=pen]'); await wait(450); await toca(100, 180); if ((await tr1()).length !== 1) fail('PONTO', 'recolhida engoliu o ponto'); await H.ev(`S.ui.dpMin = false; placePanel()`);
  if (alt.size > 1) fail('ALTURA', [...alt].join(' '));
  H.errs.forEach(e => fail('ERRO', e));
}
(async () => { const b = await launch(); await Promise.all([cel(b, 412, 820, 'dark'), cel(b, 360, 640, 'light'), cel(b, 320, 600, 'dark')]);
  bad.forEach(x => console.log(x)); console.log(bad.length ? `${bad.length} falhas` : 'estojo ok'); await b.close(); process.exit(bad.length ? 1 : 0); })();
