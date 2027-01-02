// Classes do app inteiro: percorre todas as telas de telas.js (celular nos dois temas e Telão) e o app.css, e acusa
// quando um componente mexe em outro. O dono de cada classe está em donos.js.
//  FORA     classe de um modo usada na tela de outro
//  PEGA     regra que termina em tag solta depois de uma classe (".srow span") e pega um elemento de outro modo ou um componente
//           do app (avatar, botão, ícone, miniatura) sem citar a classe dele. Foi assim que ".ss-rl > span" tirou do centro o ícone dos avatares na v133
//  DUPLA    a mesma classe definida em duas regras de primeiro nível com valores diferentes, ou com o layout montado em duas:
//           dois componentes com o mesmo nome (foi o caso de ".ss-wl" na v133)
//  CURTO    nome sem prefixo usado por componentes de dois ou mais modos (".t", ".pts"): mexer num pode mexer no outro
//  SOLTA    regra de um modo com tag solta depois de classe, mesmo que hoje não pegue ninguém de fora
//  AVATAR   avatar com ícone fora do centro, desproporcional ou com display mudado (avcheck.js)
//  ENTRA    (só modo pronto) regra de fora, que não é da base do app, pega elemento do modo
//  SAI      (só modo pronto) regra do modo pega elemento de fora dele, ou um componente do app sem citar o nome
// O que já existia está em classes-conhecidos.txt e não reprova: a lista só pode diminuir. Conflito novo reprova.
// Uso: node tests/classes.js [modo...]     GRAVA=1 refaz a lista (só para tirar o que foi resolvido)     TUDO=1 mostra os conhecidos
const fs = require('fs'), path = require('path');
const { ROOT, launch } = require('./lib');
const { avCheck } = require('./avcheck');
const { MODOS, ROTEIRO, abrir } = require('./telas');
const { DONOS, dono } = require('./donos');
const LISTA = path.join(__dirname, 'classes-conhecidos.txt');
const CSS = fs.readFileSync(path.join(ROOT, 'app.css'), 'utf8');
/* regras de fora que podem valer dentro de um modo pronto (base do app, de propósito) */
const OK = [/^(\*|html|body|button|input|textarea|select|svg|b|i|em|small|span|div|a|img|canvas|h\d|p|ul|li|label|::?[\w-]+|\*::?[\w-]+|:root)(,|$)/,
  /^\.press\b/, /^\.bye-on$/, /^\.pg-/, /^\.od-/, /^\.nbtn\b/, /^\.seg\b/, /^\.mav\b/, /^\.avc\b/, /^\.mgroup\b/, /^\.mrow\b/, /^\.mdesc\b/, /^\.mhead\b/i, /^body\.(dark|light|cb)/, /^\[data-theme/,
  /^\.mix-/, /^\.hm-/, /^\.pz-/, /^body\.ssplay>#app/, /^\.mn-/, /^\.hs-/, /^\.mode\b/, /^\.mbody\b/, /^\.mfoot\b/, /^\.mtitle\b/, /^\.msub\b/, /^\.mtop\b/, /^\.sec\b/, /^\.tv\b/, /^body\.tv\b/, /^#tv\b/, /^\.tv-/, /^\.cer\b/, /^\.cer-/, /^\.c\d(\.p\d)? \.cer-/, /^html\[data-scheme="?dark"?\] \.seg\b/, /^\.ico\b/,
  /* componentes do app usados de propósito: seletor, interruptor, passo, corpo da folha, link, botão pequeno */
  /^\.mb\b/, /^\.mf\b/, /^\.tg\b/, /^\.mgt\b/, /^\.mstep\b/, /^\.lnk\b/, /^\.sbtn\b/, /^\.aw/, /^\.pod/, /^\.mstate\b/, /^\.mlink\b/, /^\.mrules\b/, /^\.mstn\b/, /^\.lg-art\b/, /\.tp-/, /^\.pf-tr/,
  /* desde que o Telão entrou na conferência: palco e cena da TV, sala de espera, celular do jogador */
  /* miniatura da lousa, linha de apoio e tela centrada */
  /^\.mini\b/, /^\.pap-cv\b/, /^\.bgfx\b/, /^\.noise\b/, /^\.f-sub\b/, /^\.mcenter\b/,
  /^(body)?\.fxlite\b/, /^body\.tv\b/, /^\.tvl-/, /^\.sc-/];

/* ---------- leitura do app.css ---------- */
const regras = [];   // {s: seletor, top: fora de @media/@container, h: cabeçalho inteiro, c: corpo, i: posição}
(function ler(src, top){ let i = 0;
  while (i < src.length){ const o = src.indexOf('{', i); if (o < 0) break; const h = src.slice(i, o).trim().replace(/\s+/g, ' '); let d = 0, j = o;
    for (; j < src.length; j++){ if (src[j] === '{') d++; else if (src[j] === '}' && !--d) break; }
    const c = src.slice(o + 1, j); i = j + 1;
    if (/^@(media|supports|container)/.test(h)) ler(c, false);
    else if (h[0] !== '@') for (const s of h.split(/,(?![^(]*\))/)) regras.push({ s: s.trim(), top, h, c, i: o }); }
})(CSS.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' ')), true);
const partes = s => s.replace(/\s*([>+~])\s*(?![^(]*\))/g, ' ').split(/ (?![^(]*\))/).filter(Boolean);
const classes = s => [...s.matchAll(/\.([a-zA-Z][\w-]*)/g)].map(m => m[1]);
const solta = p => !/[.#[]/.test(p.replace(/:(not|is|where|has)\([^)]*\)/g, ''));
const deTag = s => { const p = partes(s); return p.length > 1 && p.slice(1).some(solta) && p.slice(0, -1).some(x => /[.#]/.test(x) && !/^(html|body)/.test(x)); };   // tem tag solta depois de uma classe
const donoDe = s => { const d = [...new Set(classes(s).map(dono).filter(Boolean))]; return d.length ? d.join('+') : 'app'; };

function estaticos(add){
  const def = {}, lay = {}, LAYOUT = ['display', 'flex-direction', 'grid-template-columns', 'grid-template-areas', 'grid-template-rows'], quem = {};
  for (const r of regras){
    if (r.top && /^\.[\w-]+$/.test(r.s)) for (const d of r.c.split(';')){ const m = d.match(/^\s*([\w-]+)\s*:\s*(.+?)\s*$/s); if (!m) continue; const k = r.s + ' ' + m[1];
      if (def[k] && def[k] !== m[2]) add('DUPLA', `${r.s} { ${m[1]} }`, `${def[k]} e depois ${m[2]}`); else def[k] = m[2];
      if (LAYOUT.includes(m[1])) (lay[r.s] = lay[r.s] || new Map()).set(r.i, r.h); }
    const d = donoDe(r.s); if (d !== 'app' && deTag(r.s)) add('SOLTA', r.s, d);
    for (const c of new Set(classes(r.s))) if (!dono(c) && !c.includes('-') && c !== 'tvmv') for (const o of d.split('+')) if (o !== 'app') (quem[c] = quem[c] || new Set()).add(o);
  }
  for (const k in lay) if (lay[k].size > 1) add('DUPLA', `${k} (layout)`, `monta o layout em ${lay[k].size} regras`);
  for (const c in quem) if (c !== 'tvmv' && quem[c].size > 1)   // tvmv = estado do body no Telão (ver o CLAUDE.md), não é de modo nenhum
    add('CURTO', '.' + c, [...quem[c]].join(', '));
}

/* ---------- nas telas ---------- */
const SOLTAS = [...new Set(regras.filter(r => deTag(r.s)).map(r => r.s))], PRONTOS = Object.entries(DONOS).filter(([, d]) => d.pronto).map(([m, d]) => [m, d.pref, d.antigas]);
const VER = ([SOLTAS, TODAS, PRONTOS]) => {
  const lim = s => s.replace(/::?(before|after|placeholder|-webkit-[\w-]+|selection|backdrop)$/, ''), els = [...document.querySelectorAll('body *')].filter(e => e.getClientRects().length);
  const vistas = [...new Set(els.flatMap(e => [...e.classList]))], pega = [], entra = [], sai = [];
  for (const s of SOLTAS){ let q; try{ q = els.filter(e => e.classList.length && e.matches(lim(s))); }catch(_){ continue; }
    for (const e of q) if (![...e.classList].some(c => new RegExp('\\.' + c + '(?![\\w-])').test(s))) pega.push([s, [...e.classList]]); }
  for (const [m, pref, ant] of PRONTOS){ const minha = c => ant.includes(c) || pref.some(p => c.startsWith(p)), dentro = new Set(els.filter(e => { for (let x = e; x && x !== document.body; x = x.parentElement) if ([...x.classList].some(minha)) return true; return false; }));
    if (!dentro.size) continue; const re = new RegExp('\\.(' + pref.map(p => p + '[\\w-]*').concat(ant).join('|') + ')(?![\\w-])');
    for (const s of TODAS){ let q; const meu = re.test(s); try{ q = meu ? els.filter(e => !dentro.has(e) && e.matches(lim(s))) : [...dentro].filter(e => e.matches(lim(s))); }catch(_){ continue; } if (q.length) (meu ? sai : entra).push([m, s]); } }
  return { vistas, pega, entra, sai }; };
/* componentes do app que aparecem dentro dos modos: ninguém os alcança por tag */
const COMPO = ['mav', 'tv-av', 'nbtn', 'sbtn', 'seg', 'tg', 'mstep', 'lnk', 'ico', 'cxi', 'lg-art', 'bgfx', 'txt-box'];
const semNum = s => s.replace(/-?\d+([.,]\d+)?/g, '#');

(async () => {
  const pede = process.argv.slice(2), modos = pede.length ? pede : MODOS, achados = new Map();
  const add = (t, k, nota, tela) => { const id = `${t} ${k}`, a = achados.get(id) || { t, k, nota, telas: new Set() }; if (tela) a.telas.add(tela); achados.set(id, a); };
  estaticos(add);
  const b = await launch(), errs = [], TODAS = [...new Set(regras.map(r => r.s))], AV = avCheck(CSS, true), AVS = avCheck(CSS); let telas = 0;
  const fila = modos.flatMap(m => [[m, { w: 412, h: 839, scheme: 'dark', tv: { w: 1845, h: 955 } }], [m, { w: 360, h: 740, scheme: 'light' }]]);
  const um = async () => { for (let j; (j = fila.shift());){ const [m, o] = j, S = await abrir(b, o);
    S.cb = async (onde, nome, p) => { telas++; const tela = `${onde}:${nome}`, r = await p.evaluate(VER, [SOLTAS, TODAS, PRONTOS]);
      if (m !== 'base') for (const c of r.vistas){ const d = dono(c); if (d && d !== m && d !== 'vitrine' && !(DONOS[m] && DONOS[m].usa && DONOS[m].usa.test(c))) add('FORA', '.' + c, `é de ${d}, aparece em ${m}`, tela); }
      for (const [s, cs] of r.pega){ const ult = partes(s).pop(), a = donoDe(s), alvo = cs.find(c => COMPO.includes(c)) || cs.find(c => dono(c) && dono(c) !== a); if (alvo && /^[a-z]/.test(ult)) add('PEGA', `${s} → .${alvo}`, `regra de ${a}, elemento de ${dono(alvo) || 'app'}`, tela); }
      for (const [q, s] of r.entra) if (!OK.some(re => re.test(s)) && !(dono((s.match(/\.([\w-]+)/) || [])[1] || '') === m && DONOS[m] && DONOS[m].usa) && !(DONOS[q] && DONOS[q].usa && (s.match(/\.[\w-]+/g) || []).some(c => DONOS[q].usa.test(c.slice(1))))) add('ENTRA', `${s} em ${q}`, '', tela);
      for (const [q, s] of r.sai) add('SAI', `${s} de ${q}`, '', tela);
      for (const x of await p.ev(AV)) add('AVATAR', semNum(x), x, tela);
      for (const x of await p.ev(AVS)) if (x.startsWith('SEM NOME')) add('SAI', x, '', tela); };
    try{ await ROTEIRO[m](S); }catch(e){ errs.push(`${m}: ${e.message.split('\n')[0]}`); } errs.push(...new Set(S.errs)); await S.close(); console.log(m, o.scheme, 'ok'); } };
  await Promise.all(Array.from({ length: +process.env.PAR || 3 }, um)); await b.close();
  const conh = new Set(fs.existsSync(LISTA) ? fs.readFileSync(LISTA, 'utf8').split('\n').filter(l => l && l[0] !== '#') : []);
  const ids = [...achados.keys()].sort(), novos = ids.filter(i => !conh.has(i)), foram = pede.length ? [] : [...conh].filter(i => !achados.has(i)), cont = {};
  for (const i of ids){ const t = achados.get(i).t; (cont[t] = cont[t] || [0, 0])[conh.has(i) ? 0 : 1]++; }
  const mostra = i => { const a = achados.get(i), t = [...a.telas]; console.log(`  ${i}${a.nota ? '  (' + a.nota + ')' : ''}${t.length ? '  ← ' + t.slice(0, 3).join(', ') + (t.length > 3 ? ` e mais ${t.length - 3}` : '') : ''}`); };
  if (process.env.TUDO){ console.log('Conhecidos:'); ids.filter(i => conh.has(i)).forEach(mostra); }
  if (process.env.GRAVA && !pede.length && !errs.length){ fs.writeFileSync(LISTA, '# Conflitos de CSS que já existiam quando a conferência nasceu (tests/classes.js). A lista só diminui: resolveu, saiu.\n# Refaça com GRAVA=1 node tests/classes.js, nunca à mão para acrescentar.\n' + ids.join('\n') + '\n'); console.log('lista gravada:', ids.length); }
  console.log(`${telas} telas. ` + Object.entries(cont).map(([t, [c, n]]) => `${t} ${c} conhecidos${n ? ` + ${n} NOVOS` : ''}`).join(' · '));
  if (foram.length){ console.log(`${foram.length} resolvidos: tire de classes-conhecidos.txt (GRAVA=1)`); foram.slice(0, 20).forEach(i => console.log('  ', i)); }
  if (process.env.GRAVA) process.exit(errs.length ? 1 : 0);
  if (novos.length){ console.log('Conflitos novos:'); novos.forEach(mostra); }
  errs.forEach(e => console.log('ERRO', e));
  console.log(novos.length || errs.length ? `bad ["${novos.length} conflitos novos, ${errs.length} erros"]` : 'OK: nenhum conflito novo');
  process.exit(novos.length || errs.length ? 1 : 0);
})();
