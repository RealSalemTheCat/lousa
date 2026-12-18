// Vazamento de classes do Super Senha: abre cada tela do modo (celular e TV) e lista
//  (1) regras de fora (sem "ss" no seletor) que pegam elementos do modo, tirando as regras de base
//      (tags soltas, *, body, botões genéricos de tema) que valem para o app todo de propósito;
//  (2) regras do modo (com "ss-") que pegam elementos que não são do modo.
// Uso: node tests/classes.js   (sai com erro se achar algo fora da lista de permitidas)
const { launch, phone, room, done } = require('./lib');
const W = (H, ms) => H.waitForTimeout(ms);
/* regras de fora que podem valer dentro do modo (base do app, de propósito) */
const OK = [/^(\*|html|body|button|input|textarea|select|svg|b|i|em|small|span|div|a|img|canvas|h\d|p|ul|li|label|::?[\w-]+|\*::?[\w-]+|:root)(,|$)/,
  /^\.press\b/, /^\.nbtn\b/, /^\.seg\b/, /^\.mav\b/, /^\.avc\b/, /^\.mgroup\b/, /^\.mrow\b/, /^\.mdesc\b/, /^\.mhead\b/i, /^body\.(dark|light|cb)/, /^\[data-theme/,
  /^\.mode\b/, /^\.mbody\b/, /^\.mfoot\b/, /^\.mtitle\b/, /^\.msub\b/, /^\.mtop\b/, /^\.sec\b/, /^\.tv\b/, /^body\.tv\b/, /^#tv\b/, /^\.tv-/, /^\.cer\b/, /^\.cer-/, /^\.c\d(\.p\d)? \.cer-/, /^html\[data-scheme="dark"\] \.seg\b/,
  /* componentes do app que o modo usa de propósito: seletor, interruptor, passo, corpo da folha, link, botão pequeno */
  /^\.mb\b/, /^\.tg\b/, /^\.mgt\b/, /^\.mstep\b/, /^\.lnk\b/, /^\.sbtn\b/, /^\.aw/, /^\.pod/];
const CSS = require('fs').readFileSync(require('path').join(__dirname, '..', 'app.css'), 'utf8');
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
(async () => {
  const b = await launch(), H = await phone(b, {scheme: 'dark'});
  await room(H, 5);
  const inn = {}, outn = {};
  const take = async tag => { const r = await H.ev(AUDIT); console.log(tag, 'elementos do modo / de fora:', r.n.join(' / ')); for (const k in r.inn) (inn[k] = inn[k] || new Set()).add(tag); for (const k in r.outn) (outn[k] = outn[k] || new Set()).add(tag); };
  const labs = ['ssnt', 'ssplate', 'sslr', 'ssdraw', 'ssend', 'sstv'];
  for (const l of labs){ await H.ev(`labRun('${l}')`); await W(H, 2500); await take(l); await H.ev(`(typeof labStop === 'function') && labStop()`); await W(H, 300); }
  /* telas do anfitrião fora do laboratório */
  await H.ev(`startMode('senha')`); await W(H, 800); await take('setup');
  await H.ev(`endMode()`); await W(H, 400);
  const bad = Object.keys(inn).filter(k => !OK.some(re => re.test(k)));
  console.log('Regras de fora que pegam o modo (fora da lista de base):');
  bad.forEach(k => console.log('  ', k, '←', [...inn[k]].join(',')));
  console.log('Regras do modo que pegam fora do modo:');
  Object.keys(outn).forEach(k => console.log('  ', k, '←', [...outn[k]].join(',')));
  if (process.env.ALL){ console.log('Todas as regras de fora que pegam o modo:'); Object.keys(inn).forEach(k => console.log('  ', k, '←', [...inn[k]].join(','))); }
  const fail = bad.length || Object.keys(outn).length; if (fail) console.log('bad', JSON.stringify(bad.concat(Object.keys(outn)))); // run-all.sh acusa a linha "bad [...]"
  console.log(fail ? 'REVISAR' : 'OK: nenhum vazamento');
  await done(b, [H]);
})();
