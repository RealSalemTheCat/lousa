// Botão "Mostrar descrições" (od-) na preparação dos seis jogos.
//  ESCONDIDO  as descrições não começam escondidas      BOTAO   falta o botão, ou ele não mostra e esconde
//  JUNTO      a escolha não vale para os outros jogos, ou não fica guardada
//  FALTA      opção sem descrição (passa por todas as escolhas e liga todas as chaves)
//  TERMO      texto fora do padrão do app (CLAUDE.md, "Textos das opções")   LARGO  algo passa da largura da tela
// Uso: node tests/descricoes.js   (CEL=320x568 SCH=light; quadros tests/out/desc-*.png)
const { launch, phone, room, done, wait } = require('./lib');
const JOGOS = ['stop', 'fluxo', 'con', 'rabisco', 'senha', 'impostor', 'cara', 'traco'];
/* linhas cuja descrição vem depois da linha seguinte, que faz parte da mesma opção */
const PAR = [];
const RUIM = /(?<!ou )sem tempo|∞|ilimitad|tabuleiro|jogo de caixa|regra oficial|configuração|telão|—|\bPôr\b|\(opcional\)|sessão|\b1 pts\b|\b(?:[2-9]|\d\d+) pt\b/;
(async () => {
  const b = await launch(), F = new Set(), H = await phone(b, { scheme: process.env.SCH || 'dark' }); await room(H, 5);
  const vis = () => H.evaluate(() => [...document.querySelectorAll('.mode .od-t')].filter(e => e.getClientRects().length).length);
  const abre = async (m, k) => { await H.ev(`(startMode('${m}'),botThink=()=>{},${m === 'stop' ? "MV.tab='rules'" : '0'},renderMode(),1)`); await wait(700); };
  const olha = async (m, on, onde = '.mode .mb') => { (await H.evaluate(({ PAR, ruim, on, onde }) => {
    const box = document.querySelector(onde), R = [], re = new RegExp(ruim), W = innerWidth, nm = e => e.firstElementChild.textContent.trim();
    const t = (box.closest('.mode') || box).innerText.match(re); if (t) R.push('TERMO ' + t[0]);
    for (const e of box.querySelectorAll('.od-t,.od-b,.mrow')){ const r = e.getBoundingClientRect(); if (r.width && r.right > W + 1) R.push('LARGO ' + e.textContent.trim().slice(0, 40)); }
    if (on) for (const r of box.querySelectorAll('.mrow:not(.fl-out)')){ if (!r.querySelector('.mstep,.seg,.tg,[aria-pressed]') || PAR.includes(nm(r))) continue;
      let n = r.nextElementSibling, ok = false; while (n && !n.matches('.mrow,.mlink')){ if (n.matches('.od-t') && n.textContent.trim()) ok = true; n = n.nextElementSibling; } if (!ok && !/sobra adversário/.test(r.nextElementSibling ? r.nextElementSibling.textContent : '')) R.push('FALTA ' + nm(r)); }
    if (on) for (const g of box.querySelectorAll('.mn-g[data-seg]:not(.fl-out)')) { let n = g.nextElementSibling; while (n && n.matches('.fl-out')) n = n.nextElementSibling; if (!n || !n.matches('.od-t') && g.dataset.seg !== 'mvote') R.push('FALTA peças ' + g.dataset.seg); }
    return R; }, { PAR, ruim: RUIM.source, on, onde })).forEach(x => F.add(`${x} (${m})`)); };
  for (const m of JOGOS){
    await abre(m); if (await vis()) F.add('ESCONDIDO ' + m); await olha(m, false);
    if (!await H.evaluate(() => !!document.querySelector('.mode .od-b'))) F.add('BOTAO falta em ' + m);
  }
  await abre('fluxo'); await H.click('.mode .od-b'); await wait(500); if (!await vis()) F.add('BOTAO não mostra');
  if (!await H.ev(`JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => /"desc":true/.test(localStorage.getItem(k))) || '') || 'null') ? 1 : 0`)) F.add('JUNTO não guardou');
  for (const m of JOGOS){
    await abre(m); if (!await vis()) F.add('JUNTO ' + m); await H.shot('desc-' + m); await olha(m, true);
    // cada escolha de cada seletor e cada chave ligada
    const n = await H.evaluate(() => { const l = document.querySelectorAll('.mode .mb [role=switch]'); return l.length; });
    for (let i = 0; i < n + 6; i++){ const foi = await H.evaluate(() => { const e = [...document.querySelectorAll('.mode .mb [role=switch]')].find(x => x.getAttribute('aria-pressed') !== 'true' && x.getAttribute('aria-checked') !== 'true' && !x.classList.contains('on') && !window.__v?.has(x.outerHTML)); if (!e) return 0; (window.__v = window.__v || new Set()).add(e.outerHTML); e.click(); return 1; }); if (!foi) break; await wait(40); await olha(m, true); }
    const feitos = new Set(); for (let i = 0; i < 160; i++){
      const id = await H.evaluate(f => { for (const s of [...document.querySelectorAll('.mode .mb .seg,.mode .mb .mn-g')].reverse()) for (const x of s.querySelectorAll('button')){ const id = (s.dataset.seg || '') + '|' + x.textContent; if (!f.includes(id)){ x.click(); return id; } } return ''; }, [...feitos]);
      if (!id) break; feitos.add(id); await wait(40); await olha(m, true); }
    console.log(m, feitos.size, 'escolhas');
    // janela das prendas: as mesmas regras, com tudo ligado, sorteado e desligado
    if (await H.ev(`!!PR_G['${m}']`)) for (const c of ["prW:['fim'],prT:['prenda']", "prW:['fim','placar','foto','so','pego','acus'],prT:['prenda','dose'],prGap:1,prEv:1,prHow:'mesa'", "prW:['placar','foto'],prT:['prenda','dose'],prGap:3,prEv:3,prN:3,prDs:true,prHow:'rand',prSw:false", "prW:['so'],prT:['prenda','dose'],prHow:'me'", "prW:['so'],prT:['dose'],prN:1"]){
      await H.ev(`(Object.assign(G.cfg, {prn:true, ${c}}), gPush(), win === 'pr' || openSheet('pr'), 1)`); await wait(450); if (!await H.evaluate(() => [...document.querySelectorAll('.pr-wb .od-t')].some(e => e.getClientRects().length))) F.add('JUNTO janela das prendas'); await olha(m + ', prendas', true, '.pr-wb'); }
    await H.ev(`(win === 'pr' && closeSheet('now'), 1)`);
  }
  await abre('con'); await H.click('.mode .od-b'); await wait(500); if (await vis()) F.add('BOTAO não esconde');
  H.errs.push(...F); await done(b, [H]);
})();
