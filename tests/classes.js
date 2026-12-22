// Classes do Super Senha: abre cada tela do modo no celular (claro e escuro) e confere
//  (1) regras de fora (sem "ss" no seletor) que pegam elementos do modo, tirando as regras de base
//      (tags soltas, *, body, componentes do app usados de propósito);
//  (2) regras do modo (com "ss-") que pegam elementos que não são do modo;
//  (3) componentes do app dentro do modo (avcheck.js): avatar com ícone fora do centro ou pequeno
//      demais, componente com display mudado e regra do modo que pega componente sem citar o nome
//      (foi assim que ".ss-rl > span" desalinhou o ícone dos avatares na v133);
//  (4) no CSS: a mesma classe .ss-x definida em dois lugares com valores diferentes para a mesma
//      propriedade (dois componentes com o mesmo nome; foi assim que ".ss-wl" empilhou as linhas
//      da conferência da vez na v133).
// Uso: node tests/classes.js   (sai com erro se achar algo)
const { launch, phone, room, done } = require('./lib');
const { avCheck } = require('./avcheck');
const W = (H, ms) => H.waitForTimeout(ms);
/* regras de fora que podem valer dentro do modo (base do app, de propósito) */
const OK = [/^(\*|html|body|button|input|textarea|select|svg|b|i|em|small|span|div|a|img|canvas|h\d|p|ul|li|label|::?[\w-]+|\*::?[\w-]+|:root)(,|$)/,
  /^\.press\b/, /^\.nbtn\b/, /^\.seg\b/, /^\.mav\b/, /^\.avc\b/, /^\.mgroup\b/, /^\.mrow\b/, /^\.mdesc\b/, /^\.mhead\b/i, /^body\.(dark|light|cb)/, /^\[data-theme/,
  /^\.mode\b/, /^\.mbody\b/, /^\.mfoot\b/, /^\.mtitle\b/, /^\.msub\b/, /^\.mtop\b/, /^\.sec\b/, /^\.tv\b/, /^body\.tv\b/, /^#tv\b/, /^\.tv-/, /^\.cer\b/, /^\.cer-/, /^\.c\d(\.p\d)? \.cer-/, /^html\[data-scheme="dark"\] \.seg\b/,
  /* componentes do app que o modo usa de propósito: seletor, interruptor, passo, corpo da folha, link, botão pequeno */
  /^\.mb\b/, /^\.tg\b/, /^\.mgt\b/, /^\.mstep\b/, /^\.lnk\b/, /^\.sbtn\b/, /^\.aw/, /^\.pod/, /^\.mstate\b/];
const CSS = require('fs').readFileSync(require('path').join(__dirname, '..', 'app.css'), 'utf8');

/* (4) nomes repetidos: só o bloco do modo, só regras de primeiro nível (fora de @media/@container) */
function dupNames(){
  const i0 = CSS.indexOf('SUPER SENHA (modo'), src = CSS.slice(i0).replace(/\/\*[\s\S]*?\*\//g, '');
  const def = {}, out = [], lay = {}, LAYOUT = ['display', 'flex-direction', 'grid-template-columns', 'grid-template-areas', 'grid-template-rows'];
  let i = 0;
  while (i < src.length){
    const open = src.indexOf('{', i); if (open < 0) break;
    const head = src.slice(i, open).trim(), close = src.indexOf('}', open);
    if (head.startsWith('@')){ /* pula o bloco inteiro (@media, @keyframes, @container) */
      let d = 0, j = open; for (; j < src.length; j++){ if (src[j] === '{') d++; else if (src[j] === '}'){ d--; if (!d) break; } } i = j + 1; continue; }
    const body = src.slice(open + 1, close); i = close + 1;
    for (const sel of head.split(',').map(s => s.trim())){
      if (!/^\.ss-[\w-]+$/.test(sel)) continue;
      for (const d of body.split(';')){ const m = d.match(/^\s*([\w-]+)\s*:\s*(.+?)\s*$/); if (!m) continue;
        const k = sel + ' ' + m[1]; if (def[k] && def[k] !== m[2]) out.push(`${sel} { ${m[1]}: ${def[k]} } e depois { ${m[1]}: ${m[2]} }`); else def[k] = m[2];
        if (LAYOUT.includes(m[1])) (lay[sel] = lay[sel] || new Map()).set(open, head); } } }
  /* a mesma classe com o layout montado em duas regras separadas = dois componentes com o mesmo nome */
  for (const k in lay) if (lay[k].size > 1) out.push(`${k} monta o layout em ${lay[k].size} regras: ${[...lay[k].values()].join(' | ')}`);
  return out;
}

const AUDIT = `((css) => {
  const isSS = el => { for (let e = el; e && e.nodeType === 1; e = e.parentElement){ if (e.id === 'ssPlay' || [...e.classList].some(c => c.startsWith('ss-'))) return true; } return false; };
  const out = {inn: {}, outn: {}};
  const all = [...document.querySelectorAll('*')].filter(e => e.offsetParent !== null || e.getClientRects().length);
  const ss = all.filter(isSS), notSS = all.filter(e => !isSS(e) && ![...e.classList].some(c => c.startsWith('ss-')));
  const walk = rules => { for (const r of rules){
    if (r.cssRules && !r.selectorText){ walk(r.cssRules); continue; }
    if (!r.selectorText) continue;
    for (const sel of r.selectorText.split(/,(?![^(]*\\))/).map(x => x.trim())){
      const bare = sel.replace(/::?(before|after|placeholder|-webkit-[\\w-]+|selection|backdrop)$/, '');
      let m1 = 0, m2 = 0;
      try{ if (!/ss/.test(sel)) m1 = ss.filter(e => e.matches(bare)).length; else if (/\\bss-|#ss/.test(sel)) m2 = notSS.filter(e => e.matches(bare)).length; }catch(_){ continue; }
      if (m1) out.inn[sel] = (out.inn[sel] || 0) + m1;
      if (m2) out.outn[sel] = (out.outn[sel] || 0) + m2;
    } } };
  const sh = new CSSStyleSheet(); sh.replaceSync(css); walk(sh.cssRules);
  out.n = [ss.length, notSS.length]; return out;
})(${JSON.stringify(CSS)})`;
const AV = avCheck(CSS);
(async () => {
  const b = await launch(), inn = {}, outn = {}, comp = {}, pages = [];
  for (const scheme of ['dark', 'light']){
    const H = await phone(b, {scheme}); pages.push(H);
    await room(H, 5);
    const take = async tag => { tag = scheme[0] + ':' + tag; const r = await H.ev(AUDIT); console.log(tag, 'elementos do modo / de fora:', r.n.join(' / '));
      for (const k in r.inn) (inn[k] = inn[k] || new Set()).add(tag); for (const k in r.outn) (outn[k] = outn[k] || new Set()).add(tag);
      for (const p of await H.ev(AV)) (comp[p] = comp[p] || new Set()).add(tag); };
    const labs = ['ssnt', 'ssplate', 'sslr', 'sstv', 'ssdraw', 'ssvez', 'ssscore', 'ssend'];
    for (const l of labs){ await H.ev(`labRun('${l}')`); await W(H, 2600); await take(l);
      if (l === 'ssvez'){ await H.ev(`act({t:'ssContest', i:1})`); await W(H, 2200); await take('ssvote'); await H.ev(`act({t:'ssVote', v:0})`); await H.waitForFunction(() => document.querySelector('.ss-cvst.on'), null, {timeout:15000}); await take('ssvote-fim'); }
      if (l === 'ssnt' || l === 'sslr'){ const fs = () => H.ev(`document.fullscreenElement && document.exitFullscreen()`); await fs(); await W(H, 300); await H.setViewportSize({width: 839, height: 412}); await W(H, 900); await take(l + '-deitado'); await fs(); await W(H, 300); await H.setViewportSize({width: 412, height: 839}); await W(H, 500); }
      await H.ev(`(typeof labStop === 'function') && labStop()`); await W(H, 300); }
    /* telas do anfitrião fora do laboratório */
    await H.ev(`startMode('senha')`); await W(H, 800); await take('setup');
    await H.ev(`ssLkOpen()`); await W(H, 500); await take('carta');   // janela "Carta e letreiro" (v137)
    await H.ev(`MV.ssLk.look = 'plate'; MV.ssLk.ctx = 'v'; act({t:'ssCfg', k:'fit', v:'fill'}); ssLkDraw()`); await W(H, 400); await take('carta-letreiro');
    await H.ev(`act({t:'ssCfg', k:'fit', v:'std'}); ssLkClose(true)`);
    await H.ev(`endMode()`); await W(H, 400);
  }
  const bad = Object.keys(inn).filter(k => !OK.some(re => re.test(k)));
  console.log('Regras de fora que pegam o modo (fora da lista de base):');
  bad.forEach(k => console.log('  ', k, '←', [...inn[k]].join(',')));
  console.log('Regras do modo que pegam fora do modo:');
  Object.keys(outn).forEach(k => console.log('  ', k, '←', [...outn[k]].join(',')));
  console.log('Componentes do app dentro do modo:');
  Object.keys(comp).forEach(k => console.log('  ', k, '←', [...comp[k]].join(',')));
  const dup = dupNames();
  console.log('Classes do modo definidas duas vezes com valores diferentes:');
  dup.forEach(k => console.log('  ', k));
  if (process.env.ALL){ console.log('Todas as regras de fora que pegam o modo:'); Object.keys(inn).forEach(k => console.log('  ', k, '←', [...inn[k]].join(','))); }
  const all = bad.concat(Object.keys(outn), Object.keys(comp), dup);
  if (all.length) console.log('bad', JSON.stringify(all)); // run-all.sh acusa a linha "bad [...]"
  console.log(all.length ? 'REVISAR' : 'OK: nenhum vazamento');
  if (all.length) pages.push({errs: [all.length + ' problemas de classe']});
  await done(b, pages);
})();
