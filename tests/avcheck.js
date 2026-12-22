// Conferência dos componentes do app dentro do Super Senha (usada por classes.js e tv.js ss).
// Devolve uma expressão para H.ev(...) que lista problemas em elementos do modo:
//  DESCENTRADO  ícone ou letra fora do centro do círculo do avatar (.mav) por mais de 1,5 px;
//  PROPORÇÃO    avatar ampliado com o ícone ainda no tamanho da base (ou letra miúda);
//  COMPONENTE   componente do app (.mav, .nbtn, .seg...) com display/alinhamento diferente da base;
//  SEM NOME     regra do modo (ss-) que pega um componente do app sem citar a classe dele
//               (ex.: ".ss-rl > span" pegando o .mav, que também é span).
// avCheck(css, true) confere os três primeiros em toda a página, em qualquer modo (a regra SEM NOME dos outros modos é a PEGA de classes.js).
const SHARED = ['mav', 'nbtn', 'seg', 'tg', 'lnk', 'mstep', 'sbtn', 'mgroup', 'mrow', 'mgt', 'mdesc'];
const PROPS = ['display', 'alignItems', 'justifyContent', 'justifyItems', 'flexDirection', 'position'];
function avCheck(css, tudo){ return `((css, SHARED, PROPS, TUDO) => {
  const isSS = el => { if (TUDO) return true; for (let e = el; e && e.nodeType === 1; e = e.parentElement){ if (e.id === 'ssPlay' || [...e.classList].some(c => c.startsWith('ss-'))) return true; } return false; };
  const vis = e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  const where = e => { const p = e.parentElement; return (p ? (p.className.baseVal ?? p.className).toString().split(' ').filter(Boolean).slice(0, 2).join('.') : '?') + ' > ' + e.tagName.toLowerCase() + '.' + [...e.classList].slice(0, 2).join('.'); };
  const out = [];
  /* referência: um elemento novo de cada componente, fora do modo */
  const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:-999px;top:0'; document.body.append(box);
  const ref = {};
  for (const c of SHARED){ for (const tag of ['span', 'div', 'button']){ const p = document.createElement(tag); p.className = c; box.append(p); const cs = getComputedStyle(p); ref[c + '/' + tag] = Object.fromEntries(PROPS.map(k => [k, cs[k]])); } }
  const els = [...document.querySelectorAll('*')].filter(e => isSS(e) && vis(e));
  for (const e of els){
    for (const c of SHARED){ if (!e.classList.contains(c)) continue; const r = ref[c + '/' + (['span', 'div', 'button'].includes(e.tagName.toLowerCase()) ? e.tagName.toLowerCase() : 'div')]; if (!r) continue;
      const cs = getComputedStyle(e); const dif = PROPS.filter(k => k !== 'position' && cs[k] !== r[k] && !(k === 'display' && cs[k].replace('inline-', '') === r[k].replace('inline-', '')) && !(cs.display === 'none'));
      if (c === 'mav' && dif.length) out.push('COMPONENTE .mav ' + dif.map(k => k + ' ' + cs[k] + ' (base ' + r[k] + ')').join(', ') + ' em ' + where(e)); }
    if (!e.classList.contains('mav') && !(TUDO && e.classList.contains('tv-av'))) continue;
    const a = e.getBoundingClientRect(); if (a.width < 8) continue;
    const k = e.firstElementChild; let q, kind;
    if (k){ q = k.getBoundingClientRect(); kind = 'svg'; }
    else { const t = [...e.childNodes].find(n => n.nodeType === 3 && n.textContent.trim()); if (!t) continue; const rg = document.createRange(); rg.selectNodeContents(t); q = rg.getBoundingClientRect(); kind = 'txt'; }
    const dx = q.left + q.width / 2 - a.left - a.width / 2, dy = q.top + q.height / 2 - a.top - a.height / 2;
    if (Math.abs(dx) > 1.5 || Math.abs(dy) > 1.5) out.push('DESCENTRADO ' + kind + ' ' + dx.toFixed(1) + ',' + dy.toFixed(1) + ' px num avatar de ' + Math.round(a.width) + ' em ' + where(e));
    const ratio = kind === 'svg' ? q.width / a.width : parseFloat(getComputedStyle(e).fontSize) / (e.offsetWidth || a.width)   /* tamanho de layout: animação de escala não conta */;
    if (kind === 'svg' ? (ratio < .47 || ratio > .66) : (ratio < .34 || ratio > .56)) out.push('PROPORÇÃO ' + kind + ' ' + ratio.toFixed(2) + ' num avatar de ' + Math.round(a.width) + ' em ' + where(e));
  }
  box.remove();
  /* regras do modo que pegam componente do app sem citar a classe dele */
  if (TUDO) return [...new Set(out)];
  const walk = rules => { for (const r of rules){
    if (r.cssRules && !r.selectorText){ walk(r.cssRules); continue; }
    if (!r.selectorText || !/ss-/.test(r.selectorText)) continue;
    for (const sel of r.selectorText.split(/,(?![^(]*\\))/).map(x => x.trim())){
      if (!/ss-/.test(sel)) continue; const bare = sel.replace(/::?(before|after|placeholder|-webkit-[\\w-]+|selection|backdrop)$/, '');
      let hit; try{ hit = els.filter(e => e.matches(bare)); }catch(_){ continue; }
      const last = sel.split(/[\\s>+~]+(?![^(]*\\))/).pop();
      for (const e of hit){ if ([...e.classList].some(k => k.startsWith('ss-') && new RegExp('\\\\.' + k + '(?![\\\\w-])').test(last))) continue; /* elemento do próprio modo que também leva a classe do app */
        for (const c of SHARED){ const own = e.classList.contains(c), kid = !own && c === 'mav' && e.parentElement && e.parentElement.classList.contains(c);
        if ((own || kid) && !new RegExp('\\\\.' + c + '(?![\\\\w-])').test(sel)) out.push('SEM NOME ' + sel + ' pega ' + (kid ? 'o filho de ' : '') + '.' + c + ' em ' + where(e)); } } } } };
  const sh = new CSSStyleSheet(); sh.replaceSync(css); walk(sh.cssRules);
  return [...new Set(out)];
})(${JSON.stringify(css)}, ${JSON.stringify(SHARED)}, ${JSON.stringify(PROPS)}, ${!!tudo})`; }
module.exports = { avCheck, SHARED };
