// Texto apertado: acusa botão com texto quase estourando, cortado, em duas linhas ou com o ícone em cima do texto.
// Confere todo seletor (.seg), aba (.tabs) e botão (.nbtn) em duas passadas:
//  1. as telas de telas.js; 2. os ajustes de cada jogo e as janelas, tocando em cada opção de cada seletor e ligando cada chave (o que só aparece com ela ligada também conta).
// Opção nova entra sozinha: nada aqui cita jogo ou ajuste pelo nome.
// Uso: node tests/apertado.js [base stop fluxo con rabisco senha impostor cara traco]   (CEL=360x740; sem ele, 320, 360 e 412 de largura; TELAS=0 pula a passada 1)
// Falha com FOLGA (menos de MIN px de cada lado; padrão 8), LINHAS, ICONE, CAIXA (seletor maior que o lugar dele) PECA (texto que passa ou encosta na borda de uma peça dos menus) e LINHA (linha de ajuste com o texto encostado na borda).
const { launch, phone, wait } = require('./lib');
const { ROTEIRO, abrir } = require('./telas');
const MIN = +process.env.MIN || 8, MODOS = process.argv.slice(2).length ? process.argv.slice(2) : ['base', 'stop', 'fluxo', 'con', 'rabisco', 'senha', 'impostor', 'cara', 'traco'];
const TAM = (process.env.CEL ? [process.env.CEL] : ['320x640', '360x740', '412x839']).map(x => x.split('x').map(Number));
const MEDE = `(() => { const R = [];
  for (const b of document.querySelectorAll('.seg > button, .tabs > button, .nbtn')){
    if (!b.offsetWidth || !b.checkVisibility || !b.checkVisibility() || !b.textContent.trim()) continue;
    const nome = b.textContent.trim().replace(/\\s+/g, ' ').slice(0, 28), pai = b.parentElement, onde = b.matches('.nbtn') ? 'nbtn' : pai.dataset.seg || pai.dataset.cxseg || pai.dataset.tvc || pai.id || pai.className.split(' ')[0];
    const box = b.getBoundingClientRect(), k = box.width / b.offsetWidth || 1, g = document.createRange(); g.selectNodeContents(b);
    const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT), T = []; for (let t; (t = w.nextNode());) if (t.data.trim()){ const r = document.createRange(); r.selectNodeContents(t); T.push(...[...r.getClientRects()].filter(q => q.width > 1)); }
    if (!T.length) continue; const I = [...b.querySelectorAll('svg')].map(s => s.getBoundingClientRect()).filter(q => q.width > 1), A = T.concat(I);
    const l = (Math.min(...A.map(q => q.left)) - box.left) / k, r = (box.right - Math.max(...A.map(q => q.right))) / k, d = x => R.push(x + ': "' + nome + '" em ' + onde);
    if (Math.min(l, r) < ${MIN}) d('FOLGA ' + Math.round(Math.min(l, r)));
    if (b.matches('.seg > button, .tabs > button') || !b.querySelector('small,b,span')){ if (T.some(q => q.top > T[0].top + T[0].height * .6)) d('LINHAS'); }
    if (I.length === 1 && I[0].bottom <= T[0].top + 2) d('ICONE');
    if (pai.matches('.seg,.tabs') && pai.scrollWidth > pai.clientWidth + 1 || pai.matches('.seg') && pai.parentElement && pai.parentElement.clientWidth && pai.getBoundingClientRect().right > pai.parentElement.getBoundingClientRect().right + 1) d('CAIXA');
  }
  // peças dos menus (mn-): nenhum texto passa da peça nem encosta na borda dela
  for (const b of document.querySelectorAll('.mn-g > button, .mn-gt > button, .mn-p > button, button.mlink, .mn-ls > button')){ if (!b.offsetWidth || !b.checkVisibility() || b.closest('.fl-out,.sh-gh,.sh-gb')) continue;
    const box = b.getBoundingClientRect(), k = box.width / b.offsetWidth || 1, w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT); let m = 99, h = 99;
    for (let t; (t = w.nextNode());) if (t.data.trim() && t.parentElement.checkVisibility()){ const r = document.createRange(); r.selectNodeContents(t); for (const q of r.getClientRects()) if (q.width > 1){ m = Math.min(m, (q.left - box.left) / k, (box.right - q.right) / k); h = Math.min(h, (q.top - box.top) / k, (box.bottom - q.bottom) / k); } }
    if (m < 5 || h < 3) R.push('PECA ' + Math.round(m) + '/' + Math.round(h) + ': "' + b.textContent.trim().slice(0, 28) + '"'); }
  // linha de ajuste: o texto em duas ou três linhas não pode encostar na borda de cima nem na de baixo
  for (const m of document.querySelectorAll('.mrow')){ const f = m.firstElementChild; if (!m.offsetHeight || !f || !f.textContent.trim() || !m.checkVisibility()) continue; const a = m.getBoundingClientRect(), c = f.getBoundingClientRect(), k = a.width / m.offsetWidth || 1;
    const v = Math.min(c.top - a.top, a.bottom - c.bottom) / k; if (v < 5) R.push('LINHA ' + Math.round(v) + ': "' + f.textContent.trim().slice(0, 28) + '"'); }
  return R; })()`;
/* toca em cada opção e cada chave da tela aberta; volta à que estava antes de passar à próxima */
const VARRE = `(async () => { const raiz = () => document.querySelector('#sheet.open, .sheet.open') || document, no = /mscheme|labseg/, R = new Map(), dorme = ms => new Promise(r => setTimeout(r, ms));
  const mede = q => { for (const x of (0, eval)(window.__mede)) if (!R.has(x)) R.set(x, q); };
  const id = s => s.dataset.seg ? '[data-seg="' + s.dataset.seg + '"]' : s.dataset.cxseg ? '[data-cxseg="' + s.dataset.cxseg + '"]' : s.dataset.tvc ? '[data-tvc="' + s.dataset.tvc + '"]' : '';
  const chave = b => { const a = [...b.attributes].find(a => /^data-/.test(a.name)); return a ? '[role="switch"][' + a.name + '="' + a.value + '"]' : ''; };
  const visto = new Set(), t0 = Date.now(); mede('como abre'); let novo = true;
  const anda = async (prof, trilha) => { if (prof > 2) return;
    for (const q of [...new Set([...document.querySelectorAll(window.__onde + ' .seg')].filter(s => s.offsetWidth).map(id))].filter(q => q && !no.test(q) && !visto.has(q))){ visto.add(q);
      const vs = [...document.querySelectorAll(window.__onde + ' ' + q + ' > button[data-v]')].map(b => b.dataset.v), era = (document.querySelector(window.__onde + ' ' + q + ' > [aria-pressed="true"]') || {dataset:{}}).dataset.v;
      for (const v of vs.filter(v => v !== era).concat(era)){ const b = document.querySelector(window.__onde + ' ' + q + ' > button[data-v="' + v + '"]'); if (!b) continue; b.click(); await dorme(30); mede(trilha + q + '=' + v); await anda(prof + 1, trilha + q + '=' + v + ' '); } }
    for (const q of [...new Set([...document.querySelectorAll(window.__onde + ' [role="switch"]')].filter(s => s.offsetWidth).map(chave))].filter(q => q && !visto.has(q))){ visto.add(q);
      for (let i = 0; i < 2; i++){ const b = document.querySelector(window.__onde + ' ' + q); if (!b) break; b.click(); await dorme(30); mede(trilha + q); await anda(prof + 1, trilha + q + ' '); } } };
  await anda(0, ''); return { achou: [...R], segs: visto.size }; })()`;
(async () => {
  const b = await launch(), achou = new Map(), errs = [], fila = MODOS.flatMap(m => TAM.flatMap(t => (process.env.TELAS === '0' ? [] : [['telas', m, t]]).concat([['ajustes', m, t]])));
  const nota = (x, w, onde) => { const k = x + ' (' + w + ')'; achou.set(k, (achou.get(k) || new Set()).add(onde)); };
  const um = async () => { for (let j; (j = fila.shift());){ const [que, m, [w, h]] = j; try{
    if (que === 'telas'){ const S = await abrir(b, { w, h }); S.cb = async (q, nome, p) => { for (const x of await p.evaluate(MEDE)) nota(x, w, nome); };
      try{ await ROTEIRO[m](S); } finally { errs.push(...new Set(S.errs)); await S.close(); } console.log('telas', m, w, 'ok'); }
    else { const H = await phone(b, { ctx: { viewport: { width: w, height: h } } }); await H.evaluate(([m]) => { window.__mede = m; }, [MEDE]); await H.ev(`(simStart(5), S.g.mute = true, 1)`); await wait(900); let tot = 0;
      const varre = async (onde, nome) => { await H.evaluate(o => { window.__onde = o; }, onde); const r = await H.evaluate(VARRE); r.achou.forEach(([x, q]) => nota(x, w, nome + ' ' + q)); tot += r.segs; console.log('ajustes', nome, w, r.segs, 'opções'); };
      if (m === 'base') for (const [f, t] of [['player'], ['settings'], ['theme'], ['room', 'sala'], ['room', 'rodada']]){ await H.ev(`(openSheet('${f}'${t ? `, '${t}'` : ''}), 1)`); await wait(500); await varre('#sheetBody', f + (t ? '-' + t : '')); await H.ev(`(closeSheet(), 1)`); await wait(400); }
      else { const M = { stop: 'stop', fluxo: 'fluxo', con: 'con', rabisco: 'rabisco', senha: 'senha', impostor: 'impostor', cara: 'cara', traco: 'traco' }[m]; await H.ev(`(startMode('${M}'), 1)`); await wait(1800);
        // jogos diferentes dentro do mesmo modo (cartões grandes, sem seletor): um de cada
        const J = await H.evaluate(() => [...document.querySelectorAll('.mode [data-ss="mode"]')].map(b => b.dataset.v));
        for (const v of J.length ? J : ['']){ if (v){ await H.evaluate(v => document.querySelector('.mode [data-ss="mode"][data-v="' + v + '"]').click(), v); await wait(300); }
          const abas = await H.evaluate(() => [...document.querySelectorAll('.mode [data-mtab]')].map(b => b.dataset.mtab));
          for (const a of abas.length ? abas : ['']){ if (a){ await H.evaluate(a => document.querySelector('.mode [data-mtab="' + a + '"]').click(), a); await wait(300); }
            const n = await H.evaluate(() => document.querySelectorAll('.mode .seg').length); if (n || !a) await varre('.mode', m + (v ? '-' + v : '') + (a ? '-' + a : '')); } }
        // a janela das prendas, com todas as linhas à vista
        if (await H.ev(`!!PR_G[G.mode]`)){ await H.ev(`(Object.assign(G.cfg, {prn:true, prW:['fim','placar','foto','so','pego','acus'], prT:['prenda','dose'], prN:3}), gPush(), openSheet('pr'), 1)`); await wait(600); await varre('.pr-wb', m + '-prendas'); } }
      if (!tot) errs.push(m + ' ' + w + ': nenhum seletor encontrado'); errs.push(...new Set(H.errs)); await H.context().close(); } }catch(e){ errs.push(`${que} ${m} ${w}: ${e.message.split('\n')[0]}`); } } };
  await Promise.all([um(), um(), um()]); await b.close();
  for (const [k, t] of achou) console.log(k, ' ← ', [...t].slice(0, 3).join(', '));
  console.log(achou.size ? 'bad ["' + achou.size + ' textos apertados"]' : 'textos com folga', '\nerrs', errs); process.exit(achou.size || errs.length ? 1 : 0);
})();
