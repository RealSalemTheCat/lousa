// O estojo de desenho (pl-) e o aviso (toast), em três celulares: node tests/estojo.js [FOTOS=1]
//  AVISO   texto do aviso fora do centro    COBRE  aviso por cima das ferramentas   ALTURA  painel muda de tamanho ao trocar de ferramenta
//  SAI     peça fora do painel              JUNTO  texto encostado ou por cima do vizinho   TOCA  ferramenta que o toque não escolhe
//  COR     cor que o toque não escolhe      SOME   branco na folha clara sem aviso
//  VAO     balde numa forma quase fechada escapa para a folha, ou a forma aberta deixa de pintar o fundo   VOLTA  a paleta volta cedo demais
const { launch, phone } = require('./lib.js');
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
  await H.tap('[data-plpk]'); await H.tap('[data-plmo]'); await H.waitForTimeout(500); alt.add(Math.round(await med('mais cores')));
  if (process.env.FOTOS) await H.shot(`estojo-${nm}-cores`);
  await H.tap('#plOp [data-pen="#0fb5a6"]'); if (await H.ev('S.ui.color') !== '#0fb5a6') fail('COR', 'segunda fila');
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
  if (alt.size > 1) fail('ALTURA', [...alt].join(' '));
  H.errs.forEach(e => fail('ERRO', e));
}
(async () => { const b = await launch(); await Promise.all([cel(b, 412, 820, 'dark'), cel(b, 360, 640, 'light'), cel(b, 320, 600, 'dark')]);
  bad.forEach(x => console.log(x)); console.log(bad.length ? `${bad.length} falhas` : 'estojo ok'); await b.close(); process.exit(bad.length ? 1 : 0); })();
