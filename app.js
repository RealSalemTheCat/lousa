// "a ?? b" sem a sintaxe nova (navegadores de TV antigos)
function nz(a, b){ return a !== null && a !== undefined ? a : b; }
/* navegadores de TV costumam ter um motor antigo: completa o que falta */
if (!Object.hasOwn) Object.hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
if (!String.prototype.replaceAll) String.prototype.replaceAll = function(a, b){ return typeof a === 'string' ? this.split(a).join(typeof b === 'function' ? b(a) : b) : this.replace(a, b); };
/* color-mix só existe do Chrome 111 em diante (TVs LG de 2022/2023 têm 87 a 108): troca por rgba com a cor em trio r,g,b */
// navegadores antigos de TV (webOS 5/6) não aplicam gap em flexbox: aproximamos com margens
let GAPF = (() => { try { const d = document.createElement('div'); d.style.cssText = 'display:flex;flex-direction:column;row-gap:1px;position:absolute;visibility:hidden'; d.appendChild(document.createElement('div')); d.appendChild(document.createElement('div')); document.documentElement.appendChild(d); const ok = d.scrollHeight === 1; d.remove(); return !ok; } catch (e){ return false; } })();
function gapFix(root){
  if (!GAPF || !root) return;
  const els = root.querySelectorAll('*');
  for (let i = 0; i < els.length; i++){
    const el = els[i], cs = getComputedStyle(el);
    if (cs.display !== 'flex' && cs.display !== 'inline-flex') continue;
    const cg = parseFloat(cs.columnGap) || 0, rg = parseFloat(cs.rowGap) || 0;
    if (!cg && !rg) continue;
    const col = cs.flexDirection.indexOf('column') === 0, wrap = cs.flexWrap !== 'nowrap';
    let first = true;
    for (let j = 0; j < el.children.length; j++){
      const k = el.children[j], kc = getComputedStyle(k);
      if (kc.position === 'absolute' || kc.position === 'fixed' || kc.display === 'none') continue;
      if (wrap){
        if (cg && !col && !parseFloat(kc.marginLeft) && !parseFloat(kc.marginRight)){ k.style.marginLeft = k.style.marginRight = cg / 2 + 'px'; }
        if (rg && !parseFloat(kc.marginTop) && !parseFloat(kc.marginBottom)){ k.style.marginTop = k.style.marginBottom = rg / 2 + 'px'; }
      } else if (!first){
        if (col){ if (rg && !parseFloat(kc.marginTop)) k.style.marginTop = rg + 'px'; }
        else if (cg && !parseFloat(kc.marginLeft)) k.style.marginLeft = cg + 'px';
      }
      first = false;
    }
  }
}
const CMIX = {on: !(window.CSS && CSS.supports && CSS.supports('color', 'color-mix(in srgb, red 50%, blue)')), vars: new Set()};
function cmRGB(h){ h = String(h || '').trim(); if (/^#[0-9a-f]{3}$/i.test(h)) h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3]; if (!/^#[0-9a-f]{6}/i.test(h)) return null; return [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)).join(','); }
function cmPoly(){
  if (!CMIX.on) return;
  const one = (A, P, B) => {
    const a = A.trim(), b = B.trim(), p = parseFloat(P) / 100;
    const va = a.match(/^var\((--[\w-]+)\)$/), ha = cmRGB(a), hb = b === 'transparent' ? 'transparent' : cmRGB(b);
    if (ha && hb === 'transparent') return `rgba(${ha},${p})`;
    if (ha && hb){ const x = ha.split(',').map(Number), y = hb.split(',').map(Number); return `rgb(${x.map((v, i) => Math.round(v * p + y[i] * (1 - p))).join(',')})`; }
    if (va){ CMIX.vars.add(va[1]); return `rgba(var(${va[1]}-rgb,255,255,255),${p})`; }
    if (ha) return `rgba(${ha},${p})`;
    return b;
  };
  const fix = v => v.replace(/color-mix\(in srgb,\s*((?:var\([^)]*\)|#[0-9a-fA-F]+|[a-z]+))\s+([\d.]+)%\s*,\s*((?:var\([^)]*\)|#[0-9a-fA-F]+|[a-z]+))\s*\)/g, (_, A, P, B) => one(A, P, B));
  // reescreve o texto das folhas de estilo (as regras com cores fixas nem chegam ao CSSOM num navegador antigo)
  document.querySelectorAll('style').forEach(st => { if (st.textContent.indexOf('color-mix') >= 0) st.textContent = fix(st.textContent); });
  // o CSS principal vem de app.css: busca o texto, corrige e troca o <link> por um <style> equivalente
  const lk = document.getElementById('appcss');
  if (lk) try{
    const x = new XMLHttpRequest(); x.open('GET', lk.href, false); x.send();
    if (x.status === 200 || (x.status === 0 && x.responseText)){
      const st = document.createElement('style'); st.textContent = fix(x.responseText);
      lk.parentNode.insertBefore(st, lk); lk.parentNode.removeChild(lk);
    }
  }catch(_){}
  // estilos escritos direto nos elementos (style="..."): corrige os que aparecerem
  // cores por elemento (style="--c:#ff5470"): ganham a versão em trio ao lado, que as misturas usam
  const fixEl = el => { let v = el.getAttribute && el.getAttribute('style'); if (!v) return; let n = v;
    if (n.indexOf('color-mix') >= 0) n = fix(n);
    if (n.indexOf('--') >= 0) n.replace(/(--[\w-]+)\s*:\s*(#[0-9a-fA-F]{3,6})\b/g, (m, k, h) => { if (!/-rgb$/.test(k) && n.indexOf(k + '-rgb:') < 0){ const t = cmRGB(h); if (t) n += `;${k}-rgb:${t}`; } return m; });
    if (n !== v) el.setAttribute('style', n); };
  document.querySelectorAll('[style*="--"]').forEach(fixEl);
  new MutationObserver(ms => { for (const m of ms){ if (m.type === 'attributes') fixEl(m.target); else for (const n of m.addedNodes) if (n.nodeType === 1){ fixEl(n); n.querySelectorAll && n.querySelectorAll('[style*="--"],[style*="color-mix"]').forEach(fixEl); } } }).observe(document.documentElement, {subtree:true, childList:true, attributes:true, attributeFilter:['style']});
  cmVars(); setInterval(cmVars, 1500);
}
/* cada variável de cor usada nas misturas ganha a versão em trio (--a-rgb), lida de onde ela é definida */
function cmVars(){
  if (!CMIX.on) return;
  for (const el of [document.documentElement, document.body, document.getElementById('tv'), document.getElementById('board')]){
    if (!el) continue; const cs = getComputedStyle(el);
    for (const v of CMIX.vars){ const t = cmRGB(cs.getPropertyValue(v)); if (t && el.style.getPropertyValue(v + '-rgb') !== t) el.style.setProperty(v + '-rgb', t); }
  }
}
(() => {
'use strict';
const $ = s => document.querySelector(s);
const KEY = 'lousa.v2';

/* ================= ícones ================= */
const svg = (d, w = 1.9) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
/* ícones pequenos que entram no meio do texto (do tamanho da letra): use no lugar de símbolos e emoji */
const ICO = {
  ok:'<path d="M5 12.5l4.5 4.5L19 7"/>', no:'<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>', chev:'<path d="M6 9l6 6 6-6"/>',
  down:'<path d="M17 13V4h3v9zM17 13l-4 7c-1.5 0-2.5-1-2.2-2.6l.6-3.4H5a2 2 0 0 1-2-2.3l1.2-6A2 2 0 0 1 6.2 4H17"/>',
  up:'<g transform="matrix(1 0 0 -1 0 24)"><path d="M17 13V4h3v9zM17 13l-4 7c-1.5 0-2.5-1-2.2-2.6l.6-3.4H5a2 2 0 0 1-2-2.3l1.2-6A2 2 0 0 1 6.2 4H17"/></g>',
  star:'<path fill="currentColor" stroke="none" d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>',
  mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>'};
const ico = (k, w = 2.4) => svg(ICO[k], w).replace('<svg ', '<svg class="ico" aria-hidden="true" ');
const UI = {
  palette:'<path d="M12 3a9 9 0 0 0 0 18c1.4 0 2-1 2-2 0-.8-.5-1.3-.5-2s.6-1.5 1.5-1.5H17a4 4 0 0 0 4-4C21 6.5 17 3 12 3z"/><circle cx="7.5" cy="11" r="1.2" fill="currentColor"/><circle cx="10" cy="7" r="1.2" fill="currentColor"/><circle cx="15" cy="7" r="1.2" fill="currentColor"/>',
  fsOn:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  fsOff:'<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',
  sliders:'<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
};
const TOOLS = {
  pen:{l:'Caneta', i:'<path d="M15.5 4.5l4 4L9 19H5v-4z"/><path d="M13.5 6.5l4 4"/>'},
  brush:{l:'Pincel', i:'<path d="M10 14 19.2 4.8a1.9 1.9 0 0 0-2.7-2.7L7.3 11.3"/><path d="M7.3 11.3c-2.4 0-3.8 1.7-3.8 3.8 0 1.7-.7 2.9-1.6 3.5 1.1.8 2.7 1.1 4.1 1.1 3.1 0 5.3-2.1 5.3-4.5 0-1.6-1.2-3.9-4-3.9z"/>'},
  marker:{l:'Marca-texto', i:'<path d="M7.5 15.5 5 18v2.5h2.5L10 18"/><path d="M7.5 15.5 16 7a2.1 2.1 0 0 1 3 3l-8.5 8.5z"/><path d="M13.5 21H20"/>'},
  spray:{l:'Spray', i:'<path d="M9 9.5h6v10.5a1.5 1.5 0 0 1-1.5 1.5h-3A1.5 1.5 0 0 1 9 20z"/><path d="M10.5 9.5V7h3v2.5M12 7V5.5h2.5"/><circle cx="18.5" cy="4" r=".7" fill="currentColor"/><circle cx="20.5" cy="6.5" r=".7" fill="currentColor"/><circle cx="18" cy="8" r=".7" fill="currentColor"/><circle cx="21" cy="3" r=".6" fill="currentColor"/>'},
  fill:{l:'Balde', i:'<path d="M5 11.5 11.5 5l7 7-6.5 6.5a1.5 1.5 0 0 1-2.1 0L5 13.6a1.5 1.5 0 0 1 0-2.1z"/><path d="M5 12h13.5M9 3l3 3"/><path d="M20.5 15.5c.8 1.2 1.3 2.1 1.3 2.8a1.3 1.3 0 0 1-2.6 0c0-.7.5-1.6 1.3-2.8z"/>'},
  line:{l:'Linha', i:'<path d="M5 19 19 5"/><circle cx="5" cy="19" r="1.6"/><circle cx="19" cy="5" r="1.6"/>'},
  rect:{l:'Retângulo', i:'<rect x="4" y="6" width="16" height="12" rx="1.5"/>'},
  ellipse:{l:'Elipse', i:'<ellipse cx="12" cy="12" rx="8.5" ry="6.5"/>'},
  erase:{l:'Borracha', i:'<path d="M8.5 19.5 3.8 14.8a1.5 1.5 0 0 1 0-2.1L12.7 3.8a1.5 1.5 0 0 1 2.1 0l5.4 5.4a1.5 1.5 0 0 1 0 2.1L12 19.5zM8 8.5l7.5 7.5M8.5 19.5H20"/>'},
  del:{l:'Apagar traço', i:'<path d="M3 14.5c2.3-3.8 4.2-5.8 5.6-5.8 2.4 0 .4 5.8 2.9 5.8 1.6 0 2.7-1.8 3.6-3.6"/><path d="M16.5 15.5l4 4M20.5 15.5l-4 4"/>'},
};
const ICONS = {
  star:'<path d="M12 3.2l2.6 5.5 6 .8-4.4 4.2 1.1 6L12 16.8l-5.3 2.9 1.1-6L3.4 9.5l6-.8z"/>',
  crown:'<path d="M3.5 8.5 7.5 12 12 5.5 16.5 12l4-3.5-1.8 10H5.3z"/><path d="M5.5 21h13"/>',
  bolt:'<path d="M13.5 2.5 4.5 14h7l-1 7.5 9-11.5h-7z"/>',
  heart:'<path d="M12 20.5s-7.5-4.6-9.2-9.4A4.9 4.9 0 0 1 12 7.4a4.9 4.9 0 0 1 9.2 3.7c-1.7 4.8-9.2 9.4-9.2 9.4z"/>',
  flame:'<path d="M12 21.5c3.9 0 6.8-2.8 6.8-6.7 0-3.2-2.2-5.6-3.7-7.6-.4 1.8-1.4 2.9-2.8 3.1.9-3-.9-5.9-3-7.8.1 3.9-4.1 6.2-4.1 11.9 0 4.1 2.9 7.1 6.8 7.1z"/>',
  moon:'<path d="M20 14.6A8.2 8.2 0 1 1 9.4 4a6.6 6.6 0 0 0 10.6 10.6z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/>',
  ghost:'<path d="M5 20.5V11a7 7 0 0 1 14 0v9.5l-2.4-1.8-2.3 1.8-2.3-1.8-2.3 1.8-2.3-1.8z"/><path d="M9.5 10.5v1M14.5 10.5v1"/>',
  rocket:'<path d="M12 2.5c3.2 2.2 5 5.8 5 10l-1.8 3.5H8.8L7 12.5c0-4.2 1.8-7.8 5-10z"/><circle cx="12" cy="9.5" r="1.8"/><path d="M8.8 16 6 19.5l3.2-.4M15.2 16l2.8 3.5-3.2-.4M12 18.5v3"/>',
  cat:'<path d="M4.5 20.5V5l4.3 3.8h6.4L19.5 5v15.5z"/><path d="M9.2 13.5v.8M14.8 13.5v.8M10.8 17h2.4"/>',
  paw:'<circle cx="6.8" cy="10.2" r="1.8"/><circle cx="10.2" cy="6.4" r="1.8"/><circle cx="13.8" cy="6.4" r="1.8"/><circle cx="17.2" cy="10.2" r="1.8"/><path d="M12 11.5c-2.6 0-5 3.2-5 5.6 0 1.6 1.2 2.4 2.6 2.4 1 0 1.5-.5 2.4-.5s1.4.5 2.4.5c1.4 0 2.6-.8 2.6-2.4 0-2.4-2.4-5.6-5-5.6z"/>',
  skull:'<path d="M12 3a8 8 0 0 0-8 8c0 2.7 1.3 4.6 3 5.6v3.9h10v-3.9c1.7-1 3-2.9 3-5.6a8 8 0 0 0-8-8z"/><circle cx="9" cy="11.5" r="1.7"/><circle cx="15" cy="11.5" r="1.7"/><path d="M10.5 20.5v-2.5M13.5 20.5v-2.5"/>',
  dice:'<rect x="3.5" y="3.5" width="17" height="17" rx="3.5"/><circle cx="8.5" cy="8.5" r="1.1" fill="currentColor"/><circle cx="12" cy="12" r="1.1" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.1" fill="currentColor"/>',
  music:'<path d="M9 18V5.5l11-2v12.5"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  gem:'<path d="M6.5 3.5h11l4 5.5L12 20.5 2.5 9z"/><path d="M2.5 9h19M9 3.5 7.5 9 12 20.5 16.5 9 15 3.5"/>',
  target:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.8"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
  leaf:'<path d="M5 19.5C5 10.5 10.8 4 20 4c0 9.2-6.5 15.5-15 15.5z"/><path d="M5 19.5l8.5-8.5"/>',
  pad:'<path d="M7.5 7.5h9a5 5 0 0 1 4.7 6.6l-1 2.9a2.4 2.4 0 0 1-4.1.8L14.3 16H9.7l-1.8 1.8a2.4 2.4 0 0 1-4.1-.8l-1-2.9A5 5 0 0 1 7.5 7.5z"/><path d="M8 10.5v3M6.5 12h3M15.5 11h.01M17.5 13h.01"/>',
  anchor:'<circle cx="12" cy="5" r="2"/><path d="M12 7v14M5 12H3a9 9 0 0 0 18 0h-2M8.5 10.5h7"/>',
  smile:'<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14.2a4.2 4.2 0 0 0 7 0"/><path d="M9.2 9.8v.4M14.8 9.8v.4"/>',
  wink:'<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14.2a4.2 4.2 0 0 0 7 0M8 10h2.4"/><path d="M14.8 9.6v.6"/>',
  alien:'<path d="M12 3c4.4 0 7.5 3 7.5 7 0 4.8-4.6 10.5-7.5 10.5S4.5 14.8 4.5 10c0-4 3.1-7 7.5-7z"/><path d="M7.5 11.2c1.4 0 2.6.9 3 2.2M16.5 11.2c-1.4 0-2.6.9-3 2.2"/>',
  pizza:'<path d="M3.5 6.5C9 3.5 15 3.5 20.5 6.5L12 21z"/><path d="M5 9.2c4.6-2 9.4-2 14 0"/><circle cx="10" cy="11.5" r="1"/><circle cx="13.6" cy="14.6" r="1"/>',
  coffee:'<path d="M4.5 9h12v5.5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5z"/><path d="M16.5 10.5h1.5a2.5 2.5 0 0 1 0 5h-1.8M8 3.5c-.6 1 .6 1.7 0 3M12 3.5c-.6 1 .6 1.7 0 3"/>',
  flower:'<circle cx="12" cy="9" r="2.2"/><path d="M12 6.8c-1.2-3 2.4-4.6 3.3-2 2.9-1 4 2.7 1.4 3.6 2.4 1.5.6 4.9-1.9 3.5-.1 3-3.9 3-3.8 0"/><path d="M12 6.8c1.2-3-2.4-4.6-3.3-2-2.9-1-4 2.7-1.4 3.6-2.4 1.5-.6 4.9 1.9 3.5"/><path d="M12 13.5v8M12 18c-1.5-1.8-3.5-2.2-5-1.8M12 19.5c1.4-1.4 3.2-1.8 4.6-1.4"/>',
  planet:'<circle cx="12" cy="12" r="5.5"/><path d="M6.6 10.4C3.2 11.6 1.8 13 2.3 14.2c.8 1.9 7 .9 12.6-1.8s9.2-6.2 8.4-8c-.5-1.1-2.6-1.2-5.6-.3"/>',
  fish:'<path d="M3 12c3.5-5 9.5-6.2 14 0-4.5 6.2-10.5 5-14 0z"/><path d="M17 12l4-3.5v7zM8 11v.01"/>',
  bird:'<path d="M5 13.5c0-4.4 3.1-7.5 7-7.5 2.6 0 4.4 1.4 5 3.5l3 1-3 1.2c-.4 4.2-3.4 7.3-7.5 7.3-2.4 0-4.5-1.6-4.5-5.5z"/><path d="M8.5 13.5c1.5 2 4.2 2.3 6 .6M14.5 9v.01"/>',
  dog:'<path d="M6 9.5 4 4.5l4.6 2.1A7.5 7.5 0 0 1 12 6c1.2 0 2.4.2 3.4.6L20 4.5l-2 5c.6 1 1 2.2 1 3.5 0 4.2-3.1 7-7 7s-7-2.8-7-7c0-1.3.4-2.5 1-3.5z"/><path d="M9.5 12v.01M14.5 12v.01M11 15.5h2l-1 1.2z"/>',
  bear:'<circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="6.5" r="2.5"/><circle cx="12" cy="13" r="7.5"/><path d="M9.5 11.5v.01M14.5 11.5v.01M10.5 15.5c.9.8 2.1.8 3 0"/>',
  key:'<circle cx="8" cy="15" r="4.5"/><path d="M11.2 11.8 20.5 2.5M17 6l2.5 2.5M14.5 8.5 16.5 10.5"/>',
  camera:'<path d="M3.5 8.5a2 2 0 0 1 2-2h2.3L9.5 4h5l1.7 2.5h2.3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.6"/>',
  phones:'<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3.5" y="14" width="4" height="6.5" rx="1.6"/><rect x="16.5" y="14" width="4" height="6.5" rx="1.6"/>',
  trophy:'<path d="M7.5 3.5h9v5a4.5 4.5 0 0 1-9 0z"/><path d="M7.5 5.5H4.5a3 3 0 0 0 3 3.5M16.5 5.5h3a3 3 0 0 1-3 3.5M12 13v4M8.5 20.5h7M9.5 20.5l.5-3.5h4l.5 3.5"/>',
  cactus:'<path d="M9.5 21V6a2.5 2.5 0 0 1 5 0v15M9.5 13H7.5A2.5 2.5 0 0 1 5 10.5V9M14.5 11h2a2.5 2.5 0 0 0 2.5-2.5V7M6.5 21h11"/>',
  mush:'<path d="M3.5 12a8.5 8.5 0 0 1 17 0z"/><path d="M9.5 12v6a2.5 2.5 0 0 0 5 0v-6"/><circle cx="9" cy="8" r="1"/><circle cx="14.5" cy="7.5" r="1.2"/>',
  cloud:'<path d="M7 18.5a4.5 4.5 0 0 1-.6-9 6 6 0 0 1 11.4 1.5A3.8 3.8 0 0 1 17.5 18.5z"/>',
  snow:'<path d="M12 2.5v19M3.8 7.2l16.4 9.6M3.8 16.8l16.4-9.6M9.5 4l2.5 2.3L14.5 4M9.5 20l2.5-2.3 2.5 2.3"/>',
  bulb:'<path d="M9 17.5h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V17h5v-1.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>',
  book:'<path d="M4 5.5A2 2 0 0 1 6 3.5h13.5v14H6a2 2 0 0 0-2 2z"/><path d="M4 19.5a2 2 0 0 0 2 2h13.5v-4M8.5 7.5h7"/>',
  pencil:'<path d="M4 20l1-4.5L16 4.5a2.1 2.1 0 0 1 3 3L8 18.5z"/><path d="M14 6.5l3 3M4 20l4.5-1.5"/>',
  drop:'<path d="M12 3s6.5 7 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 10 12 3 12 3z"/><path d="M9 15a3 3 0 0 0 3 3"/>',
  eye:'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3.2"/>',
  ball:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5l3.8 2.7-1.4 4.4H9.6l-1.4-4.4z"/><path d="M12 3.5v4M15.8 10.2l4.2-1.6M14.4 14.6l2.4 3.8M9.6 14.6l-2.4 3.8M8.2 10.2 4 8.6"/>',
  ufo:'<ellipse cx="12" cy="13" rx="9.5" ry="3.5"/><path d="M7.5 11a4.5 4.5 0 0 1 9 0M8 19l1-2.5M16 19l-1-2.5M12 20v-3.5"/>',
};

/* ================= definições ================= */
const FONTS = {
  grotesk:{l:'Grotesca',   f:"'Bricolage Grotesque',system-ui,sans-serif", w:800, lh:1.04},
  marker:{l:'Marcador', ov:.04,     f:"'Permanent Marker','Marker Felt','Comic Sans MS',cursive", w:400, lh:1.12},
  giz:{l:'Manuscrita', ov:.05,      f:"'Caveat','Segoe Print','Bradley Hand',cursive", w:700, lh:1.02},
  cond:{l:'Condensada',    f:"'Anton',Impact,'Arial Narrow',sans-serif", w:400, lh:1.08},
  comic:{l:'Gibi',         f:"'Bangers',Impact,sans-serif", w:400, lh:1.06, ov:.07},
  round:{l:'Arredondada',  f:"'Fredoka','Arial Rounded MT Bold',sans-serif", w:600, lh:1.06},
  neon:{l:'Tubo',          f:"'Tilt Neon','Trebuchet MS',sans-serif", w:400, lh:1.1},
  script:{l:'Letreiro', ov:.09,     f:"'Pacifico','Brush Script MT',cursive", w:400, lh:1.25},
  serif:{l:'Serifada',     f:"'DM Serif Display',Georgia,serif", w:400, lh:1.06},
  wide:{l:'Larga',         f:"'Rubik Mono One','Arial Black',sans-serif", w:400, lh:1.12},
  mono:{l:'Terminal',      f:"'VT323','Courier New',monospace", w:400, lh:1.0},
  pixel:{l:'Pixel',        f:"'Silkscreen','Courier New',monospace", w:400, lh:1.15},
  arcade:{l:'Arcade',      f:"'Pixelify Sans','Courier New',monospace", w:700, lh:1.08},
  festa:{l:'Festa',        f:"'Lilita One','Arial Rounded MT Bold',sans-serif", w:400, lh:1.04},
  coiny:{l:'Confete',      f:"'Coiny','Arial Rounded MT Bold',sans-serif", w:400, lh:1.12},
  news:{l:'Manchete',      f:"'Gloock',Georgia,serif", w:400, lh:1.04},
  road:{l:'Estrada',       f:"'Overpass','Arial',sans-serif", w:800, lh:1.04},
  sign:{l:'Placa',         f:"'Bungee',Impact,sans-serif", w:400, lh:1.08},
  lined:{l:'Listrada',     f:"'Monoton','Arial Black',sans-serif", w:400, lh:1.15},
  sweet:{l:'Doce',         f:"'Shrikhand','Arial Black',cursive", w:400, lh:1.15},
  cute:{l:'Fofa',          f:"'Sniglet','Arial Rounded MT Bold',sans-serif", w:800, lh:1.08},
  bubble:{l:'Bolha',       f:"'Baloo 2','Arial Rounded MT Bold',sans-serif", w:800, lh:1.0},
  calli:{l:'Caligrafia', ov:.12,    f:"'Dancing Script','Brush Script MT',cursive", w:700, lh:1.15},
  type:{l:'Datilografada', f:"'Special Elite','Courier New',monospace", w:400, lh:1.12},
  xmas:{l:'Natalina',      f:"'Mountains of Christmas',Georgia,serif", w:700, lh:1.08},
  didone:{l:'Didone',      f:"'Abril Fatface',Georgia,serif", w:400, lh:1.08},
  matrix:{l:'Matriz 5×7',  f:"'Silkscreen','Courier New',monospace", w:400, lh:1.15, ledOnly:true},
  matrixb:{l:'Matriz grossa', f:"'Silkscreen','Courier New',monospace", w:700, lh:1.15, ledOnly:true},
};
const THEMES = {
  lousa:{l:'Quadro', font:'grotesk', glow:0, upper:false, intro:'pop', trans:'spin', v:[
    {n:'Preto', ink:'#141414', bg:'#f4f3ef'}, {n:'Azul', ink:'#1f4fd1', bg:'#f4f3ef'}, {n:'Vermelho', ink:'#d42b2b', bg:'#f4f3ef'},
    {n:'Verde', ink:'#1a7f45', bg:'#f4f3ef'}, {n:'Escuro', ink:'#f4f3ef', bg:'#151517'}]},
  caderno:{l:'Caderno', pad:{l:.14}, font:'giz', glow:0, upper:false, intro:'write', trans:'write', v:[
    {n:'Azul', ink:'#1b3d9e', bg:'#fbfaf4'}, {n:'Preto', ink:'#222222', bg:'#fbfaf4'}, {n:'Vermelho', ink:'#c42626', bg:'#fbfaf4'},
    {n:'Lápis', ink:'#55565a', bg:'#f5f1e6'}, {n:'Kraft', ink:'#2a1d12', bg:'#d9c3a0'}]},
  postit:{l:'Post-it', pad:{t:.115}, font:'marker', glow:0, upper:false, intro:'write', trans:'stick', v:[
    {n:'Amarelo', ink:'#202020', bg:'#ffe66d'}, {n:'Rosa', ink:'#202020', bg:'#ff9fc8'}, {n:'Azul', ink:'#202020', bg:'#8fd4ff'},
    {n:'Verde', ink:'#202020', bg:'#aeea8c'}, {n:'Laranja', ink:'#202020', bg:'#ffb46b'}]},
  giz:{l:'Giz', font:'giz', glow:6, upper:false, intro:'write', trans:'chalk', v:[
    {n:'Verde', ink:'#f2efe4', bg:'#263129'}, {n:'Preto', ink:'#f2efe4', bg:'#1b1d1e'}, {n:'Azul', ink:'#f2efe4', bg:'#1d2a3a'},
    {n:'Amarelo', ink:'#ffd36b', bg:'#263129'}, {n:'Rosa', ink:'#ffb3cf', bg:'#1b1d1e'}]},
  poster:{l:'Pôster', font:'cond', glow:0, upper:true, intro:'pop', trans:'zoom', v:[
    {n:'Amarelo', ink:'#141414', bg:'#ffd43b'}, {n:'Vermelho', ink:'#ffffff', bg:'#e63228'}, {n:'Azul', ink:'#ffffff', bg:'#1f47c9'},
    {n:'Preto', ink:'#ffd43b', bg:'#121212'}, {n:'Rosa', ink:'#121212', bg:'#ff8fc2'}, {n:'Menta', ink:'#0f3b2e', bg:'#9ff0cf'}]},
  gibi:{l:'Gibi', font:'comic', glow:0, upper:true, intro:'pop', trans:'pow', v:[
    {n:'Vermelho', ink:'#ffe14a', bg:'#e8423a'}, {n:'Azul', ink:'#ffffff', bg:'#2f6fe0'}, {n:'Amarelo', ink:'#e8262e', bg:'#ffd23f'},
    {n:'Verde', ink:'#ffe14a', bg:'#2fae5c'}, {n:'Roxo', ink:'#7dfcff', bg:'#7b3fe4'}]},
  neon:{l:'Neon', font:'neon', glow:80, upper:false, intro:'neon', trans:'flicker', v:[
    {n:'Rosa', ink:'#ff3f9e', bg:'#0d0b13'}, {n:'Azul', ink:'#3fc8ff', bg:'#070c14'}, {n:'Verde', ink:'#3dff8b', bg:'#06110b'},
    {n:'Laranja', ink:'#ff8a2a', bg:'#120a05'}, {n:'Roxo', ink:'#b06bff', bg:'#0c0814'}, {n:'Branco', ink:'#fff1d6', bg:'#0e0d0c'}]},
  retro:{l:'Retrô', font:'cond', glow:60, upper:true, intro:'rise', trans:'glitch', grad: v => ({stops:[v.c1, v.c1, v.c2, mix(v.c2, v.c3, .35)], dir:'v'}), v:[
    {n:'Sol', ink:'#ff4fa3', bg:'#14062a', c1:'#ffe66d', c2:'#ff4fa3', c3:'#7a2cff'},
    {n:'Mar', ink:'#3fa0ff', bg:'#050b26', c1:'#a9f7ff', c2:'#3fa0ff', c3:'#5b2cff'},
    {n:'Lima', ink:'#2fe39a', bg:'#04161a', c1:'#f4ff8a', c2:'#2fe39a', c3:'#0090a8'},
    {n:'Brasa', ink:'#ff6a2a', bg:'#1a0606', c1:'#fff1a8', c2:'#ff6a2a', c3:'#c4123f'}]},
  liso:{l:'Liso', font:'grotesk', glow:0, upper:false, trans:'spin', flat:true, v:[
    {n:'Branco', ink:'#111111', bg:'#ffffff'}, {n:'Preto', ink:'#ffffff', bg:'#0b0b0c'}, {n:'Grafite', ink:'#f2f2f2', bg:'#2a2c30'},
    {n:'Creme', ink:'#2b2118', bg:'#f6efe2'}, {n:'Marinho', ink:'#f3f1ea', bg:'#14213d'}, {n:'Vinho', ink:'#fbe9ec', bg:'#5a1426'}]},
  doce:{l:'Doce', font:'sweet', glow:0, upper:false, trans:'jelly', v:[
    {n:'Morango', ink:'#d6336c', bg:'#ffd9e4'}, {n:'Menta', ink:'#13795b', bg:'#d4f7e6'}, {n:'Lavanda', ink:'#6b3fd4', bg:'#ebe0ff'},
    {n:'Baunilha', ink:'#b45a12', bg:'#fff1d1'}, {n:'Céu', ink:'#2463c7', bg:'#d9eeff'}]},
  fofo:{l:'Fofo', font:'bubble', glow:0, upper:false, trans:'heart', v:[
    {n:'Rosa', ink:'#c2185b', bg:'#ffc8dd'}, {n:'Lilás', ink:'#6a3fb5', bg:'#d9c8ff'}, {n:'Pêssego', ink:'#c2410c', bg:'#ffd3b0'},
    {n:'Menta', ink:'#0f766e', bg:'#bdf3df'}, {n:'Nuvem', ink:'#3b5bdb', bg:'#cfe4ff'}]},
  glitter:{l:'Glitter', font:'didone', glow:35, upper:false, trans:'shine',
    grad: v => ({stops:[v.c1, v.c2, v.c1, v.c3, v.c1], dir:'d', anim:true, speed:5}), v:[
    {n:'Ouro', ink:'#f5c242', bg:'#120d06', c1:'#fff6c8', c2:'#e8b23a', c3:'#9c6b12'},
    {n:'Prata', ink:'#d9dee5', bg:'#0c0e12', c1:'#ffffff', c2:'#aeb7c2', c3:'#6b7684'},
    {n:'Rosé', ink:'#f2a7b8', bg:'#1a0b10', c1:'#ffe3ea', c2:'#ec8fa6', c3:'#b0526a'},
    {n:'Holo', ink:'#b9a6ff', bg:'#0b0a18', c1:'#c7fff4', c2:'#d1a6ff', c3:'#ffb3e1'}]},
  convite:{l:'Convite', pad:{l:.046, r:.046, t:.046, b:.046}, font:'calli', glow:0, upper:false, trans:'curtain', v:[
    {n:'Creme', ink:'#3a2a1a', bg:'#f7f0e1', c1:'#b8913f'}, {n:'Noite', ink:'#f3e6c4', bg:'#101a33', c1:'#d4af5f'},
    {n:'Jardim', ink:'#f1ecdc', bg:'#1f3a2e', c1:'#cfae6a'}, {n:'Bordô', ink:'#fbeee6', bg:'#4a1020', c1:'#d8b26e'}]},
  fliperama:{l:'Fliperama', font:'arcade', glow:40, upper:true, trans:'pixel', v:[
    {n:'Amarelo', ink:'#ffe600', bg:'#05030f'}, {n:'Ciano', ink:'#22f2ff', bg:'#03070f'}, {n:'Magenta', ink:'#ff3df2', bg:'#0b030f'},
    {n:'Verde', ink:'#39ff14', bg:'#030a04'}, {n:'Laranja', ink:'#ff8a00', bg:'#0f0603'}]},
  aurora:{l:'Aurora', font:'grotesk', glow:0, upper:false, intro:'rise', trans:'dissolve', v:[
    {n:'Aurora', ink:'#ffffff', bg:'#0b0f2a', c1:'#2fd9b6', c2:'#5a6cff', c3:'#ff5ec4'},
    {n:'Pêssego', ink:'#ffffff', bg:'#2a0f1e', c1:'#ffb38a', c2:'#ff6f91', c3:'#ffd36e'},
    {n:'Mata', ink:'#ffffff', bg:'#06190f', c1:'#2bd17e', c2:'#0f7a6a', c3:'#a9f06b'},
    {n:'Noite', ink:'#ffffff', bg:'#070a1f', c1:'#2b3cff', c2:'#8a2be2', c3:'#1c6dd0'}]},
  led:{l:'LED', r:'led', font:'matrix', glow:70, upper:true, intro:'sweep', trans:'raster', v:[
    {n:'Âmbar', ink:'#ffad2a', bg:'#070707'}, {n:'Vermelho', ink:'#ff3b30', bg:'#070707'}, {n:'Verde', ink:'#3dff6e', bg:'#060806'},
    {n:'Azul', ink:'#3fa9ff', bg:'#05070a'}, {n:'Branco', ink:'#eef4ff', bg:'#070707'}, {n:'Rosa', ink:'#ff4fb0', bg:'#080508'}]},
  jornal:{l:'Jornal', pad:{t:.15}, font:'news', glow:0, upper:false, intro:'pop', trans:'spin', v:[
    {n:'Papel', ink:'#141414', bg:'#eeeae0'}, {n:'Sépia', ink:'#2e2216', bg:'#e4d4b4'}, {n:'Salmão', ink:'#1f1a17', bg:'#f3d6c2'}, {n:'Noturno', ink:'#eeeae0', bg:'#18181a'}]},
  placa:{l:'Placa', pad:{l:.045, r:.045, t:.06, b:.06}, font:'road', glow:0, upper:false, intro:'pop', trans:'flip', v:[
    {n:'Estrada', ink:'#ffffff', bg:'#0b6a3d'}, {n:'Azul', ink:'#ffffff', bg:'#1d4f9e'}, {n:'Turismo', ink:'#ffffff', bg:'#6b3a1c'},
    {n:'Atenção', ink:'#111111', bg:'#ffc61a'}, {n:'Pare', ink:'#ffffff', bg:'#c8102e'}]},
  cinema:{l:'Cinema', pad:{l:.07, r:.07, t:.09, b:.09}, font:'cond', glow:0, upper:true, intro:'pop', trans:'curtain', v:[
    {n:'Clássico', ink:'#161616', bg:'#1c130a', c1:'#f7f1e1', c2:'#ffd27a'}, {n:'Veludo', ink:'#1a0d0f', bg:'#5a0b14', c1:'#f7f1e1', c2:'#ffcf6e'},
    {n:'Noite', ink:'#0f1830', bg:'#0b1020', c1:'#eef3ff', c2:'#bfe1ff'}, {n:'Rosa', ink:'#c2185b', bg:'#141014', c1:'#fff4f7', c2:'#ff9ccc'}]},
  junina:{l:'Arraiá', pad:{t:.17}, font:'festa', glow:0, upper:false, intro:'pop', trans:'stick', v:[
    {n:'Xadrez', ink:'#b3172b', bg:'#fff6e6', c1:'#e23a4b'}, {n:'Azul', ink:'#163e8c', bg:'#f2f6ff', c1:'#3a6fe0'},
    {n:'Palha', ink:'#6b3a12', bg:'#f3dfb2', c1:'#c58a3a'}, {n:'Fogueira', ink:'#ffd166', bg:'#1d1530', c1:'#ff7b39'}]},
  carnaval:{l:'Carnaval', pad:{t:.06, b:.07}, font:'coiny', glow:0, upper:false, intro:'pop', trans:'pow', v:[
    {n:'Purpurina', ink:'#ffe14a', bg:'#3b0d6b', c1:'#ff3d9a', c2:'#22d3ee'}, {n:'Frevo', ink:'#ffffff', bg:'#e0245e', c1:'#1d4ed8', c2:'#ffd000'},
    {n:'Bloco', ink:'#fff3d6', bg:'#0e6b62', c1:'#ff7a1a', c2:'#2b1a5e'}, {n:'Baile', ink:'#ffffff', bg:'#0f0f1a', c1:'#b77dff', c2:'#ff3d9a'}]},
  muro:{l:'Grafite', pad:{t:.05, b:.06}, font:'marker', glow:0, upper:false, intro:'pop', trans:'dissolve', v:[
    {n:'Tijolo', ink:'#ffe14a', bg:'#7a3424', c1:'#e0245e'}, {n:'Concreto', ink:'#ff4f8b', bg:'#67696d', c1:'#111111'},
    {n:'Noite', ink:'#3dffb0', bg:'#1d1d22', c1:'#7c3aed'}, {n:'Caiado', ink:'#e0245e', bg:'#e6dfd3', c1:'#1d4ed8'}]},
  carta:{l:'Carta', pad:{l:.06, r:.06, t:.075, b:.075}, font:'type', glow:0, upper:false, intro:'write', trans:'write', v:[
    {n:'Via aérea', ink:'#1d2433', bg:'#fbf7ee', c1:'#d0242b', c2:'#1f4aa8'}, {n:'Antiga', ink:'#3a2a1a', bg:'#efe2c4', c1:'#8a5a2b', c2:'#3e5a3a'},
    {n:'Postal', ink:'#22313a', bg:'#fffdf7', c1:'#e2672b', c2:'#2a7b6f'}, {n:'Noturna', ink:'#ece6d8', bg:'#22252d', c1:'#e2564b', c2:'#5b8def'}]},
  estadio:{l:'Estádio', pad:{l:.05, r:.05, t:.06, b:.06}, font:'cond', glow:0, upper:true, intro:'pop', trans:'zoom', v:[
    {n:'Gramado', ink:'#ffffff', bg:'#2f8a3e'}, {n:'Noturno', ink:'#ffffff', bg:'#1c5a2b', c1:'#fffbe6'},
    {n:'Quadra', ink:'#ffffff', bg:'#2463b4'}, {n:'Saibro', ink:'#ffffff', bg:'#c25a2c'}]},
  praia:{l:'Praia', font:'script', glow:0, upper:false, intro:'pop', trans:'sweep', v:[
    {n:'Meio-dia', ink:'#ffffff', bg:'#5ec8f2', c1:'#5ec8f2', c2:'#1490c4', c3:'#f2d7a0'}, {n:'Entardecer', ink:'#ffffff', bg:'#ff9d6c', c1:'#ff9d6c', c2:'#3a4f9e', c3:'#e8bf8e'},
    {n:'Tropical', ink:'#ffffff', bg:'#6fd8cf', c1:'#6fd8cf', c2:'#0fae9f', c3:'#fbe6b3'}, {n:'Lua', ink:'#fff7e0', bg:'#1d2552', c1:'#1d2552', c2:'#101a3d', c3:'#b9a27c'}]},
  natal:{l:'Natal', pad:{t:.14, b:.08}, font:'xmas', glow:0, upper:false, intro:'pop', trans:'shine', v:[
    {n:'Pinheiro', ink:'#fff4dc', bg:'#0f3b2a', c1:'#ffffff'}, {n:'Noite feliz', ink:'#fff4dc', bg:'#0f1b3d', c1:'#ffffff'},
    {n:'Vermelho', ink:'#fff3df', bg:'#8e1420', c1:'#ffffff'}, {n:'Neve', ink:'#b3202c', bg:'#eef3f7', c1:'#9db4c9'}]},
  crt:{l:'Terminal', font:'mono', glow:45, upper:false, intro:'crt', trans:'crt', v:[
    {n:'Verde', ink:'#47ff7e', bg:'#04150b'}, {n:'Âmbar', ink:'#ffb000', bg:'#160d02'}, {n:'Azul', ink:'#5cc8ff', bg:'#031220'},
    {n:'Rosa', ink:'#ff6fd8', bg:'#18041a'}, {n:'Branco', ink:'#e8f0ff', bg:'#0a0d12'}]},
};
const INKS = ['#141414','#f4f3ef','#ffffff','#ffad2a','#ff3b3b','#ff3f9e','#b77dff','#3fb6ff','#3dff8b','#ffe14a','#1f4fd1'];
const BGS  = ['#f4f3ef','#ffffff','#ffe66d','#ff9fc8','#8fd4ff','#263129','#1d2a3a','#5c1a24','#151517','#070707'];
const ACCENTS = ['#ffad2a','#ff7a3d','#ff5470','#e11d48','#f472b6','#e879f9','#b77dff','#7c6cff','#3f6cff','#3fb6ff','#22d3ee','#2dd4bf','#4ade80','#a3e635','#f4e04d','#c08a5a','#e8e4dc','#94a3b8'];
const PENS = ['ink','#ffffff','#141414','#ff3b3b','#ffad2a','#ffe14a','#47d67e','#3fb6ff','#b77dff'];
const GRADS = [
  {n:'Arco-íris', s:['#ff2a2a','#ff9a00','#ffe600','#2ed651','#2b8cff','#9a3bff']},
  {n:'Clássico', s:['#ff0000','#0033ff']},
  {n:'Fogo', s:['#ffe259','#ff7b00','#d40000']},
  {n:'Oceano', s:['#00f2fe','#4facfe','#2b3cff']},
  {n:'Pôr do sol', s:['#ffd86f','#fc6262','#8e2de2']},
  {n:'Chiclete', s:['#ff6ec4','#7873f5']},
  {n:'Menta', s:['#a8ff78','#2fd9b6']},
  {n:'Ouro', s:['#fff3a8','#f5c242','#b07a0b']},
  {n:'Cromado', s:['#ffffff','#8d98a3','#f2f4f6','#5d6670']},
  {n:'Gelo', s:['#e0f7ff','#7fd3ff','#2a7fff']},
  {n:'Lava', s:['#ff9a00','#ff0066','#6a0038']},
  {n:'Matrix', s:['#c8ffd4','#00ff41','#00752a']},
];
const THEME_ORDER = ['lousa','liso','caderno','postit','jornal','carta','doce','fofo','giz','convite','placa','estadio','cinema','poster','gibi','junina','carnaval','praia','natal','muro','neon','retro','glitter','aurora','fliperama','led','crt'];
const TRANS = [['auto','Do tema'],['spin','Cartão'],['chalk','Giz'],['write','Escrita'],['stick','Colar'],['jelly','Gelatina'],['pow','Explosão'],['heart','Coração'],['shine','Brilho'],['raster','Linhas'],['sweep','Varredura'],['iris','Íris'],['curtain','Cortina'],['flip','Virar'],['zoom','Zoom'],['glitch','Glitch'],['crt','Tubo de TV'],['flicker','Acender'],['dissolve','Dissolver'],['pixel','Pixelar'],['none','Nenhuma']];
const ANIMS = [['none','Nenhuma'],['pulse','Pulsar'],['flicker','Piscar'],['float','Flutuar'],['rainbow','Arco-íris'],['roll','Rolar']];

/* ================= estado ================= */
const uid = () => Math.random().toString(36).slice(2, 9);
function newProfile(name, accent){
  return {id:uid(), name, accent, icon:null, theme:'lousa', variant:0, font:null, ink:null, bg:null, glow:null, anim:null, upper:null,
    outline:false, shadow:false, texture:true, gradOn:false, grad:{stops:GRADS[0].s.slice(), dir:'h', anim:false, preset:0, speed:3},
    rollSpeed:5, rollSize:88, rollTight:false, trans:'auto', sound:'auto', align:'center', showName:true, ledDensity:'med', ledShape:'round', text:'', strokes:[], ref:null};
}
const defUI = () => ({tool:'pen', color:'ink', sizes:{pen:8, brush:18, marker:26, erase:34, del:0, spray:36, fill:0, line:8, rect:8, ellipse:8}, dp:null, dpMin:false});
function load(){
  try{
    const j = JSON.parse(localStorage.getItem(KEY));
    if (j && Array.isArray(j.profiles) && j.profiles.length){
      j.g = Object.assign({rvlFx:'own', portraitWrite:true, rvl:'count', tRim:true, tBig:true, rotate:true, rotDir:'left', intro:true, editMsg:true, mute:false, vol:.7, autoShow:false, cover:false, showScore:false, roundClear:true, timerDur:60, autoAll:true, revMode:'together', lobby:true, undoReady:true, tPill:true, rotAuto:true, tEnd:'reveal', lockW:'all', balF:2}, j.g || {});
      j.ui = Object.assign(defUI(), j.ui || {}); j.ui.sizes = Object.assign(defUI().sizes, j.ui.sizes || {});
      j.profiles.forEach(p => { const d = newProfile(p.name, p.accent); for (const k in d) if (!(k in p)) p[k] = d[k]; if (!THEMES[p.theme]) p.theme = 'lousa'; });
      return j;
    }
  }catch(e){}
  const p = newProfile('Jogador 1', ACCENTS[0]);
  try{ const o = JSON.parse(localStorage.getItem('lousa.v1')); const op = o && o.profiles && o.profiles[0]; if (op){ p.name = op.name || p.name; p.accent = op.accent || p.accent; } }catch(e){}
  return {v:2, active:p.id, profiles:[p], g:{rotate:true, rotDir:'left', intro:true, editMsg:true, mute:false, vol:.7, autoShow:false, cover:false, showScore:false, roundClear:true, timerDur:60, autoAll:true, rotAuto:true, tEnd:'reveal', lockW:'all', balF:2}, ui:defUI()};
}
let S = load();
let saveT = 0;
function save(){ clearTimeout(saveT); saveT = setTimeout(() => { try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} }, 250); }
const P = () => S.profiles.find(p => p.id === S.active) || S.profiles[0];
const T = () => THEMES[P().theme];
const V = () => { const t = T(); return t.v[P().variant] || t.v[0]; };
const Eo = (p, k) => { if (p[k] != null) return p[k]; const t = THEMES[p.theme] || THEMES.lousa, v = t.v[p.variant] || t.v[0]; if (v[k] != null) return v[k]; return t[k]; };
const E = k => Eo(P(), k);
const isLed = () => T().r === 'led';
const isMx = () => /^matrix/.test(E('font'));

let mode = 'text', presenting = false, editing = false, presentAt = 0;
const hist = {};
const H = () => ((hist[P().id] || (hist[P().id] = {u:[], r:[]})));

/* ================= cores ================= */
function hex2rgb(h){ h = String(h).replace('#',''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function rgb2hex(r,g,b){ return '#' + [r,g,b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2,'0')).join(''); }
function mix(a,b,t){ const A = hex2rgb(a), B = hex2rgb(b); return rgb2hex(A[0]+(B[0]-A[0])*t, A[1]+(B[1]-A[1])*t, A[2]+(B[2]-A[2])*t); }
function rgba(h,a){ const [r,g,b] = hex2rgb(h); return `rgba(${r},${g},${b},${a})`; }
function lum(h){ const c = hex2rgb(h).map(v => { v /= 255; return v <= .03928 ? v/12.92 : ((v+.055)/1.055) ** 2.4; }); return .2126*c[0] + .7152*c[1] + .0722*c[2]; }
const penColor = c => c === 'ink' ? inkColor() : c;
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };

/* ================= aparência da interface: claro/escuro e painéis em tela grande ================= */
const SCHEME_MQ = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
const darkUI = () => /^#telao/i.test(location.hash) || S.g.scheme === 'dark' || (S.g.scheme !== 'light' && !!(SCHEME_MQ && SCHEME_MQ.matches));
/* a cor do jogador como texto: escurece (ou clareia) só o necessário para ler bem sobre o painel */
function accText(c, dark){ const bg = dark ? '#1c1c20' : '#ffffff', to = dark ? '#ffffff' : '#000000'; let t = 0, o = c; while (contrast(o, bg) < 4 && t < 1){ t += .08; o = mix(c, to, t); } return o; }
function applyScheme(){
  const d = darkUI(), r = document.documentElement;
  r.dataset.scheme = d ? 'dark' : 'light';
  document.body.dataset.panes = S.g.panes === 'center' ? 'center' : 'side';
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = d ? '#111114' : '#f2f0eb';
  const ac = /^#[0-9a-f]{6}$/i.test(P().accent || '') ? P().accent : '#ffad2a';
  r.style.setProperty('--acc-tx', accText(ac, d));
  document.body.classList.toggle('fxlite', fxLite());
}
/* ---------- efeitos leves (adaptativo) ----------
   Aparelhos que não dão conta (Firefox sem placa de vídeo, celular antigo, modo economia) engasgam com as animações
   contínuas do fundo e com o desfoque do vidro. O app mede a fluidez de verdade, neste aparelho, e se estiver lenta
   congela o fundo animado (fica a imagem parada) e troca o vidro desfocado por uma cor sólida. A escolha manual
   (Ajustes › Aparência › Efeitos) sempre vence. */
const FX_KEY = 'lousa.fxslow';
const fxSlowDev = () => { try{ const t = +localStorage.getItem(FX_KEY) || 0; return t > Date.now() - 7 * 864e5; }catch(_){ return false; } };
function fxLite(){ const m = S.g.fx; return m === 'lite' || (m !== 'full' && fxSlowDev()); }
let fxProbing = false;
// mede ~1,6 s de quadros; só conta se a aba está visível. Lento = média acima de 34 ms ou 1/4 dos quadros acima de 50 ms
function fxProbe(){
  if (fxProbing || S.g.fx === 'lite' || S.g.fx === 'full' || fxSlowDev() || document.hidden) return;
  fxProbing = true;
  const d = []; let last = 0, t0 = 0;
  const f = t => {
    if (document.hidden){ fxProbing = false; return; }
    if (last) d.push(t - last); else t0 = t;
    last = t;
    if (t - t0 < 1600) return requestAnimationFrame(f);
    fxProbing = false;
    if (d.length < 8) return;
    d.shift(); // o primeiro quadro costuma carregar a mudança que disparou a medição
    const avg = d.reduce((a, b) => a + b, 0) / d.length, slow = d.filter(x => x > 50).length / d.length;
    if (avg > 34 || slow > .25){ try{ localStorage.setItem(FX_KEY, String(Date.now())); }catch(_){} applyScheme(); if (win === 'settings') syncSheet(); }
  };
  requestAnimationFrame(f);
}
setTimeout(fxProbe, 2500); // também mede logo depois de abrir, com o quadro parado
if (SCHEME_MQ){ const f = () => { if (S.g.scheme !== 'light' && S.g.scheme !== 'dark') applyScheme(); }; if (SCHEME_MQ.addEventListener) SCHEME_MQ.addEventListener('change', f); else if (SCHEME_MQ.addListener) SCHEME_MQ.addListener(f); }

/* aparência do texto por tema */
function textLook(tk, ink, g, o){
  o = o || {};
  const L = {color:ink, sh:[], stroke:'', bgImage:'', filter:'', caret:ink};
  const glow = g > 0 ? `0 0 ${(.06 + .34*g).toFixed(3)}em ${rgba(ink, (.25 + .55*g).toFixed(2))}` : '';
  switch(tk){
    case 'neon':
      if (g > 0){ L.color = mix(ink, '#ffffff', .18 + .5*g);
        L.sh.push('0 0 .012em #fff', `0 0 .045em ${ink}`, `0 0 .11em ${ink}`, `0 0 ${(.08+.28*g).toFixed(3)}em ${rgba(ink,.95)}`, `0 0 ${(.2+.6*g).toFixed(3)}em ${rgba(ink,.6)}`); }
      break;
    case 'crt': case 'led': if (g > 0) L.sh.push(`0 0 .02em ${rgba(ink,.9)}`, glow); break;
    case 'giz': L.sh.push(`0 0 .03em ${rgba(ink,.35)}`); if (glow) L.sh.push(glow); L.filter = 'url(#chalk)'; break;
    case 'poster': L.sh.push(`.05em .05em 0 ${lum(ink) > .5 ? 'rgba(0,0,0,.32)' : 'rgba(0,0,0,.14)'}`); if (glow) L.sh.push(glow); break;
    case 'gibi': {
      const d = .036;
      for (const [x,y] of [[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]]) L.sh.push(`${(x*d).toFixed(3)}em ${(y*d).toFixed(3)}em 0 #111`);
      L.sh.push('.06em .08em 0 #111'); if (glow) L.sh.push(glow); break;
    }
    case 'retro':
      if (o.gs && g > 0) L.sh.push(`0 0 ${(.03 + .12*g).toFixed(3)}em ${rgba(o.gs.stops[Math.floor(o.gs.stops.length/2)],.9)}`);
      else if (glow) L.sh.push(glow);
      break;
    case 'aurora': L.sh.push('0 .03em .18em rgba(0,0,0,.28)'); if (glow) L.sh.push(glow); break;
    case 'jornal': L.sh.push(`0 0 .012em ${rgba(ink, .55)}`); if (glow) L.sh.push(glow); break;
    case 'carta': L.sh.push(`0 0 .015em ${rgba(ink, .6)}`, `.01em .012em 0 ${rgba(ink, .18)}`); if (glow) L.sh.push(glow); break;
    case 'estadio': L.sh.push('0 .035em 0 rgba(0,0,0,.28)', '0 .06em .22em rgba(0,0,0,.25)'); if (glow) L.sh.push(glow); break;
    case 'praia': L.sh.push('0 .03em .02em rgba(0,0,0,.18)', '0 .05em .3em rgba(0,0,0,.22)'); if (glow) L.sh.push(glow); break;
    case 'natal': L.sh.push(lum(ink) > .5 ? '0 .03em 0 rgba(0,0,0,.35)' : '0 .025em 0 rgba(0,0,0,.12)', lum(ink) > .5 ? '0 0 .3em rgba(255,210,120,.35)' : '0 0 .2em rgba(255,255,255,.6)'); if (glow) L.sh.push(glow); break;
    case 'placa': L.sh.push('0 .02em .03em rgba(0,0,0,.18)'); if (glow) L.sh.push(glow); break;
    case 'cinema': L.sh.push('0 .015em 0 rgba(0,0,0,.18)'); if (glow) L.sh.push(glow); break;
    case 'junina': L.sh.push(`.035em .045em 0 ${lum(ink) > .5 ? 'rgba(0,0,0,.35)' : 'rgba(0,0,0,.13)'}`); if (glow) L.sh.push(glow); break;
    case 'carnaval': { const v = o.v || {}; L.sh.push(`.04em .04em 0 ${v.c1 || '#ff3d9a'}`, `.08em .08em 0 ${v.c2 || '#22d3ee'}`); if (glow) L.sh.push(glow); break; }
    case 'muro': { const v = o.v || {}, c = v.c1 || '#111', d = .03;
      for (const [x, y] of [[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]]) L.sh.push(`${(x*d).toFixed(3)}em ${(y*d).toFixed(3)}em 0 ${c}`);
      L.sh.push(`.05em .07em 0 rgba(0,0,0,.35)`, `0 0 .16em ${rgba(ink, .35)}`); break; }
    case 'lousa': case 'caderno': case 'postit': L.sh.push('0 .01em .015em rgba(0,0,0,.12)'); if (glow) L.sh.push(glow); break;
    default: if (glow) L.sh.push(glow);
  }
  if (o.shadow) L.sh.push(`.06em .07em 0 ${lum(o.bg || '#000000') > .45 ? 'rgba(0,0,0,.26)' : 'rgba(0,0,0,.65)'}`);
  if (o.outline){
    // contorno de verdade: a letra é engordada e o miolo é recortado, então não aparecem as linhas internas da fonte
    if (tk === 'gibi') L.sh = ['.06em .08em 0 #111'];
    if (o.gs){ L.color = 'transparent'; L.bgImage = gradCSS(o.gs); L.anim = o.gs.anim ? `goAnim ${o.gs.speed || 3}s linear infinite` : ''; L.caret = o.gs.stops[0]; }
    L.filter = [L.filter, `url(#${o.mini ? 'outlm' : 'outl'})`, ...L.sh.map(x => `drop-shadow(${x})`)].filter(Boolean).join(' ');
    L.sh = [];
  } else if (o.gs){
    // gradiente: o preenchimento vem do fundo recortado no texto; as sombras viram drop-shadow para não cobrir o gradiente
    const gs = o.gs;
    L.color = 'transparent'; L.caret = gs.stops[0];
    L.bgImage = gradCSS(gs);
    L.bgSize = '';
    L.anim = gs.anim ? `goAnim ${gs.speed || 3}s linear infinite` : '';
    L.filter = [L.filter, ...L.sh.map(s => `drop-shadow(${s})`)].filter(Boolean).join(' ');
    L.sh = [];
  }
  return L;
}
const GDIR = {h:'90deg', v:'180deg', d:'135deg'};
function gradCSS(gs){
  const ang = GDIR[gs.dir] || '90deg';
  if (!gs.anim) return `linear-gradient(${ang}, ${gs.stops.join(', ')})`;
  // gradiente periódico deslocado por uma propriedade registrada: o laço não tem emenda
  const s = [...gs.stops, gs.stops[0]], n = s.length - 1;
  return `repeating-linear-gradient(${ang}, ${s.map((c, i) => `${c} calc(var(--go) + ${(i / n * 100).toFixed(3)}%)`).join(', ')})`;
}
function gradSpecOf(p){
  const t = THEMES[p.theme] || THEMES.lousa, v = t.v[p.variant] || t.v[0];
  if (p.gradOn && p.grad && p.grad.stops && p.grad.stops.length > 1) return p.grad;
  if (typeof t.grad === 'function' && p.ink == null) return t.grad(v);
  return null;
}
const gradSpec = () => gradSpecOf(P());
let INK_OVR = null;
const inkOf = p => { const g = gradSpecOf(p); return g ? g.stops[0] : Eo(p, 'ink'); };
const inkColor = () => INK_OVR || inkOf(P());
function currentLook(){
  const p = P();
  return textLook(p.theme, E('ink'), E('glow')/100, {gs:gradSpec(), outline:p.outline, shadow:p.shadow, bg:E('bg'), v:V()});
}
function applyLook(el, L){
  el.style.color = L.color;
  el.style.textShadow = L.sh.length ? L.sh.join(', ') : 'none';
  el.style.webkitTextStroke = L.stroke || '';
  el.style.backgroundImage = L.bgImage || 'none';
  el.style.backgroundSize = L.bgSize || '';
  el.style.animation = L.anim || '';
  el.style.filter = L.filter || '';
  el.style.caretColor = L.caret;
}

/* ================= elementos ================= */
const app = $('#app'), board = $('#board'), layer = $('#layer'), fx = $('#fx');
const txtBox = $('#txtBox'), txt = $('#txt'), tickBox = $('#tickBox'), tick = $('#tick');
const empty = $('#empty'), nameTag = $('#nameTag');
const ledWrap = $('#ledWrap'), ledBase = $('#ledBase'), ledGlow = $('#ledGlow'), ledLit = $('#ledLit'), drawCv = $('#drawCv');
const dctx = drawCv.getContext('2d');
const lb = ledBase.getContext('2d'), lg = ledGlow.getContext('2d'), ll = ledLit.getContext('2d');
const lowT = document.createElement('canvas'), lowD = document.createElement('canvas');
const ltx = lowT.getContext('2d', {willReadFrequently:true}), ldx = lowD.getContext('2d');
txt.contentEditable = 'plaintext-only';
if (txt.contentEditable !== 'plaintext-only') txt.contentEditable = 'true';
const ceMode = txt.contentEditable;
txt.contentEditable = 'false';
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function clearSelection(){ try{ const s = window.getSelection(); s && s.removeAllRanges(); }catch(_){} }
['selectstart','dblclick'].forEach(ev => document.addEventListener(ev, e => { if (presenting){ e.preventDefault(); clearSelection(); } }, true));
$('#themeBtn').innerHTML = svg(UI.palette, 1.8) + '<span class="tl">Tema</span>';
$('#gameBtn').innerHTML = svg('<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><circle cx="8.5" cy="8.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.2" fill="currentColor"/>', 1.8) + '<span class="tl">Jogos</span>';
$('#settingsBtn').innerHTML = svg(UI.sliders, 1.8) + '<span>Ajustes</span>';
$('#moreBtn').innerHTML = svg('<circle cx="5.5" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="18.5" cy="12" r="1.4" fill="currentColor"/>', 1.6);
const moreMenu = $('#moreMenu');
// abrir e fechar animados (antes ele sumia de uma vez ao fechar)
let moreT = 0;
function toggleMore(on){
  const show = nz(on, moreMenu.hidden || moreMenu.classList.contains('out'));
  clearTimeout(moreT);
  $('#moreBtn').classList.toggle('on', show);
  if (show){ moreMenu.classList.remove('out'); moreMenu.hidden = false; renderSchemeRow(); return; }
  if (moreMenu.hidden) return;
  moreMenu.classList.add('out');
  moreT = setTimeout(() => { moreMenu.hidden = true; moreMenu.classList.remove('out'); }, document.body.classList.contains('fxlite') ? 0 : 170);
}
/* cores da interface direto no menu: automático, claro ou escuro */
const SCHEME_IC = {auto:'<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>', light:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>', dark:'<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>'};
function renderSchemeRow(){
  const cur = S.g.scheme === 'light' || S.g.scheme === 'dark' ? S.g.scheme : 'auto';
  const row = $('#schemeRow'), old = row.querySelectorAll('[data-v]');
  if (old.length){ old.forEach(b => b.setAttribute('aria-pressed', b.dataset.v === cur)); return; } // só move a pílula
  setHTML(row, `<span class="ms-lb">Cores</span><div class="seg" data-seg="mscheme">${[['auto','Auto'],['light','Claro'],['dark','Escuro']].map(([v, l]) => `<button class="press" data-v="${v}" ${pressed(v === cur)} aria-label="Cores: ${l}">${svg(SCHEME_IC[v], 1.8)}<span>${l}</span></button>`).join('')}</div>`);
}
$('#schemeRow').addEventListener('click', e => {
  const b = e.target.closest('[data-v]'); if (!b) return;
  S.g.scheme = b.dataset.v; save(); applyTheme(); renderSchemeRow();
  if (win === 'settings') syncSheet();
});
$('#moreBtn').addEventListener('click', e => { e.stopPropagation(); toggleMore(); });
moreMenu.addEventListener('click', e => { if (e.target.closest('.mi') && e.target.closest('.mi').id !== 'muteBtn' && e.target.closest('.mi').id !== 'secretBtn') toggleMore(false); });
document.addEventListener('pointerdown', e => { if (!moreMenu.hidden && !e.target.closest('#moreMenu,#moreBtn')) toggleMore(false); }, true);


/* ================= tema ================= */
let lastPid = null;
function iconHTML(p){ return p.icon && ICONS[p.icon] ? svg(ICONS[p.icon], 2) : '<i class="dot"></i>'; }
function applyTheme(anim){
  const p = P(), t = T(), v = V();
  board.dataset.theme = p.theme;
  board.classList.toggle('flat', !p.texture);
  board.classList.toggle('nomargin', p.theme === 'caderno' && !!p.noMargin);
  const ink = E('ink'), bg = E('bg');
  board.style.setProperty('--ink', ink);
  board.style.setProperty('--bg', bg);
  for (const k of ['c1','c2','c3']) board.style.setProperty('--' + k, v[k] || ink);
  board.style.setProperty('--hl', lum(bg) > .4 ? '.55' : '.035');
  document.body.style.setProperty('--bg', bg);
  for (const el of [app, document.documentElement]){
    el.style.setProperty('--accent', p.accent);
    el.style.setProperty('--on-accent', lum(p.accent) > .45 ? '#141414' : '#ffffff');
  }
  board.style.setProperty('--accent', p.accent);
  applyScheme();
  $('#playerName').textContent = p.name || 'Jogador';
  $('#playerIcon').innerHTML = iconHTML(p);
  $('#nameText').textContent = p.name || 'Jogador';
  $('#nameIcon').innerHTML = iconHTML(p);
  nameTag.hidden = !p.showName;
  if (typeof renderScoreTag === 'function') renderScoreTag();
  if (lastPid !== p.id){ replay(nameTag, 'pop'); lastPid = p.id; }
  drawCv.style.opacity = isLed() ? '0' : '1';
  fx.className = 'fx';
  const a = E('anim');
  if (a && a !== 'none' && a !== 'roll') fx.classList.add('anim-' + a);
  if (anim){ layer.classList.remove('swap'); void layer.offsetWidth; layer.classList.add('swap'); }
  const f = FONTS[E('font')];
  if (document.fonts && document.fonts.load) document.fonts.load(`${f.w} 40px ${f.f}`).then(render, () => {});
  renderPanel();
  render();
}

/* ================= medidas ================= */
let bw = 0, bh = 0, dpr = 1;
let comp = null;   // {w,h}: na apresentação, desenho + texto mantêm a composição feita na edição
function sizeCanvases(){
  const w = comp ? comp.w : board.clientWidth, h = comp ? comp.h : board.clientHeight, d = Math.min(window.devicePixelRatio || 1, 2.5);
  if (w === bw && h === bh && d === dpr) return;
  bw = w; bh = h; dpr = d;
  for (const c of [drawCv, ledBase, ledLit]){ c.width = Math.max(1, Math.round(w*d)); c.height = Math.max(1, Math.round(h*d)); }
  ledGlow.width = Math.max(1, Math.round(w*d/2)); ledGlow.height = Math.max(1, Math.round(h*d/2));
}
let timerLine = false; // a linha do tempo abaixo do nome ocupa espaço no quadro enquanto aparece
function frame(phys){
  const W = phys ? board.clientWidth : bw, Hh = phys ? board.clientHeight : bh;
  const pres = presenting && (phys || !comp);
  const m = Math.min(W, Hh), p = P();
  const side = m * (pres ? .085 : .07);
  const ns = Math.max(11, Math.min(pres ? 26 : 19, m * (pres ? .042 : .035)));
  const nameSpace = (p.showName ? ns * 2.4 : 0) + (timerLine ? ns * (p.showName ? 1.5 : 2.4) : 0);
  // temas com moldura, margem ou faixa reservam esse espaço (nome, texto e cronômetro ficam por dentro)
  const tp = (THEMES[p.theme] || {}).pad || {};
  const L0 = W*(p.theme === 'caderno' && p.noMargin ? 0 : tp.l || 0), R0 = W*(tp.r || 0), T0 = Hh*(tp.t || 0), B0 = Hh*(tp.b || 0);
  const nameTop = T0 + Math.max(10, side*.55);
  const x = L0 + side, y = T0 + side + nameSpace;
  return {ns, nameTop, x, y, w: Math.max(10, W - x - R0 - side), h: Math.max(10, Hh - y - B0 - side - nameSpace*.4), right: R0};
}

/* ================= texto exibido ================= */
// lousa vazia: um convite apagadinho (não parece resposta de ninguém); nos ajustes de tema, a prévia opaca
const SAMPLE = 'Exemplo', SAMPLE_MX = 'Exemplo', SAMPLE_IDLE = 'Escreva aqui';
const inThemeSheet = () => document.body.classList.contains('settings') && /^(theme|settings)$/.test(document.body.dataset.win || '');
/* reinicia a animação de uma classe sem forçar layout (sem o truque do offsetWidth) */
function replay(el, cls){ el.classList.remove(cls); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add(cls))); }
// nos ajustes de tema o exemplo aparece também no modo desenho (se o quadro ainda não tem traços), para ver a letra do tema
function shownText(){ const p = P(); if (p.text.trim()) return p.text; return (!editing && !presenting && (mode === 'text' || (inThemeSheet() && !p.strokes.length))) ? (!inThemeSheet() ? SAMPLE_IDLE : isLed() && isMx() ? SAMPLE_MX : SAMPLE) : ''; }
const isSample = () => !P().text.trim() && !!shownText();

/* ================= render geral ================= */
function render(){
  if (typeof checkTurn === 'function') checkTurn();
  sizeCanvases();
  if (!bw || !bh) return;
  const p = P(), fr = frame(), pf = comp ? frame(true) : fr;
  nameTag.style.fontSize = pf.ns + 'px';
  nameTag.style.top = pf.nameTop + 'px';
  placeTimer(pf);
  renderDraw();
  stopTicker();
  const sample = isSample();
  // na primeira pintura o convite já nasce apagadinho (sem esmaecer a partir do opaco)
  if (!render.done){ render.done = true; board.classList.add('boot'); requestAnimationFrame(() => requestAnimationFrame(() => board.classList.remove('boot'))); }
  board.classList.toggle('ghost', sample && !inThemeSheet());
  const roll = E('anim') === 'roll' && !editing && !!shownText().trim();
  // no LED, digitar continua mostrando os pontinhos: o texto real fica invisível, só com o cursor
  const ledMode = isLed();
  ledWrap.hidden = !isLed();
  board.classList.toggle('ledit', isLed() && editing);
  ledBase.style.display = p.texture ? '' : 'none';
  tickBox.hidden = !(roll && !ledMode);
  tickBox.style.opacity = '1';
  // a caixa de texto continua no lugar (para tocar e editar), mas invisível quando outro modo desenha
  txtBox.classList.toggle('off', (ledMode && !editing) || roll);
  renderDom(fr);
  if (roll && !ledMode) renderTicker(fr);
  if (ledMode) renderLED(fr);
  const has = p.text.trim() || p.strokes.length;
  empty.hidden = presenting || editing || (!!has && !sample) || (mode === 'draw' && !!has) || document.body.classList.contains('settings');
  empty.classList.toggle('below', sample);
  const etx = mode === 'draw' ? 'Desenhe com o dedo' : 'Toque para escrever · dois toques mostram para a turma';
  if (empty.textContent !== etx) empty.innerHTML = `<span>${etx}</span>`;
  placePanel();
  updateTools();
}

/* ---------- texto (DOM) ---------- */
let tickAnim = null, tickRaf = 0;
function stopTicker(){ if (tickAnim){ tickAnim.cancel(); tickAnim = null; } if (tickRaf){ cancelAnimationFrame(tickRaf); tickRaf = 0; } }
function styleText(el, f){
  Object.assign(el.style, {fontFamily:f.f, fontWeight:f.w, lineHeight:f.lh, textTransform:E('upper') ? 'uppercase' : 'none'});
  applyLook(el, currentLook());
}
function renderDom(fr){
  const p = P();
  const f = FONTS[E('font')];
  styleText(txt, f);
  const st = shownText(), sample = isSample();
  txt.style.textAlign = p.align;
  Object.assign(txtBox.style, {left:fr.x+'px', top:fr.y+'px', width:fr.w+'px', height:fr.h+'px'});
  if (!editing && txt.innerText !== st) txt.textContent = st;
  txt.style.width = fr.w + 'px';
  if (!st.trim() && !txt.textContent){ txt.style.fontSize = Math.min(fr.h * .3, fr.w * .25) + 'px'; return; }
  const ov = f.ov || 0;
  // fontes com floreios: a caixa encolhe na proporção do tamanho, para os floreios não passarem da margem
  const fits = s => { const w = Math.max(10, fr.w - s*ov*2); txt.style.width = w + 'px'; txt.style.fontSize = s + 'px'; return txt.scrollWidth <= w + .5 && txt.offsetHeight <= fr.h + .5; };
  let lo = 6, hi = fr.h / f.lh;
  if (fits(hi)) lo = hi;
  else for (let i = 0; i < 16 && hi - lo > .4; i++){ const mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; }
  txt.style.fontSize = lo + 'px';
  txt.style.width = Math.max(10, fr.w - lo*ov*2) + 'px';
  setOutline(lo);
  alignRuling(f, lo);
}
/* caderno: a pauta acompanha o texto. O espaçamento é uma fração da altura da linha e uma das pautas cai
   exatamente na linha de base, então as letras "sentam" na linha em vez de flutuar entre duas */
function alignRuling(f, fs){
  const bg = board.querySelector('.bgfx');
  if (P().theme !== 'caderno' || !bg || !txt.textContent.trim()){ board.style.removeProperty('--rp'); board.style.removeProperty('--ro'); return; }
  const br = bg.getBoundingClientRect(), tr = txt.getBoundingClientRect();
  if (!br.height || !tr.height) return;
  const sc = bg.offsetHeight / br.height, k = txt.offsetHeight ? tr.height / txt.offsetHeight * sc : sc;
  const L = fs * f.lh * k, gm = glyphMetrics(f), a = gm.fA * fs / 100 * k, d = gm.fD * fs / 100 * k;
  const base = (tr.top - br.top) * sc + (L - (a + d)) / 2 + a;
  const n = Math.max(1, Math.round(L / ({wide:48, fine:24}[P().ruling] || 34))), rp = L / n;
  board.style.setProperty('--rp', rp.toFixed(2) + 'px');
  board.style.setProperty('--ro', (((base + 1) % rp + rp) % rp).toFixed(2) + 'px');
}
const outlMorph = document.querySelector('#outl feMorphology');
function setOutline(fs){ if (outlMorph) outlMorph.setAttribute('radius', Math.max(1, fs * .032).toFixed(2)); }
/* letreiro: mede a altura real das letras para que "tamanho" seja a fração da altura ocupada pelos caracteres */
const mctx = document.createElement('canvas').getContext('2d');
function glyphMetrics(f, text){
  mctx.font = `${f.w} 100px ${f.f}`;
  const m = mctx.measureText(text || 'H');
  const aA = m.actualBoundingBoxAscent || 72, aD = m.actualBoundingBoxDescent || 0;
  const fA = m.fontBoundingBoxAscent || 90, fD = m.fontBoundingBoxDescent || 25;
  return {aA, aD, fA, fD, gh: Math.max(10, aA + aD)};
}
// faixa do letreiro: com o quadro em pé, a altura fica limitada a meia largura (senão cabe uma letra por vez)
function rollBox(fr){
  const y = P().rollTight ? 0 : fr.y, H = P().rollTight ? bh : fr.h, W = P().rollTight ? bw : fr.w, h = Math.min(H, W * .5);
  return {y: y + (H - h) / 2, h};
}
const rollPxPerSec = size => size * (.35 + .3 * P().rollSpeed);
function rollLine(raw, sample){ if (raw == null){ raw = shownText(); sample = isSample(); } const t = raw.trim().replace(/\s*\n\s*/g, '   ·   '); return E('upper') ? t.toUpperCase() : t; }
function renderTicker(fr){
  const p = P(), f = FONTS[E('font')], rb = rollBox(fr);
  styleText(tick, f);
  tick.style.lineHeight = '1';
  // a caixa cobre o quadro todo (o brilho das letras não é cortado numa faixa); as letras vão para o centro da faixa
  Object.assign(tickBox.style, {left:'0px', top:'0px', width:bw+'px', height:bh+'px'});
  const line = rollLine();
  tick.textContent = line;
  const gm = glyphMetrics(f, line);
  const size = rb.h * (p.rollSize/100) * 100 / gm.gh;
  tick.style.fontSize = size + 'px';
  setOutline(size);
  // centraliza as letras (e não a caixa da linha) na altura disponível
  const k = size/100, half = (size - (gm.fA + gm.fD)*k)/2;
  const dy = size/2 - (half + gm.fA*k - (gm.aA - gm.aD)*k/2) + (rb.y + rb.h/2 - bh/2);
  const tw = tick.scrollWidth, dist = bw + tw;
  tickAnim = tick.animate([{transform:`translate(${bw}px, ${dy}px)`},{transform:`translate(${-tw}px, ${dy}px)`}], {duration: dist/rollPxPerSec(size)*1000, iterations: Infinity});
}

/* edição direta no quadro */
const readText = () => txt.innerText.replace(/ /g, ' ');
txt.addEventListener('focus', () => { editing = true; document.body.classList.add('editing'); render(); });
txt.addEventListener('blur', () => {
  editing = false;
  document.body.classList.remove('editing');
  txt.contentEditable = 'false';
  const t = readText().replace(/\n+$/,'');
  P().text = t; txt.textContent = t; save(); render();
});
txt.addEventListener('input', e => { P().text = readText(); save(); render(); myStatus((e.inputType || '').startsWith('delete') ? 'erasing' : 'typing', 3000); myContentChanged(); const it = e.inputType || ''; sfx(it.startsWith('delete') ? 'del' : it === 'insertParagraph' || it === 'insertLineBreak' ? 'enter' : 'key'); });
txt.addEventListener('paste', e => {
  if (txt.contentEditable === 'plaintext-only') return;
  e.preventDefault(); const t = (e.clipboardData || window.clipboardData).getData('text'); document.execCommand('insertText', false, t);
});
txt.addEventListener('keydown', e => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)){ e.preventDefault(); wantShow(); }
  if (e.key === 'Escape') txt.blur();
});
function caretAt(x, y){
  if (x == null) return null;
  try{
    if (document.caretRangeFromPoint) return document.caretRangeFromPoint(x, y);
    if (document.caretPositionFromPoint){ const c = document.caretPositionFromPoint(x, y); if (!c) return null; const r = document.createRange(); r.setStart(c.offsetNode, c.offset); return r; }
  }catch(_){}
  return null;
}
function startEditing(x, y){
  if (presenting || mode !== 'text') return;
  if (lockMode){ lockedMsg(); return; }
  if (readyLocked()){ readyMsg(); return; }
  const hasText = !!P().text.trim();
  let r = hasText ? caretAt(x, y) : null;
  if (!hasText) txt.textContent = '';
  txt.contentEditable = ceMode;
  txt.focus({preventScroll:true});
  if (!r || !txt.contains(r.startContainer)){ r = document.createRange(); r.selectNodeContents(txt); r.collapse(false); }
  const s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
}

/* ---------- desenho ---------- */
function mapping(){
  const p = P();
  if (!p.ref) return {s:1, ox:0, oy:0};
  if (presenting && !p.text.trim()){
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const st of p.strokes){ if (st.t === 'erase') continue; const r = st.s/2; for (const q of st.p){ if (q[0]-r < x0) x0 = q[0]-r; if (q[1]-r < y0) y0 = q[1]-r; if (q[0]+r > x1) x1 = q[0]+r; if (q[1]+r > y1) y1 = q[1]+r; } }
    if (isFinite(x0)){
      const fr = frame(), w = Math.max(1, x1-x0), h = Math.max(1, y1-y0);
      const s = Math.min(fr.w / w, fr.h / h, 2.6);
      return {s, ox: fr.x + (fr.w - w*s)/2 - x0*s, oy: fr.y + (fr.h - h*s)/2 - y0*s};
    }
  }
  const s = Math.min(bw / p.ref.w, bh / p.ref.h);
  return {s, ox:(bw - p.ref.w*s)/2, oy:(bh - p.ref.h*s)/2};
}
function strokePath(ctx, pts){
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  if (pts.length === 2){ ctx.lineTo(pts[1][0], pts[1][1]); return; }
  for (let i = 1; i < pts.length - 1; i++){
    const mx = (pts[i][0] + pts[i+1][0]) / 2, my = (pts[i][1] + pts[i+1][1]) / 2;
    ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
  }
  const l = pts[pts.length-1]; ctx.lineTo(l[0], l[1]);
}
function brushFill(ctx, st, minW){
  const pts = st.p, n = pts.length;
  if (n < 3){ const r = Math.max(st.s*.32, minW/2); ctx.beginPath(); ctx.arc(pts[0][0], pts[0][1], r, 0, Math.PI*2); ctx.fill(); return; }
  const d = [0];
  for (let i = 1; i < n; i++) d[i] = d[i-1] + Math.hypot(pts[i][0]-pts[i-1][0], pts[i][1]-pts[i-1][1]);
  const D = d[n-1], Tt = Math.max(1, Math.min(st.s * 3.2, D * .4));
  const hw = [], L = [], R = [];
  for (let i = 0; i < n; i++){
    const tp = Math.min(1, d[i]/Tt, (D - d[i])/Tt);
    const w = Math.max(minW, st.s * (pts[i][2] || 1) * (.12 + .88 * Math.sin(tp * Math.PI / 2)));
    hw[i] = w/2;
    const a = pts[Math.max(0, i-1)], b = pts[Math.min(n-1, i+1)];
    let nx = -(b[1]-a[1]), ny = b[0]-a[0]; const len = Math.hypot(nx, ny) || 1; nx /= len; ny /= len;
    L[i] = [pts[i][0] + nx*hw[i], pts[i][1] + ny*hw[i]];
    R[i] = [pts[i][0] - nx*hw[i], pts[i][1] - ny*hw[i]];
  }
  ctx.beginPath();
  ctx.moveTo(L[0][0], L[0][1]);
  for (let i = 1; i < n - 1; i++) ctx.quadraticCurveTo(L[i][0], L[i][1], (L[i][0]+L[i+1][0])/2, (L[i][1]+L[i+1][1])/2);
  ctx.lineTo(L[n-1][0], L[n-1][1]);
  ctx.lineTo(R[n-1][0], R[n-1][1]);
  for (let i = n - 2; i > 0; i--) ctx.quadraticCurveTo(R[i][0], R[i][1], (R[i][0]+R[i-1][0])/2, (R[i][1]+R[i-1][1])/2);
  ctx.lineTo(R[0][0], R[0][1]);
  ctx.closePath();
  ctx.fill();
  for (const i of [0, n-1]){ ctx.beginPath(); ctx.arc(pts[i][0], pts[i][1], hw[i], 0, Math.PI*2); ctx.fill(); }
}
function paintStrokes(ctx, strokes, opt){
  const minW = opt.minW || 0;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // preenchimentos ficam por baixo dos traços (como em programas de pintura)
  for (const st of strokes){ if (st.t === 'fill') drawFill(ctx, st); }
  for (const st of strokes){
    if (st.t === 'fill') continue;
    const er = st.t === 'erase', col = er ? '#000' : penColor(st.c);
    ctx.globalCompositeOperation = er ? 'destination-out' : 'source-over';
    ctx.globalAlpha = (st.t === 'marker' && !opt.solid) ? .42 : 1;
    const lw = Math.max(st.s, minW);
    ctx.shadowBlur = (!er && st.t !== 'marker' && opt.glow) ? opt.glow * lw : 0;
    ctx.shadowColor = col;
    ctx.fillStyle = ctx.strokeStyle = col;
    if (st.t === 'brush'){ brushFill(ctx, st, minW); continue; }
    if (st.t === 'spray'){ const r = Math.max(st.d || .8, minW/2); ctx.beginPath(); for (const q of st.p){ ctx.moveTo(q[0] + r, q[1]); ctx.arc(q[0], q[1], r, 0, 6.283); } ctx.fill(); continue; }
    if (st.t === 'rect' || st.t === 'ellipse'){
      const [a, b] = st.p, b2 = b || a; ctx.lineWidth = lw; ctx.beginPath();
      if (st.t === 'rect') ctx.rect(Math.min(a[0], b2[0]), Math.min(a[1], b2[1]), Math.abs(b2[0]-a[0]), Math.abs(b2[1]-a[1]));
      else ctx.ellipse((a[0]+b2[0])/2, (a[1]+b2[1])/2, Math.abs(b2[0]-a[0])/2 || .1, Math.abs(b2[1]-a[1])/2 || .1, 0, 0, 6.283);
      ctx.stroke(); continue;
    }
    if (st.p.length === 1){ ctx.beginPath(); ctx.arc(st.p[0][0], st.p[0][1], lw/2, 0, Math.PI*2); ctx.fill(); }
    else { ctx.lineWidth = lw; strokePath(ctx, st.p); ctx.stroke(); }
  }
  ctx.globalCompositeOperation = 'source-over'; ctx.shadowBlur = 0; ctx.globalAlpha = 1;
}
function renderDraw(){
  const p = P();
  dctx.setTransform(1,0,0,1,0,0);
  dctx.clearRect(0, 0, drawCv.width, drawCv.height);
  if (!p.strokes.length) return;
  const m = mapping();
  dctx.setTransform(dpr*m.s, 0, 0, dpr*m.s, dpr*m.ox, dpr*m.oy);
  paintStrokes(dctx, p.strokes, {glow: (E('glow')/100) * m.s * dpr * 1.1});
}

/* ---------- LED ---------- */
let led = null;
function canvasLines(ctx, text, maxW){
  const out = [];
  for (const para of text.split('\n')){
    const words = para.split(/ +/); let line = '';
    for (const w of words){
      const t = line ? line + ' ' + w : w;
      if (!line || ctx.measureText(t).width <= maxW) line = t; else { out.push(line); line = w; }
    }
    out.push(line);
  }
  while (out.length > 1 && !out[out.length-1].trim()) out.pop();
  return out;
}
function fitCanvas(ctx, text, f, W, H){
  const test = s => { ctx.font = `${f.w} ${s}px ${f.f}`; const lines = canvasLines(ctx, text, W); const wid = Math.max(...lines.map(l => ctx.measureText(l).width)); return {ok: lines.length*s*f.lh <= H && wid <= W, lines}; };
  let lo = 3, hi = H / f.lh;
  if (!test(hi).ok){ for (let i = 0; i < 14; i++){ const mid = (lo+hi)/2; if (test(mid).ok) lo = mid; else hi = mid; } } else lo = hi;
  const size = Math.max(3, Math.floor(lo));
  return {size, lines: test(size).lines};
}
function matrixPlan(fr, p, m){
  // os pontos têm sempre o mesmo tamanho (pela densidade escolhida); palavra curta fica com letras maiores,
  // feitas de mais pontos, como num letreiro de verdade. Só encolhe os pontos se o texto não couber.
  const N = {low:30, med:46, high:66}[p.ledDensity] || 46, base = Math.max(4, m / N);
  const raw = shownText(), text = E('upper') ? raw.toUpperCase() : raw;
  if (!text.trim()) return null;
  if (E('anim') === 'roll' && !editing) return {pitch: base};
  const {start, end} = mxRowsFor(text), lh = end - start;
  const full = Math.max(...text.split('\n').map(mxWidth)), minW = Math.max(1, ...text.split(/\s+/).filter(Boolean).map(mxWidth));
  let best = null;
  for (let mw = full; mw >= minW; mw--){
    const lines = mxLayout(text, mw), cw = Math.max(...lines.map(mxWidth)), chh = lines.length*(lh + 1) - 1;
    const pt = Math.min(fr.w / cw, fr.h / chh);
    if (!best || pt > best.pt + .01) best = {pt, lines};
    if (cw < mw) mw = cw;
  }
  // k pontos por pixel da letra; o passo dos pontos se ajusta um pouco (±1/3) para a frase ocupar a área toda,
  // em vez de sobrar até metade da largura quando a conta não fecha num número inteiro de pontos
  const k = Math.max(1, Math.round(best.pt / base));
  return {pitch: Math.max(3, best.pt / k), fit: {k, lines: best.lines, start, end}};
}
function renderLED(fr){
  const p = P(), m = Math.min(bw, bh);
  const N = {low:30, med:46, high:66}[p.ledDensity] || 46;
  MXB = E('font') === 'matrixb';
  const plan = isMx() ? matrixPlan(fr, p, m) : null;
  const pitch = plan ? plan.pitch : Math.max(4, m / N);
  const cols = Math.floor(bw / pitch), rows = Math.floor(bh / pitch);
  const ox = (bw - cols*pitch)/2, oy = (bh - rows*pitch)/2;
  const ink = E('ink'), bg = E('bg');
  led = {pitch, cols, rows, ox, oy, round: p.ledShape !== 'square'};
  lowT.width = lowD.width = cols; lowT.height = lowD.height = rows;
  lb.setTransform(dpr,0,0,dpr,0,0); lb.clearRect(0,0,bw,bh);
  lb.fillStyle = lum(bg) > .4 ? rgba('#000000', .07) : mix(bg, ink, .09);
  dotPath(lb, cb => { for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) cb(x, y); }, .36);
  lb.fill();
  ledGlow.style.filter = `blur(${Math.max(2, pitch*.55)}px) saturate(1.35)`;
  ledGlow.style.opacity = (E('glow')/100).toFixed(2);
  ldx.setTransform(1,0,0,1,0,0); ldx.clearRect(0,0,cols,rows);
  if (p.strokes.length){
    const mp = mapping(), k = mp.s / pitch;
    ldx.setTransform(k, 0, 0, k, (mp.ox - ox)/pitch, (mp.oy - oy)/pitch);
    paintStrokes(ldx, p.strokes, {minW: 1.15 / k, solid:true});
    ldx.setTransform(1,0,0,1,0,0);
  }
  const sample = isSample();
  const raw = shownText();
  const text = E('upper') ? raw.toUpperCase() : raw;
  const f = FONTS[E('font')], useMx = isMx();
  const bx = (fr.x - ox)/pitch, by = (fr.y - oy)/pitch, bW = fr.w/pitch, bH = fr.h/pitch;
  const gs = gradSpec();
  ledWrap.style.opacity = '1';
  if (!text.trim()){ ledFrame(null); return; }
  const gphase = now => gs && gs.anim ? (now/1000/(gs.speed||3)) % 1 : 0;
  if (E('anim') === 'roll' && !editing){
    const rb = rollBox(fr), ry = (rb.y - oy)/pitch, rH = rb.h/pitch;
    const line = rollLine(raw, sample).replace(/   ·   /g, '  ·  ');
    let t;
    if (useMx){
      const mr = mxRowsFor(line), lh = mr.end - mr.start;
      const k = Math.max(1, Math.floor(rH * (p.rollSize/100) / lh));
      const tw = mxWidth(line) * k;
      t = {mx:true, line, k, start:mr.start, end:mr.end, tw, y: Math.round(ry + (rH - lh*k)/2), size: lh*k*1.3};
    } else {
      const gm = glyphMetrics(f, line);
      const size = Math.max(4, Math.round(rH * (p.rollSize/100) * 100 / gm.gh));
      ltx.font = `${f.w} ${size}px ${f.f}`;
      t = {line, size, f, tw: ltx.measureText(line).width, base: ry + rH/2 + (gm.aA - gm.aD)*size/200};
    }
    Object.assign(t, {ticker:true, gs, by:ry, bH:rH});
    let off = 0, last = performance.now();
    const speed = Math.max(4, rollPxPerSec(t.size));
    const loop = now => {
      off += Math.min(100, now - last) / 1000 * speed; last = now;
      if (off > cols + t.tw) off = 0;
      t.x = Math.round(cols - off);
      t.bx = gs && gs.dir !== 'v' ? t.x : 0; t.bW = gs && gs.dir !== 'v' ? Math.max(1, t.tw) : cols;
      t.phase = gphase(now);
      ledFrame(t);
      tickRaf = requestAnimationFrame(loop);
    };
    tickRaf = requestAnimationFrame(loop);
  } else {
    let t;
    if (useMx){
      const fit = plan && plan.fit ? plan.fit : mxFit(text, Math.floor(bW), Math.floor(bH));
      t = Object.assign({mx:true}, fit);
    } else {
      const fit = fitCanvas(ltx, text, f, bW, bH);
      t = {lines: fit.lines, size: fit.size, f};
    }
    Object.assign(t, {bx, by, bW, bH, align: p.align, gs});
    if (gs && gs.anim){
      const loop = now => { t.phase = gphase(now); ledFrame(t); tickRaf = requestAnimationFrame(loop); };
      tickRaf = requestAnimationFrame(loop);
    } else ledFrame(t);
  }
}
/* fonte matricial 5×7: cada pixel da letra vira exatamente k×k pontos do painel */
const MX = (() => {
  const t = {
    A:'0E11111F111111', B:'1E11111E11111E', C:'0E11101010110E', D:'1C12111111121C', E:'1F10101E10101F', F:'1F10101E101010',
    G:'0E11101711110F', H:'1111111F111111', I:'0E04040404040E', J:'0702020202120C', K:'11121418141211', L:'1010101010101F',
    M:'111B1515111111', N:'11111915131111', O:'0E11111111110E', P:'1E11111E101010', Q:'0E11111115120D', R:'1E11111E141211',
    S:'0F10100E01011E', T:'1F040404040404', U:'1111111111110E', V:'1111111111 0A04'.replace(' ',''), W:'1111111515150A', X:'11110A040A1111',
    Y:'1111110A040404', Z:'1F01020408101F',
    '0':'0E111315191 10E'.replace(' ',''), '1':'040C040404040E', '2':'0E110102040 81F'.replace(' ',''), '3':'1F020402011 10E'.replace(' ',''),
    '4':'02060A121F0202', '5':'1F101E0101110E', '6':'0608101E11110E', '7':'1F010204080808', '8':'0E11110E11110E', '9':'0E11110F01020C',
    '!':'04040404040004', '?':'0E110102040004', '.':'0000000000 0C0C'.replace(' ',''), ',':'00000000 0C0408'.replace(' ',''), ':':'000C0C000C0C00',
    ';':'000C0C000C0408', '-':'0000001F000000', '+':'0004041F040400', '=':'00001F001F0000', '/':'00010204081000',
    "'":'04040800000000', '"':'0A0A0000000000', '(':'02040808080402', ')':'08040202020408', '*':'0004150E150400',
    '#':'0A0A1F0A1F0A0A', '%':'18190204081303', '&':'0C121408151 20D'.replace(' ',''), '@':'0E11010D15150E', '_':'0000000000001F',
    '<':'02040810080402', '>':'08040201020408', '·':'00000004000000', '♥':'000A1F1F0E0400', '$':'041E050E140F04',
  };
  const o = {};
  for (const k in t){ const h = t[k]; o[k] = []; for (let i = 0; i < 14; i += 2) o[k].push(parseInt(h.substr(i, 2), 16)); }
  return o;
})();
const MX_MARK = {'́':[0x02,0x04], '̀':[0x08,0x04], '̂':[0x04,0x0A], '̃':[0x0D,0x16], '̈':[0x00,0x0A]};
const mxCache = new Map();
let MXB = false; // matriz grossa: cada pixel da letra também acende o vizinho da direita (traço de 2 pontos)
function mxGlyph(ch){
  const key = MXB ? '\u0001' + ch : ch;
  if (mxCache.has(key)) return mxCache.get(key);
  if (ch === ' '){ const g = {rows:Array(11).fill(0), w:MXB ? 4 : 3, x0:0, top:16, acc:false, desc:false}; mxCache.set(key, g); return g; }
  const d = ch.normalize('NFD'), base = d[0].toUpperCase();
  const core = MX[base] || MX[ch] || MX['?'];
  // duas linhas para o acento e uma de folga: o til e o circunflexo não encostam na letra
  const rows = [0, 0, 0, ...core, 0];
  let acc = false, desc = false;
  for (const m of d.slice(1)){
    if (MX_MARK[m]){ rows[0] |= MX_MARK[m][0]; rows[1] |= MX_MARK[m][1]; acc = true; }
    if (m === '̧'){ rows[10] |= 0x04; desc = true; }
  }
  const W = MXB ? 6 : 5, top = 1 << (W - 1);
  if (MXB) rows.forEach((r, i) => { rows[i] = (r << 1) | r; });
  let mn = W, mx = -1;
  rows.forEach(r => { for (let c = 0; c < W; c++) if (r & (top >> c)){ mn = Math.min(mn, c); mx = Math.max(mx, c); } });
  if (mx < 0){ mn = 0; mx = 2; }
  const g = {rows, w: mx - mn + 1, x0: mn, top, acc, desc};
  mxCache.set(key, g); return g;
}
function mxWidth(str){ let w = 0; [...str].forEach((c, i) => { w += mxGlyph(c).w + (i ? 1 : 0); }); return w; }
function mxLayout(text, maxW){
  const out = [];
  for (const para of text.split('\n')){
    let line = '';
    for (const w of para.split(/ +/)){
      const t = line ? line + ' ' + w : w;
      if (!line || mxWidth(t) <= maxW) line = t; else { out.push(line); line = w; }
    }
    out.push(line);
  }
  while (out.length > 1 && !out[out.length-1].trim()) out.pop();
  return out;
}
function mxRowsFor(text){
  let acc = false, desc = false;
  for (const c of text){ const g = mxGlyph(c); acc = acc || g.acc; desc = desc || g.desc; }
  return {start: acc ? 0 : 3, end: desc ? 11 : 10};
}
function mxFit(text, bW, bH){
  const {start, end} = mxRowsFor(text), lh = end - start;
  for (let k = Math.max(1, Math.floor(bH / lh)); k >= 1; k--){
    const lines = mxLayout(text, Math.floor(bW / k));
    const wid = Math.max(...lines.map(mxWidth));
    if (wid <= Math.floor(bW / k) && (lines.length * (lh + 1) - 1) * k <= bH) return {k, lines, start, end};
  }
  return {k:1, lines: mxLayout(text, Math.floor(bW)), start, end};
}
function mxDrawLine(ctx, str, x, y, k, start, end){
  let cx = x;
  for (const c of str){
    const g = mxGlyph(c);
    for (let r = start; r < end; r++){
      const row = g.rows[r];
      if (!row) continue;
      for (let col = 0; col < g.w; col++) if (row & (g.top >> (col + g.x0))) ctx.fillRect(cx + col*k, y + (r - start)*k, k, k);
    }
    cx += (g.w + 1) * k;
  }
}

/* gradiente no canvas, com deslocamento periódico quando animado */
function canvasGrad(ctx, gs, x, y, w, h, phase){
  const dir = gs.dir || 'h';
  const vx = dir === 'v' ? 0 : w, vy = dir === 'h' ? 0 : h;
  const s = gs.stops;
  if (!gs.anim){
    const g = ctx.createLinearGradient(x, y, x + vx, y + vy);
    s.forEach((c, i) => g.addColorStop(i / (s.length - 1), c));
    return g;
  }
  const ph = phase || 0, sx = x - ph*vx, sy = y - ph*vy;
  const g = ctx.createLinearGradient(sx, sy, sx + 2*vx, sy + 2*vy);
  const per = [...s, s[0]], n = per.length - 1;
  for (let rep = 0; rep < 2; rep++) per.forEach((c, i) => g.addColorStop(Math.min(1, (rep + i/n) / 2), c));
  return g;
}
function dotPath(ctx, iter, rr){
  const {pitch, ox, oy, round} = led, r = pitch*rr, sq = pitch*rr*2;
  ctx.beginPath();
  iter((x, y) => {
    const cx = ox + (x+.5)*pitch, cy = oy + (y+.5)*pitch;
    if (round){ ctx.moveTo(cx + r, cy); ctx.arc(cx, cy, r, 0, Math.PI*2); }
    else ctx.rect(cx - sq/2, cy - sq/2, sq, sq);
  });
}
function ledFrame(t){
  const {cols, rows} = led, ink = E('ink');
  ltx.setTransform(1,0,0,1,0,0); ltx.clearRect(0,0,cols,rows);
  if (t){
    ltx.fillStyle = t.gs ? canvasGrad(ltx, t.gs, t.bx, t.by, t.bW, t.bH, t.phase) : ink;
    if (t.mx){
      if (t.ticker) mxDrawLine(ltx, t.line, t.x, t.y, t.k, t.start, t.end);
      else {
        const lh = t.end - t.start, k = t.k, total = (t.lines.length*(lh+1) - 1)*k;
        let y = Math.round(t.by + (t.bH - total)/2);
        for (const l of t.lines){
          const w = mxWidth(l)*k;
          const x = t.align === 'left' ? Math.round(t.bx) : Math.round(t.bx + (t.bW - w)/2);
          mxDrawLine(ltx, l, x, y, k, t.start, t.end);
          y += (lh + 1)*k;
        }
      }
    } else {
    ltx.textBaseline = 'middle';
    ltx.font = `${t.f.w} ${t.size}px ${t.f.f}`;
    if (t.ticker){ ltx.textAlign = 'left'; ltx.textBaseline = 'alphabetic'; ltx.fillText(t.line, Math.round(t.x), t.base); }
    else {
      const lh = t.size * t.f.lh, total = t.lines.length * lh;
      let y = t.by + (t.bH - total)/2 + lh/2;
      ltx.textAlign = t.align === 'left' ? 'left' : 'center';
      const x = t.align === 'left' ? t.bx : t.bx + t.bW/2;
      for (const l of t.lines){ ltx.fillText(l, x, y); y += lh; }
    }
    }
  }
  ltx.drawImage(lowD, 0, 0);
  const data = ltx.getImageData(0, 0, cols, rows).data;
  const groups = new Map(), all = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++){
    const i = (y*cols + x)*4;
    if (data[i+3] < 105) continue;
    const key = (data[i] >> 4) << 8 | (data[i+1] >> 4) << 4 | (data[i+2] >> 4);
    let g = groups.get(key); if (!g){ g = {c:`rgb(${data[i]},${data[i+1]},${data[i+2]})`, pts:[]}; groups.set(key, g); }
    g.pts.push(x, y); all.push(x, y);
  }
  ll.setTransform(dpr,0,0,dpr,0,0); ll.clearRect(0,0,bw,bh);
  for (const g of groups.values()){
    ll.fillStyle = g.c;
    dotPath(ll, cb => { for (let k = 0; k < g.pts.length; k += 2) cb(g.pts[k], g.pts[k+1]); }, .4);
    ll.fill();
  }
  ll.fillStyle = 'rgba(255,255,255,.32)';
  dotPath(ll, cb => { for (let k = 0; k < all.length; k += 2) cb(all[k], all[k+1]); }, .17);
  ll.fill();
  lg.setTransform(1,0,0,1,0,0); lg.clearRect(0,0,ledGlow.width,ledGlow.height);
  lg.drawImage(ledLit, 0, 0, ledGlow.width, ledGlow.height);
}

/* ================= entrada de desenho ================= */
let cur = null, delAct = null, drawQueued = false;
function queueDraw(){ if (drawQueued) return; drawQueued = true; requestAnimationFrame(() => { drawQueued = false; if (isLed()){ stopTicker(); renderLED(frame()); } renderDraw(); }); }
function toRef(e){
  const r = board.getBoundingClientRect(), m = mapping();
  if (layOn()){
    // quadro deitado: desfaz o giro para achar o ponto no quadro
    const dx = e.clientX - (r.left + r.width/2), dy = e.clientY - (r.top + r.height/2), k = S.g.rotDir === 'left' ? 1 : -1;
    const X = board.clientWidth/2 + k*dy, Y = board.clientHeight/2 - k*dx;
    return [Math.round((X - m.ox) / m.s * 10)/10, Math.round((Y - m.oy) / m.s * 10)/10];
  }
  return [Math.round(((e.clientX - r.left) - m.ox) / m.s * 10)/10, Math.round(((e.clientY - r.top) - m.oy) / m.s * 10)/10];
}
function segDist(px, py, a, b){
  const dx = b[0]-a[0], dy = b[1]-a[1], l2 = dx*dx + dy*dy;
  let t = l2 ? ((px-a[0])*dx + (py-a[1])*dy) / l2 : 0; t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (a[0] + t*dx), py - (a[1] + t*dy));
}
function hitStroke(st, x, y, tol){
  if (st.t === 'fill'){
    const fx = Math.floor(x*st.fs) - st.x, fy = Math.floor(y*st.fs) - st.y;
    if (fx < 0 || fy < 0 || fx >= st.w || fy >= st.h) return false;
    for (let i = 0; i < st.r.length; i += 3) if (st.r[i] === fy && fx >= st.r[i+1] && fx < st.r[i+1] + st.r[i+2]) return true;
    return false;
  }
  if (st.t === 'spray'){ const r = (st.d || 1) + tol; return st.p.some(q => Math.abs(q[0]-x) < r && Math.abs(q[1]-y) < r); }
  if (st.t === 'rect' || st.t === 'ellipse'){
    const [a, b] = st.p, r = st.s/2 + tol;
    if (st.t === 'rect'){ const c = [[a[0],a[1]],[b[0],a[1]],[b[0],b[1]],[a[0],b[1]],[a[0],a[1]]]; for (let i = 1; i < 5; i++) if (segDist(x, y, c[i-1], c[i]) <= r) return true; return false; }
    const cx = (a[0]+b[0])/2, cy = (a[1]+b[1])/2, rx = Math.abs(b[0]-a[0])/2 || 1, ry = Math.abs(b[1]-a[1])/2 || 1;
    const k = Math.hypot((x-cx)/rx, (y-cy)/ry); return Math.abs(k - 1) * Math.min(rx, ry) <= r;
  }
  const r = st.s/2 + tol, pts = st.p;
  if (pts.length === 1) return Math.hypot(x - pts[0][0], y - pts[0][1]) <= r;
  for (let i = 1; i < pts.length; i++) if (segDist(x, y, pts[i-1], pts[i]) <= r) return true;
  return false;
}
function deleteAt(pt){
  const p = P(), tol = 12 / mapping().s;
  // depois de apagar algo, o mesmo ponto não apaga o que estava embaixo: só apaga de novo quando o dedo andar
  if (delAct.last && Math.hypot(pt[0] - delAct.last[0], pt[1] - delAct.last[1]) < tol * 1.5) return;
  for (let i = p.strokes.length - 1; i >= 0; i--){
    const st = p.strokes[i], isFill = st.t === 'fill';
    if (st.t === 'erase') continue;
    if (delAct.kind && (delAct.kind === 'fill') !== isFill) continue;
    if (hitStroke(st, pt[0], pt[1], isFill ? 0 : tol)){
      (delAct.kind || (delAct.kind = isFill ? 'fill' : 'line')); delAct.last = pt;
      p.strokes.splice(i, 1); delAct.items.push([i, st]); queueDraw(); return;
    }
  }
}
let dlpT = 0, dlpXY = null, lastDrawSfx = 0, sprayT = 0, fillPend = null;
const SHAPES = new Set(['line','rect','ellipse']);
function sprayAt(pt, k){
  const r = cur.s / 2, n = Math.max(2, Math.round(r * .5 * (k || 1)));
  for (let i = 0; i < n; i++){ const a = Math.random() * 6.283, d = r * Math.sqrt(Math.random()); cur.p.push([+(pt[0] + Math.cos(a)*d).toFixed(1), +(pt[1] + Math.sin(a)*d).toFixed(1)]); }
  if (cur.p.length > 6000) cur.p.splice(0, cur.p.length - 6000);
}
function shapeEnd(st, pt){
  if (st.t !== 'line') return pt;
  // linha: encaixa em ângulos de 15° quando estiver perto
  const a = st.p[0], dx = pt[0]-a[0], dy = pt[1]-a[1], len = Math.hypot(dx, dy), ang = Math.atan2(dy, dx), step = Math.PI/12, sn = Math.round(ang/step)*step;
  return Math.abs(ang - sn) < .05 ? [+(a[0] + Math.cos(sn)*len).toFixed(1), +(a[1] + Math.sin(sn)*len).toFixed(1)] : pt;
}
/* balde de tinta: inundação por cor sobre o desenho renderizado em resolução de referência */
const fillCache = new WeakMap();
function doFill(pt){
  const p = P(), ref = p.ref; if (!ref) return;
  const fs = Math.min(1, Math.sqrt(500000 / (ref.w * ref.h)));
  const W = Math.ceil(ref.w * fs), Hh = Math.ceil(ref.h * fs);
  const sx = Math.floor(pt[0] * fs), sy = Math.floor(pt[1] * fs);
  if (sx < 0 || sy < 0 || sx >= W || sy >= Hh) return;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = Hh;
  const c = cv.getContext('2d', {willReadFrequently:true});
  c.setTransform(fs, 0, 0, fs, 0, 0);
  paintStrokes(c, p.strokes, {solid:true});
  const d = c.getImageData(0, 0, W, Hh).data;
  const i0 = (sy*W + sx)*4, r0 = d[i0], g0 = d[i0+1], b0 = d[i0+2], a0 = d[i0+3];
  const same = i => { const a = d[i+3]; if (a0 < 40) return a < 90; return Math.abs(d[i]-r0) + Math.abs(d[i+1]-g0) + Math.abs(d[i+2]-b0) < 90 && a > 120; };
  const mask = new Uint8Array(W * Hh), stack = [sx, sy];
  while (stack.length){
    const y = stack.pop(); let x = stack.pop();
    while (x >= 0 && !mask[y*W + x] && same((y*W + x)*4)) x--;
    x++; let up = false, dn = false;
    while (x < W && !mask[y*W + x] && same((y*W + x)*4)){
      mask[y*W + x] = 1;
      if (y > 0){ const q = (y-1)*W + x; if (!mask[q] && same(q*4)){ if (!up){ stack.push(x, y-1); up = true; } } else up = false; }
      if (y < Hh-1){ const q = (y+1)*W + x; if (!mask[q] && same(q*4)){ if (!dn){ stack.push(x, y+1); dn = true; } } else dn = false; }
      x++;
    }
  }
  // dilata 1px para cobrir as bordas suavizadas dos traços
  const m2 = mask.slice();
  let x0 = W, y0 = Hh, x1 = -1, y1 = -1;
  for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++){
    if (!mask[y*W + x]) continue;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    if (x > 0) m2[y*W + x - 1] = 1; if (x < W-1) m2[y*W + x + 1] = 1; if (y > 0) m2[(y-1)*W + x] = 1; if (y < Hh-1) m2[(y+1)*W + x] = 1;
  }
  if (x1 < 0) return;
  const isBg = x0 === 0 && y0 === 0 && x1 === W-1 && y1 === Hh-1;
  x0 = Math.max(0, x0-1); y0 = Math.max(0, y0-1); x1 = Math.min(W-1, x1+1); y1 = Math.min(Hh-1, y1+1);
  const runs = [];
  for (let y = y0; y <= y1; y++){ let x = x0; while (x <= x1){ if (m2[y*W + x]){ const s0 = x; while (x <= x1 && m2[y*W + x]) x++; runs.push(y - y0, s0 - x0, x - s0); } else x++; } }
  const st = {t:'fill', c:S.ui.color, s:1, fs:+fs.toFixed(4), x:x0, y:y0, w:x1-x0+1, h:y1-y0+1, r:runs, p:[[x0/fs, y0/fs],[(x1+1)/fs, (y1+1)/fs]]};
  if (isBg) st.bg = [ref.w, ref.h];
  p.strokes.push(st); H().u.push({a:'add', st}); H().r.length = 0;
  sfx('start'); save(); render();
}
function fillCanvas(st){
  const col = penColor(st.c), hit = fillCache.get(st);
  if (hit && hit.col === col) return hit.cv;
  const cv = document.createElement('canvas'); cv.width = st.w; cv.height = st.h;
  const c = cv.getContext('2d'); c.fillStyle = col;
  for (let i = 0; i < st.r.length; i += 3) c.fillRect(st.r[i+1], st.r[i], st.r[i+2], 1);
  fillCache.set(st, {col, cv}); return cv;
}
function drawFill(ctx, st){
  ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.shadowBlur = 0;
  ctx.imageSmoothingEnabled = true;
  if (st.bg){
    // fundo pintado: a cor continua além da área do desenho, preenchendo a tela inteira
    const [w, h] = st.bg;
    ctx.fillStyle = penColor(st.c); ctx.beginPath(); ctx.rect(-1e5, -1e5, 2e5, 2e5); ctx.rect(1.5, 1.5, w - 3, h - 3); ctx.fill('evenodd');
  }
  ctx.drawImage(fillCanvas(st), st.x/st.fs, st.y/st.fs, st.w/st.fs, st.h/st.fs);
  ctx.restore();
}
function cancelDrawHold(){ clearTimeout(dlpT); dlpXY = null; }
drawCv.addEventListener('pointerdown', e => {
  if (mode !== 'draw' || presenting || cur || delAct || e.button > 0) return;
  if (lockMode === 'all'){ lockedMsg(); return; }
  if (readyLocked()){ readyMsg(); return; }
  e.preventDefault();
  dlpXY = S.ui.tool === 'spray' ? null : [e.clientX, e.clientY]; clearTimeout(dlpT);
  const pid = e.pointerId;
  if (dlpXY) dlpT = setTimeout(() => {
    clearInterval(sprayT); fillPend = null;
    // segurar sem mover: desfaz o início do traço e abre o anel
    const p = P();
    if (cur){ const i = p.strokes.indexOf(cur); if (i >= 0) p.strokes.splice(i, 1); cur = null; }
    if (delAct){ [...delAct.items].sort((a, b) => a[0] - b[0]).forEach(([i, st]) => p.strokes.splice(Math.min(i, p.strokes.length), 0, st)); delAct = null; }
    ghostPanel(false); render();
    openRing(dlpXY[0], dlpXY[1], 'draw', pid); dlpXY = null;
  }, 480);
  try{ drawCv.setPointerCapture(e.pointerId); }catch(_){}
  pkTap = dpPeek ? {id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, moved: false} : null;
  if (dpPeek){ dpPeek = false; placePanel(true); }
  const p = P(), tool = S.ui.tool;
  ghostPanel(true);
  if (tool === 'del'){ delAct = {a:'del', items:[], id:e.pointerId}; deleteAt(toRef(e)); return; }
  if (!p.ref || !p.strokes.length) p.ref = {w:bw, h:bh};
  if (tool === 'fill'){ fillPend = {id:e.pointerId, clientX:e.clientX, clientY:e.clientY}; return; }
  const size = (S.ui.sizes[tool] || 8) / mapping().s;
  cur = {t:tool, c: tool === 'erase' ? null : S.ui.color, s: +size.toFixed(2), p:[], id:e.pointerId, lt:e.timeStamp, lx:e.clientX, ly:e.clientY, f:1};
  if (tool === 'spray'){ cur.d = +Math.max(.55, size * .045).toFixed(2); cur.last = toRef(e); sprayAt(cur.last); clearInterval(sprayT); sprayT = setInterval(() => { if (cur && cur.t === 'spray'){ sprayAt(cur.last); queueDraw(); } }, 45); }
  else if (SHAPES.has(tool)){ const pt = toRef(e); cur.p = [pt, pt.slice()]; }
  else addPoint(e);
  p.strokes.push(cur);
  sfx('start'); lastDrawSfx = performance.now();
  myStatus(tool === 'erase' ? 'erasing' : 'drawing', 3500);
  empty.hidden = true; queueDraw();
});
function addPoint(ev){
  const pt = toRef(ev);
  if (cur.t === 'brush'){
    let target;
    if (ev.pointerType === 'pen' && ev.pressure > 0) target = .3 + ev.pressure * .95;
    else { const dt = Math.max(1, ev.timeStamp - cur.lt), v = Math.hypot(ev.clientX - cur.lx, ev.clientY - cur.ly) / dt; target = Math.max(.45, Math.min(1.25, 1.3 - v * .38)); }
    cur.f += (target - cur.f) * .3;
    pt.push(+cur.f.toFixed(2));
  }
  cur.lt = ev.timeStamp; cur.lx = ev.clientX; cur.ly = ev.clientY;
  const l = cur.p[cur.p.length-1];
  if (!l || Math.hypot(pt[0]-l[0], pt[1]-l[1]) >= 1) cur.p.push(pt);
}
let pkTap = null;   // toque que só serviu para recolher o painel aberto: não vira ponto nem risco
drawCv.addEventListener('pointermove', e => {
  if (pkTap && e.pointerId === pkTap.id && Math.hypot(e.clientX - pkTap.x, e.clientY - pkTap.y) > 8) pkTap.moved = true;
  if (dlpXY && Math.hypot(e.clientX - dlpXY[0], e.clientY - dlpXY[1]) > 8) cancelDrawHold();
  if (delAct && e.pointerId === delAct.id){ const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const ev of (evs.length ? evs : [e])) deleteAt(toRef(ev)); return; }
  if (fillPend && e.pointerId === fillPend.id && Math.hypot(e.clientX - fillPend.clientX, e.clientY - fillPend.clientY) > 12) fillPend = null;
  if (!cur || e.pointerId !== cur.id) return;
  const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
  if (cur.t === 'spray'){ for (const ev of (evs.length ? evs : [e])){ cur.last = toRef(ev); sprayAt(cur.last, .5); } }
  else if (SHAPES.has(cur.t)) cur.p[1] = shapeEnd(cur, toRef(e));
  else for (const ev of (evs.length ? evs : [e])) addPoint(ev);
  const nowS = performance.now(); if (nowS - lastDrawSfx > 70){ lastDrawSfx = nowS; sfx('draw'); }
  queueDraw();
});
const endStroke = e => {
  cancelDrawHold();
  clearInterval(sprayT);
  const pk = pkTap && e.pointerId === pkTap.id ? pkTap : null; if (pk) pkTap = null;
  const justDismiss = !!pk && !pk.moved && e.timeStamp - pk.t < 450 && e.type === 'pointerup';
  if (justDismiss){
    const p = P();
    if (fillPend && e.pointerId === fillPend.id){ fillPend = null; ghostPanel(false); return; }
    if (delAct && e.pointerId === delAct.id){ [...delAct.items].sort((a, b) => a[0] - b[0]).forEach(([i, st]) => p.strokes.splice(Math.min(i, p.strokes.length), 0, st)); delAct = null; ghostPanel(false); render(); return; }
    if (cur && e.pointerId === cur.id){ const i = p.strokes.indexOf(cur); if (i >= 0) p.strokes.splice(i, 1); cur = null; ghostPanel(false); render(); return; }
  }
  if (fillPend && e.pointerId === fillPend.id){
    const pt = toRef(fillPend); fillPend = null; ghostPanel(false);
    if (e.type === 'pointerup') doFill(pt);
    return;
  }
  if (delAct && e.pointerId === delAct.id){
    if (delAct.items.length){ delete delAct.id; H().u.push(delAct); H().r.length = 0; save(); }
    delAct = null; ghostPanel(false); render(); return;
  }
  if (!cur || e.pointerId !== cur.id) return;
  for (const k of ['id','lt','lx','ly','f','last']) delete cur[k];
  if (SHAPES.has(cur.t) && Math.hypot(cur.p[1][0]-cur.p[0][0], cur.p[1][1]-cur.p[0][1]) < 2 && cur.t !== 'line'){ const p = P(), i = p.strokes.indexOf(cur); if (i >= 0) p.strokes.splice(i, 1); cur = null; ghostPanel(false); render(); return; }
  H().u.push({a:'add', st:cur}); H().r.length = 0;
  cur = null; ghostPanel(false); save(); render(); myContentChanged();
};
drawCv.addEventListener('pointerup', endStroke);
drawCv.addEventListener('pointercancel', endStroke);

function undo(){
  const h = H(), a = h.u.pop(), p = P(); if (!a) return;
  if (a.a === 'add'){ const i = p.strokes.indexOf(a.st); if (i >= 0) p.strokes.splice(i, 1); }
  else [...a.items].sort((x, y) => x[0] - y[0]).forEach(([i, st]) => p.strokes.splice(Math.min(i, p.strokes.length), 0, st));
  h.r.push(a); save(); render();
}
function redoAct(){
  const h = H(), a = h.r.pop(), p = P(); if (!a) return;
  if (a.a === 'add') p.strokes.push(a.st);
  else a.items.forEach(([, st]) => { const i = p.strokes.indexOf(st); if (i >= 0) p.strokes.splice(i, 1); });
  h.u.push(a); save(); render();
}

/* ================= painel de desenho ================= */
const dpanel = $('#dpanel'), dfab = $('#dfab');
const dpMQ = matchMedia('(max-width:599px)'), dpDocked = () => dpMQ.matches;
let ghostT = 0;
function ghostPanel(on){
  clearTimeout(ghostT);
  if (on){ dpanel.classList.add('ghost'); dfab.classList.add('ghost'); }
  else ghostT = setTimeout(() => { dpanel.classList.remove('ghost'); dfab.classList.remove('ghost'); }, 380);
}
function renderPanel(){
  const u = S.ui, tool = u.tool;
  $('#dpTools').innerHTML = Object.entries(TOOLS).map(([k, t]) => `<button data-tool="${k}" aria-label="${t.l}" aria-pressed="${k === tool}">${svg(t.i, 1.8)}</button>`).join('');
  const c = String(penColor(u.color)).toLowerCase(), inList = PENS.some(x => x === u.color);
  $('#dpColors').innerHTML = PENS.map(x => `<button class="pen" data-pen="${x}" aria-label="Cor" style="background:${penColor(x)}" aria-pressed="${u.color === x}"></button>`).join('') +
    `<label class="pen custom" aria-pressed="${!inList}" style="--c:${c}"><span></span><input type="color" id="penCustom" value="${c.length === 7 ? c : '#ffffff'}"></label>`;
  $('#dpColors').classList.toggle('off', tool === 'erase' || tool === 'del');
  const sz = $('#dpSize'), off = tool === 'del' || tool === 'fill';
  sz.disabled = off; sz.value = u.sizes[tool] || 8;
  sz.style.setProperty('--p', ((sz.value - 1) / 99 * 100) + '%');
  sz.style.opacity = off ? .3 : 1;
  $('#dpVal').textContent = off ? '' : sz.value;
  const pv = $('#dpPv i'), d = off ? 0 : Math.min(30, Math.max(3, +sz.value));
  pv.style.width = pv.style.height = d + 'px';
  const pcol = tool === 'erase' ? 'transparent' : penColor(u.color);
  pv.style.background = pcol; pv.style.boxShadow = tool === 'erase' ? 'inset 0 0 0 1.5px #fff' : 'none';
  pv.style.opacity = tool === 'marker' ? .55 : 1;
  dfab.innerHTML = svg(TOOLS[tool].i, 1.8);
  dfab.style.setProperty('--pc', tool === 'erase' || tool === 'del' ? '#888' : penColor(u.color));
}
$('#dpTools').addEventListener('click', e => { const b = e.target.closest('[data-tool]'); if (!b) return; S.ui.tool = b.dataset.tool; save(); renderPanel(); });
$('#dpColors').addEventListener('click', e => { const b = e.target.closest('[data-pen]'); if (!b) return; S.ui.color = b.dataset.pen; if (S.ui.tool === 'erase' || S.ui.tool === 'del') S.ui.tool = 'pen'; save(); renderPanel(); });
$('#dpColors').addEventListener('input', e => { if (e.target.id !== 'penCustom') return; S.ui.color = e.target.value; e.target.parentNode.style.setProperty('--c', e.target.value); save(); });
$('#dpColors').addEventListener('change', e => { if (e.target.id === 'penCustom') renderPanel(); });
$('#dpSize').addEventListener('input', e => { S.ui.sizes[S.ui.tool] = +e.target.value; save(); renderPanel(); sizePreview(true); });
/* prévia flutuante do pincel no tamanho real, acima do controle */
const szPv = document.createElement('div'); szPv.className = 'szpv'; szPv.innerHTML = '<i></i><b></b>'; document.body.appendChild(szPv);
let szT = 0;
function sizePreview(on){
  clearTimeout(szT);
  if (!on){ szT = setTimeout(() => szPv.classList.remove('on'), 650); return; }
  const sl = $('#dpSize'), r = sl.getBoundingClientRect(), v = +sl.value, tool = S.ui.tool;
  const k = (v - 1) / 99, horiz = r.width >= r.height;
  const tx = horiz ? r.left + 10 + k * (r.width - 20) : r.left + r.width/2, ty = horiz ? r.top : r.bottom - 10 - k * (r.height - 20);
  const d = Math.max(2, v);
  const i = szPv.firstChild;
  i.style.width = i.style.height = d + 'px';
  i.style.background = tool === 'erase' ? 'transparent' : penColor(S.ui.color);
  i.style.opacity = tool === 'marker' ? .55 : 1;
  szPv.lastChild.textContent = v;
  szPv.style.left = Math.min(innerWidth - d/2 - 12, Math.max(d/2 + 12, tx)) + 'px';
  szPv.style.top = Math.max(d/2 + 14, ty - d/2 - 26) + 'px';
  szPv.classList.add('on');
}
$('#dpSize').addEventListener('pointerdown', () => setTimeout(() => sizePreview(true), 0));
['pointerup','pointercancel','change'].forEach(ev => $('#dpSize').addEventListener(ev, () => sizePreview(false)));
$('#undoBtn').addEventListener('click', undo);
$('#redoBtn').addEventListener('click', redoAct);
let dpPeek = false;
$('#dpMin').addEventListener('click', () => { if (S.ui.dpMin){ S.ui.dpMin = false; dpPeek = false; } else S.ui.dpMin = true; save(); placePanel(true); });

function placePanel(animate){
  // depois do "Pronto" o quadro trava e a barra de reações ocupa esse lugar
  const show = mode === 'draw' && !presenting && !document.body.classList.contains('settings') && !board.classList.contains('readylock');
  const min = S.ui.dpMin && !dpPeek;
  const wasP = !dpanel.hidden, wasF = !dfab.hidden;
  // no modo recolhido, o botão da barra aberta fixa a barra (sai do modo recolhido)
  const mb = $('#dpMin'), pin = S.ui.dpMin;
  if (mb.dataset.pin !== String(pin)){ mb.dataset.pin = pin; mb.setAttribute('aria-label', pin ? 'Manter aberta' : 'Recolher');
    mb.innerHTML = svg(pin ? '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>' : '<path d="M5 12h14"/>', 2); }
  dpanel.hidden = !show || min;
  dfab.hidden = !show || !min;
  if (!show) return;
  const el = min ? dfab : dpanel;
  const w = el.offsetWidth, h = el.offsetHeight;
  // no celular o painel fica preso embaixo do quadro, logo acima da barra: nada de arrastar nem cobrir o meio
  let pos = dpDocked() ? null : S.ui.dp;
  let x, y;
  if (dpDocked()){ x = min ? bw - w - 10 : (bw - w)/2; y = bh - h - (min ? 10 : 8); }
  else if (pos){ x = pos.x * bw - w/2; y = pos.y * bh - h/2; }
  else { x = (bw - w)/2; y = bh - h - 10; }
  x = Math.max(6, Math.min(bw - w - 6, x)); y = Math.max(6, Math.min(bh - h - 6, y));
  el.style.left = x + 'px'; el.style.top = y + 'px';
  if (animate || (min ? !wasF : !wasP)){ el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); }
}
function makeDraggable(handle, el, onTap){
  let st = null;
  handle.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation();
    try{ handle.setPointerCapture(e.pointerId); }catch(_){}
    st = {id:e.pointerId, x:e.clientX, y:e.clientY, l:el.offsetLeft, t:el.offsetTop, moved:false};
  });
  handle.addEventListener('pointermove', e => {
    if (!st || e.pointerId !== st.id || dpDocked()) return;
    const dx = e.clientX - st.x, dy = e.clientY - st.y;
    if (!st.moved && Math.hypot(dx, dy) < 6) return;
    st.moved = true;
    const w = el.offsetWidth, h = el.offsetHeight;
    const x = Math.max(6, Math.min(bw - w - 6, st.l + dx)), y = Math.max(6, Math.min(bh - h - 6, st.t + dy));
    el.style.left = x + 'px'; el.style.top = y + 'px';
  });
  const end = e => {
    if (!st || e.pointerId !== st.id) return;
    if (st.moved){ S.ui.dp = {x:(el.offsetLeft + el.offsetWidth/2)/bw, y:(el.offsetTop + el.offsetHeight/2)/bh}; save(); }
    else if (onTap) onTap();
    st = null;
  };
  handle.addEventListener('pointerup', end);
  handle.addEventListener('pointercancel', end);
}
makeDraggable($('#dpGrip'), dpanel);
makeDraggable(dfab, dfab, () => { dpPeek = true; placePanel(true); });
dpanel.addEventListener('pointerdown', e => e.stopPropagation());

/* ================= sons (sintetizados, sem arquivos) ================= */
const SOUNDS = [['auto','Do tema'],['suave','Suave'],['maquina','Máquina'],['arcade','Arcade'],['bolhas','Bolhas'],['giz','Giz'],['neon','Neon'],['off','Sem som']];
const THEME_SND = {lousa:'suave', liso:'suave', caderno:'maquina', postit:'maquina', doce:'bolhas', fofo:'bolhas', giz:'giz', convite:'suave', poster:'arcade', gibi:'bolhas', neon:'neon', retro:'neon', glitter:'suave', aurora:'suave', fliperama:'arcade', led:'arcade', crt:'maquina'};
let AC = null, master = null, noiseBuf = null;
function ac(){
  if (!AC){
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
    try{ AC = new C(); }catch(_){ return null; }
    master = AC.createGain(); master.connect(AC.destination);
    noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random()*2 - 1;
  }
  if (AC.state === 'suspended') AC.resume().catch(() => {});
  master.gain.value = S.g.vol;
  return AC;
}
// o som é preparado com o app parado, logo depois de abrir: criar o áudio no primeiro toque atrasava a primeira animação
// (ele começa em pausa e só é liberado pelo toque, como os navegadores exigem)
const idle = (fn, ms) => setTimeout(() => window.requestIdleCallback ? requestIdleCallback(fn, {timeout: 2000}) : fn(), ms || 0);
idle(() => { if (!S.g.mute && !AC) ac(); }, 700);
['pointerdown', 'touchend', 'click'].forEach(t => document.addEventListener(t, () => { if (!S.g.mute && (!AC || AC.state !== 'running')) ac(); }, {capture:true, passive:true}));
/* fontes dos títulos e animações já carregadas antes da primeira animação */
try{ ["800 40px 'Bricolage Grotesque'", "700 16px 'Schibsted Grotesk'", "800 16px 'Schibsted Grotesk'"].forEach(f => document.fonts && document.fonts.load(f)); }catch(_){}
function tone(o){
  const a = AC, t = a.currentTime + (o.delay || 0), dur = o.dur || .08;
  const osc = a.createOscillator(), g = a.createGain();
  osc.type = o.type || 'sine';
  osc.frequency.setValueAtTime(o.f, t);
  if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + dur);
  g.gain.setValueAtTime(.0001, t);
  g.gain.exponentialRampToValueAtTime(o.vol || .1, t + (o.att || .004));
  g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  let node = osc;
  if (o.lp){ const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; osc.connect(f); node = f; }
  node.connect(g).connect(master);
  osc.start(t); osc.stop(t + dur + .03);
}
function noise(o){
  const a = AC, t = a.currentTime + (o.delay || 0), dur = o.dur || .05;
  const src = a.createBufferSource(); src.buffer = noiseBuf;
  const f = a.createBiquadFilter(); f.type = o.ft || 'bandpass'; f.Q.value = o.q || 1;
  f.frequency.setValueAtTime(o.f || 3000, t);
  if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + dur);
  const g = a.createGain();
  g.gain.setValueAtTime(.0001, t);
  g.gain.exponentialRampToValueAtTime(o.vol || .1, t + (o.att || .003));
  g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t, Math.random() * .8); src.stop(t + dur + .03);
}
const rnd = (a, b) => a + Math.random() * (b - a);
const arp = (fs, o) => fs.forEach((f, i) => tone(Object.assign({f, delay: i * (o.step || .055)}, o)));
const PACKS = {
  suave:{
    key(){ tone({f:rnd(1050,1250), f2:850, dur:.045, vol:.05}); },
    del(){ tone({f:700, f2:480, dur:.045, vol:.04}); },
    enter(){ tone({f:660, dur:.09, vol:.05}); tone({f:990, dur:.12, vol:.04, delay:.05}); },
    start(){ noise({dur:.03, f:2600, vol:.05}); },
    draw(){ noise({dur:.04, f:3400, q:.8, vol:.018}); },
    show(){ tone({f:392, f2:784, dur:.26, vol:.07}); tone({f:587, f2:1175, dur:.24, vol:.04, delay:.06}); },
    back(){ tone({f:784, f2:392, dur:.22, vol:.06}); },
    ui(){ tone({f:880, type:'triangle', dur:.035, vol:.045}); },
    ring(){ tone({f:520, f2:780, dur:.1, vol:.06}); },
    clear(){ noise({dur:.28, f:1600, f2:500, ft:'lowpass', vol:.09, att:.03}); },
  },
  maquina:{
    key(){ noise({dur:.022, f:2600, q:1.5, vol:.2}); tone({f:140, type:'square', dur:.022, vol:.035, lp:600}); },
    del(){ noise({dur:.02, f:1700, vol:.12}); },
    enter(){ noise({dur:.03, f:2200, vol:.15}); tone({f:2093, dur:.4, vol:.06, delay:.03}); },
    start(){ noise({dur:.02, f:2000, vol:.08}); },
    draw(){ noise({dur:.035, f:5200, q:2, vol:.03}); },
    show(){ noise({dur:.3, f:700, f2:4200, q:2, vol:.1, att:.02}); tone({f:2093, dur:.4, vol:.05, delay:.28}); },
    back(){ noise({dur:.28, f:4200, f2:700, q:2, vol:.1, att:.02}); noise({dur:.03, f:900, vol:.14, delay:.26}); },
    ui(){ noise({dur:.016, f:3200, q:2, vol:.12}); },
    ring(){ tone({f:1400, type:'triangle', dur:.05, vol:.05}); },
    clear(){ noise({dur:.32, f:900, ft:'lowpass', vol:.11, att:.03}); },
  },
  arcade:{
    key(){ tone({f:rnd(880,1180), type:'square', dur:.03, vol:.035, lp:4000}); },
    del(){ tone({f:300, type:'square', dur:.04, vol:.035, lp:3000}); },
    enter(){ arp([660, 990], {type:'square', dur:.05, vol:.035, lp:4000}); },
    start(){ tone({f:600, type:'square', dur:.03, vol:.03, lp:3000}); },
    draw(){ tone({f:rnd(380,520), type:'square', dur:.02, vol:.014, lp:2500}); },
    show(){ arp([523, 659, 784, 1047], {type:'square', dur:.07, vol:.04, lp:5000}); },
    back(){ arp([1047, 784, 659, 523], {type:'square', dur:.07, vol:.035, lp:5000}); },
    ui(){ tone({f:1320, type:'square', dur:.028, vol:.025, lp:4000}); },
    ring(){ tone({f:660, f2:1320, type:'square', dur:.09, vol:.035, lp:4000}); },
    clear(){ tone({f:900, f2:90, type:'sawtooth', dur:.32, vol:.04, lp:3000}); },
  },
  bolhas:{
    key(){ tone({f:rnd(380,460), f2:rnd(950,1150), dur:.05, vol:.07}); },
    del(){ tone({f:900, f2:320, dur:.05, vol:.05}); },
    enter(){ tone({f:400, f2:1000, dur:.05, vol:.06}); tone({f:500, f2:1300, dur:.05, vol:.05, delay:.06}); },
    start(){ tone({f:300, f2:700, dur:.05, vol:.05}); },
    draw(){ tone({f:rnd(300,480), f2:rnd(600,900), dur:.03, vol:.022}); },
    show(){ [0,1,2,3].forEach(i => tone({f:350 + i*90, f2:900 + i*200, dur:.06, vol:.06, delay:i*.06})); },
    back(){ [0,1,2].forEach(i => tone({f:1100 - i*180, f2:400 - i*60, dur:.06, vol:.05, delay:i*.06})); },
    ui(){ tone({f:500, f2:1200, dur:.04, vol:.05}); },
    ring(){ tone({f:320, f2:1100, dur:.08, vol:.07}); },
    clear(){ [0,1,2,3,4].forEach(i => tone({f:rnd(300,600), f2:rnd(800,1400), dur:.04, vol:.04, delay:i*.035})); },
  },
  giz:{
    key(){ noise({dur:.04, f:rnd(3600,4600), q:3, vol:.12}); noise({dur:.02, f:1400, vol:.05}); },
    del(){ noise({dur:.08, f:1100, ft:'lowpass', vol:.07}); },
    enter(){ noise({dur:.03, f:1300, vol:.12}); },
    start(){ noise({dur:.03, f:1200, vol:.1}); },
    draw(){ noise({dur:.05, f:rnd(3300,4300), q:2.5, vol:.045}); },
    show(){ noise({dur:.03, f:1300, vol:.12}); noise({dur:.18, f:3800, q:2, vol:.06, delay:.04}); },
    back(){ noise({dur:.36, f:900, ft:'lowpass', vol:.09, att:.04}); },
    ui(){ noise({dur:.02, f:2400, vol:.07}); },
    ring(){ tone({f:700, type:'triangle', dur:.05, vol:.05}); },
    clear(){ noise({dur:.4, f:900, ft:'lowpass', vol:.1, att:.05}); },
  },
  neon:{
    key(){ tone({f:rnd(110,130), type:'sawtooth', dur:.05, vol:.03, lp:900}); noise({dur:.01, f:6000, vol:.05}); },
    del(){ tone({f:90, type:'sawtooth', dur:.05, vol:.03, lp:700}); },
    enter(){ noise({dur:.012, f:6000, vol:.07}); noise({dur:.012, f:6000, vol:.05, delay:.05}); },
    start(){ noise({dur:.012, f:6000, vol:.06}); },
    draw(){ tone({f:rnd(95,125), type:'sawtooth', dur:.03, vol:.012, lp:800}); },
    show(){ tone({f:60, f2:120, type:'sawtooth', dur:.4, vol:.05, lp:900, att:.08}); [0,.07,.16].forEach(d => noise({dur:.012, f:6500, vol:.06, delay:d})); },
    back(){ tone({f:120, f2:45, type:'sawtooth', dur:.3, vol:.045, lp:800}); },
    ui(){ noise({dur:.01, f:6000, vol:.05}); },
    ring(){ tone({f:220, f2:440, dur:.1, vol:.05}); },
    clear(){ tone({f:140, f2:40, type:'sawtooth', dur:.35, vol:.05, lp:900}); },
  },
};
function soundPack(){ const s = P().sound || 'auto'; return s === 'auto' ? (THEME_SND[P().theme] || 'suave') : s; }
function sfx(ev){
  if (S.g.mute) return;
  const pk = PACKS[soundPack()]; if (!pk || !pk[ev]) return;
  if (!ac()) return;
  try{ pk[ev](); }catch(_){}
}
const MUTE_I = {on:'<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>', off:'<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>'};
function updateMuteBtn(){ const b = $('#muteBtn'); b.innerHTML = svg(S.g.mute ? MUTE_I.off : MUTE_I.on, 1.8) + `<span>Som</span><small>${S.g.mute ? 'desligado' : 'ligado'}</small>`; b.classList.toggle('on', !S.g.mute && false); b.setAttribute('aria-label', S.g.mute ? 'Ativar som' : 'Silenciar'); }
$('#muteBtn').addEventListener('click', () => { S.g.mute = !S.g.mute; save(); updateMuteBtn(); if (!S.g.mute) sfx('ui'); if (win) syncSheet(); });
// toque discreto nos controles da interface
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('button,.sw,.pen');
  if (!b || b.id === 'showBtn' || b.id === 'muteBtn' || b.closest('#ringOv') || b.id === 'clearBtn') return;
  sfx('ui');
}, true);

/* ================= anel de atalhos (menu de contexto próprio) ================= */
const ringOv = $('#ringOv'), ringEl = $('#ring'), ringItemsEl = $('#ringItems'), ringCenter = $('#ringCenter');
const RG = {open:false, kind:null, items:[], hold:null, hot:-1, cx:0, cy:0, sub:null};
const RI = {
  undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  redo:'<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
  show:'<rect x="3" y="7" width="18" height="11" rx="2"/><path d="M8 3.5A8 8 0 0 1 16 4M14.5 2l1.6 2-2 1.4"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>',
  text:'<path d="M5 6V5h14v1M12 5v14M9 19h6"/>',
  back:'<path d="M15 18l-6-6 6-6"/>',
  play:'<path d="M8 5.5v13l10.5-6.5z"/>',
  pause:'<path d="M8.5 5v14M15.5 5v14"/>',
  stop:'<rect x="6.5" y="6.5" width="11" height="11" rx="2"/>',
  clock:'<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.6 1.8M9.5 2.5h5M12 2.5V6"/>',
  eye:'<path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
  check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  lockOpen:'<rect x="5" y="11" width="14" height="9.5" rx="2"/><path d="M8.5 11V8a3.5 3.5 0 0 1 6.8-1.2"/>',
  trophy:'<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7"/>',
};
function ringDefs(kind){
  const u = S.ui, h = H();
  if (kind === 'colors'){
    return [...PENS.map(c => ({label:'Cor', color: penColor(c), on: u.color === c, act(){ S.ui.color = c; if (u.tool === 'erase' || u.tool === 'del') S.ui.tool = 'pen'; save(); renderPanel(); }})),
      {label:'Voltar', icon:RI.back, sub:'draw'}];
  }
  const tool = k => ({label:TOOLS[k].l, icon:TOOLS[k].i, on: u.tool === k, act(){ S.ui.tool = k; save(); renderPanel(); }});
  if (kind === 'shapes') return [tool('line'), tool('rect'), tool('ellipse'), tool('marker'), {label:'Voltar', icon:RI.back, sub:'draw'}];
  if (kind === 'erasers') return [tool('erase'), tool('del'), {label:'Voltar', icon:RI.back, sub:'draw'}];
  if (kind === 'draw'){
    const inShapes = ['line','rect','ellipse','marker'].includes(u.tool), inErase = ['erase','del'].includes(u.tool);
    return [tool('pen'), tool('brush'), tool('spray'), tool('fill'),
      {label:'Formas', icon: inShapes ? TOOLS[u.tool].i : TOOLS.rect.i, on: inShapes, sub:'shapes'},
      {label:'Apagar', icon: inErase ? TOOLS[u.tool].i : TOOLS.erase.i, on: inErase, sub:'erasers'},
      {label:'Cores', color: penColor(u.color), sub:'colors'},
      {label:'Desfazer', icon:RI.undo, off: !h.u.length, act: undo},
      {label:'Refazer', icon:RI.redo, off: !h.r.length, act: redoAct}].concat(NET.role !== 'guest' ? [{label:'Cronômetro', icon:RI.clock, on: TM.run || TM.paused, sub:'timer'}] : []);
  }
  if (kind === 'timer'){
    const back = RG.base || 'text', canStart = !G || G.mode === 'fluxo';
    const L = [];
    if (TM.run) L.push({label:'Pausar', icon:RI.pause, act(){ pauseTimer(); }});
    else if (TM.paused) L.push({label:'Continuar', icon:RI.play, act(){ resumeTimer(); }});
    else L.push({label:'Iniciar ' + fmtT(S.g.timerDur*1000), icon:RI.play, off: !canStart, act(){ startTimer(S.g.timerDur * 1000); }});
    L.push({label:'+15 s', txt:'+15', stay:true, act(){ adjTimer(15); }});
    L.push({label:'−15 s', txt:'−15', stay:true, act(){ adjTimer(-15); }});
    if (!TM.run && !TM.paused) for (const sec of [30, 60, 90, 120, 180].filter(x => x !== S.g.timerDur)) L.push({label:'Iniciar ' + fmtT(sec*1000), txt: sec < 60 ? sec + 's' : fmtT(sec*1000).replace(':00',"'"), on: S.g.timerDur === sec, off: !canStart, act(){ S.g.timerDur = sec; save(); startTimer(sec * 1000); }});
    else L.push({label:'Cancelar tempo', icon:RI.stop, act: cancelTimer});
    L.push({label:'Voltar', icon:RI.back, sub: back});
    return L;
  }
  if (kind === 'react') return [...REACTS.map(e => ({label:'Reagir ' + e, emo:e, stay:true, act(){ sendReact(e); }})), {label:'Voltar', icon:RI.back, sub: RG.base || 'text'}];
  if (kind === 'more'){
    const L = [{label:'Tema', icon:UI.palette, act(){ openSheet('theme'); }}, {label:'Ajustes', icon:UI.sliders, act(){ openSheet('settings'); }}];
    if (NET.role) L.push({label:'Sala', icon:RI.user, act(){ openSheet('room', 'sala'); }});
    if (fsOK) L.push({label: fsEl() ? 'Sair da tela cheia' : 'Tela cheia', icon: fsEl() ? UI.fsOff : UI.fsOn, act(){ $('#fsBtn').click(); }});
    L.push({label:'Voltar', icon:RI.back, sub: RG.base || 'text'});
    return L;
  }
  const P0 = P(), boss = NET.role !== 'guest';
  if (!boss){
    // convidado: o que ele mais precisa durante a rodada, sem repetir os botões da tela
    const L = [{label:'Mostrar', icon:RI.show, act: present}];
    if (roomWriting() && revTogether() && !(NET.myReady && !canUndoReady())) L.push({label: NET.myReady ? 'Desfazer Pronto' : 'Pronto', icon: NET.myReady ? RI.undo : RI.check, on: NET.myReady, act(){ setReady(!NET.myReady); }});
    L.push({label:'Reagir', emo:'😂', sub:'react'});
    if (TM.run) L.push({label:'Pedir mais tempo', icon:RI.clock, off: Date.now() - (NET.askT || 0) < 20000, act: askMoreTime});
    if (roomWriting()) L.push({label:'Quem falta', icon:RI.user, act(){ const miss = roomPlayers().filter(r => !r.ready && !r.spect).map(r => r.name || 'Jogador'); toast(miss.length ? `Faltam: ${miss.join(', ')}` : 'Todos prontos!'); }});
    L.push({label:'Placar', icon:RI.trophy, act(){ openSheet('room', 'placar'); }});
    L.push({label:'Jogo', icon:'<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><circle cx="8.5" cy="8.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>', act(){ openSheet('room', 'modos'); }});
    L.push({label:'Limpar', icon:RI.trash, off: !(P0.text || P0.strokes.length), act(){ $('#clearBtn').click(); }});
    L.push({label:'Mais', icon:UI.sliders, sub:'more'});
    return L;
  }
  const list = [{label:'Mostrar', icon:RI.show, act: present}];
  if (lockMode) list.push({label:'Destravar quadro', icon:RI.lockOpen, act: unlockAll});
  if (TM.run) list.push({label:'Pausar tempo', icon:RI.pause, act(){ pauseTimer(); }});
  else if (TM.paused) list.push({label:'Continuar tempo', icon:RI.play, act(){ resumeTimer(); }});
  list.push({label:'Cronômetro', icon:RI.clock, on: TM.run || TM.paused, sub:'timer'});
  if (NET.role === 'host' && !G){
    if (NET.phase === 'writing') list.push({label:'Revelar todos', icon:RI.eye, act: revealAll});
    else list.push({label:'Nova rodada', icon:RI.redo, act: newRound});
  }
  if (NET.role) list.push({label:'Reagir', emo:'😂', sub:'react'});
  if (NET.role || G || S.profiles.length > 1) list.push({label:'Placar', icon:RI.trophy, act(){ openSheet('room', 'placar'); }});
  list.push({label:'Jogo', icon:'<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><circle cx="8.5" cy="8.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>', act(){ openSheet('room', 'modos'); }});
  list.push({label:'Limpar', icon:RI.trash, off: !(P0.text || P0.strokes.length), act(){ $('#clearBtn').click(); }});
  list.push({label:'Mais', icon:UI.sliders, sub:'more'});
  return list;
}
const RING_TITLE = {text:'Atalhos', draw:'Ferramentas', colors:'Cores', shapes:'Formas', erasers:'Apagar', timer:'Cronômetro', react:'Reagir', more:'Mais'};
function ringTitle(kind){
  if (kind === 'timer'){ const ms = TM.run ? tmLeft() : TM.paused ? TM.left : S.g.timerDur*1000; return fmtT(ms) + (TM.paused ? ' · pausado' : ''); }
  return RING_TITLE[kind] || 'Ferramentas';
}
function buildRing(kind, animate){
  if (kind === 'text' || kind === 'draw') RG.base = kind;
  RG.kind = kind; RG.items = ringDefs(kind); RG.hot = -1;
  const n = RG.items.length, R = n > 9 ? 90 : 84;
  ringItemsEl.innerHTML = RG.items.map((it, i) => {
    const a = (-90 + i * 360 / n) * Math.PI / 180;
    const st = `--x:${(Math.cos(a)*R).toFixed(1)}px;--y:${(Math.sin(a)*R).toFixed(1)}px;--i:${i};${it.color ? `background:${it.color};` : ''}${it.off ? 'opacity:.35;' : ''}`;
    return `<button class="ring-item${it.color ? ' color' : ''}${it.on ? ' on' : ''}" data-ri="${i}" style="${st}" aria-label="${it.label}">${it.icon ? svg(it.icon, 1.9) : it.emo ? `<b class="rtx emo">${it.emo}</b>` : it.txt ? `<b class="rtx">${it.txt}</b>` : ''}</button>`;
  }).join('');
  ringCenter.textContent = ringTitle(kind);
  if (animate !== false){ ringEl.classList.remove('open'); void ringEl.offsetWidth; requestAnimationFrame(() => ringEl.classList.add('open')); }
}
function openRing(x, y, kind, holdId){
  if (presenting) return;
  if (editing) txt.blur();
  const m = 132;
  RG.cx = Math.max(m, Math.min(innerWidth - m, x)); RG.cy = Math.max(m, Math.min(innerHeight - m, y));
  ringEl.style.left = RG.cx + 'px'; ringEl.style.top = RG.cy + 'px';
  ringEl.classList.remove('closing');
  ringOv.hidden = false; RG.open = true; RG.hold = holdId == null ? null : holdId;
  buildRing(kind);
  sfx('ring');
  if (navigator.vibrate) try{ navigator.vibrate(10); }catch(_){}
}
function closeRing(){
  if (!RG.open) return;
  RG.open = false; RG.hold = null;
  ringEl.classList.add('closing'); ringEl.classList.remove('open');
  setTimeout(() => { if (!RG.open) ringOv.hidden = true; }, 230);
}
function ringActivate(i){
  const it = RG.items[i]; if (!it || it.off) return;
  if (navigator.vibrate) try{ navigator.vibrate(6); }catch(_){}
  if (it.sub){ RG.hold = null; buildRing(it.sub); return; }
  if (it.stay){ RG.hold = null; it.act(); buildRing(RG.kind, false); return; }
  closeRing();
  setTimeout(() => it.act(), 10);
}
function ringHot(x, y){
  const dx = x - RG.cx, dy = y - RG.cy, d = Math.hypot(dx, dy);
  let hot = -1;
  if (d > 34 && d < 170){
    const n = RG.items.length, ang = (Math.atan2(dy, dx) * 180 / Math.PI + 90 + 360) % 360;
    hot = Math.round(ang / (360 / n)) % n;
  }
  if (hot !== RG.hot){
    RG.hot = hot;
    ringItemsEl.querySelectorAll('.ring-item').forEach((b, i) => b.classList.toggle('hot', i === hot));
    ringCenter.textContent = hot >= 0 ? RG.items[hot].label : ringTitle(RG.kind);
  }
}
document.addEventListener('pointermove', e => { if (RG.open && RG.hold === e.pointerId) ringHot(e.clientX, e.clientY); }, true);
document.addEventListener('pointerup', e => {
  if (!RG.open || RG.hold !== e.pointerId) return;
  RG.hold = null;
  if (RG.hot >= 0) ringActivate(RG.hot);
}, true);
ringOv.addEventListener('pointerdown', e => { if (RG.hold != null) return; const b = e.target.closest('.ring-item'); if (!b) closeRing(); });
ringOv.addEventListener('click', e => { const b = e.target.closest('.ring-item'); if (b && RG.hold == null) ringActivate(+b.dataset.ri); });
document.addEventListener('contextmenu', e => {
  const t = e.target;
  if (t.closest && (t.closest('input,textarea') || (editing && txt.contains(t)))) return;
  e.preventDefault();
  if (presenting || RG.open || lastPType !== 'mouse') return;
  if (board.contains(t) && !t.closest('.dpanel,.dfab') && !document.body.classList.contains('settings')) openRing(e.clientX, e.clientY, mode === 'draw' ? 'draw' : 'text');
}, true);
window.addEventListener('keydown', e => { if (e.key === 'Escape' && RG.open) closeRing(); });

/* ================= dock ================= */
function setMode(m){
  if (m === mode) return;
  mode = m;
  document.querySelectorAll('#modeSeg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m));
  board.classList.toggle('drawing', m === 'draw');
  if (m === 'draw' && editing) txt.blur();
  render();
}
$('#modeSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setMode(b.dataset.mode); });
function updateTools(){
  const p = P(), h = H();
  $('#undoBtn').disabled = !h.u.length;
  $('#redoBtn').disabled = !h.r.length;
  $('#clearBtn').disabled = !(p.text || p.strokes.length);
}

/* limpar com desfazer */
let toastT = 0;
function toast(msg, act, fn){
  $('#toastMsg').textContent = msg;
  const b = $('#toastAct'); b.textContent = act || ''; b.onclick = () => { fn && fn(); hideToast(); };
  $('#toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(hideToast, 4500);
}
function hideToast(){ $('#toast').classList.remove('on'); }
$('#clearBtn').addEventListener('click', () => {
  if (lockMode){ lockedMsg(); return; }
  if (readyLocked()){ readyMsg(); return; }
  const p = P(), snap = {text:p.text, strokes:p.strokes, ref:p.ref, h:H()};
  if (!snap.text && !snap.strokes.length) return;
  if (editing) txt.blur();
  layer.classList.remove('swap'); layer.classList.add('wipe');
  sfx('clear'); myStatus('erasing', 2500); setTimeout(myContentChanged, 260);
  setTimeout(() => {
    layer.classList.remove('wipe');
    p.text = ''; p.strokes = []; p.ref = null; hist[p.id] = {u:[], r:[]}; txt.textContent = '';
    save(); render();
    toast('Quadro limpo', 'Desfazer', () => { const q = P(); Object.assign(q, {text:snap.text, strokes:snap.strokes, ref:snap.ref}); hist[q.id] = snap.h; txt.textContent = q.text; save(); applyTheme(true); });
  }, 200);
});

/* toque no quadro */
/* toque: edita · dois toques: mostra · segurar: anel de atalhos */
let lastBoardTap = 0, lastBXY = [0,0], editT = 0, suppressClick = false, lpT = 0, lpXY = null, lastPType = 'touch';
document.addEventListener('pointerdown', e => { lastPType = e.pointerType || 'mouse'; suppressClick = false; }, true);
board.addEventListener('click', e => {
  if (presenting || suppressClick){ suppressClick = false; return; }
  if (document.body.classList.contains('settings')){ closeSheet(); return; }
  if (mode !== 'text' || e.target.closest('.dpanel,.dfab')) return;
  const now = performance.now();
  if (now - lastBoardTap < 340 && Math.hypot(e.clientX - lastBXY[0], e.clientY - lastBXY[1]) < 60){
    lastBoardTap = 0; clearTimeout(editT);
    if (editing) txt.blur();
    clearSelection(); wantShow(); return;
  }
  lastBoardTap = now; lastBXY = [e.clientX, e.clientY];
  if (editing){ if (!txt.contains(e.target)) startEditing(); return; }
  const x = e.clientX, y = e.clientY;
  clearTimeout(editT);
  // no iPhone o teclado só abre dentro do próprio toque; nos demais, espera-se um instante para ver se vem o segundo toque
  if (IOS) startEditing(x, y); else editT = setTimeout(() => startEditing(x, y), 300);
});
board.addEventListener('pointerdown', e => {
  // escrevendo, o toque longo em cima das letras continua sendo do sistema (selecionar); no resto do quadro abre o anel
  if (presenting || mode !== 'text' || e.button > 0 || e.target.closest('.dpanel,.dfab')) return;
  if (editing && txt.contains(e.target) && kbOpen) return;
  if (document.body.classList.contains('settings')) return;
  lpXY = [e.clientX, e.clientY];
  clearTimeout(lpT);
  lpT = setTimeout(() => { suppressClick = true; clearTimeout(editT); lastBoardTap = 0; openRing(lpXY[0], lpXY[1], 'text', e.pointerId); }, 480);
});
board.addEventListener('pointermove', e => { if (lpXY && Math.hypot(e.clientX - lpXY[0], e.clientY - lpXY[1]) > 10){ clearTimeout(lpT); lpXY = null; } });
['pointerup','pointercancel'].forEach(ev => board.addEventListener(ev, () => { clearTimeout(lpT); lpXY = null; }));
document.addEventListener('pointerdown', e => {
  if (editing && !board.contains(e.target) && !e.target.closest('.dock')) txt.blur();
});

/* ================= tela cheia ================= */
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
const fsOK = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
function updateFsBtn(){
  const b = $('#fsBtn'), on = !!fsEl();
  b.hidden = !fsOK;
  b.classList.toggle('on', on);
  b.innerHTML = svg(on ? UI.fsOff : UI.fsOn, 1.8) + `<span>${on ? 'Sair da tela cheia' : 'Tela cheia'}</span>`;
}
$('#fsBtn').addEventListener('click', () => {
  try{
    if (fsEl()){ const x = document.exitFullscreen || document.webkitExitFullscreen; const r = x.call(document); r && r.catch && r.catch(() => {}); }
    else { const el = document.documentElement, q = el.requestFullscreen || el.webkitRequestFullscreen; const r = q.call(el, {navigationUI:'hide'}); r && r.catch && r.catch(() => {}); }
  }catch(_){}
});
/* em tela cheia no celular, a edição fica travada em pé e a apresentação deitada */
const isPhone = () => Math.min(screen.width, screen.height) < 600;
function setOrientation(kind){
  const o = screen.orientation;
  if (!o || !o.lock || !fsEl() || document.body.classList.contains('ssplay')) return; // a vez do Super Senha trava deitado (ssFull)
  // o giro da apresentação é sempre o nosso (CSS); travar em pé evita que o sistema gire a tela por cima dele
  if (S.g.rotate && isPhone()) o.lock('portrait').catch(() => {});
  else try{ o.unlock(); }catch(_){}
}
/* escrever é sempre em pé: com o celular deitado fora da apresentação, o quadro fica espremido pelo teclado.
   O iPhone não deixa travar a tela, então aparece um aviso para virar (desenhar e mostrar continuam livres). */
const turnEl = document.createElement('div'); turnEl.className = 'turn'; turnEl.hidden = true;
turnEl.innerHTML = `<div class="turn-in"><div class="turn-ph"><i></i></div><b>Vire o celular em pé para escrever</b>
  <div class="nv-row"><button class="nbtn press" data-turn="draw">Desenhar deitado</button><button class="nbtn pri press" data-turn="show">Mostrar</button></div></div>`;
document.body.appendChild(turnEl);
turnEl.addEventListener('click', e => { const b = e.target.closest('[data-turn]'); if (!b) return; if (b.dataset.turn === 'draw') setMode('draw'); else present(); checkTurn(); });
function devLandscape(){
  const o = screen.orientation;
  if (o && o.type) return o.type.startsWith('landscape');
  if (typeof window.orientation === 'number') return Math.abs(window.orientation) === 90;
  return innerWidth > innerHeight;
}
function checkTurn(){
  const on = S.g.portraitWrite !== false && isPhone() && devLandscape() && !presenting && mode !== 'draw' && !(typeof LOB !== 'undefined' && LOB.open) && !document.body.classList.contains('ssplay'); // na vez do Super Senha o celular fica deitado de propósito
  if (on === !turnEl.hidden) return;
  turnEl.hidden = !on;
  if (on && editing) txt.blur();
}
addEventListener('orientationchange', () => setTimeout(checkTurn, 120));
if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', checkTurn);
addEventListener('resize', () => setTimeout(checkTurn, 60));
function onFsChange(){ updateFsBtn(); if (win) syncSheet(); if (fsEl()) setOrientation('portrait'); }
document.addEventListener('fullscreenchange', onFsChange);
document.addEventListener('webkitfullscreenchange', onFsChange);

/* ================= apresentação ================= */
let kbOpen = false, wakeLock = null, lastTap = 0, lastTapXY = [0,0], hintT = 0;
function hint(msg){ const h = $('#hint'); h.textContent = msg; h.classList.add('on'); clearTimeout(hintT); hintT = setTimeout(() => h.classList.remove('on'), 1600); }
/* desenho feito em pé (sem texto) não precisa girar: ocupa a tela em pé mesmo */
function uprightDrawing(){
  const p = P();
  if (S.g.rotAuto === false || S.ui.lay || p.text.trim() || !p.strokes.length) return false;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const st of p.strokes){ if (st.t === 'erase') continue; for (const q of st.p){ x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); } }
  return isFinite(x0) && (y1 - y0) > (x1 - x0) * 1.1;
}
/* quadro deitado: para desenhar na horizontal, com o celular virado */
const layOn = () => !!S.ui.lay && !presenting;
function applyLay(){
  document.body.classList.toggle('lay', !!S.ui.lay);
  $('#layBtn').classList.toggle('on', !!S.ui.lay);
  if (!S.ui.lay) return;
  const st = $('.stage'), w = st.clientWidth - 24, h = st.clientHeight;
  board.style.setProperty('--lw', h + 'px'); board.style.setProperty('--lh', w + 'px');
  board.style.setProperty('--lr', S.g.rotDir === 'left' ? '90deg' : '-90deg');
}
new ResizeObserver(() => { if (S.ui.lay) applyLay(); }).observe($('.stage'));
$('#layBtn').addEventListener('click', e => {
  e.stopPropagation();
  S.ui.lay = !S.ui.lay; save(); applyLay(); render(); sfx('ui');
  toast(S.ui.lay ? 'Quadro deitado: vire o celular para desenhar' : 'Quadro em pé');
});
function placePresent(){
  const vw = window.innerWidth, vh = window.innerHeight;
  const rot = S.g.rotate && vh > vw && !uprightDrawing();
  board.style.width = (rot ? vh : vw) + 'px';
  board.style.height = (rot ? vw : vh) + 'px';
  board.style.setProperty('--rot', rot ? (S.g.rotDir === 'left' ? '90deg' : '-90deg') : '0deg');
  rotOverlays(presenting && rot ? (S.g.rotDir === 'left' ? '90deg' : '-90deg') : null);
}
/* com o quadro deitado na apresentação, avisos, balões e reações giram junto, para ler na mesma direção */
const rotLayer = document.createElement('div'); rotLayer.className = 'rotlayer'; rotLayer.hidden = true; document.body.appendChild(rotLayer);
const rotHome = new Map();
function rotOverlays(rot){
  const els = ['#toast', '#bals', '#rx', '#rbar', '#hint'].map(q => $(q)).concat([bigEl]).filter(Boolean);
  if (rot){
    els.forEach(el => { if (!rotHome.has(el)) rotHome.set(el, [el.parentNode, el.nextSibling]); rotLayer.appendChild(el); });
    rotLayer.style.cssText = `width:${innerHeight}px;height:${innerWidth}px;transform:translate(-50%,-50%) rotate(${rot})`;
    rotLayer.hidden = false;
  } else {
    for (const [el, [par, nx]] of rotHome){ if (nx && nx.parentNode === par) par.insertBefore(el, nx); else par.appendChild(el); }
    rotHome.clear(); rotLayer.hidden = true;
  }
}
/* prévia da transição no próprio quadro (sem entrar na apresentação) */
let pvT = 0;
function previewTrans(){
  if (presenting) return;
  const tr = transId();
  clearTimeout(pvT);
  board.classList.remove('pv', 'enter', ...TRANS.map(x => 't-' + x[0]));
  if (tr === 'none') return;
  void board.offsetWidth;
  board.classList.add('pv', 't-' + tr);
  if (tr === 'pow' || tr === 'heart') genShapes(board.offsetWidth, board.offsetHeight);
  if (isJsTrans(tr) && usesDomText()){ writeRows = lineRects(); txt.style.clipPath = 'path("M0 0Z")'; runWrite(tr, false); }
  board.classList.add('enter');
  sfx('show');
  pvT = setTimeout(() => { board.classList.remove('pv', 'enter', ...TRANS.map(x => 't-' + x[0])); txt.style.clipPath = ''; }, 1600);
}
/* polígonos gerados para Explosão (estrela de gibi) e Coração */
/* máscaras de Explosão e Coração em pixels, sempre na proporção certa (sem esticar) */
const shapeStyle = document.createElement('style'); document.head.appendChild(shapeStyle);
function genShapes(W, Hh){
  const cx = W/2, cy = Hh/2, hd = Math.hypot(W, Hh)/2;
  const pts = (fn, n, sc) => Array.from({length:n}, (_, i) => { const [x, y] = fn(i, n); return `${(cx + x*sc).toFixed(1)}px ${(cy + y*sc).toFixed(1)}px`; }).join(',');
  const star = (i, n) => { const a = i / n * Math.PI * 2 - Math.PI/2, r = i % 2 ? .5 : 1; return [Math.cos(a)*r, Math.sin(a)*r]; };
  const heart = (i, n) => { const t = i / n * Math.PI * 2; return [16*Math.sin(t)**3/16, -(13*Math.cos(t) - 5*Math.cos(2*t) - 2*Math.cos(3*t) - Math.cos(4*t))/16 + .08]; };
  // escala final: a parte mais estreita da forma já cobre a tela inteira
  const starEnd = hd / .5 * 1.02, heartEnd = hd * 1.85;
  shapeStyle.textContent = `@keyframes tr-pow{0%{clip-path:polygon(${pts(star, 24, 0)});transform:var(--T) scale(1.06)}100%{clip-path:polygon(${pts(star, 24, starEnd)});transform:var(--T)}}
@keyframes tr-heart{0%{clip-path:polygon(${pts(heart, 56, 0)})}100%{clip-path:polygon(${pts(heart, 56, heartEnd)})}}`;
}
genShapes(innerHeight, innerWidth);

/* escrita à mão (Giz / Escrita): revela linha por linha; no giz, solta pó */
const fxCv = $('#fxCv'), fctx = fxCv.getContext('2d');
let writeRaf = 0, parts = [], partRaf = 0;
function lineRects(){
  const base = txt.getBoundingClientRect(), r = document.createRange();
  r.selectNodeContents(txt);
  const rows = [];
  for (const q of r.getClientRects()){
    if (q.width < 1) continue;
    const y = q.top - base.top, row = rows.find(o => Math.abs(o.y - y) < q.height * .5);
    if (row){ row.x0 = Math.min(row.x0, q.left - base.left); row.x1 = Math.max(row.x1, q.right - base.left); row.h = Math.max(row.h, q.height); }
    else rows.push({y, h:q.height, x0:q.left - base.left, x1:q.right - base.left});
  }
  return rows.sort((a, b) => a.y - b.y);
}
function sizeFx(){ fxCv.width = Math.round(bw*dpr); fxCv.height = Math.round(bh*dpr); fctx.setTransform(dpr,0,0,dpr,0,0); }
function clearFx(){ fctx.setTransform(1,0,0,1,0,0); fctx.clearRect(0, 0, fxCv.width, fxCv.height); fctx.setTransform(dpr,0,0,dpr,0,0); }
function stopDust(){ parts = []; cancelAnimationFrame(partRaf); partRaf = 0; clearFx(); }
function dustLoop(){
  clearFx();
  parts = parts.filter(q => (q.life -= 16) > 0);
  for (const q of parts){ q.vy += .045; q.x += q.vx; q.y += q.vy; fctx.globalAlpha = Math.min(1, q.life/260) * q.a; fctx.fillStyle = q.c; fctx.beginPath(); fctx.arc(q.x, q.y, q.r, 0, 6.283); fctx.fill(); }
  fctx.globalAlpha = 1;
  partRaf = parts.length ? requestAnimationFrame(dustLoop) : 0;
  if (!parts.length) clearFx();
}
function spawnDust(x, y, h, n){
  const c = E('ink');
  for (let i = 0; i < n; i++) parts.push({x: x + (Math.random()-.5)*4, y: y + (Math.random()-.2)*h, vx:(Math.random()-.5)*1.1, vy:-Math.random()*.7, r: .6 + Math.random()*1.8, life: 380 + Math.random()*520, a: .35 + Math.random()*.5, c});
  if (!partRaf) partRaf = requestAnimationFrame(dustLoop);
}
let writeRows = null;
function measureWriteRows(){
  // mede com o quadro sem rotação (os retângulos do navegador já viriam girados)
  const rot = board.style.getPropertyValue('--rot');
  board.style.setProperty('--rot', '0deg');
  writeRows = lineRects();
  board.style.setProperty('--rot', rot);
}
function runWrite(kind, reverse, done){
  cancelAnimationFrame(writeRaf);
  const rows = writeRows || [];
  if (!rows.length){ done && done(); return; }
  sizeFx();
  const total = rows.reduce((t, r) => t + (r.x1 - r.x0), 0) || 1;
  const dur = reverse ? Math.min(650, 260 + rows.length*90) : Math.min(1500, 420 + rows.length*230);
  const ox = txtBox.offsetLeft + txt.offsetLeft, oy = txtBox.offsetTop + txt.offsetTop;
  const pad = Math.max(...rows.map(r => r.h)) * .25;
  const t0 = performance.now(), rtl = txt.style.textAlign === 'right';
  const step = now => {
    let k = Math.min(1, (now - t0) / dur);
    const e = reverse ? 1 - k : k;
    let budget = e * total, path = '', tip = null;
    for (const r of rows){
      const w = r.x1 - r.x0, show = Math.max(0, Math.min(w, budget)); budget -= w;
      if (show <= 0) continue;
      const x = rtl ? r.x1 - show : r.x0 - pad;
      path += `M${x.toFixed(1)} ${(r.y - pad).toFixed(1)}h${(show + (show >= w ? pad*2 : pad)).toFixed(1)}v${(r.h + pad*2).toFixed(1)}h${(-(show + (show >= w ? pad*2 : pad))).toFixed(1)}Z`;
      if (show < w) tip = {x: ox + r.x0 + show, y: oy + r.y, h: r.h};
    }
    txt.style.clipPath = path ? `path('${path}')` : 'path("M0 0Z")';
    if (kind === 'chalk' && tip) spawnDust(tip.x, tip.y + tip.h*.15, tip.h*.7, reverse ? 2 : 4);
    if (k < 1) writeRaf = requestAnimationFrame(step);
    else { if (!reverse) txt.style.clipPath = ''; done && done(); }
  };
  writeRaf = requestAnimationFrame(step);
}
const isJsTrans = tr => (tr === 'write' || tr === 'chalk');
const usesDomText = () => !isLed() && E('anim') !== 'roll' && !!P().text.trim();

/* apresentação: prepara tudo escondido, espera o giro real da tela e só então anima */
const nextFrames = n => new Promise(r => { const f = () => (--n <= 0 ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); });
let presentSeq = 0;
async function present(){
  if (presenting) return;
  if (editing) txt.blur();
  hideToast(); closeSheet(); closeRing();
  clearSelection();
  txt.contentEditable = 'false';
  const seq = ++presentSeq;
  presenting = true; leaving = false; presentAt = performance.now(); lastTap = 0;
  document.body.classList.remove('back', 'settled');
  document.body.classList.add('presenting');
  let tr = transId();
  const p0 = P();
  comp = (p0.text.trim() && p0.strokes.length && p0.ref && E('anim') !== 'roll') ? {w: p0.ref.w, h: p0.ref.h} : null;
  if (isJsTrans(tr) && (!usesDomText() || comp)) tr = 'sweep';
  board.dataset.tr = tr;
  board.classList.remove('leave', 'enter', ...TRANS.map(x => 't-' + x[0]));
  board.classList.add('present', 'prep', 't-' + tr);
  if (seq !== presentSeq || !presenting) return;
  placePresent();
  applyComp();
  render();
  if (comp) fitComp();
  if (isJsTrans(tr)){ measureWriteRows(); txt.style.clipPath = 'path("M0 0Z")'; }
  if ((S.g.cover || forceCover) && !forceUncover) showCover(); else hideCover(false);
  forceUncover = false; forceCover = false; renderMode();
  if (NET.role && !revTogether() && NET.phase === 'writing'){ if (NET.role === 'host') netBroadcast({k:'act', id: myId(), s:'show'}); else hostSend({k:'st', s:'show'}); }
  await nextFrames(2);
  if (seq !== presentSeq || !presenting) return;
  presentAt = performance.now();
  enterFx(tr);
  if (!coverOn) hint('Toque duas vezes para voltar');
  if (navigator.vibrate) try{ navigator.vibrate(12); }catch(_){}
  try{ navigator.wakeLock && navigator.wakeLock.request('screen').then(w => wakeLock = w, () => {}); }catch(_){}
}
/* Pixelar: blocos de verdade (filtro SVG) que vão afinando até a imagem nítida; na saída, o contrário.
   Só nos navegadores de base Chromium: lá o filtro roda na placa de vídeo. Firefox e Safari calculam esse filtro
   (feTile/feMorphology) no processador, na tela inteira e a cada passo: a animação trava por segundos.
   Neles a pixelação é feita com blocos desenhados num canvas por cima do quadro, que custa quase nada. */
const PX_SVG = !!navigator.userAgentData;
let pxT = 0, pxRaf = 0, pxCv = null;
function pxClear(){ clearTimeout(pxT); cancelAnimationFrame(pxRaf); if (pxCv) pxCv.remove(); board.style.filter = ''; }
function pixelBlocks(out){
  cancelAnimationFrame(pxRaf);
  const w = board.offsetWidth, h = board.offsetHeight; if (!w || !h) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (!pxCv){ pxCv = document.createElement('canvas'); pxCv.className = 'pxcv'; }
  if (pxCv.parentNode !== board) board.appendChild(pxCv);
  pxCv.width = Math.round(w * dpr); pxCv.height = Math.round(h * dpr);
  const c = pxCv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const n = Math.max(10, Math.round(Math.min(w, h) / 22)), cols = Math.ceil(w / n), rows = Math.ceil(h / n);
  const bg = E('bg'), ink = E('ink'), cells = [];
  // cada bloco troca num momento próprio: sorteio + uma varredura em diagonal, como um sprite se formando
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) cells.push([x * n, y * n, Math.random() * .55 + (x / cols + y / rows) / 2 * .45]);
  const dur = out ? 360 : 620, t0 = performance.now();
  const draw = now => {
    const p = Math.min(1, (now - t0) / dur);
    c.clearRect(0, 0, w, h);
    c.fillStyle = bg;
    for (const [x, y, k] of cells) if (out ? p > k : p < k) c.fillRect(x, y, n + .5, n + .5);
    // a borda que está trocando acende na cor do texto
    c.fillStyle = ink; c.globalAlpha = .5;
    for (const [x, y, k] of cells) if (Math.abs(p - k) < .05) c.fillRect(x, y, n + .5, n + .5);
    c.globalAlpha = 1;
    if (p < 1) pxRaf = requestAnimationFrame(draw); else if (!out) pxCv.remove();
  };
  draw(t0);
}
function pixelFx(out){
  const fl = document.getElementById('pxfl'), co = document.getElementById('pxco'), mo = document.getElementById('pxmo');
  clearTimeout(pxT);
  if (!PX_SVG) return pixelBlocks(out);
  if (!fl){ return; }
  const m = Math.min(board.offsetWidth, board.offsetHeight) || 400, k = Math.max(1, m / 400);
  const steps = (out ? [4, 9, 16, 26, 40] : [40, 26, 16, 10, 6, 3]).map(n => Math.round(n * k));
  let i = 0;
  const tick = () => {
    if (i >= steps.length){ if (!out) board.style.filter = ''; return; }
    const n = steps[i++], h = Math.floor(n / 2);
    fl.setAttribute('x', h); fl.setAttribute('y', h); co.setAttribute('width', n); co.setAttribute('height', n); mo.setAttribute('radius', h);
    board.style.filter = 'url(#pxf)';
    pxT = setTimeout(tick, out ? 72 : 92);
  };
  tick();
}
/* a transição de entrada escolhida pelo jogador (também usada quando o anfitrião vira as cartas) */
function enterFx(tr){
  if (tr === 'pow' || tr === 'heart') genShapes(board.offsetWidth, board.offsetHeight);
  board.classList.remove('prep');
  sfx('show');
  const settle = ms => { clearTimeout(enterT); enterT = setTimeout(() => { board.classList.remove('enter'); document.body.classList.add('settled'); setTimeout(() => { if (presenting) fxProbe(); }, 400); }, ms); };
  if (tr === 'none'){ document.body.classList.add('settled'); }
  else {
    board.classList.remove('enter'); void board.offsetWidth;
    board.classList.add('enter');
    if (isJsTrans(tr)){ runWrite(tr, false); settle(400); }
    else settle(1000);
  }
  if (tr === 'pixel') pixelFx(false);
  if (tr === 'spin' || tr === 'pow' || tr === 'heart' || tr === 'iris'){
    // giro: o texto entra depois do quadro; explosão e coração: só quando o recorte já abriu (antes apareciam pedaços soltos de letras)
    const k = 'intro-' + (tr === 'spin' ? (T().intro || 'pop') : 'pop'), d = tr === 'spin' ? 'intro-delay' : 'intro-late';
    layer.className = 'layer'; void layer.offsetWidth; layer.classList.add(k, d);
    setTimeout(() => layer.classList.remove(k, d), 1600);
  }
}
async function replayEnter(){
  const tr = board.dataset.tr || 'none', seq = presentSeq;
  document.body.classList.remove('settled');
  board.classList.add('prep');
  if (isJsTrans(tr)){ measureWriteRows(); txt.style.clipPath = 'path("M0 0Z")'; }
  await nextFrames(2);
  if (seq !== presentSeq || !presenting) return;
  enterFx(tr);
  revealBurst();
  setTimeout(() => { if (presenting) hint('Toque duas vezes para voltar'); }, 1200);
}
let leaving = false, backT = 0, enterT = 0;
function transId(){
  if (!S.g.intro) return 'none';
  const t = P().trans || 'auto';
  return t === 'auto' ? (T().trans || 'spin') : t;
}
function exitPresent(){
  if (!presenting || leaving) return;
  $('#hint').classList.remove('on');
  clearTimeout(enterT);
  sfx('back');
  const tr = board.dataset.tr || 'none';
  document.body.classList.remove('settled');
  board.classList.remove('enter');
  if (tr === 'none' || board.classList.contains('prep')){ finishExit(); return; }
  leaving = true;
  // escrita e giz: depois de apagar, o quadro vazio esmaece em vez de sumir de uma vez
  if (isJsTrans(tr)){ runWrite(tr, true, () => { const an = board.animate ? board.animate([{opacity:1},{opacity:0}], {duration:200, easing:'ease-in', fill:'forwards'}) : null; setTimeout(() => { finishExit(); if (an) an.cancel(); }, 200); }); return; }
  if (tr === 'pixel') pixelFx(true);
  void board.offsetWidth; board.classList.add('leave');
  setTimeout(finishExit, 390);
}
/* composição: o conteúdo é montado no tamanho da edição e escalado para caber na tela deitada */
const compEl = $('#comp');
function applyComp(){
  if (!comp){ compEl.classList.remove('on'); compEl.style.width = compEl.style.height = compEl.style.transform = ''; return; }
  compEl.classList.add('on'); compEl.style.width = comp.w + 'px'; compEl.style.height = comp.h + 'px'; compEl.style.transform = 'none';
}
function fitComp(){
  const p = P();
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const add = (a, b, c, d) => { x0 = Math.min(x0, a); y0 = Math.min(y0, b); x1 = Math.max(x1, c); y1 = Math.max(y1, d); };
  // texto: linhas reais, medidas sem rotação
  const rot = board.style.getPropertyValue('--rot'); board.style.setProperty('--rot', '0deg');
  const rows = isLed() ? [] : lineRects();
  board.style.setProperty('--rot', rot);
  const tx = txtBox.offsetLeft + txt.offsetLeft, ty = txtBox.offsetTop + txt.offsetTop;
  if (rows.length) rows.forEach(r => add(tx + r.x0, ty + r.y, tx + r.x1, ty + r.y + r.h));
  else { const fr = frame(); add(fr.x, fr.y, fr.x + fr.w, fr.y + fr.h); }
  for (const st of p.strokes){ if (st.t === 'erase') continue; const r = (st.s || 1)/2; for (const q of st.p) add(q[0]-r, q[1]-r, q[0]+r, q[1]+r); }
  const pad = Math.min(comp.w, comp.h) * .03; x0 -= pad; y0 -= pad; x1 += pad; y1 += pad;
  const pf = frame(true), w = x1 - x0, h = y1 - y0;
  const k = Math.min(pf.w / w, pf.h / h, 3);
  compEl.style.transform = `translate(${(pf.x + (pf.w - w*k)/2 - x0*k).toFixed(1)}px, ${(pf.y + (pf.h - h*k)/2 - y0*k).toFixed(1)}px) scale(${k.toFixed(4)})`;
}
async function finishExit(){
  if (NET.role === 'host' && NET.veil) unveilAll();
  hideCover(false); setTimeout(renderMode, 50); if (typeof refitVV === 'function') refitVV();
  if (NET.role === 'host' && !revTogether() && !G) setTimeout(() => toast('Todos já mostraram?', 'Nova rodada', newRound), 700);
  if (comp){ comp = null; applyComp(); }
  presentSeq++;
  cancelAnimationFrame(writeRaf); txt.style.clipPath = ''; stopDust(); pxClear();
  leaving = false;
  presenting = false;
  board.classList.remove('present', 'enter', 'leave', 'prep', ...TRANS.map(x => 't-' + x[0]));
  board.style.width = board.style.height = ''; board.style.removeProperty('--rot'); rotOverlays(null);
  document.body.classList.remove('presenting', 'settled');
  try{ wakeLock && wakeLock.release(); }catch(_){} wakeLock = null;
  setOrientation('portrait');
  render();
  if (S.g.intro){
    document.body.classList.remove('back'); void document.body.offsetWidth; document.body.classList.add('back');
    clearTimeout(backT); backT = setTimeout(() => document.body.classList.remove('back'), 520);
  }
  if (S.g.editMsg){ const m = $('#backmsg'); replay(m, 'on'); clearTimeout(m._t); m._t = setTimeout(() => m.classList.remove('on'), 1240); }
}
function ripple(x, y){ const r = document.createElement('span'); r.className = 'ripple'; r.style.left = x + 'px'; r.style.top = y + 'px'; document.body.appendChild(r); setTimeout(() => r.remove(), 520); }
board.addEventListener('pointerup', e => {
  if (!presenting || leaving) return;
  const now = performance.now();
  clearSelection();
  if (now - presentAt < 450) return;
  ripple(e.clientX, e.clientY);
  if (coverOn && NET.veil){
    // revelação pelo anfitrião: só ele vira as cartas; o convidado ainda pode sair com dois toques
    if (NET.role === 'host'){ if (now - presentAt > 800){ unveilAll(); lastTap = 0; } return; }
    if (now - lastTap < 380 && Math.hypot(e.clientX - lastTapXY[0], e.clientY - lastTapXY[1]) < 90){ lastTap = 0; exitPresent(); return; }
    lastTap = now; lastTapXY = [e.clientX, e.clientY]; hint('Quem revela é o anfitrião'); return;
  }
  if (coverOn){ hideCover(true); lastTap = 0; presentAt = now; return; }
  if (now - lastTap < 380 && Math.hypot(e.clientX - lastTapXY[0], e.clientY - lastTapXY[1]) < 90){ lastTap = 0; exitPresent(); return; }
  lastTap = now; lastTapXY = [e.clientX, e.clientY];
  hint('Toque duas vezes para voltar');
});
['pointerdown', 'mousedown'].forEach(ev => $('#dock').addEventListener(ev, e => { if (editing && e.target.closest('button')) e.preventDefault(); }));
/* o dock nunca pode passar da tela: se não couber, fica compacto (sem cortar texto) */
let dockKey = '';
function fitDock(force){
  const d = $('#dock'); if (!d) return;
  // só mede de novo quando o conteúdo ou a largura mudaram (medir força o navegador a recalcular a página inteira)
  if (document.body.classList.contains('inmode') && !force) return;
  const k = d.textContent + '|' + innerWidth; if (k === dockKey && !force) return; dockKey = k;
  d.classList.remove('tight');
  if (d.scrollWidth > d.clientWidth + 1) d.classList.add('tight');
}
addEventListener('resize', () => setTimeout(() => { fitDock(true); if (typeof modeEl !== 'undefined') modeEl.dataset.placed = ''; }, 50));
const hostTimerGate = () => NET.role === 'host' && revModeNow() === 'timer' && NET.phase === 'writing' && !TM.run && (!G || (G.mode === 'fluxo' && G.phase === 'write'));
$('#showBtn').addEventListener('click', e => {
  // começar (ou continuar) o tempo vale para o botão inteiro, inclusive o contador
  if (hostTimerGate()){ if (TM.paused) resumeTimer(); else startTimer(S.g.timerDur * 1000); return; }
  if (e.target.closest('.cnt') && roomWriting()){
    const miss = roomPlayers().filter(r => !r.ready && !r.spect).map(r => r.name || 'Jogador');
    toast(miss.length ? `Faltam: ${miss.join(', ')}` : 'Todos prontos!'); return;
  }
  if (NET.role === 'host' && !revTogether() && G && G.mode === 'fluxo' && G.phase === 'write' && NET.phase === 'writing'){
    const busy = roomPlayers().filter(r => r.id !== myId() && ['typing','drawing','erasing'].includes(r.st)).length;
    if (NET.confirmT && Date.now() - NET.confirmT < 4000){ NET.confirmT = 0; collectAll(); return; }
    NET.confirmT = Date.now(); toast(busy ? `${busy} ainda ${busy === 1 ? 'está escrevendo' : 'estão escrevendo'}. Toque de novo para conferir` : 'Toque de novo para conferir as respostas'); return;
  }
  wantShow();
});
window.addEventListener('resize', () => { if (presenting){ placePresent(); if (comp){ render(); fitComp(); } } });
window.addEventListener('keydown', e => { if (e.key === 'Escape' && presenting) exitPresent(); });

/* ================= janelas ================= */
const sheetBody = $('#sheetBody');
let win = null, tab = 'tema';
const TABS = [['tema','Tema'],['texto','Texto'],['efeitos','Efeitos'],['fundo','Fundo']];
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const pressed = b => `aria-pressed="${!!b}"`;
const tg = (attr, on) => `<button class="tg" role="switch" ${attr} aria-checked="${!!on}"></button>`;
/* temas com ajustes próprios: o botão com a chave inglesa (ao lado das variações) abre um painel por cima
   da lista de temas. Fecha no X, tocando fora ou puxando para baixo; o quadro continua visível em cima,
   então o texto de exemplo mostra cada ajuste na hora */
const WRENCH = '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>';
let ttOpen = false, ttT = 0;
const ttPanel = $('#ttPanel'), ttScrim = $('#ttScrim');
function renderTT(){
  const tt = win === 'theme' && tab === 'tema' && THEME_TOOLS[P().theme];
  if (!ttOpen || !tt){ ttOpen = false; ttHide(); return; }
  clearTimeout(ttT);
  $('#ttTitle').textContent = 'Ajustes do ' + T().l;
  setHTML($('#ttIc'), svg(WRENCH, 2));
  morph($('#ttBody'), tt(P()));
  if (ttPanel.hidden || ttPanel.classList.contains('out')){
    ttPanel.classList.remove('out'); ttScrim.classList.remove('out'); ttPanel.style.transform = ''; ttPanel.hidden = ttScrim.hidden = false;
  }
}
function ttHide(){
  if (ttPanel.hidden || ttPanel.classList.contains('out')) return;
  ttPanel.classList.add('out'); ttScrim.classList.add('out');
  clearTimeout(ttT); ttT = setTimeout(() => { ttPanel.hidden = ttScrim.hidden = true; ttPanel.classList.remove('out'); ttScrim.classList.remove('out'); ttPanel.style.transform = ''; }, 220);
}
const ttClose = () => { ttOpen = false; ttHide(); };
// puxar o painel para baixo (pela alça ou pelo título) também fecha
function ttDrag(){
  let d = null;
  ttPanel.addEventListener('pointerdown', e => { if (e.button > 0 || !e.target.closest('.ttp-grab,.ttp-head') || e.target.closest('button')) return; d = {y: e.clientY, t: e.timeStamp, id: e.pointerId, dy: 0}; try{ ttPanel.setPointerCapture(e.pointerId); }catch(_){} });
  ttPanel.addEventListener('pointermove', e => { if (!d || e.pointerId !== d.id) return; d.dy = Math.max(0, e.clientY - d.y); ttPanel.style.transition = 'none'; ttPanel.style.transform = `translateY(${d.dy}px)`; });
  const end = e => { if (!d || e.pointerId !== d.id) return; const v = d.dy / Math.max(1, e.timeStamp - d.t), close = d.dy > 70 || (d.dy > 24 && v > .5); d = null; ttPanel.style.transition = ''; if (close) ttClose(); else ttPanel.style.transform = ''; };
  ttPanel.addEventListener('pointerup', end); ttPanel.addEventListener('pointercancel', end);
  $('#ttClose').addEventListener('click', ttClose);
  ttScrim.addEventListener('click', ttClose);
}
const rollSpeedRow = p => `<div class="f-row"><span class="f-lb">Velocidade</span><span class="f-val" id="rsVal">${p.rollSpeed}</span></div>
      <div class="f-row" style="min-height:34px"><input type="range" id="rsIn" min="1" max="10" step="1" value="${p.rollSpeed}" style="--p:${(p.rollSpeed-1)/9*100}%"></div>`;
const THEME_TOOLS = {
  led: p => `
    <div class="f-stack"><span class="f-lb">Exibição</span>${seg('anim', [['none','Parado'],['roll','Letreiro rolando']], E('anim') === 'roll' ? 'roll' : 'none')}</div>
    ${E('anim') === 'roll' ? `<div class="f-stack"><span class="f-lb">Velocidade <b id="rsVal">${p.rollSpeed}</b></span><input type="range" id="rsIn" min="1" max="10" step="1" value="${p.rollSpeed}" style="--p:${(p.rollSpeed-1)/9*100}%"></div>
    <div class="f-stack"><span class="f-lb">Tamanho <b id="rzVal">${p.rollSize}%</b></span><input type="range" id="rzIn" min="30" max="100" step="1" value="${p.rollSize}" style="--p:${(p.rollSize-30)/70*100}%"></div>` : ''}
    <div class="f-stack"><span class="f-lb">Letra</span>${seg('mxf', [['matrix','Fina'],['matrixb','Grossa']], E('font') === 'matrixb' ? 'matrixb' : isMx() ? 'matrix' : '')}</div>
    <div class="f-stack"><span class="f-lb">Densidade</span>${seg('dens', [['low','Baixa'],['med','Média'],['high','Alta']], p.ledDensity)}</div>
    <div class="f-stack"><span class="f-lb">Ponto</span>${seg('shape', [['round','Redondo'],['square','Quadrado']], p.ledShape)}</div>`,
  caderno: p => `
    <div class="f-stack"><span class="f-lb">Pauta</span>${seg('ruling', [['wide','Larga'],['med','Média'],['fine','Estreita']], p.ruling || 'med')}</div>
    <div class="f-stack"><span class="f-lb">Margem</span>${seg('nomargin', [['0','Com margem'],['1','Sem margem']], p.noMargin ? '1' : '0')}</div>`,
  neon: p => `
    <div class="f-stack"><span class="f-lb">Brilho <b id="glowVal">${E('glow')}</b></span><input type="range" id="glowIn" min="0" max="100" step="1" value="${E('glow')}" style="--p:${E('glow')}%"></div>
    <div class="f-stack"><span class="f-lb">Letreiro</span>${seg('anim', [['none','Aceso'],['flicker','Piscando'],['roll','Rolando']], ['flicker','roll'].includes(E('anim')) ? E('anim') : 'none')}</div>
    ${E('anim') === 'roll' ? `<div class="f-stack"><span class="f-lb">Velocidade <b id="rsVal">${p.rollSpeed}</b></span><input type="range" id="rsIn" min="1" max="10" step="1" value="${p.rollSpeed}" style="--p:${(p.rollSpeed-1)/9*100}%"></div>` : ''}`,
};
function seg(name, opts, cur){ return `<div class="seg" data-seg="${name}">${opts.map(([v,l]) => `<button data-v="${v}" ${pressed(v === cur)}>${l}</button>`).join('')}</div>`; }
function swatchRow(list, curVal, kind){
  const c = String(curVal).toLowerCase(), inList = list.includes(c);
  return `<div class="swatches">` + list.map(v => `<button class="sw" data-${kind}="${v}" style="background:${v}" ${pressed(v === c)} aria-label="Cor"></button>`).join('') +
    `<label class="sw custom" ${pressed(!inList)} style="--c:${curVal}"><span></span><input type="color" data-custom="${kind}" value="${curVal}"></label></div>`;
}
function themePreview(tk, vi, small){
  const t = THEMES[tk], v = t.v[vi] || t.v[0], f = FONTS[t.font];
  const L = textLook(tk, v.ink, t.glow/100, {gs: typeof t.grad === 'function' ? Object.assign(t.grad(v), {anim:false}) : null, bg:v.bg, v});
  const flt = (L.filter || '').replace('url(#chalk)', '').trim();
  const style = `color:${L.color};text-shadow:${L.sh.length ? L.sh.join(',') : 'none'};${L.bgImage ? `background-image:${L.bgImage};-webkit-background-clip:text;background-clip:text;` : ''}${flt ? `filter:${flt};` : ''}font-family:${f.f.replace(/"/g,'')};font-weight:${f.w}`;
  const vars = `--hl:${lum(v.bg) > .4 ? '.55' : '.035'};--bg:${v.bg};--ink:${v.ink};--c1:${v.c1 || v.ink};--c2:${v.c2 || v.ink};--c3:${v.c3 || v.ink}`;
  const dots = t.r === 'led' ? `<span class="dots">${ledMini(v.ink, small)}</span>` : '';
  return `<span class="tpv${t.r === 'led' ? ' led' : ''}" data-theme="${tk}" style="${vars}"><span class="bgfx"></span><span class="noise"></span><span class="scan"></span>${dots}<span class="aa" style="${style}">${t.upper ? 'AA' : 'Aa'}</span></span>`;
}
function ledMini(ink, small){
  const A = ['01110','10001','11111','10001','10001'], s = small ? 3.2 : 4.4, w = 11*s, h = 5*s;
  let c = '';
  const glyphs = [A, A];
  glyphs.forEach((g, gi) => g.forEach((row, y) => [...row].forEach((b, x) => { if (b === '1') c += `<circle cx="${(gi*6 + x + .5)*s}" cy="${(y+.5)*s}" r="${s*.38}" fill="${ink}"/>`; })));
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="filter:drop-shadow(0 0 ${s*.8}px ${ink})">${c}</svg>`;
}
function gradEditor(p){
  const g = p.grad, n = g.stops.length;
  const custom = g.stops.length <= 3 ? g.stops : [g.stops[0], g.stops[Math.floor(n/2)], g.stops[n-1]];
  return `
    <div class="grid3">${GRADS.map((q, i) => `<button class="gchip press" data-gp="${i}" ${pressed(g.preset === i)}><span class="gs" style="background-image:linear-gradient(90deg,${q.s.join(',')})">Abc</span><span class="lb">${q.n}</span></button>`).join('')}</div>
    <div class="f-stack" style="margin-top:16px"><span class="f-lb">Personalizado</span>
      <div class="gedit">${custom.map((c, i) => `<label class="sw custom" style="--c:${c}"><span></span><input type="color" data-gstop="${i}" value="${c}"></label>`).join('')}
        <span class="gbar" style="background:linear-gradient(90deg,${g.stops.join(',')})"></span></div></div>
    <div class="f-stack"><span class="f-lb">Cores</span>${seg('gcount', [['2','Duas'],['3','Três']], String(Math.min(3, custom.length)))}</div>
    <div class="f-stack"><span class="f-lb">Direção</span>${seg('gdir', [['h','Horizontal'],['v','Vertical'],['d','Diagonal']], g.dir)}</div>
    <div class="f-row" style="margin-top:8px"><span class="f-lb">Animar</span>${tg('data-gtoggle="anim"', g.anim)}</div>
    ${g.anim ? `<div class="f-stack"><span class="f-lb">Velocidade da animação</span>${seg('gspeed', [['6','Lenta'],['3','Média'],['1.4','Rápida']], String(g.speed || 3))}</div>` : ''}`;
}
function winHTML(){
  if (win === 'pv') return pvHTML();
  const p = P();
  if (win === 'player'){
    // cartão primeiro: é assim que os outros te veem nos jogos. Nome, cor e ícone juntos, sem nada escondido lá embaixo.
    const ac = /^#[0-9a-f]{6}$/i.test(p.accent || '') ? p.accent : '#ffad2a';
    return `
    <div class="sec me-sec" style="--c:${ac};--oc:${lum(ac) > .78 ? '#161616' : '#fff'}"><div class="me-card">
        <span class="me-av" id="meAv">${avatarHTML(p)}</span>
        <div class="me-f"><label class="me-lb" for="nameIn">Seu nome</label><input class="txt-in" id="nameIn" maxlength="16" placeholder="Como te chamam?" autocomplete="off" enterkeyhint="done" value="${esc(p.name)}"></div></div>
      <div class="me-step"><span class="me-k">Cor</span><div class="swatches me-sw">${ACCENTS.map(a => `<button class="sw" data-accent="${a}" style="background:${a}" ${pressed(a === p.accent)} aria-label="Cor"></button>`).join('')}<label class="sw swc" ${pressed(!ACCENTS.includes(p.accent))} style="--c:${p.accent}" aria-label="Cor personalizada"><input type="color" id="accCustom" value="${ac}"></label></div></div>
      <div class="me-step"><span class="me-k">Ícone</span><div class="icons">
        <button class="icon-pick press" data-icon="" ${pressed(!p.icon)} aria-label="Sem ícone, só a inicial"><span class="none">${esc(((p.name || 'J').trim()[0] || 'J').toUpperCase())}</span></button>
        ${Object.keys(ICONS).map(k => `<button class="icon-pick press" data-icon="${k}" ${pressed(p.icon === k)}>${svg(ICONS[k], 1.9)}</button>`).join('')}</div></div>
      <div class="f-row" style="margin-top:10px"><span class="f-lb">Mostrar meu nome no quadro</span>${tg('data-ptg="showName"', p.showName)}</div></div>
    <div class="sec"><div class="sec-t">Jogadores neste aparelho</div>${fsub('Para revezar o mesmo celular. Cada um guarda nome, cor, ícone e tema.')}<div class="profiles" style="margin-top:10px">
      ${S.profiles.map(q => `<button class="pchip press" data-pid="${q.id}" ${pressed(q.id === p.id)}><span class="pi" style="color:${q.accent}">${iconHTML(q)}</span>${esc(q.name || 'Jogador')}</button>`).join('')}
      <button class="pchip add press" id="addProfile">${svg(UI.plus, 2.2)}Novo</button></div>
      ${S.profiles.length > 1 ? '<button class="delbtn" id="delProfile">Excluir este jogador</button>' : ''}</div>`;
  }
  if (win === 'theme' && tab === 'tema'){
    const t = T(), tt = THEME_TOOLS[p.theme];
    return `
    <div class="sticky"><div class="sec-t vrow"><span>Variações · ${t.l}</span><span class="vrow-r">${themeCustomized(p, p.theme) ? '<button class="link-btn press" id="resetTheme">Restaurar</button>' : ''}${tt ? `<button class="tt-open press" id="ttBtn" aria-haspopup="dialog">${svg(WRENCH, 2)}<span>Ajustes</span></button>` : ''}</span></div><div class="vars">
      ${t.v.map((v, i) => `<button class="vcard press" data-variant="${i}" ${pressed(i === p.variant)}>${themePreview(p.theme, i, true)}<span class="lb">${v.n}</span></button>`).join('')}</div></div>

    <div class="sec"><div class="sec-t">Temas</div><div class="grid3">
      ${THEME_ORDER.map(k => `<button class="tcard press" data-theme-pick="${k}" ${pressed(k === p.theme)}>${themePreview(k, k === p.theme ? p.variant : 0)}<span class="lb">${THEMES[k].l}${themeCustomized(p, k) ? '<i class="tdot" aria-label="Personalizado"></i>' : ''}</span></button>`).join('')}</div></div>
    <div class="sec">${fsub('Fonte, cores, efeitos e fundo do tema escolhido ficam nas abas acima. Cada tema guarda os próprios ajustes.')}<button class="wide-btn press" id="resetTheme" style="margin-top:10px">Restaurar padrões do tema</button></div>`;
  }
  if (win === 'theme' && tab === 'texto') return `
    <div class="sec"><div class="sec-t">Fonte</div><div class="grid3">
      ${Object.entries(FONTS).filter(([k, f]) => !f.ledOnly || isLed()).map(([k,f]) => `<button class="font-card press" data-font="${k}" ${pressed(k === E('font'))}><span class="aa" style="font-family:${f.f.replace(/"/g,'')};font-weight:${f.w}">Aa</span><span class="lb">${f.l}</span></button>`).join('')}</div></div>
    <div class="sec"><div class="sec-t">Cor</div>
      ${seg('gmode', [['solid','Sólida'],['grad','Gradiente']], p.gradOn ? 'grad' : 'solid')}
      <div style="margin-top:14px">${p.gradOn ? gradEditor(p) : swatchRow(INKS, E('ink'), 'ink')}</div></div>
    <div class="sec">
      <div class="f-row"><span class="f-lb">Caixa alta</span>${tg('data-ptg="upper"', E('upper'))}</div>
      <div class="f-stack"><span class="f-lb">Alinhamento</span>${seg('align', [['center','Centro'],['left','Esquerda']], p.align)}</div></div>`;
  if (win === 'theme' && tab === 'efeitos') return `
    <div class="sec">
      <div class="f-row"><span class="f-lb">Brilho</span><span class="f-val" id="glowVal">${E('glow')}</span></div>
      <div class="f-row" style="min-height:34px"><input type="range" id="glowIn" min="0" max="100" step="1" value="${E('glow')}" style="--p:${E('glow')}%"></div>
      <div class="f-row" style="margin-top:6px"><span class="f-lb">Contorno</span>${tg('data-ptg="outline"', p.outline)}</div>
      <div class="f-row"><span class="f-lb">Sombra</span>${tg('data-ptg="shadow"', p.shadow)}</div></div>
    <div class="sec"><div class="sec-t">Transição ao mostrar</div><div class="opt-grid" data-seg="trans">
      ${TRANS.map(([v,l]) => `<button class="press" data-v="${v}" ${pressed(v === (p.trans || 'auto'))}>${v === 'auto' ? `Do tema<small>${(TRANS.find(x => x[0] === (T().trans || 'spin')) || ['', 'Giro'])[1]}</small>` : l}</button>`).join('')}</div>
      ${!S.g.intro ? '<div class="f-row" style="min-height:0;margin-top:10px"><span class="f-lb" style="font-size:13px;color:var(--tx3)">Transições desligadas em Ajustes</span></div>' : ''}</div>
    <div class="sec"><div class="sec-t">Animação</div><div class="opt-grid" data-seg="anim">
      ${ANIMS.map(([v,l]) => `<button class="press" data-v="${v}" ${pressed(v === E('anim'))}>${l}</button>`).join('')}</div></div>
    ${E('anim') === 'roll' ? `<div class="sec"><div class="sec-t">Rolagem</div>
      ${rollSpeedRow(p)}
      <div class="f-row" style="margin-top:6px"><span class="f-lb">Altura do texto</span><span class="f-val" id="rzVal">${p.rollSize}%</span></div>
      <div class="f-row" style="min-height:34px"><input type="range" id="rzIn" min="30" max="100" step="1" value="${p.rollSize}" style="--p:${(p.rollSize-30)/70*100}%"></div>
      <div class="f-row" style="margin-top:6px"><span class="f-lb">Sem margem</span>${tg('data-ptg="rollTight"', p.rollTight)}</div></div>` : ''}
    ${isLed() ? `<div class="sec"><div class="sec-t">Painel LED</div>
      <div class="f-stack"><span class="f-lb">Densidade</span>${seg('dens', [['low','Baixa'],['med','Média'],['high','Alta']], p.ledDensity)}</div>
      <div class="f-stack"><span class="f-lb">Ponto</span>${seg('shape', [['round','Redondo'],['square','Quadrado']], p.ledShape)}</div></div>` : ''}`;
  if (win === 'theme' && tab === 'fundo') return `
    <div class="sec"><div class="sec-t">Cor</div>${swatchRow(BGS, E('bg'), 'bg')}</div>
    ${T().flat ? '' : `<div class="sec"><div class="f-row"><span class="f-lb">${isLed() ? 'Pontos apagados e vinheta' : 'Textura do tema'}</span>${tg('data-ptg="texture"', p.texture)}</div></div>`}`;
  return `
    <div class="sec"><div class="sec-t">Aparência</div>
      <div class="f-stack"><span class="f-lb">Cores da interface</span>${seg('scheme', [['auto','Automático'],['light','Claro'],['dark','Escuro']], S.g.scheme === 'light' || S.g.scheme === 'dark' ? S.g.scheme : 'auto')}</div>
      <div class="f-stack"><span class="f-lb">Efeitos animados</span>${seg('fx', [['auto','Automático'],['full','Completos'],['lite','Leves']], S.g.fx === 'full' || S.g.fx === 'lite' ? S.g.fx : 'auto')}</div>
      ${fsub(S.g.fx === 'lite' ? 'Fundos animados ficam parados e os painéis sem desfoque. Mais leve para o aparelho.' : S.g.fx === 'full' ? 'Tudo ligado, mesmo que o aparelho engasgue.' : fxSlowDev() ? 'Este aparelho engasgou com os efeitos, então eles estão leves aqui. Escolha Completos para ligar tudo.' : 'Ficam leves sozinhos se o aparelho engasgar.')}
      ${innerWidth >= 900 ? `<div class="f-stack"><span class="f-lb">Painéis</span>${seg('panes', [['side','Ao lado'],['center','No centro']], S.g.panes === 'center' ? 'center' : 'side')}</div>` : ''}</div>
    <div class="sec"><div class="sec-t">Lousa</div>
      <div class="f-row"><span class="f-lb">Girar ao mostrar</span>${tg('data-gtg="rotate"', S.g.rotate)}</div>
      <div class="f-row"><span class="f-lb">Desenhos em pé não giram</span>${tg('data-gtg="rotAuto"', S.g.rotAuto !== false)}</div>
      <div class="f-stack"><span class="f-lb">Sentido do giro</span>${seg('rot', [['left','Esquerda'],['right','Direita']], S.g.rotDir)}</div>
      <div class="f-row" style="margin-top:8px"><span class="f-lb">Animações de transição</span>${tg('data-gtg="intro"', S.g.intro)}</div>
      <div class="f-row"><span class="f-lb">Aviso ao voltar</span>${tg('data-gtg="editMsg"', S.g.editMsg)}</div>
      <div class="f-row"><span class="f-lb">Escrever só com o celular em pé</span>${tg('data-gtg="portraitWrite"', S.g.portraitWrite !== false)}</div></div>
    <div class="sec"><div class="sec-t">Som</div>
      <div class="opt-grid" data-seg="sound">${SOUNDS.map(([v,l]) => `<button class="press" data-v="${v}" ${pressed(v === (p.sound || 'auto'))}>${v === 'auto' ? `Do tema<small>${(SOUNDS.find(x => x[0] === (THEME_SND[p.theme] || 'suave')) || ['','Suave'])[1]}</small>` : l}</button>`).join('')}</div>
      <div class="f-row" style="margin-top:10px"><span class="f-lb">Mudo</span>${tg('data-gtg="mute"', S.g.mute)}</div>
      <div class="f-row"><span class="f-lb">Volume</span><span class="f-val" id="volVal">${Math.round(S.g.vol*100)}</span></div>
      <div class="f-row" style="min-height:34px"><input type="range" id="volIn" min="5" max="100" step="1" value="${Math.round(S.g.vol*100)}" style="--p:${(Math.round(S.g.vol*100)-5)/95*100}%"></div></div>
    ${balloonsHTML()}
    ${S.g.dev ? devHTML() + labHTML() : ''}
    <div class="sec" id="verSec">${fsub('Lousa · versão 125')}</div>`;
}
let bumpSel = null;
let lastSheetHTML = '';
function syncSheet(fade){
  if (!win) return;
  document.body.dataset.gtab = win === 'room' ? gtab : '';
  const st = sheetBody.scrollTop;
  $('#sheetTitle').textContent = {player:'Jogador', theme:'Tema', settings:'Ajustes', room: NET.role ? 'Sala' : 'Jogar', pv:'Resumo da partida'}[win];
  const tabs = $('#tabs');
  tabs.hidden = win !== 'theme' && win !== 'room';
  if (win === 'theme') tabs.innerHTML = TABS.map(([k,l]) => `<button data-tab="${k}" ${pressed(k === tab)}>${l}</button>`).join('');
  if (win === 'room') tabs.innerHTML = GTABS.map(([k,l]) => `<button data-tab="${k}" ${pressed(k === gtab)}>${l}</button>`).join('');
  if (fade && sheetBody.scrollTop) sheetBody.scrollTop = 0;
  const html = win === 'room' ? gameHTML() : winHTML();
  // nada mudou: deixa a tela como está (redesenhar reinicia as animações e parece que a folha "atualizou")
  if (!fade && html === lastSheetHTML && sheetBody.firstChild){ renderTT(); bumpSel = null; return; }
  lastSheetHTML = html; sheetBody.innerHTML = html;
  if (fade){ const gp = sheetBody.querySelector('.gpick'); if (gp) gp.classList.add('ani'); }
  afterGameRender();
  renderTT();
  // conteúdo novo: com a classe já presente, os elementos novos animam sozinhos (sem forçar layout)
  if (fade) sheetBody.classList.add('fade');
  else {
    sheetBody.classList.remove('fade');
    sheetBody.scrollTop = st;
    if (bumpSel){ try{ const el = sheetBody.querySelector(bumpSel); if (el) el.classList.add('bump'); }catch(_){} }
  }
  bumpSel = null;
}
/* Sala e jogos são uma janela só, com abas: openSheet('room', 'placar') abre direto na aba */
function openSheet(w, gt){
  if (editing) txt.blur();
  hideToast();
  const open = win === w && document.body.classList.contains('settings');
  if (open && (!gt || gt === gtab)){ closeSheet(); return; }
  if (gt) gtab = gt;
  if (open){ syncSheet(true); return; }
  if (w === 'theme' && win !== 'theme') tab = 'tema';
  win = w; document.body.dataset.win = w; document.body.classList.add('settings'); document.body.classList.toggle('float', w === 'room' || w === 'player' || w === 'pv'); syncSheet(true); render();
  if (w !== 'room') modeMin = modeMin || !!G; renderMode();
}
function closeSheet(){ ttOpen = false; ttPanel.hidden = ttScrim.hidden = true; document.body.classList.remove('settings', 'float'); win = null; document.body.dataset.win = ''; render(); setTimeout(renderMode, 0); if (typeof refitVV === 'function') refitVV(); const n = $('#nameIn'); n && n.blur(); }
$('#tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (!b) return; if (win === 'room') gtab = b.dataset.tab; else tab = b.dataset.tab; syncSheet(true); });
function changed(anim){ save(); applyTheme(anim); syncSheet(); myContentChanged(); announceMe(); }
function switchProfile(id){ if (editing) txt.blur(); S.active = id; txt.textContent = P().text; changed(true); renderScoreTag();
  announceMe(); }
/* cada tema guarda os próprios ajustes: trocar de tema mostra o padrão dele (ou o que você já ajustou nele) */
const OVK = ['font','ink','bg','glow','anim','upper','outline','shadow','gradOn','grad','texture','ruling','noMargin'];
const ovDefaults = () => ({font:null, ink:null, bg:null, glow:null, anim:null, upper:null, outline:false, shadow:false, gradOn:false, texture:true, ruling:null, noMargin:false, grad:{stops:GRADS[0].s.slice(), dir:'h', anim:false, preset:0, speed:3}});
function themeCustomized(p, key){
  const src = key === p.theme ? p : (p.tc && p.tc[key]);
  if (!src) return false;
  const d = ovDefaults();
  return OVK.some(k => k === 'grad' ? (src.gradOn && JSON.stringify(src.grad) !== JSON.stringify(d.grad)) : src[k] !== undefined && src[k] !== d[k]);
}
function switchTheme(p, key){
  p.tc = p.tc || {};
  const cur = {variant: p.variant}; OVK.forEach(k => cur[k] = JSON.parse(JSON.stringify(p[k] === undefined ? null : p[k])));
  if (themeCustomized(p, p.theme) || p.variant) p.tc[p.theme] = cur; else delete p.tc[p.theme];
  const saved = p.tc[key];
  Object.assign(p, ovDefaults(), {variant: 0}, saved ? JSON.parse(JSON.stringify(saved)) : {});
  p.theme = key;
}
function resetTheme(p){ Object.assign(p, ovDefaults()); if (p.tc) delete p.tc[p.theme]; }

let delArmed = 0;
function sheetClick(e){
  const t = e.target.closest('button'); if (!t) return;
  if ((win === 'room' || win === 'settings') && gameClick(t)) return;
  const dk = Object.keys(t.dataset)[0];
  if (dk){ const attr = 'data-' + dk.replace(/[A-Z]/g, m => '-' + m.toLowerCase()); const sg = t.closest('[data-seg]');
    bumpSel = (sg ? `[data-seg="${sg.dataset.seg}"] ` : '') + `[${attr}="${CSS.escape(t.dataset[dk])}"]`; }
  const p = P(), d = t.dataset;
  if (d.pid){ if (d.pid !== p.id) switchProfile(d.pid); return; }
  if (t.id === 'addProfile'){
    const used = S.profiles.map(q => q.accent);
    const np = newProfile('Jogador ' + (S.profiles.length + 1), ACCENTS.find(a => !used.includes(a)) || ACCENTS[S.profiles.length % ACCENTS.length]);
    np.theme = p.theme; np.variant = p.variant; S.profiles.push(np); switchProfile(np.id);
    setTimeout(() => { const n = $('#nameIn'); if (n){ n.focus(); n.select(); } }, 40);
    return;
  }
  if (t.id === 'delProfile'){
    if (!t.classList.contains('armed')){ t.classList.add('armed'); t.textContent = 'Toque de novo para excluir'; clearTimeout(delArmed); delArmed = setTimeout(() => { t.classList.remove('armed'); t.textContent = 'Excluir este jogador'; }, 3000); return; }
    S.profiles = S.profiles.filter(q => q.id !== p.id); switchProfile(S.profiles[0].id); return;
  }
  if (t.id === 'resetTheme'){ resetTheme(p); changed(true); return; }
  if (t.id === 'ttBtn'){ ttOpen = true; renderTT(); return; }
  if ('icon' in d){ p.icon = d.icon || null; changed(); return; }
  if (d.accent){ p.accent = d.accent; changed(); return; }
  if (d.themePick){ if (d.themePick !== p.theme){ switchTheme(p, d.themePick); changed(true); } return; }
  if (d.variant != null){ p.variant = +d.variant; p.ink = p.bg = p.glow = null; changed(true); return; }
  if (d.font){ p.font = d.font; changed(); return; }
  if (d.ink){ p.ink = d.ink; changed(); return; }
  if (d.bg){ p.bg = d.bg; changed(); return; }
  if (d.ptg){ const k = d.ptg; p[k] = !(k === 'upper' ? E('upper') : p[k]); changed(); return; }
  if (d.gtg){ S.g[d.gtg] = !S.g[d.gtg]; if (d.gtg === 'mute') updateMuteBtn(); if (d.gtg === 'showScore') renderScoreTag(); changed(); return; }
  if (d.gp != null){ const q = GRADS[+d.gp]; Object.assign(p.grad, {stops:q.s.slice(), preset:+d.gp}); p.gradOn = true; changed(); return; }
  if (d.gtoggle){ p.grad[d.gtoggle] = !p.grad[d.gtoggle]; changed(); return; }
  const sg = t.closest('[data-seg]');
  if (sg && d.v){
    const k = sg.dataset.seg, v = d.v;
    if (k === 'anim') p.anim = v; else if (k === 'align') p.align = v; else if (k === 'dens') p.ledDensity = v;
    else if (k === 'shape') p.ledShape = v; else if (k === 'mxf') p.font = v; else if (k === 'ruling') p.ruling = v; else if (k === 'nomargin') p.noMargin = v === '1'; else if (k === 'rot'){ S.g.rotDir = v; applyLay(); }
    else if (k === 'gmode') p.gradOn = v === 'grad';
    else if (k === 'trans'){ p.trans = v; setTimeout(previewTrans, 60); }
    else if (k === 'dur') S.g.timerDur = +v;
    else if (k === 'netmode') S.g.netMode = v;
    else if (k === 'scheme') S.g.scheme = v;
    else if (k === 'fx'){ S.g.fx = v; if (v === 'full') try{ localStorage.removeItem(FX_KEY); }catch(_){} }
    else if (k === 'panes') S.g.panes = v;
    else if (k === 'peek'){ setSecret(v === '0'); }
    else if (k === 'tick'){ S.g.tick = v; if (NET.role === 'host') pushRoster(); if (v !== 'off') timerTick(1); }
    else if (k === 'tendsnd'){ S.g.tEndSnd = v; if (NET.role === 'host') pushRoster(); if (ac()) endSound(v); }
    else if (k === 'tsnd'){ S.g.tSnd = v; if (NET.role === 'host') pushRoster(); if (ac()) tickSound(v, .8, 2); }
    else if (k === 'tickfrom'){ S.g.tickFrom = +v; if (NET.role === 'host') pushRoster(); }
    else if (k === 'rvl'){ S.g.rvl = v; if (NET.role === 'host') pushRoster(); }
    else if (k === 'rvlfx'){ S.g.rvlFx = v; if (NET.role === 'host') pushRoster(); }
    else if (k === 'revmode'){ S.g.revMode = v; if (v === 'each') resetReady(); if (NET.role === 'host') pushRoster(); updateRoomUI(); }
    else if (k === 'tend'){ S.g.tEnd = v; if (NET.role === 'host') pushRoster(); }
    else if (k === 'lockw'){ S.g.lockW = v; if (NET.role === 'host') pushRoster(); }
    else if (k === 'balf'){ S.g.balF = +v; if (+v) setTimeout(() => balloon({id:'demo', name:'Exemplo', accent:P().accent, icon:P().icon}, 'typing', true), 80); }
    else if (k === 'sound'){ p.sound = v; setTimeout(() => sfx('show'), 60); }
    else if (k === 'gdir') p.grad.dir = v;
    else if (k === 'gspeed') p.grad.speed = +v;
    else if (k === 'gcount'){
      const s = p.grad.stops, a = s[0], z = s[s.length-1];
      p.grad.stops = v === '2' ? [a, z] : [a, s.length >= 3 ? s[Math.floor(s.length/2)] : mix(a, z, .5), z];
      p.grad.preset = null;
    }
    changed();
  }
}
sheetBody.addEventListener('click', sheetClick);
ttPanel.addEventListener('click', e => { if (e.target.closest('#ttBody')) sheetClick(e); });
ttDrag();
sheetBody.addEventListener('change', e => { if (e.target.id === 'accCustom') syncSheet(); });
sheetBody.addEventListener('toggle', e => { if (e.target.dataset && e.target.dataset.fold === 't') foldT = e.target.open; }, true);
function sheetInput(e){
  const t = e.target, p = P();
  if (t.id === 'accCustom'){ p.accent = t.value; t.parentNode.style.setProperty('--c', t.value); const mc = sheetBody.querySelector('.me-sec'); if (mc){ mc.style.setProperty('--c', t.value); mc.style.setProperty('--oc', lum(t.value) > .78 ? '#161616' : '#fff'); } save(); applyTheme(); announceMe(); return; }
  if (t.id === 'nameIn' || t.id === 'nameIn2'){ p.name = t.value; save(); applyTheme(); const chip = sheetBody.querySelector(`.pchip[data-pid="${p.id}"]`); if (chip) chip.lastChild.textContent = t.value || 'Jogador'; const av = $('#meAv'); if (av && !p.icon) av.textContent = ((t.value || 'J').trim()[0] || 'J').toUpperCase(); const nn = sheetBody.querySelector('.icon-pick .none'); if (nn) nn.textContent = ((t.value || 'J').trim()[0] || 'J').toUpperCase(); announceMe(); return; }
  if (t.id === 'glowIn'){ p.glow = +t.value; t.style.setProperty('--p', t.value + '%'); $('#glowVal').textContent = t.value; save(); applyTheme(); return; }
  if (t.id === 'volIn'){ S.g.vol = +t.value/100; t.style.setProperty('--p', (t.value-5)/95*100 + '%'); $('#volVal').textContent = t.value; if (master) master.gain.value = S.g.vol; save(); return; }
  if (t.id === 'rsIn'){ p.rollSpeed = +t.value; t.style.setProperty('--p', (t.value-1)/9*100 + '%'); $('#rsVal').textContent = t.value; save(); render(); return; }
  if (t.id === 'rzIn'){ p.rollSize = +t.value; t.style.setProperty('--p', (t.value-30)/70*100 + '%'); $('#rzVal').textContent = t.value + '%'; save(); render(); return; }
  if (t.dataset.gstop != null){
    const g = p.grad, i = +t.dataset.gstop;
    if (g.stops.length > 3){ const n = g.stops.length; g.stops = [g.stops[0], g.stops[Math.floor(n/2)], g.stops[n-1]]; }
    g.stops[i] = t.value; g.preset = null;
    t.parentNode.style.setProperty('--c', t.value);
    const bar = sheetBody.querySelector('.gbar'); if (bar) bar.style.background = `linear-gradient(90deg,${g.stops.join(',')})`;
    save(); applyTheme(); return;
  }
  if (t.dataset.custom){ p[t.dataset.custom] = t.value; t.parentNode.style.setProperty('--c', t.value); save(); applyTheme(); }
}
sheetBody.addEventListener('input', sheetInput);
ttPanel.addEventListener('input', sheetInput);
sheetBody.addEventListener('change', e => { if (e.target.id === 'volIn') sfx('key'); if (e.target.dataset.custom || e.target.dataset.gstop != null) syncSheet(); });
sheetBody.addEventListener('keydown', e => { if (e.target.id === 'nameIn' && e.key === 'Enter') e.target.blur(); });
$('#themeBtn').addEventListener('click', () => openSheet('theme'));
$('#gameBtn').addEventListener('click', () => openSheet('room', 'modos'));
$('#roomBtn').addEventListener('click', () => openSheet('room', 'sala'));
$('#scrim').addEventListener('click', () => closeSheet());
$('#settingsBtn').addEventListener('click', () => openSheet('settings'));
$('#playerBtn').addEventListener('click', () => openSheet('player'));
$('#doneBtn').addEventListener('click', closeSheet);
/* folha do celular: arrastar a alça ou o título para baixo fecha (um puxão rápido também) */
(() => {
  const sh = $('#sheet'); let d = null;
  sh.addEventListener('pointerdown', e => {
    if (innerWidth >= 900 || e.button > 0 || e.target.closest('button,input,textarea,label,select,.tabs,.sheet-body,.ttp,.ttp-scrim')) return;
    d = {y: e.clientY, t: e.timeStamp, id: e.pointerId, dy: 0};
    try{ sh.setPointerCapture(e.pointerId); }catch(_){}
  });
  sh.addEventListener('pointermove', e => {
    if (!d || e.pointerId !== d.id) return;
    d.dy = Math.max(0, e.clientY - d.y);
    if (d.dy > 3){ sh.classList.add('drag'); sh.style.transform = `translateY(${d.dy}px)`; }
  });
  const end = e => {
    if (!d || e.pointerId !== d.id) return;
    const v = d.dy / Math.max(1, e.timeStamp - d.t), close = d.dy > 110 || (d.dy > 30 && v > .6);
    d = null; sh.classList.remove('drag');
    sh.style.transition = 'transform .26s cubic-bezier(.25,.9,.3,1)';
    sh.style.transform = close ? 'translateY(110%)' : '';
    setTimeout(() => { if (close) closeSheet(); sh.style.transition = ''; sh.style.transform = ''; }, close ? 230 : 280);
  };
  sh.addEventListener('pointerup', end); sh.addEventListener('pointercancel', end);
})();
/* seletores em pílula e abas: a pílula desliza até a opção escolhida, inclusive quando a tela é redesenhada
   (lembra onde estava cada seletor e parte de lá) */
const SEGX = new Map();
let segRaf = 0;
function segScan(){
  segRaf = 0;
  if (presenting || TV.on) return;
  document.querySelectorAll('.seg,.tabs').forEach(el => {
    const bs = el.querySelectorAll(':scope > button');
    let on = null; bs.forEach(b => { if (b.getAttribute('aria-pressed') === 'true') on = b; });
    // várias linhas, nada escolhido ou ainda invisível: fica o estilo simples do botão
    if (bs.length < 2 || !on || !on.offsetWidth || bs[0].offsetTop !== bs[bs.length - 1].offsetTop){ if (el.classList.contains('ind')){ el.classList.remove('ind'); el._seg = null; } return; }
    const key = el.id || el.dataset.seg || el.dataset.cxseg || [...bs].map(b => b.textContent.trim()).join('|');
    const r = {x: on.offsetLeft, y: on.offsetTop, w: on.offsetWidth, h: on.offsetHeight}, same = q => q && q.x === r.x && q.y === r.y && q.w === r.w && q.h === r.h;
    if (same(el._seg)) return;
    const put = q => { el.style.setProperty('--sx', q.x + 'px'); el.style.setProperty('--sy', q.y + 'px'); el.style.setProperty('--sw', q.w + 'px'); el.style.setProperty('--sh', q.h + 'px'); };
    if (!el._seg){
      const prev = SEGX.get(key);
      el.classList.add('ind', 'noanim'); put(prev && prev.w ? prev : r); void el.offsetWidth; el.classList.remove('noanim');
    }
    put(r); el._seg = r; SEGX.set(key, r);
  });
}
const segQueue = () => { if (!segRaf) segRaf = requestAnimationFrame(segScan); };
// mede logo após a mudança (antes de a tela ser pintada), e só quando a mudança envolve um seletor
const segHit = n => n.nodeType === 1 && (n.matches('.seg,.tabs') || !!n.querySelector('.seg,.tabs'));
new MutationObserver(rs => {
  if (presenting || TV.on) return;
  // vale para atributos (aria-pressed/hidden) e para botões trocados dentro de um seletor (ex.: as abas, redesenhadas a cada troca)
  for (const r of rs){ const t = r.target; if ((t.closest && t.closest('.seg,.tabs' + (r.type === 'attributes' ? ',.sheet,#sheetBody' : ''))) || (r.type === 'attributes' ? segHit(t) : [...r.addedNodes].some(segHit))){ cancelAnimationFrame(segRaf); segScan(); return; } }
}).observe(document.body, {subtree:true, childList:true, attributes:true, attributeFilter:['aria-pressed','hidden']});
addEventListener('resize', () => { document.querySelectorAll('.seg,.tabs').forEach(e => { e._seg = null; }); SEGX.clear(); segQueue(); });

/* ================= jogo: cronômetro, placar, capa de revelação ================= */
const timerEl = $('#timer'), tflash = $('#tflash'), coverEl = $('#cover');
/* TM.end é uma hora de relógio (Date.now) e não de performance.now: o relógio monotônico do celular para quando a tela apaga,
   então o cronômetro ficava parado durante o sono e a rodada nunca acabava */
const TM = {end:0, dur:0, run:false, iv:0, lastSec:-1};
const tmLeft = () => TM.end - Date.now();
function fmtT(ms){ const s = Math.max(0, Math.ceil(ms/1000)); return Math.floor(s/60) + ':' + String(s % 60).padStart(2, '0'); }
/* o tempo fica numa linha logo abaixo do nome, no mesmo estilo, com uma ampulheta */
function placeTimer(pf){
  if (!timerEl) return;
  timerEl.style.fontSize = (pf.ns * .95) + 'px';
  timerEl.style.top = (pf.nameTop + (P().showName ? pf.ns * 1.55 : 0) - pf.ns * .25) + 'px';
}
/* visual do cronômetro (cumulativos): pílula, pavio de bomba e brilho nas bordas */
const tRule = k => { const R = NET.role === 'guest' ? (NET.rules || {}) : S.g; return R[k]; };
const fuseEl = document.createElement('div'); fuseEl.className = 'fuse'; fuseEl.hidden = true; fuseEl.innerHTML = '<i class="rw"><i class="rope"></i></i><i class="sk"><b class="spark"></b></i>'; addEventListener('resize', () => { fuseEl._top = null; }); document.getElementById('app').appendChild(fuseEl);
const edgeEl = document.createElement('div'); edgeEl.className = 'edgeglow'; document.body.appendChild(edgeEl);
const rimEl = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); rimEl.classList.add('trim'); rimEl.innerHTML = '<path class="bg" pathLength="100"/><path class="fg" pathLength="100" stroke-dasharray="100 100"/>'; board.appendChild(rimEl);
const frzEl = document.createElement('div'); frzEl.className = 'tfreeze'; document.body.appendChild(frzEl);
const bigEl = document.createElement('div'); bigEl.className = 'tbig'; document.body.appendChild(bigEl);
let rimKey = '';
/* contorno: um traço que percorre a borda do quadro, a partir do topo, e vai encolhendo */
function rimPath(){
  const W = board.clientWidth, Hh = board.clientHeight, sw = Math.max(3, Math.min(W, Hh) * .012), r0 = parseFloat(getComputedStyle(board).borderTopLeftRadius) || 0;
  const key = W + 'x' + Hh + ':' + r0; if (key === rimKey) return; rimKey = key;
  const i = sw/2 + 1, r = Math.max(0, r0 - i), x0 = i, y0 = i, x1 = W - i, y1 = Hh - i, cx = W/2;
  const d = `M${cx} ${y0}H${x1-r}A${r} ${r} 0 0 1 ${x1} ${y0+r}V${y1-r}A${r} ${r} 0 0 1 ${x1-r} ${y1}H${x0+r}A${r} ${r} 0 0 1 ${x0} ${y1-r}V${y0+r}A${r} ${r} 0 0 1 ${x0+r} ${y0}Z`;
  rimEl.setAttribute('viewBox', `0 0 ${W} ${Hh}`);
  rimEl.querySelectorAll('path').forEach(pa => { pa.setAttribute('d', d); pa.style.strokeWidth = sw; });
}
// o quadro muda de tamanho (teclado, girar, janelas): o contorno é refeito no tamanho novo
if (window.ResizeObserver) new ResizeObserver(() => { rimKey = ''; if (TM.run) rimShow(tmLeft(), false); else if (TM.paused) rimShow(TM.left, true); }).observe(board);
function rimShow(left, paused){
  frzEl.classList.toggle('on', !!paused);
  const on = tRule('tRim') !== false && (TM.run || TM.paused) && TM.dur > 0;
  rimEl.classList.toggle('on', on); if (!on) return;
  rimPath();
  const p = Math.max(0, Math.min(1, left / TM.dur)), sec = Math.ceil(left/1000);
  rimEl.querySelector('.fg').style.strokeDasharray = `${(p*100).toFixed(2)} 100`;
  rimEl.classList.toggle('warn', sec <= Math.max(10, TM.dur/1000*.25) && sec > 5);
  rimEl.classList.toggle('hot', sec <= 5);
  rimEl.classList.toggle('paused', !!paused);
}
/* aviso de 1 minuto: só em contagens longas (num tempo de 1 min ele cairia logo no começo) */
function oneMinute(){
  toast('Falta 1 minuto');
  const R = NET.role === 'guest' ? (NET.rules || {}) : S.g, mode = R.tick || 'som';
  if ((mode === 'som' || mode === 'ambos') && !S.g.mute && ac()){ try{ tickSound(R.tSnd || 'bip', .35, 60); }catch(_){} }
  if ((mode === 'vibra' || mode === 'ambos') && navigator.vibrate) try{ navigator.vibrate([60, 90, 60]); }catch(_){}
}
function bigTick(sec){
  if (tRule('tBig') === false || sec > 5 || sec <= 0) return;
  bigEl.textContent = sec; replay(bigEl, 'go');
}
function timerLooks(left, covered){
  const pill = tRule('tPill') !== false, fuse = !!tRule('tFuse'), edge = !!tRule('tEdge');
  if (!covered){
    rimShow(left, false);
    if (pill !== timerLine){ timerLine = pill; render(); }
    timerEl.classList.toggle('ghost', !pill);
  }
  const fHid = fuseEl.hidden;
  fuseEl.hidden = !fuse || !TM.run || presenting;
  if (fuse && TM.run){
    if (fHid || fuseEl._top == null){ fuseEl._top = Math.max(0, $('.top').getBoundingClientRect().bottom - 2); fuseEl.style.top = fuseEl._top + 'px'; }
    const p = Math.max(0, Math.min(1, left / TM.dur));
    fuseEl.style.setProperty('--p', (p * 100).toFixed(2) + '%');
    fuseEl.classList.toggle('hot', left <= 5000);
  }
  return edge;
}
function edgePulse(k){ edgeEl.style.setProperty('--k', k.toFixed(2)); replay(edgeEl, 'pulse'); }
const setTx = (el, t) => { if (el && el.textContent !== t) el.textContent = t; };
/* só troca o conteúdo quando ele mudou de fato (refazer igual recriava elementos e reiniciava animações a cada aviso da sala) */
const setHTML = (el, h) => { if (el && el._h !== h){ el._h = h; el.innerHTML = h; } };
function tickTimer(){
  const left = tmLeft();
  // com a tela de um jogo na frente, o relógio do quadro (escondido atrás) não é atualizado:
  // medir o quadro a cada 200 ms forçava a página inteira a se recalcular e travava o teclado do iPhone
  const covered = document.body.classList.contains('inmode');
  timerLooks(left, covered);
  if (!covered) setTx(timerEl.querySelector('span'), fmtT(left));
  if (win === 'room'){ setTx(sheetBody.querySelector('#tVal, .bigtime'), fmtT(Math.max(0, left))); }
  setTx(document.getElementById('mTime'), fmtT(Math.max(0, left)));
  if (TV.on) tvTick(left);
  const mb = document.getElementById('mBar'); if (mb){ const s2 = Math.ceil(left/1000); mb.firstChild.style.transform = `scaleX(${Math.max(0, Math.min(1, left / TM.dur)).toFixed(4)})`; mb.classList.toggle('warn', s2 <= 10 && s2 > 5); mb.classList.toggle('hot', s2 <= 5); }
  const sec = Math.ceil(left/1000);
  if (!covered){
    const fg = timerEl.querySelector('.tr-fg');
    if (fg) fg.style.strokeDashoffset = (62.83 * (1 - Math.max(0, left) / TM.dur)).toFixed(2);
    timerEl.classList.toggle('hot', left > 0 && sec <= 5);
    timerEl.classList.toggle('warn', sec <= 10 && sec > 5);
  }
  if (sec !== TM.lastSec && sec > 0){ const first = TM.lastSec === -1, prev = TM.lastSec; TM.lastSec = sec;
    if (sec === 60 && prev === 61 && TM.dur >= 90000) oneMinute(); timerTick(sec); if (!first || sec <= 5) bigTick(sec); }
  if (left <= 0) timerDone();
}
/* trava do fim do tempo: 'all' (escrita e desenho) ou 'text' (só a escrita) */
let lockMode = null;
function setLock(m){
  lockMode = m || null;
  if (m && editing) txt.blur();
  if (m === 'all' && cur) cur = null;
  board.classList.toggle('locked', !!m);
  if (m) toast(m === 'all' ? 'Tempo esgotado: quadro travado' : 'Tempo esgotado: escrita travada', NET.role === 'guest' ? undefined : 'Destravar', NET.role === 'guest' ? undefined : unlockAll);
}
function unlockAll(){ setLock(null); if (NET.role === 'host') netBroadcast({k:'lock', w:null}); }
function lockedMsg(){ hint((lockMode === 'all' ? 'Quadro travado: o tempo acabou' : 'Escrita travada: o tempo acabou') + (NET.role === 'guest' ? '' : ' · toque longo para destravar')); }
function startTimer(ms, fromNet, dur){
  clearInterval(TM.iv); setTimeout(() => { if (G) renderMode(); updateRoomUI(); }, 0);
  if (lockMode) setLock(null);
  TM.paused = false; timerEl.classList.remove('paused');
  TM.dur = dur || ms; TM.end = Date.now() + ms; TM.run = true; TM.lastSec = -1;
  timerEl.hidden = false; timerEl.classList.remove('done', 'hot');
  tickTimer(); TM.iv = setInterval(tickTimer, 200);
  if (!NET.role) roomAwake(true); // a tela não apaga no meio da contagem
  render();
  if (!fromNet && NET.role === 'host') netBroadcast({k:'timer', at: Date.now() + ms, ms, dur: TM.dur});
  if (NET.role === 'host') saveHostSess();
  if (win) syncSheet();
}
function stopTimer(fromNet){
  if (!NET.role) roomAwake(false);
  // sem cronômetro na tela, nada muda no quadro: redesenhar aqui (ex.: no STOP de uma rodada sem tempo) travava a animação
  const quiet = !TM.run && !TM.paused && timerEl.hidden && !timerLine;
  clearInterval(TM.iv); TM.run = false; TM.paused = false; timerEl.hidden = true; timerLine = false; timerEl.classList.remove('hot', 'warn', 'done', 'paused'); fuseEl.hidden = true; tpop.hidden = true; rimShow(0);
  // com a tela de um modo na frente, o quadro (escondido atrás dela) é refeito depois que as animações da tela passam
  if (!quiet){ if (document.body.classList.contains('inmode')){ clearTimeout(TM.rT); TM.rT = setTimeout(render, 1400); } else render(); }
  if (!fromNet && NET.role === 'host') netBroadcast({k:'timerStop'});
  if (NET.role === 'host') saveHostSess();
  if (win) syncSheet();
}
function timerDone(){
  clearInterval(TM.iv); TM.run = false; if (!NET.role) roomAwake(false);
  timerEl.querySelector('span').textContent = '0:00';
  timerEl.classList.remove('hot', 'warn'); timerEl.classList.add('done'); rimShow(0);
  replay(tflash, 'on');
  if (!S.g.mute && ac()){ try{ endSound((NET.role === 'guest' ? (NET.rules || {}) : S.g).tEndSnd || 'bipes'); }catch(_){} }
  if (navigator.vibrate) try{ navigator.vibrate([140, 80, 140]); }catch(_){}
  fuseEl.hidden = true; if (tRule('tEdge')) edgePulse(1.4);
  setTimeout(() => { if (!TM.run && !TM.paused){ timerEl.hidden = true; timerLine = false; render(); } }, 2600);
  if (G && G.mode === 'stop'){ if (NET.role === 'host' && G.phase === 'play') stopNow(null); if (win) syncSheet(); return; }
  if (G && G.mode === 'con'){ if (NET.role === 'host' && G.phase === 'write') cxCollect(); if (win) syncSheet(); return; }
  if (G && G.mode === 'rabisco'){ rsTimeUp(); if (win) syncSheet(); return; }
  const te = NET.role && revModeNow() === 'timer' ? 'reveal' : (S.g.tEnd || 'reveal'), lw = S.g.lockW || 'all';
  if (!NET.role){ if (te === 'reveal' && !presenting) present(); else if (te === 'lock') setLock(lw); }
  else if (NET.role === 'host' && NET.phase === 'writing'){
    if (te === 'reveal'){ setLock('all'); netBroadcast({k:'lock', w:'all'}); setTimeout(revealAll, 900); }
    else if (te === 'lock'){ setLock(lw); netBroadcast({k:'lock', w: lw}); }
  }
  if (win) syncSheet();
}
timerEl.addEventListener('click', e => { e.stopPropagation(); if (presenting) return; if (NET.role === 'guest'){ openSheet('room', 'rodada'); return; } tpop.hidden = !tpop.hidden; posTpop(); });
/* controles rápidos do cronômetro: −15, pausar/continuar, +15 (quem manda no tempo) */
const tpop = document.createElement('div'); tpop.className = 'tpop'; tpop.hidden = true;
tpop.innerHTML = '<button class="press" data-tp="-15">−15 s</button><button class="press pri" data-tp="pause">Pausar</button><button class="press" data-tp="15">+15 s</button><button class="press" data-tp="stop">Cancelar</button><button class="press" data-tp="more">⋯</button>';
document.body.appendChild(tpop);
function posTpop(){ const r = timerEl.getBoundingClientRect(); tpop.style.top = (r.bottom + 8) + 'px'; tpop.style.right = 'auto'; tpop.style.left = Math.max(8, Math.min(innerWidth - tpop.offsetWidth - 8, r.left + r.width/2 - tpop.offsetWidth/2)) + 'px'; tpop.querySelector('[data-tp=pause]').textContent = TM.paused ? 'Continuar' : 'Pausar'; }
tpop.addEventListener('click', e => {
  const b = e.target.closest('[data-tp]'); if (!b) return; const a = b.dataset.tp;
  if (a === 'more'){ tpop.hidden = true; openSheet('room', 'rodada'); return; }
  if (a === 'stop'){ tpop.hidden = true; cancelTimer(); return; }
  if (a === 'pause'){ TM.paused ? resumeTimer() : pauseTimer(); posTpop(); return; }
  adjTimer(+a);
});
document.addEventListener('pointerdown', e => { if (!tpop.hidden && !e.target.closest('.tpop,#timer')) tpop.hidden = true; }, true);
/* cancelar: o tempo some para todos e dá para começar de novo (nada é revelado nem travado) */
function cancelTimer(){
  if (!TM.run && !TM.paused) return;
  stopTimer(); if (lockMode) setLock(null);
  toast(NET.role === 'host' && revModeNow() === 'timer' ? 'Tempo cancelado. Toque em Iniciar tempo para recomeçar' : 'Tempo cancelado');
  updateRoomUI();
}
/* soma/subtrai segundos: no tempo correndo, no pausado ou na duração da próxima contagem */
function adjTimer(sec){
  if (TM.paused){ TM.left = Math.max(1000, TM.left + sec * 1000); TM.dur = Math.max(TM.dur, TM.left); timerEl.querySelector('span').textContent = fmtT(TM.left); if (NET.role === 'host') netBroadcast({k:'tpause', ms: TM.left, dur: TM.dur}); return; }
  if (TM.run){ const left = tmLeft(), nl = Math.max(1000, left + sec * 1000); TM.end = Date.now() + nl; TM.dur = Math.max(TM.dur, nl); TM.lastSec = -1; if (NET.role === 'host') netBroadcast({k:'timer', at: Date.now() + nl, ms: nl, dur: TM.dur}); tickTimer(); return; }
  S.g.timerDur = Math.max(10, Math.min(900, S.g.timerDur + sec)); save(); if (win) syncSheet();
}
function pauseTimer(ms, fromNet){
  if (!TM.run && !fromNet) return;
  const was = TM.paused;
  TM.left = ms != null ? ms : tmLeft(); clearInterval(TM.iv); TM.run = false; TM.paused = true;
  timerEl.hidden = false; timerEl.classList.add('paused'); timerEl.querySelector('span').textContent = fmtT(TM.left); rimShow(TM.left, true);
  if (!timerLine && tRule('tPill') !== false){ timerLine = true; render(); }
  if (!fromNet && NET.role === 'host') netBroadcast({k:'tpause', ms: TM.left, dur: TM.dur});
  if (!was) toast(fromNet ? 'Tempo pausado pelo anfitrião' : 'Tempo pausado');
  updateRoomUI();
}
function resumeTimer(){
  if (!TM.paused) return; const d = TM.dur; TM.paused = false; timerEl.classList.remove('paused');
  startTimer(TM.left, false, d); toast('Valendo de novo!');
}

/* capa: na apresentação, esconde a resposta até um toque */
let coverOn = false;
function showCover(){
  const p = P();
  coverOn = true;
  coverEl.querySelector('.cn').textContent = p.name || 'Jogador';
  coverEl.querySelector('.ci').innerHTML = iconHTML(p);
  veilInfo();
  coverEl.style.fontSize = Math.min(board.clientWidth, board.clientHeight) * .045 + 'px';
  coverEl.classList.remove('go'); coverEl.hidden = false;
}
/* texto da capa: normal, esperando o anfitrião, ou (no anfitrião) quantos já estão com a tela virada */
function veilInfo(){
  const ch = coverEl.querySelector('.ch'); if (!ch) return;
  if (!NET.veil){ ch.textContent = 'Toque para revelar'; return; }
  if (NET.role !== 'host'){ ch.textContent = 'O anfitrião vai revelar'; return; }
  const total = 1 + [...NET.peers.values()].filter(pe => pe.open && pe.card && !pe.spect && !pe.tv).length;
  const n = NET.collect ? Object.keys(NET.collect).length : NET.gallery ? NET.gallery.length : total;
  ch.textContent = `Toque para revelar todos · ${Math.min(n, total)} de ${total} prontos`;
  if (n >= total && !NET.veilAll){ NET.veilAll = true; sfx('ui'); if (navigator.vibrate) try{ navigator.vibrate(40); }catch(_){} }
}
function unveilAll(){
  if (NET.role !== 'host' || !NET.veil) return;
  NET.veil = false; const d = 300;
  netBroadcast({k:'unveil', at: Date.now() + d});
  setTimeout(() => { if (presenting && coverOn) hideCover(true); }, d);
}
function hideCover(anim){
  if (!coverOn){ coverEl.hidden = true; return; }
  coverOn = false;
  if (!anim){ coverEl.hidden = true; board.classList.remove('rvl'); return; }
  if (rvlFxNow() === 'own' && NET.role){ coverEl.hidden = true; replayEnter(); return; }
  sfx('show');
  coverEl.classList.add('go');
  // reinicia a entrada da carta sem forçar layout (a animação 'both' continua registrada depois de terminar)
  const ran = board.classList.contains('rvl') ? layer.getAnimations().filter(x => x.animationName === 'cardOn') : [];
  if (ran.length) ran.forEach(x => { x.currentTime = 0; x.play(); });
  else { board.classList.remove('rvl'); void board.offsetWidth; board.classList.add('rvl'); }
  setTimeout(revealBurst, 560);
  setTimeout(() => { coverEl.hidden = true; coverEl.classList.remove('go'); }, 640);
  setTimeout(() => { board.classList.remove('rvl'); if (presenting) hint('Toque duas vezes para voltar'); }, 1300);
}
/* faíscas na cor do jogador quando a carta vira */
function revealBurst(){
  if (!presenting) return;
  sizeFx();
  const w = bw, h = bh, cx = w/2, cy = h/2, c = P().accent || '#ffad2a', ink = getComputedStyle(board).getPropertyValue('--ink').trim() || '#fff';
  const ps = Array.from({length: 46}, (_, i) => { const a = Math.random() * Math.PI * 2, v = (.35 + Math.random() * .65) * Math.min(w, h) * .018;
    return {x: cx + Math.cos(a) * w * .08, y: cy + Math.sin(a) * h * .08, vx: Math.cos(a) * v * (w/h > 1 ? 1.4 : 1), vy: Math.sin(a) * v, r: 2 + Math.random() * 4, col: i % 3 ? c : ink, sq: Math.random() < .4}; });
  const t0 = performance.now();
  const step = now => {
    const t = (now - t0) / 750;
    clearFx();
    if (t >= 1 || !presenting) return;
    fctx.globalAlpha = 1 - t;
    for (const p of ps){ p.x += p.vx; p.y += p.vy; p.vx *= .955; p.vy = p.vy * .955 + .12; fctx.fillStyle = p.col;
      if (p.sq){ fctx.save(); fctx.translate(p.x, p.y); fctx.rotate(t * 8 + p.r); fctx.fillRect(-p.r, -p.r/2, p.r*2, p.r); fctx.restore(); }
      else { fctx.beginPath(); fctx.arc(p.x, p.y, p.r * (1 - t*.5), 0, 7); fctx.fill(); } }
    fctx.globalAlpha = 1;
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ================= miniaturas (galeria e prévias) ================= */
function snapOf(p){
  const keys = ['name','icon','accent','theme','variant','font','ink','bg','glow','upper','outline','shadow','texture','align','gradOn','grad','text','strokes','ref'];
  const o = {}; keys.forEach(k => o[k] = p[k]);
  return o;
}
function fitTextEl(el, W, H, lh, ov){
  ov = ov || 0;
  const x0 = parseFloat(el.style.left) || 0;
  const fits = s => { const w = Math.max(6, W - s*ov*2); el.style.width = w + 'px'; el.style.left = (x0 + s*ov) + 'px'; el.style.fontSize = s + 'px'; return el.scrollWidth <= w + .5 && el.offsetHeight <= H + .5; };
  let lo = 4, hi = H / lh;
  if (fits(hi)) return;
  for (let i = 0; i < 14 && hi - lo > .4; i++){ const mid = (lo + hi)/2; if (fits(mid)) lo = mid; else hi = mid; }
  fits(lo);
}
function renderMini(host, sp){
  const t = THEMES[sp.theme] || THEMES.lousa, v = t.v[sp.variant] || t.v[0];
  const ink = Eo(sp, 'ink'), bg = Eo(sp, 'bg'), f = FONTS[Eo(sp, 'font')] || FONTS.grotesk;
  host.innerHTML = `<div class="mini${sp.texture === false ? ' flat' : ''}${sp.theme === 'caderno' && sp.noMargin ? ' nomargin' : ''}" data-theme="${sp.theme}" style="--bg:${bg};--ink:${ink};--c1:${v.c1 || ink};--c2:${v.c2 || ink};--c3:${v.c3 || ink};--hl:${lum(bg) > .4 ? '.55' : '.035'};background:${bg}"><span class="bgfx"></span><span class="noise"></span><span class="scan"></span><canvas></canvas><p class="mtxt"></p></div>`;
  const mini = host.firstChild, W = mini.clientWidth || 160, Hh = mini.clientHeight || 213;
  const tpad = t.pad || {}, pad = Math.min(W, Hh) * .08 + Math.max((sp.theme === 'caderno' && sp.noMargin ? 0 : tpad.l || 0) * W, (tpad.r || 0) * W, (tpad.t || 0) * Hh, (tpad.b || 0) * Hh);
  const el = mini.querySelector('.mtxt');
  const text = sp.text || '';
  if (text.trim()){
    const L = textLook(sp.theme, ink, (Eo(sp, 'glow') || 0)/100, {gs: gradSpecOf(sp), outline: sp.outline, shadow: sp.shadow, bg, mini:true, v});
    Object.assign(el.style, {fontFamily: f.f, fontWeight: f.w, lineHeight: f.lh, textTransform: Eo(sp, 'upper') ? 'uppercase' : 'none', textAlign: sp.align || 'center', width: (W - pad*2) + 'px', left: pad + 'px'});
    applyLook(el, L);
    el.style.animation = '';
    el.textContent = text;
    fitTextEl(el, W - pad*2, Hh - pad*2, f.lh, f.ov);
    el.style.top = ((Hh - el.offsetHeight)/2) + 'px';
  }
  if (sp.strokes && sp.strokes.length && sp.ref){
    const cv = mini.querySelector('canvas'), d = Math.min(2, devicePixelRatio || 1);
    cv.width = W*d; cv.height = Hh*d;
    const c = cv.getContext('2d'), s = Math.min(W / sp.ref.w, Hh / sp.ref.h);
    c.setTransform(d*s, 0, 0, d*s, d*(W - sp.ref.w*s)/2, d*(Hh - sp.ref.h*s)/2);
    INK_OVR = inkOf(sp);
    try{ paintStrokes(c, sp.strokes, {}); }finally{ INK_OVR = null; }
  }
}
function openViewer(sp){
  const ov = $('#viewer');
  ov.innerHTML = `<div class="vbox"></div><div class="vname"><span class="pi" style="color:${sp.accent}">${iconHTML(sp)}</span>${esc(sp.name || 'Jogador')}</div>`;
  ov.hidden = false;
  requestAnimationFrame(() => renderMini(ov.querySelector('.vbox'), sp));
}
$('#viewer').addEventListener('click', () => { $('#viewer').hidden = true; });

/* ================= balões de atividade ================= */
/* frases dos balões: mudam conforme o que a pessoa vem fazendo (começo, insistência, troca de atividade) */
const PHRASES = {
  typing:[['começou a escrever','está escrevendo','pegou o lápis','teve uma ideia','achou que sabe a resposta','abriu a cabeça e despejou','cravou os dedos no teclado','está tramando algo'],
          ['continua escrevendo','ainda está escrevendo','não para de digitar','segue firme','escreve e sorri sozinho','está inspirado','tem muito a dizer','digita com ar de gênio'],
          ['está escrevendo um livro, pelo visto','já fez uma redação','vai precisar de mais quadro','digita como se não houvesse amanhã','entrou em transe criativo','vai pedir folha extra','escreve como quem tem prova']],
  drawing:[['começou a desenhar','pegou o pincel','está rabiscando','encarou a tela em branco','traçou a primeira linha','tem um plano, aparentemente'],
           ['continua desenhando','caprichando no traço','desenha algo… suspeito','está sombreando, sim, sombreando','mudou de cor e de ideia','faz careta enquanto desenha'],
           ['virou Picasso','está fazendo uma obra-prima','não larga esse desenho por nada','jura que isso é um cavalo','está numa fase abstrata','vai pedir exposição no museu','esqueceu que tem prazo']],
  erasing:[['apagou um pedaço','corrigiu alguma coisa','deu uma ajeitada','pensou melhor','achou um erro','passou a borracha'],
           ['está apagando bastante','apagou mais um pouco','segue apagando','não está satisfeito','refaz tudo com cara de dúvida','a borracha já está quente'],
           ['apagou tudo. De novo.','está apagando as evidências','desistiu e começou do zero','destruiu a própria obra de arte','abraçou o caos e apagou','fez um recomeço dramático']],
  ready:[['terminou','está pronto','bateu o martelo','finalizou. Alguém mais?','terminou e está se achando','entregou e já relaxou','largou o lápis e cruzou os braços','acabou antes do café esfriar']],
  unready:[['voltou atrás','lembrou de mais uma coisa','pediu mais um minutinho','teve um estalo de última hora','abriu de novo, vai que melhora']],
  join:[['entrou na sala','chegou na festa','apareceu!','chegou chegando','estava atrasado, mas chegou','entrou com estilo','acabou de pousar na sala']],
  leave:[['saiu da sala','saiu de fininho','caiu da sala','sumiu no meio da festa','foi buscar um lanche, quem sabe']],
  kick:[['foi removido da sala']],
  show:[['mostrou a resposta','virou o celular','revelou o quadro','jogou a carta na mesa','não aguentou e mostrou']],
  dispute:[['pediu revisão','não concordou','quer recontar isso aí','levantou a mão e chamou o juiz','não engoliu essa decisão','quer conversar sobre isso']],
};
// quando o relógio está acabando
const PANIC = {typing:['está em pânico','escreve com a mão tremendo','olhou o relógio e engoliu seco','corre contra o tempo','digita com os olhos fechados'], drawing:['desenha com muita pressa','virou abstrato por falta de tempo','faz o traço mais rápido da vida','rabisca desesperado']};
const TAILS = {typing:[' com convicção',' a mil por hora',' sem tirar o olho do quadro'], drawing:[' com convicção',' com muita calma',' em silêncio total']};
const SWITCH = {
  'typing>erasing':['escreveu, pensou melhor e apagou','se arrependeu do que escreveu'],
  'drawing>erasing':['não gostou do próprio desenho','está apagando a obra'],
  'erasing>typing':['recomeçou a escrever','tenta de novo'],
  'erasing>drawing':['recomeçou o desenho','tenta de novo, agora vai'],
  'typing>drawing':['largou as palavras e foi desenhar'],
  'drawing>typing':['largou o pincel e foi escrever'],
};
const streak = {};
const pick = a => a[Math.floor(Math.random()*a.length)];
function phraseFor(id, kind){
  const now = Date.now(), st = streak[id] || {k:null, n:0, t:0, big:0};
  const sw = st.k && st.k !== kind && now - st.t < 20000 && SWITCH[st.k + '>' + kind];
  const longPrev = st.n >= 3 ? st.k : null;
  st.n = st.k === kind && now - st.t < 15000 ? st.n + 1 : 1; st.k = kind; st.t = now;
  streak[id] = st;
  if (PANIC[kind] && TM.run && tmLeft() < 12000 && Math.random() < .55) return pick(PANIC[kind]);
  if (kind === 'erasing' && st.n >= 4 && Math.random() < .6) return pick([`apagou pela ${st.n}ª vez`, `${st.n} apagadas e nenhuma satisfação`, `já apagou ${st.n} vezes seguidas`]);
  if (kind === 'ready' && longPrev === 'typing' && Math.random() < .6) return 'terminou o textão';
  if (kind === 'ready' && longPrev === 'drawing' && Math.random() < .6) return 'finalizou a obra';
  if (sw && Math.random() < .75) return pick(sw);
  const tiers = PHRASES[kind]; if (!tiers) return null;
  const tier = tiers[Math.min(tiers.length - 1, st.n <= 1 ? 0 : st.n <= 3 ? 1 : 2)];
  let t = pick(tier);
  if (tier === tiers[0] && TAILS[kind] && Math.random() < .3 && /ando$|endo$|indo$/.test(t)) t += pick(TAILS[kind]);
  return t;
}
const balLast = {};
/* registro de atividade da sala (aparece na janela Sala) */
function addFeed(pl, kind, text){
  const f = (NET.feed || (NET.feed = [])), now = Date.now(), act = !['join','leave','ready','unready'].includes(kind);
  const top = f[0];
  if (act && top && top.id === pl.id && top.kind === kind && now - top.t < 30000){ top.t = now; top.text = text; }
  else { f.unshift({id: pl.id, name: pl.name || 'Jogador', icon: pl.icon, c: /^#[0-9a-f]{6}$/i.test(pl.accent || '') ? pl.accent : '#ffad2a', kind, text, t: now}); f.length = Math.min(f.length, 30); }
  renderFeed();
}
function demoText(kind){ return pick(PHRASES[kind][PHRASES[kind].length - 1]); }
function avatarHTML(pl){
  return pl.icon && ICONS[pl.icon] ? svg(ICONS[pl.icon], 2.3) : esc(((pl.name || 'J').trim()[0] || 'J').toUpperCase());
}
/* ---------- motor dos balões: fila, espaço fixo entre eles, agrupamento e saída suave ---------- */
const PLURAL = {typing:['estão escrevendo','estão tramando algo','escrevem sem parar'], drawing:['estão desenhando','viraram artistas','rabiscam com convicção'],
  erasing:['estão apagando','apagaram tudo de novo'], ready:['terminaram','já estão prontos'], join:['chegaram','entraram na sala'], leave:['saíram da sala'], show:['mostraram a resposta']};
const BAL = {last:0, gap:10};
const balNames = l => { const n = l.map(p => esc(p.name || 'Jogador')); return n.length === 1 ? n[0] : n.length === 2 ? `${n[0]} e ${n[1]}` : n.length === 3 ? `${n[0]}, ${n[1]} e ${n[2]}` : `${n[0]}, ${n[1]} e mais ${n.length - 2}`; };
function balRows(){ return [...$('#bals').children].filter(r => !r.dataset.gone); }
function balLayout(){
  const wrap = $('#bals'); if (wrap.classList.contains('bs-live')) return;
  const rows = balRows().reverse(), up = wrap.classList.contains('anchor-b') ? -1 : 1;
  let y = 0; // uma pilha só, em zigue-zague: cada balão encostado numa margem, sem sobrepor o vizinho
  for (const r of rows){ r.style.transform = `translateY(${up * y}px)`; r._y = up * y; y += r.offsetHeight + BAL.gap; }
}
function balPaint(row){
  const pls = row._pls, c0 = /^#[0-9a-f]{6}$/i.test(pls[0].accent || '') ? pls[0].accent : '#ffad2a';
  const b = row.firstChild;
  b.style.setProperty('--c', c0); b.style.setProperty('--oc', lum(c0) > .45 ? '#161616' : '#ffffff');
  const solid = (S.g.balS || 'fala') === 'fala' || (S.g.balS || 'fala') === 'live';
  const avs = pls.slice(0, 3).map(p => { const c = /^#[0-9a-f]{6}$/i.test(p.accent || '') ? p.accent : '#ffad2a', k = lum(c) > .78 ? '#161616' : '#fff'; return `<span class="av" style="background:${solid ? (lum(c0) > .45 ? '#161616' : '#fff') : c};color:${solid ? c : k}">${avatarHTML(p)}</span>`; }).join('');
  b.firstChild.innerHTML = `<span class="avg">${pls.length > 1 ? avs : `<span class="av">${avatarHTML(pls[0])}</span>`}</span><span class="tx"><b>${balNames(pls)}</b> ${row._text}</span>`;
}
function balRetire(row, fast){
  if (row.dataset.gone) return;
  row.dataset.gone = '1'; clearTimeout(row._t);
  row.firstChild.classList.add('out');
  balLayout();
  setTimeout(() => row.remove(), fast ? 300 : 520);
}
// balão que cresceu (mais gente no mesmo aviso) volta para dentro da tela
function balClamp(row){
  if (!row.classList.contains('free')) return;
  const b = row.firstChild, W = $('#bals').clientWidth || innerWidth, x = parseFloat(b.style.getPropertyValue('--dx')) || 0;
  const max = Math.max(12, W - b.offsetWidth - 12); if (x > max) b.style.setProperty('--dx', Math.round(max) + 'px');
}
function balArm(row, ms){ clearTimeout(row._t); row._t = setTimeout(() => balRetire(row), ms); }
/* os balões ficam onde não há conteúdo: se o texto ou o desenho ocupa o alto do quadro, eles vão para baixo */
function balToolRect(){
  if (mode !== 'draw' || presenting) return null;
  const el = !dpanel.hidden && dpanel.offsetParent ? dpanel : !dfab.hidden && dfab.offsetParent ? dfab : null;
  return el ? el.getBoundingClientRect() : null;
}
function balZoneBottom(){
  if (win || !board) return false;
  const br = board.getBoundingClientRect(), zone = 150, p = P();
  let top = Infinity, bot = -Infinity;
  if (!isSample() && p.text.trim()){ const r = txt.getBoundingClientRect(); if (r.height){ top = Math.min(top, r.top); bot = Math.max(bot, r.bottom); } }
  for (const st of p.strokes){ if (st.t === 'erase') continue; for (const q of st.p){ const y = br.top + q[1] * (br.height / (bh || br.height)); if (y < top) top = y; if (y > bot) bot = y; } }
  if (top === Infinity) return false;
  const hitTop = top < br.top + zone, hitBot = bot > br.bottom - zone;
  return hitTop && !hitBot;
}
function balloon(pl, kind, demo){
  if (!pl || pl.tv) return;
  const text = demo ? demoText(kind) : phraseFor(pl.id, kind); if (!text) return;
  if (!demo) addFeed(pl, kind, text);
  // nas telas dos modos (respostas, votação, conferência) os avisos de "escrevendo" só atrapalham: ficam só no histórico
  if (!demo && (presenting || document.body.classList.contains('inmode') || G) && /typing|drawing|erasing|idle|unready|pen/.test(kind)) return;
  // nas telas de preparação, correção e placar, "terminou" não quer dizer nada: só entra e sai
  if (!demo && document.body.classList.contains('inmode') && kind === 'ready' && !(G && ((G.mode === 'fluxo' && G.phase === 'write') || (G.mode === 'stop' && G.phase === 'play') || (G.mode === 'con' && G.phase === 'write')))) return;
  // desenhando no Rabisco: nada de balões por cima da lousa (o cartão da palavra já mostra quantos estão prontos)
  if (!demo && (rsDrawing() || ssPlayOn())) return;
  const bf = nz(S.g.balF, 2), key = pl.id + kind, now = performance.now();
  if (presenting || (bf === 0 && !demo)) return;
  if (bf === 1 && !demo && !['join','leave','ready','kick','dispute','show'].includes(kind)) return;
  if (!demo && balLast[key] && now - balLast[key] < (bf === 3 ? 2400 : 7000) && !['join','leave','ready','unready'].includes(kind)) return;
  balLast[key] = now;
  const wrap = $('#bals'), style = S.g.balS || 'fala';
  const inM = document.body.classList.contains('inmode') || presenting, zB = !inM && balZoneBottom();
  wrap.className = 'bals bs-' + style + ((inM || zB) && style !== 'lateral' && style !== 'live' ? ' anchor-b' + (zB ? ' lift' : '') : '') + (!timerEl.hidden && !timerEl.classList.contains('ghost') ? ' tdown' : '') + (pl && pl.id === 'demo' ? ' demo' : '');
  // no alto, os balões começam abaixo do nome, dos pontos e do tempo do quadro
  if (!wrap.classList.contains('anchor-b') && style !== 'live'){
    let y = board.getBoundingClientRect().top + 8;
    if (!nameTag.hidden && nameTag.offsetHeight) y = Math.max(y, nameTag.getBoundingClientRect().bottom + 8);
    if (!timerEl.hidden && !timerEl.classList.contains('ghost')) y = Math.max(y, timerEl.getBoundingClientRect().bottom + 8);
    // desenhando: a barra de ferramentas (mesmo translúcida) nunca fica embaixo de um balão
    const tb = balToolRect();
    if (tb && tb.top < y + 130 && tb.bottom > y - 10) y = tb.bottom + 8;
    wrap.style.top = Math.round(y) + 'px'; wrap.style.bottom = '';
  } else {
    wrap.style.top = '';
    const tb = balToolRect();
    wrap.style.bottom = tb && tb.bottom > innerHeight - 260 ? Math.round(innerHeight - tb.top + 8) + 'px' : '';
  }
  // mesmo tipo de aviso já na tela: junta as pessoas num balão só, em vez de empilhar
  if (style !== 'live' && PLURAL[kind]){
    const same = balRows().find(r => r._kind === kind && !r._demo === !demo);
    if (same){
      if (!same._pls.some(p => p.id === pl.id)) same._pls.push(pl);
      same._text = same._pls.length > 1 ? pick(PLURAL[kind]) : text;
      balPaint(same); balClamp(same); balLayout(); balArm(same, 2600);
      replay(same.firstChild, 'bump');
      return;
    }
  }
  // é um enfeite, não uma lista: se apareceu um há pouco, este simplesmente não aparece (nada fica esperando)
  const important = ['join','leave','ready','kick','dispute'].includes(kind);
  const spacing = style === 'live' ? [0, 2500, 900, 450][bf] : [0, 4000, 2200, 1100][bf];
  if (!demo && !important && now - BAL.last < spacing) return;
  if (!demo && now - BAL.last < 260) return;
  BAL.last = now;
  {
    const max = style === 'live' ? 6 : bf === 3 ? 3 : 2;
    const rows = balRows(); if (rows.length >= max) balRetire(rows[0], true);
    const row = document.createElement('div'); row.className = 'brow';
    row._kind = kind; row._pls = [pl]; row._text = text; row._demo = !!demo;
    const b = document.createElement('div'); b.className = 'bal';
    const free = style !== 'live' && style !== 'lateral';
    if (free) row.classList.add('free');
    b.style.cssText = `--dx:0px;--rz:${((Math.random() - .5) * 4).toFixed(1)}deg`;
    if (style === 'live') row.style.cssText = `--dur:${(3.2 + Math.random() * .9).toFixed(2)}s;--sw:${(.9 + Math.random() * .6).toFixed(2)}s;--sd:-${Math.random().toFixed(2)}s;--amp:${Math.round(6 + Math.random() * 10)}px;right:${Math.round(Math.random() * 18)}px`;
    b.innerHTML = '<div class="bal-in"></div>';
    row.appendChild(b); balPaint(row);
    row.style.transition = 'none'; wrap.appendChild(row);
    if (free){
      // posição solta: cada balão cai num ponto diferente da largura, longe do anterior (nem sempre no centro)
      const W = wrap.clientWidth || innerWidth, bw = b.offsetWidth, span = Math.max(0, W - bw - 24);
      let x = 12 + Math.random() * span;
      for (let i = 0; i < 5 && BAL.lastX != null && Math.abs(x - BAL.lastX) < W * .22 && span > W * .3; i++) x = 12 + Math.random() * span;
      BAL.lastX = x; b.style.setProperty('--dx', Math.round(x) + 'px');
    }
    balLayout();
    void row.offsetWidth; row.style.transition = '';
    if (style === 'live'){ setTimeout(() => row.remove(), 4300); return; }
    balArm(row, 2800);
  }
}

/* ================= sala offline (WebRTC com troca de QR, sem servidor) ================= */
const NET = {role:null, slots:new Map(), peers:new Map(), host:null, roster:[], secret:true, gallery:null, live:{}, phase:'writing', hostName:'', scores:{}, mySt:'idle', myReady:false};
(S.dev || (S.dev = uid())); save();
const TV = {on: /^#telao/i.test(location.hash), id: (() => { let v = ''; try{ v = localStorage.getItem('lousa.tvid') || ''; if (!v){ v = 'tv' + Math.random().toString(36).slice(2, 10); localStorage.setItem('lousa.tvid', v); } }catch(_){ v = 'tv' + Math.random().toString(36).slice(2, 10); } return v; })()};
const myId = () => TV.on ? TV.id : S.dev;
const netOK = (() => { try{ return typeof RTCPeerConnection === 'function' && window.self === window.top; }catch(_){ return false; } })();
function meCard(){ if (TV.on) return {id: myId(), name:'Telão', tv:true}; const p = P(); return {id: myId(), name: p.name || 'Jogador', icon: p.icon, accent: p.accent, theme: p.theme}; }

/* ================= modos de jogo (Adedonha e Segue o Fluxo) ================= */
// o anfitrião guarda o estado do jogo (G) e manda para todos; os outros só enviam ações
let G = null, modeMin = false;
const MV = {tab:'cats', ans:{}, ansKey:'', sel:null, letterShown:'', key:''};
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const CAT_BANK = ['Time de futebol','Instrumento musical','Bebida','Esporte','Doce ou sobremesa','Personagem','Celebridade','Cantor ou banda','Música','Desenho animado','Jogo','App ou site','Super-herói ou vilão','Carro ou moto','Peça de roupa','Coisa da cozinha','Coisa do banheiro','Coisa que tem na praia','Coisa que leva na mala','Brinquedo','Flor ou planta','Inseto','Bicho de estimação','Comida de festa','Tempero','Remédio','Doença','Xingamento leve','Desculpa para faltar','Motivo de briga','Presente ruim','Coisa que dá medo','Coisa grudenta','Coisa redonda','Coisa vermelha','Lugar para um encontro','País para viajar','Capital','Rio, mar ou lago','Mitologia ou lenda','Palavra em inglês','Verbo','Adjetivo','Nome de cachorro','Apelido','Novela','Programa de TV','Youtuber ou influencer','Marca de comida','Loja','Profissão estranha','Coisa que faz barulho','Coisa que tem no céu','Gíria','Hobby','Dança','Comida de vó','Coisa de escritório','Signo ou planeta','Emoji'];
const DEF_CATS = ['Nome','Animal','Cidade, estado ou país','Fruta, verdura ou legume','Objeto','Cor','Marca','Profissão','Comida','Filme ou série','Parte do corpo','Minha sogra é…'];
const FISH = '<path d="M2.5 12c3.4-4.6 9.4-6 14.2 0-4.8 6-10.8 4.6-14.2 0z"/><path d="M16.7 12l4.8-3.6v7.2zM7.6 11v.01"/>';
let coverT = 0, modePtr = false, modePend = false;
const modeOpen = () => !!(G && !modeMin && !presenting && !(G.mode === 'fluxo' && G.phase === 'write') && !(G.mode === 'senha' && G.phase === 'play') && !rsDrawing());
const modeEl = document.createElement('section'); modeEl.className = 'mode'; modeEl.hidden = true; document.getElementById('app').appendChild(modeEl);
const pill = document.createElement('button'); pill.className = 'mpill press'; pill.hidden = true; document.body.appendChild(pill);
pill.addEventListener('click', () => { if (G && G.mode === 'fluxo' && G.phase === 'write'){ openSheet('room', 'placar'); return; } modeMin = false; renderMode(); });

/* textos parecidos: ignora acentos, maiúsculas, artigos e plural simples */
function normT(s){ return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
function coreT(s){ return normT(s).replace(/^(o|a|os|as|um|uma|uns|umas|de|do|da) /, '').replace(/(oes|aes)$/, 'ao').replace(/s$/, ''); }
function lev(a, b){
  if (Math.abs(a.length - b.length) > 3) return 9;
  let p = Array.from({length: b.length + 1}, (_, i) => i);
  for (let i = 1; i <= a.length; i++){ const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j-1] + 1, p[j-1] + (a[i-1] === b[j-1] ? 0 : 1)); p = c; }
  return p[b.length];
}
function similar(x, y){
  const a = coreT(x), b = coreT(y);
  if (!a || !b) return false;
  if (a === b) return true;
  const L = Math.min(a.length, b.length);
  return L >= 4 && lev(a, b) <= (L >= 8 ? 2 : 1);
}
/* respostas: iguais só quando são a mesma palavra (sem acento, maiúscula, artigo e plural). "Bota" e "boca"
   são diferentes; ficam só como sugestão de "parecida", com um toque para juntar. */
const sameT = (x, y) => { const a = coreT(x), b = coreT(y); return !!a && a === b; };
const phon = s => coreT(s).replace(/qu(?=[ei])/g, 'k').replace(/c(?=[aou])/g, 'k').replace(/q/g, 'k').replace(/ss/g, 's').replace(/ch/g, 'x').replace(/h/g, '').replace(/y/g, 'i').replace(/w/g, 'v');
function nearT(x, y){
  const a = coreT(x), b = coreT(y); if (!a || !b || a === b) return false;
  if (phon(x) === phon(y)) return true;
  const L = Math.min(a.length, b.length);
  return L >= 4 && lev(a, b) <= (L >= 8 ? 2 : 1);
}
const half = n => Math.max(1, Math.ceil(n / 2));
function gPlayers(){ return NET.roster.filter(r => r.st !== 'off'); }
function gCard(id){ return NET.roster.find(x => x.id === id) || (G && G.cards && G.cards[id]) || {id, name:'Jogador'}; }
function gName(id){ return gCard(id).name || 'Jogador'; }
const gOnline = id => gPlayers().some(p => p.id === id);
/* todos que já jogaram esta partida (quem saiu continua no placar e pode ser ajustado) */
function gAll(){ return [...new Set([...gPlayers().map(p => p.id), ...Object.keys((G && G.cards) || {}), ...Object.keys((G && G.fish) || {})])]; }
function avChip(id, extra){ const r = gCard(id), c = /^#[0-9a-f]{6}$/i.test(r.accent || '') ? r.accent : '#ffad2a';
  return `<span class="mav" style="--c:${c};--oc:${lum(c) > .78 ? '#161616' : '#fff'}">${avatarHTML(r)}</span>${extra || ''}`; }
function act(a){ if (NET.role === 'host') gameAct(myId(), a); else if (NET.role === 'guest') oqPush(a); }
/* ---------- fila de ações do convidado: nada some numa queda ----------
   Cada ação do jogo ganha um número, fica guardada (também no celular, para sobreviver a recarregar a página) e é reenviada
   até o anfitrião confirmar (gak). O anfitrião guarda os números já executados e confirma de novo sem repetir: seguro para
   votos e outras ações de "liga/desliga". Respostas ('ans') são estado: só a mais nova precisa chegar. */
const OQ = {sid: uid().slice(0, 8), n: 0, q: [], iv: 0, sentAt: 0}, OQ_KEY = 'lousa.outq', OQ_TTL = 10 * 60e3;
const OQ_LAST = new Set(['ans', 'ssLog']);
function oqSave(){ try{ if (OQ.q.length) localStorage.setItem(OQ_KEY, JSON.stringify({code: NET.code || '', id: myId(), sid: OQ.sid, n: OQ.n, q: OQ.q})); else localStorage.removeItem(OQ_KEY); }catch(_){} }
function oqLoad(){
  try{ const o = JSON.parse(localStorage.getItem(OQ_KEY) || 'null');
    if (o && o.code === (NET.code || '') && o.id === myId() && Array.isArray(o.q)){ OQ.sid = o.sid; OQ.n = o.n || 0; OQ.q = o.q.filter(x => Date.now() - x.at < OQ_TTL); }
  }catch(_){}
}
function oqClear(){ OQ.q = []; try{ localStorage.removeItem(OQ_KEY); }catch(_){} }
function oqPush(a){
  if (OQ_LAST.has(a.t)) OQ.q = OQ.q.filter(x => x.a.t !== a.t);
  OQ.q.push({n: ++OQ.n, a, gid: G && G.gid || 0, r: G ? G.round : null, at: Date.now()}); oqSave();
  oqFlush(true);
}
/* a conexão está de pé? (ouviu o anfitrião há pouco) */
const netUp = () => !!(NET.host && NET.host.open && navigator.onLine !== false && Date.now() - (NET.hostSeen || 0) < 13000);
function oqFlush(fresh){
  if (NET.role !== 'guest' || !OQ.q.length){ clearInterval(OQ.iv); OQ.iv = 0; return; }
  OQ.q = OQ.q.filter(x => Date.now() - x.at < OQ_TTL);
  if (!OQ.iv) OQ.iv = setInterval(() => oqFlush(), 3000);
  const t = Date.now();
  // ação nova sai na hora; o reenvio só repete o que ficou sem resposta há mais de 2,5 s
  OQ.q.forEach(x => { if (fresh ? !x.s : (netUp() && t - (x.s || 0) > 2500)){ x.s = t; hostSend({k:'ga', a: x.a, n: x.n, sid: OQ.sid, gid: x.gid, r: x.r}); } });
  if (!OQ.q.length){ clearInterval(OQ.iv); OQ.iv = 0; oqSave(); }
}
function oqAck(m){ if (m.sid !== OQ.sid) return; const k = OQ.q.length; OQ.q = OQ.q.filter(x => x.n !== m.n); if (OQ.q.length !== k) oqSave(); if (!OQ.q.length){ clearInterval(OQ.iv); OQ.iv = 0; } }
/* anfitrião: números já executados por jogador (para não repetir um voto reenviado) */
const GAS = new Map();
function gaSeen(id, sid, n){ let e = GAS.get(id); if (!e || e.sid !== sid){ e = {sid, ns: new Set()}; GAS.set(id, e); } if (e.ns.has(n)) return true; e.ns.add(n); if (e.ns.size > 200){ e.ns.delete(e.ns.values().next().value); } return false; }
function gaSeenSnap(){ const o = {}; GAS.forEach((e, id) => { o[id] = {sid: e.sid, ns: [...e.ns].slice(-60)}; }); return o; }
function gaSeenLoad(o){ GAS.clear(); for (const id in (o || {})) GAS.set(id, {sid: o[id].sid, ns: new Set(o[id].ns || [])}); }
function gPush(){ setTimeout(renderScoreTag, 0); if (G){ (G.cards || (G.cards = {})); for (const r of NET.roster) if (r.st !== 'off') G.cards[r.id] = {id: r.id, name: r.name, icon: r.icon, accent: r.accent}; } saveHostSess(); if (!G){ netBroadcast({k:'gs', g:null}); renderMode(); return; } G.v = (G.v || 0) + 1; netBroadcast({k:'gs', g:G}); renderMode(); if (win === 'room') syncSheet(); }

function startMode(kind){
  if (NET.role !== 'host') return;
  // nada do jogo anterior pode continuar correndo (cronômetro, temporizadores do Conexões)
  if (G){ if (TM.run) stopTimer(); hostClear(cxT); MV.cxadj = false; ssClearT(); }
  const n = gPlayers().length;
  const sv = (S.g.modes || {})[kind];
  if (kind === 'stop'){
    // regras salvas da última partida: categorias aprovadas voltam já aprovadas, decisões do anfitrião continuam
    const cats = sv && sv.cats ? sv.cats.map(c => ({id: c.id, name: c.name, by:[], yes:[], no:[], st: c.st || 'auto', def: c.def})) : DEF_CATS.map((name, i) => ({id:'d' + i, name, by:[], yes:[], no:[], st:'auto', def: i < 6}));
    // o que a sessão já viu (votos e palavras de cada um) continua de uma partida para a outra
    const book = G && G.mode === 'stop' && G.book ? G.book : {v:{}, u:{}, sep:{}, g:0}; book.g++;
    G = {mode:'stop', phase:'setup', cats, out: sv ? sv.out.slice() : ['K','W','X','Y'], lv:{}, cfg: Object.assign({ncat:8, time:0, uniq:10, rep:5, swapMax:0, vote:'yn', review:'cat', order:'rand', rule:'normal', bonus:3, vtime:0, mem:true, draw:'flip'}, sv && sv.cfg), used:[], round:0, totals:{}, swap:[], swapped:0, book, stats:{}};
  }
  if (kind === 'con') G = {mode:'con', phase:'setup', cfg: Object.assign({}, CX_DEF, sv && sv.cfg), round:0, totals:{}, stars:{}, used:{}, mates:{}, base:[0, 0, 0, 0, 0]};
  if (kind === 'fluxo') G = {mode:'fluxo', phase:'setup', cfg: Object.assign({pool: Math.max(12, n * 6), tie:'none'}, sv && sv.cfg, {uniq2: !!(sv && sv.cfg && sv.cfg.uniq2v2)}), fish:{}, round:0, left:0};
  if (kind === 'rabisco') G = {mode:'rabisco', phase:'setup', cfg: Object.assign({}, RS_DEF, sv && sv.cfg), round:0, totals:{}, base:{}, order:[], nb:[], plog:[], fh:[], skips:{}, usedW:[]};
  if (kind === 'rabisco'){ Object.keys(RSD).forEach(k => delete RSD[k]); RS.bk = ''; }
  if (kind === 'senha'){ G = {mode:'senha', phase:'setup', cfg: Object.assign({}, SS_DEF, sv && sv.cfg), round:0, totals:{}, cards:{}, hist:[], adj:{}, pl:[], teams:[], plog:[]}; if (gPlayers().length > 1) G.cfg.room = 'on'; ssBank(); } // com gente na sala, os celulares entram
  if (G) G.gid = uid().slice(0, 6);
  modeMin = false; closeSheet(); gPush();
}
function endMode(){ if (NET.role !== 'host') return; if (G && (G.mode === 'stop' || G.mode === 'con' || G.mode === 'rabisco') && (TM.run || TM.paused)) stopTimer(); hostClear(cxT); ssClearT(); G = null; gPush(); }
/* regras perenes: o anfitrião não precisa configurar tudo de novo na próxima partida */
function saveModeRules(){
  if (!G || NET.role !== 'host') return;
  const m = (S.g.modes || (S.g.modes = {}));
  if (G.mode === 'stop'){ const inc = stopCats().map(c => c.id);
    m.stop = {cfg: G.cfg, out: lettersOut().filter(L => (G.lf || {})[L] !== 'in'), cats: G.cats.map(c => ({id: c.id, name: c.name, st: c.st, def: inc.includes(c.id)}))}; }
  if (G.mode === 'fluxo') m.fluxo = {cfg: G.cfg};
  if (G.mode === 'con') m.con = {cfg: G.cfg};
  if (G.mode === 'rabisco') m.rabisco = {cfg: G.cfg};
  if (G.mode === 'senha') m.senha = {cfg: G.cfg};
  save();
}

/* ---------- ações (só o anfitrião executa) ---------- */
function gameAct(from, a){
  if (!G || NET.role !== 'host' || !a) return;
  const host = from === myId(), n = gPlayers().length;
  if (G.mode === 'con'){ cxAct(from, a, host); return; }
  if (G.mode === 'rabisco'){ rsAct(from, a, host); return; }
  if (G.mode === 'senha'){ ssAct(from, a, host); return; }
  if (G.mode === 'stop'){
    if (a.t === 'catAdd' && G.phase === 'setup'){
      const name = String(a.name || '').trim().slice(0, 40); if (!name) return;
      const same = G.cats.find(c => similar(c.name, name) || (normT(c.name).length > 3 && normT(name).includes(normT(c.name))) || (normT(name).length > 3 && normT(c.name).includes(normT(name))));
      if (same){ if (!same.by.includes(from)) same.by.push(from); same.no = same.no.filter(x => x !== from); if (!same.yes.includes(from)) same.yes.push(from); }
      else G.cats.push({id: uid().slice(0, 6), name, by:[from], yes:[from], no:[], st:'auto'});
    }
    else if (a.t === 'catVote' && G.phase === 'setup'){
      const c = G.cats.find(x => x.id === a.id); if (!c) return;
      const mine = a.v > 0 ? c.yes : c.no, other = a.v > 0 ? c.no : c.yes;
      const i = mine.indexOf(from); if (i >= 0) mine.splice(i, 1); else { mine.push(from); const j = other.indexOf(from); if (j >= 0) other.splice(j, 1); }
    }
    else if (a.t === 'catSt' && host){ const c = G.cats.find(x => x.id === a.id); if (c) c.st = a.v; }
    else if (a.t === 'catDel' && host){ G.cats = G.cats.filter(x => x.id !== a.id); }
    else if (a.t === 'reset' && host && G.phase === 'setup'){ S.g.modes && delete S.g.modes.stop; const keep = G.totals; startMode('stop'); G.totals = keep; return; }
    else if (a.t === 'letter' && G.phase === 'setup'){
      const L = a.L; if (!LETTERS.includes(L)) return;
      (G.lf || (G.lf = {}));
      if (host){ G.out.forEach(x => { (G.lf[x] || (G.lf[x] = 'out')); }); G.out = []; G.lf[L] = letterOut(L) ? 'in' : 'out'; }
      else { const v = (G.lv[L] || (G.lv[L] = [])); const i = v.indexOf(from); if (i >= 0) v.splice(i, 1); else v.push(from); }
    }
    else if (a.t === 'letterAuto' && host && G.phase === 'setup'){ (G.lf || (G.lf = {})); G.out.forEach(x => { (G.lf[x] || (G.lf[x] = 'out')); }); G.out = []; delete G.lf[a.L]; }
    else if (a.t === 'cfg' && host){ G.cfg[a.k] = a.v; }
    else if (a.t === 'start' && host && G.phase === 'setup'){ saveModeRules(); G.final = stopCats().map(c => c.name); if (!G.final.length) return; drawLetter(); G.phase = 'draw'; }
    else if (a.t === 'draw' && host && G.phase === 'draw'){ drawLetter(); }
    else if (a.t === 'swap' && G.phase === 'draw'){
      if (G.cfg.swapMax && G.swapped >= G.cfg.swapMax) return;
      const i = G.swap.indexOf(from); if (i >= 0) G.swap.splice(i, 1); else G.swap.push(from);
      if (G.swap.length >= half(n)) drawLetter(true);
    }
    else if (a.t === 'go' && host && G.phase === 'draw'){ G.phase = 'play'; G.ans = {}; G.radj = {}; G.seq = null; G.vdone = {}; G.used.push(G.letter); G.round++; G.stopBy = null; G.full = []; G.firstFull = null; G.force = {}; G.corr = null; G.vtOver = -1; if (G.cfg.time) startTimer(G.cfg.time * 1000); else stopTimer(); }
    else if (a.t === 'ans' && G.ans && (G.phase === 'play' || G.phase === 'stopping' || G.phase === 'collect')){
      G.ans[from] = a.a;
      // quem já preencheu tudo aparece para a mesa (só avisa quando muda)
      const full = G.final.every((_, i) => String((a.a || {})[i] || '').trim()), had = ((G.full || (G.full = []))).includes(from);
      tvProg();
      if (G.phase === 'play' && full !== had){ if (full){ G.full.push(from); if (!G.firstFull) G.firstFull = from; } else G.full = G.full.filter(x => x !== from); gPush(); return; }
      saveHostSess(); return; }
    else if (a.t === 'stop' && G.phase === 'play'){ stopNow(from); return; }
    else if (a.t === 'hstop' && host && G.phase === 'play'){ stopNow('host'); return; }
    else if (a.t === 'bad' && G.phase === 'review'){ const k = a.k, m = (G.marks[k] || (G.marks[k] = {bad:[], ov:null})); if (k.split('|')[0] === from) return; const i = m.bad.indexOf(from); if (i >= 0) m.bad.splice(i, 1); else m.bad.push(from); }
    else if (a.t === 'link' && G.phase === 'review'){
      const l = (((G.links || (G.links = {})))[a.k] || (((G.links || (G.links = {})))[a.k] = {eq:[], neq:[], host:null}));
      if (host){
        // o anfitrião junta (ou separa) a resposta de todo o grupo igual, não só de uma pessoa
        const [ci0, x0, y0] = a.k.split('|'), gy = voteGroup(+ci0, y0).filter(z => z !== x0), gx = a.eq ? voteGroup(+ci0, x0).filter(z => !gy.includes(z)) : [x0];
        gx.forEach(p => gy.forEach(q => { if (p !== q){ const pk = pairKey(+ci0, p, q); (((G.links[pk] || (G.links[pk] = {eq:[], neq:[], host:null})))).host = a.eq; } }));
        const [ci, x, y] = a.k.split('|'), tx = String((G.ans[x] || {})[ci] || ''), ty = String((G.ans[y] || {})[ci] || ''), eq = nz(linkState(a.k), sameT(tx, ty));
        corrNote(+ci, `“${tx}” (${gName(x)}) e “${ty}” (${gName(y)}) ${eq ? 'agora contam como a mesma resposta' : 'agora contam como respostas diferentes'}.`, [x + '|' + ci, y + '|' + ci]); }
      else { const mine = a.eq ? l.eq : l.neq, other = a.eq ? l.neq : l.eq; const i = mine.indexOf(from); if (i >= 0) mine.splice(i, 1); else { mine.push(from); const j = other.indexOf(from); if (j >= 0) other.splice(j, 1); } }
    }
    else if (a.t === 'vote' && G.phase === 'review' && G.seq){
      const k = String(a.k || ''), [kid, kci] = k.split('|'); if (voteExcl(+kci, kid).includes(from)) return;
      // com o selo já mostrado, o voto não muda mais (um toque atrasado trocava "Anulada" por "Vale!" na frente de todos)
      if ((G.vdone || {})[k]) return;
      const m = (G.marks[k] || (G.marks[k] = {bad:[], ok:[], ov:null})); (m.ok || (m.ok = []));
      const was = m.ok.includes(from) ? 1 : m.bad.includes(from) ? -1 : 0;
      m.ok = m.ok.filter(x => x !== from); m.bad = m.bad.filter(x => x !== from);
      if (was !== a.v) (a.v > 0 ? m.ok : m.bad).push(from);
      gPush(); voteMaybeAdvance(); return;
    }
    else if (a.t === 'si' && host && G.phase === 'review' && G.seq){ hostClear(voteAdvT); voteAdvT = 0; voteAdvSi = -1; G.si = a.d > 0 ? siNext(G.si) : siPrev(G.si); if (G.si >= G.seq.length) G.phase = 'summary'; gPush(); voteMaybeAdvance(); return; }
    else if (a.t === 'radj' && host && G.phase === 'summary'){ (G.radj || (G.radj = {})); G.radj[a.id] = (G.radj[a.id] || 0) + a.d; }
    else if (a.t === 'pi' && host && G.phase === 'review'){ G.pi = Math.max(0, Math.min(G.porder.length, G.pi + a.d)); if (G.pi >= G.porder.length) G.phase = 'summary'; }
    else if (a.t === 'ov' && host && G.phase === 'review'){ const was = rowOf(a.k); const m = (G.marks[a.k] || (G.marks[a.k] = {bad:[], ov:null})); m.ov = a.v; const now = rowOf(a.k);
      if (was && now) corrNote(+a.k.split('|')[1], `“${was.t}” (${gName(was.id)}): ${was.pts} → ${now.pts} pts.`, [a.k]); }
    else if (a.t === 'force' && host && G.phase === 'review'){ (G.force || (G.force = {})); if (a.v) G.force[a.k] = a.v; else delete G.force[a.k]; const r = rowOf(a.k);
      if (r) corrNote(+a.k.split('|')[1], a.v === 'ok' ? `“${r.t}” (${gName(r.id)}) foi devolvida: agora vale ${r.pts}.` : `“${r.t}” (${gName(r.id)}) voltou a ser anulada.`, [a.k]); }
    else if (a.t === 'ci' && host && G.phase === 'review'){ G.ci = Math.max(0, Math.min(G.final.length, G.ci + a.d)); if (G.ci >= G.final.length) G.phase = 'summary'; }
    else if (a.t === 'back' && host && G.phase === 'summary'){ G.phase = 'review'; G.ci = G.final.length - 1; G.pi = (G.porder || []).length - 1; if (G.seq) G.si = G.seq.length - 1; }
    else if ((a.t === 'next' || a.t === 'finish') && host && G.phase === 'summary'){
      const r = stopScores(), adj = G.radj || {};
      for (const id in adj) if (!(id in r.tot)) r.tot[id] = 0;
      // estatísticas e memória da sessão: um erro aqui não pode impedir de seguir para a próxima letra
      try{ stopCommit(r, adj); }catch(err){ nlog('commit-err', String(err)); }
      try{ const lg = plogRound(G.round, `Letra ${G.letter}`, true);
        for (const id in r.tot){ G.final.forEach((cat, ci) => { const x = (r.res[ci] || []).find(o => o.id === id);
          plogAdd(lg, id, !x || !x.t ? {q: cat, a:'', k:'x', p:0, n:'em branco'} : {q: cat, a: x.t, p: x.pts, k: x.st !== 'ok' || !x.pts ? 'x' : x.dup.length ? 'd' : 'ok', n: x.st !== 'ok' ? x.why : x.zero ? 'repetida da partida' : x.dup.length ? 'igual a ' + nameList(x.dup) : x.bon ? `bônus +${x.bon}` : 'só você'}); }); }
        lg.tot = {}; for (const id in r.tot) lg.tot[id] = r.tot[id] + (adj[id] || 0); lg.adj = Object.assign({}, adj); }catch(err){ nlog('plog-err', String(err)); }
      for (const id in r.tot){ const v = r.tot[id] + (adj[id] || 0); G.totals[id] = (G.totals[id] || 0) + v; NET.scores[id] = (NET.scores[id] || 0) + v; }
      G.radj = {};
      if (a.t === 'finish'){ G.phase = 'end'; G.v0 = Date.now(); } else { G.phase = 'draw'; G.swap = []; drawLetter(); }
      pushRoster();
    }
    else return;
    gPush(); return;
  }
  if (G.mode === 'fluxo'){
    if (a.t === 'cfg' && host && G.phase === 'setup' || a.t === 'cfg' && host && a.k === 'inter'){ G.cfg[a.k] = a.v; if (a.k === 'uniq2') G.cfg.uniq2v2 = a.v; if (a.k === 'pool') G.cfg.poolMan = a.v !== fishSuggest(gPlayers().length); }
    else if (a.t === 'start' && host && G.phase === 'setup'){ if (!G.cfg.poolMan) G.cfg.pool = fishSuggest(n); saveModeRules(); G.left = G.cfg.pool; G.hist = []; G.round = 1; G.fish = {}; G.phase = 'write'; newRound(); }
    else if (a.t === 'move' && host && G.phase === 'judge'){
      for (const g of G.groups){ const i = g.ids.indexOf(a.id); if (i >= 0) g.ids.splice(i, 1); }
      if (a.to === 'new') G.groups.push({label: (G.ans[a.id] || '–'), ids:[a.id]}); else { const g = G.groups[a.to]; if (g) g.ids.push(a.id); }
      G.groups = G.groups.filter(g => g.ids.length); G.fov = {};
    }
    else if (a.t === 'fov' && host && G.phase === 'judge'){ G.fov[a.id] = a.v; }
    else if (a.t === 'merge' && host && G.phase === 'judge'){ const A = G.groups[a.from], B = G.groups[a.to]; if (!A || !B || A === B) return; B.ids.push(...A.ids); G.groups = G.groups.filter(g => g !== A); G.fov = {}; }
    else if (a.t === 'undo' && host && G.hist && G.hist.length && (G.phase === 'write' || G.phase === 'end' || G.phase === 'break')){
      // reabre a última conferência: devolve os peixes ao cardume e volta para os grupos
      const h = G.hist.pop();
      for (const id in h.f) G.fish[id] = Math.max(0, (G.fish[id] || 0) - h.f[id]);
      G.left += h.sum; G.round = h.round; G.groups = h.groups; G.ans = h.ans; G.fov = h.fov || {}; G.phase = 'judge';
      if (TM.run) stopTimer();
    }
    else if (a.t === 'fishAdj' && host){ G.fish[a.id] = Math.max(0, (G.fish[a.id] || 0) + a.d); G.left = Math.max(0, G.left - a.d); }
    else if (a.t === 'dispute' && G.phase === 'judge'){ balloon(gCard(from), 'dispute'); netBroadcast({k:'act', id: from, s:'dispute'}); return; }
    else if (a.t === 'confirm' && host && G.phase === 'judge'){
      const f = fluxoFish(); let sum = 0;
      for (const id in f){ G.fish[id] = (G.fish[id] || 0) + f[id]; sum += f[id]; }
      ((G.hist || (G.hist = []))).push({round: G.round, groups: JSON.parse(JSON.stringify(G.groups)), ans: G.ans, fov: G.fov, f, sum});
      G.left = Math.max(0, G.left - sum);
      if (G.left <= 0){ G.phase = 'end'; G.v0 = Date.now(); } else { G.round++; netBroadcast({k:'fishmsg', f}); fishToast(f); if (G.cfg.inter !== false){ G.phase = 'break'; if (TM.run) stopTimer(); } else { G.phase = 'write'; newRound(); } }
    }
    else if (a.t === 'next' && host && G.phase === 'break'){ G.phase = 'write'; newRound(); }
    else if (a.t === 'again' && host){ G.phase = 'setup'; G.fish = {}; G.round = 0; }
    else return;
    gPush();
  }
}
/* ---------- Adedonha ---------- */
/* entra quem tem mais Sim que Não (as da última partida começam aprovadas); o anfitrião pode fixar ou vetar */
const catScore = c => c.yes.length - c.no.length + (c.def ? .5 : 0);
function catState(c){ if (c.st === 'in' || c.st === 'out') return c.st; if (G.cfg.vote === 'rank') return rankIn().includes(c.id) ? 'in' : 'out'; return catScore(c) > 0 ? 'in' : 'out'; }
/* mais votadas: as N com mais votos entram (as da última partida desempatam) */
function rankIn(){
  const K = G.cfg.ncat || 6, fixed = G.cats.filter(c => c.st === 'in').length;
  return G.cats.map((c, i) => ({c, i})).filter(x => x.c.st === 'auto')
    .sort((a, b) => (b.c.yes.length - a.c.yes.length) || ((b.c.def ? 1 : 0) - (a.c.def ? 1 : 0)) || (a.i - b.i))
    .slice(0, Math.max(0, K - fixed)).map(x => x.c.id);
}
function stopCats(){
  const ok = G.cats.map((c, i) => ({c, i})).filter(x => catState(x.c) === 'in')
    .sort((a, b) => ((b.c.st === 'in') - (a.c.st === 'in')) || (catScore(b.c) - catScore(a.c)) || (a.i - b.i)).map(x => x.c);
  return G.cfg.ncat ? ok.slice(0, G.cfg.ncat) : ok;
}
/* letra sai com maioria dos votos (mais da metade); o anfitrião pode forçar dentro ou fora */
function letterOut(L){
  const f = (G.lf || {})[L] || (G.out.includes(L) ? 'out' : null);
  if (f) return f === 'out';
  return (G.lv[L] || []).length > gPlayers().length / 2;
}
function lettersOut(){ return LETTERS.filter(letterOut); }
function drawLetter(isSwap){
  if (isSwap && G.letter) G.used = G.used.concat(G.letter);
  const out = lettersOut();
  let pool = LETTERS.filter(L => !out.includes(L) && !G.used.includes(L) && L !== G.letter);
  if (!pool.length){ G.used = []; pool = LETTERS.filter(L => !out.includes(L) && L !== G.letter); }
  G.letter = pick(pool.length ? pool : LETTERS); G.swap = []; G.spin = (G.spin || 0) + 1; G.dseed = Math.floor(Math.random() * 2147483647);
  // todos (celulares e telão) começam o sorteio no mesmo instante, no relógio do anfitrião: dá tempo de a mensagem chegar
  G.dAt = Date.now() + (NET.role === 'host' && NET.mode === 'online' ? 1100 : 250);
  const tc = tvCfg(); G.tvq = tc.snd && tc.fx === 'tv' && tvPeers().some(pe => pe.tvst && pe.tvst.snd) ? 1 : 0;
  if (isSwap) G.swapped = (G.swapped || 0) + 1;
}
/* ordem da correção por jogador: sorteada, alfabética, de quem tem mais pontos ou de quem tem menos */
function reviewOrder(){
  const ids = Object.keys(G.ans || {});
  const o = G.cfg.order || 'rand';
  if (o === 'alpha') return ids.sort((a, b) => gName(a).localeCompare(gName(b), 'pt'));
  if (o === 'most' || o === 'least'){ const s = id => G.totals[id] || 0; return ids.sort((a, b) => o === 'most' ? s(b) - s(a) : s(a) - s(b)); }
  return ids.map(id => [Math.random(), id]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
}
/* correção "uma resposta por vez": categoria por categoria, um jogador por vez; respostas em branco ou com a
   letra errada nem entram (já valem 0). Depois de cada categoria, um resumo para o anfitrião conferir. */
function voteSeq(){
  const L = (G.letter || '').toLowerCase(), items = [];
  G.final.forEach((c, ci) => {
    G.porder.forEach(id => { const t = String((G.ans[id] || {})[ci] || '').trim(); if (t && normT(t)[0] === L) items.push({ci, id}); });
    items.push({ci, recap: 1});
  });
  return items;
}
/* quem vota: todos que jogaram a rodada (mais quem está na sala), menos o autor. Quem caiu continua contando
   por 45 s: a votação espera a pessoa voltar (o voto dela fica guardado); depois disso segue sem ela.
   O anfitrião pode sempre tocar em Próximo. */
const offSeen = {};
const VOTE_GRACE = 45000;
const voteCand = () => [...new Set([...(G.porder || []), ...gPlayers().filter(p => !p.spect).map(p => p.id)])];
/* quem escreveu a mesma resposta não vota nela; se todo mundo escreveu igual, todos votam */
function voteGroup(ci, id){
  const L = (G.letter || '').toLowerCase(), t = String((G.ans[id] || {})[ci] || '').trim();
  return (G.porder || []).filter(o => { if (o === id) return true; const u = String((G.ans[o] || {})[ci] || '').trim(); return u && normT(u)[0] === L && sameAns(ci, {id, t}, {id: o, t: u}); });
}
function voteExcl(ci, id){ const g = voteGroup(ci, id); if (!g.includes(id)) g.push(id); return voteCand().every(x => g.includes(x)) ? [] : g; }
function voteVoters(excl, all){
  if (!Array.isArray(excl)) excl = [excl];
  const ids = voteCand().filter(id => !excl.includes(id));
  const now = Date.now();
  return ids.filter(id => {
    if (gOnline(id)){ delete offSeen[id]; return true; }
    (offSeen[id] || (offSeen[id] = now));
    return all || now - offSeen[id] < VOTE_GRACE;
  });
}
function voteDone(k, excl){ const m = (G.marks || {})[k] || {}; return voteVoters(excl).every(id => (m.ok || []).includes(id) || (m.bad || []).includes(id)); }
/* resposta já decidida em outra rodada da sessão: não vota de novo */
function voteMemo(ci, id){
  if (G.cfg.mem === false) return null;
  const m = (G.marks || {})[id + '|' + ci] || {}; if ((m.ok || []).length || (m.bad || []).length) return null;
  return memV(ci, String((G.ans[id] || {})[ci] || '').trim());
}
/* respostas iguais à anterior na fila nem aparecem: a primeira decide por todas */
function siNext(si){ si++; while (G.seq[si] && !G.seq[si].recap && voteCanon(G.seq[si].ci, G.seq[si].id)) si++; return Math.min(G.seq.length, si); }
function siPrev(si){ si--; while (si > 0 && G.seq[si] && !G.seq[si].recap && voteCanon(G.seq[si].ci, G.seq[si].id)) si--; return Math.max(0, si); }
/* tempo para votar: quando acaba, valem os votos dados e segue */
let vtT = 0, vtSi = -1;
function voteArm(){
  const ok = NET.role === 'host' && G && G.mode === 'stop' && G.phase === 'review' && G.seq;
  const it = ok && G.seq[G.si];
  if (!ok || !it || it.recap || !G.cfg.vtime || voteCanon(it.ci, it.id) || voteMemo(it.ci, it.id)){ if (!ok || vtSi !== (G && G.si)){ hostClear(vtT); vtT = 0; vtSi = ok ? G.si : -1; } return; }
  if (vtSi === G.si && (vtT || G.vtOver === G.si)) return;
  hostClear(vtT); vtSi = G.si; const si = G.si;
  vtT = hostLater(() => { vtT = 0; if (G && G.mode === 'stop' && G.phase === 'review' && G.si === si){ G.vtOver = si; gPush(); voteMaybeAdvance(); } }, G.cfg.vtime * 1000);
}
let voteIv = 0;
function voteWatch(){
  if (voteIv) return;
  voteIv = setInterval(() => { if (!G || G.mode !== 'stop' || G.phase !== 'review' || !G.seq || NET.role !== 'host'){ clearInterval(voteIv); voteIv = 0; return; } voteMaybeAdvance(); renderMode(); }, 5000);
}
let voteAdvT = 0, voteAdvSi = -1;
function voteMaybeAdvance(){
  const it = G.seq && G.seq[G.si]; if (!it || it.recap) return;
  const ck = voteCanon(it.ci, it.id), k = ck || (it.id + '|' + it.ci), memo = !ck && voteMemo(it.ci, it.id);
  if (!ck && !memo && G.vtOver !== G.si && !voteDone(k, voteExcl(it.ci, it.id))) return;
  // o anfitrião marca o cartão como decidido para todos (cada aparelho podia achar que já tinham votado todos)
  if (!ck && !memo && !(G.vdone || {})[k]){ ((G.vdone || (G.vdone = {})))[k] = Date.now(); gPush(); return; }
  // zerada ou bônus: espera a animação dos pontos terminar
  const r = rowOf(it.id + '|' + it.ci), slow = r && r.st === 'ok' && (r.zero || r.bon || (voteGroup(it.ci, it.id).length > 1 && G.cfg.rep < G.cfg.uniq));
  const si = G.si; if (voteAdvSi === si && voteAdvT) return; hostClear(voteAdvT); voteAdvSi = si;
  voteAdvT = hostLater(() => { voteAdvT = 0; if (G && G.mode === 'stop' && G.phase === 'review' && G.si === si){ G.si = siNext(G.si); if (G.si >= G.seq.length) G.phase = 'summary'; gPush(); } }, ck ? 2200 : slow ? (r.bon ? 5400 : 4000) : memo ? 2600 : 1900);
}
function stopNow(by){
  if (!G || G.phase !== 'play') return;
  G.phase = 'stopping'; G.stopBy = by || null; stopTimer(); gPush();
  setTimeout(() => {
    if (!G || G.phase !== 'stopping') return;
    G.phase = 'collect'; gPush();
    setTimeout(() => { if (!G || G.phase !== 'collect') return; G.ans[myId()] = MV.ans; G.phase = 'review'; G.ci = 0; G.pi = 0; G.marks = {}; G.links = {}; G.porder = reviewOrder(); G.seq = (G.cfg.review || 'cat') === 'player' ? voteSeq() : null; G.si = 0; G.vtOver = -1; gPush(); }, 2300);
  }, 2000);
}
/* pontos da rodada: em branco ou letra errada 0; anulada pela maioria 0; repetida e única conforme a regra */
/* "igual a…": a mesa pode juntar (ou separar) respostas que a comparação automática errou.
   Vale na hora quando o anfitrião marca; quando outro jogador marca, vale com a maioria. */
const pairKey = (ci, a, b) => ci + '|' + [a, b].sort().join('|');
function linkState(k){
  const l = (G.links || {})[k]; if (!l) return null;
  if (l.host != null) return l.host;
  const n = gPlayers().length;
  const yes = l.eq.length, no = l.neq.length;
  return yes > n / 2 ? true : no > n / 2 ? false : null;
}
function sameAns(ci, r, o){ const m = linkState(pairKey(ci, r.id, o.id)); return m != null ? m : sameT(r.t, o.t); }
/* parecida (não juntada nem separada ainda): vira um aviso com botão para juntar */
function nearAns(ci, r, o){ return linkState(pairKey(ci, r.id, o.id)) == null && nearT(r.t, o.t); }
/* na correção uma por vez, respostas iguais são votadas uma vez só: a primeira da fila decide pelas outras */
function voteCanon(ci, id){
  const r = {id, t: String((G.ans[id] || {})[ci] || '').trim()};
  for (const x of (G.seq || [])){
    if (x.recap || x.ci !== ci) continue;
    if (x.id === id) return null;
    if (sameAns(ci, r, {id: x.id, t: String((G.ans[x.id] || {})[ci] || '').trim()})) return x.id + '|' + ci;
  }
  return null;
}
/* anulada: mais "Não vale" que "Vale". No empate, vale a regra escolhida: vale, anula ou o anfitrião desempata */
const hostId = () => NET.role === 'host' ? myId() : ((NET.roster.find(r => r.host) || {}).id);
function annulled(m, n){
  const no = m.bad.length; if (!no) return false;
  const yes = G.seq ? (m.ok || []).length : Math.max(1, n - 1) - no;
  if (G.seq ? no > yes : no > Math.max(1, n - 1) / 2) return true;
  const tie = G.seq ? no === yes : no === Math.max(1, n - 1) / 2;
  if (!tie) return false;
  const tv = G.cfg.tieV || 'ok', h = hostId();
  return tv === 'no' || (tv === 'host' && m.bad.includes(h));
}
function stopScores(){
  const ids = Object.keys(G.ans || {}).filter(id => gPlayers().some(p => p.id === id) || G.ans[id]);
  const res = [], tot = {}; ids.forEach(id => tot[id] = 0);
  const L = (G.letter || '').toLowerCase();
  G.final.forEach((cat, ci) => {
    const rows = ids.map(id => {
      const t = String((G.ans[id] || {})[ci] || '').trim(), ck = G.seq ? voteCanon(ci, id) : null;
      const m = Object.assign({bad:[], ok:[], ov:null}, (G.marks || {})[ck || (id + '|' + ci)] || {}, {ov: nz(((G.marks || {})[id + '|' + ci] || {}).ov, null)});
      const fz = (G.force || {})[id + '|' + ci] || null;
      let st = 'ok', why = '', ann = false, mem = null;
      if (!t){ st = 'x'; why = 'em branco'; }
      else if (normT(t)[0] !== L){ st = 'x'; why = `não começa com ${G.letter}`; }
      else if (fz){ if (fz === 'no'){ st = 'x'; why = 'anulada pelo anfitrião'; ann = true; } }
      else {
        mem = !(m.bad.length || (m.ok || []).length) && G.cfg.mem !== false ? memV(ci, t) : null;
        if (mem === 'no'){ st = 'x'; why = 'anulada em rodada anterior'; ann = true; }
        else if (annulled(m, ids.length)){ st = 'x'; why = 'anulada'; ann = true; }
      }
      return {id, t, st, why, ann, mem, fz, bad: m.bad, ok: m.ok || [], ov: m.ov, dup: [], near: []};
    });
    rows.forEach(r => { if (r.st !== 'ok') return; r.dup = rows.filter(o => o !== r && o.st === 'ok' && sameAns(ci, r, o)).map(o => o.id); r.near = rows.filter(o => o !== r && o.st === 'ok' && nearAns(ci, r, o)).map(o => o.id); });
    rows.forEach(r => {
      r.base = r.dup.length ? G.cfg.rep : G.cfg.uniq;
      // palavra repetida na sessão: zera ou, na regra do bônus, a diferente ganha extra
      r.prev = r.st === 'ok' && G.cfg.rule === 'zero' ? prevUse(r.id, ci, r.t) : null;
      r.zero = !!r.prev;
      r.bon = r.st === 'ok' && G.cfg.rule === 'bonus' && hadLetter(r.id, ci) && !prevUse(r.id, ci, r.t) ? (G.cfg.bonus || 3) : 0;
      if (r.bon){ const e = (((((G.book || {}).u || {})[r.id]) || {})[catK(ci)] || []).filter(e => e.k[0] === L).pop(); r.before = e ? (e.t || e.k) : ''; }
      r.auto = r.st !== 'ok' || r.zero ? 0 : r.base + r.bon; r.pts = r.ov != null ? r.ov : r.auto; tot[r.id] += r.pts; });
    res.push(rows);
  });
  return {res, tot};
}
const catK = ci => normT(G.final[ci]);
function rowOf(k){ const [id, ci] = String(k).split('|'); const r = stopScores().res[+ci]; return r && r.find(x => x.id === id); }
const sepHas = (ci, a, b) => (((G.book || {}).sep || {})[catK(ci)] || []).includes([normT(a), normT(b)].sort().join('|'));
/* veredito guardado na sessão para esta categoria (mesma palavra ou mesma grafia-base, se não foram separadas) */
function memV(ci, t){
  const v = ((G.book || {}).v || {})[catK(ci)]; if (!v || !t) return null;
  const k = normT(t); if (v[k]) return v[k];
  for (const x in v) if (coreT(x) === coreT(t) && !sepHas(ci, x, t)) return v[x];
  return null;
}
function prevUse(id, ci, t){
  const u = ((((G.book || {}).u || {})[id]) || {})[catK(ci)]; if (!u || !t) return null;
  const k = normT(t); return u.find(e => e.k === k || (coreT(e.k) === coreT(t) && !sepHas(ci, e.k, t))) || null;
}
const hadLetter = (id, ci) => (((((G.book || {}).u || {})[id]) || {})[catK(ci)] || []).some(e => e.k[0] === (G.letter || '').toLowerCase());
const prevLabel = e => e.g === (G.book || {}).g ? `na rodada ${e.r}` : 'numa partida anterior';
/* correção do anfitrião: todos veem o que mudou */
function corrNote(ci, msg, ks){ G.corr = {n: ((G.corr && G.corr.n) || 0) + 1, ci, msg, ks}; }
/* fim da rodada: guarda votos, palavras de cada um e números para os destaques */
function stopCommit(r, adj){
  const B = (G.book || (G.book = {v:{}, u:{}, sep:{}, g:1})), L = (G.letter || '').toLowerCase(), st = (G.stats || (G.stats = {}));
  const S = id => (st[id] || (st[id] = {uq:0, same:0, ann:0, blank:0, bon:0, zero:0, stop:0, fast:0, best:0, long:'', climb:0}));
  r.res.forEach((rows, ci) => { const cat = catK(ci);
    rows.forEach(row => { const s = S(row.id);
      if (!row.t){ s.blank++; return; }
      if (normT(row.t)[0] !== L) return;
      ((B.v[cat] || (B.v[cat] = {})))[normT(row.t)] = row.st === 'ok' ? 'ok' : 'no';
      if (row.st !== 'ok'){ s.ann++; return; }
      ((((B.u[row.id] || (B.u[row.id] = {})))[cat] || (((B.u[row.id] || (B.u[row.id] = {})))[cat] = []))).push({k: normT(row.t), t: row.t, r: G.round, g: B.g});
      if (row.dup.length) s.same++; else s.uq++;
      if (row.zero) s.zero++; if (row.bon) s.bon++;
      if (row.t.length > s.long.length) s.long = row.t;
    });
    rows.forEach(a => rows.forEach(b => { if (a.id < b.id && a.t && b.t && linkState(pairKey(ci, a.id, b.id)) === false){ const p = [normT(a.t), normT(b.t)].sort().join('|'); ((B.sep[cat] || (B.sep[cat] = []))).includes(p) || B.sep[cat].push(p); } }));
  });
  if (G.stopBy && G.stopBy !== 'host') S(G.stopBy).stop++;
  if (G.firstFull) S(G.firstFull).fast++;
  const before = Object.keys(G.totals).sort((a, b) => G.totals[b] - G.totals[a]);
  const after = [...new Set([...before, ...Object.keys(r.tot)])].sort((a, b) => ((G.totals[b] || 0) + (r.tot[b] || 0) + (adj[b] || 0)) - ((G.totals[a] || 0) + (r.tot[a] || 0) + (adj[a] || 0)));
  for (const id in r.tot){ const s = S(id); s.best = Math.max(s.best, r.tot[id] + (adj[id] || 0)); const b = before.indexOf(id); if (G.round > 1 && b >= 0) s.climb = Math.max(s.climb, b - after.indexOf(id)); }
}
/* ---------- Segue o Fluxo ---------- */
function fluxoGroups(list){
  const groups = [];
  G.ans = {};
  for (const g of list){
    const t = (g.text || '').trim(), key = t || (g.strokes && g.strokes.length ? '(desenho)' : '(em branco)');
    G.ans[g.id] = key;
    const hit = t && groups.find(x => x.label && coreT(x.label) === coreT(t));
    if (hit) hit.ids.push(g.id); else groups.push({label: key, ids:[g.id]});
  }
  return groups;
}
function fluxoFlow(){
  const gs = G.groups, max = Math.max(0, ...gs.map(g => g.ids.length));
  const top = gs.filter(g => g.ids.length === max);
  return max >= 2 && top.length === 1 ? gs.indexOf(top[0]) : -1;
}
function fluxoFish(){
  const flow = fluxoFlow(), f = {};
  G.groups.forEach((g, gi) => g.ids.forEach(id => {
    let v;
    if (flow < 0) v = G.cfg.tie === 'all' ? 1 : 0;
    else v = gi === flow ? 0 : (G.cfg.uniq2 && g.ids.length === 1 ? 2 : 1);
    f[id] = G.fov && G.fov[id] != null ? G.fov[id] : v;
  }));
  for (const id of gAll()) if (f[id] == null) f[id] = (G.fov && G.fov[id]) || 0;
  return f;
}
/* placar do Segue o Fluxo: nome, peixes na mão, peixes desta rodada; quem criou a sala ajusta com − e + */
function fishTable(f, host){
  const rows = gAll().map(id => ({id, n: G.fish[id] || 0, add: (f && f[id]) || 0})).sort((a, b) => (a.n + a.add) - (b.n + b.add));
  return `<div class="ftab">${rows.map((x, i) => `<div class="frow pvok ${x.id === myId() ? 'me' : ''} ${gOnline(x.id) ? '' : 'off'}" data-pv="${x.id}">
    <span class="pos">${i + 1}</span>${avChip(x.id)}<span class="sn">${esc(gName(x.id))}${gOnline(x.id) ? '' : ' <small>saiu</small>'}</span>
    ${x.add ? `<i class="add">+${x.add}</i>` : ''}
    ${host ? `<button class="sbtn press" data-fadj="${x.id}" data-d="-1" aria-label="Menos">−</button>` : ''}<b class="fn">${svg(FISH, 1.8)}${x.n}</b>${host ? `<button class="sbtn press" data-fadj="${x.id}" data-d="1" aria-label="Mais">+</button>` : ''}</div>`).join('')}</div>`;
}
function fluxoStep(){
  const rm = revModeNow();
  if (rm === 'timer' && !TM.run) return NET.role === 'host' ? `Rodada ${G.round} · toque em Começar tempo` : `Rodada ${G.round} · aguarde o tempo começar`;
  if (rm === 'timer') return `Rodada ${G.round} · escreva antes do tempo acabar`;
  if (rm === 'each') return NET.role === 'host' ? `Rodada ${G.round} · quando todos mostrarem, Conferir` : `Rodada ${G.round} · escreva e mostre`;
  return `Rodada ${G.round} · escreva e toque em Pronto`;
}
function fishToast(f){ if (!G) return; const n = (f || {})[myId()] || 0; toast(n ? `Você pegou ${n} ${n === 1 ? 'peixe' : 'peixes'}. Total: ${G.fish[myId()] || 0}` : `Seguiu o fluxo! Total: ${G.fish[myId()] || 0} peixes`); }
/* cardume sugerido: o jogo de caixa tem 50 peixes para até 8 pessoas (~6 por pessoa); aqui escala com a mesa */
const fishSuggest = n => Math.max(12, Math.round(Math.max(2, n) * 6));
function fishHint(n){ const p = fishSuggest(n); return `Sugestão para ${n} ${n === 1 ? 'jogador' : 'jogadores'}: ${p} peixes (6 por pessoa, como no jogo de caixa). Dá umas ${Math.max(3, Math.round(p / Math.max(1, n / 2)))} rodadas.`; }
function fluxoAfterReveal(list){
  if (!G || G.mode !== 'fluxo' || G.phase !== 'write' || NET.role !== 'host') return;
  G.groups = fluxoGroups(list); G.fov = {}; G.phase = 'judge'; gPush();
}

/* ================= Conexões: 5 dados de cores, 10 pares de conceitos ================= */
/* cada cor tem 2 dados (6 faces) e cada face tem frente e verso, como as cartelas do jogo de caixa.
   rodada 1: um dado de cada cor, frente · 2: o mesmo, verso · 3: o outro dado, frente · 4: verso · depois recomeça */
// ícones próprios dos conceitos (fonte: mockups/icones-conceitos-fonte.js): grade 24, traço arredondado + partes chapadas
const CX_IC = {"run-fast":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"16.2\" cy=\"4.3\" r=\"2.2\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M14.3 7.9L11.6 12.8\" stroke-width=\"2.5\"/><path d=\"M14 8.3L10.6 8.9L8.6 11.2\" stroke-width=\"2.1\"/><path d=\"M14 8.3L16.2 10.9L19.1 10.3\" stroke-width=\"2.1\"/><path d=\"M11.6 12.8L15 14.8L14.1 19.8\" stroke-width=\"2.5\"/><path d=\"M11.6 12.8L9.9 16.6L5.8 17.4\" stroke-width=\"2.5\"/><path d=\"M2.4 6.6H6.2M1.8 10H4.8M2.6 13.4H5.6\"/></g>","music":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" d=\"M9.4 6.2L19.4 4.2V7L9.4 9Z\"/><path d=\"M9.4 6.2V17.6M19.4 4.2V15.6\"/><path fill=\"currentColor\" d=\"M4.4 17.9a2.5 1.9 0 1 0 5 0a2.5 1.9 0 1 0 -5 0Z\" transform=\"rotate(-18 6.9 17.9)\"/><path fill=\"currentColor\" d=\"M14.399999999999999 15.9a2.5 1.9 0 1 0 5 0a2.5 1.9 0 1 0 -5 0Z\" transform=\"rotate(-18 16.9 15.9)\"/></g>","castle":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M2.6 21.4H21.4\"/><path d=\"M3.1 21.4V14.4H5.1V21.4M18.9 21.4V14.4H20.9V21.4\"/><path d=\"M6.4 21.4V11.6H8.8V21.4M15.2 21.4V11.6H17.6V21.4\"/><path d=\"M10.2 15.4V8.6H13.8V15.4\"/><path d=\"M5.1 16.2H6.4M8.8 15.4H15.2M17.6 16.2H18.9\"/><path fill=\"currentColor\" d=\"M2.7 14.2L4.1 9.4L5.5 14.2Z\"/><path fill=\"currentColor\" d=\"M18.5 14.2L19.9 9.4L21.3 14.2Z\"/><path fill=\"currentColor\" d=\"M6 11.4L7.6 5L9.2 11.4Z\"/><path fill=\"currentColor\" d=\"M14.8 11.4L16.4 5L18 11.4Z\"/><path fill=\"currentColor\" d=\"M9.8 8.4L12 2.6L14.2 8.4Z\"/><path d=\"M12 2.6V1.2\"/><path fill=\"currentColor\" d=\"M12 1.1L13.8 1.6L12 2.1Z\" stroke-width=\"1\"/><path fill=\"currentColor\" d=\"M10.6 21.4V19A1.4 1.4 0 0 1 13.4 19V21.4Z\" stroke-width=\"1\"/><circle cx=\"12\" cy=\"11.2\" r=\"0.75\" fill=\"currentColor\" stroke=\"none\"/></g>","cellphone":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><g fill=\"currentColor\" stroke=\"none\"><path d=\"M17 19H7V5h10m0-4H7c-1.11 0-2 .89-2 2v18a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V3a2 2 0 0 0-2-2\"/></g></g>","unicorn-variant":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M10.4 21.2C10.4 18.4 9.6 16.4 8.4 15.2C7.6 15.8 6.4 16.2 5 16C3.8 15.8 3.1 14.8 3.2 13.8C3.3 12.8 3.9 12.2 4.6 11.6L8.6 7.4L10.8 3.4L12.6 6.8C16.2 8.2 17.8 12.6 17.6 21.2\"/><path fill=\"currentColor\" d=\"M7.9 8.1L5.4 2.2L9.9 6.6Z\"/><path fill=\"currentColor\" d=\"M12.8 6.6C15.4 6 17.9 7.4 18.6 9.8C19.8 9.8 20.7 11 20.2 12.2C21.4 12.9 21.4 14.6 20.4 15.3C21.2 16.5 20.6 18.2 19.3 18.3L18.4 21.2H17.6C17.8 12.6 16.2 8.2 12.8 6.6Z\" stroke-width=\"1\"/><circle cx=\"7.7\" cy=\"10.6\" r=\"1\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"4.6\" cy=\"13.3\" r=\"0.5\" fill=\"currentColor\" stroke=\"none\"/></g>","bike":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><g fill=\"currentColor\" stroke=\"none\"><path d=\"M5 20.5A3.5 3.5 0 0 1 1.5 17A3.5 3.5 0 0 1 5 13.5A3.5 3.5 0 0 1 8.5 17A3.5 3.5 0 0 1 5 20.5M5 12a5 5 0 0 0-5 5a5 5 0 0 0 5 5a5 5 0 0 0 5-5a5 5 0 0 0-5-5m9.8-2H19V8.2h-3.2l-1.94-3.27c-.29-.5-.86-.83-1.46-.83c-.47 0-.9.19-1.2.5L7.5 8.29C7.19 8.6 7 9 7 9.5c0 .63.33 1.16.85 1.47L11.2 13v5H13v-6.5l-2.25-1.65l2.32-2.35m5.93 13a3.5 3.5 0 0 1-3.5-3.5a3.5 3.5 0 0 1 3.5-3.5a3.5 3.5 0 0 1 3.5 3.5a3.5 3.5 0 0 1-3.5 3.5m0-8.5a5 5 0 0 0-5 5a5 5 0 0 0 5 5a5 5 0 0 0 5-5a5 5 0 0 0-5-5m-3-7.2c1 0 1.8-.8 1.8-1.8S17 1.2 16 1.2S14.2 2 14.2 3S15 4.8 16 4.8\"/></g></g>","human-male-female":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"6.6\" cy=\"4\" r=\"2.2\" fill=\"currentColor\" stroke=\"none\"/><path fill=\"currentColor\" d=\"M4.4 7.6H8.8A1 1 0 0 1 9.8 8.6V14H3.4V8.6A1 1 0 0 1 4.4 7.6Z\"/><path d=\"M5.5 14.6V21M7.7 14.6V21\" stroke-width=\"2.3\"/><circle cx=\"17.4\" cy=\"4\" r=\"2.2\" fill=\"currentColor\" stroke=\"none\"/><path fill=\"currentColor\" d=\"M16 7.6H18.8L21 15.2H13.8Z\"/><path d=\"M16.3 15.6V21M18.5 15.6V21\" stroke-width=\"2.3\"/></g>","movie-open":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><g fill=\"currentColor\" stroke=\"none\"><path d=\"m20.84 2.18l-3.93.78l2.74 3.54l1.97-.4zm-6.87 1.36L12 3.93l2.75 3.53l1.96-.39zm-4.9.96l-1.97.41l2.75 3.53l1.96-.39zm-4.91 1l-.98.19a2 2 0 0 0-1.57 2.35L2 10l4.9-.97zM2 10v10a2 2 0 0 0 2 2h16c1.11 0 2-.89 2-2V10z\"/></g></g>","gift":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"4\" y=\"11\" width=\"16\" height=\"10.2\" rx=\"1\"/><rect x=\"2.8\" y=\"7.4\" width=\"18.4\" height=\"3.6\" rx=\"1\"/><path fill=\"currentColor\" d=\"M10.8 7.4H13.2V21.2H10.8Z\" stroke=\"none\"/><path d=\"M12 7.4C9.6 3 5.6 4.2 7 6.4C7.6 7.2 9.4 7.4 12 7.4C14.6 7.4 16.4 7.2 17 6.4C18.4 4.2 14.4 3 12 7.4Z\"/></g>","rocket-launch":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><g transform=\"rotate(40 12 12)\"><path d=\"M12 2.2C15.2 4.8 16 9 15.4 15.2H8.6C8 9 8.8 4.8 12 2.2Z\"/><circle cx=\"12\" cy=\"9\" r=\"1.8\"/><path fill=\"currentColor\" d=\"M8.7 11.6L5.8 14.6L6 17.2L8.9 15.4Z\"/><path fill=\"currentColor\" d=\"M15.3 11.6L18.2 14.6L18 17.2L15.1 15.4Z\"/><path fill=\"currentColor\" d=\"M10.2 16.8H13.8C13.8 19 12.8 20.4 12 21.4C11.2 20.4 10.2 19 10.2 16.8Z\"/></g><path fill=\"currentColor\" d=\"M4.6 3Q5.04 4.56 6.6 5Q5.04 5.44 4.6 7Q4.159999999999999 5.44 2.5999999999999996 5Q4.159999999999999 4.56 4.6 3Z\" stroke=\"none\"/><path fill=\"currentColor\" d=\"M19.6 17.7Q19.93 18.87 21.1 19.2Q19.93 19.529999999999998 19.6 20.7Q19.270000000000003 19.529999999999998 18.1 19.2Q19.270000000000003 18.87 19.6 17.7Z\" stroke=\"none\"/></g>","x-hat":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M2.6 18.7C2.6 20.7 21.4 20.7 21.4 18.7C21.4 17.1 17.6 16.3 12 16.3C6.4 16.3 2.6 17.1 2.6 18.7Z\"/><path d=\"M6.7 16.6L10.6 6C11.4 3.8 13.4 2.7 16 3.2C17.5 3.5 18.7 4.4 19.5 5.7C17.6 5 15.9 5.5 15.3 7.2L17.4 16.6\"/><path fill=\"currentColor\" d=\"M7.7 13.9H16.8L17.3 16.4H6.8Z\" stroke-width=\"1\"/><path fill=\"currentColor\" d=\"M12 8.5Q12.418 9.982000000000001 13.9 10.4Q12.418 10.818 12 12.3Q11.582 10.818 10.1 10.4Q11.582 9.982000000000001 12 8.5Z\" stroke=\"none\"/><circle cx=\"14.3\" cy=\"7.6\" r=\"0.65\" fill=\"currentColor\" stroke=\"none\"/><path fill=\"currentColor\" d=\"M4.4 4.1Q4.862 5.738 6.5 6.2Q4.862 6.662 4.4 8.3Q3.938 6.662 2.3000000000000003 6.2Q3.938 5.738 4.4 4.1Z\" stroke=\"none\"/></g>","spider":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><g fill=\"currentColor\" stroke=\"none\"><path d=\"m21.29 16.71l1.42-1.42l-3.21-3.18l-3-.85l1.91-.26l4.19-3.2l-1.2-1.6l-3.81 2.85l-2.68.45l3.2-3.19L17 1.76l-2 .48l.86 3.45l-1.1 1.14a3 3 0 0 0-5.52 0L8.11 5.69L9 2.24l-2-.48l-1.11 4.55l3.2 3.19l-2.69-.45L2.6 6.2L1.4 7.8L5.6 11l1.86.31l-3 .85l-3.17 3.13l1.42 1.42l2.79-2.82l2.37-.67L4 16.54V22h2v-4.54l1.56-1.34a4.5 4.5 0 0 0 8.88 0L18 17.46V22h2v-5.46l-3.87-3.32l2.37.67Z\"/></g></g>","earth":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"9.6\"/><path fill=\"currentColor\" d=\"M7.4 5.2C9.6 4.9 11 6.3 10.5 8.1C10.1 9.5 8.6 9.6 8.8 11.1C9 12.6 10.8 13 11 15C11.2 17 9.9 18.9 9 19.7C8.8 17.8 7.8 16.6 6.6 15.6C5.4 14.6 5.8 13 4.6 12.2C4.5 9.4 5.4 6.7 7.4 5.2Z\" stroke-width=\"1\"/><path fill=\"currentColor\" d=\"M14.6 5.3C16.8 5.8 18.6 7.3 19.6 9.4C18.7 10.2 17.5 9.8 16.9 10.8C16.3 11.8 17.9 12.6 17.5 13.8C17.1 15 15.5 14.6 14.9 13.4C14.3 12 13.3 11.4 13.5 10C13.7 8.8 15.1 8.6 14.9 7.6C14.7 6.8 14 6.2 14.6 5.3Z\" stroke-width=\"1\"/><path fill=\"currentColor\" d=\"M16.4 16.6C17.4 16.2 18.4 16.6 18.6 17.4C18 18 17.2 18.4 16.4 18.4C16 17.8 15.9 17 16.4 16.6Z\" stroke-width=\"1\"/></g>","star-shooting":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" d=\"M15.6 2.4L17.07 6.18L21.12 6.41L17.98 8.97L19.01 12.89L15.6 10.7L12.19 12.89L13.22 8.97L10.08 6.41L14.13 6.18Z\" stroke-width=\"1.2\"/><path d=\"M8.8 15L4 19.8M12.3 15.6L8.6 19.3M8.2 11.6L4.4 15.4\"/><path fill=\"currentColor\" d=\"M4.8 2.9Q5.218 4.382 6.699999999999999 4.8Q5.218 5.218 4.8 6.699999999999999Q4.382 5.218 2.9 4.8Q4.382 4.382 4.8 2.9Z\" stroke=\"none\"/></g>","pine-tree":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 2.2L16.6 8H14.4L18.6 13.4H15.8L20.2 18.6H3.8L8.2 13.4H5.4L9.6 8H7.4Z\"/><path fill=\"currentColor\" d=\"M10.7 18.8H13.3V21.8H10.7Z\" stroke-width=\"1.2\"/></g>","slide":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4.2 21.4V6.4M7.4 21.4V6.4M4.2 10.2H7.4M4.2 13.8H7.4M4.2 17.4H7.4M4.2 6.4C4.2 3.6 7.4 3.6 7.4 6.4\"/><path d=\"M7.4 7.6C12.4 7.6 12.2 16.8 20.6 17.2V19.8C11 19.6 11.6 10.2 7.4 10.2\"/><path d=\"M15 18.6V21.4\"/></g>","elephant":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6.6 6.2C9 4.4 12.5 4.6 14.3 6.3C16.6 5.2 20.6 6.4 21.3 10.6C21.7 12.8 21.3 14.6 20.6 15.6V21H17.9V17.2C15.5 17.8 13.1 17.8 11.1 17.2V21H8.3V16C7.7 15.4 7.4 14.5 7.3 13.6C6.6 15.4 6.4 17.8 6 19.2C5.7 20.3 4.6 20.8 3.6 20.1M3.6 20.1C3.2 19.8 3.3 19.1 3.6 18.6C4.1 16.6 4 14.4 4.1 12.2C4.2 9.2 5 7.4 6.6 6.2\"/><path d=\"M9.4 7.4C12.6 6.6 14.6 8.4 14.4 11.4C14.2 13.8 12.4 15 10.5 14.8C9.7 14.1 9.4 12.8 8.7 12\"/><path d=\"M7.2 13.4C6.9 14.7 5.9 15.4 4.9 15.3\" stroke-width=\"1.3\"/><circle cx=\"6.7\" cy=\"9.9\" r=\"0.85\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M21.2 11.4C22.3 12.5 22.4 13.9 22 15.2\"/><path d=\"M8.3 21H11.1M17.9 21H20.6\" stroke-width=\"1\"/></g>","book-open-variant":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 6.6C9.6 4.9 6.4 4.5 3 5.1V18.6C6.4 18 9.6 18.4 12 20.1C14.4 18.4 17.6 18 21 18.6V5.1C17.6 4.5 14.4 4.9 12 6.6Z\"/><path d=\"M12 6.6V20.1\"/><path d=\"M5.4 8.6C6.8 8.4 8.2 8.6 9.6 9.2M5.4 11.8C6.8 11.6 8.2 11.8 9.6 12.4M5.4 15C6.8 14.8 8.2 15 9.6 15.6M14.4 9.2C15.8 8.6 17.2 8.4 18.6 8.6M14.4 12.4C15.8 11.8 17.2 11.6 18.6 11.8M14.4 15.6C15.8 15 17.2 14.8 18.6 15\" stroke-width=\"1.3\"/></g>","diamond-stone":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><g fill=\"currentColor\" stroke=\"none\"><path d=\"M16 9h3l-5 7m-4-7h4l-2 8M5 9h3l2 7m5-12h2l2 3h-3m-5-3h2l1 3h-4M7 4h2L8 7H5m1-5L2 8l10 14L22 8l-4-6z\"/></g></g>","hospital-box":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><g fill=\"currentColor\" stroke=\"none\"><path d=\"M18 14h-4v4h-4v-4H6v-4h4V6h4v4h4m1-7H5c-1.11 0-2 .89-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2\"/></g></g>","sail-boat":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3.8 13.2L10.6 3.4V13.2Z\"/><path d=\"M12.8 13.2C13.9 9.6 13.7 5.4 12.8 2C16.9 3.6 20 8 20.2 13.2Z\"/><path fill=\"currentColor\" d=\"M2.6 15.6H21.4C21 17.6 19.4 19.2 17.4 19.2H6.6C4.6 19.2 3 17.6 2.6 15.6Z\" stroke-width=\"1.2\"/><path d=\"M2.4 21.8Q4 20.4 5.6 21.8T8.8 21.8T12 21.8T15.2 21.8T18.4 21.8T21.6 21.8\" stroke-width=\"1.5\"/></g>","airplane":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><g transform=\"rotate(45 12 12)\"><path d=\"M12 2.2C13.1 2.2 13.6 3.4 13.6 5V9.6L21 14V16L13.6 13.8V18.2L16 20V21.6L12 20.6L8 21.6V20L10.4 18.2V13.8L3 16V14L10.4 9.6V5C10.4 3.4 10.9 2.2 12 2.2Z\"/></g></g>","city":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M2 21.4H22M3.4 21.4V10.2H8.8M8.8 21.4V3.8H15.4V21.4M15.4 8.4H20.6V21.4M12.1 3.8V1.8\"/><g fill=\"currentColor\" stroke=\"none\"><rect x=\"4.9\" y=\"12.4\" width=\"1.7\" height=\"1.7\" rx=\".35\"/><rect x=\"4.9\" y=\"15.4\" width=\"1.7\" height=\"1.7\" rx=\".35\"/><rect x=\"4.9\" y=\"18.4\" width=\"1.7\" height=\"1.7\" rx=\".35\"/><rect x=\"10.4\" y=\"6.2\" width=\"1.7\" height=\"1.7\" rx=\".35\"/><rect x=\"12.8\" y=\"6.2\" width=\"1.7\" height=\"1.7\" rx=\".35\"/><rect x=\"10.4\" y=\"9.2\" width=\"1.7\" height=\"1.7\" rx=\".35\"/><rect x=\"12.8\" y=\"9.2\" width=\"1.7\" height=\"1.7\" rx=\".35\"/><rect x=\"10.4\" y=\"12.2\" width=\"1.7\" height=\"1.7\" rx=\".35\"/><rect x=\"12.8\" y=\"12.2\" width=\"1.7\" height=\"1.7\" rx=\".35\"/><rect x=\"10.4\" y=\"15.2\" width=\"1.7\" height=\"1.7\" rx=\".35\"/><rect x=\"12.8\" y=\"15.2\" width=\"1.7\" height=\"1.7\" rx=\".35\"/><rect x=\"17.1\" y=\"10.6\" width=\"1.7\" height=\"1.7\" rx=\".35\"/><rect x=\"17.1\" y=\"13.6\" width=\"1.7\" height=\"1.7\" rx=\".35\"/><rect x=\"17.1\" y=\"16.6\" width=\"1.7\" height=\"1.7\" rx=\".35\"/></g><path fill=\"currentColor\" d=\"M10.9 18.6H13.3V21.4H10.9Z\" stroke-width=\"1\"/></g>","human-male-child":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"7.6\" cy=\"3.6\" r=\"2.2\" fill=\"currentColor\" stroke=\"none\"/><path fill=\"currentColor\" d=\"M5.6 7.2H9.6A1 1 0 0 1 10.6 8.2V14.4H4.6V8.2A1 1 0 0 1 5.6 7.2Z\"/><path d=\"M6.4 15V21.2M8.8 15V21.2\" stroke-width=\"2.4\"/><circle cx=\"17\" cy=\"10.6\" r=\"1.8\" fill=\"currentColor\" stroke=\"none\"/><path fill=\"currentColor\" d=\"M15.7 13.4H18.3A.8.8 0 0 1 19.1 14.2V17.6H14.9V14.2A.8.8 0 0 1 15.7 13.4Z\"/><path d=\"M16.1 18.2V21.2M17.9 18.2V21.2\" stroke-width=\"2\"/></g>","palette":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 3C6.5 3 2.6 6.8 2.6 11.8C2.6 16.8 6.6 20.8 11.6 20.8C13 20.8 13.8 19.8 13.6 18.6C13.4 17.4 12.6 16.8 13 15.6C13.4 14.6 14.4 14.4 15.6 14.4H17.4C19.8 14.4 21.4 12.8 21.4 10.6C21.4 6.4 17.2 3 12 3Z\"/><circle cx=\"7.2\" cy=\"12.4\" r=\"1.55\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"8.1\" cy=\"7.9\" r=\"1.55\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"12.5\" cy=\"6.2\" r=\"1.55\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"16.9\" cy=\"7.9\" r=\"1.55\" fill=\"currentColor\" stroke=\"none\"/></g>","anchor":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M2.6 13.2C2.6 9.8 6 8.2 9.8 8.2C13.6 8.2 15.8 10 17 12.4C17.5 11.1 17.8 9.8 17.4 8.6C17.1 7.8 17.6 7.1 18.4 7.5L19.6 8.3L20.8 7C21.5 6.4 22.3 7 21.9 7.8C21.2 9.5 20 11.6 18.6 13.8C17.4 17.4 14.2 19.4 10.2 19.4C5.8 19.4 2.6 17 2.6 13.2Z\"/><circle cx=\"6.6\" cy=\"11.8\" r=\"0.85\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M2.8 14.4C5 15.4 7.8 15.4 9.8 14.2\" stroke-width=\"1.4\"/><path d=\"M5.4 17.4C7.6 18.2 10.4 18.2 12.6 17.4\" stroke-width=\"1.2\"/><path d=\"M8.6 7.2V4.8M8.6 5.4C8 3.8 6.6 3.4 5.4 4M8.6 5.4C9.2 3.8 10.6 3.4 11.8 4\" stroke-width=\"1.5\"/></g>","pill":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><g transform=\"translate(.4 .4) scale(.74)\"><g fill=\"currentColor\" stroke=\"none\"><path d=\"m4.22 11.29l7.07-7.07a6.01 6.01 0 0 1 8.49 0c2.34 2.34 2.34 6.14 0 8.49l-7.07 7.07c-2.35 2.34-6.15 2.34-8.49 0a6.01 6.01 0 0 1 0-8.49m1.42 1.42a3.98 3.98 0 0 0-1.04 3.86l5.99-5.98l4.24 4.24l3.53-3.54a3.98 3.98 0 0 0 0-5.65a3.98 3.98 0 0 0-5.65 0z\"/></g></g><circle cx=\"18\" cy=\"18\" r=\"2.4\"/><path d=\"M20.4 18L21.6 18M19.7 19.7L20.55 20.55M18 20.4L18 21.6M16.3 19.7L15.45 20.55M15.6 18L14.4 18M16.3 16.3L15.45 15.45M18 15.6L18 14.4M19.7 16.3L20.55 15.45\" stroke-width=\"1.3\"/><g fill=\"currentColor\" stroke=\"none\"><circle cx=\"22\" cy=\"18\" r=\".6\"/><circle cx=\"20.83\" cy=\"20.83\" r=\".6\"/><circle cx=\"18\" cy=\"22\" r=\".6\"/><circle cx=\"15.17\" cy=\"20.83\" r=\".6\"/><circle cx=\"14\" cy=\"18\" r=\".6\"/><circle cx=\"15.17\" cy=\"15.17\" r=\".6\"/><circle cx=\"18\" cy=\"14\" r=\".6\"/><circle cx=\"20.83\" cy=\"15.17\" r=\".6\"/></g><circle cx=\"17.3\" cy=\"17.4\" r=\"0.55\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"18.8\" cy=\"18.6\" r=\"0.45\" fill=\"currentColor\" stroke=\"none\"/></g>","x-pot":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 11.4V17.4C4 19.4 5.6 21 7.6 21H16.4C18.4 21 20 19.4 20 17.4V11.4\"/><path d=\"M3.5999999999999996 11.2a8.4 2 0 1 0 16.8 0a8.4 2 0 1 0 -16.8 0Z\"/><path fill=\"currentColor\" d=\"M5.8 11.5a6.2 1.05 0 1 0 12.4 0a6.2 1.05 0 1 0 -12.4 0Z\" stroke=\"none\"/><path d=\"M1.8 13.6H3.6M20.4 13.6H22.2\" stroke-width=\"2.2\"/><path d=\"M14.6 11.2L19.4 3.6\" stroke-width=\"2\"/><path d=\"M7.2 8.2C6.2 7.2 6.2 6.2 7.2 5.2S8.2 3.2 7.2 2.2M10.6 8.2C9.6 7.2 9.6 6.2 10.6 5.2S11.6 3.2 10.6 2.2\" stroke-width=\"1.4\"/></g>","drama-masks":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><g transform=\"translate(6.6 11.2) rotate(-13)\"><path d=\"M-4.4 -6C-1.6 -6.9 1.6 -6.9 4.4 -6V0.4C4.4 3.8 2.4 6.1 0 6.1C-2.4 6.1 -4.4 3.8 -4.4 0.4Z\"/><path d=\"M-3 -1.8Q-1.9 -3.2 -0.8 -1.8M0.8 -1.8Q1.9 -3.2 3 -1.8\" stroke-width=\"1.3\"/><path fill=\"currentColor\" d=\"M-2.2 1H2.2C2.2 2.8 1.1 3.6 0 3.6C-1.1 3.6 -2.2 2.8 -2.2 1Z\" stroke-width=\"1\"/></g><g transform=\"translate(17.4 12.8) rotate(13)\"><path d=\"M-4.4 -6C-1.6 -6.9 1.6 -6.9 4.4 -6V0.4C4.4 3.8 2.4 6.1 0 6.1C-2.4 6.1 -4.4 3.8 -4.4 0.4Z\"/><path d=\"M-3 -1.6L-0.9 -2.6M0.9 -2.6L3 -1.6\" stroke-width=\"1.3\"/><path fill=\"currentColor\" d=\"M-1.7 3.1C-1.7 2 -0.9 1.3 0 1.3C0.9 1.3 1.7 2 1.7 3.1Z\" stroke-width=\"1\"/></g></g>","snowman":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M9.06 6.9A3.3 3.3 0 1 0 14.94 6.9\"/><path d=\"M9.35 5H14.650000000000002A0.95 0.95 0 0 1 15.600000000000001 5.95V5.95A0.95 0.95 0 0 1 14.650000000000002 6.9H9.35A0.95 0.95 0 0 1 8.4 5.95V5.95A0.95 0.95 0 0 1 9.35 5Z\" stroke-width=\"1.5\"/><path d=\"M9.4 5C9.6 2.8 11.2 1.7 13.2 1.7C15 1.8 16.6 2.8 17.4 4.3C16.4 4.2 15.6 4.5 15 5\" stroke-width=\"1.5\"/><circle cx=\"18.3\" cy=\"5.3\" r=\"1.05\"/><path d=\"M10 11.1C8.4 11.4 6.4 11.4 5 11.4C3.6 11.4 3.6 14 5 14H9L7.4 19.2C7 20.6 8.8 21.6 9.6 20.4L12 17L14.4 20.4C15.2 21.6 17 20.6 16.6 19.2L15 14H19C20.4 14 20.4 11.4 19 11.4C17.6 11.4 15.6 11.4 14 11.1\"/><circle cx=\"10.8\" cy=\"8.4\" r=\"0.65\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"13.2\" cy=\"8.4\" r=\"0.65\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M10.7 9.7Q12 10.9 13.3 9.7\" stroke-width=\"1.2\"/><circle cx=\"12\" cy=\"12.8\" r=\"0.65\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"12\" cy=\"15\" r=\"0.65\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M6.3 11.9Q6.9 12.7 6.3 13.5M17.7 11.9Q17.1 12.7 17.7 13.5\" stroke-width=\"1.1\"/></g>","airballoon":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M2.4 15.6V13C2.4 12 3 11.4 4 11.2L6.8 10.8L9 7.4C9.4 6.8 10 6.4 10.8 6.4H15.4C16.2 6.4 16.8 6.8 17.2 7.4L19 10.6L20.2 11C21 11.2 21.6 12 21.6 12.8V15.6H19.7A2.7 2.7 0 0 0 14.3 15.6H9.7A2.7 2.7 0 0 0 4.3 15.6Z\"/><path d=\"M9.4 10.6L11.1 7.9H12.6V10.6ZM14.2 10.6V7.9H15.4L17 10.6Z\" stroke-width=\"1.3\"/><circle cx=\"7\" cy=\"16\" r=\"2.2\"/><circle cx=\"17\" cy=\"16\" r=\"2.2\"/><circle cx=\"7\" cy=\"16\" r=\"0.7\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"17\" cy=\"16\" r=\"0.7\" fill=\"currentColor\" stroke=\"none\"/></g>","shoe-sneaker":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" d=\"M18.4 20.3C17.8 18.4 15.2 16.9 12.6 16.3C9.6 15.6 7 12.6 5.6 9.8C4.6 9.6 3.8 10.4 3.9 11.5L4 12.2C5.6 12.4 7.4 13.4 8.6 15.4C9.8 17.6 11 19.6 12.8 19.9L18 20.5Z\" stroke-width=\"1.1\"/><path fill=\"currentColor\" d=\"M4.1 11.8H6.2L5.1 20.8H4.6Z\" stroke-width=\"1\"/><g transform=\"rotate(22 17.8 7)\"><circle cx=\"17.8\" cy=\"7\" r=\"3.4\"/><path fill=\"currentColor\" d=\"M16.3 1H19.3V3H16.3ZM16.3 11H19.3V13H16.3Z\" stroke-width=\"1\"/><path d=\"M17.8 7V5M17.8 7L19.4 7.8\" stroke-width=\"1.4\"/></g></g>","human-cane":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"7.2\" cy=\"4.1\" r=\"2.1\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M6.9 7.4C6.4 9.4 5.7 11.4 5.4 13.4\" stroke-width=\"3.2\"/><path d=\"M5.4 13.6L6.7 17.4L6 21.3M5.3 13.6L3.6 21.3\" stroke-width=\"2.2\"/><path d=\"M6.6 8.6L9.3 12\" stroke-width=\"2\"/><path d=\"M9.8 21.3V12.6C9.8 11.4 11.5 11.4 11.5 12.6\" stroke-width=\"1.6\"/><g transform=\"translate(22.4 21.2) scale(.78) translate(-22.4 -21.2)\"><circle cx=\"14\" cy=\"12.4\" r=\"2.5\" fill=\"currentColor\" stroke=\"none\"/><path fill=\"currentColor\" d=\"M16.2 15C17.4 13.9 19.6 13.5 21 14.1C22.4 14.7 22.8 16.6 21.6 17.6L19 18C17.6 18.1 16.4 17.6 16 16.6C15.8 16 15.8 15.4 16.2 15Z\" stroke-width=\"1\"/><path d=\"M16.8 16.6L15.9 20.8\" stroke-width=\"2.1\"/><path d=\"M20.6 17.2L19.6 20.7L22.4 20.2\" stroke-width=\"2.1\"/></g></g>","teddy-bear":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><g fill=\"currentColor\" stroke=\"none\"><path d=\"M15.75 19.13c-.83 0-1.5-.84-1.5-1.88c0-1.03.67-1.87 1.5-1.87s1.5.84 1.5 1.87c0 1.04-.67 1.88-1.5 1.88M12 11.25c-1.24 0-2.25-.84-2.25-1.87c0-1.04 1.01-1.88 2.25-1.88s2.25.84 2.25 1.88c0 1.03-1.01 1.87-2.25 1.87m-3.75 7.88c-.83 0-1.5-.84-1.5-1.88c0-1.03.67-1.87 1.5-1.87s1.5.84 1.5 1.87c0 1.04-.67 1.88-1.5 1.88M12 8.25c.41 0 .75.34.75.75s-.34.75-.75.75s-.75-.34-.75-.75s.34-.75.75-.75M18.75 12c-.32 0-.63.07-.91.2c-.48-.61-1.13-1.13-1.91-1.53c.57-.8.91-1.77.91-2.82v-.06c1.09-.23 1.91-1.2 1.91-2.37c0-1.33-1.09-2.42-2.42-2.42c-.69 0-1.33.29-1.75.75a4.81 4.81 0 0 0-5.16 0C9 3.29 8.36 3 7.67 3C6.34 3 5.25 4.09 5.25 5.42c0 1.16.82 2.13 1.9 2.37v.06c0 1.05.35 2.03.91 2.82c-.77.4-1.42.92-1.9 1.53A2.24 2.24 0 0 0 3 14.25c0 1.25 1 2.25 2.25 2.25h.06c-.04.24-.06.5-.06.75c0 2.07 1.34 3.75 3 3.75c1.01 0 1.9-.63 2.45-1.59c.42.06.85.09 1.3.09s.88-.03 1.3-.09c.55.96 1.44 1.59 2.45 1.59c1.66 0 3-1.68 3-3.75c0-.25-.02-.51-.06-.75h.06c1.25 0 2.25-1 2.25-2.25S20 12 18.75 12\"/></g></g>","x-tire":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"9.7\"/><circle cx=\"12\" cy=\"12\" r=\"7.5\"/><circle cx=\"12\" cy=\"12\" r=\"2.3\"/><circle cx=\"12\" cy=\"12\" r=\"0.9\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M14.12 12.88L18.93 14.87M12.88 14.12L14.87 18.93M11.12 14.12L9.13 18.93M9.88 12.88L5.07 14.87M9.88 11.12L5.07 9.13M11.12 9.88L9.13 5.07M12.88 9.88L14.87 5.07M14.12 11.12L18.93 9.13\" stroke-width=\"1.5\"/><g fill=\"currentColor\" stroke=\"none\"><circle cx=\"19.95\" cy=\"15.29\" r=\".55\"/><circle cx=\"15.29\" cy=\"19.95\" r=\".55\"/><circle cx=\"8.71\" cy=\"19.95\" r=\".55\"/><circle cx=\"4.05\" cy=\"15.29\" r=\".55\"/><circle cx=\"4.05\" cy=\"8.71\" r=\".55\"/><circle cx=\"8.71\" cy=\"4.05\" r=\".55\"/><circle cx=\"15.29\" cy=\"4.05\" r=\".55\"/><circle cx=\"19.95\" cy=\"8.71\" r=\".55\"/></g></g>","volume-high":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" d=\"M3 9.2H7L12 4.8V19.2L7 14.8H3Z\" stroke-width=\"1.2\"/><path d=\"M15.2 8.8A4.6 4.6 0 0 1 15.2 15.2M17.8 6A8.6 8.6 0 0 1 17.8 18\"/></g>","skull-crossbones":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" stroke=\"none\" fill-rule=\"evenodd\" d=\"M12 1.6C8.4 1.6 5.9 4.1 5.9 7.6C5.9 9.6 6.8 11.1 8.2 11.9V13.2C8.2 13.8 8.6 14.2 9.2 14.2H14.8C15.4 14.2 15.8 13.8 15.8 13.2V11.9C17.2 11.1 18.1 9.6 18.1 7.6C18.1 4.1 15.6 1.6 12 1.6ZM7.75 7.8a1.75 1.85 0 1 0 3.5 0a1.75 1.85 0 1 0 -3.5 0ZM12.75 7.8a1.75 1.85 0 1 0 3.5 0a1.75 1.85 0 1 0 -3.5 0ZM12 9.9L13 11.6H11ZM10.4 12.3H10.9V14.3H10.4ZM11.75 12.3H12.25V14.3H11.75ZM13.1 12.3H13.6V14.3H13.1Z\"/><path d=\"M5 15.4L19 21.2M19 15.4L5 21.2\" stroke-width=\"2.2\"/><circle cx=\"4.2\" cy=\"14.1\" r=\"1.25\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"3.4\" cy=\"16\" r=\"1.25\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"19.8\" cy=\"14.1\" r=\"1.25\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"20.6\" cy=\"16\" r=\"1.25\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"3.4\" cy=\"20.6\" r=\"1.25\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"4.2\" cy=\"22.5\" r=\"1.25\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"20.6\" cy=\"20.6\" r=\"1.25\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"19.8\" cy=\"22.5\" r=\"1.25\" fill=\"currentColor\" stroke=\"none\"/></g>","history":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"9.8\"/><circle cx=\"12\" cy=\"12\" r=\"7.8\"/><path d=\"M12 6.6L12 5.2M17.4 12L18.8 12M12 17.4L12 18.8M6.6 12L5.2 12\" stroke-width=\"1.6\"/><g fill=\"currentColor\" stroke=\"none\"><circle cx=\"15.05\" cy=\"6.72\" r=\".5\"/><circle cx=\"17.28\" cy=\"8.95\" r=\".5\"/><circle cx=\"17.28\" cy=\"15.05\" r=\".5\"/><circle cx=\"15.05\" cy=\"17.28\" r=\".5\"/><circle cx=\"8.95\" cy=\"17.28\" r=\".5\"/><circle cx=\"6.72\" cy=\"15.05\" r=\".5\"/><circle cx=\"6.72\" cy=\"8.95\" r=\".5\"/><circle cx=\"8.95\" cy=\"6.72\" r=\".5\"/></g><path d=\"M12 12V7.4M12 12L15.2 13.8\" stroke-width=\"1.8\"/><circle cx=\"12\" cy=\"12\" r=\"1.1\" fill=\"currentColor\" stroke=\"none\"/></g>","sword":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><g transform=\"rotate(-45 12 12)\"><path fill=\"currentColor\" stroke=\"none\" fill-rule=\"evenodd\" d=\"M1.2 12L17.4 10.5C19.8 10.4 22.2 10.9 22.2 12C22.2 13.1 19.8 13.6 17.4 13.5ZM17.7 12a1.5 0.55 0 1 0 3 0a1.5 0.55 0 1 0 -3 0Z\"/></g><path d=\"M15.3 6.2C14.1 5 13.2 3.5 13.9 2.3M17.6 8.6C19.6 10.6 21.4 12.6 20.2 15C19 17.4 15.6 16.2 14.6 18.6C14 20.2 15.4 21.8 17.8 21.8\" stroke-width=\"1.5\"/></g>","tortoise":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M19.31 5.6c-1.22-.04-2.43.9-2.81 2.4c-.5 2-.5 2-1.5 3c-2 2-5 3-11 4c-1 .16-1.5.5-2 1c2 0 4 0 2.5 1.5L3 19h3l2-2c2 1 3.33 1 5.33 0l.67 2h3l-1-3s1-4 2-5s1 0 2 0s2-1 2-2.5C22 8 22 7 20.5 6c-.35-.24-.76-.38-1.19-.4\" stroke-width=\"1.5\"/><path fill=\"currentColor\" d=\"M9 5.6a6.2 6.2 0 0 0-6.2 6.2c0 .6.13 1.1.23 1.6c5.92-.98 9.06-2.01 10.7-3.66l.5-.5A6.2 6.2 0 0 0 9 5.6Z\" stroke-width=\"1\"/><circle cx=\"19.4\" cy=\"7.6\" r=\"0.6\" fill=\"currentColor\" stroke=\"none\"/></g>","owl":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><g fill=\"currentColor\" stroke=\"none\" transform=\"translate(3.6 0) scale(.7)\"><path d=\"M12 16c.56.84 1.31 1.53 2.2 2L12 20.2L9.8 18c.89-.47 1.65-1.16 2.2-2m5-4.8a2 2 0 0 0-2 2a2 2 0 0 0 2 2a2 2 0 0 0 2-2a2 2 0 0 0-2-2m-10 0a2 2 0 0 0-2 2a2 2 0 0 0 2 2a2 2 0 0 0 2-2a2 2 0 0 0-2-2m10-2.5a4 4 0 0 1 4 4a4 4 0 0 1-4 4a4 4 0 0 1-4-4a4 4 0 0 1 4-4m-10 0a4 4 0 0 1 4 4a4 4 0 0 1-4 4a4 4 0 0 1-4-4a4 4 0 0 1 4-4M2.24 1c1.76 3.7.49 6.46-.69 9.2c-.36.8-.55 1.63-.55 2.5a6 6 0 0 0 6 6c.21-.01.42-.02.63-.05l2.96 2.96L12 23l1.41-1.39l2.96-2.96c.21.03.42.04.63.05a6 6 0 0 0 6-6c0-.87-.19-1.7-.55-2.5C21.27 7.46 20 4.7 21.76 1c-2.64 2.06-6.4 3.69-9.76 3.7C8.64 4.69 4.88 3.06 2.24 1\"/></g><path d=\"M5.2 12.6C5.2 17.8 8.2 21.4 12 21.4C15.8 21.4 18.8 17.8 18.8 12.6\"/><path d=\"M10.2 21.6V22.8M13.8 21.6V22.8\" stroke-width=\"1.6\"/></g>","home":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" d=\"M15.4 7.4V3.8H17.8V9.6Z\" stroke-width=\"1.2\"/><path d=\"M4.6 10.6L12 3.8L19.4 10.6V20.8H4.6Z\"/><path d=\"M2.6 12.4L12 3.8L21.4 12.4\"/><path fill=\"currentColor\" d=\"M10.2 20.8V16.4A1.8 1.8 0 0 1 13.8 16.4V20.8Z\" stroke-width=\"1\"/><path d=\"M7 12.4H8.799999999999999A0.4 0.4 0 0 1 9.2 12.8V14.6A0.4 0.4 0 0 1 8.799999999999999 15H7A0.4 0.4 0 0 1 6.6 14.6V12.8A0.4 0.4 0 0 1 7 12.4Z\" stroke-width=\"1.3\"/><path d=\"M15.200000000000001 12.4H17.000000000000004A0.4 0.4 0 0 1 17.400000000000002 12.8V14.6A0.4 0.4 0 0 1 17.000000000000004 15H15.200000000000001A0.4 0.4 0 0 1 14.8 14.6V12.8A0.4 0.4 0 0 1 15.200000000000001 12.4Z\" stroke-width=\"1.3\"/></g>","hand-back-right":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M8.4 21.4C6.4 20 4.6 17.4 3.6 14.6L2.8 12.4C2.4 11.4 3 10.4 4 10.4C4.8 10.4 5.4 11 5.8 11.8L7 14V5.4C7 4.6 7.6 4 8.4 4C9.2 4 9.8 4.6 9.8 5.4V11V3.6C9.8 2.8 10.4 2.2 11.2 2.2C12 2.2 12.6 2.8 12.6 3.6V11V4.6C12.6 3.8 13.2 3.2 14 3.2C14.8 3.2 15.4 3.8 15.4 4.6V11.4V6.8C15.4 6 16 5.4 16.8 5.4C17.6 5.4 18.2 6 18.2 6.8V15C18.2 18.6 16 21.4 13 21.4Z\"/></g>","knife":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><g transform=\"translate(12.4 11.6) rotate(-42)\"><path d=\"M-1.8 -2.6H11C10.4 0.6 7.8 2.8 4 2.9H-1.8Z\"/><path fill=\"currentColor\" d=\"M-10.6 -1.3H-2.8V1.7H-10.6A1.5 1.5 0 0 1 -10.6 -1.3Z\" stroke-width=\"1.2\"/><path d=\"M-1.8 -2.6V2.9\" stroke-width=\"1.6\"/></g></g>","thermometer":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M9.9 14.5V5A2.1 2.1 0 0 1 14.1 5V14.5A4.2 4.2 0 1 1 9.9 14.5Z\"/><circle cx=\"12\" cy=\"17.9\" r=\"2.3\" fill=\"currentColor\" stroke=\"none\"/><path fill=\"currentColor\" d=\"M11.25 9H12.75V17H11.25Z\" stroke=\"none\"/><path d=\"M16.6 6.4H18.4M16.6 9.2H18.4M16.6 12H18.4\" stroke-width=\"1.4\"/></g>","hammer-wrench":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><g fill=\"currentColor\" stroke=\"none\"><path d=\"m13.78 15.3l6 6l2.11-2.16l-6-6zm3.72-5.2c-.39 0-.81-.05-1.14-.19L4.97 21.25l-2.11-2.11l7.41-7.4L8.5 9.96l-.72.7l-1.45-1.41v2.86l-.7.7l-3.52-3.56l.7-.7h2.81l-1.4-1.41l3.56-3.56a2.976 2.976 0 0 1 4.22 0L9.89 5.74l1.41 1.4l-.71.71l1.79 1.78l1.82-1.88c-.14-.33-.2-.75-.2-1.12a3.49 3.49 0 0 1 3.5-3.52c.59 0 1.11.14 1.58.42L16.41 6.2l1.5 1.5l2.67-2.67c.28.47.42.97.42 1.6c0 1.92-1.55 3.47-3.5 3.47\"/></g></g>","bottle-soda":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" d=\"M10.2 1.8H13.8V3.8H10.2Z\" stroke-width=\"1.2\"/><path d=\"M10.6 4V5.6C8.4 7 7.4 8.6 7.4 10.6V19.6C7.4 20.8 8.4 21.8 9.6 21.8H14.4C15.6 21.8 16.6 20.8 16.6 19.6V10.6C16.6 8.6 15.6 7 13.4 5.6V4\"/><path fill=\"currentColor\" d=\"M7.6 12H16.4V16.8H7.6Z\" stroke=\"none\"/><path d=\"M9 19.2H15\" stroke-width=\"1.2\"/></g>","rabbit":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><g fill=\"currentColor\" stroke=\"none\"><path d=\"m18.05 21l-2.73-4.74c0-1.73-1.07-2.84-2.37-2.84c-.9 0-1.68.5-2.08 1.24c.33-.19.72-.29 1.13-.29c1.3 0 2.36 1.06 2.36 2.36c0 1.31-1.05 2.38-2.36 2.38h3.3V21H6.79c-.24 0-.49-.09-.67-.28a.95.95 0 0 1 0-1.34l.5-.5c-.34-.15-.62-.38-.9-.62c-.22.5-.72.85-1.3.85a1.425 1.425 0 0 1 0-2.85l.47.08v-1.97a4.73 4.73 0 0 1 4.74-4.74h.02c2.12.01 3.77.84 3.77-.47c0-.93.2-1.3.54-1.82c-.73-.34-1.56-.55-2.43-.55c-.53 0-.95-.42-.95-.95c0-.43.28-.79.67-.91l-.67-.04c-.52 0-.95-.42-.95-.94c0-.53.43-.95.95-.95h.95c2.1 0 3.94 1.15 4.93 2.85l.28-.01c.71 0 1.37.23 1.91.61l.45.38c2.17 1.95 1.9 3.27 1.9 3.28c0 1.28-1.06 2.33-2.35 2.33l-.49-.05v.08c0 1.11-.48 2.1-1.23 2.8L20.24 21zm.11-13.26c-.53 0-.95.42-.95.94c0 .53.42.95.95.95c.52 0 .95-.42.95-.95c0-.52-.43-.94-.95-.94\"/></g></g>","lion":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" stroke=\"none\" fill-rule=\"evenodd\" d=\"M12 1.4Q13.7 2.03 14.6 3.6Q15.62 2.67 17 2.6Q18.14 3.88 18.2 5.6Q19.5 5.13 20.8 5.6Q21.21 7.37 20.4 9Q21.62 9.24 22.4 10.2Q22.18 12.09 20.8 13.4Q21.69 13.98 22 15Q21.2 16.53 19.6 17.2Q20.02 18.06 19.8 19Q18.41 19.84 16.8 19.6Q16.7 20.88 15.8 21.8Q14.62 21.66 13.8 20.8Q13.26 22.12 12 22.8Q10.74 22.12 10.2 20.8Q9.38 21.66 8.2 21.8Q7.3 20.88 7.199999999999999 19.6Q5.59 19.84 4.199999999999999 19Q3.98 18.06 4.399999999999999 17.2Q2.8 16.53 2 15Q2.31 13.98 3.1999999999999993 13.4Q1.82 12.09 1.6000000000000014 10.2Q2.38 9.24 3.6000000000000014 9Q2.79 7.37 3.1999999999999993 5.6Q4.5 5.13 5.800000000000001 5.6Q5.86 3.88 7 2.6Q8.38 2.67 9.4 3.6Q10.3 2.03 12 1.4ZM8.6 8.2C8.4 6.9 9.4 6.2 10.3 6.9C11.4 6.5 12.6 6.5 13.7 6.9C14.6 6.2 15.6 6.9 15.4 8.2C16.5 9.2 17 10.6 17 12C17 15.2 14.8 17.8 12 18.2C9.2 17.8 7 15.2 7 12C7 10.6 7.5 9.2 8.6 8.2Z\"/><path d=\"M9 10.6L10.6 11.2M15 10.6L13.4 11.2\" stroke-width=\"1.5\"/><path d=\"M11 11.6C10.9 12.4 10.8 13 10.6 13.6M13 11.6C13.1 12.4 13.2 13 13.4 13.6\" stroke-width=\"1\"/><path fill=\"currentColor\" d=\"M10.4 13.5H13.6L12 15Z\" stroke-width=\"1\"/><path d=\"M12 15C11.6 16.1 10.2 16.3 9.6 15.5M12 15C12.4 16.1 13.8 16.3 14.4 15.5\" stroke-width=\"1.2\"/></g>","egg":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5.2 11.6L7.8 13.2L9.8 11L12.2 13.4L14.4 11L16.4 13L18.8 11.6C19.1 12.4 19.2 13.2 19.2 14C19.2 18.4 16 21.6 12 21.6C8 21.6 4.8 18.4 4.8 14C4.8 13.2 4.9 12.4 5.2 11.6Z\"/><g transform=\"translate(-.4 -1.9) rotate(-7 12 9)\"><path d=\"M5.2 11.6C6.4 6.8 9 2.4 12 2.4C15 2.4 17.6 6.8 18.8 11.6L16.4 13L14.4 11L12.2 13.4L9.8 11L7.8 13.2Z\"/></g><path d=\"M7.6 16.4C7.8 17.8 8.6 18.8 9.6 19.4\" stroke-width=\"1.3\"/></g>","leaf":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><g fill=\"currentColor\" stroke=\"none\"><path d=\"M17 8C8 10 5.9 16.17 3.82 21.34l1.89.66l.95-2.3c.48.17.98.3 1.34.3C19 20 22 3 22 3c-1 2-8 2.25-13 3.25S2 11.5 2 13.5s1.75 3.75 1.75 3.75C7 8 17 8 17 8\"/></g></g>","tooth":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M7 3C4.6 3 3 5 3 7.8C3 10.4 4.4 12.4 5.4 13.6C6.2 16.4 6.6 21 8.6 21C10.6 21 10.4 16.2 12 16.2C13.6 16.2 13.4 21 15.4 21C17.4 21 17.8 16.4 18.6 13.6C19.6 12.4 21 10.4 21 7.8C21 5 19.4 3 17 3C14.8 3 14 4.2 12 4.2C10 4.2 9.2 3 7 3Z\"/><path d=\"M6.2 9.2C6 7.6 6.6 6.4 7.8 6\" stroke-width=\"1.4\"/><path fill=\"currentColor\" d=\"M16.6 6.6Q17.040000000000003 8.16 18.6 8.6Q17.040000000000003 9.04 16.6 10.6Q16.16 9.04 14.600000000000001 8.6Q16.16 8.16 16.6 6.6Z\" stroke=\"none\"/></g>","cupcake":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5.4 13.2L7.2 21.2H16.8L18.6 13.2\"/><path d=\"M9.5 13.4L10 21M12 13.4V21M14.5 13.4L14 21\" stroke-width=\"1.3\"/><path fill=\"currentColor\" d=\"M5 13.2H19C20.6 13.2 20.8 10.8 19.2 10.2C19.6 8 17.6 6.8 16 7.6C15.6 5.6 13.6 4.8 12 5.8C10.4 4.8 8.4 5.6 8 7.6C6.4 6.8 4.4 8 4.8 10.2C3.2 10.8 3.4 13.2 5 13.2Z\" stroke-width=\"1.2\"/><circle cx=\"12\" cy=\"3.4\" r=\"1.6\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M12 1.8C12.4 1 13.2.6 14 .8\" stroke-width=\"1.1\"/></g>","cup-water":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4.8 3L6.8 20C6.9 20.8 7.6 21.4 8.4 21.4H15.6C16.4 21.4 17.1 20.8 17.2 20L19.2 3\"/><path fill=\"currentColor\" d=\"M6.2 9.6C8 8.6 9.6 10.4 12 9.6C14.4 8.8 16 10.4 17.8 9.6L16.6 19.6C16.5 20.1 16.1 20.4 15.6 20.4H8.4C7.9 20.4 7.5 20.1 7.4 19.6Z\" stroke-width=\"1\"/><path d=\"M3.8 3H20.2\"/></g>","french-fries":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><g fill=\"currentColor\" stroke=\"none\"><path d=\"M18 11V6h-3V4h-3V2H8v3H6v6H5l2 11h10l2-11zm-2.14 0c-.16.61-.46 1.16-.86 1.62v-4l2 1V11zM17 7v1.5l-2-1V7zm-5-2h2v3.5l-2 1zm0 5.62l2-1v3.83c-.59.35-1.27.55-2 .55zm-1 3.24c-.79-.21-1.5-.64-2-1.24v-3l2-1zM9 3h2v4.5L10 8V5H9zM7 6h2v2.5L8 9v2H7z\"/></g></g>","x-sun":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"5.6\"/><path d=\"M19.8 12L22 12M18.75 15.9L20.66 17M15.9 18.75L17 20.66M12 19.8L12 22M8.1 18.75L7 20.66M5.25 15.9L3.34 17M4.2 12L2 12M5.25 8.1L3.34 7M8.1 5.25L7 3.34M12 4.2L12 2M15.9 5.25L17 3.34M18.75 8.1L20.66 7\" stroke-width=\"1.8\"/></g>","campfire":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" stroke=\"none\" fill-rule=\"evenodd\" d=\"M12 2.2C13.2 4.8 16.9 6.9 16.9 11.4C16.9 14.4 14.7 16.4 12 16.4C9.3 16.4 7.1 14.4 7.1 11.6C7.1 9.6 8.1 8.2 9.2 7.1C9.2 8.5 9.8 9.5 10.6 9.9C10.4 7.1 10.8 4.3 12 2.2ZM12 10.4C13.1 11.7 14.1 12.5 14.1 13.8C14.1 15 13.2 15.6 12 15.6C10.8 15.6 9.9 15 9.9 13.8C9.9 12.5 10.9 11.7 12 10.4Z\"/><path d=\"M4.4 17.6L19.6 21.4M4.4 21.4L19.6 17.6\" stroke-width=\"2.8\"/><circle cx=\"5.6\" cy=\"6.2\" r=\"0.7\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"18.6\" cy=\"4.4\" r=\"0.6\" fill=\"currentColor\" stroke=\"none\"/></g>","cat":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"currentColor\" d=\"M4.6 15L6.12 13.97L5.21 12.37L6.85 11.93L6.27 10.34L7.87 10.49L7.67 8.9L9.05 9.57L9.25 8.04L10.29 9.13L10.9 7.75L11.46 9.13L12.47 8.04L12.49 9.52L13.83 8.88L13.33 10.31L14.85 10.27L13.92 11.58L15.4 12.2L15.6 15V21.2H14.2L13.8 16.4C12.4 12 8.2 12 6.9 16.6L6.6 21.2H5.2L4.4 16.6C4.3 16 4.4 15.4 4.6 15Z\" stroke-width=\".6\"/><path fill=\"currentColor\" stroke=\"none\" fill-rule=\"evenodd\" d=\"M14.6 11.6C14.6 10.6 14.9 9.8 15.3 9.2L15.2 5.6L17.4 8C17.8 7.9 18.2 7.9 18.6 8L20.8 5.6L20.7 9.2C21.1 9.8 21.4 10.6 21.4 11.6C21.4 13.6 19.8 15 18 15C16.2 15 14.6 13.6 14.6 11.6ZM15.75 11.1a0.95 1.05 0 1 0 1.9 0a0.95 1.05 0 1 0 -1.9 0ZM18.35 11.1a0.95 1.05 0 1 0 1.9 0a0.95 1.05 0 1 0 -1.9 0Z\"/><circle cx=\"16.75\" cy=\"11.2\" r=\"0.38\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"19.25\" cy=\"11.2\" r=\"0.38\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M5 14.6C3.2 12.8 2.6 9.6 3.4 6C3.7 4.8 3.4 3.6 2.6 2.8\" stroke-width=\"2.8\"/></g>","carrot":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><g transform=\"translate(11 12.6) rotate(-45)\"><path d=\"M-10 0L3.6 -3.4C5.4 -3.6 6.6 -2 6.6 0C6.6 2 5.4 3.6 3.6 3.4Z\"/><path d=\"M-1 -2.2V-0.6M2.2 0.8V2.6M-4.8 0.2V1.4M3.2 -2.6V-1.4\" stroke-width=\"1.3\"/><path fill=\"currentColor\" d=\"M7 -1.2C8.4 -3.6 10.4 -4.6 12 -4.2C11.2 -2.6 9.2 -1.4 7 -1.2Z\" stroke-width=\"1\"/><path fill=\"currentColor\" d=\"M7.2 0C9.2 -1 11.6 -.6 13 .4C11.4 1.4 9 1.2 7.2 0Z\" stroke-width=\"1\"/><path fill=\"currentColor\" d=\"M7 1.2C8.4 3.6 10.4 4.6 12 4.2C11.2 2.6 9.2 1.4 7 1.2Z\" stroke-width=\"1\"/></g></g>","fruit-cherries":"<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><g fill=\"currentColor\" stroke=\"none\"><path d=\"M16 13h-.5c-.7-1.3-1.2-3-1.7-4.7l.9.9c2.7 2.1 5.1 1.7 5.1 1.7s.7-3.8-2-5.8c-2.3-1.8-4.4-1.8-5-1.7c-.1-.6-.1-1.1-.2-1.5l-1.4.1c0 3.2-2.7 9.1-3.6 11c-2 .2-3.6 1.9-3.6 4c0 2.2 1.8 4 4 4c1.1 0 2-.4 2.7-1.1c-.4-.9-.7-1.9-.7-2.9s.3-2 .7-2.9c-.4-.4-1-.7-1.5-.9c.7-1.5 1.9-4.2 2.7-6.8c.4 2.3 1.2 5 2.2 7.1c-1.2.7-2.1 2-2.1 3.5c0 2.2 1.8 4 4 4s4-1.8 4-4s-1.8-4-4-4m-8 2.5c-.8 0-1.5.7-1.5 1.5h-1c0-1.4 1.1-2.5 2.5-2.5zm8 0c-.8 0-1.5.7-1.5 1.5h-1c0-1.4 1.1-2.5 2.5-2.5z\"/></g></g>"};
// cat fica vazio: o nome da cor no rótulo confundia com conceitos que são cores ("Vermelho" na carta roxa)
const CX_COL = [
  {n:'Vermelho', cat:'', f:'vermelha', sh:'▲', d:[
    [['run-fast','Olímpico','Esporte'],['music','Canção','Cantor(a) / Grupo musical'],['castle','Símbolo / Emblema','Walt Disney'],['cellphone','Aplicativo','Tecnologia'],['unicorn-variant','Contos e lendas','Fantasia'],['bike','Atividade ao ar livre','Hobby']],
    [['human-male-female','Mulher','Homem'],['movie-open','Celebridade','Filme'],['gift','Presente','Festa'],['rocket-launch','Universo','Ficção científica'],['x-hat','Mago','Magia'],['spider','Cabeludo / Peludo','Assustador']]]},
  {n:'Amarelo', cat:'', f:'amarela', sh:'●', d:[
    [['earth','Lugar','País'],['star-shooting','Espaço','Brilha'],['pine-tree','Madeira','Floresta'],['slide','Desliza','Num parque'],['elephant','Zoológico','Grande'],['book-open-variant','Livro','Escola']],
    [['diamond-stone','Caro','Raro'],['hospital-box','Hospital','Saúde'],['sail-boat','Água','Flutua'],['airplane','Viagem','Voa'],['city','Edificação','Cidade'],['human-male-child','Alto','Pequeno']]]},
  {n:'Branco', cat:'', f:'branca', sh:'■', d:[
    [['palette','Profissão','Arte'],['anchor','Marinho / Aquático','Pesado'],['pill','Doença / Enfermidade','Remédio / Droga'],['x-pot','Refeição cozida','Esquenta'],['drama-masks','Triste','Engraçado'],['snowman','Personagem','Feriado']],
    [['airballoon','Veículo','Dirigível'],['shoe-sneaker','Marca / Modelo','Roupa / Acessório'],['human-cane','Velho / Antigo','Jovem / Novo'],['teddy-bear','Lazer','Brinquedo / Jogo'],['x-tire','Invenção','Redondo'],['volume-high','Silencioso / Quieto','Barulhento']]]},
  {n:'Turquesa', cat:'', f:'turquesa', sh:'◆', d:[
    [['skull-crossbones','Morte','Perigoso'],['history','História','Tempo'],['sword','Metal','Afiado'],['tortoise','Duro','Lento'],['owl','Noturno','Emplumado / Penugem'],['home','Tipo de habitação','Nova casa']],
    [['hand-back-right','Pode ser segurado','Parte do corpo'],['knife','Numa cozinha','Corta'],['thermometer','Quente','Frio'],['hammer-wrench','Construção','Ferramenta'],['bottle-soda','Reciclável','Plástico'],['rabbit','Macio','Rápido']]]},
  {n:'Roxo', cat:'', f:'roxa', sh:'✚', d:[
    [['lion','Carnívoro / Carne','Rei / Realeza'],['egg','Quebrável','Ovo'],['leaf','Herbívoro / Vegetariano','Verde'],['tooth','Branco','Comestível'],['cupcake','Doce','Sobremesa'],['cup-water','Potável','Líquido']],
    [['french-fries','Salgado','Fast food'],['x-sun','Amarelo','Férias'],['campfire','Pode queimar / Inflamável','Acampamento'],['cat','Halloween','Preto'],['carrot','Vegetal','Laranja'],['fruit-cherries','Vermelho','Fruta']]]},
];
const CX_PAIRS = []; for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) CX_PAIRS.push([i, j]);
const cxSide = () => (Math.max(1, G.round) - 1) % 2;
const cxDie = k => ((G.base || [0, 0, 0, 0, 0])[k] + Math.floor((Math.max(1, G.round) - 1) / 2)) % 2;
const cxFace = k => CX_COL[k].d[cxDie(k)][((G.roll || {}).face || [0, 0, 0, 0, 0])[k]];
const cxWord = k => cxFace(k)[1 + cxSide()];
function cxIcon(name){ const v = CX_IC[name] || ''; const vb = Array.isArray(v) ? v[0] : '0 0 24 24', b = Array.isArray(v) ? v[1] : v; return `<svg class="cxi" viewBox="${vb}" fill="currentColor" aria-hidden="true">${b}</svg>`; }
const cxChip = (k, sz) => `<span class="cxp${sz ? ' cxp-' + sz : ''}" style="--c:var(--x${k})"><i>${cxIcon(cxFace(k)[0])}</i><b>${esc(cxWord(k))}</b><em class="cxsh">${CX_COL[k].sh}</em></span>`;
const cxPairLbl = pi => CX_PAIRS[pi].map(cxWord).join(' + ');
const cxKey = t => coreT(t);
const cxNow = () => Date.now() + (NET.role === 'guest' && NET.offOk ? NET.off : 0);
const cxSnd = f => { if (!S.g.mute && ac()) try{ f(); }catch(_){} };
// duração do efeito de match (o host espera isso antes de seguir): Encontro ou Leque de cartas
const cxMatchMs = n => G && G.cfg && G.cfg.mfx === 'fan' ? 2820 + 210 * Math.min(n, 8) : 3100 + (n >= 3 ? 500 : 0) + 60 * Math.max(0, Math.min(n, 10) - 6);
/* nome do match conforme cresce (sem poluir: só o título muda, e um selinho discreto "match ×N").
   Quando todo mundo que respondeu o par pensou igual, é UNANIMIDADE. */
function cxStreak(n, mesa){
  // graus, não números: o nome depende da fração da mesa que pensou igual. 2 é sempre MATCH; a mesa inteira
  // (3 ou mais) é TRANSCENDÊNCIA; no meio, três graus repartidos pelo tamanho da mesa (mesa pequena pula graus)
  const P = Math.max(n, mesa || ((G && G.order) || []).length);
  if (n <= 2) return {t:'MATCH!', s:2};
  if (n >= P) return {t:'TRANSCENDÊNCIA!', s:6};
  const l = Math.min(3, Math.max(1, Math.ceil((n - 2) / (P - 2) * 3)));
  return {t: ['SINTONIA!', 'TELEPATIA!', 'MENTE COLMEIA!'][l - 1], s: l + 2};
}
// legenda discreta embaixo do nome: quantos pensaram igual (a palavra é que tem o peso)
function cxCap(n){ const P = Math.max(n, ((G && G.order) || []).length); return n >= P ? `todos os ${P} pensaram igual` : `${n} de ${P} pensaram igual`; }
function cxTitle(n){
  const {t, s} = cxStreak(n), L = [...t];
  return `<div class="ttl s${s}" style="--k:${Math.min(1, 10 / L.length).toFixed(2)}">${L.map((ch, i) => `<i style="--h:${Math.round(i * 300 / L.length)}">${ch === ' ' ? '&nbsp;' : ch}</i>`).join('')}</div>${n >= 3 ? `<div class="cxcap">${cxCap(n)}</div>` : ''}`;
}
const CX_DEF = {rounds:2, time:180, set:'rand', rep:'once', lay:'list', rev:'auto', vote:'live', mfx:'enc', roll:'dice'};
const CX_TX = {
  set:{rand:'Cada cor sorteia um dos seus dois dados na 1ª rodada; depois os dados se alternam sozinhos.', a:'Começa pelo 1º dado de cada cor.', b:'Começa pelo 2º dado de cada cor.'},
  rep:{once:'Regra oficial: cada conexão vale uma vez por jogador na partida. Repetir vale 0 (o app avisa enquanto você escreve).', free:'Pode repetir a mesma conexão em pares e rodadas diferentes.'},
  lay:{list:'Os 10 pares numa lista. "Próximo" do teclado pula para o seguinte.', one:'Um par por vez, com os conceitos em destaque. A tela se ajusta ao teclado.', hand:'Um par por vez, como duas cartas coloridas na mão. Com o teclado aberto, as cartas deitam e viram faixas.'},
  roll:{dice:'Dados: cinco roletas de ícones giram e param uma de cada vez.', deck:'Cartas: cinco cartas são distribuídas viradas e se revelam uma a uma, grandes, ocupando a tela.'},
  mfx:{enc:'Encontro: quem deu a mesma resposta desce da fila e todos se chocam no meio da carta.', fan:'Leque de cartas: as respostas iguais se juntam num leque, cada carta com o nome de quem escreveu.'},
  rev:{auto:'Depois de cada voto, a próxima resposta vira sozinha. Mais rápido, como na Adedonha.', tap:'Cada um toca em Revelar na sua vez (o anfitrião também pode).'},
  vote:{live:'A cada resposta, a mesa vota Vale ou Não vale enquanto o autor defende. A maioria decide; no empate, o voto do autor não conta.', contest:'A resposta entra valendo se, em 5 s, a maioria não contestar.'}
};
/* temporizadores do anfitrião que movem a partida (fim de voto, próxima carta do Conexões…): o setTimeout do navegador usa o relógio
   monotônico, que não anda com a tela apagada, então depois de dormir 1 min um prazo de 2 s só vencia 1 min + 2 s depois.
   Cada um guarda a hora em que vence; ao voltar ao app, o que já venceu roda na hora (hostCatchUp) */
const HLT = new Map();
function hostLater(fn, ms){
  const o = {due: Date.now() + ms, fn}; o.id = setTimeout(() => { HLT.delete(o.id); fn(); }, ms); HLT.set(o.id, o); return o.id;
}
function hostClear(id){ if (id){ clearTimeout(id); HLT.delete(id); } }
function hostCatchUp(){
  const now = Date.now(), due = [...HLT.values()].filter(o => o.due <= now).sort((a, b) => a.due - b.due);
  due.forEach(o => { clearTimeout(o.id); HLT.delete(o.id); try{ o.fn(); }catch(e){ console.error(e); } });
  return due.length;
}
let cxT = 0, cxTN = 0;
function cxTimer(ms, f){ const n = ++cxTN; hostClear(cxT); cxT = hostLater(() => { if (n === cxTN && G && G.mode === 'con') f(); }, ms); }

/* ---------- ações (só o anfitrião executa) ---------- */
function cxAct(from, a, host){
  const c = G;
  if (a.t === 'cfg' && host && (c.phase === 'setup' || a.k === 'time')){ c.cfg[a.k] = a.v; }
  else if (a.t === 'start' && host && c.phase === 'setup'){
    saveModeRules(); c.round = 0; c.totals = {}; c.stars = {}; c.used = {}; c.mates = {}; c.best = null; c.cst = {}; c.big = null; c.table = 0; c.plog = [];
    c.base = [0, 1, 2, 3, 4].map(() => c.cfg.set === 'a' ? 0 : c.cfg.set === 'b' ? 1 : Math.random() * 2 | 0);
    cxNewRound();
  }
  else if (a.t === 'roll' && host && c.phase === 'roll'){ cxRoll(a.k == null ? null : +a.k); }
  else if (a.t === 'go' && host && c.phase === 'roll'){ c.phase = 'write'; c.ans = {}; c.wid = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); c.done = []; if (c.cfg.time) startTimer(c.cfg.time * 1000); else if (TM.run) stopTimer(); }
  else if (a.t === 'ans' && c.ans && (c.phase === 'write' || c.phase === 'collect')){
    c.ans[from] = cxClean(a.a); saveHostSess(); tvProg();
    if (c.phase === 'write' && a.d != null){ const i = c.done.indexOf(from); if (a.d && i < 0) c.done.push(from); if (!a.d && i >= 0) c.done.splice(i, 1);
      if (c.done.length && gPlayers().every(p => c.done.includes(p.id))){ cxCollect(); return; } gPush(); }
    return;
  }
  else if (a.t === 'end' && host && c.phase === 'write'){ cxCollect(); return; }
  else if (a.t === 'rev' && c.phase === 'reveal' && !c.cur && !c.pend && (host || c.ord[c.ri] === from)){ cxReveal(); return; }
  else if (a.t === 'vote' && c.phase === 'reveal' && c.cur && c.cur.st === 'vote' && from !== c.cur.id){ cxVote(from, a.v); return; }
  else if (a.t === 'join' && host && c.phase === 'reveal' && c.cur && c.cur.st === 'vote' && c.groups[a.gi]){ cxJoin(+a.gi); return; }
  else if (a.t === 'set' && host && c.phase === 'reveal' && c.groups[a.gi]){ c.groups[a.gi].bad = !!a.bad; c.groups[a.gi].why = ''; }
  else if (a.t === 'merge' && host && c.phase === 'reveal' && !c.cur){
    const A = c.groups[a.from], B = c.groups[a.to]; if (!A || !B || A === B) return;
    B.who.push(...A.who); ((B.keys || (B.keys = [B.key]))).push(...(A.keys || [A.key])); B.ts = ++c.tick; B.mj = c.tick; c.groups.splice(a.from, 1);
  }
  else if (a.t === 'next' && host && c.phase === 'reveal' && c.pend){ cxClosePair(); }
  else if (a.t === 'nextround' && host && c.phase === 'score'){ cxNewRound(); }
  else if (a.t === 'finish' && host && c.phase === 'score'){ c.phase = 'end'; c.v0 = Date.now(); }
  // o anfitrião corrige o placar no intervalo (vale para o total e para a rodada)
  else if (a.t === 'adj' && host && c.phase === 'score' && a.id){ const d = a.d > 0 ? 1 : -1; c.totals[a.id] = (c.totals[a.id] || 0) + d; (c.rt || (c.rt = {}))[a.id] = (c.rt[a.id] || 0) + d;
    const lr = (c.plog || [])[(c.plog || []).length - 1]; if (lr && lr.r === c.round && lr.tot){ lr.tot[a.id] = (lr.tot[a.id] || 0) + d; (lr.adj || (lr.adj = {}))[a.id] = (lr.adj[a.id] || 0) + d; } }
  else if (a.t === 'again' && host && c.phase === 'end'){ c.phase = 'setup'; c.round = 0; }
  else return;
  gPush();
}
const cxClean = a => Array.from({length:10}, (_, i) => String((a || [])[i] || '').slice(0, 40));
/* números para a retrospectiva do fim (destaques) */
const cxSt = id => { const c = G, t = (c.cst || (c.cst = {})); return t[id] || (t[id] = {m:0, solo:0, bad:0, blank:0, vy:0, vn:0, fast:0, long:''}); };
function cxNewRound(){
  const c = G; c.round++; c.phase = 'roll'; c.ans = {}; c.done = []; c.rt = {}; c.rs = {}; c.pi = 0; c.cur = null; c.groups = []; c.pend = false;
  c.roll = {face:[0, 1, 2, 3, 4].map(() => Math.random() * 6 | 0), n:(c.roll ? c.roll.n : 0) + 1, rr:-1, at:Date.now()};
  if (TM.run) stopTimer();
}
function cxRoll(k){
  const r = G.roll;
  if (k == null) r.face = r.face.map(() => Math.random() * 6 | 0);
  else { let f; do f = Math.random() * 6 | 0; while (f === r.face[k]); r.face[k] = f; }
  r.rr = k == null ? -1 : k; r.n++; r.at = Date.now();
}
function cxCollect(){
  const c = G; if (c.phase !== 'write') return;
  if (TM.run) stopTimer();
  c.phase = 'collect'; gPush();
  if (c.done && c.done[0]) cxSt(c.done[0]).fast++;
  setTimeout(() => {
    if (!G || G.mode !== 'con' || G.phase !== 'collect') return;
    if (MV.cxa) G.ans[myId()] = cxClean(MV.cxa);
    const ids = gAll().filter(id => (G.ans[id] || []).some(x => String(x || '').trim()));
    G.order = ids.sort(() => Math.random() - .5);
    G.phase = 'reveal'; G.pi = 0; G.tick = G.tick || 0; G.gseq = G.gseq || 0; G.curN = G.curN || 0;
    cxStartPair(); gPush();
  }, 1700);
}
function cxStartPair(){
  const c = G, n = c.order.length || 1, s = c.pi % n;
  c.ord = [...c.order.slice(s), ...c.order.slice(0, s)].filter(id => String((c.ans[id] || [])[c.pi] || '').trim());
  c.ri = 0; c.cur = null; c.groups = []; c.pend = !c.ord.length; c.lt = Date.now();
  if (c.cfg.rev === 'auto' && !c.pend) cxTimer(1500, cxAutoRev);
}
function cxAutoRev(){ if (G.phase === 'reveal' && !G.cur && !G.pend && G.cfg.rev === 'auto') cxReveal(); }
function cxReveal(){
  const c = G, id = c.ord[c.ri]; if (!id) return;
  const t = String((c.ans[id] || [])[c.pi] || '').trim();
  c.cur = {id, t, key: cxKey(t), st:'flip', at: Date.now(), n: ++c.curN};
  gPush(); cxTimer(950, cxAfterFlip);
}
function cxAfterFlip(){
  const c = G, cur = c.cur; if (!cur || cur.st !== 'flip') return;
  const gi = c.groups.findIndex(g => (g.keys || [g.key]).includes(cur.key));
  if (c.cfg.rep === 'once' && (c.used[cur.id] || []).includes(cur.key)){ Object.assign(cur, {st:'verdict', ok:false, why:'used', at:Date.now()}); gPush(); cxTimer(2000, cxCommit); return; }
  if (gi >= 0 && c.groups[gi].bad){ Object.assign(cur, {st:'verdict', ok:false, why:'rej', at:Date.now()}); gPush(); cxTimer(2000, cxCommit); return; }
  if (gi >= 0){ Object.assign(cur, {st:'match', gi, at:Date.now()}); gPush(); cxTimer(cxMatchMs(c.groups[gi].who.length + 1), cxCommit); return; }
  Object.assign(cur, {st:'vote', yes: c.cfg.vote === 'live' ? [cur.id] : [], no:[], at:Date.now()});
  if (c.cfg.vote === 'contest'){ cur.dl = Date.now() + 5000; cxTimer(5000, () => cxDecide(true)); }
  if (!cxVoteCheck()) gPush();
}
function cxVote(from, v){
  const cur = G.cur; cur.yes = cur.yes.filter(x => x !== from); cur.no = cur.no.filter(x => x !== from);
  (v > 0 ? cur.yes : cur.no).push(from);
  if (!cxVoteCheck()) gPush();
}
/* maioria decide. O autor conta como "vale"; com número par, empate recusa (o voto do autor não conta) */
function cxVoteCheck(){
  const cur = G.cur; if (!cur || cur.st !== 'vote') return false;
  const ids = gPlayers().map(p => p.id), N = Math.max(1, ids.length);
  const no = cur.no.filter(x => ids.includes(x)).length, yes = cur.yes.filter(x => ids.includes(x)).length;
  if (N > 1 && no >= Math.ceil(N / 2)){ cxDecide(false); return true; }
  if (G.cfg.vote === 'live' && (yes * 2 > N || N === 1 || yes + no >= N)){ cxDecide(yes * 2 > N || N === 1); return true; }
  return false;
}
function cxDecide(ok){ const cur = G.cur; if (!cur || cur.st !== 'vote') return; cur.yes.forEach(id => { if (id !== cur.id) cxSt(id).vy++; }); cur.no.forEach(id => cxSt(id).vn++); Object.assign(cur, {st:'verdict', ok, at:Date.now()}); gPush(); cxTimer(ok ? 1900 : 2000, cxCommit); }
function cxJoin(gi){ const cur = G.cur; Object.assign(cur, {st:'match', gi, joined:true, at:Date.now()}); gPush(); cxTimer(cxMatchMs(G.groups[gi].who.length + 1), cxCommit); }
function cxCommit(){
  const c = G, cur = c.cur; if (!cur) return;
  if (cur.st === 'match' && c.groups[cur.gi]){ const g = c.groups[cur.gi]; g.who.push(cur.id); if (!(g.keys || [g.key]).includes(cur.key)) ((g.keys || (g.keys = [g.key]))).push(cur.key); g.ts = ++c.tick; g.mj = c.tick; }
  else c.groups.push({id: ++c.gseq, t: cur.t, key: cur.key, who:[cur.id], bad: !cur.ok, why: cur.why || '', ts: ++c.tick});
  c.cur = null; c.ri++; c.lt = Date.now(); if (c.ri >= c.ord.length) c.pend = true;
  gPush();
  if (!c.pend && c.cfg.rev === 'auto') cxTimer(700, cxAutoRev);
}
function cxClosePair(){
  const c = G;
  // histórico para o resumo de cada jogador: o que escreveu em cada par e quanto valeu
  const lg = plogRound(c.round, `Rodada ${c.round}`), lbl = cxPairLbl(c.pi);
  c.order.forEach(id => { if (!c.ord.includes(id)) plogAdd(lg, id, {q: lbl, a:'', k:'x', p:0, n:'em branco'}); });
  for (const g of c.groups){ const m = !g.bad && g.who.length > 1;
    g.who.forEach(id => plogAdd(lg, id, {q: lbl, a: String((c.ans[id] || [])[c.pi] || g.t).trim(), k: g.bad ? 'x' : m ? 'm' : 'ok', p: g.bad ? 0 : m ? 2 : 1,
      n: g.bad ? (g.why === 'used' ? 'já usada' : g.why === 'rej' ? 'recusada' : 'não valeu') : m ? 'match com ' + nameList(g.who.filter(x => x !== id)) : ''})); }
  c.order.forEach(id => { if (!c.ord.includes(id)) cxSt(id).blank++; });
  for (const g of c.groups){
    if (g.bad){ g.who.forEach(id => cxSt(id).bad++); continue; }
    const m = g.who.length > 1;
    g.who.forEach(id => { const st = cxSt(id); if (m) st.m++; else st.solo++; if (g.t.length > st.long.length) st.long = g.t; });
    if (m && (!c.big || g.who.length > c.big.who.length)) c.big = {who: g.who.slice(), t: g.t, lbl: cxPairLbl(c.pi), r: c.round};
    if (m && c.ord.length >= 3 && g.who.length === c.ord.length) c.table = (c.table || 0) + 1;
    g.who.forEach(id => { c.rt[id] = (c.rt[id] || 0) + (m ? 2 : 1); if (m) c.rs[id] = (c.rs[id] || 0) + 1; ((c.used[id] || (c.used[id] = []))).push(...(g.keys || [g.key])); });
    if (m) for (let i = 0; i < g.who.length; i++) for (let j = i + 1; j < g.who.length; j++){ const k = [g.who[i], g.who[j]].sort().join('|'); c.mates[k] = (c.mates[k] || 0) + 1; }
    if (!m && c.ord.length >= 3 && (!c.best || Math.random() < .3)) c.best = {id: g.who[0], t: g.t, pi: c.pi, r: c.round, lbl: cxPairLbl(c.pi)};
  }
  c.pi++;
  if (c.pi < 10){ cxStartPair(); return; }
  lg.tot = Object.assign({}, c.rt);
  for (const id in c.rt) c.totals[id] = (c.totals[id] || 0) + c.rt[id];
  for (const id in c.rs) c.stars[id] = (c.stars[id] || 0) + c.rs[id];
  for (const id in c.rt){ NET.scores[id] = (NET.scores[id] || 0) + c.rt[id]; }
  c.cur = null; c.phase = 'score'; pushRoster();
}

/* ---------- telas do Conexões ---------- */
const CX_EYE = '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>';
const CX_RR = '<path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5"/>';
function cxHead(title, sub, extra){
  return `<div class="mh"><div class="mt"><b>${title}</b>${sub ? `<span>${sub}</span>` : ''}</div>${extra || ''}
    <button class="icon-btn press ${S.g.cxcb ? 'on' : ''}" data-cx="cb" aria-label="Cores para daltonismo" title="Cores para daltonismo">${svg(CX_EYE, 1.9)}</button>
    <button class="icon-btn press" data-m="min" aria-label="Minimizar">${svg('<path d="M6 9l6 6 6-6"/>', 2)}</button></div>`;
}
const cxSeg = (k, opts) => `<div class="seg" data-cxseg="${k}">${opts.map(([v, l]) => `<button data-v="${v}" ${pressed(String(G.cfg[k]) === v)}>${l}</button>`).join('')}</div>`;
const cxStep = (k, txt) => `<div class="mstep"><button class="sbtn press" data-cxs="${k}" data-d="-1" aria-label="Menos">−</button><b>${txt}</b><button class="sbtn press" data-cxs="${k}" data-d="1" aria-label="Mais">+</button></div>`;
function conHTML(){
  const c = G, host = NET.role === 'host';
  if (c.phase === 'setup'){
    const f = c.cfg, ro = (k, l, opts) => host ? `<div class="mrow col"><span>${l}</span>${cxSeg(k, opts)}</div><div class="mdesc cxh">${CX_TX[k][f[k]]}</div>` : `<div class="mrow"><span>${l}</span><b>${(opts.find(o => o[0] === f[k]) || opts[0])[1]}</b></div>`;
    if (!host) return `${cxHead('Preparação', 'o anfitrião ajusta as regras')}<div class="mb">${loungeHTML('con')}</div><div class="mf"><span class="mwait">${c.cfg.roll === 'deck' ? 'O anfitrião ajusta e sorteia as cartas' : 'O anfitrião ajusta e rola os dados'}</span></div>`;
    return `${cxHead('Conexões', 'preparação')}<div class="mb">
      <div class="cxintro">${[0, 1, 2, 3, 4].map(k => `<i style="--c:var(--x${k})">${cxIcon(CX_COL[k].d[0][k][0])}</i>`).join('')}<p>Cinco dados de cores formam <b>10 pares</b> de conceitos. Para cada par, escreva algo que ligue os dois. Resposta aprovada vale <b>1</b>; igual à de alguém (<b>match</b>) vale <b>2 para cada</b>.</p><button class="cxhelp-b press${S.g.cxHelp ? ' on' : ''}" data-cx="help" aria-expanded="${!!S.g.cxHelp}">${S.g.cxHelp ? 'Esconder explicações' : 'Como funciona cada opção'}<i>›</i></button></div>
      <div class="mgt">Partida</div><div class="mgroup">
        <div class="mrow"><span>Rodadas</span>${host ? cxStep('rounds', f.rounds) : `<b>${f.rounds}</b>`}</div>
        <div class="mrow"><span>Tempo</span>${host ? cxStep('time', f.time ? fmtT(f.time * 1000) : 'sem') : `<b>${f.time ? fmtT(f.time * 1000) : 'sem limite'}</b>`}</div>
        ${host ? `<div class="seg cxtq" data-seg="cxtq">${[[120, '2 min'], [180, '3 min'], [240, '4 min'], [0, 'Livre']].map(([v, l]) => `<button data-cxt="${v}" ${pressed(f.time === v)}>${l}</button>`).join('')}</div>` : ''}
        <div class="mdesc cxh">${f.rounds} ${f.rounds === 1 ? 'rodada' : 'rodadas'} · ${f.rounds * 10} conexões por pessoa. O tempo pode ser ajustado de 30 em 30 segundos.</div>
        ${ro('set', 'Conjunto de dados', [['rand', 'Sortear'], ['a', 'Conjunto 1'], ['b', 'Conjunto 2']])}
        ${ro('roll', 'Sorteio', [['dice', 'Dados'], ['deck', 'Cartas']])}
        ${ro('rep', 'Conexão repetida', [['once', 'Vale uma vez'], ['free', 'Livre']])}
      </div>
      <div class="mgt">Escrever e revelar</div><div class="mgroup">
        ${ro('lay', 'Tela de escrever', [['list', 'Lista'], ['one', 'Um por vez'], ['hand', 'Cartas']])}
        ${ro('rev', 'Revelação', [['auto', 'Automática'], ['tap', 'Cada um revela']])}
        ${ro('vote', 'Votação', [['live', 'Vale / Não vale'], ['contest', 'Só contestar']])}
        ${ro('mfx', 'Efeito do match', [['enc', 'Encontro'], ['fan', 'Leque de cartas']])}
      </div>
      <div class="mfoot cxh">As regras ficam salvas para a próxima partida. O olho no topo troca as cores para daltonismo (só no seu celular).</div></div>
      <div class="mf">${host ? `<button class="nbtn press" data-m="end">Sair do modo</button><button class="nbtn pri press" data-cx="start">${c.cfg.roll === 'deck' ? 'Sortear as cartas' : 'Rolar os dados'}</button>` : `<span class="mwait">${c.cfg.roll === 'deck' ? 'O anfitrião ajusta e sorteia as cartas' : 'O anfitrião ajusta e rola os dados'}</span>`}</div>`;
  }
  if (c.phase === 'roll'){
    return `${cxHead(`Rodada ${c.round}`, `${c.round} de ${c.cfg.rounds} · conceitos ${cxSide() ? 'do verso' : 'da frente'}`)}${cxRollBox(host)}
      <div class="mf">${host ? `<button class="nbtn press" data-cx="rollall">${c.cfg.roll === 'deck' ? 'Sortear tudo' : 'Rolar tudo'}</button><button class="nbtn pri press" data-cx="go" id="cxGo" disabled>Começar</button>` : `<span class="mwait">O anfitrião ${c.cfg.roll === 'deck' ? 'sorteia as cartas' : 'rola os dados'} e começa</span>`}</div>`;
  }
  if (c.phase === 'write' || c.phase === 'collect'){
    // cada rodada escrita tem um id próprio (c.wid): "nova partida" volta à rodada 1, mas não pode herdar respostas da anterior
    const wk = (NET.code || '') + '|' + (c.wid || c.round);
    if (MV.cxk !== wk){ MV.cxk = wk; MV.cxa = cxClean((c.ans || {})[myId()]); MV.cxi = 0; MV.cxDone = false;
      let bk = null; try{ bk = JSON.parse(localStorage.getItem('lousa.cxa') || 'null'); }catch(_){}
      if (bk && bk.k === MV.cxk && bk.a){ let more = false; bk.a.forEach((v, i) => { if (String(v || '').trim() && !MV.cxa[i].trim()){ MV.cxa[i] = v; more = true; } }); if (more) setTimeout(() => act({t:'ans', a: MV.cxa}), 0); } }
    const lock = c.phase !== 'write', one = c.cfg.lay === 'one' || c.cfg.lay === 'hand';
    const head = cxHead('Conexões', `rodada ${c.round} · <i id="mTime">${TM.run ? fmtT(tmLeft()) : c.cfg.time ? '' : 'sem tempo'}</i>${TM.run || TM.paused ? `<i class="mbar" id="mBar"><b style="transform:scaleX(${(Math.max(0, (TM.run ? tmLeft() : TM.left)) / (TM.dur || 1)).toFixed(4)})"></b></i>` : ''}`);
    const foot = `<div class="mf mfs cxwf"><span class="mfill"><span id="cxFill"></span><span class="mfull" id="cxFull"></span></span>${host && c.phase === 'write' ? '<button class="nbtn press" data-cx="end">Encerrar</button>' : ''}<button class="nbtn pri press" data-cx="done" id="cxDone" ${lock ? 'disabled' : ''}>Pronto</button></div>`;
    if (!one) return `${head}<div class="mb cxlistw"><div class="cxdice">${[0, 1, 2, 3, 4].map(k => cxChip(k, 'sm')).join('')}</div>
      ${CX_PAIRS.map(([a, b], i) => `<label class="cxpair" data-i="${i}"><div class="cxpp">${cxChip(a)}<span class="cxplus">+</span>${cxChip(b)}<span class="cxn">${i + 1}</span></div>
        <input class="txt-in" data-cxa="${i}" maxlength="40" value="${esc(MV.cxa[i])}" placeholder="Conexão…" autocomplete="off" autocapitalize="sentences" spellcheck="false" enterkeyhint="${i < 9 ? 'next' : 'done'}" ${lock ? 'disabled' : ''}><div class="cxwarn"></div></label>`).join('')}</div>${foot}`;
    return `${head}<div class="cxone" id="cxOne"><div class="cxdots" id="cxDots">${CX_PAIRS.map((_, i) => `<button class="press" data-cxj="${i}" aria-label="Par ${i + 1}"></button>`).join('')}</div>
      <div class="cxcard ${c.cfg.lay === 'hand' ? 'hand' : ''}" id="cxCard"><div class="cxfq" id="cxFq"></div><div class="cxq">O que tem a ver com os dois?</div>
        <div class="cxir"><button class="cxnb press" data-cx="prev" aria-label="Anterior">‹</button><input class="txt-in" id="cxIn" data-cxa="one" maxlength="40" placeholder="Conexão…" autocomplete="off" autocapitalize="sentences" spellcheck="false" enterkeyhint="next" ${lock ? 'disabled' : ''}><button class="cxnb press" data-cx="next" aria-label="Próximo">›</button></div><div class="cxwarn"></div></div>
      <div class="cxck" id="cxCk"></div><div class="cxmini" id="cxMini">${CX_PAIRS.map(([a, b], i) => `<button class="press" data-cxj="${i}"><span class="ii"><i style="--c:var(--x${a})">${cxIcon(cxFace(a)[0])}</i><i style="--c:var(--x${b})">${cxIcon(cxFace(b)[0])}</i></span><span class="t"></span></button>`).join('')}</div></div>${foot}`;
  }
  if (c.phase === 'reveal'){
    const [a, b] = CX_PAIRS[c.pi];
    return `${cxHead(`Par ${c.pi + 1} de 10`, `rodada ${c.round} · <i id="cxStg">revelação</i>`)}<div class="cxrv" data-sig="cxrv|${c.round}|${c.pi}">
      ${c.cfg.lay === 'hand' ? cxPairCards(a, b) : `<div class="cxpb">${cxChip(a, 'md')}<span class="cxplus">+</span>${cxChip(b, 'md')}</div>`}
      <div class="cxstage" id="cxStage"><div class="cxord" id="cxOrd"></div><div class="cxfocus"><div class="cxfc" id="cxFc"><div class="cxback" id="cxBack"></div><div class="cxfront" id="cxFront"></div></div></div><div class="cxtally" id="cxTally"></div><div class="cxnote" id="cxNote" hidden></div></div>
      <div class="cxlh"><span>Já saíram</span><span id="cxCnt"></span></div>
      <div class="cxlist" id="cxList"></div></div>
      <div class="mf" id="cxFoot"></div><div class="cxfx" id="cxFx"></div>`;
  }
  if (c.phase === 'score' || c.phase === 'end'){
    const end = c.phase === 'end', ids = gAll().filter(id => id in c.totals || id in (c.rt || {}));
    const rows = ids.map(id => ({id, t: c.totals[id] || 0, r: (c.rt || {})[id] || 0, s: c.stars[id] || 0, rs: (c.rs || {})[id] || 0})).sort((x, y) => y.t - x.t || y.s - x.s);
    const maxT = Math.max(1, ...rows.map(x => x.t));
    const mate = Object.entries(c.mates || {}).sort((x, y) => y[1] - x[1])[0];
    const extra = `${mate && mate[1] > 1 ? `<div class="cxsoul"><span class="avs">${mate[0].split('|').map(id => avChip(id)).join('')}</span><div><b>Almas gêmeas: ${mate[0].split('|').map(id => esc(gName(id))).join(' e ')}</b><small>Deram match juntos em ${mate[1]} pares.</small></div></div>` : ''}
      ${c.best ? `<div class="cxbest">Única da rodada ${c.best.r}: <b>“${esc(c.best.t)}”</b> (${esc(gName(c.best.id))}) para ${esc(c.best.lbl)}.</div>` : ''}
      <div class="cxbest">Desempate: quem tiver mais matches ${ico('star')} ganha.</div>`;
    if (end) return `${cxHead('Fim de jogo', `Conexões · ${c.round} ${c.round === 1 ? 'rodada' : 'rodadas'}`)}<div class="mb">${cerHTML(rows.map(x => ({id: x.id, s: x.t * 100 + x.s, v: `${x.t} pts${x.s ? ` · ${x.s} ${x.s === 1 ? 'match' : 'matches'}` : ''}`})))}${awardsHTML(conAwards())}<div class="cxbest" style="margin-top:14px">Desempate: quem tiver mais matches ${ico('star')} ganha.</div></div>
      <div class="mf">${host ? `<button class="nbtn press" data-m="end">Sair do modo</button><button class="nbtn pri press" data-cx="again">Nova partida</button>` : `<span class="mwait">Boa partida!</span>`}</div>`;
    const last = c.round >= c.cfg.rounds;
    const adj = host && MV.cxadj;
    return `${cxHead(`Rodada ${c.round}`, `placar · ${c.round} de ${c.cfg.rounds}`)}<div class="mb">${host ? `<div class="sec-t cxadjt">Placar <button class="lnk" data-cx="adjt">${adj ? 'pronto' : 'ajustar pontos'}</button></div>` : ''}<div class="stab ${adj ? 'adj' : ''}">${rows.map((x, i) => `<div class="srow pvok ${x.id === myId() ? 'me' : ''} ${i === 0 ? 'lead' : ''}" data-pv="${x.id}" style="--w:${(x.t / maxT * 100).toFixed(1)}%;--d:${i * 90}ms"><span class="pos">${i + 1}</span>${avChip(x.id)}<span class="sn col"><span class="snm">${esc(gName(x.id))}</span><small class="sr">+${x.r} nesta rodada${x.rs ? ` · ${x.rs} match${x.rs === 1 ? '' : 'es'}` : ''}</small></span>${adj ? `<button class="sbtn press" data-cxadj="${x.id}" data-d="-1" aria-label="Menos">−</button>` : ''}<b class="st" ${adj ? '' : `data-count="${x.t}" data-from="${x.t - x.r}"`}>${x.t}</b>${adj ? `<button class="sbtn press" data-cxadj="${x.id}" data-d="1" aria-label="Mais">+</button>` : ''}${x.s ? `<sup class="cxstar">${ico('star')}${x.s}</sup>` : ''}</div>`).join('')}</div>${extra}</div>
      <div class="mf">${host ? (last ? `<button class="nbtn press" data-cx="nextround">Mais uma rodada</button><button class="nbtn pri press" data-cx="finish">Resultado final</button>` : `<button class="nbtn press" data-cx="finish">Encerrar</button><button class="nbtn pri press" data-cx="nextround">Rodada ${c.round + 1}</button>`) : `<span class="mwait">Aguardando o anfitrião</span>`}</div>`;
  }
  return '';
}
/* fases com animação própria: a tela não é refeita a cada atualização, só sincronizada */
const cxLive = () => G && G.mode === 'con' && /roll|write|collect|reveal/.test(G.phase);
function cxAfter(){
  modeEl.classList.add('cxm'); modeEl.classList.toggle('cb', !!S.g.cxcb); modeEl.classList.toggle('cxhelp', !!S.g.cxHelp);
  if (G.phase === 'roll') cxRollSync();
  if (G.phase === 'write' || G.phase === 'collect') cxWriteSync();
  if (G.phase === 'reveal') cxRvSync();
}

/* ---------- rolagem: roletas. Na rolagem geral, um tique só (o da última roleta) e um "clank" diferente em cada parada ---------- */
/* cartas do sorteio: a frente mostra o ícone (vetor), a palavra e a cor; a letra diminui com o nome */
function cxDcFace(k){
  const w = cxWord(k), n = w.length, lw = Math.max(...w.split(/\s+/).map(x => x.length)), fs = Math.min(n > 20 ? 14 : n > 13 ? 16 : 19, Math.floor(98 / (lw * .6)));
  return `<i>${cxIcon(cxFace(k)[0])}</i><b style="font-size:${fs}px">${esc(w)}</b><small><em class="cxsh">${CX_COL[k].sh}</em></small><span class="cxgl"></span>`;
}
/* virar uma carta, com peso: a carta se levanta do pano (a sombra encolhe), gira em 3D escurecendo como se
   saísse da luz, troca o que aparece quando está de lado (a face antiga nunca aparece espelhada) e desce com
   impacto: um clarão, um brilho que atravessa a face, uma onda e faíscas na cor da categoria */
const CX_DR = [-4, 2, 5, -3, 3];
function cxDcTurn(c, mid, after, big, quiet){
  const inn = c.querySelector('.cxdin'), fl = c.querySelector('.cxfl'), up = big ? 1.14 : 1.1;
  inn.getAnimations().forEach(a => a.cancel()); if (fl) fl.getAnimations().forEach(a => a.cancel());
  const P = 'perspective(800px)';
  c.style.zIndex = 3; clearTimeout(c._zt); c._zt = setTimeout(() => { c.style.zIndex = ''; }, 1500);   // por cima das vizinhas enquanto salta
  if (fl) fl.animate([{transform:'scale(1)', opacity:.55}, {transform:'scale(.72)', opacity:.25, offset:.45}, {transform:'scale(.72)', opacity:.25, offset:.75}, {transform:'scale(1.12)', opacity:.7, offset:.88}, {transform:'scale(1)', opacity:.55}], {duration:760, easing:'ease-out'});
  const a = inn.animate([
    {transform:`${P} translateY(0) rotateY(0) scale(1)`, filter:'brightness(1)'},
    {transform:`${P} translateY(4px) rotateY(0) scale(.97)`, filter:'brightness(1)', offset:.22},        // agacha antes de saltar
    {transform:`${P} translateY(-20px) rotateY(-14deg) rotateZ(-3deg) scale(${up})`, filter:'brightness(1.05)', offset:.62},
    {transform:`${P} translateY(-24px) rotateY(90deg) scale(${up})`, filter:'brightness(.45)'}
  ], {duration:360, easing:'cubic-bezier(.45,0,.75,.5)', fill:'forwards'});
  a.onfinish = () => {
    mid(); a.cancel();
    inn.animate([
      {transform:`${P} translateY(-24px) rotateY(-90deg) scale(${up})`, filter:'brightness(.6)'},
      {transform:`${P} translateY(-18px) rotateY(10deg) scale(${up})`, filter:'brightness(1.35)', offset:.42},
      {transform:`${P} translateY(3px) rotateY(0) scale(.95)`, filter:'brightness(1.12)', offset:.7},     // bate no pano
      {transform:`${P} translateY(-2px) scale(1.02)`, filter:'brightness(1)', offset:.86},
      {transform:'none', filter:'none'}
    ], {duration:420, easing:'cubic-bezier(.25,.8,.35,1)'});
    if (!quiet) cxLater(() => cxDcHit(c, big), 290);
    if (after) after();
  };
}
/* o impacto: brilho diagonal na face, uma onda na borda e faíscas (sem nada que fique na tela depois) */
function cxDcHit(c, big){
  const gl = c.querySelector('.cxgl');
  if (gl) gl.animate([{transform:'translateX(-130%) skewX(-18deg)', opacity:0}, {opacity:.9, offset:.2}, {transform:'translateX(130%) skewX(-18deg)', opacity:0}], {duration:650, easing:'cubic-bezier(.3,.6,.4,1)'});
  const ring = document.createElement('span'); ring.className = 'cxdw'; c.appendChild(ring);
  ring.animate([{transform:'scale(.96)', opacity:.95}, {transform:`scale(${big ? 1.45 : 1.3})`, opacity:0}], {duration:big ? 700 : 560, easing:'cubic-bezier(.2,.7,.3,1)'}).onfinish = () => ring.remove();
  const n = big ? 12 : 8;
  for (let i = 0; i < n; i++){
    const s = document.createElement('i'); s.className = 'cxdsp'; c.appendChild(s);
    const ang = (i / n) * Math.PI * 2 + Math.random() * .4, d = (big ? 92 : 70) + Math.random() * 26, sz = .6 + Math.random() * .7;
    s.animate([{transform:`translate(-50%,-50%) translate(0,0) scale(${sz})`, opacity:1},
               {transform:`translate(-50%,-50%) translate(${Math.cos(ang) * d}px,${Math.sin(ang) * d * 1.2}px) scale(0)`, opacity:0}],
      {duration:520 + Math.random() * 220, easing:'cubic-bezier(.15,.7,.3,1)'}).onfinish = () => s.remove();
  }
}
function cxDcSet(k, anim, big){
  const c = cxRoot().querySelector(`.cxdc[data-k="${k}"]`); if (!c) return;
  const show = () => { c.querySelector('.cxdf').innerHTML = cxDcFace(k); c.classList.remove('bk'); c.classList.add('on'); };
  if (!anim || matchMedia('(prefers-reduced-motion: reduce)').matches){ c.getAnimations({subtree:true}).forEach(a => a.cancel()); show(); return; }
  cxDcTurn(c, show, null, big);
}
function cxDealSync(box, ks, all){
  const go = $('#cxGo'), sum = $('#cxSum'); let end = 0;
  ks.forEach((k, i) => {
    const c = cxRoot().querySelector(`.cxdc[data-k="${k}"]`); if (!c) return; const inn = c.querySelector('.cxdin');
    c.classList.remove('on'); inn.getAnimations().forEach(a => a.cancel());
    if (all){
      // tudo de novo: as cartas já entram viradas (verso), sem mostrar as palavras antigas,
      // distribuídas uma a uma a partir de um monte embaixo, num arco, girando no ar
      c.classList.add('bk'); c.querySelector('.cxdf').innerHTML = '';
      c.animate([{opacity:0, transform:`translate(${(2 - k) * 34}px,280px) rotate(${(k - 2) * 26 - 30}deg) scale(.6)`},
                 {opacity:1, transform:`translate(${(2 - k) * 10}px,-26px) rotate(${CX_DR[k] + 12}deg) scale(1.04)`, offset:.6},
                 {transform:`rotate(${CX_DR[k] - 2}deg) scale(.98)`, offset:.85},
                 {opacity:1, transform:`rotate(${CX_DR[k]}deg)`}], {duration:560, delay:i * 110, easing:'cubic-bezier(.25,.8,.35,1)', fill:'backwards'});
      cxLater(() => cxSnd(() => noise({f:2600, dur:.07, vol:.05})), i * 110 + 300);
    } else {
      // vira para o verso, volta para o monte (desce e some um pouco) e sobe de novo, já com outra carta
      cxDcTurn(c, () => { c.classList.add('bk'); c.querySelector('.cxdf').innerHTML = ''; }, null, false, true);
      c.animate([{transform:`rotate(${CX_DR[k]}deg)`}, {transform:`translateY(34px) rotate(${CX_DR[k] - 8}deg) scale(.88)`, opacity:.55, offset:.45},
                 {transform:`translateY(-6px) rotate(${CX_DR[k] + 4}deg) scale(1.02)`, opacity:1, offset:.8}, {transform:`rotate(${CX_DR[k]}deg)`}], {duration:520, delay:400, easing:'cubic-bezier(.4,0,.3,1)'});
      cxSnd(() => noise({f:2200, dur:.12, vol:.05}));
    }
    // a revelação vem em cascata; a última carta do sorteio geral chega com mais força
    const at = all ? 1000 + i * 340 : 960, big = all && i === ks.length - 1;
    cxLater(() => { cxDcSet(k, true, big); cxLater(() => { cxSnd(() => { tone({f: 392 * Math.pow(1.1225, i), type:'triangle', dur:.2, vol:.08}); noise({f:3400, dur:.06, vol:.06}); tone({f:90, type:'sine', dur:.12, vol:.12}); }); if (navigator.vibrate) try{ navigator.vibrate(big ? [14, 40, 22] : 12); }catch(_){} }, 650); }, at);
    end = Math.max(end, at + 900);
  });
  cxLater(() => { box.classList.add('ready'); if (go) go.disabled = false; if (sum) sum.classList.add('on');
    if (all) cxSnd(() => [523, 659, 784].forEach((f, i) => tone({f, type:'triangle', dur:.3, vol:.05, delay: i * .06}))); }, end + 100);
}
/* o palco do sorteio (dados ou cartas): o mesmo HTML serve ao celular e ao Telão (que o amplia) */
function cxRollBox(host){
  const c = G;
  if (c.cfg.roll === 'deck') return `<div class="mb cxdeal" id="cxRoll">
      <div class="cxdg">${[0, 1, 2, 3, 4].map(k => `<div class="cxdc bk" data-k="${k}" style="--c:var(--x${k});--r:${CX_DR[k]}deg"><span class="cxfl"></span><div class="cxdin"><div class="cxdb"><i>${CX_COL[k].sh}</i></div><div class="cxdf"></div></div>
        ${host ? `<button class="cxrr press" data-cx="rr" data-k="${k}" aria-label="Sortear de novo a carta ${CX_COL[k].f}">${svg(CX_RR, 2)}</button>` : ''}</div>`).join('')}</div>
      <div class="cxsum" id="cxSum">10 pares · ${c.cfg.time ? fmtT(c.cfg.time * 1000) : 'sem tempo'}</div></div>`;
  return `<div class="mb cxroll" id="cxRoll">
      ${[0, 1, 2, 3, 4].map(k => `<div class="cxrow" data-k="${k}" style="--c:var(--x${k})"><div class="cxreel"><div class="cxstrip"></div><i class="cxbadge">${CX_COL[k].sh}</i></div>
        <div class="cxw"><b class="cxwt"></b><small><em class="cxsh">${CX_COL[k].sh}</em></small></div>
        ${host ? `<button class="cxrr press" data-cx="rr" data-k="${k}" aria-label="Rolar de novo o dado ${CX_COL[k].n.toLowerCase()}">${svg(CX_RR, 2)}</button>` : ''}</div>`).join('')}
      <div class="cxsum" id="cxSum">10 pares · ${c.cfg.time ? fmtT(c.cfg.time * 1000) : 'sem tempo'}</div></div>`;
}
function cxRollSync(){
  const box = $('#cxRoll'); if (!box) return;
  const deck = box.classList.contains('cxdeal'), set = deck ? cxDcSet : cxReelSet;
  const r = G.roll, el = Date.now() - r.at, key = r.n + '|' + G.round;
  if (MV.cxRollK === key){ if (box.dataset.k !== key){ box.dataset.k = key; [0, 1, 2, 3, 4].forEach(k => set(k, false)); box.classList.add('ready'); const g = $('#cxGo'); if (g) g.disabled = false; const s = $('#cxSum'); if (s) s.classList.add('on'); } return; }
  box.dataset.k = key;
  const first = MV.cxRollK == null || String(MV.cxRollK).split('|')[1] !== String(G.round);
  MV.cxRollK = key;
  const ks = r.rr < 0 || first ? [0, 1, 2, 3, 4] : [r.rr], go = $('#cxGo');
  if (el > 6000 && NET.role !== 'host'){ ks.forEach(k => set(k, false)); box.classList.add('ready'); return; }
  if (go) go.disabled = true; box.classList.remove('ready');
  const sum = $('#cxSum'); if (sum && ks.length > 1) sum.classList.remove('on');
  if (deck){ cxDealSync(box, ks, ks.length > 1); return; }
  let end = 0; const H = 46, durs = ks.map((k, i) => ks.length > 1 ? 1250 + i * 360 : 1300);
  ks.forEach((k, i) => { end = Math.max(end, cxReel(k, i * 60, durs[i])); });
  // um tique só, que acompanha a roleta mais lenta (cada roleta tocando o seu acumulava cinco sons)
  const last = durs[durs.length - 1], N = 18 + (ks.length > 1 ? 4 * 5 : 0), brake = t => 1 - Math.pow(1 - t, 3.2);
  let prev = -1; for (let i = 1; i <= 70; i++){ const t = i / 70, idx = Math.floor(brake(t) * N); if (idx !== prev){ prev = idx; const at = (ks.length - 1) * 60 + t * last; cxLater(() => cxSnd(() => tone({f: 1250, type:'square', dur:.018, vol:.018})), at); } }
  cxLater(() => { box.classList.add('ready'); if (go) go.disabled = false; if (sum) sum.classList.add('on');
    if (ks.length > 1) cxSnd(() => [523, 659, 784].forEach((f, i) => tone({f, type:'triangle', dur:.3, vol:.05, delay: i * .06}))); }, end + 150);
}
let cxLT = [];
function cxLater(f, ms){ cxLT.push(setTimeout(f, ms)); }
function cxClearLater(){ cxLT.forEach(clearTimeout); cxLT = []; }
function cxReelSet(k, anim){
  const row = cxRoot().querySelector(`.cxrow[data-k="${k}"]`); if (!row) return;
  const st = row.querySelector('.cxstrip'); st.getAnimations().forEach(x => x.cancel()); st.innerHTML = `<i>${cxIcon(cxFace(k)[0])}</i>`;
  row.querySelector('.cxwt').textContent = cxWord(k); row.classList.add('on');
  if (anim){ row.querySelector('.cxw').animate([{opacity:0, transform:'translateX(-10px)'}, {opacity:1, transform:'none'}], {duration:360, easing:'cubic-bezier(.2,1.3,.4,1)'});
    row.animate([{transform:'scale(.98)'}, {transform:'scale(1.02)', offset:.4}, {transform:'none'}], {duration:380}); }
}
function cxReel(k, delay, dur){
  const row = cxRoot().querySelector(`.cxrow[data-k="${k}"]`); if (!row) return 0;
  const strip = row.querySelector('.cxstrip'), faces = CX_COL[k].d[cxDie(k)], f0 = G.roll.face[k];
  const N = 18 + k * 4, seq = []; for (let i = 0; i < N; i++) seq.push(faces[(i + f0 + 1) % 6][0]); seq.push(faces[f0][0]);
  strip.innerHTML = seq.map(n => `<i>${cxIcon(n)}</i>`).join('');
  row.classList.remove('on'); row.querySelector('.cxwt').textContent = '';
  const H = 50, brake = t => 1 - Math.pow(1 - t, 3.2), kf = [];
  for (let i = 0; i <= 24; i++){ const t = i / 24; kf.push({transform:`translateY(${-brake(t) * N * H}px)`, offset:t}); }
  kf.splice(kf.length - 1, 0, {transform:`translateY(${-N * H - 6}px)`, offset:.97});
  strip.animate(kf, {duration:dur, delay, easing:'linear', fill:'both'});
  cxLater(() => { cxReelSet(k, true); cxSnd(() => { tone({f: 380 + k * 70, type:'triangle', dur:.16, vol:.09}); noise({f:1800, dur:.05, vol:.06}); }); if (navigator.vibrate) try{ navigator.vibrate(10); }catch(_){} }, delay + dur);
  return delay + dur;
}

/* ---------- escrever ---------- */
const cxPrev = () => (G.cfg.rep === 'once' ? (G.used || {})[myId()] || [] : []);
function cxDup(i, v){
  const t = cxKey(v); if (!t || G.cfg.rep !== 'once') return '';
  if (cxPrev().includes(t)) return 'numa rodada anterior';
  const j = MV.cxa.findIndex((x, n) => n !== i && cxKey(x) === t); return j >= 0 ? `em ${cxPairLbl(j)}` : '';
}
function cxWarn(box, i, v){ const w = box && box.querySelector('.cxwarn'); if (!w) return; const d = cxDup(i, v); w.classList.toggle('on', !!d); if (d) w.textContent = `Você já usou “${v.trim()}” ${d}. Pela regra, cada conexão vale uma vez por partida.`; }
function cxWriteSync(){
  const filled = MV.cxa.filter(x => x.trim()).length, f = $('#cxFill'); if (f) f.textContent = `${filled}/10 conexões`;
  const done = (G.done || []).includes(myId()), b = $('#cxDone');
  if (b){ b.classList.toggle('on', done); b.innerHTML = done ? `Pronto ${ico('ok')}` : 'Pronto'; b.disabled = G.phase !== 'write'; }
  const fu = $('#cxFull'), others = (G.done || []).filter(id => id !== myId()), fk = others.join();
  if (fu && fu.dataset.k !== fk){ fu.dataset.k = fk; fu.innerHTML = fullHTML(others, 'pronto', 'prontos'); }
  if (G.phase === 'collect'){ modeEl.querySelectorAll('[data-cxa]').forEach(i => { i.readOnly = true; }); const a = document.activeElement; if (a && modeEl.contains(a) && a.blur) a.blur();
    if (MV.cxSent !== MV.cxk){ MV.cxSent = MV.cxk; act({t:'ans', a: MV.cxa}); } }
  modeEl.querySelectorAll('.cxpair').forEach(p => { const i = +p.dataset.i; p.classList.toggle('done', !!MV.cxa[i].trim()); });
  if ($('#cxOne') && MV.cxShown !== MV.cxk + '|' + MV.cxi) cxOneShow(0);
  cxOneMeta();
}
/* um por vez: o mesmo campo serve a todos os pares (trocar de par não fecha o teclado, nem no iPhone) */
/* "Cartas": os dois conceitos como cartas coloridas inclinadas; a letra diminui com o tamanho do nome */
/* o par em cartas, versão baixinha para o topo da revelação: duas cartas deitadas unidas pela bolinha */
function cxPairCards(a, b){
  const card = (k, side) => { const w = cxWord(k), n = w.length, lw = Math.max(...w.split(/\s+/).map(x => x.length)), fs = Math.min(n > 18 ? 13 : n > 12 ? 14.5 : 16, Math.floor(100 / (lw * .6)));
    return `<div class="cxmc" style="--c:var(--x${k})"><i>${cxIcon(cxFace(k)[0])}</i><b style="font-size:${fs}px">${esc(w)}</b><em class="cxsh">${CX_COL[k].sh}</em></div>`; };
  return `<div class="cxpb cxmcs">${card(a, 'l')}<span class="cxknot">+</span>${card(b, 'r')}</div>`;
}
function cxHand(a, b){
  // a letra diminui com o tamanho do nome e com a palavra mais comprida (nunca corta a palavra no meio)
  const card = (k, side) => { const w = cxWord(k), n = w.length, lw = Math.max(...w.split(/\s+/).map(x => x.length));
    const fs = Math.min(n > 20 ? 16 : n > 14 ? 18 : 22, Math.floor(104 / (lw * .6))), fk = Math.min(n > 18 ? 13 : n > 12 ? 14.5 : 16, Math.floor(96 / (lw * .6)));
    return `<div class="cxpc ${side}" style="--c:var(--x${k});--fs:${fs}px;--fk:${fk}px"><i>${cxIcon(cxFace(k)[0])}</i><b>${esc(w)}</b><small><em class="cxsh">${CX_COL[k].sh}</em></small></div>`; };
  return `<div class="cxdeck">${card(a, 'l')}<span class="cxknot">+</span>${card(b, 'r')}</div>`;
}
function cxOneShow(dir){
  const i = MV.cxi, [a, b] = CX_PAIRS[i]; MV.cxShown = MV.cxk + '|' + i;
  const fq = $('#cxFq'), inp = $('#cxIn'); if (!fq || !inp) return;
  fq.innerHTML = G.cfg.lay === 'hand' ? cxHand(a, b) : `${cxChip(a, 'lg')}<span class="cxamp">+</span>${cxChip(b, 'lg')}`;
  inp.value = MV.cxa[i]; inp.enterKeyHint = i < 9 ? 'next' : 'done'; cxWarn($('#cxCard'), i, inp.value);
  cxFitWatch();
  if (dir) $('#cxCard').animate([{opacity:.2, transform:`translateX(${dir * 26}px)`}, {opacity:1, transform:'none'}], {duration:240, easing:'cubic-bezier(.2,.8,.3,1)'});
  cxOneMeta();
}
/* teclado aberto: o cartão ganha a altura que sobra e o conteúdo escala de forma contínua (--cs) para caber;
   se já cabe, nada muda. As medidas vêm do CSS (ícone 48·s, rótulo 14+8·s, gaps 8·s) */
let cxRO = null;
function cxFitWatch(){
  const card = $('#cxCard'); if (!card || card._fit) return; card._fit = 1;
  if (!cxRO) cxRO = new ResizeObserver(() => cxFit());
  cxRO.observe($('#cxOne')); cxFit();
}
function cxFit(){
  const card = $('#cxCard'), one = $('#cxOne'); if (!card || !one) return;
  let s = 1, noq = false, row = false;
  if (card.classList.contains('hand')){
    // cartas: em pé se couber; senão deitam (faixas). Sem escala contínua: a troca é animada
    let flat = false;
    if (modeEl.classList.contains('kbo')){
      const os = getComputedStyle(one), d = $('#cxDots'), ds = getComputedStyle(d), inr = card.querySelector('.cxir');
      const A = one.clientHeight - parseFloat(os.paddingTop) - parseFloat(os.paddingBottom) - d.offsetHeight - parseFloat(ds.marginTop) - parseFloat(ds.marginBottom);
      flat = A < 186 + 14 + inr.offsetHeight + 24;
    }
    card.classList.toggle('flat', flat); return;
  }
  if (modeEl.classList.contains('kbo')){
    // altura que sobra para o cartão abaixo dos pontinhos; o cartão mantém a altura natural e só encolhe se não couber
    const os = getComputedStyle(one), d = $('#cxDots'), ds = getComputedStyle(d);
    const A = one.clientHeight - parseFloat(os.paddingTop) - parseFloat(os.paddingBottom) - d.offsetHeight - parseFloat(ds.marginTop) - parseFloat(ds.marginBottom);
    const cs = getComputedStyle(card), pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + 2;
    const fixed = pad + [...card.children].filter(el => el.id !== 'cxFq' && !el.classList.contains('cxq') && el.offsetHeight).reduce((h, el) => h + el.offsetHeight + 10, 0);
    const wide = innerWidth >= 560, fq = k => wide ? Math.max(48 * k, (14 + 8 * k) * 1.25) : 96 * k + 16 * k + (14 + 8 * k);
    const fit = q => { const R = A - fixed - q; if (fq(1) <= R) return 1; let lo = .45, hi = 1; for (let i = 0; i < 12; i++){ const m = (lo + hi) / 2; if (fq(m) <= R) lo = m; else hi = m; } return lo; };
    // a pergunta é o que menos importa: some primeiro (com transição), e só então os ícones encolhem
    s = fit(28); if (s < 1){ noq = true; s = fit(0); }
    if (!wide && fq(s) > A - fixed){ row = true; s = Math.max(.45, Math.min(1, (A - fixed - 14) / 48)); }
  }
  s = Math.round(s * 100) / 100;
  if (card.style.getPropertyValue('--cs') !== String(s)) card.style.setProperty('--cs', s);
  card.classList.toggle('noq', noq); card.classList.toggle('row', row);
}
function cxOneMeta(){
  const d = $('#cxDots'); if (!d) return;
  d.querySelectorAll('button').forEach((x, i) => { x.classList.toggle('cur', i === MV.cxi); x.classList.toggle('f', !!MV.cxa[i].trim()); });
  modeEl.querySelectorAll('#cxMini button').forEach((x, i) => { x.classList.toggle('cur', i === MV.cxi); x.classList.toggle('e', !MV.cxa[i].trim()); x.querySelector('.t').textContent = MV.cxa[i].trim() || cxPairLbl(i); });
  const ck = $('#cxCk'); if (ck) ck.textContent = `par ${MV.cxi + 1} de 10 · ${MV.cxa.filter(x => x.trim()).length} preenchidas`;
}
function cxGo(i, dir){ MV.cxi = (i + 10) % 10; cxOneShow(dir); }
let cxAnsT = 0;
function cxSaveAns(){
  clearTimeout(cxAnsT); cxAnsT = 0; if (!G || G.mode !== 'con') return;
  act({t:'ans', a: MV.cxa});
  try{ localStorage.setItem('lousa.cxa', JSON.stringify({k: MV.cxk, a: MV.cxa})); }catch(_){}
}
addEventListener('pagehide', () => { if (cxAnsT) cxSaveAns(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && cxAnsT) cxSaveAns(); });
function cxInput(i, v){
  MV.cxa[i] = v; myStatus('typing', 3000);
  clearTimeout(cxAnsT); cxAnsT = setTimeout(cxSaveAns, 700);
  setTx($('#cxFill'), `${MV.cxa.filter(x => x.trim()).length}/10 conexões`);
  const p = modeEl.querySelector(`.cxpair[data-i="${i}"]`);
  if (p){ const was = p.classList.contains('done'), now = !!v.trim(); p.classList.toggle('done', now); if (now && !was) p.querySelector('.cxn').animate([{transform:'scale(.3)'}, {transform:'scale(1.3)'}, {transform:'none'}], {duration:320, easing:'cubic-bezier(.2,1.5,.4,1)'}); cxWarn(p, i, v); }
  else { cxWarn($('#cxCard'), i, v); cxOneMeta(); }
}

/* ---------- revelação: palco fixo em cima, lista embaixo, botões sempre no rodapé ---------- */
// pontos são o VALOR da resposta (1 ou 2), não uma soma: por isso "2 pts", nunca "+2"
const cxPts = g => g.bad ? (g.why === 'used' ? 'já usada' : 'sem pontos') : g.who.length > 1 ? '2 pts cada' : '1 pt';
function cxRvSync(){
  const c = G, stage = $('#cxStage'); if (!stage) return;
  const pk = c.round + '|' + c.pi;
  if (!MV.cxr || MV.cxr.pk !== pk){ MV.cxr = {pk, n:0, st:'', lastId:null, flown:true, sel:null, pick:null, foot:'', ord:'', list:{}}; }
  const R = MV.cxr, cur = c.cur;
  if (R.pick != null && !(NET.role === 'host')) R.pick = null;
  if (R.pick === 'join' && !(cur && cur.st === 'vote')) R.pick = null;
  let fly = null;
  if (!cur && R.n && !R.flown){ R.flown = true; fly = c.groups.find(g => g.who.includes(R.lastId)) || null; }
  cxListSync(fly ? fly.id : null);
  cxOrdPaint(); cxFootPaint(); cxTallyPaint();
  const n = c.groups.length; $('#cxCnt').textContent = n ? `${n} ${n === 1 ? 'resposta' : 'respostas'}` : '';
  const sg = $('#cxStg'); if (sg) sg.textContent = cur && cur.st === 'vote' ? 'votação' : c.pend ? 'par fechado' : 'revelação';
  if (cur){
    if (R.n !== cur.n){ R.n = cur.n; R.st = ''; R.flown = false; R.lastId = cur.id; R.sel = null; cxClearFx(); cxFront(cur); cxFlip(cxNow() - cur.at < 1200 + (TV.on ? 2400 : 0)); }
    if (R.st !== cur.st){ const fresh = cxNow() - cur.at < 1500 + (TV.on ? 2400 : 0); R.st = cur.st;
      if (cur.st === 'verdict') cxVerdict(cur, fresh);
      if (cur.st === 'match') cxMatch(cur, fresh); }
    return;
  }
  if (fly){ cxFly(fly); return; }
  if (!R.busy) cxBack(false);
}
function cxOrdPaint(){
  const c = G, cur = c.cur, ids = c.ord || [], ri = cur ? ids.indexOf(cur.id) : c.ri, box = $('#cxOrd'); if (!box) return;
  let s = 0, e = ids.length; if (ids.length > 8){ s = Math.max(0, Math.min(ri - 2, ids.length - 7)); e = s + 7; }
  const v = cur && cur.st === 'vote' ? cur : null, want = [];
  if (s) want.push({k:'@s', cls:'cxmore ok', t:String(s), ti:'já revelaram'});
  ids.slice(s, e).forEach((id, k) => { const i = s + k;
    want.push({k:id, id, cls:'cxo ' + [i < ri || (!cur && i < c.ri) ? 'done' : '', i === ri && !c.pend ? 'cur' : '', v ? (id === v.id ? 'va' : v.yes.includes(id) ? 'vy' : v.no.includes(id) ? 'vn' : 'vp') : ''].filter(Boolean).join(' ')}); });
  if (e < ids.length) want.push({k:'@e', cls:'cxmore', t:'+' + (ids.length - e), ti:'ainda vão revelar'});
  // atualiza no lugar (sem trocar o HTML): o anel desliza e só o selo do voto novo pula
  const old = new Map([...box.children].map(el => [el.dataset.k, el]));
  want.forEach((w, i) => { let el = old.get(w.k); old.delete(w.k);
    if (!el){ el = document.createElement('span'); el.dataset.k = w.k; if (w.id) el.innerHTML = avChip(w.id); if (w.ti) el.title = w.ti; }
    if (el.className !== w.cls) el.className = w.cls; if (w.t && el.textContent !== w.t) el.textContent = w.t;
    if (box.children[i] !== el) box.insertBefore(el, box.children[i] || null); });
  old.forEach(el => el.remove());
}
function cxTallyPaint(){
  const t = $('#cxTally'), cur = G.cur; if (!t) return;
  const v = cur && cur.st === 'vote' ? cur : null; t.classList.toggle('on', !!v); if (!v) return;
  if (!t.querySelector('.cxtb')) t.innerHTML = '<div class="cxtb"><i class="y"></i><i class="n"></i></div><span class="cxtt"></span>';
  const ids = gPlayers().map(p => p.id), N = ids.length, y = v.yes.filter(x => ids.includes(x)).length, no = v.no.filter(x => ids.includes(x)).length;
  const contest = G.cfg.vote === 'contest', need = Math.ceil(N / 2), D = contest ? need : Math.max(1, N - (ids.includes(v.id) ? 1 : 0));
  t.querySelector('.y').style.width = contest ? '0' : (y / D * 100).toFixed(1) + '%';
  t.querySelector('.n').style.width = (Math.min(1, no / D) * 100).toFixed(1) + '%';
  setHTML(t.querySelector('.cxtt'), contest ? `${ico('down', 2)} <b>${no}</b> de ${need} para anular` : `${ico('up', 2)} <b>${y}</b> · ${ico('down', 2)} <b>${no}</b> · ${N - y - no > 0 ? `faltam ${N - y - no}` : 'todos votaram'}`);
}
function cxFootPaint(){
  const c = G, cur = c.cur, host = NET.role === 'host', me = myId(), R = MV.cxr, f = $('#cxFoot'); if (!f) return;
  let h = '';
  const nm = id => id === me ? 'você' : esc(gName(id));
  if (R.pick) h = `<span class="mwait">${R.pick === 'join' ? 'Toque na resposta igual na lista' : 'Toque na resposta com que ela deve se juntar'}</span><button class="nbtn press" data-cx="pickoff">Cancelar</button>`;
  else if (cur && cur.st === 'vote'){
    const mine = cur.id === me, y = cur.yes.includes(me), n = cur.no.includes(me), jn = host && c.groups.some(g => !g.bad) ? `<button class="nbtn press cxjn" data-cx="join">Juntar</button>` : '';
    if (mine) h = `<span class="mwait cxdef">Sua resposta está em votação.<br><b>Defenda!</b></span>${jn}`;
    else if (c.cfg.vote === 'contest') h = `<i class="cxbar" style="animation-duration:${Math.max(0, (cur.dl || 0) - cxNow())}ms"></i><span class="mwait">Vale se a maioria<br>não contestar</span>${jn}<button class="cxvb no press ${n ? 'on' : ''}" data-cxv="-1">${ico('down', 2)} Contestar${n ? `<i class="cxvk">${ico('ok', 3)}</i>` : ''}</button>`;
    else h = `${jn}<button class="cxvb no press ${n ? 'on' : ''}" data-cxv="-1">${ico('down', 2)} Não vale${n ? `<i class="cxvk">${ico('ok', 3)}</i>` : ''}</button><button class="cxvb yes press ${y ? 'on' : ''}" data-cxv="1">${ico('up', 2)} Vale${y ? `<i class="cxvk">${ico('ok', 3)}</i>` : ''}</button>`;
  }
  else if (cur) h = `<span class="mwait">${cur.st === 'match' ? 'Match!' : cur.st === 'verdict' ? (cur.ok ? 'Vale!' : 'Não vale') : `${cur.id === me ? 'Sua resposta' : 'Resposta de ' + nm(cur.id)}…`}</span>`;
  else if (c.pend) h = host ? `<span class="mwait cxl">Toque numa resposta para corrigir</span><button class="nbtn pri press" data-cx="nextpair">${c.pi >= 9 ? 'Ver placar' : 'Próximo par'}</button>` : `<span class="mwait">O anfitrião confere e segue</span>`;
  else { const id = c.ord[c.ri];
    if (c.cfg.rev === 'auto') h = `<span class="mwait">Próxima: ${id === me ? 'a sua' : nm(id)}…</span>`;
    else if (id === me || host) h = `<span class="mwait cxl">${id === me ? 'Sua vez' : 'Vez de ' + nm(id)}<br>${c.ri + 1} de ${c.ord.length}</span><button class="nbtn pri press" data-cx="rev">${id === me ? 'Revelar a minha' : 'Revelar'}</button>`;
    else h = `<span class="mwait">Vez de ${nm(id)} revelar</span>`; }
  if (R.foot !== h){ R.foot = h; f.innerHTML = h; }
  // voto recém-dado: o botão salta, solta uma onda e faíscas da cor dele (o rodapé acabou de ser refeito)
  const fx = MV.cxvFx; if (fx && performance.now() - fx.at < 600){ MV.cxvFx = null; const b = f.querySelector(`[data-cxv="${fx.v}"].on`); if (b) cxVoteFx(b); }
}
/* escala dos efeitos: no Telão o palco do celular aparece ampliado (transform); as medidas dos efeitos voltam ao tamanho original */
let FXK = 1;
function rc(el){ const r = el.getBoundingClientRect(), k = FXK; return k === 1 ? r : {left: r.left / k, top: r.top / k, width: r.width / k, height: r.height / k, right: r.right / k, bottom: r.bottom / k}; }
const cxRoot = () => (TV.on && document.querySelector('.tvcxp')) || modeEl;
function cxVoteFx(b){
  b.animate([{transform:'scale(.94)'}, {transform:'scale(1.06)', offset:.45}, {transform:'none'}], {duration:420, easing:'cubic-bezier(.2,1.5,.4,1)'});
  const r = document.createElement('i'); r.className = 'cxvfx'; b.appendChild(r);
  r.animate([{opacity:.9, transform:'translate(-50%,-50%) scale(1)'}, {opacity:0, transform:'translate(-50%,-50%) scale(1.18,1.6)'}], {duration:520, easing:'cubic-bezier(.2,.7,.3,1)'}).onfinish = () => r.remove();
  for (let i = 0; i < 10; i++){ const p = document.createElement('i'); p.className = 'cxvp'; b.appendChild(p);
    const a = Math.PI * 2 * i / 10 + Math.random() * .3, dx = Math.cos(a) * (b.offsetWidth * .5 + 12 + Math.random() * 14), dy = Math.sin(a) * (b.offsetHeight * .5 + 10 + Math.random() * 12);
    p.animate([{opacity:1, transform:'translate(0,0) scale(1)'}, {opacity:0, transform:`translate(${dx}px,${dy}px) scale(.3)`}], {duration:520 + Math.random() * 200, easing:'cubic-bezier(.2,.7,.3,1)'}).onfinish = () => p.remove(); }
  cxSnd(() => tone({f: b.classList.contains('no') ? 330 : 660, type:'triangle', dur:.1, vol:.05}));
}
function cxListSync(hold){
  const c = G, host = NET.role === 'host', box = $('#cxList'), R = MV.cxr; if (!box) return;
  const gs = c.groups.slice().sort((a, b) => b.ts - a.ts), seen = {};
  gs.forEach((g, i) => {
    seen[g.id] = 1;
    const m = g.who.length > 1, gi = c.groups.indexOf(g), sel = host && R.sel === g.id && !c.cur;
    const sig = [g.who.join(), g.bad, g.why, g.t, sel, R.pick && R.pick !== 'join' && R.sel === g.id, R.pick].join('|');
    let el = box.querySelector(`[data-g="${g.id}"]`);
    if (!el){ el = document.createElement('div'); el.dataset.g = g.id; if (hold === g.id && !R.list[g.id]) el.classList.add('hold'); }
    if (el.dataset.s !== sig){
      const was = el.dataset.n ? +el.dataset.n : 0; el.dataset.s = sig; el.dataset.n = g.who.length;
      el.className = `cxg ${m ? 'm' : ''} ${g.bad ? 'no' : ''} ${g.who.includes(myId()) ? 'mine' : ''} ${sel ? 'sel' : ''} ${R.pick && R.sel === g.id ? 'src' : ''} ${el.classList.contains('hold') ? 'hold' : ''}`;
      el.innerHTML = `<i class="glow"></i>${m ? `<span class="mtag">${g.who.length > 2 ? 'MATCH ×' + g.who.length : 'MATCH!'}</span>` : ''}<span class="avs">${g.who.map(id => avChip(id)).join('')}</span>
        <div class="w"><small>${g.who.map(id => esc(gName(id))).join(', ')}</small><b>${esc(g.t)}</b></div><b class="pts">${cxPts(g)}</b>
        ${sel ? `<div class="cxctl"><button class="press ${g.bad ? 'bad' : 'ok'}" data-cx="set" data-gi="${gi}" data-bad="${g.bad ? 0 : 1}">${g.bad ? `${ico('no')} Não vale · tornar válida` : `${ico('ok')} Vale · anular`}</button>${c.groups.length > 1 ? `<button class="press" data-cx="merge" data-gi="${gi}">Juntar…</button>` : ''}</div>` : ''}`;
      if (was && g.who.length > was && hold !== g.id) cxBump(el, g.who.length);
    }
    if (box.children[i] !== el) box.insertBefore(el, box.children[i] || null);
  });
  [...box.children].forEach(el => { if (!seen[el.dataset.g]) el.remove(); });
  for (const k in R.list) if (!seen[k]) delete R.list[k];
  gs.forEach(g => { R.list[g.id] = 1; });
  if (!gs.length && !box.querySelector('.empty')) box.innerHTML = '<div class="empty">As respostas reveladas vêm para cá</div>';
  else if (gs.length){ const e = box.querySelector('.empty'); if (e) e.remove(); }
  box.classList.toggle('picking', !!R.pick);
}
/* a resposta igual entra no cartão: ele cresce, o selo MATCH pula e os pontos sobem */
function cxBump(el, n){
  el.animate([{transform:'scale(.92)'}, {transform:'scale(1.05)', offset:.6}, {transform:'none'}], {duration:520, easing:'cubic-bezier(.2,1.5,.4,1)'});
  const gl = el.querySelector('.glow'); if (gl) gl.animate([{opacity:0}, {opacity:1, offset:.3}, {opacity:.3}], {duration:1400, fill:'forwards'});
  const t = el.querySelector('.mtag'); if (t) t.animate([{transform:'scale(0) rotate(-20deg)'}, {transform:'scale(1.4) rotate(6deg)', offset:.6}, {transform:'none'}], {duration:440, delay:80, easing:'cubic-bezier(.2,1.5,.4,1)', fill:'both'});
  const p = el.querySelector('.pts'); if (p) p.animate([{transform:'scale(2)', opacity:0}, {transform:'none', opacity:1}], {duration:420, delay:200, easing:'cubic-bezier(.2,1.5,.4,1)', fill:'both'});
}
function cxBack(anim){
  const c = G, fc = $('#cxFc'), note = $('#cxNote'); if (!fc) return;
  if (c.pend){
    fc.style.visibility = 'hidden';
    const ok = c.groups.filter(g => !g.bad).length, m = c.groups.filter(g => !g.bad && g.who.length > 1).length;
    const h = `<b>Par fechado</b><p>${c.ord.length ? `${ok} ${ok === 1 ? 'resposta valendo' : 'respostas valendo'} · ${m} ${m === 1 ? 'match' : 'matches'}` : 'Ninguém respondeu este par.'}</p>`;
    if (note.hidden || note.innerHTML !== h){ note.innerHTML = h; note.hidden = false; note.animate([{opacity:0}, {opacity:1}], {duration:300}); }
    return;
  }
  note.hidden = true; fc.style.visibility = '';
  const id = c.ord[c.ri], me = id === myId(), k = 'b|' + id + '|' + c.ri;
  if (fc.dataset.k === k) return; fc.dataset.k = k;
  $('#cxBack').innerHTML = `${avChip(id)}<b>${me ? 'Sua vez' : 'Vez de ' + esc(gName(id))}</b><small>${me ? 'leia em voz alta e revele' : esc(gName(id)) + ' lê em voz alta…'}</small>`;
  $('#cxFront').innerHTML = ''; $('#cxFront').className = 'cxfront';
  fc.getAnimations().forEach(a => a.cancel()); fc.style.transform = '';
  if (anim) fc.animate([{transform:'translateX(110%) rotate(6deg)', opacity:0}, {transform:'none', opacity:1}], {duration:380, easing:'cubic-bezier(.2,1.1,.3,1)'});
}
function cxFront(cur){
  const fc = $('#cxFc'); $('#cxNote').hidden = true; fc.style.visibility = ''; fc.dataset.k = 'f|' + cur.n;
  if (!$('#cxBack').innerHTML.trim()) $('#cxBack').innerHTML = `${avChip(cur.id)}<b>${esc(gName(cur.id))}</b>`;
  const f = $('#cxFront'); f.className = 'cxfront';
  f.innerHTML = `<small>${avChip(cur.id)}${esc(gName(cur.id))}</small><b class="cxans"><span>${esc(cur.t)}</span><i class="cxstrike"></i></b><i class="cxsweep"></i>`;
  const len = cur.t.length; f.querySelector('.cxans').style.fontSize = len > 22 ? '22px' : len > 14 ? '27px' : '';
}
function cxFlip(anim){
  const fc = $('#cxFc'); fc.getAnimations().forEach(a => a.cancel());
  if (!anim){ fc.style.transform = 'rotateY(180deg)'; return; }
  fc.style.transform = 'rotateY(180deg)';
  fc.animate([{transform:'rotateY(0)'}, {transform:'rotateY(200deg) scale(1.06)', offset:.7}, {transform:'rotateY(180deg)'}], {duration:520, easing:'cubic-bezier(.3,.6,.3,1)'});
  cxSnd(() => { noise({f:2400, dur:.08, vol:.12}); tone({f:520, type:'triangle', dur:.12, vol:.05, delay:.3}); });
}
function cxClearFx(){ const fx = $('#cxFx'); if (fx) fx.innerHTML = ''; cxRoot().querySelectorAll('.cxstamp,.cxring,.cxcoin,.cxo .pip,.cxbig,.cxlink,.cxfan,.cxfw,.cxstage .cxmt,.cxstage .cxflash').forEach(e => e.remove()); modeEl.querySelectorAll('#cxOrd > span').forEach(e => { if (e.style.opacity) cxSetOp(e, ''); }); const fo = modeEl.querySelector('.cxfocus'); if (fo) fo.style.opacity = ''; }
/* veredito (mesma linguagem do Adedonha): o carimbo cai grande no meio da carta com uma onda,
   fica o tempo de ler e sai (sem ir para o canto: a carta já mostra o resultado). Vale: a carta pula, faíscas verdes e uma moeda voa até quem respondeu.
   Não vale: tremida, clarão vermelho, risco e o carimbo cai pesado levantando poeira. */
function cxVerdict(cur, fresh){
  const stage = $('#cxStage'), f = $('#cxFront'), fc = $('#cxFc'); if (!stage || !f || !fc) return;
  const ok = cur.ok, lbl = ok ? 'VALE!' : cur.why === 'used' ? 'JÁ USADA' : cur.why === 'rej' ? 'JÁ RECUSADA' : 'NÃO VALE';
  f.classList.add(ok ? 'ok' : 'bad');
  const sr = rc(stage), cr = rc(fc);
  const x = cr.left - sr.left + cr.width / 2, y = cr.top - sr.top + cr.height / 2;
  const s = document.createElement('div'); s.className = `cxstamp ${ok ? 'ok' : 'bad'}`; s.innerHTML = `<b>${lbl}</b>`;
  s.style.setProperty('--x', x + 'px'); s.style.setProperty('--y', y + 'px'); stage.appendChild(s);
  const T = (tx, ty, k) => `translate(-50%,-50%) translate(${tx}px,${ty}px) rotate(-9deg) scale(${k})`;
  if (!fresh){ s.remove(); return; }
  const d0 = ok ? 90 : 420;
  // os dois carimbos fazem o mesmo gesto: caem, ficam o tempo de ler e saem sem borrão.
  // Vale sai leve, levantando como um carimbo que sobe do papel; Não vale sai pesado, afundando na carta.
  const out = ok ? [{opacity:1, transform:T(0, 0, 1), offset:.66, easing:'cubic-bezier(.4,0,.6,1)'}, {opacity:.85, transform:T(0, -4, 1.04), offset:.78}, {opacity:0, transform:T(0, -10, 1.1)}]
                 : [{opacity:1, transform:T(0, 0, 1), offset:.68, easing:'cubic-bezier(.5,0,.7,1)'}, {opacity:.8, transform:T(0, 3, .97), offset:.8}, {opacity:0, transform:T(0, 6, .9)}];
  // (o ritmo vai em cada trecho: uma curva única no efeito todo encurtaria o tempo de leitura)
  s.animate([{opacity:0, transform:T(0, 0, 2.8), easing:'cubic-bezier(.5,0,.8,.5)'}, {opacity:1, transform:T(0, 0, .92), offset: ok ? .14 : .2, easing:'ease-out'}, {opacity:1, transform:T(0, 0, 1), offset: ok ? .22 : .28}, ...out],
    {duration: ok ? 1720 : 1520, delay:d0, fill:'both'}).onfinish = () => s.remove();
  const ring = document.createElement('i'); ring.className = `cxring ${ok ? 'ok' : 'bad'}`; f.appendChild(ring);
  ring.animate([{opacity:0, transform:'scale(.4)'}, {opacity:.75, offset:.05}, {opacity:0, transform:'scale(1.5)'}], {duration:620, delay:d0 + 330, easing:'ease-out', fill:'both'}).onfinish = () => ring.remove();
  if (ok){
    f.querySelector('.cxsweep').animate([{transform:'translateX(-120%) skewX(-18deg)', opacity:0}, {opacity:1, offset:.2}, {transform:'translateX(140%) skewX(-18deg)', opacity:0}], {duration:700, delay:d0 + 300, easing:'cubic-bezier(.3,.6,.3,1)'});
    stage.querySelector('.cxfocus').animate([{transform:'none'}, {transform:'scale(1.045)', offset:.4}, {transform:'none'}], {duration:480, delay:d0 + 320, easing:'cubic-bezier(.2,1.5,.4,1)'});
    // faíscas ficam dentro do palco (ele recorta), como tudo do veredito
    setTimeout(() => { if (s.isConnected) cxConfetti(stage, x, y, 18, 90, ['#3ddc84', '#a5f3c4', '#fff3d6', '#ffd27a']); }, d0 + 330);
    cxCoin(stage, x, y, cur.id, d0 + 760);
    cxSnd(() => { tone({f:784, type:'triangle', dur:.12, vol:.07, delay:.33}); tone({f:1175, type:'triangle', dur:.22, vol:.06, delay:.42}); noise({f:3000, dur:.12, vol:.06, delay:.33}); });
    if (navigator.vibrate) try{ navigator.vibrate([0, 330, 22]); }catch(_){}
  } else {
    stage.animate([{transform:'none'}, {transform:'translateX(-7px)'}, {transform:'translateX(6px)'}, {transform:'translateX(-4px)'}, {transform:'translateX(2px)'}, {transform:'none'}], {duration:380});
    const fl = document.createElement('i'); fl.className = 'cxred'; stage.appendChild(fl);
    fl.animate([{opacity:0}, {opacity:1, offset:.25}, {opacity:0}], {duration:700, easing:'ease-out'}).onfinish = () => fl.remove();
    f.querySelector('.cxstrike').animate([{transform:'scaleX(0)'}, {transform:'scaleX(1)'}], {duration:300, delay:180, easing:'cubic-bezier(.6,0,.3,1)', fill:'both'});
    f.querySelector('.cxans span').animate([{opacity:1, transform:'none'}, {opacity:.5, transform:'translateY(3px) rotate(-1.5deg)'}], {duration:420, delay:380, easing:'cubic-bezier(.5,0,.5,1.4)', fill:'both'});
    stage.animate([{transform:'none'}, {transform:'translateY(5px) scale(.985)'}, {transform:'none'}], {duration:280, delay:d0 + 360});
    setTimeout(() => { if (s.isConnected) cxDust(stage, s, 0); }, d0 + 340);
    const av = $(`#cxOrd [data-k="${cur.id}"]`); if (av) av.animate([{transform:'scale(1.18)'}, {transform:'scale(1.18) translateX(-3px) rotate(-8deg)'}, {transform:'scale(1.18) translateX(3px) rotate(6deg)'}, {transform:'scale(1.18)'}], {duration:360, delay:d0 + 420});
    cxSnd(() => { tone({f:150, f2:60, type:'sawtooth', dur:.32, vol:.09, delay:.75}); noise({f:300, ft:'lowpass', dur:.22, vol:.16, delay:.75}); tone({f:220, type:'square', dur:.12, vol:.04}); });
    if (navigator.vibrate) try{ navigator.vibrate([30, 720, 80]); }catch(_){}
  }
}
/* a moeda sai da carta num arco até o avatar de quem respondeu; o avatar pula e mostra o valor (1 pt) */
function cxCoin(stage, x, y, id, delay, txt){
  setTimeout(() => {
    const av = $(`#cxOrd [data-k="${id}"]`); if (!stage.isConnected || !av) return;
    const sr = rc(stage), ar = rc(av), tx = ar.left - sr.left + ar.width / 2, ty = ar.top - sr.top + ar.height / 2;
    const c = document.createElement('i'); c.className = 'cxcoin'; c.style.left = x + 'px'; c.style.top = y + 'px'; stage.appendChild(c);
    const mx = (tx - x) * .45, my = Math.min(ty - y, 0) - 40;
    c.animate([{transform:'translate(0,0) scale(.3)', opacity:0}, {transform:'translate(0,-14px) scale(1.15)', opacity:1, offset:.18}, {transform:`translate(${mx}px,${my}px) scale(1)`, offset:.55}, {transform:`translate(${tx - x}px,${ty - y}px) scale(.55)`, opacity:1}],
      {duration:620, easing:'cubic-bezier(.45,0,.55,1)', fill:'forwards'}).onfinish = () => {
      c.remove(); if (!av.isConnected) return; cxPip(av, txt || '1 pt');
      cxSnd(() => tone({f:1568, type:'sine', dur:.12, vol:.05}));
    };
  }, delay);
}
function cxDust(stage, s, delay){
  const sr = rc(stage), r = rc(s), x = r.left - sr.left + r.width / 2, y = r.top - sr.top + r.height / 2;
  for (let i = 0; i < 12; i++){ const d = document.createElement('i'); d.className = 'cxdust'; d.style.left = x + 'px'; d.style.top = y + 'px'; stage.appendChild(d);
    const a = Math.PI * 2 * i / 12 + Math.random() * .4, dist = 34 + Math.random() * 34;
    d.animate([{opacity:0, transform:'translate(-50%,-50%) scale(.4)'}, {opacity:.9, transform:`translate(calc(-50% + ${Math.cos(a) * dist * .5}px),calc(-50% + ${Math.sin(a) * dist * .5}px)) scale(1)`, offset:.3}, {opacity:0, transform:`translate(calc(-50% + ${Math.cos(a) * dist}px),calc(-50% + ${Math.sin(a) * dist}px)) scale(.6)`}], {duration:620, delay, easing:'ease-out', fill:'both'}).onfinish = () => d.remove(); }
}
/* MATCH (Encontro): quem deu a mesma resposta desce da fila, todos se espalham em volta da carta e correm
   para o meio; no choque, onda e clarão dourados, o título MATCH! letra a letra e o elo entre eles.
   Depois cada um volta para o seu lugar na fila levando a moeda (+2). Funciona com qualquer número:
   até 6 avatares no encontro (os demais só recebem a moeda), num arco de lado a lado da carta. Tocar pula. */
function cxMatch(cur, fresh){
  const g = G.groups[cur.gi], who = [...(g ? g.who : []), cur.id], n = who.length;
  const front = $('#cxFront'); front.classList.add('matched');
  if (!fresh) return;
  // a resposta passa a valer 2 pts: muda para quem chegou e para quem estava sozinho (1 pt vira 2 pts).
  // Quem já estava em match continua com os mesmos 2 pts: participa da união, mas não recebe moeda
  const gain = new Set(n === 2 ? who : [cur.id]);
  if (G.cfg.mfx === 'fan') return cxMatchFan(cur, who, gain);
  const stage = $('#cxStage'), fc = $('#cxFc'); if (!stage || !fc) return;
  const sr = rc(stage), cr = rc(fc), cx = cr.left - sr.left + cr.width / 2, cy = cr.top - sr.top + cr.height / 2;
  const big = n >= 3, shown = who.slice(-10), m = shown.length, z = m <= 3 ? 46 : m <= 4 ? 40 : m <= 6 ? 34 : m <= 8 ? 30 : 27, live = [];
  const add = el => { stage.appendChild(el); live.push(el); return el; };
  const T = (x, y, k = 1) => `translate(${x}px,${y}px) scale(${k})`;
  const rowAv = id => $(`#cxOrd [data-k="${id}"]`);
  // de onde cada um sai: o avatar na fila (ou o meio do topo, se estiver escondido no "+N")
  // (k: a escala que deixa o avatar grande do mesmo tamanho do da fila, para ele sair de lá sem pulo)
  const from = shown.map(id => { const a = rowAv(id); if (!a) return {x: cx, y: 24, k: .5}; const r = rc(a); return {x: r.left - sr.left + r.width / 2, y: r.top - sr.top + r.height / 2, k: Math.max(.3, Math.min(1, r.width / z))}; });
  // espalhados num arco de um lado a outro da carta; e o grupo final, colado no meio e um pouco acima
  const rx = Math.min(cr.width / 2 - z * .6, 70 + 22 * m);
  const ring = shown.map((_, i) => { const t = m === 1 ? .5 : i / (m - 1); return {x: cx - rx + t * 2 * rx, y: cy - 24 - Math.sin(Math.PI * t) * (m > 2 ? 16 : 0)}; });
  const gap = z * .64, clu = shown.map((_, i) => ({x: cx + (i - (m - 1) / 2) * gap, y: cy - 30}));
  const clones = shown.map((id, i) => { const e = add(document.createElement('div')); e.className = 'cxbig'; e.style.setProperty('--z', z + 'px'); e.style.zIndex = 6 + i; e.innerHTML = avChip(id); e.style.transform = T(from[i].x, from[i].y, from[i].k); return e; });
  // quem participa SAI da fila (o lugar fica vazio) e volta depois: não fica uma cópia no fundo
  const nat = shown.map(id => { const a = rowAv(id); return a ? +getComputedStyle(a).opacity : 1; });
  const dimRow = on => shown.forEach(id => { const a = rowAv(id); if (a) cxSetOp(a, on ? '0' : ''); });
  let fin = false;
  const finish = () => { if (fin) return; fin = true; modeEl.removeEventListener('pointerdown', skip); live.forEach(e => e.remove()); dimRow(false); focus.getAnimations().forEach(a => a.cancel()); };
  const skip = e => { if (e.target.closest('.mf')) return; finish(); };
  setTimeout(() => { if (!fin) modeEl.addEventListener('pointerdown', skip); }, 300);
  const later = (ms, f) => setTimeout(() => { if (!fin && stage.isConnected) f(); }, ms);
  dimRow(true);
  const focus = stage.querySelector('.cxfocus');
  // a carta some de verdade enquanto o título está na tela (texto sobre texto confunde) e só volta depois que ele saiu
  const fd = cxMatchMs(n) - 200, bk = cxMatchMs(n) - 1150, o = v => Math.min(.99, v / fd);
  focus.animate([{opacity:1, easing:'ease-out'}, {opacity:.04, offset:o(240)}, {opacity:.04, offset:o(bk + 260), easing:'ease-in-out'}, {opacity:1, offset:o(bk + 600)}, {opacity:1}], {duration: fd});
  // 1) descem e se espalham em volta da carta
  clones.forEach((e, i) => e.animate([{transform:T(from[i].x, from[i].y, from[i].k)}, {transform:T(from[i].x, from[i].y - 10, from[i].k * 1.25), offset:.25}, {transform:T(ring[i].x, ring[i].y)}], {duration:480, delay:i * 50, easing:'cubic-bezier(.3,1.2,.5,1)', fill:'both'}));
  cxSnd(() => shown.forEach((_, i) => tone({f:523 + i * 120, type:'triangle', dur:.12, vol:.04, delay:i * .05})));
  // 2) correm para o meio e se chocam
  const hit = 560 + m * 50 + 250;
  later(560 + m * 50, () => clones.forEach((e, i) => e.animate([{transform:T(ring[i].x, ring[i].y)}, {transform:T(cx + (clu[i].x - cx) * .55, clu[i].y, 1.12)}], {duration:250, easing:'cubic-bezier(.7,0,.9,.6)', fill:'both'})));
  later(hit, () => {
    clones.forEach((e, i) => e.animate([{transform:T(cx + (clu[i].x - cx) * .55, clu[i].y, 1.12)}, {transform:T(clu[i].x, clu[i].y)}], {duration:320, easing:'cubic-bezier(.2,1.5,.4,1)', fill:'both'}));
    const rg = document.createElement('i'); rg.className = 'cxring gold'; front.appendChild(rg); live.push(rg);
    rg.animate([{opacity:.9, transform:'scale(.15)'}, {opacity:0, transform:'scale(1.4)'}], {duration:640, easing:'cubic-bezier(.2,.7,.3,1)', fill:'both'});
    const fl = add(document.createElement('div')); fl.className = 'cxflash'; fl.style.setProperty('--sx', cx + 'px'); fl.style.setProperty('--sy', (cy - 30) + 'px');
    fl.animate([{opacity:0}, {opacity:1, offset:.15}, {opacity:0}], {duration: big ? 1000 : 750, easing:'ease-out', fill:'forwards'});
    stage.animate(big ? [{transform:'none'}, {transform:'translate(-6px,3px)'}, {transform:'translate(6px,-3px)'}, {transform:'translate(-3px,2px)'}, {transform:'none'}] : [{transform:'none'}, {transform:'translate(-3px,2px)'}, {transform:'translate(3px,-1px)'}, {transform:'none'}], {duration: big ? 380 : 280});
    const lk = add(document.createElement('div')); lk.className = 'cxlink'; lk.innerHTML = svg('<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>', 2.6);
    lk.style.left = cx + 'px'; lk.style.top = (cy - 30 + z * .42) + 'px';
    lk.animate([{opacity:0, transform:'scale(0) rotate(-90deg)'}, {opacity:1, transform:'scale(1.3)', offset:.6}, {opacity:1, transform:'none'}], {duration:420, delay:120, easing:'cubic-bezier(.2,1.5,.4,1)', fill:'both'});
    const st = add(document.createElement('div')); st.className = 'cxmt in'; st.style.setProperty('--sx', cx + 'px'); st.style.setProperty('--sy', (cy + 32) + 'px');
    st.innerHTML = cxTitle(n);
    st.querySelectorAll('.ttl i').forEach((l, i) => l.animate([{opacity:0, transform:`translateY(30px) scale(.2) rotate(${i % 2 ? 25 : -25}deg)`}, {opacity:1, transform:'translateY(-6px) scale(1.25)', offset:.6}, {opacity:1, transform:'none'}], {duration:380, delay:80 + i * 45, easing:'cubic-bezier(.2,1.5,.4,1)', fill:'both'}));
    const x = st.querySelector('.cxcap'); if (x) x.animate([{opacity:0, transform:'translateY(-6px)', letterSpacing:'.5em'}, {opacity:1, transform:'none', letterSpacing:'.16em'}], {duration:520, delay:480, easing:'cubic-bezier(.2,.8,.3,1)', fill:'both'});
    cxConfetti(stage, cx, cy - 30, big ? 40 : 26, big ? 170 : 130);
    cxSnd(() => { const b = [523, 659, 784, 1047, 1319, 1568]; for (let i = 0; i < Math.min(6, n + 2); i++) tone({f:b[i], type:'triangle', dur:.5, vol:.07, delay:i * .06}); tone({f:262, type:'sine', dur:.6, vol:.09}); noise({f:4000, dur:.4, vol:.1, delay:.05}); });
    if (navigator.vibrate) try{ navigator.vibrate(big ? [40, 50, 40, 50, 120] : [30, 40, 70]); }catch(_){}
  });
  // 3) cada um volta para a sua cadeira levando a moeda
  const back = cxMatchMs(n) - 1150;
  later(back, () => {
    // some a partir de onde cada um está (o anel do choque já sumiu: não pode reaparecer)
    live.forEach(e => { if (!e.classList.contains('cxbig')) e.animate([{opacity: getComputedStyle(e).opacity}, {opacity:0}], {duration:260, fill:'forwards'}); });
    clones.forEach((e, i) => { const t = from[i], q = clu[i];
      const cn = document.createElement('i'); cn.className = 'cxcoin'; if (gain.has(shown[i])) e.appendChild(cn); cn.animate([{transform:'scale(0)'}, {transform:'scale(1.2)', offset:.6}, {transform:'none'}], {duration:300, easing:'cubic-bezier(.2,1.5,.4,1)', fill:'both'});
      e.animate([{transform:T(q.x, q.y), opacity:1}, {transform:T((q.x + t.x) / 2, Math.min(q.y, t.y) - 26, .8), offset:.5, opacity:1}, {transform:T(t.x, t.y, t.k), opacity:nat[i]}], {duration:540, delay:i * 40, easing:'cubic-bezier(.45,0,.55,1)', fill:'forwards'}).onfinish = () => {
        // o avatar da fila reaparece na hora, sem transição, no mesmo lugar e opacidade do clone: a troca é invisível
        const a = rowAv(shown[i]); if (a) cxSetOp(a, ''); e.remove(); if (a) cxPip(a, gain.has(shown[i]) ? '2 pts' : ''); }; });
    who.filter(id => !shown.includes(id) && gain.has(id)).forEach((id, k) => cxCoin(stage, cx, cy, id, 120 + k * 80, '2 pts'));
    cxSnd(() => shown.filter(id => gain.has(id)).forEach((_, i) => tone({f:1568, type:'sine', dur:.1, vol:.04, delay:.5 + i * .04})));
  });
  later(cxMatchMs(n) - 150, finish);
}
/* MATCH (Leque de cartas): as cartas de quem já tinha dado a mesma resposta sobem da lista para trás da
   carta nova, o leque abre mostrando o dono de cada uma, tudo fica dourado com o título, e cada carta solta
   a moeda (+2) para o seu dono. Com 4 ou mais, a palavra vai para cima e as cartas mostram só quem escreveu.
   Até 6 cartas no leque (as demais só recebem a moeda). Tocar pula. */
function cxMatchFan(cur, who, gain){
  const stage = $('#cxStage'), focus = stage && stage.querySelector('.cxfocus'); if (!focus) return;
  const n = who.length, shown = who.slice(-8), m = shown.length, comp = m >= 4, live = [];
  const add = el => { stage.appendChild(el); live.push(el); return el; };
  const W = stage.clientWidth, H = stage.clientHeight, cw = comp ? 100 : 132;
  const ansOf = id => String(((G.ans || {})[id] || [])[G.pi] || '').trim() || cur.t;
  const fs = t => t.length > 18 ? 14 : t.length > 11 ? 16 : 19;
  const cards = shown.map((id, i) => { const e = add(document.createElement('div')); const t = ansOf(id);
    e.className = 'cxfan' + (comp ? ' c' : '') + (m >= 5 ? ' c5' : ''); e.style.zIndex = 6 + i;
    // nome sempre visível; encolhe quando é comprido (e mais ainda nas cartas apertadas do leque cheio)
    const nm = gName(id), L = [...nm].length, nf = m >= 5 ? (L > 8 ? 12 : L > 5 ? 13.5 : 15) : (L > 14 ? 10.5 : L > 10 ? 11.5 : 0);
    e.innerHTML = `<em class="p2">2 pts</em>${avChip(id)}<span${nf ? ` style="font-size:${nf}px"` : ''}>${esc(nm)}</span>${comp ? '' : `<b style="font-size:${fs(t)}px">${esc(t)}</b>`}`; return e; });
  let wd = null; if (comp){ wd = add(document.createElement('div')); wd.className = 'cxfw'; wd.textContent = cur.t; }
  const rowAv = id => $(`#cxOrd [data-k="${id}"]`);
  const sp = Math.min(12, 36 / Math.max(1, m - 1)), sc = m <= 2 ? .96 : m === 3 ? .86 : m === 4 ? .84 : m === 5 ? .78 : m === 6 ? .72 : .66;
  // com 5 ou mais, a largura da carta acompanha o passo do leque (só uma beirada de uma sob a outra)
  const step = m < 2 ? 0 : m >= 5 ? Math.min(104, (W - 76 - 10 * sc) / m) : Math.min(104, (W - 76 - cw * sc) / (m - 1));
  const cwN = Math.min(cw, step / sc + 10);
  // leque cheio: as cartas ficam mais estreitas, quase sem se cobrir, e o conteúdo continua centralizado como na carta normal
  if (m >= 5) cards.forEach((c, i) => {
    c.style.width = cwN.toFixed(1) + 'px'; c.style.marginLeft = (-cwN / 2).toFixed(1) + 'px';
    // só o primeiro nome, e a letra encolhe até caber na carta (sem passar de um mínimo legível)
    const sp = c.querySelector(':scope > span:not(.mav)'), fn = gName(shown[i]).trim().split(/\s+/)[0], L = [...fn].length;
    if (sp){ sp.textContent = fn; sp.style.fontSize = Math.max(9, Math.min(14, (cwN - 10) / (L * .64))).toFixed(1) + 'px'; } });
  // a escala gira em torno de um ponto bem abaixo da carta (para o leque): compensa a descida
  const dy = -(1 - sc) * (comp ? 88 * 1.6 : 112 * 1.4);
  const pos = i => ({x: (i - (m - 1) / 2) * step, r: (i - (m - 1) / 2) * sp, y: Math.abs(i - (m - 1) / 2) * 6 + dy});
  const T = (p, k) => `translate(${p.x}px,${p.y}px) rotate(${p.r}deg) scale(${k})`;
  const stack = i => `translate(0,6px) rotate(${(i - (m - 2) / 2) * 3}deg) scale(.9)`;
  let fin = false;
  const finish = () => { if (fin) return; fin = true; modeEl.removeEventListener('pointerdown', skip); live.forEach(e => e.remove()); focus.getAnimations().forEach(a => a.cancel()); focus.style.opacity = ''; focus.style.transform = ''; };
  const skip = e => { if (e.target.closest('.mf')) return; finish(); };
  setTimeout(() => { if (!fin) modeEl.addEventListener('pointerdown', skip); }, 300);
  const later = (ms, f) => setTimeout(() => { if (!fin && stage.isConnected) f(); }, ms);
  // a carta do palco se transforma na carta da frente do leque: uma encolhe e a outra nasce do tamanho dela
  cards.forEach((c, i) => { c.style.transform = i < m - 1 ? stack(i) : 'none'; if (i < m - 1) c.style.opacity = '0'; });
  const morph = (rev) => {
    const top = cards[m - 1], fr = rc(focus), tr = rc(top);
    const dx = (fr.left + fr.width / 2) - (tr.left + tr.width / 2), dy = (fr.top + fr.height / 2) - (tr.top + tr.height / 2), kx = fr.width / tr.width, ky = fr.height / tr.height;
    const big = `translate(${dx}px,${dy}px) scale(${kx},${ky})`, small = `translate(${-dx / kx}px,${-dy / ky}px) scale(${1 / kx},${1 / ky})`;
    const tk = [{transform:big, opacity:0}, {transform:`translate(${dx * .5}px,${dy * .5}px) scale(${(kx + 1) / 2},${(ky + 1) / 2})`, opacity:1, offset:.45}, {transform:'none', opacity:1}];
    const fk = [{transform:'none', opacity:1}, {opacity:0, offset:.55}, {transform:small, opacity:0}];
    const o = {duration:340, easing:'cubic-bezier(.5,0,.2,1)', fill:'forwards'};
    top.animate(rev ? tk.slice().reverse().map((k, j) => ({...k, offset: k.offset != null ? 1 - k.offset : undefined})) : tk, o);
    focus.animate(rev ? fk.slice().reverse().map(k => ({...k, offset: k.offset != null ? 1 - k.offset : undefined})) : fk, o);
    // o conteúdo da carta nova aparece só depois que a forma já é de carta (sem texto esticado)
    [...top.children].forEach(ch => ch.animate(rev ? [{opacity:1}, {opacity:0, offset:.3}, {opacity:0}] : [{opacity:0}, {opacity:0, offset:.55}, {opacity:1}], {duration:340, fill:'forwards'}));
  };
  morph(false);
  // 1) as anteriores sobem de baixo (vindas da lista) para trás da nova
  cards.slice(0, -1).forEach((c, i) => c.animate([{opacity:0, transform:`translate(0,${H}px) scale(.5)`}, {opacity:1, transform:stack(i)}], {duration:460, delay:200 + i * 70, easing:'cubic-bezier(.3,1.2,.5,1)', fill:'forwards'}));
  cxSnd(() => cards.forEach((_, i) => tone({f:440 + i * 110, type:'triangle', dur:.1, vol:.04, delay:.2 + i * .07})));
  // 2) o leque abre: cada carta mostra seu dono; tudo fica dourado
  const open = 660 + m * 70, gold = open + 380;
  later(open, () => cards.forEach((c, i) => { c.style.opacity = '1'; c.animate([{transform: i < m - 1 ? stack(i) : 'none'}, {transform:T(pos(i), sc)}], {duration:480, easing:'cubic-bezier(.3,1.35,.5,1)', fill:'forwards'}); }));
  later(gold, () => {
    if (wd) wd.animate([{opacity:0, transform:'translateX(-50%) scale(.6)'}, {opacity:1, transform:'translateX(-50%) scale(1.1)', offset:.6}, {opacity:1, transform:'translateX(-50%)'}], {duration:380, easing:'cubic-bezier(.2,1.5,.4,1)', fill:'forwards'});
    cards.forEach((c, i) => later(i * 90, () => { c.classList.add('gold'); c.querySelector('.mav').animate([{transform:'none'}, {transform:'scale(1.25)', offset:.5}, {transform:'none'}], {duration:360, easing:'cubic-bezier(.2,1.5,.4,1)'}); }));
    const fl = add(document.createElement('div')); fl.className = 'cxflash'; fl.style.setProperty('--sx', W / 2 + 'px'); fl.style.setProperty('--sy', H * .5 + 'px');
    fl.animate([{opacity:0}, {opacity:1, offset:.2}, {opacity:0}], {duration:900, fill:'forwards'});
    const st = add(document.createElement('div')); st.className = 'cxmt fan'; st.innerHTML = cxTitle(n);
    st.querySelectorAll('.ttl i').forEach((l, i) => l.animate([{opacity:0, transform:`translateY(24px) scale(.3) rotate(${i % 2 ? 20 : -20}deg)`}, {opacity:1, transform:'translateY(-5px) scale(1.2)', offset:.6}, {opacity:1, transform:'none'}], {duration:360, delay:i * 40, easing:'cubic-bezier(.2,1.5,.4,1)', fill:'both'}));
    const x = st.querySelector('.cxcap'); if (x) x.animate([{opacity:0, transform:'translateY(-6px)', letterSpacing:'.5em'}, {opacity:1, transform:'none', letterSpacing:'.16em'}], {duration:520, delay:480, easing:'cubic-bezier(.2,.8,.3,1)', fill:'both'});
    if (n >= 3) stage.animate([{transform:'none'}, {transform:'translate(-4px,2px)'}, {transform:'translate(4px,-2px)'}, {transform:'none'}], {duration:300});
    cxConfetti(stage, W / 2, H * .45, n >= 3 ? 36 : 26, n >= 3 ? 150 : 120);
    cxSnd(() => { const b = [523, 659, 784, 1047, 1319, 1568]; for (let i = 0; i < Math.min(6, n + 2); i++) tone({f:b[i], type:'triangle', dur:.5, vol:.07, delay:i * .06}); tone({f:262, type:'sine', dur:.6, vol:.09}); noise({f:4000, dur:.4, vol:.1, delay:.05}); });
    if (navigator.vibrate) try{ navigator.vibrate(n >= 3 ? [40, 50, 40, 50, 120] : [30, 40, 70]); }catch(_){}
  });
  // 3) cada carta solta a moeda para o seu dono, em sequência
  const coins = gold + 600, sr = () => rc(stage);
  // o selo é o valor da carta: quem já estava em match já tinha 2 pts (o selo aparece manso, junto com o dourado);
  // quem chegou agora (e quem estava sozinho, no match de 2) ganha o selo com salto e a moeda, em sequência
  cards.forEach((c, i) => { if (!gain.has(shown[i])) later(gold + i * 90, () => c.querySelector('.p2').animate([{opacity:0}, {opacity:1}], {duration:260, fill:'forwards'})); });
  shown.filter(id => gain.has(id)).forEach((id, k) => later(coins + k * 140, () => {
    const c = cards[shown.indexOf(id)], r = rc(c), s0 = sr();
    c.querySelector('.p2').animate([{opacity:0, transform:'scale(.4)'}, {opacity:1, transform:'scale(1.2)', offset:.6}, {opacity:1, transform:'none'}], {duration:320, easing:'cubic-bezier(.2,1.5,.4,1)', fill:'forwards'});
    cxCoin(stage, r.left - s0.left + r.width / 2, r.top - s0.top + 26, id, 0, '2 pts');
  }));
  who.filter(id => !shown.includes(id) && gain.has(id)).forEach((id, k) => later(coins + m * 140 + k * 80, () => cxCoin(stage, W / 2, H / 2, id, 0, '2 pts')));
  // 4) o leque se fecha num monte (título e palavra saem antes) e o monte volta a ser a carta do palco
  const end = coins + (m - 1) * 140 + 560;
  later(end, () => {
    live.forEach(e => { if (!e.classList.contains('cxfan')) e.animate([{opacity: getComputedStyle(e).opacity}, {opacity:0}], {duration:220, fill:'forwards'}); });
    cards.forEach((c, i) => { c.getAnimations().forEach(a => { if (a.effect && a.effect.target === c) a.cancel(); }); c.style.transform = 'none';
      c.animate([{transform:T(pos(i), sc)}, {transform: i < m - 1 ? stack(i) : 'none'}], {duration:300, easing:'cubic-bezier(.5,0,.3,1)', fill:'forwards'});
      if (i < m - 1) c.animate([{opacity:1}, {opacity:1, offset:.6}, {opacity:0}], {duration:300, fill:'forwards'}); c.classList.remove('gold'); });
  });
  later(end + 320, () => morph(true));
  later(end + 680, finish);
}
/* muda a opacidade de um avatar da fila sem a transição do CSS (senão ele "pisca" ao reaparecer) */
function cxSetOp(a, v){ a.style.transition = 'none'; a.style.opacity = v; void a.offsetWidth; a.style.transition = ''; }
/* avatar da fila pula e mostra o ganho */
function cxPip(av, txt){
  // salto de quem pontua: sobe macio e volta com uma molinha (curva por trecho; a curva única com mola arrancava 30% no 1º quadro).
  // Anima o círculo de dentro: o tamanho da fila (destaque de quem é a vez) segue na transição do próprio avatar, sem um cortar o outro
  (av.querySelector('.mav') || av).animate([{transform:'scale(1)', easing:'cubic-bezier(.3,.6,.4,1)'}, {transform:'scale(1.28)', offset:.36, easing:'cubic-bezier(.3,1.35,.5,1)'}, {transform:'scale(1)'}], {duration:560});
  if (!txt) return;
  // "2 pts": o número grande e a unidade pequena (cabe entre dois avatares vizinhos)
  const p = document.createElement('b'), mt = /^(\d+) (pts?)$/.exec(txt); p.className = 'pip'; if (mt) p.innerHTML = `${mt[1]}<small>${mt[2]}</small>`; else p.textContent = txt; av.appendChild(p);
  if (txt === '2 pts') p.classList.add('m');
  // nasce no meio do avatar e sobe pouco: a fila fica no alto do palco, e o que passa da borda é cortado
  p.animate([{opacity:0, transform:'translate(-50%,-50%) translateY(4px) scale(.5)'}, {opacity:1, transform:'translate(-50%,-50%) translateY(-6px) scale(1.15)', offset:.25}, {opacity:1, transform:'translate(-50%,-50%) translateY(-9px) scale(1)', offset:.7}, {opacity:0, transform:'translate(-50%,-50%) translateY(-11px) scale(.95)'}], {duration:1100, easing:'ease-out', fill:'forwards'}).onfinish = () => p.remove();
}
function cxConfetti(fx, x, y, n, spread, cols){
  cols = cols || ['#ffad2a', '#fff3d6', '#ff6b9a', '#4cc3ff', '#4ade80', '#a78bfa'];
  for (let i = 0; i < n; i++){ const c = document.createElement('i'); c.className = 'cxcf'; c.style.left = x + 'px'; c.style.top = y + 'px'; c.style.background = cols[i % cols.length]; fx.appendChild(c);
    const ang = Math.random() * Math.PI * 2, d = 60 + Math.random() * spread;
    c.animate([{transform:'translate(-50%,-50%) scale(.4)', opacity:1}, {transform:`translate(calc(-50% + ${Math.cos(ang) * d}px),calc(-50% + ${Math.sin(ang) * d - 30}px)) rotate(${Math.random() * 720}deg)`, opacity:1, offset:.7}, {transform:`translate(calc(-50% + ${Math.cos(ang) * d * 1.1}px),calc(-50% + ${Math.sin(ang) * d + 50}px)) rotate(${Math.random() * 900}deg) scale(.8)`, opacity:0}], {duration:1100 + Math.random() * 500, easing:'cubic-bezier(.1,.8,.3,1)'}).onfinish = () => c.remove(); }
}
/* depois do veredito, a carta do palco encolhe e voa até o cartão da lista (só transform) */
function cxFly(g){
  const R = MV.cxr, fc = $('#cxFc'), el = $(`#cxList [data-g="${g.id}"]`); if (!fc || !el){ cxBack(true); return; }
  R.busy = true; cxClearFx();
  const mr = rc(cxRoot()), a = rc(fc), b = rc(el);
  const fl = document.createElement('div'); fl.className = 'cxfly' + (g.bad ? ' no' : '');
  fl.style.cssText = `left:${a.left - mr.left}px;top:${a.top - mr.top}px;width:${a.width}px;height:${a.height}px`;
  fl.textContent = (($('#cxFront .cxans span') || {}).textContent) || g.t;
  cxRoot().appendChild(fl); fc.style.visibility = 'hidden';
  const sc = Math.min(b.width / a.width, b.height / a.height), dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
  const done = () => { fl.remove(); R.busy = false; if (el.classList.contains('hold')){ el.classList.remove('hold'); el.animate([{opacity:0, transform:'scale(.96)'}, {opacity:1, transform:'none'}], {duration:220}); } else if (g.who.length > 1) cxBump(el, g.who.length); if (G && G.mode === 'con' && G.phase === 'reveal' && !G.cur) cxBack(true); };
  const an = fl.animate([{transform:'none', opacity:1}, {transform:`translate(${dx}px,${dy}px) scale(${sc})`, opacity:.2}], {duration:420, easing:'cubic-bezier(.5,0,.3,1)', fill:'forwards'});
  an.onfinish = done; setTimeout(() => { if (fl.isConnected) done(); }, 900);
  $('#cxList').scrollTop = 0;
}

/* ---------- toques e digitação ---------- */
function cxClick(e){
  const t = e.target.closest('[data-cx],[data-cxv],[data-cxseg] button,[data-cxs],[data-cxt],[data-cxj],[data-cxadj],.cxg'); if (!t || t.disabled) return false;
  const d = t.dataset, host = NET.role === 'host', R = MV.cxr || {};
  if (t.classList.contains('cxg')){
    if (!host || G.phase !== 'reveal') return true;
    const gi = G.groups.findIndex(g => String(g.id) === d.g); if (gi < 0) return true;
    if (R.pick === 'join'){ R.pick = null; act({t:'join', gi}); return true; }
    if (R.pick === 'merge'){ const from = G.groups.findIndex(g => g.id === R.sel); R.pick = null; R.sel = null; if (from >= 0 && from !== gi) act({t:'merge', from, to: gi}); else cxRvSync(); return true; }
    if (G.cur) return true;
    R.sel = R.sel === G.groups[gi].id ? null : G.groups[gi].id; cxRvSync(); return true;
  }
  const seg = t.closest('[data-cxseg]'); if (seg && d.v){ act({t:'cfg', k: seg.dataset.cxseg, v: d.v}); return true; }
  if (d.cxs){ const k = d.cxs, dir = +d.d; act({t:'cfg', k, v: k === 'rounds' ? Math.max(1, Math.min(20, G.cfg.rounds + dir)) : Math.max(0, Math.min(900, G.cfg.time + dir * 30))}); return true; }
  if (d.cxt != null){ act({t:'cfg', k:'time', v: +d.cxt}); return true; }
  if (d.cxj != null){ const j = +d.cxj; if (j !== MV.cxi) cxGo(j, j > MV.cxi ? 1 : -1); return true; }
  if (d.cxv){ if (navigator.vibrate) try{ navigator.vibrate(12); }catch(_){} MV.cxvFx = {v: d.cxv, at: performance.now()}; act({t:'vote', v: +d.cxv}); return true; }
  if (d.cxadj){ act({t:'adj', id: d.cxadj, d: +d.d}); return true; }
  const k = d.cx; if (!k) return false;
  if (k === 'help'){ S.g.cxHelp = !S.g.cxHelp; save(); renderMode(); return true; }
  if (k === 'cb'){ S.g.cxcb = !S.g.cxcb; save(); modeEl.classList.toggle('cb', !!S.g.cxcb); t.classList.toggle('on', !!S.g.cxcb); return true; }
  if (k === 'prev'){ cxGo(MV.cxi - 1, -1); return true; }
  if (k === 'next'){ cxGo(MV.cxi + 1, 1); return true; }
  if (k === 'done'){ const v = !(G.done || []).includes(myId()); clearTimeout(cxAnsT); act({t:'ans', a: MV.cxa, d: v ? 1 : 0}); if (v){ const a = document.activeElement; if (a && modeEl.contains(a) && a.blur) a.blur(); } return true; }
  if (k === 'end'){ const a = document.activeElement; if (a && a.blur) a.blur(); act({t:'end'}); return true; }
  if (k === 'join' || k === 'merge'){ R.pick = k; cxRvSync(); return true; }
  if (k === 'pickoff'){ R.pick = null; R.sel = null; cxRvSync(); return true; }
  if (k === 'adjt'){ MV.cxadj = !MV.cxadj; renderMode(); return true; }
  if (k === 'set'){ R.sel = null; act({t:'set', gi: +d.gi, bad: d.bad === '1'}); return true; }
  const map = {start:{t:'start'}, rollall:{t:'roll'}, rr:{t:'roll', k: +d.k}, go:{t:'go'}, rev:{t:'rev'}, nextpair:{t:'next'}, nextround:{t:'nextround'}, finish:{t:'finish'}, again:{t:'again'}};
  if (map[k]){ act(map[k]); return true; }
  return false;
}
/* campos em lista (Adedonha, Conexões): o próximo campo é trazido à vista ANTES de receber o foco.
   Assim o iPhone não precisa rolar nada sozinho; quando ele e o app rolavam ao mesmo tempo, a tela pulava e o teclado engasgava. */
function fieldInView(i, box){
  const mb = i.closest('.mb'), a = i.closest(box) || i; if (!mb) return;
  const r = a.getBoundingClientRect(), m = mb.getBoundingClientRect();
  if (r.bottom > m.bottom - 8) mb.scrollTop += r.bottom - m.bottom + 12; else if (r.top < m.top + 8) mb.scrollTop -= m.top - r.top + 12;
}
function focusField(nx, box){ fieldInView(nx, box); try{ nx.focus({preventScroll:true}); }catch(_){ nx.focus(); } }
// toque direto num campo ou setas do teclado do iPhone: confere de novo quando o teclado terminou de subir
function fieldSettle(i, box){ setTimeout(() => { if (document.activeElement === i) fieldInView(i, box); }, 380); }
// trocar de par no "um por vez" (setas, bolinhas, grade) não tira o foco do campo: o teclado continua aberto
modeEl.addEventListener('mousedown', e => { if (G && G.mode === 'con' && e.target.closest('.cxnb,#cxDots button,#cxMini button') && document.activeElement && document.activeElement.id === 'cxIn') e.preventDefault(); });
modeEl.addEventListener('input', e => {
  const i = e.target.closest('[data-cxa]'); if (!i || !G || G.mode !== 'con') return;
  cxInput(i.dataset.cxa === 'one' ? MV.cxi : +i.dataset.cxa, i.value);
});
modeEl.addEventListener('keydown', e => {
  const i = e.target.closest('[data-cxa]'); if (!i || e.key !== 'Enter' || !G || G.mode !== 'con') return;
  e.preventDefault();
  if (i.dataset.cxa === 'one'){ if (MV.cxi < 9) cxGo(MV.cxi + 1, 1); else i.blur(); return; }
  const nx = modeEl.querySelector(`[data-cxa="${+i.dataset.cxa + 1}"]`); if (nx) focusField(nx, '.cxpair'); else i.blur();
});
modeEl.addEventListener('focusin', e => {
  const i = e.target.closest('[data-cxa]'); if (!i || i.dataset.cxa === 'one') return;
  // rola só a lista (não a página), depois que o teclado assentou
  fieldSettle(i, '.cxpair');
});
/* anfitrião: se algo travou (recarregou a página, timer perdido), o jogo segue sozinho */
let cxWatchIv = 0;
function cxWatch(){
  if (cxWatchIv || NET.role !== 'host') return;
  cxWatchIv = setInterval(() => {
    if (!G || G.mode !== 'con' || NET.role !== 'host'){ clearInterval(cxWatchIv); cxWatchIv = 0; return; }
    const c = G, cur = c.cur, el = cur ? Date.now() - cur.at : 0;
    if (c.phase === 'collect' && Date.now() - (c.ct || 0) > 5000){ c.ct = Date.now(); }
    if (c.phase !== 'reveal') return;
    if (cur && cur.st === 'flip' && el > 2600) cxAfterFlip();
    else if (cur && cur.st === 'verdict' && el > 4200) cxCommit();
    else if (cur && cur.st === 'match' && el > 5200) cxCommit();
    else if (cur && cur.st === 'vote' && c.cfg.vote === 'contest' && cur.dl && Date.now() > cur.dl + 1500) cxDecide(true);
    else if (cur && cur.st === 'vote') cxVoteCheck();
    else if (!cur && !c.pend && c.cfg.rev === 'auto' && Date.now() - (c.lt || 0) > 4000){ c.lt = Date.now(); cxAutoRev(); }
  }, 1500);
}
/* jogadores de mentira (laboratório) */
const CX_BOT = ['Tubarão','Sol','Pizza','Gato','Fogo','Cachorro','Bola','Chocolate','Avião','Rei','Lua','Chave','Mar','Coroa','Música','Futebol','Dragão','Faca','Pão','Água','Vulcão','Pirata'];
function cxBotThink(b, g){
  const ga = a => botSend(b, {k:'ga', a});
  if (g.phase === 'write'){
    b.cx = cxClean();
    for (let i = 0; i < 10; i++) botLater(b, brnd(1500, Math.max(6000, (g.cfg.time || 60) * 550)), () => { if (Math.random() < .92) b.cx[i] = CX_BOT[(i * 2 + (Math.random() * 3 | 0)) % CX_BOT.length]; ga({t:'ans', a: b.cx.slice()}); });
    botLater(b, brnd(8000, 15000), () => { if (G && G.phase === 'write') ga({t:'ans', a: b.cx.slice(), d:1}); });
    return;
  }
  if (g.phase === 'collect'){ ga({t:'ans', a: (b.cx || cxClean()).slice()}); return; }
  if (g.phase === 'reveal'){
    const cur = g.cur;
    if (cur && cur.st === 'vote' && cur.id !== b.card.id) botLater(b, brnd(700, 2800), () => { if (!G || !G.cur || G.cur.n !== cur.n || G.cur.st !== 'vote') return;
      if (G.cfg.vote === 'contest'){ if (Math.random() < .15) ga({t:'vote', v:-1}); } else ga({t:'vote', v: Math.random() < .86 ? 1 : -1}); });
    if (!cur && !g.pend && g.cfg.rev === 'tap' && g.ord[g.ri] === b.card.id) botLater(b, brnd(900, 2200), () => ga({t:'rev'}));
  }
}

/* ---------- desenho das telas ---------- */
/* ideias de categoria: o anfitrião vê algumas e adiciona com um toque (vão para a votação) */
function catIdeas(){
  const have = new Set(G.cats.map(c => normT(c.name)));
  const pool = CAT_BANK.filter(n => !have.has(normT(n)));
  (MV.ideaSeed || (MV.ideaSeed = Math.floor(Math.random() * 1000)));
  const out = []; for (let i = 0; i < pool.length && out.length < 6; i++) out.push(pool[(MV.ideaSeed + i * 7) % pool.length]);
  return [...new Set(out)];
}
const stepper = (k, v, txt) => `<div class="mstep"><button class="sbtn press" data-mcfg="${k}" data-d="-1">−</button><b>${txt != null ? txt : v}</b><button class="sbtn press" data-mcfg="${k}" data-d="1">+</button></div>`;
function roundFlash(n){
  const el = document.createElement('div'); el.className = 'rflash'; el.innerHTML = `<span>Rodada</span><b>${n}</b>`;
  document.body.appendChild(el); setTimeout(() => el.remove(), 1700); sfx('show');
}
function renderMode(){
  if (TV.on){ tvSoon(); return; }
  if (MV.labOn || $('#labBar')) setTimeout(labBar, 0);
  // fase nova do jogo sempre abre a tela do jogo, mesmo que ela tenha sido minimizada antes
  const ph = G ? G.mode + G.phase + G.round : ''; if (ph !== MV.ph){ MV.ph = ph; modeMin = false; }
  if (G && G.mode === 'fluxo' && G.phase === 'write' && MV.flashed !== G.round){ const first = MV.flashed == null && G.round > 1 && false; MV.flashed = G.round; if (!presenting) roundFlash(G.round); }
  updateRoomUI();
  rsTimerSync();
  rsBoardSync();
  ssPlaySync();
  if (NET.role === 'host' && G && G.mode === 'senha'){ ssLoadDeck(); if (G.phase === 'play' && !ssWT) ssWatch(); }
  if (!G || G.mode !== 'stop' || (G.phase !== 'stopping' && G.phase !== 'collect')) stopFxHide();
  if (!G || G.mode !== 'stop' || G.phase !== 'draw') drawFxStop();
  // alguém saiu no meio da votação: se os que ficaram já votaram, segue
  if (NET.role === 'host' && G && G.mode === 'stop' && G.phase === 'review' && G.seq){ voteMaybeAdvance(); voteWatch(); }
  voteArm();
  if (NET.role === 'host' && G && G.mode === 'rabisco') rsWatch();
  if (NET.role === 'host' && G && G.mode === 'con'){ cxWatch(); if (G.cur && G.cur.st === 'vote') cxVoteCheck(); }
  if (!G || G.mode !== 'con'){ modeEl.classList.remove('cxm', 'cb', 'cxhelp'); cxClearLater(); }
  const show = modeOpen();
  if (modeEl.hidden !== !show && typeof refitVV === 'function') refitVV();
  modeEl.hidden = !show; if (!show) modeEl.dataset.placed = '';
  // ao abrir uma tela de jogo, os balões que estavam no alto da lousa vão embora (cobriam o título e as abas);
  // o que eles diziam continua no histórico da sala
  if (show && !document.body.classList.contains('inmode')) balRows().forEach(r => { if (!r._demo) balRetire(r, true); });
  document.body.classList.toggle('inmode', show);
  // a lousa por trás da tela do modo não é desenhada (só depois que a tela terminou de entrar)
  clearTimeout(coverT); if (!show) document.body.classList.remove('covered'); else if (!document.body.classList.contains('covered')) coverT = setTimeout(() => { if (modeOpen()) document.body.classList.add('covered'); }, 450);
  pill.hidden = !G || show || presenting || !!win || (NET.role && NET.myReady) || rsDrawing() || ssPlayOn();
  document.body.classList.toggle('haspill', !pill.hidden);
  if (G && !show && !presenting){
    pill.innerHTML = G.mode === 'fluxo' && G.phase === 'write'
      ? (NET.phase === 'revealed' && NET.role === 'host' ? `${svg(FISH, 1.8)}<span>Recolhendo respostas…</span>` : `${svg(FISH, 1.8)}<span>${fluxoStep()}</span><b>placar</b>`)
      : `<span>${MODE_NM[G.mode] || 'Jogo'}</span><b>voltar</b>`;
  }
  if (!show) return;
  // a posição da tela do modo só é medida quando ela aparece (medir a cada atualização forçava o navegador a recalcular tudo, no meio das animações)
  if (modeEl.dataset.placed !== '1'){ modeEl.dataset.placed = '1'; modeEl.style.top = Math.max(0, $('.top').getBoundingClientRect().bottom) + 'px'; vvLast = ''; fitVV(); }
  const key = [G.mode, G.mode === 'con' && G.phase === 'collect' ? 'write' : G.phase, G.round, G.letter, G.ci, G.pi, G.si, G.step, G.ri, G.mode === 'rabisco' && G.done && G.done[myId()] ? 'd' : '', G.mode === 'rabisco' && G.phase === 'deal' && G.deal && G.deal[myId()] ? 'k' + G.deal[myId()].ok + G.deal[myId()].roll : ''].join('|');
  // Conexões, revelação: se só mudou quem revela (G.ri), a tela é a mesma. Refazer trocava os avatares da fila
  // e eles saltavam do fim do match para o estado novo sem transição; assim a fila se atualiza no lugar
  if (G.mode === 'con' && G.phase === 'reveal' && modeEl.firstElementChild && MV.key && MV.key !== key && MV.kRi != null){
    const a = String(MV.key).split('|'), b = key.split('|');
    if (a.length === b.length && a.every((x, i) => x === b[i] || (x === String(MV.kRi) && b[i] === String(G.ri)))){ MV.key = key; MV.kRi = G.ri; afterMode(); return; }
  }
  MV.kRi = G.ri;
  // Conexões: rolagem, escrita e revelação não são refeitas a cada atualização (só sincronizadas); refazer fecharia o teclado e cortaria as animações
  if (G.mode === 'con' && MV.key === key && cxLive() && modeEl.firstElementChild){ afterMode(); return; }
  if (G.mode === 'con' && MV.key !== key) cxClearLater();
  if (G.mode === 'stop' && G.phase === 'play' && MV.key === key){ stopPlayStatus(); return; }
  if (G.mode === 'rabisco' && MV.key === key && rsLive()){ rsStatus(); afterMode(); return; }
  if (G.mode === 'senha' && MV.key === key && ssLive()){ afterMode(); return; }
  // STOP: a tela da rodada fica como está (só os campos travam); refazer a tela agora engasgaria a animação do STOP
  const pk = String(MV.key || '').split('|');
  if (G.mode === 'stop' && (G.phase === 'stopping' || G.phase === 'collect') && pk[0] === 'stop' && (pk[1] === 'play' || pk[1] === 'stopping') && pk[2] === String(G.round) && modeEl.querySelector('[data-ans]')){
    MV.key = key; stopPlayStatus(); return; }
  const html = G.mode === 'stop' ? stopHTML() : G.mode === 'con' ? conHTML() : G.mode === 'rabisco' ? rsHTML() : G.mode === 'senha' ? ssHTML() : fluxoHTML();
  // nada mudou na tela: não refaz (refazer trocava os botões no meio do toque e o toque se perdia)
  if (MV.key === key && html === MV.lastHtml){ afterMode(); return; }
  // dedo encostado na tela do modo: espera soltar para refazer
  if (MV.key === key && modePtr){ modePend = true; return; }
  MV.lastHtml = html;
  // cartão ou pódio animando: se continua o mesmo, só o que está em volta é trocado (a animação não reinicia nem engasga)
  const oldSig = MV.key === key && modeEl.querySelector('[data-sig]');
  if (oldSig){
    const tpl = document.createElement('div'); tpl.innerHTML = html;
    const nSig = tpl.querySelector('[data-sig]');
    if (nSig && nSig.dataset.sig === oldSig.dataset.sig){
      const regs = [...tpl.querySelectorAll('[data-r]')];
      if (regs.every(n => modeEl.querySelector(`[data-r="${n.dataset.r}"]`))){
        regs.forEach(n => modeEl.querySelector(`[data-r="${n.dataset.r}"]`).replaceWith(n));
        afterMode(); return;
      }
    }
  }
  const sc = modeEl.querySelector('.mb') ? modeEl.querySelector('.mb').scrollTop : 0;
  // quem está digitando (ex.: sugerindo categoria) não perde o texto quando outro jogador vota
  const fe = document.activeElement, keep = fe && modeEl.contains(fe) && fe.id ? {id: fe.id, v: fe.value, a: fe.selectionStart, b: fe.selectionEnd} : null;
  modeEl.classList.toggle('same', MV.key === key);
  // mesma tela com dados novos (voto, sugestão, alguém pronto): só o que mudou é trocado. Refazer tudo fazia a tela piscar
  if (MV.key === key && modeEl.firstElementChild){ if (G.mode === 'rabisco') rsGhostPrep(html); morph(modeEl, html); afterMode(); return; }
  modeEl.innerHTML = html;
  if (keep){ const ni = document.getElementById(keep.id); if (ni){ ni.value = keep.v; try{ ni.focus({preventScroll:true}); ni.setSelectionRange(keep.a, keep.b); }catch(_){} } }
  const mb = modeEl.querySelector('.mb'); if (mb && MV.key === key) mb.scrollTop = sc;
  if (MV.key !== key) modeEl.classList.remove('min');
  MV.key = key;
  afterMode();
}
/* atualiza um pedaço da tela para ficar igual ao HTML novo mexendo só no que mudou (nós, textos e atributos) */
function morph(dst, html){ const t = document.createElement('div'); t.innerHTML = html; morphKids(dst, t); }
const mkey = n => n.nodeType === 1 ? (n.id || n.getAttribute('data-k') || n.getAttribute('data-r') || n.getAttribute('data-sig') || '') : '';
function morphKids(a, b){
  const an = [...a.childNodes], bn = [...b.childNodes];
  bn.forEach((y, i) => {
    const x = an[i];
    if (!x){ a.appendChild(y); return; }
    if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName || mkey(x) !== mkey(y)){ a.replaceChild(y, x); return; }
    if (x.nodeType !== 1){ if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; return; }
    // seletores com indicador deslizante: a classe .ind e as medidas (style) são do app, não do HTML; preserva
    const live = !!x._seg;
    for (const at of [...x.attributes]) if (!y.hasAttribute(at.name) && !(live && at.name === 'style')) x.removeAttribute(at.name);
    for (const at of [...y.attributes]){ const v = live && at.name === 'class' ? at.value + ' ind' : at.value; if (x.getAttribute(at.name) !== v) x.setAttribute(at.name, v); }
    if (x.tagName === 'INPUT' || x.tagName === 'TEXTAREA'){ if (x !== document.activeElement && x.tagName === 'TEXTAREA' && x.value !== y.value) x.value = y.value; return; }
    if (x.tagName === 'CANVAS' || x.hasAttribute('data-rsmini')) return;
    morphKids(x, y);
  });
  for (let i = bn.length; i < an.length; i++) an[i].remove();
}
/* rodapé: quem já terminou. Até 3 rostos e a conta ("5 de 8"); tocar mostra os nomes */
function fullHTML(ids, one, many){
  if (!ids.length) return '';
  const tot = gPlayers().filter(r => r.id !== myId()).length || ids.length;
  return `<span class="mfav">${ids.slice(0, 3).map(id => avChip(id)).join('')}</span><small><b>${ids.length}${tot > ids.length ? ` de ${tot}` : ''}</b> ${ids.length === 1 ? one : many}</small>`;
}
modeEl.addEventListener('click', e => {
  const f = e.target.closest('.mfull'); if (!f || !f.dataset.k) return;
  const ids = f.dataset.k.split(',').filter(Boolean); if (!ids.length) return;
  const n = ids.map(id => gName(id)), last = n.pop();
  toast(`${n.length ? n.join(', ') + ' e ' + last : last} ${ids.length > 1 ? 'já terminaram' : 'já terminou'}`);
});
function mHead(title, sub){
  return `<div class="mh"><div class="mt"><b>${title}</b>${sub ? `<span>${sub}</span>` : ''}</div>
    <button class="icon-btn press" data-m="min" aria-label="Minimizar">${svg('<path d="M6 9l6 6 6-6"/>', 2)}</button></div>`;
}
/* cartão de votação da Adedonha (o mesmo no celular e no Telão): devolve o HTML e o que o resto da tela precisa */
function stVtCard(it, ci, res){
  const host = NET.role === 'host', N = G.final.length;
  const rows = res[ci] || [], r = rows.find(x => x.id === it.id) || {t:'', dup:[], near:[], st:'ok', bad:[], ok:[]};
  const ck = voteCanon(ci, it.id), k = ck || (it.id + '|' + ci), m = (G.marks || {})[k] || {ok:[], bad:[]};
  const memo = !ck && voteMemo(ci, it.id), excl = voteExcl(ci, it.id);
  const grp = ck ? [it.id] : voteGroup(ci, it.id);
  const done = !!(ck || memo || G.vtOver === G.si || (G.vdone || {})[k]), verdict = r.st === 'ok' ? 'ok' : 'no';
  // quem chegou (ou voltou) com o cartão já decidido vê o resultado assentado: selo no canto, palavra legível
  const rk = G.round + '|' + k; (MV.undone || (MV.undone = {})); if (!done) MV.undone[rk] = 1;
  // há quanto tempo o anfitrião decidiu (relógio dele): quem volta no meio da animação a vê do ponto certo
  const vt = (G.vdone || {})[k], hostNow = Date.now() + (NET.role === 'guest' && NET.offOk ? NET.off : 0), since = vt > 1 ? Math.max(0, hostNow - vt) : -1;
  const settled = done && !ck && !memo && !MV.undone[rk] && (since < 0 || since > 4400);
  const inCat = G.seq.filter(x => x.ci === ci && !x.recap && !voteCanon(x.ci, x.id)), pos = Math.max(1, inCat.indexOf(it) + 1);
  const sub = `letra ${G.letter} · ${ck ? 'resposta igual' : `resposta ${pos}/${inCat.length}`} · categoria ${ci + 1}/${N}`;
  // carimbo e animação de pontos, conforme o resultado
  const kind = !done ? '' : verdict === 'no' ? 'no' : r.zero ? 'zero' : r.bon ? 'gold' : grp.length > 1 && G.cfg.rep < G.cfg.uniq ? 'split' : 'ok';
  const stampT = {no:'Anulada', zero:'Já usada', gold:'Criativa!', split:'Vale!', ok: grp.length > 1 ? 'Vale para todos' : 'Vale!'}[kind];
  const corner = kind === 'zero' || kind === 'gold' || kind === 'split' || settled, vk = `${(G.book && G.book.g) || 0}|${G.round}|${k}|${kind}`;
  (MV.vAt || (MV.vAt = {})); if (kind && !MV.vAt[vk]) MV.vAt[vk] = performance.now() - (since > 0 ? Math.min(since, 9000) : 0);
  const el = kind ? performance.now() - MV.vAt[vk] : 0, still = settled || el > (kind === 'gold' ? 5600 : 4400);
  const allSame = grp.length > 1 && grp.length === (G.porder || []).length;
  // valor "de face": o que aparece antes do veredito é o mesmo número de onde a animação do veredito parte
  // (repetida: 10 que depois divide; já usada: 10 que depois zera; anulada: o valor que desce a 0)
  const pk = r.zero ? 'zero' : r.bon ? 'gold' : grp.length > 1 && G.cfg.rep < G.cfg.uniq ? 'split' : 'ok';
  const face = pk === 'split' ? G.cfg.uniq : r.base;
  const ptsTo = kind === 'no' ? 0 : r.auto, ptsFrom = kind && kind !== 'ok' ? face : ptsTo;
  // muita gente: até 7 numa linha, depois duas linhas iguais; o "+5" fica embaixo de cada avatar
  const per = grp.length <= 7 ? grp.length : Math.ceil(grp.length / 2), gap = Math.max(45, Math.min(170, 700 / grp.length));
  const head = grp.length > 1
    ? `<div class="vgrp"><span class="vstack ${kind === 'split' ? 'sp' : ''} ${kind === 'split' && (still || el > 1600) ? 'spread' : ''}" style="--per:${per}">${grp.map((id, i) => kind === 'split' ? `<span class="vsa ${i % per === 0 ? 'rs' : ''}" data-i="${i}" data-at="${Math.round(1950 + i * gap)}">${avChip(id)}${still || el > 2450 + i * gap ? `<b class="vbadge">+${ptsTo}</b>` : ''}</span>` : avChip(id)).join('')}</span><span class="vsame">${allSame ? 'Todo mundo escreveu igual' : `${grp.length} respostas iguais`}</span></div>`
    : `<div class="vwho">${avChip(it.id)}<span>${esc(gName(it.id))}</span></div>`;
  const line = ck ? `igual a ${esc(gName(ck.split('|')[0]))} · já ${verdict === 'ok' ? 'validada' : 'anulada'}`
    : grp.length > 1 ? `${grp.map(id => id === myId() ? 'você' : esc(gName(id))).join(', ')}` : r.dup.length ? `igual a ${r.dup.map(id => esc(gName(id))).join(', ')}` : 'única';
  // bônus: a moeda (com o valor do bônus) sai do carimbo, cai no número e ele rola até o total
  const reel = Array.from({length: Math.max(1, ptsTo - ptsFrom + 1)}, (_, i) => `<b>${ptsFrom + i}</b>`).join('');
  const pts = kind === 'gold'
    ? `<div class="vpts vgp"><i class="vhalo"></i><span class="vhit"><span class="vreel"><span class="vstrip" style="--k:${ptsTo - ptsFrom}">${reel}</span></span>pts</span>${[[-58,-6],[62,-18],[6,34]].map(([x, y], i) => `<i class="vgl" style="--x:${x}px;--y:${y}px;--d:${(3.35 + i * .16).toFixed(2)}s"></i>`).join('')}<span class="vcap">+${r.bon}</span></div>`
    : `<div class="vpts ${kind === 'zero' ? 'zp' : ''} ${pk === 'zero' ? 'pz' : pk !== 'ok' ? 'pb' : ''}"><span class="vcnt ${kind === 'zero' ? 'down' : kind === 'split' ? 'down split' : kind === 'no' && ptsFrom ? 'down no' : ''}" data-from="${ptsFrom}" data-to="${ptsTo}" data-el="${Math.round(el)}" data-gap="${gap}">${!kind ? face : still ? ptsTo : ptsFrom}</span>pts</div>${grp.length > 1 && kind !== 'no' ? `<div class="vpc">para cada um</div>` : ''}`;
  const coin = kind === 'gold' ? `<i class="vemit"></i><span class="vcoin2"><span class="vspin"><span class="vface">${r.bon}</span></span></span>` : '';
  const sparks = kind === 'gold' ? '<i class="vsweep"></i>' : '';
  const card = `<div data-vk="${esc(vk)}" data-sig="${esc(vk + '|' + done + '|' + (done ? 0 : (r.near || []).length) + '|' + grp.length + '|' + (r.t || ''))}" class="vtcard ${settled ? 'settled' : ''} ${!stopFx.hidden ? 'late' : ''} ${grp.length > 4 ? 'vg' : ''} ${kind ? 'v-' + kind : ''} ${kind && !still ? 'live' : ''} ${kind && still ? 'still' : ''}" style="--el:-${Math.round(el)}ms">${sparks}
          <div class="vin">${head}
            <div class="vans">${esc(r.t)}</div>
            <div class="vdup">${line}</div>
            ${kind === 'gold' && r.before ? `<div class="vmem g">${svg('<path d="M12 3l2.4 5 5.6.8-4 3.9.9 5.5L12 15.6 7.1 18.2l.9-5.5-4-3.9 5.6-.8z"/>', 2.2)}Resposta nova · antes ${it.id === myId() ? 'você deu' : 'deu'} “${esc(r.before)}”</div>` : ''}
            ${kind === 'zero' && r.prev ? `<div class="vmem">${svg('<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5"/>', 2.2)}${it.id === myId() ? 'Você usou' : esc(gName(it.id)) + ' usou'} ${prevLabel(r.prev)}</div>` : ''}
            ${pts}
            ${!done && (r.near || []).length ? `<div class="vnear">${r.near.map(o => `<button class="lk near press" data-link="${pairKey(ci, it.id, o)}" data-eq="1">Juntar com “${esc((rows.find(x => x.id === o) || {}).t || '')}” (${esc(gName(o))})</button>`).join('')}</div>` : ''}
          </div>
          ${coin}${kind ? `<i class="vdust ${kind}"></i><div class="vst ${kind} ${corner ? 'corner' : ''} ${grp.length > 1 && kind === 'ok' ? 'small' : ''}"><b>${stampT}</b></div>` : ''}
        </div>`;
  return {rows, r, ck, k, m, memo, excl, grp, done, sub, verdict, kind, vk, card};
}
function stopHTML(){
  const host = NET.role === 'host', n = gPlayers().length;
  if (G.phase === 'setup'){
    const inc = stopCats().map(c => c.id), out = lettersOut();
    // convidado: começa pelo resumo do jogo; categorias e letras continuam a um toque (lá ele vota)
    if (!host && MV.lgSeen !== MV.ph){ MV.lgSeen = MV.ph; MV.tab = 'sum'; }
    if (host && MV.tab === 'sum') MV.tab = 'cats';
    if (!host && MV.tab === 'rules') MV.tab = 'sum';
    const tabs = `<div class="seg mtabs">${(host ? [['cats','Categorias'],['letters','Letras'],['rules','Regras']] : [['sum','Resumo'],['cats','Categorias'],['letters','Letras']]).map(([k, l]) => `<button data-mtab="${k}" ${pressed(MV.tab === k)}>${l}</button>`).join('')}</div>`;
    let body = '';
    if (MV.tab === 'cats'){
      const shown = stopCats().map(c => c.id), rank = G.cfg.vote === 'rank';
      const yesI = '<path d="M5 12.5l4.5 4.5L19 7.5"/>', noI = '<path d="M6 6l12 12M18 6 6 18"/>';
      body = `
      ${host ? `<div class="cideas">${catIdeas().map(n => `<button class="press" data-idea="${esc(n)}" aria-label="Adicionar ${esc(n)}">+ ${esc(n)}</button>`).join('')}<button class="press cmore" data-m="ideas">Outras ideias ›</button></div>` : ''}
      <form class="madd" data-m="catform"><input class="txt-in" id="catIn" maxlength="40" placeholder="Sugerir categoria" autocomplete="off" enterkeyhint="send"><button class="nbtn pri press" type="submit">Sugerir</button></form>
      ${host ? `<div style="margin-top:12px">${seg('mvote', [['yn','Sim ou Não'],['rank','Mais votadas']], rank ? 'rank' : 'yn')}</div>` : ''}
      ${(() => { const st = G.cats.map(c => { const stt = catState(c), inn = shown.includes(c.id); return c.st === 'in' ? 'in' : c.st === 'out' ? 'out' : stt === 'in' ? (inn ? 'in' : 'fila') : 'out'; });
        const nIn = st.filter(x => x === 'in').length, nF = st.filter(x => x === 'fila').length, nO = st.filter(x => x === 'out').length;
        const auto = G.cats.filter(c => c.st === 'auto'), voted = auto.filter(c => c.yes.includes(myId()) || c.no.includes(myId())).length;
        return `<div class="cstat"><span class="c-in"><b>${nIn}</b> entram</span>${nF ? `<span class="c-fila"><b>${nF}</b> na fila</span>` : ''}<span class="c-out"><b>${nO}</b> fora</span><span class="c-me">você votou em ${voted} de ${auto.length}</span></div>`; })()}
      <div class="f-sub" style="margin:8px 2px 10px">${rank ? `Marque as que você quer. Entram as ${G.cfg.ncat || 6} mais marcadas.` : `Vote ${ico('ok')} ou ${ico('no')} em cada uma. Entram as que tiverem mais ${ico('ok')} que ${ico('no')}${G.cfg.ncat ? ` (até ${G.cfg.ncat})` : ''}.`}${host ? ' Toque no nome para fixar, vetar ou apagar.' : ''}</div>
      <div class="cats">${G.cats.map(c => { const stt = catState(c), inn = shown.includes(c.id), y = c.yes.includes(myId()), no = c.no.includes(myId());
        const tag = c.st === 'in' ? 'fixada' : c.st === 'out' ? 'vetada' : stt === 'in' ? (inn ? 'entra' : 'na fila') : 'fora';
        const sc = c.st === 'in' ? 'in' : c.st === 'out' ? 'vet' : stt === 'in' ? (inn ? 'in' : 'fila') : 'out', need = c.st === 'auto' && !y && !no;
        return `<div class="cat s-${sc} ${inn ? 'in' : ''} ${need ? 'need' : ''}" data-catrow="${c.id}">
          <button class="cname press" ${host ? `data-catmenu="${c.id}"` : 'tabindex="-1"'}><span class="cn">${esc(c.name)}</span><span class="ctag ${tag.replace(' ', '')}">${tag}</span>${c.by.length ? `<span class="by">${c.by.map(id => avChip(id)).join('')}</span>` : ''}</button>
          <span class="yn ${c.st !== 'auto' ? 'kept' : ''}"><button class="vy press ${y ? 'on' : ''}" data-cv="${c.id}" data-v="1">${svg(yesI, 2.4)}${c.yes.length}</button>${rank ? '' : `<button class="vn press ${no ? 'on' : ''}" data-cv="${c.id}" data-v="-1">${svg(noI, 2.4)}${c.no.length}</button>`}</span>
          ${MV.catEdit === c.id ? `<span class="cact"><button class="nbtn press ${c.st === 'in' ? 'on' : ''}" data-cst="${c.id}" data-v="in">Fixar</button><button class="nbtn press ${c.st === 'auto' ? 'on' : ''}" data-cst="${c.id}" data-v="auto">Votação</button><button class="nbtn press ${c.st === 'out' ? 'on' : ''}" data-cst="${c.id}" data-v="out">Vetar</button><button class="nbtn press" data-cdel="${c.id}">Apagar</button></span>` : ''}</div>`; }).join('')}</div>`;
    }
    if (MV.tab === 'sum'){
      const auto = G.cats.filter(c => c.st === 'auto'), voted = auto.filter(c => c.yes.includes(myId()) || c.no.includes(myId())).length, lv = Object.values(G.lv || {}).filter(v => v.includes(myId())).length;
      body = loungeHTML('stop', `<div class="lg-cta"><button class="press" data-mtab="cats"><span class="lg-ic">${svg(LG_I.vote, 2)}</span><span><b>Vote nas categorias</b><small>${auto.length ? `você votou em ${voted} de ${auto.length}` : 'sugira uma categoria'}</small></span><i>›</i></button>
        <button class="press" data-mtab="letters"><span class="lg-ic">${svg(LG_I.letter, 1.9)}</span><span><b>Tire letras difíceis</b><small>${lv ? `você votou para tirar ${lv}` : 'vote nas que não quer'}</small></span><i>›</i></button></div>`);
    }
    if (MV.tab === 'letters') body = `
      <div class="f-sub" style="margin-top:0">${host ? 'Você decide: toque para tirar ou devolver. Os números mostram quantos querem tirar a letra.' : `Toque para votar e tirar uma letra. Sai com ${Math.floor(n / 2) + 1} ${Math.floor(n / 2) + 1 === 1 ? 'voto' : 'votos'}; o anfitrião decide no fim.`}</div>
      <div class="lets">${LETTERS.map(L => { const v = (G.lv[L] || []).length, o = out.includes(L), mine = (G.lv[L] || []).includes(myId()), forced = (G.lf || {})[L] || (G.out.includes(L) ? 'out' : '');
        return `<button class="let press ${o ? 'out' : ''} ${mine ? 'mine' : ''} ${forced ? 'forced' : ''}" data-let="${L}">${L}${v ? `<i>${v}</i>` : ''}</button>`; }).join('')}</div>
      <div class="lkey"><span><b class="k1"></b>no sorteio</span><span><b class="k2"></b>fora do sorteio</span><span><b class="k3"></b>seu voto para tirar</span><span><b class="k4"></b>decidida pelo anfitrião</span></div>
      <div class="f-sub">${26 - out.length} letras no sorteio.</div>`;
    if (MV.tab === 'rules'){
      const pm = (G.cfg.review || 'cat') === 'player';
      body = `
      <div class="mgt">Partida</div><div class="mgroup">
        <div class="mrow"><span>Limite de categorias</span>${host ? stepper('ncat', G.cfg.ncat, G.cfg.ncat || 'sem') : `<b>${G.cfg.ncat || 'sem limite'}</b>`}</div>
        <div class="mrow"><span>Trocas de letra por partida</span>${host ? stepper('swapMax', G.cfg.swapMax, G.cfg.swapMax || '∞') : `<b>${G.cfg.swapMax || 'ilimitadas'}</b>`}</div>
        <div class="mrow col"><span>Sorteio da letra</span>${host ? seg('mdraw', DRAW_ST, G.cfg.draw || 'flip') : `<b>${(DRAW_ST.find(x => x[0] === (G.cfg.draw || 'flip')) || DRAW_ST[0])[1].toLowerCase()}</b>`}</div>
        <div class="mdesc">${DRAW_TX[G.cfg.draw || 'flip']}</div>
        <div class="mrow col"><span>Tempo da rodada</span>${host ? seg('mtimed', [['0','Sem limite'],['1','Com limite']], G.cfg.time ? '1' : '0') : `<b>${G.cfg.time ? fmtT(G.cfg.time * 1000) : 'sem limite'}</b>`}</div>
        ${host && G.cfg.time ? `<div class="mrow"><span>Duração</span>${stepper('time', G.cfg.time, fmtT(G.cfg.time * 1000))}</div>` : ''}
        <div class="mdesc">${G.cfg.time ? 'Quando o tempo acaba, a rodada para para todos.' : 'A rodada só termina quando alguém preencher tudo e gritar STOP (ou o anfitrião encerrar).'}</div>
        ${host ? `<button class="mlink press" data-m="tlook"><span>Som e visual do tempo</span><span>›</span></button>` : ''}
      </div>
      <div class="mgt">Pontos</div><div class="mgroup">
        <div class="mrow"><span>Resposta única</span>${host ? stepper('uniq', G.cfg.uniq, G.cfg.uniq + ' pts') : `<b>${G.cfg.uniq} pts</b>`}</div>
        <div class="mrow"><span>Resposta repetida</span>${host ? stepper('rep', G.cfg.rep, G.cfg.rep + ' pts') : `<b>${G.cfg.rep} pts</b>`}</div>
        <div class="mdesc">Em branco, com a letra errada ou anulada vale 0. Quem preencher tudo pode gritar STOP, e o tempo acaba para todos.</div>
      </div>
      <div class="mgt">Palavras repetidas na sessão</div><div class="mgroup">
        ${[['normal','Normal','Repetir uma resposta já dada em outra rodada vale normal.'],['zero','Repetiu, zerou','Resposta que você já deu antes na mesma categoria vale 0.'],['bonus','Bônus de criatividade',`Com uma letra que já saiu, resposta diferente da anterior ganha +${G.cfg.bonus || 3}.`]].map(([v, l, d]) => `<button class="mradio press ${(G.cfg.rule || 'normal') === v ? 'on' : ''}" ${host ? `data-mrule="${v}"` : 'disabled'}><i></i><span><b>${l}</b><small>${d}</small></span></button>`).join('')}
        ${G.cfg.rule === 'bonus' ? `<div class="mrow"><span>Bônus</span>${host ? stepper('bonus', G.cfg.bonus || 3, '+' + (G.cfg.bonus || 3)) : `<b>+${G.cfg.bonus || 3}</b>`}</div>` : ''}
      </div>
      <div class="mgt">Correção</div><div class="mgroup">
        <div class="mrow col"><span>Como corrigir</span>${host ? seg('mreview', [['cat','Lista por categoria'],['player','Uma por vez']], G.cfg.review || 'cat') : `<b>${pm ? 'uma resposta por vez' : 'lista por categoria'}</b>`}</div>
        <div class="mdesc">${pm ? 'Como na mesa: em cada categoria, um jogador por vez mostra o que escreveu e todos votam Vale ou Não vale. Quando todos votam, segue sozinho.' : 'Todas as respostas da categoria aparecem juntas; quem discordar contesta.'}</div>
        ${pm ? `<div class="mrow col"><span>Ordem dos jogadores</span>${host ? seg('morder', [['rand','Sorteio'],['alpha','A a Z'],['most','+ pontos'],['least','− pontos']], G.cfg.order || 'rand') : `<b>${{rand:'sorteio', alpha:'alfabética', most:'mais pontos primeiro', least:'menos pontos primeiro'}[G.cfg.order || 'rand']}</b>`}</div>` : ''}
        <div class="mrow col"><span>Empate na votação</span>${host ? seg('mtiev', [['ok','Vale'],['no','Anula'],['host','Anfitrião']], G.cfg.tieV || 'ok') : `<b>${{ok:'a resposta vale', no:'a resposta é anulada', host:'o voto do anfitrião decide'}[G.cfg.tieV || 'ok']}</b>`}</div>
        <div class="mdesc">${{ok:'No empate, a resposta vale.', no:'No empate, a resposta é anulada.', host:'No empate, o voto do anfitrião decide.'}[G.cfg.tieV || 'ok']}</div>
        ${pm ? `<div class="mrow col"><span>Tempo para votar</span>${host ? seg('mvt', [['0','Sem limite'],['1','Com limite']], G.cfg.vtime ? '1' : '0') : `<b>${G.cfg.vtime ? G.cfg.vtime + ' s por resposta' : 'sem limite'}</b>`}</div>
        ${host && G.cfg.vtime ? `<div class="mrow"><span>Por resposta</span>${stepper('vtime', G.cfg.vtime, G.cfg.vtime + ' s')}</div>` : ''}
        ${G.cfg.vtime ? '<div class="mdesc">Quando o tempo acaba, contam os votos dados e segue.</div>' : ''}` : ''}
        <div class="mrow"><span>Lembrar votos da sessão</span>${host ? tg('data-mtg="mem"', G.cfg.mem !== false) : `<b>${G.cfg.mem !== false ? 'sim' : 'não'}</b>`}</div>
        <div class="mdesc">Resposta já votada em outra rodada, na mesma categoria, não é votada de novo. Grafias que o anfitrião juntou também contam; as separadas, não.</div>
      </div>
      <div class="mfoot">Categorias, letras e regras ficam salvas para a próxima partida.</div>
      ${host ? '<div class="nv-row" style="margin-top:12px"><button class="nbtn press" data-m="reset">Voltar ao padrão</button></div>' : ''}`;
    }
    return `${mHead('Adedonha', 'preparação')}<div class="mb">${tabs}${body}</div>
      <div class="mf">${host ? `<button class="nbtn press" data-m="end">Sair do modo</button><button class="nbtn pri press" data-m="start">Sortear letra</button>` : `<span class="mwait">Combinem tudo; o anfitrião começa</span>`}</div>`;
  }
  if (G.phase === 'draw'){
    const sw = G.swap.length, need = half(n), mine = G.swap.includes(myId());
    return `${mHead('Adedonha', `rodada ${G.round + 1}`)}<div class="mb mcenter">
      <div class="mlab dlab">A letra é</div><div class="dstage" data-sig="draw|${G.letter}|${G.spin}"><div class="bigletter">${G.letter}</div></div>
      <ol class="mcats dlate">${G.final.map((c, k) => `<li style="--k:${k}"><i>${k + 1}</i>${esc(c)}</li>`).join('')}</ol>
      <div class="dlate dsw" data-r="dsw">${G.cfg.swapMax && G.swapped >= G.cfg.swapMax ? `<div class="f-sub">Sem trocas restantes nesta partida.</div>` : `<button class="nbtn press ${mine ? 'on' : ''}" data-m="swap">${mine ? 'Pediu troca' : 'Letra difícil? Pedir troca'} · ${sw}/${need}</button>`}
      ${G.swapped ? `<div class="f-sub">Letra trocada ${G.swapped} ${G.swapped === 1 ? 'vez' : 'vezes'}${G.cfg.swapMax ? ` de ${G.cfg.swapMax}` : ''}.</div>` : ''}</div></div>
      <div class="mf">${host ? `<button class="nbtn press" data-m="redraw">Sortear de novo</button><button class="nbtn pri press" data-m="go">Valendo!</button>` : `<span class="mwait">Quando o anfitrião der o “valendo”, o tempo começa</span>`}</div>`;
  }
  if (G.phase === 'play' || G.phase === 'stopping' || G.phase === 'collect'){
    const lock = G.phase !== 'play' && G.phase !== 'stopping';
    if (MV.ansKey !== G.round + G.letter){ MV.ans = Object.assign({}, (G.ans && G.ans[myId()]) || {}); MV.ansKey = G.round + G.letter;
      // voltou depois de recarregar: o que estava digitado e ainda não tinha chegado ao anfitrião vem do aparelho
      let bk = null; try{ bk = JSON.parse(localStorage.getItem('lousa.ans') || 'null'); }catch(_){}
      if (bk && bk.k === G.round + G.letter + (NET.code || '') && bk.a && G.phase === 'play'){ let more = false;
        for (const i in bk.a) if (String(bk.a[i] || '').trim() && !String(MV.ans[i] || '').trim()){ MV.ans[i] = bk.a[i]; more = true; }
        if (more) setTimeout(() => act({t:'ans', a: MV.ans}), 0); } }
    return `${mHead(`Letra <span class="hl">${G.letter}</span>`, `rodada ${G.round} · <i id="mTime">${TM.run ? fmtT(tmLeft()) : G.cfg.time ? '' : 'sem tempo'}</i>${TM.run || TM.paused ? `<i class="mbar" id="mBar"><b style="transform:scaleX(${(Math.max(0, (TM.run ? tmLeft() : TM.left)) / (TM.dur || 1)).toFixed(4)})"></b></i>` : ''}`)}<div class="mb">
      ${G.final.map((c, i) => `<label class="ans"><span>${esc(c)}</span><input class="txt-in" data-ans="${i}" maxlength="40" value="${esc(MV.ans[i] || '')}" placeholder="${G.letter}…" autocomplete="off" autocapitalize="sentences" spellcheck="false" enterkeyhint="next" ${lock ? 'disabled' : ''}></label>`).join('')}</div>
      <div class="mf mfs"><span class="mfill"><span id="mFill"></span><span class="mfull" id="mFull"></span></span>${host && !G.cfg.time && G.phase === 'play' ? '<button class="nbtn press" data-m="hstop">Encerrar</button>' : ''}<button class="stopbtn press" data-m="stop" id="stopBtn" disabled>STOP!</button></div>
`;
  }
  if (G.phase === 'review'){
    const {res} = stopScores(), byP = (G.cfg.review || 'cat') === 'player';
    const linkI = '<path d="M9 15l6-6M10.5 6.5l1.6-1.6a4 4 0 0 1 5.7 5.7l-1.6 1.6M13.5 17.5l-1.6 1.6a4 4 0 0 1-5.7-5.7l1.6-1.6"/>';
    const thumbI = '<path d="M17 13V4h3v9zM17 13l-4 7c-1.5 0-2.5-1-2.2-2.6l.6-3.4H5a2 2 0 0 1-2-2.3l1.2-6A2 2 0 0 1 6.2 4H17"/>';
    const L = (G.letter || '').toLowerCase(); let corrLive = false;
    // linha da correção: quem escreveu, o quê, a situação e os pontos; o anfitrião corrige ali mesmo
    const corrRow = (r, ci, all) => {
      const me = r.id === myId(), k = r.id + '|' + ci, okL = r.t && normT(r.t)[0] === L;
      const names = ids => ids.map(id => esc(gName(id))).join(', ');
      const chip = !r.t ? ['k-b', 'em branco'] : !okL ? ['k-b', 'letra errada'] : r.fz === 'no' ? ['k-x', 'anulada pelo anfitrião']
        : r.why === 'anulada' ? ['k-x', byP ? `anulada ${r.bad.length}×${r.ok.length}` : `contestada (${r.bad.length})`] : r.ann ? ['k-x', 'anulada antes']
        : r.zero ? ['k-x', 'já usada'] : r.bon ? ['k-g', `criativa +${r.bon}`] : r.dup.length ? ['k-r', r.dup.length === 1 ? `igual a ${names(r.dup)}` : `igual a ${r.dup.length} outros`] : ['k-u', r.fz === 'ok' ? 'devolvida' : 'única'];
      const hl = corrLive && G.corr.ci === ci && (G.corr.ks || []).includes(k) && !host;
      let ctl = '';
      if (host && okL){
        const vals = [...new Set([0, G.cfg.rep, G.cfg.uniq, r.auto])].sort((a, b) => a - b);
        const acts = [];
        r.near.forEach(o => { const or = all.find(x => x.id === o); acts.push(`<button class="cfx j press" data-link="${pairKey(ci, r.id, o)}" data-eq="1">Juntar com “${esc(or ? or.t : '')}” (${esc(gName(o))})</button>`); });
        r.dup.forEach(o => { const or = all.find(x => x.id === o); if (or && normT(or.t) !== normT(r.t) && all.indexOf(or) < all.indexOf(r)) acts.push(`<button class="cfx press" data-link="${pairKey(ci, r.id, o)}" data-eq="0">Separar de “${esc(or.t)}”</button>`); });
        if (r.ann && r.fz !== 'no') acts.push(`<button class="cfx press" data-force="${k}" data-v="ok">Devolver: vale</button>`);
        if (r.fz === 'ok') acts.push(`<button class="cfx press" data-force="${k}" data-v="">Anular de novo</button>`);
        if (r.fz === 'no') acts.push(`<button class="cfx press" data-force="${k}" data-v="">Desfazer anulação</button>`);
        if (r.st === 'ok' && !r.near.length && all.some(o => o !== r && o.st === 'ok' && !r.dup.includes(o.id))) acts.push(`<button class="cfx press ${MV.pick === k ? 'on' : ''}" data-pick="${k}">${svg(linkI, 1.9)}Juntar…</button>`);
        const others = MV.pick === k ? all.filter(o => o !== r && o.st === 'ok' && !r.dup.includes(o.id)) : [];
        ctl = `<div class="cctl">${r.st === 'ok' ? `<span class="cpts">${vals.map(v => `<button class="press ${r.pts === v ? 'on' : ''}" data-pov="${k}" data-v="${v}" data-auto="${r.auto}">${v}</button>`).join('')}</span>` : ''}${acts.join('')}</div>
          ${others.length ? `<div class="cpick">${others.map(o => `<button class="lk opt press" data-link="${pairKey(ci, r.id, o.id)}" data-eq="1">${esc(o.t)} <small>${esc(gName(o.id))}</small></button>`).join('')}</div>` : ''}
          ${r.ov != null && r.ov !== r.auto ? `<div class="cadj">Ajustado por você · era ${r.auto} pts <button class="press" data-pov="${k}" data-v="${r.auto}" data-auto="${r.auto}">desfazer</button></div>` : ''}`;
      }
      const contest = !byP && !me && okL && r.fz == null ? `<button class="rbad press ${r.bad.includes(myId()) ? 'on' : ''}" data-bad="${k}" aria-label="Contestar">${svg(thumbI, 1.8)}${r.bad.length || ''}</button>` : '';
      return `<div class="crow ${r.st === 'x' ? 'x' : ''} ${me ? 'me' : ''} ${hl ? 'hl' : ''}"><div class="ctop">${avChip(r.id)}<div class="cw"><small>${esc(gName(r.id))}</small><b>${r.t ? esc(r.t) : '–'}</b></div>
        <span class="cchip ${chip[0]}">${chip[1]}</span>${contest}<b class="cpt ${r.ov != null && r.ov !== r.auto ? 'ov' : ''}">${r.pts}</b></div>${ctl}</div>`;
    };
    const corrBan = ci => (corrLive = !!(G.corr && MV.corrN !== G.corr.n), !host && G.corr && G.corr.ci === ci) ? `<div class="cban ${MV.corrN !== G.corr.n ? 'live' : ''}">${svg('<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>', 2)}<div><b>O anfitrião corrigiu</b><span>${esc(G.corr.msg)}</span></div></div>` : '';
    const corrSeen = () => { if (G.corr) MV.corrN = G.corr.n; };
    if (G.seq){
      const it = G.seq[G.si];
      if (!it) return '';
      const N = G.final.length, ci = it.ci, cat = G.final[ci], prog = (G.si / G.seq.length * 100).toFixed(1);
      const navHost = (last) => `<button class="nbtn press" data-m="prevs" ${G.si ? '' : 'disabled'}>Anterior</button><button class="nbtn pri press" data-m="nexts">${last}</button>`;
      if (it.recap){
        const rows = res[ci] || [], ban = corrBan(ci); corrSeen();
        return `${mHead(esc(cat), `resumo · categoria ${ci + 1} de ${N} · letra ${G.letter}`)}<div class="mb"><div class="vprog"><b style="width:${prog}%"></b></div>
          ${ban || `<div class="f-sub" style="margin-top:0">${host ? 'Confira antes de seguir. Toque em 0, 5 ou 10 para mudar pontos.' : 'O anfitrião está conferindo esta categoria. Qualquer mudança aparece aqui.'}</div>`}
          <div class="rlist">${rows.map(r => corrRow(r, ci, rows)).join('')}</div></div>
          <div class="mf">${host ? navHost(ci === N - 1 ? 'Ver resultado' : 'Próxima categoria') : `<span class="mwait">O anfitrião confere e segue</span>`}</div>`;
      }
      const V = stVtCard(it, ci, res), {rows, r, ck, k, m, memo, excl, grp, done, sub, card} = V;
      const mine = excl.includes(myId());
      const myV = (m.ok || []).includes(myId()) ? 1 : (m.bad || []).includes(myId()) ? -1 : 0;
      const voters = voteVoters(excl), nv = voters.filter(id => (m.ok || []).includes(id) || (m.bad || []).includes(id)).length;
      const away = voters.filter(id => !gOnline(id) && !(m.ok || []).includes(id) && !(m.bad || []).includes(id));
      const okI = '<path d="M5 12.5l4.5 4.5L19 7.5"/>', noI = '<path d="M6 6l12 12M18 6 6 18"/>';
      if (MV.vtSi !== G.si + '|' + G.round){ MV.vtSi = G.si + '|' + G.round; MV.vt0 = performance.now(); }
      const vtLeft = G.cfg.vtime ? Math.max(0, G.cfg.vtime * 1000 - (performance.now() - MV.vt0)) : 0;
      const timer = G.cfg.vtime && !ck && !memo && !done ? `<div class="vtime"><b style="animation-duration:${G.cfg.vtime}s;animation-delay:-${((G.cfg.vtime * 1000 - vtLeft) / 1000).toFixed(2)}s"></b></div>` : '';
      const bottom = ck || memo ? `<div class="vwait">${ck ? 'Mesma resposta: não precisa votar de novo' : `Já ${memo === 'ok' ? 'valeu' : 'foi anulada'} em outra rodada: não precisa votar`}</div>`
        : mine ? `<div class="vwait">${grp.length > 1 ? 'Você escreveu igual: a mesa está votando' : 'É a sua resposta: a mesa está votando'}</div>`
        : `<div class="vbtns ${done ? 'shut' : ''}"><button class="vbig ok press ${myV === 1 ? 'on' : ''}" data-vote="${k}" data-v="1" ${done ? 'disabled' : ''}>${svg(okI, 2.6)}<span>Vale</span><i>${(m.ok || []).length}</i></button><button class="vbig no press ${myV === -1 ? 'on' : ''}" data-vote="${k}" data-v="-1" ${done ? 'disabled' : ''}>${svg(noI, 2.6)}<span>Não vale</span><i>${(m.bad || []).length}</i></button></div>`;
      return `${mHead(esc(cat), sub)}<div class="mb vbody"><div class="vprog" data-r="vp"><b style="width:${prog}%"></b></div>
        ${card}
        <div data-r="vb" style="display:contents">${timer}${bottom}
        ${ck || memo ? '' : `<div class="vstat"><span>${nv} de ${voters.length} votaram${away.length ? `<br><em>esperando ${away.map(id => esc(gName(id))).join(', ')} voltar${host ? ' · Próximo segue sem' : ''}</em>` : ''}</span><span class="vavs">${voters.map(id => `<span class="${(m.ok || []).includes(id) || (m.bad || []).includes(id) ? 'on' : ''} ${gOnline(id) ? '' : 'away'}">${avChip(id)}</span>`).join('')}</span></div>`}</div></div>
        <div class="mf" data-r="mf">${host ? navHost('Próximo') : `<span class="mwait">${ck || memo ? 'Segue sozinho' : 'Quando todos votarem, segue sozinho'}</span>`}</div>`;
    }
    const rows = res[G.ci] || [], ci = G.ci, cat = G.final[ci], ban = corrBan(ci); corrSeen();
    return `${mHead(esc(cat), `categoria ${ci + 1} de ${G.final.length} · letra ${G.letter}`)}<div class="mb">
      ${ban || `<div class="f-sub" style="margin-top:0">${host ? 'Leiam em voz alta. Toque em 0, 5 ou 10 para mudar pontos; o polegar contesta.' : 'Leiam em voz alta. Discorda de uma resposta? Toque no polegar para contestar.'}</div>`}
      <div class="rlist">${rows.map(r => corrRow(r, ci, rows)).join('')}</div></div>
      <div class="mf">${host ? `<button class="nbtn press" data-m="prev" ${ci ? '' : 'disabled'}>Anterior</button><button class="nbtn pri press" data-m="nextc">${ci === G.final.length - 1 ? 'Ver resultado' : 'Próxima'}</button>` : `<span class="mwait">O anfitrião passa as categorias</span>`}</div>`;
  }
  if (G.phase === 'summary' || G.phase === 'end'){
    const {tot} = G.phase === 'summary' ? stopScores() : {tot:{}}, adj = G.phase === 'summary' ? (G.radj || {}) : {};
    const ids = [...new Set([...Object.keys(G.totals), ...Object.keys(tot)])];
    const rows = ids.map(id => { const r = (tot[id] || 0) + (adj[id] || 0); return {id, r, a: adj[id] || 0, t: (G.totals[id] || 0) + r, p: G.totals[id] || 0}; }).sort((a, b) => b.t - a.t);
    const before = rows.slice().sort((a, b) => b.p - a.p).map(x => x.id), maxT = Math.max(1, ...rows.map(x => x.t));
    const end = G.phase === 'end', step = 5;
    return `${mHead(end ? 'Fim de jogo' : `Resultado da rodada ${G.round}`, end ? `Adedonha · ${G.round} ${G.round === 1 ? 'rodada' : 'rodadas'}` : `Adedonha · letra ${G.letter}`)}<div class="mb">
      ${end ? cerHTML(rows.map(x => ({id: x.id, s: x.t, v: `${x.t} pts`}))) + awardsHTML(stopAwards()) : ''}
      ${!end ? `<div class="rhint" style="margin:2px auto 10px">${host ? 'Confira o placar: ajuste pontos com − e +, revise a correção ou siga para a próxima letra.' : 'O anfitrião está conferindo o placar. A próxima letra sai em seguida.'}</div>` : ''}
      ${end ? '' : `<div class="stab">${rows.map((x, i) => { const mv = G.round > 1 && !end ? before.indexOf(x.id) - i : 0;
        return `<div class="srow pvok ${x.id === myId() ? 'me' : ''} ${i === 0 ? 'lead' : ''}" data-pv="${x.id}" style="--w:${(x.t / maxT * 100).toFixed(1)}%;--d:${i * 90}ms"><span class="pos">${i + 1}</span>${avChip(x.id)}<span class="sn col"><span class="snm">${esc(gName(x.id))}${mv ? `<i class="mv ${mv > 0 ? 'up' : 'dn'}">${mv > 0 ? '▲' : '▼'}${Math.abs(mv)}</i>` : ''}</span>${end ? '' : `<small class="sr">+${x.r} nesta rodada${x.a ? ` (ajuste ${x.a > 0 ? '+' : ''}${x.a})` : ''}</small>`}</span>${host && !end ? `<button class="sbtn press" data-radj="${x.id}" data-d="-${step}" aria-label="Menos">−</button>` : ''}<b class="st" data-count="${x.t}" data-from="${end ? 0 : x.p}">${x.t}</b>${host && !end ? `<button class="sbtn press" data-radj="${x.id}" data-d="${step}" aria-label="Mais">+</button>` : ''}</div>`; }).join('')}</div>`}
      ${host && !end ? `<div class="mgroup" style="margin-top:14px"><div class="mrow col"><span>Tempo da próxima rodada</span>${seg('mtimed', [['0','Sem limite'],['1','Com limite']], G.cfg.time ? '1' : '0')}</div>${G.cfg.time ? `<div class="mrow"><span>Duração</span>${stepper('time', G.cfg.time, fmtT(G.cfg.time * 1000))}</div>` : ''}</div>` : ''}</div>
      <div class="mf">${host ? (end ? `<button class="nbtn press" data-m="end">Sair do modo</button><button class="nbtn pri press" data-m="restart">Nova partida</button>` : `<button class="nbtn press" data-m="back">Revisar</button><button class="nbtn press" data-m="finish">Encerrar</button><button class="nbtn pri press" data-m="next">Próxima letra</button>`) : `<span class="mwait">${end ? 'Boa partida!' : 'Aguardando o anfitrião'}</span>`}</div>`;
  }
  return '';
}
function stopPlayStatus(){
  const filled = G.final.filter((_, i) => String(MV.ans[i] || '').trim()).length, all = filled === G.final.length;
  setTx($('#mFill'), `${filled}/${G.final.length} preenchidas`);
  const fu = $('#mFull'), others = (G.full || []).filter(id => id !== myId()), fk = others.join();
  if (fu && fu.dataset.k !== fk){ fu.dataset.k = fk; fu.innerHTML = fullHTML(others, 'completou', 'completaram'); }
  const b = $('#stopBtn'); if (b) b.disabled = !all || G.phase !== 'play';
  if (G.phase === 'stopping' || G.phase === 'collect'){
    kbOff();
    stopFxShow(G.stopBy);
    if (G.phase === 'collect'){ modeEl.querySelectorAll('[data-ans]').forEach(i => i.disabled = true); act({t:'ans', a: MV.ans}); stopFxStage(); }
  }
}
/* STOP!: aparece na hora para quem apertou e, logo em seguida, para todos, com quem parou; depois anuncia a correção */
const stopFx = document.createElement('div'); stopFx.className = 'stopfx'; stopFx.hidden = true; document.body.appendChild(stopFx);
let stopFxRound = '', stopFxT = 0, stopFxOnT = 0;
/* STOP: os campos param de aceitar digitação e o teclado começa a descer na hora (as letras do STOP esperam ele sair) */
function kbOff(){
  modeEl.querySelectorAll('[data-ans]').forEach(i => i.readOnly = true);
  const a = document.activeElement; if (a && modeEl.contains(a) && a.blur) a.blur();
}
function pressStop(){
  const b = $('#stopBtn'); if (!G || G.phase !== 'play' || !b || b.disabled) return;
  b.disabled = true;
  kbOff();
  // o STOP aparece já; o trabalho pesado da rodada espera dois quadros para não travar a animação
  // o trabalho da rodada só roda quando as letras já estão em movimento (elas seguem sozinhas, sem depender do resto da página)
  stopFxShow(myId()); setTimeout(() => act({t:'stop'}), 140);
}
modeEl.addEventListener('pointerdown', e => { if (e.target.closest('#stopBtn')){ e.preventDefault(); pressStop(); } });
/* aquecimento: na primeira vez que a Adedonha abre, roda as animações grandes invisíveis uma vez
   (fontes, letras grandes e camadas ficam prontas e o primeiro STOP e o primeiro carimbo não engasgam) */
let fxWarm = false;
function warmFx(){
  if (fxWarm) return; fxWarm = true;
  const w = document.createElement('div');
  w.setAttribute('aria-hidden', 'true');
  w.style.cssText = 'position:fixed;top:0;right:0;bottom:0;left:0;opacity:.002;pointer-events:none;z-index:-1;overflow:hidden;contain:strict';
  w.innerHTML = `<div class="stopfx on go" style="position:absolute;--bd:400px"><div class="sfx-burst"></div><div class="sfx-bg"></div><div class="sfx-stage"><div class="sfx-glow"></div><div class="sfx-ring"></div><b class="sfx-t" data-t="STOP!TEMPO">${'STOP!TEMPO'.split('').map((c, i) => `<span style="--i:${i % 5}">${c}</span>`).join('')}</b></div><div class="sfx-truth" style="opacity:1"><div class="sfx-fan"><i></i><i></i><i></i></div><b>Hora da verdade</b></div></div>
    <div class="vtcard v-ok live" style="position:absolute;left:0;top:0;width:340px">${['Vale!', 'Anulada', 'Já usada', 'Criativa!', 'Vale para todos'].map((t, i) => `<div class="vst ${['ok','no','zero','gold','ok small'][i]}"><b>${t}</b></div>`).join('')}<i class="vdust ok"></i><div class="vans">Bota</div></div>`;
  document.body.appendChild(w);
  setTimeout(() => w.remove(), 1600);
}
function stopFxShow(by){
  const key = G ? G.round + G.letter : '';
  if (!stopFx.hidden && stopFxRound === key){ if (by && !stopFx.dataset.by) stopFxName(by); return; }
  stopFxRound = key; clearTimeout(stopFxT); clearTimeout(stopFxOnT);
  const title = by ? 'STOP!' : 'TEMPO!';
  stopFx.innerHTML = `<div class="sfx-burst"></div><div class="sfx-bg"></div><div class="sfx-stage"><div class="sfx-glow"></div><div class="sfx-ring"></div><div class="sfx-ring r2"></div><b class="sfx-t" data-t="${title}">${title.split('').map((c, i) => `<span style="--i:${i}">${c}</span>`).join('')}</b><div class="sfx-who"></div><div class="sfx-next"><span>Larga a caneta!</span></div></div>`;
  // a tela vermelha tem o tamanho da tela inteira (sem teclado) desde o início e não muda durante a animação
  const fh = Math.round(Math.max(fullH(), innerHeight, (vv && vv.height) || 0)), fw = innerWidth;
  const kb = !!(vv && vv.height < fh * .85);
  // o círculo vermelho nasce do botão STOP de quem apertou; para os outros, do meio da tela
  const btn = by && by === myId() && $('#stopBtn'), r = btn && btn.getBoundingClientRect();
  const ox = r && r.width ? r.left + r.width / 2 : fw / 2, oy = r && r.width ? r.top + r.height / 2 : fh * .45;
  const bd = Math.ceil(2 * Math.hypot(Math.max(ox, fw - ox), Math.max(oy, fh - oy)) + 8);
  stopFx.style.cssText = `top:auto;right:auto;bottom:auto;left:auto;left:0;top:0;width:100%;height:${fh}px;--ox:${Math.round(ox)}px;--oy:${Math.round(oy)}px;--bd:${bd}px`;
  stopFx.hidden = false; stopFx.classList.remove('on', 'out', 'truth', 'go');
  stopFxName(by);
  const t0 = performance.now();
  // as letras entram quando o círculo já cobriu a tela e o teclado saiu (no máximo meio segundo)
  const go = () => {
    if (stopFx.hidden || stopFxRound !== key) return;
    const el = performance.now() - t0;
    if ((el < 300 || (kb && vv.height < fh * .9)) && el < 480){ requestAnimationFrame(go); return; }
    stopFx.classList.add('go');
    if (!S.g.mute && ac()) try{ tone({f:180, type:'sawtooth', dur:.28, vol:.11}); tone({f:90, type:'square', dur:.35, vol:.07}); setTimeout(() => tone({f:740, type:'triangle', dur:.18, vol:.09}), 120); }catch(_){}
    if (navigator.vibrate) try{ navigator.vibrate([120, 60, 160]); }catch(_){}
  };
  requestAnimationFrame(() => { if (stopFxRound !== key || stopFx.hidden) return; stopFx.classList.add('on');
    if (!S.g.mute && ac()) try{ noise({f:900, f2:180, ft:'lowpass', dur:.32, vol:.05}); }catch(_){}
    // coberta a tela, a página de baixo para de ser desenhada (o teclado descendo não obriga a redesenhar tudo)
    stopFxOnT = setTimeout(() => { if (!stopFx.hidden && stopFxRound === key && !stopFx.classList.contains('out')) document.body.classList.add('sfxon'); }, 1100);
    requestAnimationFrame(go); });
}
/* altura da tela inteira (sem teclado): guardada sempre que nenhum campo de texto está aberto */
let fullHv = 0, fullHw = 0;
function fullH(){
  const a = document.activeElement, typing = a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable);
  if (innerWidth !== fullHw){ fullHw = innerWidth; fullHv = 0; }
  if (!typing || !fullHv) fullHv = Math.max(typing ? 0 : fullHv, innerHeight, (vv && vv.height) || 0);
  return Math.max(fullHv, typing ? 0 : innerHeight);
}
function stopFxName(by){
  const w = stopFx.querySelector('.sfx-who'); if (!w) return;
  stopFx.dataset.by = by || '';
  w.innerHTML = !by ? '<span>O tempo acabou</span>' : by === 'host' ? '<span>O anfitrião encerrou a rodada</span>' : by === myId() ? '<span>Você parou a rodada!</span>' : `${avChip(by)}<span><b>${esc(gName(by))}</b> parou a rodada</span>`;
}
/* depois do STOP, a tela escurece e as cartas são distribuídas: começa a correção */
function stopFxStage(){
  if (stopFx.hidden || stopFx.classList.contains('truth')) return;
  document.body.classList.remove('sfxon');
  const byP = G && (G.cfg.review || 'cat') === 'player';
  const t = document.createElement('div'); t.className = 'sfx-truth';
  t.innerHTML = `<div class="sfx-spot"></div><div class="sfx-fan"><i></i><i></i><i></i></div><b>Hora da verdade</b><span>${byP && G.final ? `categoria 1 de ${G.final.length} · ${esc(G.final[0])}` : 'vamos conferir as respostas'}</span>`;
  stopFx.appendChild(t); void t.offsetWidth; stopFx.classList.add('truth');
  if (!S.g.mute && ac()) try{ [330, 440, 554].forEach((f, i) => setTimeout(() => tone({f, type:'triangle', dur:.22, vol:.06}), 380 + i * 110)); }catch(_){}
}
function stopFxHide(){
  if (stopFx.hidden) return;
  stopFx.classList.add('out'); clearTimeout(stopFxT); document.body.classList.remove('sfxon');
  stopFxT = setTimeout(() => { stopFx.hidden = true; stopFx.classList.remove('on', 'out', 'truth', 'go'); stopFx.dataset.by = ''; }, 520);
}
/* ================= sorteio da letra: três estilos, à escolha do anfitrião =================
   Todos os celulares montam a mesma animação a partir da semente do sorteio (G.dseed): mesmas letras passando,
   mesma "enganadinha" no fim. Às vezes ela só passa da letra e volta (ou para antes e escorrega); às vezes a animação
   para mesmo numa letra, faz suspense… e troca de verdade. A letra sorteada é sempre G.letter.
   Só transform e opacity nas animações (rodam na placa de vídeo); o som é agendado no relógio do áudio. */
const DRAW_ST = [['flip','Letreiro'],['reel','Caça-níquel'],['spot','Holofote'],['card','Cartas']];
const DRAW_TX = {flip:'As letras viram como num letreiro, cada vez mais devagar. Pode enganar no final.', reel:'Um rolo de letras gira e vai freando até parar. Pode enganar no final.', spot:'Uma luz pula pelo alfabeto, cada vez mais devagar, e a escolhida voa para o centro. Pode enganar no final.', card:'Um leque de cartas viradas; a luz passa de carta em carta, a escolhida vem para o centro e vira. Pode enganar no final.'};
const DFX = {tok:0, t:[], nodes:[]};
function drawFxStop(){ if (!DFX.t.length && !DFX.nodes.length) return; DFX.tok++; DFX.t.forEach(clearTimeout); DFX.t = []; DFX.nodes.forEach(n => { try{ n.stop(); }catch(_){} }); DFX.nodes = []; }
const seeded = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const dBrake = (p, k) => 1 - Math.pow(1 - p, k);
/* sons do sorteio (guardados para poder cortar se a tela mudar no meio) */
function dSnd(){
  if (TV.on){ const c = TV.cfg || {}; return TV.snd && c.snd !== 0 && c.fx !== 'cel' && ac() && AC.state === 'running'; }
  // com telão tocando o som, os celulares ficam quietos no sorteio (um som só, sem eco)
  if (G && G.tvq) return false;
  return !S.g.mute && ac();
}
function dNoise(t, {f = 2000, q = .8, type = 'bandpass', vol = .2, dur = .08, hp = 0, f2 = 0} = {}){
  const s = AC.createBufferSource(); s.buffer = noiseBuf; s.loop = dur > .5;
  const fl = AC.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur); fl.Q.value = q;
  const g = AC.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .003); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  let n = s.connect(fl); if (hp){ const h = AC.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = hp; n = n.connect(h); }
  n.connect(g).connect(master); s.start(t, Math.random() * .8); s.stop(t + dur + .05); DFX.nodes.push(s);
}
function dTone(t, f, {type = 'sine', vol = .2, dur = .2, f2 = 0, att = .004} = {}){
  const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + .05); DFX.nodes.push(o);
}
// rufar de caixa: batidas alternadas cada vez mais fortes, com um tímpano subindo por baixo
function dRoll(t0, dur){
  // agenda em janelas curtas (TV fraca engasga criando centenas de sons de uma vez e o som sai atrasado)
  let t = t0, i = 0; const tok = DFX.tok;
  const pump = () => {
    if (tok !== DFX.tok || !AC) return;
    const lim = AC.currentTime + .4;
    while (t < t0 + dur && t < lim){
      const p = (t - t0) / dur, vol = .03 + .15 * p * p + (i % 2 ? 0 : .02);
      if (t >= AC.currentTime){ dNoise(t, {f: 1700 + (i % 2) * 300, q: .7, vol, dur: .07, hp: 600});
        if (i % 2 === 0) dTone(t, 185 + p * 20, {type: 'triangle', vol: .025 + .05 * p, dur: .06}); }
      t += .034 - .006 * p + (Math.random() - .5) * .004; i++;
    }
    if (t < t0 + dur) DFX.t.push(setTimeout(pump, 200));
  };
  pump();
  for (let k = 0; k < dur / .5; k++) dTone(t0 + k * .5, 70 + k * 6, {vol: .05 + .05 * k / (dur / .5), dur: .45, f2: 60 + k * 6});
}
const dTick = (t, hi) => dNoise(t, {f: hi ? 5200 : 3800, q: 3, vol: .05, dur: .025});
const dHeart = t => { dTone(t, 62, {vol: .35, dur: .18, f2: 45}); dTone(t + .2, 58, {vol: .22, dur: .16, f2: 42}); };
const dZip = t => dNoise(t, {f: 500, f2: 3500, q: 1.4, vol: .09, dur: .16});
function dBoom(t){
  dTone(t, 120, {vol: .5, dur: .7, f2: 38}); dNoise(t, {f: 900, q: .5, vol: .22, dur: .18});
  dNoise(t, {f: 7000, q: .3, type: 'highpass', vol: .2, dur: 1.8});
  [523, 659, 784, 1047].forEach((f, i) => dTone(t + .08 + i * .06, f, {type: 'triangle', vol: .06, dur: .9}));
}
/* o plano: letras que passam e o tipo de enganadinha, iguais em todos os celulares */
function drawPlan(style){
  const R = seeded(G.dseed || (G.spin * 7919 + G.letter.charCodeAt(0) * 131 + G.round));
  const out = lettersOut(), P = LETTERS.filter(L => !out.includes(L) || L === G.letter), T = G.letter;
  const others = P.filter(L => L !== T), pk = (arr, not) => { const a = arr.filter(x => x !== not); return a.length ? a[Math.floor(R() * a.length)] : arr[0] || T; };
  const r = R();
  // troca de verdade 30%; passar e voltar 25%; (rolo) parar antes e escorregar 20%; o resto, para certinho
  let kind = !others.length ? 'none' : r < .3 ? 'switch' : r < .55 ? 'back' : (style === 'reel' && r < .75) ? 'short' : 'none';
  return {R, P, T, kind, decoy: pk(others), pk};
}
/* espera o instante combinado (G.dAt) e começa; quem chegou muito atrasado vê só a letra */
const hostNow = () => Date.now() + (NET.role === 'guest' && NET.offOk ? NET.off : 0);
function drawAt(getSt){
  const st0 = getSt(); if (!st0) return;
  const late = G.dAt ? hostNow() - G.dAt : 0, wait = G.dAt && NET.role === 'guest' && !NET.offOk ? 500 : -late;
  const key = G.letter + G.spin;
  if (late > 4000 && !(NET.role === 'guest' && !NET.offOk)){ st0.innerHTML = `<div class="bigletter">${G.letter}</div>`; return; }
  if (wait > 20){
    drawFxStop();
    st0.innerHTML = '<div class="bigletter dq">?</div>';
    const box = st0.closest('.mb') || st0.closest('.tvd'), lab = box && box.querySelector('.dlab'); if (lab){ lab.textContent = 'Sorteando a letra…'; lab.classList.remove('hot'); }
    if (box){ box.classList.remove('dland'); box.classList.add('dpend'); }
    const tok = ++DFX.tok;
    DFX.t.push(setTimeout(() => { const st = getSt(); if (tok === DFX.tok && st && G && G.phase === 'draw' && G.letter + G.spin === key) drawFx(st); }, Math.min(wait, 3000)));
  } else drawFx(st0);
}
function drawFx(st){
  drawFxStop();
  const tok = DFX.tok, style = (G.cfg.draw || 'flip'), box = st.closest('.mb') || st.closest('.tvd') || modeEl, lab = box.querySelector('.dlab');
  const later = (fn, ms) => DFX.t.push(setTimeout(() => { if (tok === DFX.tok && st.isConnected) fn(); }, ms));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches){ sfx('show'); return; }
  const pl = drawPlan(style), T = pl.T;
  const snd = dSnd(), t0 = snd ? AC.currentTime + .06 : 0;
  const at = ms => t0 + ms / 1000;
  box.classList.remove('dland'); box.classList.add('dpend');
  const say = x => { if (lab) lab.textContent = x; };
  say('Sorteando a letra…'); lab && lab.classList.remove('hot');
  st.innerHTML = '';
  const glow = document.createElement('i'); glow.className = 'dglow'; st.appendChild(glow);
  const breathe = glow.animate([{opacity: .25, transform: 'scale(.85)'}, {opacity: .7, transform: 'scale(1.05)'}], {duration: 800, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out'});
  // o final de todas: o tambor já parou, um instante de silêncio… e BUM
  const land = (ms, reveal) => later(() => {
    breathe.cancel(); glow.style.opacity = 1; glow.style.transform = 'scale(1.2)';
    reveal && reveal();
    if (snd) dBoom(AC.currentTime + .01);
    say('A letra é'); lab && lab.classList.add('hot');
    box.classList.remove('dpend'); box.classList.add('dland');
    for (let k = 0; k < 2; k++){ const r = document.createElement('i'); r.className = 'dring'; st.appendChild(r);
      r.animate([{transform: 'scale(.3)', opacity: 1}, {transform: 'scale(2.1)', opacity: 0}], {duration: 900, delay: k * 120, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'both'}).onfinish = () => r.remove(); }
    const cols = ['var(--accent)', '#fff3d6', '#ff6b3d', '#ffd166', '#ffffff'];
    for (let i = 0; i < 26; i++){
      const c = document.createElement('i'); c.className = 'dconf'; c.style.background = cols[i % cols.length]; st.appendChild(c);
      const a = Math.random() * 6.283, d = 110 + Math.random() * 140, x = Math.cos(a) * d, y = Math.sin(a) * d - 50;
      c.animate([{opacity: 1, transform: 'translate(-50%,-50%) scale(.6)'}, {opacity: 1, transform: `translate(${x}px,${y}px) rotate(${Math.random() * 600 - 300}deg)`, offset: .55},
                 {opacity: 0, transform: `translate(${x * 1.1}px,${y + 200}px) rotate(${Math.random() * 1000 - 500}deg) scale(.8)`}],
                {duration: 1300 + Math.random() * 600, easing: 'cubic-bezier(.15,.7,.4,1)', fill: 'forwards'}).onfinish = () => c.remove();
    }
    if (navigator.vibrate) try{ navigator.vibrate([30, 40, 90]); }catch(_){}
  }, ms);
  const hold = (ms, txt) => later(() => { say(txt || 'É essa?'); if (snd) dHeart(AC.currentTime + .03); }, ms);

  if (style === 'flip'){
    /* letreiro: a letra velha sobe e some, a nova entra por baixo (ao contrário quando volta) */
    st.insertAdjacentHTML('beforeend', '<div class="dflip"><i class="dorb"></i><div class="dbeat"><div class="dwin"><span>?</span></div></div></div>');
    const win = st.querySelector('.dwin'), beat = st.querySelector('.dbeat');
    const orb = st.querySelector('.dorb').animate([{transform: 'rotate(0)'}, {transform: 'rotate(360deg)'}], {duration: 520, iterations: Infinity});
    const total = 3400, times = []; let t = 0; while (t < total){ t += 45 + 520 * Math.pow(t / total, 3); times.push(t); }
    const seq = []; times.forEach((_, i) => seq.push(pl.pk(pl.P, seq[i - 1])));
    const first = pl.kind === 'switch' ? pl.decoy : T; seq[seq.length - 1] = first;
    if (seq.length > 1 && seq[seq.length - 2] === first) seq[seq.length - 2] = pl.pk(pl.P, first);
    const swap = (L, dur, dim, rev) => {
      const old = win.lastElementChild, n = document.createElement('span'); n.textContent = L; if (dim) n.className = 'dim';
      win.appendChild(n); const k = rev ? -1 : 1;
      n.animate([{transform: `translateY(${58 * k}%) scaleY(.55)`, opacity: 0}, {transform: 'none', opacity: 1}], {duration: dur, easing: 'cubic-bezier(.2,.8,.3,1)'});
      if (old) old.animate([{transform: 'none', opacity: 1}, {transform: `translateY(${-58 * k}%) scaleY(.55)`, opacity: 0}], {duration: dur, easing: 'ease-in', fill: 'forwards'}).onfinish = () => old.remove();
    };
    const tEnd = times[times.length - 1];
    if (snd){ dRoll(t0, tEnd / 1000 + .05); times.forEach((ms, i) => i < times.length - 1 && dTick(at(ms))); }
    times.forEach((ms, i) => later(() => {
      const last = i === times.length - 1;
      swap(seq[i], Math.min(240, ((times[i + 1] || ms + 400) - ms) * .85), last);
      orb.updatePlaybackRate(Math.max(.12, 1 - ms / total));
      if (ms > total * .7 && !last) say('Quase…');
      if (last) beat.animate([{transform: 'scale(1)'}, {transform: 'scale(1.06)', offset: .15}, {transform: 'scale(1)', offset: .35}, {transform: 'scale(1.04)', offset: .5}, {transform: 'scale(1)'}], {duration: 600});
    }, ms));
    hold(tEnd);
    const slam = () => { orb.cancel(); const sp = win.lastElementChild; sp.className = 'on';
      beat.animate([{transform: 'scale(1.9)', opacity: .3}, {transform: 'scale(.93)', opacity: 1, offset: .6}, {transform: 'scale(1)'}], {duration: 520, easing: 'cubic-bezier(.2,.9,.3,1)'}); };
    if (pl.kind === 'switch'){
      // parou numa letra… e troca de verdade
      later(() => { say('Opa!'); swap(T, 200, false); if (snd){ dZip(AC.currentTime); } }, tEnd + 850);
      land(tEnd + 850 + 260, slam);
    } else if (pl.kind === 'back'){
      // passa para a próxima… e volta
      later(() => { say('Quase…'); swap(pl.decoy, 200, true); if (snd) dTick(AC.currentTime, true); }, tEnd + 520);
      later(() => { swap(T, 220, false, true); if (snd) dZip(AC.currentTime); }, tEnd + 520 + 620);
      land(tEnd + 520 + 620 + 280, slam);
    } else land(tEnd + 700, slam);
  }

  else if (style === 'reel'){
    /* caça-níquel: a tira de letras só se move com transform; a curva é conhecida, então os tiques são agendados no relógio do som */
    const H = TV.on ? 150 : Math.round(Math.min(innerWidth * .36, 150));
    st.insertAdjacentHTML('beforeend', `<div class="dreel" style="--h:${H}px"><i class="dblur"></i><i class="drw"></i><div class="dstrip"></div></div>`);
    const reel = st.querySelector('.dreel'), strip = st.querySelector('.dstrip');
    const N = 40 + Math.floor(pl.R() * 6), seq = [];
    for (let i = 0; i < N; i++) seq.push(pl.pk(pl.P, seq[i - 1]));
    if (pl.kind === 'switch'){ seq.push(pl.decoy, T, pl.pk(pl.P, T)); } else { seq[N - 1] = pl.pk(pl.P, T); seq.push(T, pl.pk(pl.P, T)); }
    strip.innerHTML = seq.map(L => `<i>${L}</i>`).join('');
    const dist = N * H, D = 4400, K = 80, kk = 3.4, frames = [];
    const end = pl.kind === 'short' ? dist - H * .4 : pl.kind === 'back' ? dist + H * .45 : dist;
    for (let k = 0; k <= K; k++) frames.push({transform: `translateY(${-(end * dBrake(k / K, kk)).toFixed(1)}px)`, offset: (k / K) * .88});
    frames.push({transform: `translateY(${-end}px)`, offset: .95});
    frames.push({transform: `translateY(${-dist}px)`, offset: 1});
    const Dt = pl.kind === 'back' || pl.kind === 'short' ? D + 900 : D;
    reel.classList.add('fast');
    strip.animate(frames, {duration: Dt, easing: 'linear', fill: 'forwards'});
    if (snd){ dRoll(t0, Dt * .88 / 1000); let last = 0;
      for (let k = 1; k <= 300; k++){ const p = k / 300, pos = Math.floor(dBrake(p, kk) * end / H + .5); if (pos > last){ last = pos; dTick(at(p * Dt * .88), pos >= N); } }
      if (pl.kind !== 'none' && pl.kind !== 'switch') dTick(at(Dt * .97), true); }
    later(() => reel.classList.remove('fast'), Dt * .45);
    later(() => say('Quase…'), Dt * .66);
    if (pl.kind === 'switch'){
      hold(Dt);
      later(() => { say('Opa!'); if (snd) dZip(AC.currentTime);
        strip.animate([{transform: `translateY(${-dist}px)`}, {transform: `translateY(${-(dist + H * 1.12)}px)`, offset: .7}, {transform: `translateY(${-(dist + H)}px)`}], {duration: 420, easing: 'cubic-bezier(.3,.6,.3,1)', fill: 'forwards'}); }, Dt + 850);
      land(Dt + 850 + 520, () => reel.classList.add('on'));
    } else land(Dt + 330, () => reel.classList.add('on'));
  }

  else if (style !== 'card'){
    /* holofote: o alfabeto todo; a luz pula de letra em letra e a escolhida voa para o centro */
    const out = lettersOut(), used = G.used || [];
    st.insertAdjacentHTML('beforeend', `<div class="dgrid">${LETTERS.map(L => `<span data-l="${L}" class="${out.includes(L) && L !== T ? 'out' : used.includes(L) ? 'used' : ''}">${L}</span>`).join('')}<i class="dhl"></i></div><b class="dfly"></b>`);
    const grid = st.querySelector('.dgrid'), hl = st.querySelector('.dhl'), cell = L => grid.querySelector(`[data-l="${L}"]`);
    const c0 = cell('A'); hl.style.width = c0.offsetWidth + 'px'; hl.style.height = c0.offsetHeight + 'px';
    const P = pl.P.filter(L => !used.includes(L) || L === T), n = 26, hops = []; let t = 0, prev = '';
    for (let i = 0; i < n; i++){ const L = pl.pk(P.filter(x => x !== T), prev); prev = L; t += 70 + 480 * Math.pow(i / n, 3.2); hops.push([t, L]); }
    const first = pl.kind === 'switch' ? pl.decoy : T; hops[n - 1][1] = first;
    const place = L => { const c = cell(L); hl.style.transform = `translate(${c.offsetLeft}px,${c.offsetTop}px)`; };
    place(hops[0][1]); hl.style.opacity = 1;
    if (snd){ dRoll(t0, t / 1000); hops.forEach(([ms], i) => dTick(at(ms), i === n - 1)); }
    hops.forEach(([ms, L], i) => later(() => { place(L); if (i === n - 5) say('Quase…'); }, ms));
    let tEnd = t;
    if (pl.kind === 'switch'){ hold(t); later(() => { say('Opa!'); place(T); if (snd) dZip(AC.currentTime); }, t + 850); tEnd = t + 850 + 300; }
    else if (pl.kind === 'back'){ hold(t); later(() => { say('Quase…'); place(pl.decoy); if (snd) dTick(AC.currentTime, true); }, t + 520);
      later(() => { place(T); if (snd) dZip(AC.currentTime); }, t + 1100); tEnd = t + 1100 + 300; }
    later(() => {
      const c = cell(T), fly = st.querySelector('.dfly'), sr = st.getBoundingClientRect(), cr = c.getBoundingClientRect();
      fly.textContent = T;
      const zk = sr.width / (st.offsetWidth || sr.width) || 1, dx = (cr.left + cr.width / 2 - (sr.left + sr.width / 2)) / zk, dy = (cr.top + cr.height / 2 - (sr.top + sr.height / 2)) / zk;
      grid.classList.add('dim'); hl.style.opacity = 0;
      fly.animate([{opacity: 1, transform: `translate(-50%,-50%) translate(${dx}px,${dy}px) scale(.14)`}, {opacity: 1, transform: 'translate(-50%,-50%) scale(1.25)', offset: .75}, {opacity: 1, transform: 'translate(-50%,-50%) scale(1)'}],
                  {duration: 560, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards'});
    }, tEnd + 380);
    land(tEnd + 380 + 360);
  }

  else if (style === 'card'){
    /* cartas: um leque de cinco cartas viradas; a luz pula de carta em carta, cada vez mais devagar; a escolhida
       voa para o centro, cresce, se levanta e vira em 3D (a mesma virada do sorteio em cartas do Conexões).
       Enganadinhas: vira mostrando outra letra e vira de novo; ou a luz passa da carta e volta */
    st.insertAdjacentHTML('beforeend', `<div class="dcards">${[0, 1, 2, 3, 4].map(i => `<i class="dfc" style="--i:${i - 2}"></i>`).join('')}
      <div class="dbc"><span class="dfl2"></span><div class="dbi"><div class="dbk"><b>?</b></div><div class="dfc2"><b></b><span class="dgl"></span></div></div></div></div>`);
    const fan = [...st.querySelectorAll('.dfc')], bc = st.querySelector('.dbc'), bi = bc.querySelector('.dbi'), face = bc.querySelector('.dfc2 b');
    const n = 22, hops = []; let t = 0, prev = -1;
    for (let i = 0; i < n; i++){ let k; do k = Math.floor(pl.R() * 5); while (k === prev); prev = k; t += 80 + 460 * Math.pow(i / n, 3.2); hops.push([t, k]); }
    const lit = k => fan.forEach((c, i) => c.classList.toggle('on', i === k));
    if (snd){ dRoll(t0, t / 1000); hops.forEach(([ms], i) => dTick(at(ms), i === n - 1)); }
    hops.forEach(([ms, k], i) => later(() => { lit(k); if (i === n - 5) say('Quase…'); }, ms));
    let tSel = t, pick = hops[n - 1][1];
    if (pl.kind === 'back'){ const k2 = (pick + 1) % 5; later(() => { say('Quase…'); lit(k2); if (snd) dTick(AC.currentTime, true); }, t + 520);
      later(() => { lit(pick); if (snd) dZip(AC.currentTime); }, t + 1100); tSel = t + 1100; }
    // a escolhida sai do leque e vem para o centro
    later(() => {
      const c = fan[pick], sr = bc.getBoundingClientRect(), cr = c.getBoundingClientRect(), zk = sr.width / (bc.offsetWidth || sr.width) || 1;
      const dx = (cr.left + cr.width / 2 - (sr.left + sr.width / 2)) / zk, dy = (cr.top + cr.height / 2 - (sr.top + sr.height / 2)) / zk, sc = cr.width / sr.width;
      c.style.visibility = 'hidden'; st.querySelector('.dcards').classList.add('go'); bc.style.opacity = 1;
      bc.animate([{transform: `translate(${dx}px,${dy}px) rotate(${(pick - 2) * 9}deg) scale(${sc})`}, {transform: 'translateY(-12px) rotate(-3deg) scale(1.05)', offset: .7}, {transform: 'none'}],
        {duration: 620, easing: 'cubic-bezier(.5,0,.3,1)'});
      if (snd) dZip(AC.currentTime);
    }, tSel + 420);
    const P3 = 'perspective(900px)';
    // virar: sobe, gira até ficar de lado escurecendo, troca e desce com impacto
    const turn = (L, dim, after) => {
      const a = bi.animate([{transform: `${P3} rotateY(0)`, filter: 'brightness(1)'}, {transform: `${P3} translateY(5px) scale(.97)`, filter: 'brightness(1)', offset: .2},
        {transform: `${P3} translateY(-22px) rotateY(-14deg) rotateZ(-3deg) scale(1.08)`, offset: .62}, {transform: `${P3} translateY(-26px) rotateY(90deg) scale(1.1)`, filter: 'brightness(.45)'}],
        {duration: 380, easing: 'cubic-bezier(.45,0,.75,.5)', fill: 'forwards'});
      a.onfinish = () => { face.textContent = L; bc.classList.add('up'); bc.classList.toggle('dim', !!dim); a.cancel();
        bi.animate([{transform: `${P3} translateY(-26px) rotateY(-90deg) scale(1.1)`, filter: 'brightness(.6)'}, {transform: `${P3} translateY(-18px) rotateY(10deg) scale(1.1)`, filter: 'brightness(1.3)', offset: .42},
          {transform: `${P3} translateY(3px) scale(.95)`, filter: 'brightness(1.1)', offset: .7}, {transform: 'none', filter: 'none'}], {duration: 440, easing: 'cubic-bezier(.25,.8,.35,1)'});
        after && after(); };
    };
    const tFlip = tSel + 420 + 620 + 450;
    later(() => { say('É essa?'); if (snd) dHeart(AC.currentTime + .03);
      bc.animate([{transform: 'none'}, {transform: 'translateX(-3px) rotate(-1.5deg)', offset: .25}, {transform: 'translateX(3px) rotate(1.5deg)', offset: .5}, {transform: 'translateX(-2px)', offset: .75}, {transform: 'none'}], {duration: 360}); }, tFlip - 450);
    const hit = () => { const g = bc.querySelector('.dgl'); g.animate([{transform: 'translateX(-130%) skewX(-18deg)', opacity: 0}, {opacity: .9, offset: .2}, {transform: 'translateX(130%) skewX(-18deg)', opacity: 0}], {duration: 700, easing: 'cubic-bezier(.3,.6,.4,1)'}); };
    if (pl.kind === 'switch'){
      later(() => turn(pl.decoy, true), tFlip);
      later(() => { say('Opa!'); if (snd) dZip(AC.currentTime); turn(T, false); }, tFlip + 1250);
      land(tFlip + 1250 + 640, hit);
    } else { later(() => turn(T, false), tFlip); land(tFlip + 640, hit); }
  }
}
/* ---------- lounge de preparação: o que os jogadores veem enquanto o anfitrião configura ----------
   arte do jogo, objetivo, como se joga em 3 passos e as regras DESTA partida (a que muda pisca) */
const LG_I = {
  dice:'<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1.2"/><circle cx="15" cy="15" r="1.2"/><circle cx="15" cy="9" r="1.2"/><circle cx="9" cy="15" r="1.2"/>',
  pen:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>', vote:'<path d="M5 12.5l4.5 4.5L19 7.5"/>', eye:'<path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z"/><circle cx="12" cy="12" r="3"/>',
  card:'<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M9 8h6M9 12h6M9 16h3"/>', hand:'<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12m0-1V4.5a1.5 1.5 0 0 1 3 0V12m0-1.5V6a1.5 1.5 0 0 1 3 0v8a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L3.5 14a1.5 1.5 0 0 1 2.4-1.8L8 14"/>',
  letter:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 16l3-8 3 8M10 13.5h4"/>', stop:'<path d="M8 3h8l5 5v8l-5 5H8l-5-5V8z"/>', fish: FISH,
  clock:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/>', star:'<path d="M12 3l2.4 5 5.6.8-4 3.9.9 5.5L12 15.6 7.1 18.2l.9-5.5-4-3.9 5.6-.8z"/>', rep:'<path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/>',
  list:'<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>', scale:'<path d="M12 3v18M5 7h14M5 7l-3 6a3 3 0 0 0 6 0zM19 7l-3 6a3 3 0 0 0 6 0z"/>', gift:'<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12M12 8S10 3 7.5 4.5 9 8 12 8zm0 0s2-5 4.5-3.5S15 8 12 8z"/>',
  pause:'<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>',
  bag:'<path d="M8 6c0-2 2-3 4-3s4 1 4 3"/><path d="M7 6h10l2 5v7a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-7z"/><path d="M9 6l3 3 3-3"/>'};
function loungeArt(mode){
  if (mode === 'senha') return ssArt();
  if (mode === 'con') return `<div class="lg-art lg-dice">${[0, 1, 2, 3, 4].map(k => `<i style="--c:var(--x${k});--r:${[-12, 7, -4, 10, -8][k]}deg;--d:${k * 90}ms">${cxIcon(CX_COL[k].d[0][(k * 2 + 1) % 6][0])}</i>`).join('')}</div>`;
  if (mode === 'rabisco') return `<div class="lg-art lg-rs"><i style="--r:-9deg;--d:0ms">${svg('<path d="M5 17c2-8 4-8 5-3s3 3 5-4 3-2 4 0"/>', 2.2)}</i><i style="--r:4deg;--d:110ms"><b>?</b></i><i style="--r:11deg;--d:220ms">${svg('<circle cx="12" cy="12" r="7"/><path d="M9 10h.01M15 10h.01M9 14c1.5 2 4.5 2 6 0"/>', 2)}</i></div>`;
  if (mode === 'fluxo') return `<div class="lg-art lg-fish">${[[0, 0], [1, 18], [2, -14], [3, 10], [4, -2]].map(([k, y]) => `<i class="${k === 3 ? 'rev' : ''}" style="--y:${y}px;--d:${k * 110}ms;--x:${k * 16 - 32}px">${svg(FISH, 1.7)}</i>`).join('')}</div>`;
  return `<div class="lg-art lg-lets">${['A', 'D', 'Z'].map((L, k) => `<i style="--r:${[-9, 4, 11][k]}deg;--d:${k * 110}ms">${L}</i>`).join('')}<i class="stp" style="--d:360ms">STOP</i></div>`;
}
function loungeInfo(mode){
  if (mode === 'senha') return ssLounge();
  const cfg = G.cfg, B = s => `<b>${s}</b>`;
  if (mode === 'rabisco'){
    const n = gPlayers().length, S = rsPages(Math.max(2, n), cfg.maxp), sc = cfg.score;
    return {name:'Rabisco Sem Fio', tag:'Desenhe, passe adiante, adivinhe',
      goal:`Rir vendo no que a palavra virou. ${sc === 'none' ? 'Sem placar: o que vale é a história.' : `Quem ${B('desenha bem')} e ${B('adivinha melhor')} faz mais pontos.`}`,
      steps:[[cfg.src === 'bag' ? 'bag' : 'card', cfg.src === 'bag' ? 'Cada um coloca palavras no saco preto; elas são sorteadas entre todos, sem repetir.' : cfg.src === 'cards' ? 'Cada um tira uma carta do jogo; o app rola o dado e a pessoa digita a palavra.' : 'Cada um recebe uma palavra secreta de uma carta do app.'], ['pen', 'Cada um fica com o próprio celular e desenha na lousa. Os cadernos viajam pelo app.'], ['eye', 'Quem recebe o desenho dá um palpite; o próximo desenha o palpite, e assim por diante. No fim, os cadernos são abertos em cartões, um a um.']],
      rules:[['src', cfg.src === 'bag' ? 'bag' : 'card', cfg.src === 'bag' ? `${B('Saco preto')}: ${B(cfg.bagN + (cfg.bagN === 1 ? ' palavra' : ' palavras'))} de cada jogador` : cfg.src === 'cards' ? (cfg.pick === 'dice' ? `${B('Cartas do jogo')}: o app rola o dado, vale a palavra daquele número` : `${B('Cartas do jogo')}: cada um escolhe uma palavra da carta`) : `${B('Banco do app')}: ${cfg.pick === 'dice' ? 'um dado sorteia uma das 6 palavras' : 'cada um escolhe uma das 6 palavras'}`],
        ['swap', 'rep', cfg.swaps ? `${B(cfg.swaps + (cfg.swaps === 1 ? ' troca' : ' trocas'))} de palavra por rodada` : `${B('Sem trocas')} de palavra`],
        ['rounds', 'dice', `${B(cfg.rounds + (cfg.rounds === 1 ? ' rodada' : ' rodadas'))} · ${B(S + ' páginas')} por caderno com ${n} ${n === 1 ? 'jogador' : 'jogadores'}`],
        ['time', 'clock', `Desenho: ${B(cfg.dt ? fmtT(cfg.dt * 1000) : 'sem tempo')} · palpite: ${B(cfg.gt ? fmtT(cfg.gt * 1000) : 'sem tempo')}`],
        ['pts', 'star', sc === 'comp' ? `Pontos: ${B('competitiva')}, palpite e desenho certos valem 1` : sc === 'friend' ? `Pontos: ${B('amistosa')}, o dono escolhe os favoritos` : `${B('Sem pontos')}, só diversão`],
        ['rev', 'eye', (cfg.revBy === 'host' ? `Revelação: ${B('o anfitrião')} vira os cartões` : `Revelação: ${B('o dono')} vira os cartões do próprio caderno`) + `, palavra secreta ${B(cfg.wordAt === 'first' ? 'no começo' : 'no final')}`]]};
  }
  if (mode === 'con'){
    const t = cfg.time ? fmtT(cfg.time * 1000) : null;
    return {name:'Conexões', tag:'Ligue dois conceitos e combine com a mesa',
      goal:`Fazer mais pontos achando o que liga cada par de conceitos. Pensar ${B('igual a alguém')} vale mais.`,
      steps:[['dice', cfg.roll === 'deck' ? 'O anfitrião sorteia 5 cartas de cores. Cada dupla de cores forma um par de conceitos: 10 pares por rodada.' : 'O anfitrião rola 5 dados de cores. Cada dupla de cores forma um par de conceitos: 10 pares por rodada.'], ['pen', 'Escreva uma conexão para cada par, algo que tenha a ver com os dois conceitos.'], ['vote', 'Na revelação, a mesa decide se vale. Resposta igual à de alguém é match: 2 pontos para cada.']],
      rules:[['rounds', 'dice', `${B(cfg.rounds + (cfg.rounds === 1 ? ' rodada' : ' rodadas'))} · ${cfg.rounds * 10} conexões por pessoa`],
        ['time', 'clock', t ? `${B(t)} para escrever as 10 conexões` : `${B('Sem limite')} de tempo para escrever`],
        ['pts', 'star', `Aprovada ${B('1 pt')} · match ${B('2 pts para cada')} · recusada ${B('sem pontos')}`],
        ['rep', 'rep', cfg.rep === 'free' ? `Pode ${B('repetir')} a mesma conexão em pares diferentes` : `Cada conexão ${B('vale uma vez')} por jogador na partida`],
        ['vote', 'vote', cfg.vote === 'contest' ? `A resposta vale se a maioria ${B('não contestar')} em 5 s` : `Votação ${B('Vale / Não vale')} a cada resposta revelada`],
        ['rev', 'eye', cfg.rev === 'tap' ? `${B('Cada um revela')} a sua resposta na vez` : `Revelação ${B('automática')}, uma resposta depois da outra`],
        ['lay', 'list', cfg.lay === 'hand' ? `Escrita ${B('um par por vez')}, em cartas` : cfg.lay === 'one' ? `Escrita ${B('um par por vez')}, com os conceitos em destaque` : `Escrita ${B('em lista')}, os 10 pares juntos`]]};
  }
  if (mode === 'fluxo'){
    const rm = revModeNow(), rv = rvlNow();
    return {name:'Segue o Fluxo', tag:'Pense como a maioria',
      goal:`Terminar com ${B('menos peixes')}. Quem escreve a resposta da maioria segue o fluxo e não pega peixe.`,
      steps:[['card', 'Alguém lê a pergunta da carta em voz alta.'], ['pen', 'Cada um escreve na lousa a resposta que acha que a maioria vai dar.'], ['fish', 'Todos mostram. Quem fugiu do fluxo pega peixe do cardume; quando ele acaba, vence quem tiver menos.']],
      rules:[['pool', 'fish', `Cardume de ${B(cfg.pool + ' peixes')}`],
        ['rev', 'hand', rm === 'timer' ? `${B('Tempo igual')} para todos; quando acaba, todos mostram` : rm === 'each' ? `${B('Cada um mostra')} quando quiser; o anfitrião confere` : `Cada um toca em ${B('Pronto')}; com todos prontos, todos mostram`],
        rm !== 'each' && ['rvl', 'eye', `Na hora de mostrar: ${B({count:'contagem de 3 s', now:'direto, sem contagem', host:'o anfitrião vira todos'}[rv] || 'contagem')}`],
        ['uniq2', 'star', cfg.uniq2 ? `Resposta que só você deu leva ${B('2 peixes')}` : `Fugiu do fluxo: ${B('1 peixe')}, mesmo sozinho`],
        ['tie', 'scale', `Empate na resposta mais comum: ${B(cfg.tie === 'all' ? 'todos levam peixe' : 'ninguém leva peixe')}`],
        ['inter', 'pause', cfg.inter !== false ? `${B('Intervalo')} com o placar entre as rodadas` : `Rodadas ${B('seguidas')}, sem intervalo`]].filter(Boolean)};
  }
  const nc = stopCats().length, out = lettersOut().length, rule = cfg.rule || 'normal', pm = (cfg.review || 'cat') === 'player';
  return {name:'Adedonha', tag:'Uma letra, várias categorias, um STOP',
    goal:`Somar mais pontos preenchendo as categorias com a letra sorteada. Resposta que ${B('só você deu')} vale mais.`,
    steps:[['letter', 'O app sorteia uma letra.'], ['pen', 'Preencha cada categoria com uma palavra que comece com ela.'], ['stop', 'Quem completar tudo pode gritar STOP. Depois a mesa confere e vota as respostas.']],
    rules:[['cats', 'list', `${B(nc + (nc === 1 ? ' categoria' : ' categorias'))} entrando até agora${cfg.ncat ? ` (máximo ${cfg.ncat})` : ''}`],
      ['lets', 'letter', `${B((26 - out) + ' letras')} no sorteio`],
      ['time', 'clock', cfg.time ? `${B(fmtT(cfg.time * 1000))} por rodada` : `Rodada ${B('sem tempo')}: termina no STOP`],
      ['pts', 'star', `Resposta única ${B(cfg.uniq + ' pts')} · repetida ${B(cfg.rep + ' pts')}`],
      rule !== 'normal' && ['rule', 'rep', rule === 'zero' ? `Repetiu resposta de outra rodada: ${B('zera')}` : `Bônus de criatividade: ${B('+' + (cfg.bonus || 3))}`],
      ['rev', 'vote', pm ? `Correção ${B('uma resposta por vez')}, com votação` : `Correção em ${B('lista por categoria')}`],
      ['swap', 'rep', cfg.swapMax ? `${B(cfg.swapMax + (cfg.swapMax === 1 ? ' troca' : ' trocas'))} de letra por partida` : `Trocas de letra ${B('ilimitadas')}`]].filter(Boolean)};
}
function loungeHTML(mode, extra){
  const L = loungeInfo(mode), ids = gPlayers().map(r => r.id);
  return `<div class="lounge" data-lg="${mode}">
    <div class="lg-hero">${loungeArt(mode)}<div class="lg-ht"><b class="lg-name">${L.name}</b><span class="lg-tag">${L.tag}</span></div><p class="lg-goal">${L.goal}</p></div>
    ${extra || ''}
    <div class="lg-sec">Como se joga</div>
    <ol class="lg-steps">${L.steps.map(([ic, t], i) => `<li style="--d:${200 + i * 80}ms"><span class="lg-n">${i + 1}</span><p>${t}</p></li>`).join('')}</ol>
    <div class="lg-sec">Regras desta partida</div>
    <ul class="lg-rules">${L.rules.map(([k, ic, t]) => `<li data-lgk="${k}"><span class="lg-ic">${svg(LG_I[ic], 1.9)}</span><p>${t}</p></li>`).join('')}</ul>
    <div class="lg-who"><span class="lg-avs">${ids.slice(0, 8).map(id => avChip(id)).join('')}${ids.length > 8 ? `<i>+${ids.length - 8}</i>` : ''}</span><span>${ids.length} na sala · <b class="lg-wait">o anfitrião está preparando</b></span></div>
    <div class="f-sub" style="text-align:center;margin-top:0">Alguma regra devia ser outra? Fale agora: o anfitrião ainda pode mudar.</div>
  </div>`;
}
/* regra que o anfitrião acabou de mudar: pisca para quem está lendo */
function loungeSync(){
  const box = modeEl.querySelector('.lounge'); if (!box){ MV.lgPrev = null; return; }
  const now = {}; box.querySelectorAll('[data-lgk]').forEach(li => { now[li.dataset.lgk] = li.textContent; });
  const prev = MV.lgPrev, same = prev && prev.mode === box.dataset.lg;
  if (same) box.querySelectorAll('[data-lgk]').forEach(li => { const k = li.dataset.lgk; if (prev.t[k] !== undefined && prev.t[k] !== now[k]){
    li.classList.add('chg'); li.animate([{transform:'scale(1.035)', backgroundColor:'rgba(255,173,42,.24)'}, {transform:'none', backgroundColor:'rgba(255,173,42,0)'}], {duration:1600, easing:'cubic-bezier(.2,.8,.3,1)'}); } });
  MV.lgPrev = {mode: box.dataset.lg, t: now};
}
function fluxoHTML(){
  const host = NET.role === 'host', n = gPlayers().length;
  if (G.phase === 'setup' && !host) return `${mHead('Preparação', 'o anfitrião ajusta as regras')}<div class="mb">${loungeHTML('fluxo')}</div><div class="mf"><span class="mwait">O anfitrião começa</span></div>`;
  if (G.phase === 'setup') return `${mHead('Segue o Fluxo', 'preparação')}<div class="mb">
    ${host ? '' : `<div class="mstate"><b>Preparando a partida</b><span>O anfitrião está escolhendo as regras. Quando ele tocar em Começar, escreva na lousa a resposta que você acha que a maioria vai dar.</span></div>`}
    <div class="mrules"><p>Alguém lê a pergunta da carta. Cada um escreve na lousa a resposta que acha que <b>a maioria</b> vai dar.</p>
    <p>Quem fugiu do fluxo pega peixe do cardume. Quando o cardume acaba, vence quem tiver <b>menos peixes</b>.</p></div>
    <div class="mgt">Rodada</div><div class="mgroup">
    <div class="mrow col"><span>Como cada rodada termina</span>${host ? seg('frev', [['together','Pronto'],['timer','Com tempo'],['each','Cada um']], revModeNow()) : `<b>${{together:'cada um toca em Pronto; quando todos estiverem prontos, contagem e todos mostram', timer:'tempo igual para todos; quando acaba, todos mostram', each:'cada um mostra quando quiser; o anfitrião confere'}[revModeNow()]}</b>`}</div>
    ${host && revModeNow() === 'timer' ? `<div class="mrow"><span>Tempo para pensar</span>${stepper('ftime', S.g.timerDur, fmtT(S.g.timerDur * 1000))}</div>` : ''}
    ${revModeNow() !== 'each' ? `<div class="mrow col"><span>Na hora de revelar</span>${host ? seg('rvl', [['count','Contagem'],['now','Direto'],['host','Anfitrião vira']], rvlNow()) : `<b>${RVL_LB[rvlNow()]}</b>`}</div><div class="mdesc">${RVL_TX[rvlNow()]}</div>
    <div class="mrow col"><span>Efeito ao aparecer</span>${host ? seg('rvlfx', [['own','Transição de cada um'],['card','Virar carta']], rvlFxNow()) : `<b>${rvlFxNow() === 'card' ? 'virar carta' : 'transição de cada um'}</b>`}</div><div class="mdesc">${RVLFX_TX[rvlFxNow()]}</div>` : ''}
    </div><div class="mgt">Peixes</div><div class="mgroup">
    <div class="mrow"><span>Peixes no cardume</span>${host ? stepper('pool', G.cfg.pool) : `<b>${G.cfg.pool}</b>`}</div>
    <div class="mdesc">${fishHint(n)}${host && G.cfg.pool !== fishSuggest(n) ? ` <button class="lnk" data-m="fishsug">Usar ${fishSuggest(n)}</button>` : ''}</div>
    <div class="mrow"><span>Resposta única leva 2 peixes (opcional)</span>${host ? tg('data-mtg="uniq2"', G.cfg.uniq2) : `<b>${G.cfg.uniq2 ? 'sim' : 'não'}</b>`}</div>
    </div><div class="mgt">Partida</div><div class="mgroup">
    <div class="mrow"><span>Intervalo entre rodadas</span>${host ? tg('data-mtg="inter"', G.cfg.inter !== false) : `<b>${G.cfg.inter !== false ? 'sim' : 'não'}</b>`}</div>
    <div class="mdesc">Mostra o placar e só libera a lousa quando o anfitrião começar a próxima rodada.</div>
    <div class="mrow col"><span>Empate na resposta mais comum</span>${host ? seg('mtie', [['none','Ninguém leva'],['all','Todos levam']], G.cfg.tie) : `<b>${G.cfg.tie === 'all' ? 'todos levam peixe' : 'ninguém leva peixe'}</b>`}</div>
    </div>
    ${host ? `<div class="mgroup" style="margin-top:14px"><button class="mlink press" data-m="tlook"><span>Som e visual do tempo</span><span>›</span></button></div>` : ''}</div>
    <div class="mf">${host ? `<button class="nbtn press" data-m="end">Sair do modo</button><button class="nbtn pri press" data-m="start">Começar</button>` : '<span class="mwait">O anfitrião começa</span>'}</div>`;
  if (G.phase === 'judge'){
    const flow = fluxoFlow(), f = fluxoFish(), all = gAll(), fg = flow >= 0 ? G.groups[flow] : null;
    const order = G.groups.map((g, i) => i).sort((a, b) => (b === flow) - (a === flow) || G.groups[b].ids.length - G.groups[a].ids.length);
    const out = all.reduce((t, id) => t + (f[id] || 0), 0);
    // o que cada grupo leva (o anfitrião ainda pode mudar uma pessoa tocando no peixe dela)
    const gOut = (g, gi) => flow < 0 ? (G.cfg.tie === 'all' ? 1 : 0) : gi === flow ? 0 : (G.cfg.uniq2 && g.ids.length === 1 ? 2 : 1);
    const pill = v => v ? `<span class="gpts fish">+${v} ${svg(FISH, 1.8)}</span>` : `<span class="gpts ${flow >= 0 ? 'ok' : 'zero'}">${flow >= 0 ? 'no fluxo' : 'sem peixe'}</span>`;
    const chip = (id, dv) => { const v = f[id] || 0, ov = v !== dv;
      return `${avChip(id)}<span>${esc(gName(id))}${gOnline(id) ? '' : ' <small>saiu</small>'}</span>${host ? `<b class="fs ${v ? '' : 'z'} ${ov ? 'ov' : ''}" data-fov="${id}">${v ? svg(FISH, 1.8) + (v > 1 ? '×' + v : '') : '0'}</b>` : ov ? `<b class="fs ov">${v ? svg(FISH, 1.8) + (v > 1 ? '×' + v : '') : '0'}</b>` : ''}`; };
    const why = !G.groups.length ? 'Ninguém respondeu nesta rodada.' : G.groups.every(g => g.ids.length < 2) ? 'Cada um escreveu uma coisa diferente.' : 'Deu empate entre as respostas mais comuns.';
    const inG = new Set(G.groups.flatMap(g => g.ids)), miss = all.filter(id => !inG.has(id));
    return `${mHead('Conferência', `rodada ${G.round} · ${G.left} no cardume`)}<div class="mb">
      <div class="fhero ${fg ? 'ok' : 'none'}">
        <svg class="fh-wave" viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 34 Q50 14 100 34 T200 34 T300 34 T400 34 V60 H0z"/><path d="M0 42 Q50 24 100 42 T200 42 T300 42 T400 42 V60 H0z"/></svg>
        ${fg ? `<small>O fluxo foi</small><b class="fh-w">${esc(fg.label)}</b>
          <span class="fh-n">${fg.ids.length === all.length ? '<b>Mesa afinada!</b> Todo mundo pensou igual' : `<b>${fg.ids.length}</b> de ${all.length} seguiram o fluxo`}</span>
          <div class="fh-av">${fg.ids.map((id, i) => `<i style="--d:${(450 + i * 70)}ms">${avChip(id)}</i>`).join('')}</div>`
        : `<small>Rodada ${G.round}</small><b class="fh-w">Sem fluxo!</b><span class="fh-n">${why} ${G.cfg.tie === 'all' ? 'Todos levam 1 peixe.' : 'Ninguém leva peixe.'}</span>`}
        <div class="fh-pool">${svg(FISH, 1.8)}<span>${out ? `<b>${out}</b> ${out === 1 ? 'peixe sai' : 'peixes saem'} do cardume nesta rodada` : 'Nenhum peixe sai do cardume nesta rodada'}</span></div>
      </div>
      <div class="sec-t" style="margin-top:18px">Respostas <small>${G.groups.length}</small></div>
      <div class="groups">${order.map((gi, k) => { const g = G.groups[gi], dv = gOut(g, gi);
        const target = host && (MV.sel || (MV.mfrom != null && MV.mfrom !== gi));
        return `<div class="grp ${gi === flow ? 'flow' : ''} ${target ? 'target' : ''} ${MV.mfrom === gi ? 'from' : ''}" data-grp="${gi}" style="--d:${(fg ? 650 : 400) + k * 80}ms">
          <div class="ghd"><div class="glab">${esc(g.label)}</div>${pill(dv)}</div>
          <div class="gmem">${g.ids.map(id => `<button class="gp press ${MV.sel === id ? 'sel' : ''}" data-gp="${id}">${chip(id, dv)}</button>`).join('')}</div>
          ${host && !MV.sel && MV.mfrom == null && G.groups.length > 1 ? `<div class="gacts">${flow >= 0 && gi !== flow ? `<button class="gbtn pri press" data-gmerge="${gi}" data-to="${flow}">É igual ao fluxo</button>` : ''}<button class="gbtn press" data-gjoin="${gi}">Juntar com…</button></div>` : ''}</div>`; }).join('')}
        ${host && MV.sel ? `<div class="grp new" data-grp="new"><div class="glab">Separar em outro grupo</div></div>` : ''}
        ${miss.length ? `<div class="grp miss" style="--d:${(fg ? 650 : 400) + order.length * 80}ms"><div class="ghd"><div class="glab">Sem resposta</div></div><div class="gmem">${miss.map(id => `<span class="gp">${chip(id, 0)}</span>`).join('')}</div></div>` : ''}</div>
      ${host && (MV.sel || MV.mfrom != null) ? `<div class="mhint">${MV.sel ? `Mover <b>${esc(gName(MV.sel))}</b>: toque no grupo certo` : `Juntar <b>${esc(G.groups[MV.mfrom] ? G.groups[MV.mfrom].label : '')}</b>: toque no grupo com a mesma resposta`} <button class="lnk" data-m="cancelsel">cancelar</button></div>` : ''}
      <div class="f-sub">${host ? 'Respostas iguais (sem contar acento, maiúscula e plural) já vêm juntas. Parecidas: “É igual ao fluxo” ou “Juntar com…”. Toque num nome para mover só aquela pessoa e no peixe para ajustar.' : 'Discordou de algum grupo? Peça revisão e combinem em voz alta: o anfitrião ajusta.'}</div>
      <div class="sec-t" style="margin-top:18px">Placar depois desta rodada ${host ? `<button class="lnk" data-m="fadjt">${MV.fadj ? 'pronto' : 'ajustar'}</button>` : ''}</div>
      ${fishTable(f, host && MV.fadj)}</div>
      <div class="mf">${host ? `<button class="nbtn pri press" data-m="confirm">Confirmar peixes</button>` : `<button class="nbtn press" data-m="dispute">Pedir revisão</button>`}</div>`;
  }
  if (G.phase === 'break'){
    const rows = gAll().map(id => ({id, f: G.fish[id] || 0})).sort((a, b) => a.f - b.f);
    const last = (G.hist || [])[G.hist ? G.hist.length - 1 : 0], lf = (last && last.f) || {};
    return `${mHead('Intervalo', `${G.left} peixes no cardume`)}<div class="mb mcenter">
      <div class="rcard"><span>Próxima</span><b>Rodada ${G.round}</b><i>${svg(FISH, 1.8)} ${G.left} de ${G.cfg.pool} no cardume</i></div>
      <div class="pool fpool"><span style="--p:${Math.max(0, G.left / G.cfg.pool * 100).toFixed(1)}%"></span></div>
      <div class="rhint">${host ? 'Leia a próxima carta e toque em começar quando a mesa estiver pronta.' : 'Aguarde o anfitrião ler a próxima carta.'}</div>
      <div class="stab" style="width:100%;max-width:420px">${rows.map((x, i) => `<div class="srow pvok ${x.id === myId() ? 'me' : ''}" data-pv="${x.id}" style="--d:${i * 70}ms"><span class="pos">${i + 1}</span>${avChip(x.id)}<span class="sn">${esc(gName(x.id))}</span>${lf[x.id] ? `<i class="fgot" style="--d:${500 + i * 70}ms">+${lf[x.id]}</i>` : ''}<b class="st">${svg(FISH, 1.8)}${x.f}</b></div>`).join('')}</div>
</div>
      <div class="mf">${host ? `<button class="nbtn press" data-m="undo">Corrigir anterior</button><button class="nbtn pri press" data-m="nextround">Começar rodada ${G.round}</button>` : '<span class="mwait">O anfitrião começa a próxima rodada</span>'}</div>`;
  }
  if (G.phase === 'end'){
    const ids = gAll(), rows = ids.map(id => ({id, f: G.fish[id] || 0})).sort((a, b) => a.f - b.f);
    return `${mHead('O cardume acabou!', `${G.round} rodadas`)}<div class="mb">
      ${cerHTML(rows.map(x => ({id: x.id, s: -x.f, v: `${x.f} ${x.f === 1 ? 'peixe' : 'peixes'}`})))}${awardsHTML(fluxoAwards())}</div>
      <div class="mf">${host ? `${G.hist && G.hist.length ? '<button class="nbtn press" data-m="undo">Corrigir</button>' : ''}<button class="nbtn press" data-m="end">Sair do modo</button><button class="nbtn pri press" data-m="again">Nova partida</button>` : '<span class="mwait">Boa partida!</span>'}</div>`;
  }
  return '';
}
/* ---------- fim de jogo: cerimônia do pódio e destaques (Adedonha e Segue o Fluxo) ---------- */
const CROWN_C = {g:['#fff2b0','#e8a810'], s:['#ffffff','#9aa3ad'], b:['#ffd2a8','#a85a22']};
function crownSVG(k, sz){ const [a, b] = CROWN_C[k];
  return `<svg class="crown" viewBox="0 0 24 24" width="${sz}" height="${sz}" aria-hidden="true"><defs><linearGradient id="cr${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 10H5z" fill="url(#cr${k})" stroke="rgba(0,0,0,.45)" stroke-width=".9" stroke-linejoin="round"/><circle cx="3" cy="8" r="1.3" fill="${a}"/><circle cx="21" cy="8" r="1.3" fill="${a}"/><circle cx="12" cy="5" r="1.4" fill="${a}"/></svg>`; }
/* rows: do melhor para o pior, {id, s (número que ordena), v (texto)} */
function cerHTML(rows){
  (MV.cerAt || (MV.cerAt = {})); if (!MV.cerAt[G.v0]) MV.cerAt[G.v0] = performance.now() - Math.max(0, Math.min(9000, G.v0 > 1e12 ? hostNow() - G.v0 : 0)); // pelo relógio do anfitrião: celular e TV começam juntos
  const el = performance.now() - MV.cerAt[G.v0], still = el > 9000;
  const rk = rows.map((r, i) => rows.findIndex(o => o.s === r.s) + 1);
  const tie = rows[1] && rk[1] === 1;
  const col = (i, k0, cls, crown, av) => { const r = rows[i]; if (!r) return ''; const k = 'gsb'[Math.min(2, rk[i] - 1)];
    return `<div class="cer-col pvok ${cls} p${'gsb'.indexOf(k) + 1} ${r.id === myId() ? 'me' : ''}" data-pv="${r.id}"><span class="cer-crw">${crownSVG(k, crown)}</span>${i === 0 ? `<span class="cer-ttl">${tie ? 'EMPATE NO 1º LUGAR' : '1º LUGAR'}</span>` : ''}
      <span class="cer-av" style="--av:${av}px">${r.av || avChip(r.id)}</span><b class="cer-nm">${r.nm || esc(gName(r.id))}</b><span class="cer-pt" data-cer="${i}" data-n="${r.s}" data-txt="${esc(r.v)}">${still ? esc(r.v) : ''}</span><div class="cer-ped"><span>${rk[i]}</span></div></div>`; };
  const tw = [[-96,-40,.0],[92,-60,.4],[-70,40,.8],[104,22,.2],[0,-96,.6],[-120,-90,1]].map(([x, y, d]) => `<i class="cer-tw" style="--x:${x}px;--y:${y}px;--w:${d}s"></i>`).join('');
  return `<div class="cer ${still ? 'still' : ''}" data-sig="cer${G.v0}" style="--el:-${Math.round(el)}ms">
    <div class="cer-st"><div class="cer-rays"></div><div class="cer-flash"></div>
      <div class="cer-pod">${col(1, 's', 'c2', 30, 54)}${col(0, 'g', 'c1', 44, 74).replace('<span class="cer-av"', tw + '<span class="cer-av"')}${col(2, 'b', 'c3', 26, 48)}</div>
      <div class="cer-dim"></div><div class="cer-drum">${tie ? 'Deu empate no topo…' : 'E o 1º lugar vai para…'}</div></div>
    ${rows.length > 3 ? `<div class="cer-list">${rows.slice(3).map((x, i) => `<div class="cer-row ${x.id === myId() ? 'me' : ''}" style="--d:${(4.7 + i * .12).toFixed(2)}s"><span class="pos">${rk[i + 3]}</span>${x.av || avChip(x.id)}<b>${x.nm || esc(gName(x.id))}</b><i>${esc(x.v)}</i></div>`).join('')}</div>` : ''}
  </div>`;
}
const AW_I = {star:'<path d="M12 3l2.4 5 5.6.8-4 3.9.9 5.5L12 15.6 7.1 18.2l.9-5.5-4-3.9 5.6-.8z"/>', stop:'<path d="M8 3h8l5 5v8l-5 5H8l-5-5V8z"/><path d="M9 12h6"/>', two:'<circle cx="9" cy="12" r="5"/><circle cx="15" cy="12" r="5"/>',
  bolt:'<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>', target:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/>', blank:'<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M9 9h6"/>', up:'<path d="M4 17l6-6 4 4 6-7"/><path d="M14 8h6v6"/>',
  gold:'<circle cx="12" cy="9" r="6"/><path d="M8.5 14 7 21l5-3 5 3-1.5-7"/>', disc:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="M12 3a9 9 0 0 1 9 9"/>', long:'<path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4"/>',
  fish:'<path d="M3 12c3-5 10-6 14-2l4-3v10l-4-3c-4 4-11 3-14-2z"/>', wave:'<path d="M2 12c2.5-3 5-3 7.5 0s5 3 7.5 0 3.5-3 5 0"/><path d="M2 17c2.5-3 5-3 7.5 0s5 3 7.5 0 3.5-3 5 0"/>', wolf:'<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/>', table:'<circle cx="12" cy="12" r="3"/><circle cx="5" cy="7" r="2"/><circle cx="19" cy="7" r="2"/><circle cx="5" cy="17" r="2"/><circle cx="19" cy="17" r="2"/>'};
const vez = v => v === 1 ? 'vez' : 'vezes';
/* destaques: curiosidades da partida; o sorteio muda quais aparecem a cada jogo */
function pickAwards(list){
  let h = (G.v0 || 1) % 2147483647; const rnd = () => (h = h * 16807 % 2147483647) / 2147483647;
  return list.filter(Boolean).map(a => [rnd(), a]).sort((a, b) => a[0] - b[0]).map(x => x[1]).slice(0, 4);
}
function topOf(ids, f, min){ let best = -Infinity, w = []; ids.forEach(id => { const v = f(id); if (v > best){ best = v; w = [id]; } else if (v === best) w.push(id); }); return best >= (min || 1) && w.length === 1 ? {id: w[0], v: best} : null; }
function stopAwards(){
  const st = G.stats || {}, ids = Object.keys(st), A = (k, c, t, icon, d, min) => { const w = topOf(ids, id => k === 'long' ? (st[id].long || '').length : st[id][k] || 0, min); return w && {c, t, icon, who:[w.id], d: d(w.v, w.id)}; };
  return pickAwards([
    A('uq', '#57e389', 'Mais original', 'star', v => `${v} respostas que ninguém mais deu`, 2),
    A('stop', '#ff5470', 'Dedo no STOP', 'stop', v => `gritou STOP ${v} ${vez(v)}`),
    A('same', '#5b8cff', 'Sintonia', 'two', v => `escreveu igual aos outros ${v} ${vez(v)}`, 2),
    A('fast', '#ffad2a', 'Relâmpago', 'bolt', v => `completou tudo primeiro ${v} ${vez(v)}`),
    A('ann', '#ff8a3d', 'Alvo da mesa', 'target', v => `teve ${v} ${v === 1 ? 'resposta anulada' : 'respostas anuladas'}`),
    A('blank', '#a8a39a', 'Deu branco', 'blank', v => `deixou ${v} em branco`, 2),
    A('best', '#ffcf3f', 'Rodada de ouro', 'gold', v => `fez ${v} pontos numa rodada só`, 20),
    A('climb', '#3fb6ff', 'Virada', 'up', v => `subiu ${v} ${v === 1 ? 'posição' : 'posições'} numa rodada`),
    A('bon', '#ffcf3f', 'Criatividade', 'star', v => `ganhou bônus ${v} ${vez(v)}`),
    A('zero', '#ff6b6b', 'Disco arranhado', 'disc', v => `repetiu resposta ${v} ${vez(v)}`),
    A('long', '#b77dff', 'Palavra mais longa', 'long', (v, id) => `“${st[id].long}”, ${v} letras`, 8)
  ]);
}
function fluxoAwards(){
  const H = G.hist || [], ids = gAll(), c = {flow:{}, alone:{}}, pair = {}; let table = 0;
  H.forEach(h => { if (h.groups.length === 1 && h.groups[0].ids.length > 1) table++;
    h.groups.forEach(g => { g.ids.forEach(id => { if (!h.f[id]) c.flow[id] = (c.flow[id] || 0) + 1; if (g.ids.length === 1) c.alone[id] = (c.alone[id] || 0) + 1; });
      for (let i = 0; i < g.ids.length; i++) for (let j = i + 1; j < g.ids.length; j++){ const k = [g.ids[i], g.ids[j]].sort().join(' '); pair[k] = (pair[k] || 0) + 1; } }); });
  const A = (m, cc, t, icon, d, min) => { const w = topOf(ids, id => m[id] || 0, min); return w && {c: cc, t, icon, who:[w.id], d: d(w.v)}; };
  const pk = Object.keys(pair).sort((a, b) => pair[b] - pair[a]), p0 = pk[0], p1 = pk[1];
  return pickAwards([
    A(c.flow, '#57e389', 'No fluxo', 'wave', v => `seguiu o fluxo em ${v} ${v === 1 ? 'rodada' : 'rodadas'}`, 2),
    A(c.alone, '#b77dff', 'Lobo solitário', 'wolf', v => `foi a única resposta ${v} ${vez(v)}`),
    A(G.fish || {}, '#3fb6ff', 'Rede cheia', 'fish', v => `pegou ${v} peixes`, 2),
    p0 && pair[p0] >= 2 && (!p1 || pair[p1] < pair[p0]) ? {c:'#ff5470', t:'Mesma onda', icon:'two', who: p0.split(' '), d: `pensaram igual ${pair[p0]} vezes`} : null,
    table ? {c:'#ffad2a', t:'Mesa afinada', icon:'table', who:[], d: `todo mundo pensou igual ${table} ${vez(table)}`} : null
  ]);
}
function conAwards(){
  const c = G, st = c.cst || {}, ids = Object.keys(st), A = (k, cc, t, icon, d, min) => { const w = topOf(ids, id => k === 'long' ? (st[id].long || '').length : st[id][k] || 0, min); return w && {c: cc, t, icon, who:[w.id], d: d(w.v, w.id)}; };
  const mate = Object.entries(c.mates || {}).sort((x, y) => y[1] - x[1]), m0 = mate[0], m1 = mate[1];
  const fixed = [
    // as histórias da partida vêm primeiro; as curiosidades por pessoa se revezam a cada jogo
    m0 && m0[1] >= 2 && (!m1 || m1[1] < m0[1]) ? {c:'#ff5470', t:'Almas gêmeas', icon:'two', who: m0[0].split('|'), d: `deram match juntos em ${m0[1]} pares`} : null,
    c.big && c.big.who.length >= 3 ? {c:'#ffad2a', t:'Maior match', icon:'table', who: c.big.who, d: `“${c.big.t}” para ${c.big.lbl}`} : null,
    c.table ? {c:'#ffcf3f', t:'Mesa afinada', icon:'table', who:[], d: `todo mundo escreveu igual ${c.table} ${vez(c.table)}`} : null,
    c.best ? {c:'#57e389', t:'Ninguém pensou nisso', icon:'star', who:[c.best.id], d: `“${c.best.t}” para ${c.best.lbl}`} : null
  ].filter(Boolean).slice(0, 2);
  const rest = pickAwards([
    A('m', '#b77dff', 'Telepata', 'two', v => `deu match ${v} ${vez(v)}`, 2),
    A('solo', '#57e389', 'Pensa diferente', 'star', v => `${v} respostas que mais ninguém deu`, 3),
    A('bad', '#ff6b6b', 'Viajou na maionese', 'disc', v => `teve ${v} ${v === 1 ? 'resposta recusada' : 'respostas recusadas'}`),
    A('blank', '#a8a39a', 'Deu branco', 'blank', v => `deixou ${v} ${v === 1 ? 'par' : 'pares'} sem resposta`, 2),
    A('vn', '#ff8a3d', 'Juiz rigoroso', 'stop', v => `votou “não vale” ${v} ${vez(v)}`, 2),
    A('vy', '#3fb6ff', 'Coração mole', 'up', v => `votou “vale” ${v} ${vez(v)}`, 3),
    A('fast', '#ffad2a', 'Relâmpago', 'bolt', v => `terminou primeiro ${v} ${vez(v)}`),
    A('long', '#b77dff', 'Resposta mais longa', 'long', (v, id) => `“${st[id].long}”, ${v} letras`, 12)
  ]);
  return [...fixed, ...rest].slice(0, 6);
}
function awardsHTML(list){
  if (!list.length) return '';
  return `<div class="aw-sec"><div class="aw-h">Destaques da partida</div>${list.map((a, i) => `<div class="aw" style="--c:${a.c};--d:${(5.7 + i * .18).toFixed(2)}s"><span class="aw-ic">${svg(AW_I[a.icon], 2)}</span>
    <div class="aw-tx"><small>${a.t}</small><b>${a.who.length ? a.who.map(id => esc(gName(id))).join(', ').replace(/, ([^,]*)$/, ' e $1') : 'A mesa toda'}</b><span>${esc(a.d)}</span></div>${a.who.length ? `<span class="aw-av">${a.who.map(id => avChip(id)).join('')}</span>` : ''}</div>`).join('')}</div>`;
}
/* animação do fim: contagem dos pontos do pódio, rufar, confete e a rolagem até os destaques */
function cerRun(root){
  root = root || modeEl;
  const box = root.querySelector('.cer'); if (!box) return;
  const el = performance.now() - (MV.cerAt[G.v0] || 0);
  box.querySelectorAll('.cer-pt').forEach(p => {
    const i = +p.dataset.cer, at = [2000, 3900, 4150][i] - el, txt = p.dataset.txt, n = parseInt(txt, 10) || 0;
    if (p.dataset.run) return; p.dataset.run = 1;
    if (at < -1000 || box.classList.contains('still')){ p.textContent = txt; return; }
    const go = () => { const t0 = performance.now(), step = now => { if (!p.isConnected) return; const q = Math.min(1, (now - t0) / 900), v = Math.round(n * (1 - (1 - q) ** 3)); p.textContent = q < 1 ? txt.replace(/^\d+/, v) : txt; if (q < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); };
    setTimeout(go, Math.max(0, at));
  });
  if (MV.party === G.v0) return;
  MV.party = G.v0;
  if (el > 2500) return;
  if (!S.g.mute && ac()) try{ for (let i = 0; i < 16; i++) setTimeout(() => tone({f: 110 + (i % 2) * 18, type:'square', dur:.045, vol: .03 + i * .003}), i * 70); }catch(_){}
  setTimeout(() => { if (G && G.phase === 'end') confetti(); }, Math.max(0, 1300 - el));
  setTimeout(() => { const mb = root.querySelector('.mb'), a = mb && mb.querySelector('.aw-sec'); if (a && mb.scrollTop < 8 && a.offsetTop > mb.clientHeight - 40) mb.scrollTo({top: Math.max(0, a.offsetTop - mb.clientHeight * .45), behavior:'smooth'}); }, Math.max(0, 6600 - el));
}
function confetti(){
  const box = document.createElement('div'); box.className = 'confetti';
  const cols = ['#ffad2a','#ff5470','#3fb6ff','#4ade80','#b77dff','#f4e04d'];
  box.innerHTML = Array.from({length: 70}, () => `<i style="left:${Math.random()*100}%;background:${pick(cols)};--x:${Math.round((Math.random()-.5)*160)}px;--r:${Math.round(Math.random()*720)}deg;animation-duration:${(2.2 + Math.random()*1.6).toFixed(2)}s;animation-delay:${(Math.random()*.6).toFixed(2)}s;width:${6 + Math.random()*6}px;height:${8 + Math.random()*8}px"></i>`).join('');
  document.body.appendChild(box); setTimeout(() => box.remove(), 4600);
  if (!S.g.mute && ac()) try{ endSound('fanfarra'); }catch(_){}
}
const VFX = {};
/* animações do cartão de votação: selo no canto, pontos que despencam, moeda do bônus e moedas da divisão */
function vfxRun(root){
  const base = root || modeEl, tvr = !!root;
  const card = base.querySelector('.vtcard.v-zero, .vtcard.v-gold, .vtcard.v-split, .vtcard.v-no, .vtcard.settled'); if (!card) return;
  const sb = card.querySelector('.vst.corner b');
  // alvo do selo no canto, medido no próprio cartão (largura de tela qualquer)
  if (sb){ const w = card.clientWidth, h = card.clientHeight, bw = sb.offsetWidth * .55, bh = sb.offsetHeight * .55;
    sb.style.setProperty('--cx', (w / 2 - 16 - bw / 2) + 'px'); sb.style.setProperty('--cy', -(h / 2 - 16 - bh / 2) + 'px'); }
  if (!card.classList.contains('live')) return;
  const el = -parseFloat(card.style.getPropertyValue('--el')) || 0, vk = card.dataset.vk, reg = (VFX[vk] || (VFX[vk] = {snd:new Set(), coin:new Set()}));
  const snd = (at, f) => { if (at < el || reg.snd.has(at)) return; reg.snd.add(at); if (!S.g.mute) setTimeout(() => { if (ac()) try{ f(); }catch(_){} }, at - el); };
  if (card.classList.contains('v-gold')){
    const v = card.querySelector('.vpts'), cr = rc(card), vr = rc(v);
    const sx = cr.width / 2 + parseFloat(sb.style.getPropertyValue('--cx')), sy = cr.height / 2 + parseFloat(sb.style.getPropertyValue('--cy')) + 6;
    const nx = vr.left - cr.left + vr.width / 2 - 14, ny = vr.top - cr.top + vr.height / 2 + 13 - 24, qx = (sx + nx) / 2 + 18, qy = Math.min(sy, ny) - 34;
    const cn = card.querySelector('.vcoin2'); cn.style.offsetPath = `path('M ${sx} ${sy} Q ${qx} ${qy} ${nx} ${ny}')`;
    card.style.setProperty('--ex', sx + 'px'); card.style.setProperty('--ey', sy + 'px');
    snd(1950, () => tone({f:988, type:'sine', dur:.08, vol:.04}));
    snd(2800, () => tone({f:1319, type:'triangle', dur:.16, vol:.05}));
    snd(3220, () => [660, 880, 1320].forEach((f, i) => setTimeout(() => tone({f, type:'triangle', dur:.14, vol:.045}), i * 70)));
    return;
  }
  const c = card.querySelector('.vcnt'); if (!c || c.dataset.run) return; c.dataset.run = 1;
  const from = +c.dataset.from, to = +c.dataset.to, split = c.classList.contains('split'), no = c.classList.contains('no'), n = Math.abs(to - from), box = c.closest('.vpts');
  if (!n) return;
  // anulada: desce logo depois do carimbo, depressa; as outras esperam o carimbo ir para o canto
  const step = no ? Math.max(40, 560 / n) : 110, t0 = performance.now() - el + (no ? 620 : 1350);
  const HOP = no ? [{transform: 'none'}, {transform: 'translateX(-3px)', offset: .3}, {transform: 'translateX(3px)', offset: .7}, {transform: 'none'}] : [{transform: 'none'}, {transform: 'translateY(-7px) scale(1.12)', offset: .45}, {transform: 'none'}];
  let shown = -1;
  const tick = now => {
    if (!c.isConnected) return;
    const k = now < t0 ? 0 : Math.min(n, Math.floor((now - t0) / step) + 1);
    if (k !== shown){ shown = k; c.textContent = from - k;
      if (k){ box.classList.add('run'); const hb = split ? c : box;
        hb.animate(HOP, {duration: no ? 90 : 110, easing: 'ease-out'});
        if (!S.g.mute && !reg.snd.has('z' + k) && (reg.snd.add('z' + k), true) && ac() && now - t0 < step * (k + 1)) try{ no ? tone({f: 330 - k * 14, type:'sine', dur:.05, vol:.035}) : tone({f: 520 - k * 30, type:'triangle', dur:.06, vol:.04}); }catch(_){} } }
    if (k >= n && now >= t0){ box.classList.add('end'); return; }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  if (!split) return;
  // resposta igual: o grupo se afasta e cada um recebe uma moeda do número
  const st = card.querySelector('.vstack');
  setTimeout(() => st && st.classList.add('spread'), Math.max(0, 1600 - el));
  // cada moeda sai uma vez só por cartão, mesmo que a tela seja redesenhada no meio
  const cur = sel => base.querySelector(`.vtcard[data-vk="${CSS.escape(vk)}"] ${sel}`);
  card.querySelectorAll('.vsa').forEach(a => {
    const i = +a.dataset.i, at = +a.dataset.at - el; if (at + 500 < 0 || a.querySelector('.vbadge') || reg.coin.has(i)) return;
    reg.coin.add(i);
    setTimeout(() => { const c2 = cur('.vcnt'), a2 = cur(`.vsa[data-i="${i}"]`); if (!c2 || !a2) return; const s0 = rc(c2), d = rc(a2), k = document.createElement('i'); k.className = 'vcoin'; const o0 = tvr ? rc(base) : {left:0, top:0};
      k.style.left = (s0.left + s0.width / 2 - o0.left) + 'px'; k.style.top = (s0.top + s0.height / 2 - o0.top) + 'px'; (tvr ? base : document.body).appendChild(k);
      const tf = `translate(${d.left + d.width / 2 - s0.left - s0.width / 2}px,${d.top + d.height / 2 - s0.top - s0.height / 2}px) scale(.7)`;
      k.animate([{transform:'none'}, {transform: tf}], {duration:550, easing:'cubic-bezier(.5,-.3,.4,1)', fill:'forwards'}); k.animate([{opacity:1}, {opacity:0}], {duration:200, delay:450, fill:'forwards'});
      setTimeout(() => { k.remove(); const a = cur(`.vsa[data-i="${i}"]`); if (!a || a.querySelector('.vbadge')) return; a.classList.add('got'); const bd = document.createElement('b'); bd.className = 'vbadge pop'; bd.textContent = '+' + to; a.appendChild(bd);
        if (!S.g.mute && ac()) try{ tone({f: 880 + (i % 6) * 110, type:'sine', dur:.07, vol:.035}); }catch(_){} }, 500); }, Math.max(0, at));
  });
}
function afterMode(){
  if (G.phase === 'end') cerRun();
  vfxRun();
  if (G.mode === 'stop' && !fxWarm && /setup|draw|play/.test(G.phase)) setTimeout(warmFx, 400);
  if (G.mode === 'con') cxAfter();
  if (G.mode === 'rabisco') rsAfter();
  if (G.mode === 'senha') ssAfter();
  loungeSync();
  // Segue o Fluxo: a conferência chega com som (acorde que sobe no fluxo, que desce sem fluxo), uma vez por rodada
  if (G.mode === 'fluxo' && G.phase === 'judge' && MV.fjSnd !== G.round && !S.g.mute){
    MV.fjSnd = G.round; const ok = fluxoFlow() >= 0;
    try{ if (ac()){ (ok ? [523, 659, 784, 1047] : [494, 415, 349]).forEach((f, i) => tone({f, type:'triangle', dur: .32, vol: .1, delay: .18 + i * .09})); noise({f: 1400, f2: 300, ft: 'lowpass', dur: .55, vol: .06, att: .08, delay: .05}); } }catch(_){}
  }
  modeEl.querySelectorAll('[data-count]').forEach((el, i) => {
    const to = +el.dataset.count, from = +el.dataset.from, t0 = performance.now() + 250 + i * 90;
    if (to === from || modeEl.classList.contains('same')){ el.textContent = to; return; }
    const step = now => { const p = Math.min(1, Math.max(0, (now - t0) / 900)), e = 1 - (1 - p) ** 3; el.textContent = Math.round(from + (to - from) * e); if (p < 1) requestAnimationFrame(step); else if (to > from) el.classList.add('pop'); };
    requestAnimationFrame(step);
  });
  if (G.mode === 'stop' && G.phase === 'draw'){
    const st = modeEl.querySelector('.dstage');
    if (st && MV.letterShown !== G.letter + G.spin){ MV.letterShown = G.letter + G.spin; drawAt(() => modeEl.querySelector('.dstage')); }
  }
  if (G.mode === 'stop' && (G.phase === 'play' || G.phase === 'stopping' || G.phase === 'collect')) stopPlayStatus();
}
/* ---------- toques e digitação nas telas de modo ---------- */
modeEl.addEventListener('pointerdown', () => { modePtr = true; }, true);
['pointerup', 'pointercancel'].forEach(ev => addEventListener(ev, () => { if (!modePtr) return; modePtr = false; if (modePend){ modePend = false; setTimeout(renderMode, 0); } }, true));
modeEl.addEventListener('click', e => {
  if (G && G.mode === 'con' && cxClick(e)) return;
  if (G && G.mode === 'rabisco' && rsClick(e)) return;
  if (G && G.mode === 'senha' && ssClick(e)) return;
  const t = e.target.closest('button,[data-grp]'); if (!t || t.disabled) return;
  const d = t.dataset, host = NET.role === 'host';
  if (d.m === 'min'){ modeMin = true; renderMode(); return; }
  if (d.mtab){ MV.tab = d.mtab; renderMode(); return; }
  if (d.cst){ MV.catEdit = null; act({t:'catSt', id: d.cst, v: d.v}); return; }
  if (d.cdel){ MV.catEdit = null; act({t:'catDel', id: d.cdel}); return; }
  if (d.catmenu){ MV.catEdit = MV.catEdit === d.catmenu ? null : d.catmenu; renderMode(); return; }
  if (d.cv){ act({t:'catVote', id: d.cv, v: +d.v}); return; }
  if (d.let){ act({t:'letter', L: d.let}); return; }
  if (d.mcfg){ const k = d.mcfg, dir = +d.d, c = G.cfg;
    if (k === 'ftime'){ stepTimer(dir); renderMode(); return; }
    const step = {ncat:[1, 0, 15], swapMax:[1, 0, 9], time:[c.time < 60 ? 10 : 15, 20, 600], uniq:[5, 5, 50], rep:[5, 0, 50], pool:[2, 4, 200], bonus:[1, 1, 99], vtime:[5, 10, 90]}[k];
    act({t:'cfg', k, v: Math.min(step[2], Math.max(step[1], c[k] + dir * step[0]))}); return; }
  if (d.mtg){ act({t:'cfg', k: d.mtg, v: d.mtg === 'inter' ? G.cfg.inter === false : !G.cfg[d.mtg]}); return; }
  const sg = t.closest('[data-seg="mtie"]'); if (sg && d.v){ act({t:'cfg', k:'tie', v: d.v}); return; }
  const sv = t.closest('[data-seg="mvote"]'); if (sv && d.v){ act({t:'cfg', k:'vote', v: d.v}); return; }
  const stv = t.closest('[data-seg="mtiev"]'); if (stv && d.v){ act({t:'cfg', k:'tieV', v: d.v}); return; }
  const sr = t.closest('[data-seg="mreview"]'); if (sr && d.v){ act({t:'cfg', k:'review', v: d.v}); return; }
  const stm = t.closest('[data-seg="mtimed"]'); if (stm && d.v){ if (d.v === '0' && G.cfg.time) act({t:'cfg', k:'tlast', v: G.cfg.time}); act({t:'cfg', k:'time', v: d.v === '1' ? (G.cfg.tlast || 90) : 0}); return; }
  const sdr = t.closest('[data-seg="mdraw"]'); if (sdr && d.v){ act({t:'cfg', k:'draw', v: d.v}); return; }
  const so = t.closest('[data-seg="morder"]'); if (so && d.v){ act({t:'cfg', k:'order', v: d.v}); return; }
  const svt = t.closest('[data-seg="mvt"]'); if (svt && d.v){ if (d.v === '0' && G.cfg.vtime) act({t:'cfg', k:'vtlast', v: G.cfg.vtime}); act({t:'cfg', k:'vtime', v: d.v === '1' ? (G.cfg.vtlast || 30) : 0}); return; }
  if (d.mrule){ act({t:'cfg', k:'rule', v: d.mrule}); return; }
  if (d.pov){ const v = +d.v; act({t:'ov', k: d.pov, v: v === +d.auto ? null : v}); return; }
  if (d.force != null){ act({t:'force', k: d.force, v: d.v || null}); return; }
  if (d.pick){ MV.pick = MV.pick === d.pick ? null : d.pick; renderMode(); return; }
  if (d.link){ MV.pick = null; act({t:'link', k: d.link, eq: d.eq === '1'}); return; }
  if (d.bad){ act({t:'bad', k: d.bad}); return; }
  if (d.idea){ act({t:'catAdd', name: d.idea}); return; }
  if (d.m === 'ideas'){ MV.ideaSeed = Math.floor(Math.random() * 1000); renderMode(); return; }
  if (d.vote){ if (navigator.vibrate) try{ navigator.vibrate(12); }catch(_){} act({t:'vote', k: d.vote, v: +d.v}); return; }
  if (d.radj){ act({t:'radj', id: d.radj, d: +d.d}); return; }
  if (d.ov){ const u = G.cfg.uniq, r = G.cfg.rep, seq = ['a', String(u), String(r), '0'].filter((x, i, a) => a.indexOf(x) === i);
    const nx = seq[(seq.indexOf(d.cur) + 1) % seq.length]; act({t:'ov', k: d.ov, v: nx === 'a' ? null : +nx}); return; }
  if (d.fadj){ act({t:'fishAdj', id: d.fadj, d: +d.d}); return; }
  const rf = t.closest('[data-seg="rvlfx"]'); if (rf && d.v){ S.g.rvlFx = d.v; save(); pushRoster(); renderMode(); return; }
  const rv = t.closest('[data-seg="rvl"]'); if (rv && d.v){ S.g.rvl = d.v; save(); pushRoster(); renderMode(); return; }
  if (d.m === 'tlook'){ foldT = true; openSheet('room', 'rodada'); return; }
  const fr = t.closest('[data-seg="frev"]'); if (fr && d.v){ S.g.revMode = d.v; save(); resetReady(); pushRoster(); updateRoomUI(); renderMode(); return; }
  if (d.fov){ e.stopPropagation(); const cur = fluxoFish()[d.fov]; act({t:'fov', id: d.fov, v: (cur + 1) % 3}); return; }
  if (d.gmerge){ act({t:'merge', from: +d.gmerge, to: +d.to}); return; }
  if (d.gjoin){ MV.mfrom = +d.gjoin; MV.sel = null; renderMode(); return; }
  if (d.m === 'cancelsel'){ MV.sel = null; MV.mfrom = null; renderMode(); return; }
  if (d.m === 'fadjt'){ MV.fadj = !MV.fadj; renderMode(); return; }
  if (d.gp && host){ MV.sel = MV.sel === d.gp ? null : d.gp; MV.mfrom = null; renderMode(); return; }
  if (d.grp != null && host && MV.mfrom != null && d.grp !== 'new'){ const from = MV.mfrom; MV.mfrom = null; if (+d.grp !== from) act({t:'merge', from, to: +d.grp}); else renderMode(); return; }
  if (d.grp != null && host && MV.sel){ const id = MV.sel; MV.sel = null; act({t:'move', id, to: d.grp === 'new' ? 'new' : +d.grp}); return; }
  const m = d.m; if (!m) return;
  if (m === 'end') endMode();
  else if (m === 'start') act({t:'start'});
  else if (m === 'swap') act({t:'swap'});
  else if (m === 'redraw') act({t:'draw'});
  else if (m === 'go') act({t:'go'});
  else if (m === 'stop'){ pressStop(); }
  else if (m === 'hstop'){ if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); act({t:'hstop'}); }
  else if (m === 'prev') act({t:'ci', d:-1});
  else if (m === 'nextc') act({t:'ci', d:1});
  else if (m === 'prevs') act({t:'si', d:-1});
  else if (m === 'nexts') act({t:'si', d:1});
  else if (m === 'prevp') act({t:'pi', d:-1});
  else if (m === 'nextp') act({t:'pi', d:1});
  else if (m === 'back') act({t:'back'});
  else if (m === 'next') act({t:'next'});
  else if (m === 'finish') act({t:'finish'});
  else if (m === 'restart') startMode('stop');
  else if (m === 'confirm') act({t:'confirm'});
  else if (m === 'dispute'){ act({t:'dispute'}); toast('Pedido de revisão enviado'); }
  else if (m === 'again') act({t:'again'});
  else if (m === 'reset') act({t:'reset'});
  else if (m === 'fishsug') act({t:'cfg', k:'pool', v: fishSuggest(gPlayers().length)});
  else if (m === 'undo') act({t:'undo'});
  else if (m === 'nextround') act({t:'next'});
});
modeEl.addEventListener('submit', e => { e.preventDefault(); if (e.target.dataset.ssf) return; const i = $('#catIn'); if (!i || !i.value.trim()) return; act({t:'catAdd', name: i.value}); i.value = ''; i.focus(); });
let ansT = 0;
function saveAns(){
  clearTimeout(ansT); ansT = 0; if (!G || G.mode !== 'stop') return;
  act({t:'ans', a: MV.ans});
  try{ localStorage.setItem('lousa.ans', JSON.stringify({k: G.round + G.letter + (NET.code || ''), a: MV.ans})); }catch(_){}
}
// saiu do app no meio da digitação: o que foi escrito não se perde
addEventListener('pagehide', () => { if (ansT) saveAns(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && ansT) saveAns(); });
// de volta ao app: as pontes do telão reconectam na hora
document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (TVR.R) TVR.R.kick(); if (TVC.R) TVC.R.kick(); });
addEventListener('online', () => { if (TVR.R) TVR.R.kick(); if (TVC.R) TVC.R.kick(); });
modeEl.addEventListener('input', e => {
  const i = e.target.closest('[data-ans]'); if (!i) return;
  MV.ans[i.dataset.ans] = i.value; stopPlayStatus(); myStatus('typing', 3000);
  // envio e cópia no aparelho juntos, quando a pessoa dá uma pausa (gravar a cada tecla pesava no iPhone)
  clearTimeout(ansT); ansT = setTimeout(saveAns, 700);
});
// o campo em foco sempre fica à vista dentro da lista (inclusive ao voltar para uma categoria de cima)
modeEl.addEventListener('focusin', e => {
  const i = e.target.closest('[data-ans]'); if (!i) return;
  // rola só a lista (não a página): no iPhone, rolar a página briga com o teclado e a tela treme
  fieldSettle(i, '.ans');
});
modeEl.addEventListener('keydown', e => {
  const i = e.target.closest('[data-ans]'); if (!i || e.key !== 'Enter') return;
  e.preventDefault(); const nx = modeEl.querySelector(`[data-ans="${+i.dataset.ans + 1}"]`); if (nx) focusField(nx, '.ans'); else i.blur();
});


/* sinalização compacta: só o essencial do SDP vai no QR; o resto é reconstruído do outro lado */
function packDesc(sdp, kind, extra){
  const g = re => (sdp.match(re) || [])[1] || '';
  const ufrag = g(/a=ice-ufrag:(\S+)/), pwd = g(/a=ice-pwd:(\S+)/), setup = g(/a=setup:(\S+)/);
  const fp = g(/a=fingerprint:sha-256 (\S+)/).split(':').map(h => String.fromCharCode(parseInt(h, 16))).join('');
  const cands = [];
  sdp.split(/\r?\n/).forEach(l => {
    const m = l.match(/^a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ (host|srflx)/i);
    if (m && cands.length < 6) cands.push(`${m[1]},${m[2]},${m[3][0]}`);
  });
  return ['L1', kind, extra.map(x => encodeURIComponent(String(x).slice(0, 24)).replace(/~/g, '%7E')).join('|'), ufrag, pwd, btoa(fp), {actpass:'x', active:'c', passive:'p'}[setup] || 'c', cands.join('!')].join('~');
}
function unpackDesc(str){
  const a = String(str).trim().split('~');
  if (a[0] !== 'L1' || a.length < 8) return null;
  const [, kind, extra, ufrag, pwd, fp64, setupC, cl] = a;
  const fp = [...atob(fp64)].map(c => c.charCodeAt(0).toString(16).padStart(2, '0').toUpperCase()).join(':');
  const setup = {x:'actpass', c:'active', p:'passive'}[setupC] || 'active';
  const cands = cl ? cl.split('!').map((c, i) => { const [ad, port, t] = c.split(','); const typ = t === 's' ? 'srflx' : 'host';
    return `a=candidate:${i + 1} 1 udp ${typ === 'host' ? 2122260223 - i : 1686052607 - i} ${ad} ${port} typ ${typ}${typ === 'srflx' ? ' raddr 0.0.0.0 rport 0' : ''}`; }) : [];
  const sdp = ['v=0', `o=- ${Date.now()} 2 IN IP4 127.0.0.1`, 's=-', 't=0 0', 'a=group:BUNDLE 0', 'a=msid-semantic: WMS',
    'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0', ...cands,
    `a=ice-ufrag:${ufrag}`, `a=ice-pwd:${pwd}`, 'a=ice-options:trickle', `a=fingerprint:sha-256 ${fp}`, `a=setup:${setup}`,
    'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144', ''].join('\r\n');
  return {kind, extra: extra ? extra.split('|').map(decodeURIComponent) : [], sdp};
}
function newPC(){
  const pc = new RTCPeerConnection({iceServers: navigator.onLine ? [{urls:'stun:stun.l.google.com:19302'}] : []});
  const dc = pc.createDataChannel('lousa', {negotiated:true, id:0, ordered:true});
  return {pc, dc};
}
function gathered(pc, ms){
  return new Promise(res => {
    if (pc.iceGatheringState === 'complete') return res();
    const t = setTimeout(res, ms || 2500);
    pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete'){ clearTimeout(t); res(); } });
  });
}
/* mensagens com fatiamento (desenhos grandes passam em pedaços) */
function dcSend(dc, obj){
  if (!dc || dc.readyState !== 'open') return;
  const s = JSON.stringify(obj);
  try{
    if (s.length <= 15000){ dc.send(s); return; }
    const id = uid(), n = Math.ceil(s.length / 15000);
    for (let i = 0; i < n; i++) dc.send(JSON.stringify({k:'part', id, i, n, d: s.slice(i*15000, (i+1)*15000)}));
  }catch(_){}
}
function dcBind(dc, onMsg, onClose){
  const parts = {};
  dc.onmessage = e => {
    let m; try{ m = JSON.parse(e.data); }catch(_){ return; }
    if (m.k === 'part'){
      const b = (parts[m.id] || (parts[m.id] = {n:m.n, got:0, arr:[]}));
      if (!b.arr[m.i]){ b.arr[m.i] = m.d; b.got++; }
      if (b.got === b.n){ delete parts[m.id]; try{ m = JSON.parse(b.arr.join('')); }catch(_){ return; } } else return;
    }
    onMsg(m);
  };
  dc.onclose = onClose;
}

/* ---------- anfitrião ---------- */
function hostRoster(){
  const me = Object.assign(meCard(), {st: NET.mySt || 'idle', ready: !!NET.myReady, score: NET.scores[myId()] || 0, host:true});
  const others = [...NET.peers.values()].filter(pe => pe.card && !pe.tv).map(pe => Object.assign({}, pe.card, {st: pe.open ? pe.st : 'off', ready: pe.open && !!pe.ready, spect: !!pe.spect, score: NET.scores[pe.card.id] || 0}));
  return [me, ...others];
}
function netBroadcast(obj){ for (const pe of NET.peers.values()) if (pe.open) pe.send(obj); }
const hostSend = obj => { if (NET.host && NET.host.open) NET.host.send(obj); };
function pushRoster(){
  NET.roster = hostRoster(); saveHostSess();
  netBroadcast({k:'roster', list: NET.roster, room:{name: NET.hostName, secret: NET.secret, phase: NET.phase, tEnd: S.g.tEnd || 'reveal', lockW: S.g.lockW || 'all', rev: S.g.revMode || 'together', tick: S.g.tick || 'som', tickFrom: S.g.tickFrom || 5, tSnd: S.g.tSnd || 'bip', tEndSnd: S.g.tEndSnd || 'bipes', undoReady: S.g.undoReady !== false, tPill: S.g.tPill !== false, tFuse: !!S.g.tFuse, tEdge: !!S.g.tEdge, tRim: S.g.tRim !== false, tBig: S.g.tBig !== false, rvl: S.g.rvl || 'count', rvlFx: S.g.rvlFx || 'own', lobby: S.g.lobby !== false}});
  syncRoom();
  renderScoreTag();
  if (S.g.autoAll !== false) checkAutoReveal();
}
function createRoom(){
  if (!netOK) return;
  NET.role = 'host'; NET.mode = 'offline'; NET.feed = []; roomAwake(true); NET.hostName = P().name || 'Anfitrião'; NET.scores = NET.scores || {}; NET.phase = 'writing'; NET.gallery = null; NET.live = {};
  pushRoster(); openInvite();
}
async function newSlot(){
  const {pc, dc} = newPC(), id = uid().slice(0, 5);
  const slot = {id, pc, dc, code:''};
  NET.slots.set(id, slot);
  await pc.setLocalDescription(await pc.createOffer());
  await gathered(pc);
  slot.code = packDesc(pc.localDescription.sdp, 'o', [id, NET.hostName]);
  dc.onopen = () => hostAccept(slot);
  return slot;
}
function hostAccept(slot){
  NET.slots.delete(slot.id);
  const pe = {send: obj => dcSend(slot.dc, obj), close: () => { try{ slot.pc.close(); }catch(_){} }, open:true, st:'idle', card:null};
  dcBind(slot.dc, m => hostMsg(pe, m), () => { pe.open = false; if (pe.card){ balloon(pe.card, 'leave'); pushRoster(); } });
  slot.pc.addEventListener('connectionstatechange', () => { if (['failed','closed'].includes(slot.pc.connectionState) && pe.open){ pe.open = false; if (pe.card){ balloon(pe.card, 'leave'); pushRoster(); } } });
  NET.peers.set(slot.id, pe);
  if (NV.mode === 'invite') nvInviteNext(true);
}
function hostMsg(pe, m){
  pe.seen = Date.now();
  if (m.k === 'ping'){ pe.send({k:'pong', t: m.t, h: Date.now()}); return; }
  if (m.k === 'tvst'){ const a = pe.tvst; pe.tvst = m; if (!a || a.snd !== m.snd || a.eng !== m.eng || a.t !== m.t || a.s !== m.s || a.g !== m.g) tvCtlRefresh(); else tvCtlTick(); return; }
  if (m.k === 'tvsync'){ if (pe.tv && Date.now() - (pe.syncAt || 0) > 1500){ pe.syncAt = Date.now(); nlog('tv-sync', 'pedido'); tvFull(pe); } return; }
  if (m.k === 'hello'){
    // o mesmo aparelho voltando substitui a entrada antiga (e não conta como alguém novo: nada de "entrou" nem de esperar a próxima rodada)
    let back = false;
    for (const [k, o] of NET.peers) if (o !== pe && o.card && o.card.id === m.p.id){ pe.ready = o.ready; pe.st = o.st; pe.spect = o.spect; pe.card = o.card; NET.peers.delete(k); back = true; }
    const first = !pe.card && !back;
    if (back) nlog('h-back', m.p.id);
    if (NET.banned && NET.banned.has(m.p.id)){ pe.send({k:'kick'}); pe.open = false; setTimeout(() => { try{ pe.close(); }catch(_){} }, 400); return; }
    if (m.p && m.p.tv){
      // telão: só assiste. Recebe o estado todo e não entra na lista de jogadores
      const was = pe.tv; pe.tv = true; pe.card = m.p;
      pushRoster();
      if (!was && !back){ toast('Telão conectado'); sfx('show'); }
      tvFull(pe);
      if (NV.mode === 'tv'){ const e = $('#nvSt'); if (e) e.textContent = 'Telão conectado!'; setTimeout(() => { if (NV.mode === 'tv') openTvPair(); }, 900); }
      tvPairStop(); syncRoom(); tvProg();
      return;
    }
    pe.card = m.p;
    if (first && NET.phase === 'writing' && (TM.run || NET.roster.some(r => r.ready)) || first && NET.phase === 'revealed'){ pe.spect = true; pe.send({k:'spect'}); }
    if (first && !pe.card0){
      pe.st = pe.st || 'idle'; pe.ready = !!pe.ready; balloon(pe.card, 'join'); sfx('show');
      if ((nz(S.g.balF, 2)) === 0 || presenting) toast(`${pe.card.name || 'Jogador'} entrou na sala`);
    }
    pushRoster();
    nvOnlineCount();
    if (NET.gallery) pe.send({k:'gallery', list: NET.gallery});
    if (TM.run) pe.send({k:'timer', at: Date.now() + (tmLeft()), ms: tmLeft(), dur: TM.dur});
    if (G) pe.send({k:'gs', g:G});
    if (G && G.mode === 'rabisco') rsSendAll(pe.card.id);
    return;
  }
  if (!pe.card || pe.tv) return;
  if (m.k === 'st'){ const prev = pe.st; pe.st = m.s; if (PHRASES[m.s]) balloon(pe.card, m.s); if (m.s !== prev) pushRoster(); netBroadcast({k:'act', id: pe.card.id, s: m.s}); return; }
  if (m.k === 'snap'){ hostSnap(pe.card.id, m.d, m.final); return; }
  if (m.k === 'ping'){ pe.send({k:'pong', t: m.t, h: Date.now()}); return; }
  if (m.k === 'lob'){ lobAdd(m.id, m.c, m.w, m.p || [], m.n, pe.card.id); for (const o of NET.peers.values()) if (o !== pe && o.open) o.send(Object.assign({who: pe.card.id}, m)); return; }
  if (m.k === 'react'){ floatReact(pe.card, m.e); for (const o of NET.peers.values()) if (o !== pe && o.open) o.send({k:'react', id: pe.card.id, e: m.e}); return; }
  if (m.k === 'ga'){
    if (m.n != null){
      // reenvio de uma ação que já foi executada: só confirma de novo. Ação de outra partida ou de outra rodada também é descartada
      const dup = gaSeen(pe.card.id, m.sid, m.n), old = G && ((m.gid && G.gid && m.gid !== G.gid) || (m.r != null && G.round != null && m.r !== G.round));
      pe.send({k:'gak', n: m.n, sid: m.sid});
      if (dup || old) return;
    }
    gameAct(pe.card.id, m.a); return; }
  if (m.k === 'askT'){ if (TM.run){ sfx('ring'); toast(`${pe.card.name || 'Jogador'} pediu mais tempo`, '+15 s', () => adjTimer(15)); } return; }
  if (m.k === 'ready'){
    const v = !!m.v; if (v === !!pe.ready) return;
    pe.ready = v; balloon(pe.card, v ? 'ready' : 'unready');
    pushRoster(); netBroadcast({k:'act', id: pe.card.id, s: v ? 'ready' : 'unready'});
    checkAutoReveal(); return;
  }
}
/* revelação automática: quando todos marcam Pronto (precisa de pelo menos 2 na sala) */
function roomPlayers(){ return NET.roster.filter(r => r.st !== 'off'); }
function readyCount(){ const l = roomPlayers().filter(r => !r.spect); return [l.filter(r => r.ready).length, l.length]; }
function checkAutoReveal(){
  if (NET.role !== 'host' || NET.phase !== 'writing' || !revTogether()) return;
  const [r, n] = readyCount();
  if (n < 2 || r < n) return;
  if (S.g.autoAll === false){ if (!NET.allToast){ NET.allToast = true; toast('Todos prontos', 'Revelar', revealAll); sfx('show'); } return; }
  clearTimeout(NET.autoT);
  NET.autoT = setTimeout(() => { const [r2, n2] = readyCount(); if (NET.phase === 'writing' && n2 >= 2 && r2 === n2) revealAll(); }, 700);
}
function resetReady(){
  NET.myReady = false; NET.allToast = false;
  if (NET.role === 'host') for (const pe of NET.peers.values()) pe.spect = false;
  for (const pe of NET.peers.values()) pe.ready = false;
  NET.roster.forEach(r => r.ready = false);
  updateRoomUI();
}
function hostSnap(id, d, final){
  if (final && NET.collect){ NET.collect[id] = d; maybeGallery(); return; }
  if (!NET.secret){ NET.live[id] = d; netBroadcast({k:'live', id, d}); syncRoomSoon(); }
}
function maybeGallery(force){
  if (NET.veil) setTimeout(veilInfo, 0);
  const need = [myId(), ...[...NET.peers.values()].filter(p => p.open && p.card && !p.tv).map(p => p.card.id)];
  if (!force && !need.every(id => NET.collect[id])) return;
  hostClear(NET.collectT);
  NET.gallery = need.filter(id => NET.collect[id]).map(id => Object.assign({id}, NET.collect[id]));
  NET.collect = null;
  netBroadcast({k:'gallery', list: NET.gallery});
  fluxoAfterReveal(NET.gallery);
  syncRoom();
}
/* cada um vira no seu tempo, mas o Segue o Fluxo precisa das respostas: recolhe sem contagem nem apresentação */
function collectAll(){
  if (NET.role !== 'host') return;
  NET.phase = 'revealed'; NET.collect = {}; NET.gallery = null;
  if (TM.run || TM.paused) stopTimer();
  netBroadcast({k:'collect'}); sendFinalSnap();
  hostClear(NET.collectT); NET.collectT = hostLater(() => maybeGallery(true), 6000);
  pushRoster();
}
function revealAll(){
  if (NET.role !== 'host') return;
  if (NET.phase === 'revealed' && NET.collect) return;
  clearTimeout(NET.autoT);
  NET.phase = 'revealed'; NET.collect = {}; NET.gallery = null; resetReady(); setLock(null);
  if (TM.run || TM.paused) stopTimer(); // rodada revelada: o tempo da rodada acabou para todos
  netBroadcast({k:'reveal', ms:3000});
  pushRoster();
  countdownThenShow();
  hostClear(NET.collectT); NET.collectT = hostLater(() => maybeGallery(true), 9000);
}
function newRound(){
  if (NET.role !== 'host') return;
  NET.veil = false;
  NET.phase = 'writing'; NET.gallery = null; NET.live = {}; resetReady(); setLock(null);
  netBroadcast({k:'round'});

  pushRoster();
  roundClear();
}
function endRoom(){
  netBroadcast({k:'bye'}); tvRelayFlush(); setTimeout(tvRelayEnd, 600); clearSess();
  for (const pe of NET.peers.values()) try{ pe.close(); }catch(_){}
  if (NET.room){ const r = NET.room; NET.room = null; setTimeout(() => r.leave().catch(() => {}), 300); }
  for (const sl of NET.slots.values()) try{ sl.pc.close(); }catch(_){}
  NET.peers.clear(); NET.slots.clear(); NET.role = null; NET.roster = []; NET.gallery = null; NET.live = {}; NET.myReady = false; NET.secret = true; NET.phase = 'writing'; G = null; setTimeout(renderMode, 0);
  stopTimer(true); roomAwake(false); setLock(null);
  syncRoom();
  renderScoreTag();
}
function setScore(id, delta){
  if (NET.role === 'host'){ NET.scores[id] = Math.max(0, (NET.scores[id] || 0) + delta); pushRoster(); return; }
  if (!NET.role){ const p = S.profiles.find(q => q.id === id); if (p){ p.score = Math.max(0, (p.score || 0) + delta); save(); syncSheet(); renderScoreTag(); } }
}


/* ================= Telão: uma TV (ou notebook, tablet) acompanha a sala como plateia ================= */
// a TV entra na sala como um convidado que não joga: recebe tudo, não manda nada além do "oi" e do ping.
// Pareamento: a TV mostra 4 letras; no celular de quem criou a sala, Sala › Telão › digita as letras.
const TVG = {stop:['Adedonha', '#ff5470', '#ffad2a'], fluxo:['Segue o Fluxo', '#3fb6ff', '#3fd3c6'], con:['Conexões', '#b993ff', '#ffc53d'], rabisco:['Rabisco Sem Fio', '#57e389', '#ffc53d'], senha:['Super Senha', '#ffad2a', '#b993ff'], free:['Lousa', '#ffad2a', '#ff5470']};
const tvLink = () => `${location.origin}${location.pathname}#telao${TVR.id ? `-${TVR.id}.${TVR.key}.${NET.code}` : ''}`;
const tvPeers = () => [...NET.peers.values()].filter(pe => pe.tv && pe.open);
/* ajustes do telão, feitos no celular do anfitrião e aplicados na TV na hora */
const tvCfg = () => Object.assign({snd:1, vol:80, fx:'tv', safe:2, size:100, free:'lobby', priv:0, qr:1, strip:1, rx:1, cal:0}, S.g.tvc || {});
/* tudo o que a TV precisa para mostrar a tela certa agora (entrada, volta da conexão ou pedido de sincronização) */
function tvFull(pe){
  pe.send({k:'tvcfg', c: tvCfg()});
  if (NET.gallery) pe.send({k:'gallery', list: NET.gallery});
  for (const id in NET.live) pe.send({k:'live', id, d: NET.live[id]});
  if (TM.run) pe.send({k:'timer', at: Date.now() + (tmLeft()), ms: tmLeft(), dur: TM.dur});
  if (G) pe.send({k:'gs', g:G});
  if (G && G.mode === 'rabisco' && pe.card) rsSendAll(pe.card.id);
}
/* assinatura da fase: o anfitrião a manda de tempos em tempos; se a TV está em outra, perdeu alguma mensagem e pede tudo de novo */
const tvSig = () => G ? [G.gid, G.mode, G.phase, G.round, G.step, G.ci, G.si, G.ri, G.rp, G.pi, G.spin].join('|') : '-';
function tvCfgSend(){ const c = tvCfg(); for (const pe of tvPeers()) pe.send({k:'tvcfg', c}); }
/* o que o anfitrião vê do telão: estado, tela e há quanto tempo ouviu o sinal dele */
function tvInfo(){
  const ps = tvPeers(), pe = ps.slice().sort((a, b) => (b.seen || 0) - (a.seen || 0))[0], st = pe && pe.tvst || {};
  const age = pe ? Math.max(0, Math.round((Date.now() - (pe.seen || 0)) / 1000)) : 0;
  const lv = !ps.length ? 'off' : age > 25 ? 'bad' : age > 12 || st.up === false ? 'slow' : 'on';
  const txt = !ps.length ? 'Nenhum telão conectado' : (ps.length > 1 ? ps.length + ' telões conectados' : lv === 'on' ? 'Telão ao vivo' : lv === 'slow' ? 'Telão reconectando' : 'Telão sem sinal');
  const det = ps.length ? [st.w && st.h ? st.w + '×' + st.h : '', st.eng, age > 12 ? 'sinal há ' + age + ' s' : ''].filter(Boolean).join(' · ') : '';
  return {lv, txt, det, n: ps.length, st};
}
let tvMoreOpen = false;
const tvStep = (k, lb, v, txt) => `<div class="f-row"><span class="f-lb">${lb}</span><div class="mstep"><button class="sbtn press" data-tvs="${k}" data-d="-1" aria-label="Diminuir">−</button><b>${txt}</b><button class="sbtn press" data-tvs="${k}" data-d="1" aria-label="Aumentar">+</button></div></div>`;
/* prévia da TV: mostra a cena de agora, a moldura da margem e o que está ligado no canto e no rodapé */
function tvPreviewHTML(c, I){
  const st = I.st || {}, g = TVG[st.g] || TVG.free, safe = c.safe != null ? c.safe : 2, sz = (c.size || 100) / 100;
  return `<div class="tvp" style="--a:${g[1]};--sf:${safe};--sz:${sz}">
    <div class="tvp-m"></div>
    <div class="tvp-c"><b>${esc(st.t || (I.n ? 'Telão' : 'Sem telão'))}</b><span>${esc(st.s || '')}</span></div>
    ${c.qr === 0 ? '' : '<i class="tvp-qr"></i>'}${c.strip === 0 ? '' : '<i class="tvp-st"></i>'}
    <em class="${I.lv}">${I.lv === 'on' ? 'ao vivo' : I.lv === 'off' ? 'sem telão' : 'reconectando'}</em></div>`;
}
function tvCtlHTML(){
  const c = tvCfg(), I = tvInfo(), sndOk = tvPeers().some(pe => pe.tvst && pe.tvst.snd);
  const sg = (k, opts) => `<div class="seg" data-tvc="${k}">${opts.map(([v, l]) => `<button data-v="${v}" ${pressed(String(c[k]) === String(v))}>${l}</button>`).join('')}</div>`;
  const row = (k, lb, sm) => `<div class="f-row"><span class="f-lb">${lb}${sm ? `<small>${sm}</small>` : ''}</span>${tg(`data-tvt="${k}"`, !!c[k])}</div>`;
  return `<div class="tvctl" id="tvCtl">
    ${tvPreviewHTML(c, I)}
    <div class="tvctl-st ${I.lv}"><i></i><span><b id="tvStT">${I.txt}</b><small id="tvStD">${esc(I.det) || '&nbsp;'}</small></span><button class="nbtn press" data-nv="tvsync" ${I.n ? '' : 'disabled'}>Sincronizar</button></div>
    ${tvStep('safe', 'Margem das bordas', c.safe, c.safe + '%')}
    ${tvStep('size', 'Tamanho de tudo', c.size, c.size + '%')}
    ${row('snd', 'Som do telão', !c.snd ? 'desligado' : sndOk ? 'tocando na TV' : 'na TV, aperte OK no controle uma vez para liberar o som')}
    ${row('priv', 'Esconder andamento de cada um', 'a TV mostra só o total, sem quem terminou nem o que escrevem')}
    <details class="nv-how tvctl-more" id="tvMore" ${tvMoreOpen ? 'open' : ''}><summary>Mais ajustes</summary>
      <div class="f-row tvctl-vol" ${c.snd ? '' : 'hidden'}><span class="f-lb">Volume</span><input type="range" id="tvVol" min="0" max="100" step="5" value="${c.vol}"></div>
      <div class="tvctl-lb">Som do sorteio e dos grandes momentos</div>
      ${sg('fx', [['tv', 'Só no telão'], ['cel', 'Nos celulares'], ['all', 'Nos dois']])}
      <div class="tvctl-lb">Sem jogo rolando, o telão mostra</div>
      ${sg('free', [['lobby', 'Sala de espera'], ['live', 'Quadros ao vivo']])}
      ${row('cal', 'Mostrar guia de bordas', 'desenha a moldura na TV por 1 minuto')}
      ${row('strip', 'Jogadores no rodapé')}
      ${row('qr', 'Código e QR no canto')}
      ${row('rx', 'Reações e balões')}
    </details>
    <div class="nv-row"><button class="nbtn press" data-nv="tvreload">Recarregar telão</button><button class="nbtn danger press" data-nv="tvbye">Desligar telão</button></div>
  </div>`;
}
/* só o texto do estado muda a cada poucos segundos, sem refazer os botões (um toque no meio da troca se perderia) */
function tvCtlTick(){
  const a = $('#tvStT'); if (!a || NV.mode !== 'tv') return;
  const I = tvInfo(); a.textContent = I.txt; setTx($('#tvStD'), I.det || '\u00a0');
  const st = a.closest('.tvctl-st'); if (st) st.className = 'tvctl-st ' + I.lv;
  const b = st && st.querySelector('button'); if (b) b.disabled = !I.n;
}
setInterval(tvCtlTick, 2000);
function tvCtlRefresh(){ const e = $('#tvCtl'); if (!e || NV.mode !== 'tv') return; const v = document.activeElement && document.activeElement.id === 'tvVol'; if (!v) e.outerHTML = tvCtlHTML(); }
function tvCtlSet(k, v){ S.g.tvc = Object.assign({}, S.g.tvc || {}, {[k]: v}); save(); tvCfgSend(); tvCtlRefresh(); if (k === 'cal'){ clearTimeout(tvCtlSet.ct); if (v) tvCtlSet.ct = setTimeout(() => { if (tvCfg().cal) tvCtlSet('cal', 0); }, 62000); } }
/* ---------- ponte do telão: WebSocket (MQTT) em vez de WebRTC ----------
   Navegadores de TV (webOS, Android TV, Google TV) costumam ter WebRTC capado ou não achar o celular na mesma rede.
   O telão só assiste, então basta um canal de ida e volta por um servidor público de mensagens.
   Tudo vai cifrado (AES-GCM) com uma chave da sala; o anfitrião manda por todos os servidores, a TV ouve de qualquer um. */
const BROKERS = (() => { try{ const l = JSON.parse(localStorage.getItem('lousa.brokers') || 'null'); if (Array.isArray(l) && l.length) return l; }catch(_){} return ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt']; })();
const MQ_ROOT = 'lousa-tv1/';
const relayOK = () => typeof WebSocket === 'function' && typeof TextEncoder === 'function' && typeof Uint8Array === 'function';
const u8cat = list => { let n = 0; for (const x of list) n += x.length; const o = new Uint8Array(n); let i = 0; for (const x of list){ o.set(x, i); i += x.length; } return o; };
const u8str = s => { const b = new TextEncoder().encode(s); return u8cat([new Uint8Array([b.length >> 8, b.length & 255]), b]); };
function mqPkt(h0, body){
  let len = body.length; const rl = [];
  do { let d = len % 128; len = Math.floor(len / 128); if (len) d |= 128; rl.push(d); } while (len);
  return u8cat([new Uint8Array([h0].concat(rl)), body]);
}
/* cliente MQTT 3.1.1 mínimo: conectar, assinar, publicar (QoS 0), manter vivo e reconectar sozinho */
function mqConn(url, h){
  const c = {url, ok:false, dead:false, ws:null, fails:0, pid:1, buf:new Uint8Array(0)};
  const raw = b => { if (c.ws && c.ws.readyState === 1) try{ c.ws.send(b); }catch(_){} };
  const subPkt = t => { c.pid = (c.pid % 65000) + 1; return mqPkt(0x82, u8cat([new Uint8Array([c.pid >> 8, c.pid & 255]), u8str(MQ_ROOT + t), new Uint8Array([0])])); };
  c.sub = t => { if (c.ok) raw(subPkt(t)); };
  c.unsub = t => { if (!c.ok) return; c.pid = (c.pid % 65000) + 1; raw(mqPkt(0xA2, u8cat([new Uint8Array([c.pid >> 8, c.pid & 255]), u8str(MQ_ROOT + t)]))); };
  c.pub = (t, data) => { if (!c.ok) return false; raw(mqPkt(0x30, u8cat([u8str(MQ_ROOT + t), data]))); return true; };
  function parse(){
    for (;;){
      const b = c.buf; if (b.length < 2) return;
      let len = 0, mul = 1, i = 1, d;
      do { if (i >= b.length) return; d = b[i++]; len += (d & 127) * mul; mul *= 128; } while (d & 128);
      if (b.length < i + len) return;
      const h0 = b[0], body = b.subarray(i, i + len); c.buf = b.slice(i + len);
      const type = h0 >> 4;
      if (type === 13){ clearTimeout(c.pw); c.pw = 0; continue; }
      if (type === 2){ if (body[1] === 0){ clearTimeout(c.to); c.ok = true; c.fails = 0; for (const t of h.subs()) raw(subPkt(t)); h.up && h.up(c); } else try{ c.ws.close(); }catch(_){} }
      else if (type === 3){
        const tl = (body[0] << 8) | body[1]; let p = 2 + tl; if ((h0 >> 1) & 3) p += 2;
        const topic = new TextDecoder().decode(body.subarray(2, 2 + tl));
        if (topic.indexOf(MQ_ROOT) === 0) try{ h.msg(topic.slice(MQ_ROOT.length), body.slice(p)); }catch(e){ nlog('mq-msg', String(e && e.message)); }
      }
    }
  }
  function open(){
    if (c.dead) return;
    let ws; try{ ws = new WebSocket(url, 'mqtt'); }catch(_){ later(); return; }
    c.ws = ws; ws.binaryType = 'arraybuffer'; c.buf = new Uint8Array(0);
    c.to = setTimeout(() => { try{ ws.close(); }catch(_){} }, 9000);
    ws.onopen = () => ws.send(mqPkt(0x10, u8cat([new Uint8Array([0, 4, 77, 81, 84, 84, 4, 2, 0, 45]), u8str('lousa' + Math.random().toString(36).slice(2, 12))])));
    ws.onmessage = e => { if (typeof e.data === 'string') return; c.buf = u8cat([c.buf, new Uint8Array(e.data)]); parse(); };
    ws.onerror = () => { try{ ws.close(); }catch(_){} };
    ws.onclose = () => { clearTimeout(c.to); clearTimeout(c.pw); c.pw = 0; if (c.ws !== ws) return; c.ws = null; const was = c.ok; c.ok = false; if (was) nlog('mq-down', url); later(); };
  }
  function later(){ if (c.dead) return; clearTimeout(c.rt); c.rt = setTimeout(open, Math.min(20000, 500 * Math.pow(2, c.fails++))); }
  // sinal de vida: sem resposta ao ping em 8 s, a conexão está morta (wi-fi da TV caiu, celular dormiu) e abre outra
  const ping = () => { if (!c.ok || c.pw) return; raw(new Uint8Array([0xC0, 0])); c.pw = setTimeout(() => { c.pw = 0; if (c.ws) try{ c.ws.close(); }catch(_){} }, 8000); };
  c.pi = setInterval(ping, 12000);
  // reconectar já (o celular voltou para o app, ou vai parear agora), sem esperar a fila de tentativas
  c.kick = () => { if (c.dead) return; if (c.ok){ ping(); return; } if (c.ws) return; clearTimeout(c.rt); c.fails = 0; open(); };
  c.close = () => { c.dead = true; c.ok = false; clearInterval(c.pi); clearTimeout(c.pw); clearTimeout(c.rt); clearTimeout(c.to); if (c.ws){ const w = c.ws; c.ws = null; try{ w.close(); }catch(_){} } };
  open();
  return c;
}
/* chaves: a da sala é aleatória; as do pareamento saem das letras ou do código digitado */
const b64u = u => btoa(String.fromCharCode.apply(null, u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const rndId = n => { const a = new Uint8Array(n); crypto.getRandomValues(a); return Array.from(a, x => 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]).join(''); };
function relayKey(secret){
  const s = window.crypto && crypto.subtle;
  if (!s) return Promise.resolve(null);
  return s.digest('SHA-256', new TextEncoder().encode('lousa-tv|' + secret)).then(h => s.importKey('raw', h, {name:'AES-GCM'}, false, ['encrypt', 'decrypt'])).catch(() => null);
}
function relaySeal(key, obj){
  const data = new TextEncoder().encode(JSON.stringify(obj));
  if (!key) return Promise.resolve(u8cat([new Uint8Array([2]), data]));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return crypto.subtle.encrypt({name:'AES-GCM', iv}, key, data).then(ct => u8cat([new Uint8Array([1]), iv, new Uint8Array(ct)]));
}
function relayOpen(key, u){
  if (u[0] === 2) return Promise.resolve(JSON.parse(new TextDecoder().decode(u.subarray(1))));
  if (u[0] !== 1 || !key) return Promise.reject(new Error('chave'));
  return crypto.subtle.decrypt({name:'AES-GCM', iv: u.subarray(1, 13)}, key, u.subarray(13)).then(p => JSON.parse(new TextDecoder().decode(new Uint8Array(p))));
}
/* vários servidores ao mesmo tempo: manda por todos, recebe de qualquer um, sem repetir; mensagens grandes vão em pedaços */
function relayNew(onMsg, onUp){
  const R = {subs:new Set(), seen:[], parts:{}};
  const hooks = {subs: () => R.subs, up: c => { nlog('mq-up', c.url); onUp && onUp(); }, msg: (t, b) => {
    if (b.length < 7 || b[0] !== 7) return;
    const id = ((b[1] << 24) >>> 0) + (b[2] << 16) + (b[3] << 8) + b[4], i = b[5], n = b[6];
    if (R.seen.indexOf(id) >= 0) return;
    let whole = b.subarray(7);
    if (n > 1){ const P = R.parts[id] || (R.parts[id] = {n, got:0, list:[], at: Date.now()}); if (P.list[i]) return; P.list[i] = whole; if (++P.got < n) return; whole = u8cat(P.list); delete R.parts[id]; }
    R.seen.push(id); if (R.seen.length > 300) R.seen.splice(0, 100);
    for (const k in R.parts) if (Date.now() - R.parts[k].at > 20000) delete R.parts[k];
    onMsg(t, whole);
  }};
  R.cs = BROKERS.map(u => mqConn(u, hooks));
  R.sub = t => { R.subs.add(t); R.cs.forEach(c => c.sub(t)); };
  R.unsub = t => { R.subs.delete(t); R.cs.forEach(c => c.unsub(t)); };
  R.ok = () => R.cs.some(c => c.ok);
  R.kick = () => R.cs.forEach(c => c.kick());
  R.pub = (t, data) => {
    const id = crypto.getRandomValues(new Uint32Array(1))[0], CH = 30000, n = Math.max(1, Math.ceil(data.length / CH));
    if (n > 250) return false;
    let sent = false;
    for (let i = 0; i < n; i++){
      const f = u8cat([new Uint8Array([7, id >>> 24, (id >> 16) & 255, (id >> 8) & 255, id & 255, i, n]), data.subarray(i * CH, (i + 1) * CH)]);
      for (const c of R.cs) if (c.pub(t, f)) sent = true;
    }
    return sent;
  };
  R.close = () => R.cs.forEach(c => c.close());
  return R;
}
/* anfitrião: cada telão vira um "convidado" comum na lista de conexões; o que vai para ele é juntado e enviado em lotes */
const TVR = {R:null, id:null, key:null, k:null, q:{}, seq:0, ft:0, last:0, pair:null};
function tvRelayHost(){
  if (NET.role !== 'host' || NET.mode !== 'online' || TVR.R || !relayOK() || !window.crypto || !crypto.getRandomValues) return;
  TVR.id = TVR.id || rndId(12); TVR.key = TVR.key || b64u(crypto.getRandomValues(new Uint8Array(16)));
  const code = NET.code;
  Promise.all([relayKey(TVR.key), relayKey('sala|' + code)]).then(([k, ck]) => {
    if (NET.role !== 'host' || NET.code !== code) return;
    TVR.k = k; TVR.ck = ck;
    TVR.R = relayNew(tvRelayIn, () => { if (TVR.pair && TVR.pair.send) TVR.pair.send(); });
    TVR.R.sub('r/' + TVR.id + '/u'); TVR.R.sub('c/' + code);
    saveHostSess();
  });
}
const tvGo = () => ({k:'tvgo', r: TVR.id, key: TVR.key, code: NET.code, name: NET.hostName});
function tvRelayIn(t, b){
  if (NET.role !== 'host') return;
  if (t === 'r/' + TVR.id + '/u'){
    relayOpen(TVR.k, b).then(o => {
      if (!o || !o.f || !Array.isArray(o.m)) return;
      const key = 'tvr-' + o.f;
      let pe = NET.peers.get(key);
      if (!pe){ pe = {relay:true, open:true, st:'idle', card:null, send: m => tvRelayQ(o.f, m), close(){ pe.open = false; }}; NET.peers.set(key, pe); }
      if (!pe.open){ pe.open = true; if (pe.card) setTimeout(syncRoom, 0); }
      for (const m of o.m) if (m && typeof m === 'object') hostMsg(pe, m);
    }).catch(() => {});
    return;
  }
  if (t === 'c/' + NET.code){
    relayOpen(TVR.ck, b).then(o => { if (o && o.k === 'seek') relaySeal(TVR.ck, tvGo()).then(d => TVR.R && TVR.R.pub('c/' + NET.code + '/a', d)); }).catch(() => {});
    return;
  }
  const P = TVR.pair;
  if (P && t === 'p/' + P.code + '/a') relayOpen(P.k, b).then(o => { if (o && o.k === 'tvok') P.onOk(); }).catch(() => {});
}
function tvRelayQ(f, m){
  const q = TVR.q[f] || (TVR.q[f] = []);
  // o que só vale o último (estado do jogo, relógio, quadro ao vivo de alguém) substitui o anterior na fila
  if (m.k === 'gs' || m.k === 'timer' || m.k === 'roster'){ for (let i = q.length - 1; i >= 0; i--) if (q[i].k === m.k) q.splice(i, 1); }
  if (m.k === 'live'){ for (let i = q.length - 1; i >= 0; i--) if (q[i].k === 'live' && q[i].id === m.id) q.splice(i, 1); }
  q.push(m);
  // resposta de relógio vai na hora (é ela que acerta o relógio do telão); o resto sai em lotes curtos
  if (m.k === 'pong'){ clearTimeout(TVR.ft); TVR.ft = 0; tvRelayFlush(); return; }
  if (!TVR.ft) TVR.ft = setTimeout(tvRelayFlush, Math.max(30, 140 - (Date.now() - TVR.last)));
}
function tvRelayFlush(){
  TVR.ft = 0; TVR.last = Date.now();
  if (!TVR.R || !TVR.k && window.crypto && crypto.subtle){ TVR.q = {}; return; }
  for (const f in TVR.q){
    const m = TVR.q[f]; if (!m.length) continue; TVR.q[f] = [];
    relaySeal(TVR.k, {t: f, s: ++TVR.seq, m}).then(d => { if (TVR.R) TVR.R.pub('r/' + TVR.id + '/d', d); });
  }
}
function tvRelayEnd(){ if (TVR.R) TVR.R.close(); clearTimeout(TVR.ft); if (TVR.pair) clearInterval(TVR.pair.iv); Object.assign(TVR, {R:null, id:null, key:null, k:null, ck:null, q:{}, ft:0, pair:null}); for (const [k, pe] of NET.peers) if (pe.relay) NET.peers.delete(k); }
/* TV: entra pela ponte e passa a conversar com o anfitrião como um convidado qualquer */
const TVC = {R:null, r:null, k:null, q:[], ft:0, s:0, go:null};
function tvcRelay(){ if (!TVC.R) TVC.R = relayNew(tvcIn, () => { if (TVC.r && NET.role === 'guest') hostSend({k:'hello', p: meCard()}); tvSoon(); }); return TVC.R; }
function tvcIn(t, b){
  if (TVC.r && t === 'r/' + TVC.r + '/d'){
    relayOpen(TVC.k, b).then(o => {
      if (!o || o.t !== myId() || !Array.isArray(o.m) || NET.role !== 'guest') return;
      NET.hostSeen = Date.now(); if (TV.lost){ TV.lost = false; TV.note = ''; tvSoon(); }
      for (const m of o.m) if (m && typeof m === 'object' && NET.role === 'guest') guestMsg(m);
    }).catch(() => {});
    return;
  }
  const P = TV.pair;
  if (P && t === 'p/' + P.code) relayOpen(P.k, b).then(o => { if (o && o.k === 'tvgo' && TV.pair === P){ relaySeal(P.k, {k:'tvok'}).then(d => tvcRelay().pub('p/' + P.code + '/a', d)); TV.note = 'Telão encontrado. Entrando na sala…'; tvSoon(); tvRelayJoin(o); } }).catch(() => {});
  const S2 = TV.seek;
  if (S2 && t === 'c/' + S2.code + '/a') relayOpen(S2.k, b).then(o => { if (o && o.k === 'tvgo' && TV.seek === S2) tvRelayJoin(o); }).catch(() => {});
}
function tvcSend(m){
  if (m.k === 'ping' && TVC.q.some(x => x.k === 'ping')) return;
  TVC.q.push(m); if (TVC.q.length > 30) TVC.q.splice(0, TVC.q.length - 30);
  if (m.k === 'ping'){ clearTimeout(TVC.ft); TVC.ft = 0; tvcFlush(); return; }
  if (!TVC.ft) TVC.ft = setTimeout(tvcFlush, 80);
}
function tvcFlush(){
  TVC.ft = 0; if (!TVC.r || !TVC.q.length) return;
  if (!TVC.R || !TVC.R.ok()){ TVC.ft = setTimeout(tvcFlush, 1000); return; }
  const m = TVC.q; TVC.q = [];
  relaySeal(TVC.k, {f: myId(), s: ++TVC.s, m}).then(d => TVC.R.pub('r/' + TVC.r + '/u', d));
}
function tvRelayJoin(go){
  if (!go || !go.r || !go.key || TVC.r === go.r && NET.role === 'guest') return;
  tvSeekEnd();
  // pareado com outra sala enquanto estava numa: troca de sala do zero
  if (NET.role === 'guest' && TVC.r !== go.r){ G = null; NET.roster = []; NET.phase = 'writing'; NET.secret = true; TV.prog = null; TV.cd = 0; stopTimer(true); }
  relayKey(go.key).then(k => {
    if (window.crypto && crypto.subtle && !k) return;
    const R = tvcRelay();
    if (TVC.r && TVC.r !== go.r) R.unsub('r/' + TVC.r + '/d');
    TVC.r = go.r; TVC.k = k; TVC.go = go; R.sub('r/' + go.r + '/d');
    NET.role = 'guest'; NET.mode = 'online'; NET.code = go.code || ''; NET.hostName = go.name || 'Anfitrião'; NET.gallery = null; NET.live = {}; NET.feed = [];
    NET.host = {open:true, relay:true, send: tvcSend, close(){}};
    NET.hostSeen = Date.now(); TV.lost = false; TV.note = '';
    saveSess({role:'guest', code: go.code, tvr: go});
    hostSend({k:'hello', p: meCard()}); clockSync(); roomAwake(true);
    TV.stj = undefined; setTimeout(tvState, 300);
    nlog('tv-join', go.code); tvSoon();
  });
}
function tvSeek(code){
  if (!relayOK()) return;
  tvSeekEnd();
  const S2 = TV.seek = {code, n:0};
  TV.note = `Procurando a sala ${code}…`; tvSoon();
  relayKey('sala|' + code).then(k => {
    if (TV.seek !== S2) return;
    S2.k = k; const R = tvcRelay(); R.sub('c/' + code + '/a');
    const ask = () => relaySeal(k, {k:'seek'}).then(d => R.pub('c/' + code, d));
    ask(); S2.iv = setInterval(() => { if (++S2.n > 56){ tvSeekEnd(); TV.note = `Não achei a sala ${code}. Confira o código e se o celular de quem criou está com o app aberto`; tvSoon(); return; } if (S2.n <= 12 || S2.n % 4 === 0) ask(); }, 500);
  });
}
function tvSeekEnd(){ const S2 = TV.seek; if (!S2) return; TV.seek = null; clearInterval(S2.iv); if (TVC.R) TVC.R.unsub('c/' + S2.code + '/a'); }
/* ---------- lado do anfitrião ---------- */
function openTvPair(){
  NV.mode = 'tv';
  const site = location.protocol.startsWith('http') ? location.host + location.pathname.replace(/index\.html$/, '') : 'o endereço do app';
  const on = tvPeers().length, ua = navigator.userAgent;
  const os = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'ios' : /Android/.test(ua) ? 'android' : 'pc';
  const how = os === 'pc'
    ? '<li>Toque em <b>Abrir telão numa aba</b>.</li><li>Nessa aba, abra o menu <b>⋮</b> do Chrome › <b>Transmitir, salvar e compartilhar</b> › <b>Transmitir</b> e escolha a TV.</li><li>Deixe a aba aberta. Pode voltar para esta e jogar.</li>'
    : os === 'android'
      ? '<li>Com Chromecast ou Google TV: o jeito mais firme é abrir <b>' + esc(site) + '#telao</b> num computador e transmitir a aba pelo Chrome.</li><li>Sem computador: na TV com navegador (Android TV, Smart TV, Fire TV) abra o endereço e digite as 4 letras acima.</li><li>Espelhar a tela do celular também funciona, mas aí a TV mostra o seu celular, não o telão.</li>'
      : '<li>Com Apple TV ou TV com AirPlay: abra <b>' + esc(site) + '#telao</b> num Mac, iPad ou computador e espelhe essa tela.</li><li>Com Chromecast: use um computador com Chrome e transmita a aba do telão.</li><li>Na TV com navegador, basta abrir o endereço e digitar as 4 letras acima.</li>';
  const pair = `
    <div class="nv-step"><div class="nv-n">1</div><div class="nv-lb">${on ? '<b>Telão conectado.</b> Para ligar mais uma tela, faça o mesmo nela.' : 'Na TV, ou num computador ligado nela, abra este endereço. Vai aparecer um código de 4 letras.'}</div>
      <div class="tvurl">${esc(site)}#telao</div></div>
    <div class="nv-step"><div class="nv-n">2</div><div class="nv-lb">Digite aqui o código que apareceu na TV</div>
      <input class="codein" id="nvTv" maxlength="4" placeholder="ABCD" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go"></div>
    <div class="nv-status" id="nvSt"></div>
    <div class="nv-row">${os === 'pc' ? '<button class="nbtn press" data-nv="tvtab">Abrir telão numa aba</button>' : ''}<button class="nbtn press" data-nv="tvlink">Copiar link</button></div>
    <details class="nv-how"><summary>Como transmitir para Chromecast, AirPlay ou Smart TV</summary><ol>${how}</ol></details>`;
  nvShell('Telão', on ? `${tvCtlHTML()}<details class="nv-how tvctl-more"><summary>Ligar outra tela</summary>${pair}</details>` : pair);
  if (relayOK()){ tvRelayHost(); if (TVR.R) TVR.R.kick(); }
  const inp = $('#nvTv');
  inp.addEventListener('input', () => { const c = inp.value.toUpperCase().replace(/[^A-Z]/g, ''); inp.value = c; if (c.length === 4) tvPairHost(c); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter' && inp.value.length === 4) tvPairHost(inp.value); });
  if (os === 'pc') setTimeout(() => inp.focus(), 250);
}
function tvPairHost(pc){
  if (NET.role !== 'host' || !NET.code) return;
  const say = t => { const e = $('#nvSt'); if (e) e.textContent = t; };
  if (NET.mode !== 'online'){ say('Telão só funciona no modo com internet'); return; }
  if (!relayOK()){ say('Este navegador não consegue ligar o telão'); return; }
  tvPairStop(); tvRelayHost(); if (TVR.R) TVR.R.kick();
  say(`Procurando o telão ${pc}…`);
  const P = TVR.pair = {code: pc, n:0};
  P.onOk = () => { if (TVR.pair !== P || P.ok) return; P.ok = true; say('Telão encontrado! Entrando na sala…'); setTimeout(() => { if (TVR.pair === P) tvPairStop(); }, 5000); };
  relayKey(pc).then(k => {
    if (TVR.pair !== P) return; P.k = k;
    const send = P.send = () => { if (!TVR.R || !TVR.id || TVR.pair !== P){ return; } relaySeal(k, tvGo()).then(d => TVR.R && TVR.R.pub('p/' + pc, d)); };
    const wait = setInterval(() => { if (TVR.pair !== P){ clearInterval(wait); return; } if (TVR.R){ clearInterval(wait); TVR.R.sub('p/' + pc + '/a'); send(); } }, 200);
    P.iv = setInterval(() => {
      // no começo tenta a cada 300 ms (a TV já está esperando); depois a cada ~1 s
      if (++P.n > 150){ if (!P.ok) say(TVR.R && TVR.R.ok() ? `Não achei o telão ${pc}. Confira as letras na TV e se ela está com o endereço aberto` : 'Sem acesso ao servidor do telão. Confira a internet deste celular'); tvPairStop(); return; }
      if (P.n === 20 && TVR.R && !TVR.R.ok()) say('Conectando ao servidor do telão…');
      if (P.n <= 12 || P.n % 3 === 0) send();
    }, 300);
  });
}
function tvPairStop(){ const P = TVR.pair; if (!P) return; TVR.pair = null; clearInterval(P.iv); if (TVR.R) TVR.R.unsub('p/' + P.code + '/a'); }
/* a TV não vê o que está sendo digitado, só o quanto cada um já preencheu (para a corrida na tela) */
let tvProgT = 0;
function tvProg(){
  if (NET.role !== 'host' || !tvPeers().length || tvProgT) return;
  tvProgT = setTimeout(() => {
    tvProgT = 0; if (!G || !G.ans) return;
    const n = G.mode === 'stop' ? (G.final || []).length : 10, p = {};
    for (const id in G.ans){ const a = G.ans[id] || {}; let c = 0; for (let i = 0; i < n; i++) if (String(a[i] || '').trim()) c++; p[id] = c; }
    for (const pe of tvPeers()) pe.send({k:'tvp', p, n});
  }, 450);
}

/* ---------- lado da TV ---------- */
function tvBoot(){
  TV.t0 = Date.now();
  try{ TV.cfg = JSON.parse(localStorage.getItem('lousa.tvcfg') || 'null') || {}; }catch(_){ TV.cfg = {}; }
  document.body.classList.add('tv', 'inmode');
  const el = TV.el = document.createElement('div'); el.id = 'tv';
  // aparelho de TV fraco (pouca memória): fundo mais leve
  if ((navigator.deviceMemory || 4) <= 2) el.classList.add('lite');
  el.innerHTML = `<div class="tv-bg" aria-hidden="true"><i></i><i></i><i></i><i></i><span class="tv-bits">${tvBits()}</span></div>
    <header class="tv-top"><div class="tv-brand" id="tvBrand"></div><div class="tv-title" id="tvTitle"></div><div class="tv-jc" id="tvJoin"></div></header>
    <main class="tv-main" id="tvMain"></main><footer class="tv-strip" id="tvStrip"></footer><div class="tv-fx" id="tvFx"></div><i class="tv-hot" aria-hidden="true"></i>
    <div class="tv-cal" id="tvCal" hidden aria-hidden="true"><i></i><b></b><span></span></div>
    <footer class="tv-foot"><div class="tv-dock"><button class="tv-snd press" id="tvSnd">${svg('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>', 2)}<span>Ativar som</span></button>
    <button class="tv-snd tv-fs press" id="tvFs" hidden>${svg('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', 2)}<span>Tela cheia</span></button></div>
    <div class="tv-say" id="tvSay" aria-live="polite"></div><div class="tv-link" id="tvLink" role="status"></div></footer>`;
  document.body.appendChild(el);
  const unlock = () => { TV.snd = true; ac(); $('#tvSnd').hidden = true; tvApplyCfg(); };
  $('#tvSnd').addEventListener('click', unlock);
  // tela cheia: só aparece onde o navegador deixa e enquanto não está em tela cheia
  const fsEl = document.documentElement, fsReq = fsEl.requestFullscreen || fsEl.webkitRequestFullscreen;
  const fsOn = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const fsSync = () => { const b = $('#tvFs'); if (b) b.hidden = !fsReq || fsOn(); };
  $('#tvFs').addEventListener('click', () => { try{ const r = fsReq.call(fsEl); if (r && r.catch) r.catch(() => {}); }catch(_){} });
  document.addEventListener('fullscreenchange', () => { fsSync(); tvResize(); }); document.addEventListener('webkitfullscreenchange', () => { fsSync(); tvResize(); }); fsSync();
  addEventListener('keydown', e => { if (!TV.snd && /Enter| |Select/.test(e.key) && document.activeElement !== $('#tvCode')) unlock(); });
  el.addEventListener('input', e => { if (e.target.id !== 'tvCode') return; const c = e.target.value.replace(/\D/g, '').slice(0, 4); e.target.value = c; if (c.length === 4){ TV.note = ''; tvSeek(c); e.target.value = ''; } });
  addEventListener('resize', tvResize); tvResize();
  const m = (location.hash || '').match(/^#telao-([a-z0-9]+)\.([A-Za-z0-9_-]+)\.(\d{4})$/);
  try{ history.replaceState(null, '', location.pathname + location.search + '#telao'); }catch(_){}
  if (m){ TV.auto = m[3]; clearSess(); setTimeout(() => { if (!NET.role) tvRelayJoin({r: m[1], key: m[2], code: m[3]}); }, 300); }
  else { let ss = null; try{ ss = JSON.parse(localStorage.getItem(SESS) || 'null'); }catch(_){}
    if (ss && ss.tvr && Date.now() - ss.t < 6 * 3600e3){ TV.auto = ss.code; setTimeout(() => { if (!NET.role) tvRelayJoin(ss.tvr); }, 300); } }
  setTimeout(() => { TV.ready = true; tvRender(); }, 900);
  setInterval(() => { if (TV.ready) tvRender(); }, 1000);
  // a TV avisa o anfitrião a cada 12 s que está viva (e com que tela e conexão): é o que alimenta o painel do celular
  setInterval(() => { if (NET.role === 'guest') tvState(true); }, 12000);
  // acordou do sono / voltou o wi-fi: reconecta a ponte já, sem esperar a fila de tentativas, e pede o estado todo
  const wake = () => { if (document.visibilityState === 'hidden') return; if (TVC.R) TVC.R.kick(); if (NET.role === 'guest'){ hostSend({k:'ping', t: Date.now()}); tvState(true); hostSend({k:'tvsync'}); } tvSoon(); };
  document.addEventListener('visibilitychange', wake); addEventListener('online', wake);
}
/* selo no canto da TV: está ao vivo, reconectando ou sem sinal (e qual aparelho é este) */
function tvLinkTick(){
  const e = $('#tvLink'); if (!e) return;
  const up = !TVC.R || TVC.R.ok(), age = Date.now() - (NET.hostSeen || 0);
  let lv, tx;
  if (!NET.role){ lv = up && TVC.R ? 'on' : 'slow'; tx = lv === 'on' ? 'Pronto para parear' : 'Conectando…'; }
  else if (!up || age > 30000){ lv = 'bad'; tx = up ? 'Sem sinal da sala' : 'Sem internet na TV'; }
  else if (age > 9000 || TV.lost){ lv = 'slow'; tx = 'Reconectando…'; }
  else { lv = 'on'; tx = 'Ao vivo'; }
  setHTML(e, `<i class="${lv}"></i><b>${tx}</b><span>${esc(tvEngine())}</span>`);
}
function tvResize(){
  if (!TV.el) return;
  const c = TV.cfg || {}, fs = (c.size || 100) / 100, safe = c.safe != null ? c.safe : 2;
  // margem de segurança (TVs que cortam as bordas) e tamanho do texto, ajustáveis pelo celular do anfitrião
  TV.el.style.padding = `${safe}vh ${safe}vw`;
  const w = innerWidth * (1 - safe / 50), h = innerHeight * (1 - safe / 50);
  const base = innerHeight > innerWidth ? Math.max(9, Math.min(30, w * .023)) : Math.max(10, Math.min(46, Math.min(h * .0185, w * .0104)));
  TV.el.style.fontSize = (base * fs).toFixed(2) + 'px';
  TV.el.style.setProperty('--z', (Math.max(.55, Math.min(w * .5 / 430, (h - 190) / 600)) * fs).toFixed(3));
  TV.el.style.setProperty('--sf', safe);
  tvSoon();
}
function tvPairWait(){
  if (TV.pair || TV.seek || !relayOK()) return;
  // as letras ficam as mesmas por um tempo: se a página recarregar, o código na TV não muda
  let code = '';
  try{ const o = JSON.parse(localStorage.getItem('lousa.tvpair') || 'null'); if (o && Date.now() - o.t < 3 * 3600e3) code = o.code; }catch(_){}
  if (!/^[A-Z]{4}$/.test(code)){ code = Array.from({length: 4}, () => 'ABCDEFGHJKLMNPRSTUVXZ'[Math.random() * 21 | 0]).join(''); try{ localStorage.setItem('lousa.tvpair', JSON.stringify({code, t: Date.now()})); }catch(_){} }
  const P = TV.pair = {code};
  relayKey(code).then(k => { if (TV.pair !== P) return; P.k = k; tvcRelay().sub('p/' + code); tvSoon(); });
}
function tvApplyCfg(){
  const c = TV.cfg || {};
  if (master && TV.on) try{ master.gain.setTargetAtTime(c.snd === 0 ? 0 : (c.vol != null ? c.vol : 80) / 100, AC.currentTime, .05); }catch(_){}
  TV.calUntil = c.cal ? Date.now() + 60000 : 0;
  tvResize(); tvState(); tvCal();
}
/* guia de bordas: moldura na margem escolhida, cantos e centro, para o anfitrião acertar tamanho e margem olhando a TV */
function tvCal(){
  const e = $('#tvCal'); if (!e) return;
  const on = !!(TV.cfg && TV.cfg.cal) && Date.now() < (TV.calUntil || 0);
  e.hidden = !on; if (!on) return;
  const c = TV.cfg || {};
  setTx(e.querySelector('b'), `${c.safe != null ? c.safe : 2}% de margem · tamanho ${c.size || 100}%`);
  setTx(e.querySelector('span'), `${innerWidth}×${innerHeight}`);
}
// conta ao anfitrião se o som desta TV já está liberado (só muda quando muda)
function tvState(force){ if (NET.role !== 'guest' || !NET.host) return; const st = {k:'tvst', snd: !!TV.snd, eng: tvEngine(), w: innerWidth, h: innerHeight, up: !TVC.R || TVC.R.ok(), t: TV.ttl || '', s: TV.sub || '', g: G ? G.mode : 'free'}, j = JSON.stringify(st); if (TV.stj === j && !force) return; TV.stj = j; hostSend(st); }
/* mensagens da sala que, na TV, viram espetáculo em vez de ação */
function tvMsg(m){
  if (m.k === 'tvcfg'){ TV.cfg = m.c || {}; try{ localStorage.setItem('lousa.tvcfg', JSON.stringify(TV.cfg)); }catch(_){} tvApplyCfg(); return true; }
  if (m.k === 'tvreload'){ setTimeout(() => location.reload(), 150); return true; }
  if (m.k === 'tvhb'){ if (m.sig !== tvSig() && Date.now() - (TV.syncAt || 0) > 6000){ TV.syncAt = Date.now(); nlog('tv-resync', m.sig + ' != ' + tvSig()); hostSend({k:'tvsync'}); } return true; }
  if (m.k === 'tvbye'){ setTimeout(() => { guestLost('', false); clearSess(); TV.note = 'O anfitrião desligou este telão.'; tvSoon(); }, 50); return true; }
  if (m.k === 'react'){ tvReact(m.id, m.e); return true; }
  if (m.k === 'act'){ tvSay(m.id, m.s); return true; }
  if (m.k === 'tvp'){ TV.prog = m.p; return true; }
  if (m.k === 'lock' || m.k === 'spect' || m.k === 'fishmsg' || m.k === 'unveil') return true;
  if (m.k === 'collect'){ NET.phase = 'revealed'; return true; }
  if (m.k === 'reveal'){ NET.phase = 'revealed'; NET.gallery = null; TV.cd = rvlNow() === 'count' ? Date.now() : 0; setTimeout(tvSoon, 3350); return true; }
  if (m.k === 'round'){ NET.gallery = null; NET.live = {}; NET.phase = 'writing'; TV.cd = 0; return true; }
  if (m.k === 'gallery'){ NET.gallery = m.list; TV.galN = (TV.galN || 0) + 1; TV.galAt = Date.now(); TV.galR = G && G.round; setTimeout(tvSoon, 7100); return true; }
  if (m.k === 'gs' && m.g && (!G || G.mode !== m.g.mode || G.round !== m.g.round)) TV.prog = null;
  return false;
}
let tvRaf = 0;
function tvSoon(){ if (!TV.on || !TV.ready || tvRaf) return; tvRaf = requestAnimationFrame(() => { tvRaf = 0; tvRender(); }); }
/* reconciliação simples: filhos com data-k são mantidos (só mudam o que mudou); novos entram animados */
function tvPatch(el, html){
  let lbNew = null;
  if (el._h === html) return; el._h = html;
  const t = document.createElement('template'); t.innerHTML = html;
  const want = [...t.content.children];
  if (!want.length || want.some(w => !w.dataset.k)){ el.innerHTML = html; tvStamp(el); tvFresh(el, true); return; }
  const have = new Map(); for (const c of [...el.children]){ if (c.dataset.k && !c.classList.contains('tv-gone')) have.set(c.dataset.k, c); else if (!c.classList.contains('tv-gone')) c.remove(); }
  // quem vai sair já sai antes de ordenar: senão ele ainda conta como vizinho e empurra (move) os que ficam
  const keys = new Set(want.map(w => w.dataset.k)), leaving = [];
  have.forEach((c, k) => { if (!keys.has(k)) leaving.push(c); });
  leaving.forEach(c => c.classList.add('tv-gone'));
  let prev = null;
  for (const w of want){
    let c = have.get(w.dataset.k);
    if (c){ have.delete(w.dataset.k); tvSync(c, w); }
    else { c = w; tvStamp(c); c.classList.add('tv-new'); tvFresh(c); if (c.classList.contains('tvlb-p')) lbNew = c; }
    // pula os que estão saindo (tv-gone): mover um nó que já está certo reinicia as animações dele
    let ref = prev ? prev.nextElementSibling : el.firstElementChild;
    while (ref && ref !== c && ref.classList.contains('tv-gone')) ref = ref.nextElementSibling;
    if (c !== ref) el.insertBefore(c, ref);
    prev = c;
    if (lbNew === c){ lbNew = null; requestAnimationFrame(() => tvLbBurst(c, true)); }
  }
  leaving.forEach(c => { if (c.classList.contains('tvlb-p')){ c.classList.add('tv-gone'); tvLbBurst(c, false); tvSnd('bye'); return; } c.classList.add('tv-gone'); const a = c.animate([{opacity:1, transform:'none'}, {opacity:0, transform:'scale(.85)'}], {duration:300, easing:'ease-in', fill:'forwards'}); a.onfinish = () => c.remove(); });
}
/* sala de espera: quem chega cai com mola e solta faíscas na sua cor; quem sai acena, sobe e os outros fecham o vão */
function tvLbBurst(c, enter){
  const fx = $('#tvFx'), av = c.querySelector('.tv-av'); if (!fx || !av) return;
  const r = av.getBoundingClientRect(), f = fx.getBoundingClientRect(), col = getComputedStyle(av).getPropertyValue('--c') || '#ffad2a';
  if (!enter){
    const w = c.offsetWidth, gap = parseFloat(getComputedStyle(c.parentNode).columnGap) || 0;
    c.style.pointerEvents = 'none';
    c.animate([{opacity:1, transform:'none', width:w + 'px', marginInline:'0'},
      {opacity:1, transform:'translateY(.2em) scale(1.1) rotate(-8deg)', width:w + 'px', marginInline:'0', offset:.22},
      {opacity:0, transform:'translateY(-4em) scale(.55) rotate(16deg)', width:w + 'px', marginInline:'0', offset:.62},
      {opacity:0, transform:'translateY(-4em) scale(.5)', width:'0px', marginInline:(-gap / 2) + 'px'}], {duration:900, easing:'ease-in-out', fill:'forwards'}).onfinish = () => c.remove();
  }
  const n = enter ? 14 : 8, cx = r.left - f.left + r.width / 2, cy = r.top - f.top + r.height / 2;
  for (let i = 0; i < n; i++){
    const d = document.createElement('i'), sz = 6 + Math.random() * 9, a = (i / n) * Math.PI * 2 + Math.random() * .5, dist = (enter ? 60 : 45) + Math.random() * 70;
    d.style.cssText = `position:absolute;left:${cx}px;top:${cy}px;width:${sz}px;height:${sz}px;border-radius:${i % 3 ? '50%' : '2px'};background:${col};margin:${-sz / 2}px 0 0 ${-sz / 2}px;opacity:0`;
    fx.appendChild(d);
    const dy = enter ? 0 : -30, dl = enter ? 380 : 120;
    d.animate([{opacity:1, transform:'translate(0,0) scale(1)'}, {opacity:1, transform:`translate(${Math.cos(a) * dist * .7}px,${Math.sin(a) * dist * .7 + dy}px) rotate(120deg) scale(1)`, offset:.55}, {opacity:0, transform:`translate(${Math.cos(a) * dist}px,${Math.sin(a) * dist + dy + (enter ? 40 : 0)}px) rotate(260deg) scale(.3)`}],
      {duration:700 + Math.random() * 300, delay: dl, easing:'cubic-bezier(.15,.7,.3,1)', fill:'both'}).onfinish = () => d.remove();
  }
  if (enter){ const ring = document.createElement('i'); ring.style.cssText = `position:absolute;left:${cx}px;top:${cy}px;width:${r.width}px;height:${r.width}px;margin:${-r.width / 2}px 0 0 ${-r.width / 2}px;border-radius:50%;border:.25em solid ${col};opacity:0;box-sizing:border-box`;
    fx.appendChild(ring); ring.animate([{opacity:.9, transform:'scale(.9)'}, {opacity:0, transform:'scale(2.6)'}], {duration:900, delay:380, easing:'cubic-bezier(.2,.7,.3,1)', fill:'both'}).onfinish = () => ring.remove(); }
}
function tvSync(c, w){
  const keep = c.classList.contains('tv-new');
  for (const a of [...w.attributes]) if (c.getAttribute(a.name) !== a.value) c.setAttribute(a.name, a.value);
  // data-keep: o conteúdo é cuidado por outro código (relógio, miniatura, QR, pódio); só os atributos do molde mudam
  if (w.hasAttribute('data-keep')){ if (keep) c.classList.add('tv-new'); return; }
  for (const a of [...c.attributes]) if (!w.hasAttribute(a.name)) c.removeAttribute(a.name);
  if (keep) c.classList.add('tv-new');
  if (w.hasAttribute('data-list')){ tvPatch(c, w.innerHTML); return; }
  // compara com o molde da última vez (não com o DOM vivo, que o ajuste de cores das TVs antigas altera)
  const prev = c._w !== undefined ? c._w : c.innerHTML;
  if (prev !== w.innerHTML){ const wh = w.innerHTML; tvMorph(c, w); c._w = wh; tvFresh(c); if (w.hasAttribute('data-flash')) c.animate([{transform:'scale(1.06)', filter:'brightness(1.6)'}, {transform:'none', filter:'none'}], {duration:900, easing:'cubic-bezier(.2,.8,.3,1)'}); }
}
// atualiza só o que mudou dentro de um pedaço: nós iguais ficam (as animações não recomeçam e as transições andam)
function tvMorph(a, b){
  const an = [...a.childNodes], bn = [...b.childNodes];
  bn.forEach((y, i) => {
    const x = an[i];
    if (!x){ a.appendChild(y); if (y.nodeType === 1) tvStamp(y); return; }
    if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName || (x.nodeType === 1 && (x.getAttribute('data-k') !== y.getAttribute('data-k') || x.className !== y.className && /\b(in|tv-new)\b/.test(y.className)))){ a.replaceChild(y, x); if (y.nodeType === 1) tvStamp(y); return; }
    if (x.nodeType !== 1){ if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; return; }
    for (const at of [...x.attributes]) if (!y.hasAttribute(at.name)) x.removeAttribute(at.name);
    for (const at of [...y.attributes]) if (x.getAttribute(at.name) !== at.value) x.setAttribute(at.name, at.value);
    if (x.tagName === 'CANVAS' || x.tagName === 'INPUT' || x.hasAttribute('data-keep')) return;
    const yh = x.hasAttribute('data-k') ? y.innerHTML : null;
    tvMorph(x, y);
    if (yh !== null) x._w = yh;
  });
  for (let i = bn.length; i < an.length; i++) an[i].remove();
}
// guarda o molde de cada pedaço com chave logo que entra (antes de qualquer ajuste de estilo)
function tvStamp(el){ el._w = el.innerHTML; const l = el.querySelectorAll('[data-k]'); for (let i = 0; i < l.length; i++) l[i]._w = l[i].innerHTML; }
// som de quem acabou de entrar na tela
function tvFresh(el, inner){ const l = [...el.querySelectorAll('[data-snd]')]; if (!inner && el.dataset && el.dataset.snd) l.unshift(el); l.forEach(x => tvSnd(x.dataset.snd)); }
function tvRender(){
  if (!TV.el) return;
  if (!TV.pair && !TV.seek) tvPairWait();
  // sala anterior sem responder (o celular fechou o app ou abriu outra sala): volta ao pareamento
  if (TV.lost && NET.role === 'guest' && Date.now() - (NET.hostSeen || 0) > 30000){ TV.lost = false; guestLost('A sala não responde mais. Pareie de novo com as letras', false); clearSess(); TV.note = 'A sala anterior parou de responder. Pareie de novo com as letras acima.'; }
  // navegador que já libera o som (ex.: transmitido para o Chromecast): some o botão
  if (!TV.snd && AC && AC.state === 'running'){ TV.snd = true; $('#tvSnd').hidden = true; tvApplyCfg(); }
  if (NET.role === 'guest' && TV.stj === undefined) tvState();
  let sc; try{ sc = tvScene(); }catch(e){ nlog('tv-err', String(e && e.message)); sc = {k:'err', t:'Telão', h:`<div class="tv-wait" data-k="w"><b>Um instante…</b></div>`}; }
  const gk = G ? G.mode : 'free', g = TVG[gk] || TVG.free, root = TV.el;
  if (root.dataset.g !== gk){ root.dataset.g = gk; root.style.setProperty('--a', g[1]); root.style.setProperty('--a2', g[2]); }
  const tc = TV.cfg || {};
  root.classList.toggle('stripsm', !!sc.sm);
  root.classList.toggle('nostrip', sc.strip === false || !NET.role || tc.strip === 0);
  tvLinkTick(); tvCal();
  setHTML($('#tvBrand'), `<span class="tv-logo"><i></i><i></i><i></i></span><b>Lousa</b>${NET.role ? `<span>${G ? g[0] : 'Telão'}</span>` : ''}${NET.role && TV.pair && TVC.R && TVC.R.ok() ? `<em class="tv-pc" title="Letras deste telão">${TV.pair.code}</em>` : ''}`);
  const tk = (sc.t || '') + '|' + (sc.s || ''), tt = $('#tvTitle');
  if (TV.ttk !== tk){ TV.ttk = tk; const pl = h => { const d = document.createElement('div'); d.innerHTML = String(h || ''); return (d.textContent || '').slice(0, 60); }; TV.ttl = pl(sc.t); TV.sub = pl(sc.s); tvState(); }
  if (tt._k !== tk){ const first = tt._k === undefined; tt._k = tk; tt.innerHTML = `<b>${sc.t || ''}</b>${sc.s ? `<span>${sc.s}</span>` : ''}`; if (!first) tt.animate([{opacity:0, transform:'translateY(-.6em)'}, {opacity:1, transform:'none'}], {duration:450, easing:'cubic-bezier(.3,1.4,.5,1)'}); }
  const jc = $('#tvJoin'), link = NET.code ? roomLink(NET.code) : '';
  jc.hidden = !NET.code || !!sc.qr || !NET.role || tc.qr === 0;
  if (!jc.hidden) setHTML(jc, `<canvas data-qr="${esc(link)}"></canvas><div><small>Entre na sala</small><b>${NET.code}</b></div>`);
  // cena: troca inteira quando muda de momento; dentro do mesmo momento, só o que mudou
  const main = $('#tvMain'); let wrap = main.querySelector('.tv-scw:not(.out)'), cur = wrap && wrap.firstElementChild;
  if (!wrap || wrap.dataset.k !== sc.k){
    if (wrap){ const o = wrap; o.classList.add('out'); setTimeout(() => o.remove(), 260); }
    wrap = document.createElement('div'); wrap.className = 'tv-scw in'; wrap.dataset.k = sc.k;
    cur = document.createElement('div'); cur.className = 'tv-sc ' + (sc.cls || ''); wrap.appendChild(cur);
    cur._h = sc.h; cur.innerHTML = sc.h; tvStamp(cur); main.appendChild(wrap); tvFresh(cur, true);
    if (sc.snd) tvSnd(sc.snd);
  } else { cur.className = 'tv-sc ' + (sc.cls || ''); tvPatch(cur, sc.h); }
  tvPatch($('#tvStrip'), sc.strip === false || !NET.role ? '' : tvStrip(sc));
  { const n = gPlayers().length, st = $('#tvStrip'), per = innerHeight > innerWidth * 1.05 ? 3 : n > 12 ? 7 : 6, rows = Math.max(1, Math.ceil(n / per)), cols = Math.max(1, Math.ceil(n / rows));
    st.classList.toggle('many', n > 8); st.style.setProperty('--cols', cols); st.style.setProperty('--pw', n > 12 ? '11em' : n > 8 ? '13em' : '15em'); }
  // sorteio da letra: a mesma animação dos celulares, no instante combinado
  if (G && G.mode === 'stop' && G.phase === 'draw' && TV.dShown !== G.letter + G.spin){ const getSt = () => TV.el.querySelector(`.tvd[data-k="d${G.spin}"] .dstage`); if (getSt()){ TV.dShown = G.letter + G.spin; drawAt(getSt); } }
  tvPost(root);
  if (sc.post) sc.post(cur);
  tvClocks();
  gapFix(TV.el);
  tvFit(cur);
}
/* encaixe: se a cena não cabe na área livre (TV pequena, muita gente, texto grande), ela encolhe por inteiro e fica centralizada */
function tvFit(sc){
  if (!sc || !sc.isConnected) return;
  const cs = getComputedStyle(sc), pt = parseFloat(cs.paddingTop) || 0, pb = parseFloat(cs.paddingBottom) || 0, pl = parseFloat(cs.paddingLeft) || 0, pr = parseFloat(cs.paddingRight) || 0;
  const W = sc.clientWidth - pl - pr, H = sc.clientHeight - pt - pb;
  let t = Infinity, b = -Infinity, l = Infinity, r = -Infinity;
  for (let i = 0; i < sc.children.length; i++){
    const k = sc.children[i]; if (k.classList.contains('tv-gone')) continue;
    // o que está fora do fluxo (selo no canto, balão) não faz parte do bloco: contá-lo deslocava a cena inteira
    const pos = getComputedStyle(k).position; if (pos === 'absolute' || pos === 'fixed') continue;
    // palcos de tamanho fixo (o conteúdo é ampliado por dentro) não crescem com o que se mexe neles: medir só a caixa
    const fixed = k.classList.contains('tvcx-box') || k.classList.contains('tvstp-box') || k.classList.contains('tvd') || k.classList.contains('ss-tvbox') || !!k.querySelector(':scope > .tvcx-box, :scope > .tvstp-box');
    const h = fixed ? k.offsetHeight : Math.max(k.offsetHeight, k.scrollHeight), w = fixed ? k.offsetWidth : Math.max(k.offsetWidth, k.scrollWidth);
    if (!h && !w) continue;
    t = Math.min(t, k.offsetTop); b = Math.max(b, k.offsetTop + h); l = Math.min(l, k.offsetLeft); r = Math.max(r, k.offsetLeft + w);
  }
  // a escala só diminui dentro de uma mesma cena (nunca "cresce de volta"): o que se mexe dentro não faz a cena saltar
  let tf = '';
  const dk = Math.round(W) + 'x' + Math.round(H); if (sc._tfd !== dk){ sc._tfd = dk; sc._tfs = 0; }
  if (t !== Infinity && W > 0 && H > 0){
    const need = (t < pt - 1 || b > pt + H + 1 || l < pl - 1 || r > pl + W + 1);
    let s = need ? Math.max(.28, Math.min(1, H / (b - t), W / (r - l))) : 1;
    if (sc._tfs && sc._tfs < s) s = sc._tfs;
    if (s < 1){
      const tx = pl + (W - (r - l) * s) / 2 - l * s, ty = pt + (H - (b - t) * s) / 2 - t * s;
      tf = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) scale(${s.toFixed(3)})`; sc._tfs = s;
    }
  }
  if (sc._tf !== tf){ sc._tf = tf; sc.style.transformOrigin = '0 0'; sc.style.transform = tf; }
}
function tvPost(root){
  tvCxPost(root); tvStopPost(root); ssTvPost(root);
  root.querySelectorAll('canvas[data-qr]').forEach(c => { if (c._q !== c.dataset.qr){ c._q = c.dataset.qr; try{ drawQR(c, c.dataset.qr); }catch(_){} } });
  const list = galList();
  rsHydrate(root);
  root.querySelectorAll('[data-mini]').forEach(el => { const g = list.find(x => x.id === el.dataset.mini); if (g && el._s !== g && el.clientWidth){ el._s = g; try{ renderMini(el, g); }catch(_){} } });
}
/* relógio grande: anda com o cronômetro da sala */
function tvClockHTML(){ return `<div class="tv-clock" data-k="clk" data-keep><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="bg" cx="50" cy="50" r="44"/><circle class="fg" cx="50" cy="50" r="44" pathLength="100"/></svg><b></b></div>`; }
function tvTick(left){
  if (!TV.el) return;
  const s = Math.ceil(left / 1000), p = TM.dur ? Math.max(0, Math.min(1, left / TM.dur)) : 0;
  const hot = s <= 5 && left > 0; TV.el.classList.toggle('hot', hot);
  if (hot && TV.hotS !== s){ TV.hotS = s; tvSnd('tick'); } else if (!hot) TV.hotS = 0;
  TV.el.querySelectorAll('.tv-clock').forEach(c => { setTx(c.lastChild, fmtT(Math.max(0, left))); c.querySelector('.fg').style.strokeDashoffset = (100 * (1 - p)).toFixed(2); c.classList.toggle('warn', s <= 10 && s > 5); c.classList.toggle('hot', s <= 5 && left > 0); c.classList.remove('idle'); });
}
function tvClocks(){
  if (TM.run) tvTick(tmLeft());
  else { TV.el.classList.remove('hot'); TV.el.querySelectorAll('.tv-clock').forEach(c => { c.classList.add('idle'); c.classList.remove('warn', 'hot'); if (TM.paused) setTx(c.lastChild, fmtT(TM.left || 0)); }); }
}
/* sons do telão (só depois de alguém tocar na TV: os navegadores exigem) */
function tvSnd(k){
  if (!TV.snd || !k || !ac()) return;
  const now = performance.now(); (TV.sndAt || (TV.sndAt = {})); if (now - (TV.sndAt[k] || 0) < 250) return; TV.sndAt[k] = now;
  try{
    if (k === 'whoosh') noise({f:1600, f2:260, ft:'lowpass', dur:.6, vol:.07, att:.1});
    else if (k === 'pop') tone({f:520, f2:880, dur:.12, vol:.05, type:'triangle'});
    else if (k === 'reel'){ for (let i = 0; i < 18; i++) tone({f:900 + (i % 3) * 120, dur:.03, vol:.035, type:'square', lp:2400, delay: Math.pow(i / 18, 1.9) * 1.7}); arp([523, 659, 784, 1047], {dur:.35, vol:.07, type:'triangle', delay:1.85, step:.07}); }
    else if (k === 'stop'){ noise({f:300, ft:'lowpass', dur:.5, vol:.25, att:.005}); tone({f:110, f2:55, dur:.5, vol:.2, type:'sawtooth', lp:900}); tone({f:880, dur:.25, vol:.06, type:'square', lp:2000, delay:.05}); }
    else if (k === 'ok') arp([523, 659, 784], {dur:.3, vol:.07, type:'triangle', step:.06});
    else if (k === 'no'){ tone({f:330, f2:200, dur:.35, vol:.08, type:'sawtooth', lp:1200}); tone({f:247, f2:150, dur:.4, vol:.06, type:'sawtooth', lp:1000, delay:.12}); }
    else if (k === 'match'){ arp([523, 659, 784, 1047, 1319], {dur:.4, vol:.07, type:'triangle', step:.05}); noise({f:4000, f2:9000, ft:'highpass', dur:.5, vol:.04, delay:.2}); }
    else if (k === 'bye') tone({f:660, f2:330, dur:.22, vol:.05, type:'triangle'});
    else if (k === 'flip') noise({f:2200, f2:700, dur:.18, vol:.06, q:.7});
    else if (k === 'cd'){ [0, 1, 2].forEach(i => tone({f:660, dur:.12, vol:.08, type:'square', lp:1800, delay:i})); tone({f:1320, dur:.4, vol:.09, type:'square', lp:2400, delay:3}); }
    else if (k === 'roll'){ for (let i = 0; i < 10; i++) noise({f:1800 + Math.random() * 1500, dur:.04, vol:.07, q:2, delay: i * .07 + Math.random() * .03}); tone({f:392, f2:523, dur:.2, vol:.05, type:'triangle', delay:.75}); }
    else if (k === 'chord') arp([392, 494, 587, 784], {dur:.5, vol:.06, type:'sine', step:.08});
    else if (k === 'sad') arp([392, 330, 262], {dur:.4, vol:.06, type:'triangle', step:.14});
    else if (k === 'rank') arp([440, 554, 659], {dur:.25, vol:.05, type:'triangle', step:.09});
    else if (k === 'tick') tone({f:1040, dur:.07, vol:.06, type:'square', lp:2200});
  }catch(_){}
}
/* reações e balões: saem do avatar de quem mandou */
function tvAnchor(id){
  const el = TV.el && [...TV.el.querySelectorAll('#tvStrip .tv-p')].find(x => x.dataset.k === id);
  if (!el || TV.el.classList.contains('nostrip')) return {x: innerWidth * (.15 + Math.random() * .7), y: innerHeight * .92};
  const r = el.getBoundingClientRect(); return {x: r.left + Math.min(r.width / 2, 40), y: r.top};
}
/* confetes do fundo: posição, tamanho, balanço e tempo espalhados (sem seguir uma ordem), gerados por uma sequência fixa para não mudar a cada redesenho */
function tvBits(){
  let h = 20240611; const rnd = () => (h = (h * 16807) % 2147483647) / 2147483647; let o = '';
  for (let i = 0; i < 16; i++){
    const x = (i * 6.18 % 1) * 100 * .94 + 2 + rnd() * 3, sz = .55 + rnd() * .75, dur = 15 + rnd() * 17, dl = -rnd() * 30, sw = 1.2 + rnd() * 2, r = 120 + rnd() * 500;
    o += `<b style="--x:${x.toFixed(1)}%;--sz:${sz.toFixed(2)}em;--dur:${dur.toFixed(1)}s;--dl:${dl.toFixed(1)}s;--swd:${sw.toFixed(1)}s;--rot:${r.toFixed(0)}deg;--k:${i % 4}"></b>`;
  }
  return o;
}
function tvReact(id, e){
  if (!REACTS.includes(e) || !TV.el || (TV.cfg && TV.cfg.rx === 0)) return;
  const box = $('#tvFx'); if (box.children.length > 30) box.firstChild.remove();
  const p = tvAnchor(id), r = gCard(id), c = /^#[0-9a-f]{6}$/i.test(r.accent || '') ? r.accent : '#ffad2a';
  const i = document.createElement('i'); i.className = 'tv-rx';
  const dur = 3 + Math.random();
  i.style.cssText = `left:${p.x}px;top:${p.y}px;--c:${c};--dx:${Math.round((Math.random() - .5) * 160)}px;--rot:${Math.round((Math.random() - .5) * 40)}deg;--dur:${dur.toFixed(2)}s`;
  i.innerHTML = `<span>${e}<em class="tv-rxn">${tvAv(id)}<b>${esc(r.name || 'Jogador')}</b></em></span>`;
  box.appendChild(i); setTimeout(() => i.remove(), dur * 1000 + 100);
  tvSnd('pop');
}
// 1 = sempre; número maior = tempo mínimo (ms) entre dois balões da mesma pessoa e do mesmo tipo
const TV_SAY = {ready:1, unready:1, join:1, leave:1, show:1, dispute:1, typing:9000, drawing:9000, erasing:7000};
const TV_ACT = {typing:1, drawing:1, erasing:1, ready:1, unready:1};
// ações do celular que viram balão na TV: a lousa livre e a escrita do Segue o Fluxo mostram tudo; nos outros jogos só quem escreve ou desenha no caderno
function tvActOk(s){
  if (!TV_ACT[s]) return true;
  if (!G) return true;
  if (G.mode === 'fluxo') return G.phase === 'write';
  if (G.mode === 'rabisco') return G.phase === 'step';
  return false;
}
/* frase da TV: as dos celulares (que escalonam com a insistência) mais comentários que só fazem sentido com a mesa toda à vista */
function tvPhrase(id, s, r){
  if (s === 'ready'){
    const rs = gPlayers(), n = rs.filter(x => x.ready).length;
    if (rs.length > 2 && n === 1 && Math.random() < .7) return pick(['foi o primeiro a terminar', 'saiu na frente', 'abriu a vantagem']);
    if (rs.length > 2 && n >= rs.length && Math.random() < .8) return pick(['foi o último a terminar e a mesa esperou', 'fechou a fila, finalmente', 'chegou em último, mas chegou']);
  }
  return phraseFor(id, s) || pick(PHRASES[s][0]);
}
/* atividade da mesa vira frase: dentro da carta da pessoa (no lugar do status) ou, sem carta, na faixa "Ao vivo" do rodapé. Nada flutua sobre o jogo */
function tvSay(id, s){
  const r = NET.roster.find(x => x.id === id); if (!r || !PHRASES[s] || !TV_SAY[s] || !TV.el || (TV.cfg && TV.cfg.rx === 0)) return;
  if (tvPriv() && TV_ACT[s]) return;
  if (!tvActOk(s)) return;
  const now = Date.now();
  if (TV_ACT[s] && now - (TV.sayAt || 0) < 1200) return;
  (TV.say || (TV.say = {})); const k = id + s;
  if (TV_SAY[s] > 1 && now - (TV.say[k] || 0) < TV_SAY[s]) return;
  TV.say[k] = now; TV.sayAt = now;
  const txt = tvPhrase(id, s, r);
  const card = [...TV.el.querySelectorAll('.tvw[data-k] .tvw-st')].some(e => e.closest('.tvw').dataset.k === id);
  if (card){
    (TV.says || (TV.says = {}))[id] = {t: txt, seq: ++TV.sayN || (TV.sayN = 1), until: now + 5500};
    setTimeout(tvSoon, 5600); tvSoon();
  } else {
    TV.feed = {id, t: txt, seq: (TV.feedN = (TV.feedN || 0) + 1)};
    const box = $('#tvSay'); if (!box) return;
    box.innerHTML = `<span class="tv-say-in" data-s="${TV.feed.seq}"><span class="tv-say-av">${tvAv(id)}</span><span class="tv-say-tx"><b>${esc(r.name || 'Jogador')}</b> ${esc(txt)}</span></span>`;
    box.classList.add('on');
    const q = TV.feed.seq; setTimeout(() => { if (TV.feed && TV.feed.seq === q){ box.classList.remove('on'); TV.feed = null; } }, 5000);
  }
}
/* espaço do status da carta: mostra a frase por alguns segundos e volta ao status */
function tvSaySlot(id, st){
  const m = TV.says && TV.says[id];
  if (m && m.until > Date.now()) return `<span class="tvw-st say on" data-k="sy${m.seq}">${esc(m.t)}</span>`;
  return `<span class="tvw-st say" data-k="st">${st}</span>`;
}
/* ---------- peças das cenas ---------- */
/* grade de cartas dos jogadores: colunas e linhas certas para a quantidade e o formato da tela (2 a 16+), sem sobrepor */
function tvGrid(n){
  const port = innerHeight > innerWidth * 1.05;
  const cols = Math.max(1, port ? (n <= 2 ? n : n <= 4 ? 2 : n <= 9 ? 3 : n <= 16 ? 4 : 5) : (n <= 4 ? n : n <= 8 ? 4 : n <= 10 ? 5 : n <= 12 ? 6 : n <= 16 ? 8 : 9));
  const rows = Math.ceil(n / cols), cs = rows <= 1 ? 1 : rows === 2 ? .8 : rows === 3 ? .62 : .5;
  return `--n:${n};--cols:${cols};--rows:${rows};--cs:${cs}`;
}
/* andamento escondido: cartas viradas sem rosto nem nome; as primeiras acendem conforme a mesa termina, sem dizer quem */
function tvAnon(n, done){
  return `<div class="tvw-grid" data-k="grid" data-list style="${tvGrid(n)}">${Array.from({length: n}, (_, i) => `<div class="tvw anon ${i < done ? 'ready' : ''}" data-k="a${i}" data-list style="--i:${i};--c:#8d8a96"><div class="tvw-back" data-k="b"><span class="tvw-q">?</span></div>${i < done ? `<i class="tvw-ok" data-k="ok" data-snd="pop">${ico('ok', 3)}</i>` : ''}</div>`).join('')}</div>`;
}
// com "esconder andamento" a TV só mostra totais: nada de quem terminou, quem está escrevendo ou o que aparece nos quadros
const tvPriv = () => !!(TV.cfg && TV.cfg.priv);
function tvAv(id, cls){ const r = gCard(id), c = /^#[0-9a-f]{6}$/i.test(r.accent || '') ? r.accent : '#ffad2a';
  return `<span class="tv-av ${cls || ''}" style="--c:${c};--oc:${lum(c) > .6 ? '#161616' : '#fff'}">${avatarHTML(r)}</span>`; }
const tvIds = () => gPlayers().map(r => r.id);
const tvNm = id => esc(gName(id));
const tvAcc = id => { const c = gCard(id).accent; return /^#[0-9a-f]{6}$/i.test(c || '') ? c : '#ffad2a'; };
function tvScore(id){
  if (!G){ const v = NET.scores[id] || 0; return Object.values(NET.scores).some(x => x) ? `<b class="tv-ps">${v}</b>` : ''; }
  if (G.mode === 'fluxo') return G.round ? `<b class="tv-ps">${svg(FISH, 1.8)}${(G.fish || {})[id] || 0}</b>` : '';
  return G.round ? `<b class="tv-ps">${(G.totals || {})[id] || 0}</b>` : '';
}
function tvBadge(r){
  // "pronto" e "escrevendo" só valem na lousa (sem jogo ou na escrita do Segue o Fluxo)
  if (NET.phase === 'revealed' || tvPriv() || (G && !(G.mode === 'fluxo' && G.phase === 'write'))) return null;
  if (r.ready) return {c:'ok', h:'pronto'};
  if (r.st === 'typing' || r.st === 'drawing' || r.st === 'erasing') return {c:'typ', h:`${{typing:'escrevendo', drawing:'desenhando', erasing:'apagando'}[r.st]}<i class="tv-dots"><i></i><i></i><i></i></i>`};
  return null;
}
function tvStrip(sc){
  return gPlayers().map(r => { const b = tvPriv() ? null : sc.badge ? sc.badge(r.id, r) : tvBadge(r);
    return `<div class="tv-p ${b ? b.c : ''} ${r.host ? 'host' : ''}" data-k="${esc(r.id)}">${tvAv(r.id)}<span class="tv-pt"><span class="tv-pn">${esc(r.name || 'Jogador')}</span><span class="tv-pb">${b ? b.h : ''}</span></span>${tvScore(r.id)}</div>`; }).join('');
}
function tvJoinBig(title){
  if (!NET.code) return '';
  return `<div class="tv-big-qr" data-k="qr" data-list><canvas data-k="cv" data-qr="${esc(roomLink(NET.code))}" data-keep></canvas><div data-k="tx"><small>${title || 'Entre pelo celular'}</small><b>${NET.code}</b><span>Câmera no QR, ou <b>Sala › Entrar na sala</b> e digite o código</span></div></div>`;
}
function tvRace(n, done){
  const ids = tvIds(), P = TV.prog || {};
  if (tvPriv()){ const d = ids.filter(done).length, t = Math.max(1, ids.length);
    return `<div class="tv-race tvr-priv" data-k="race" data-list><div class="tvr-all" data-k="all"><div class="tvr-pips">${ids.map((_, i) => `<i class="${i < d ? 'on' : ''}"></i>`).join('')}</div><b data-flash>${d} de ${ids.length}</b><small>${d === 1 ? 'terminou' : 'terminaram'}</small></div></div>`; }
  const cnt = id => P[id] != null ? P[id] : G && G.ans && G.ans[id] ? Object.values(G.ans[id]).filter(x => String(x || '').trim()).length : 0;
  return `<div class="tv-race" data-k="race" data-list>${ids.map((id, i) => { const v = Math.min(n, cnt(id)), d = done(id);
    return `<div class="tvr ${d ? 'done' : ''}" data-k="${esc(id)}" style="--i:${i};--c:${tvAcc(id)};--n:${n}"><span class="tvr-nm">${tvNm(id)}</span><span class="tvr-tr"><span class="tvr-run" style="transform:translateX(calc(${((d ? 1 : v / n) - 1).toFixed(3)} * (100% - 3.2em) - ${d ? 0 : .9}em))">${tvAv(id)}</span></span><b class="tvr-n" data-flash>${d ? ico('ok', 3) : `${v}/${n}`}</b></div>`; }).join('')}</div>`;
}
function tvRank(rows, o){
  const max = Math.max(1, ...rows.map(x => Math.abs(x.t)));
  return `<div class="tv-rank" data-k="rank" data-list>${rows.map((x, i) => `<div class="tvk ${i === 0 ? 'lead' : ''}" data-k="${esc(x.id)}" style="--i:${i};--c:${tvAcc(x.id)};--w:${Math.max(.04, Math.abs(x.t) / max).toFixed(3)}">
    <span class="tvk-pos">${x.pos || i + 1}</span>${tvAv(x.id)}<span class="tvk-nm">${tvNm(x.id)}</span><span class="tvk-bar"><i></i></span><span>${x.add ? `<i class="tvk-add">${x.add}</i>` : ''}</span><b class="tvk-v" data-flash>${x.v}</b></div>`).join('')}</div>`;
}
function tvPool(){
  const p = Math.max(0, Math.min(1, G.left / Math.max(1, G.cfg.pool)));
  return `<div class="tv-pool" data-k="pool"><span class="tv-fishes">${[0, 1, 2, 3, 4].map(i => `<i style="--i:${i}">${svg(FISH, 1.7)}</i>`).join('')}</span><div class="tv-pool-b"><span style="transform:scaleX(${p.toFixed(3)})"></span></div><b data-flash>${G.left}</b><small>de ${G.cfg.pool} peixes no cardume</small></div>`;
}
function tvLounge(mode, extra){
  const L = loungeInfo(mode);
  return {k:'lg-' + mode, t: L.name, s:'preparando a partida', qr:true, cls:'sc-lg', h:`
    <section class="tvl-hero" data-k="hero"><div class="tv-art">${loungeArt(mode)}</div><b class="tvl-name">${L.name}</b><span class="tvl-tag">${L.tag}</span><p class="tvl-goal">${L.goal}</p></section>
    <section class="tvl-mid" data-k="mid" data-list><h3 data-k="h1">Como se joga</h3><ol class="tvl-steps" data-k="steps">${L.steps.map(([ic, t], i) => `<li style="--i:${i}"><span>${i + 1}</span><p>${t}</p></li>`).join('')}</ol>
      <h3 data-k="h2">Regras desta partida</h3><ul class="tvl-rules" data-k="rules" data-list>${L.rules.map(([k, ic, t], i) => `<li data-k="${k}" data-flash style="--i:${i}"><span>${svg(LG_I[ic], 1.9)}</span><p>${t}</p></li>`).join('')}</ul></section>
    <section class="tvl-side" data-k="side" data-list>${tvJoinBig('Ainda dá tempo de entrar')}${extra || ''}</section>`};
}
function tvPodium(rows, sub, aw){
  return {k:'end' + G.v0, t:'Fim de jogo', s: sub, strip:false, cls:'sc-end', h:`<div class="tv-cer" data-k="cer" data-keep>${cerHTML(rows)}</div>${aw && aw.length ? `<div class="tv-aw" data-k="aw" data-keep>${awardsHTML(aw)}</div>` : ''}`, post: root => cerRun(root)};
}
function tvWriting(title, sub, top){
  const rs = gPlayers(), ready = rs.filter(r => r.ready).length;
  return {k:'write-' + (G ? G.mode + G.round : 'free'), t: title, s: sub, cls:'sc-write', h:`
    <div class="tvw-top" data-k="top" data-list>${top || ''}${TM.run || TM.paused ? tvClockHTML() : ''}<div class="tvw-cnt" data-k="cnt"><b data-flash>${ready}</b><span>de ${rs.length} ${rs.length === 1 ? 'pronto' : 'prontos'}</span></div></div>
    ${tvPriv() ? tvAnon(rs.length, ready) : `<div class="tvw-grid" data-k="grid" data-list style="${tvGrid(rs.length)}">${rs.map((r, i) => { const pv = tvPriv(), live = !pv && !NET.secret && NET.live[r.id], b = tvBadge(r), rd = r.ready && !pv;
      return `<div class="tvw ${rd ? 'ready' : ''} ${b ? b.c : ''}" data-k="${esc(r.id)}" data-list style="--i:${i};--c:${tvAcc(r.id)}">
        ${live ? `<div class="tvw-mini" data-k="m" data-mini="${esc(r.id)}" data-keep></div>` : `<div class="tvw-back" data-k="b">${tvAv(r.id, 'xl')}${tvSaySlot(r.id, rd ? 'pronto!' : b ? b.h : 'pensando…')}</div>`}
        <b class="tvw-nm" data-k="n">${esc(r.name || 'Jogador')}</b>${rd ? `<i class="tvw-ok" data-k="ok" data-snd="pop">${ico('ok', 3)}</i>` : ''}</div>`; }).join('')}</div>`}`};
}
function tvGallery(title, sub){
  const cd = TV.cd && Date.now() - TV.cd < 3300;
  if (cd) return {k:'cd' + TV.cd, t: title, s:'todo mundo mostra junto', cls:'sc-cd', snd:'cd', h:`<div class="tv-cd" data-k="cd">${[3, 2, 1].map((n, i) => `<b style="--d:${i}s">${n}</b>`).join('')}<b class="go" style="--d:3s">Já!</b></div>`};
  const list = NET.gallery;
  if (!list) return {k:'collect', t: title, s:'recolhendo os quadros…', h:`<div class="tv-wait" data-k="w"><span class="tv-spin"></span><b>Recolhendo os quadros</b></div>`};
  return {k:'gal' + (TV.galN || 0), t: title, s: sub || `${list.length} ${list.length === 1 ? 'quadro' : 'quadros'}`, cls:'sc-gal', snd:'whoosh', h:`<div class="tv-gal" data-k="gal" data-list style="--n:${list.length}">${list.map((g, i) => `<figure class="tvg" data-k="${esc(g.id)}" data-list style="--i:${i};--c:${tvAcc(g.id)};--r:${((i * 37) % 7 - 3) * .8}deg"><div class="tvg-mini" data-k="m" data-mini="${esc(g.id)}" data-keep></div><figcaption data-k="c">${tvAv(g.id)}${tvNm(g.id)}</figcaption></figure>`).join('')}</div>`};
}
/* ---------- cenas ---------- */
function tvScene(){
  if (!NET.role) return tvPairScene();
  if (G && G.mode === 'stop') return tvStopScene();
  if (G && G.mode === 'fluxo') return tvFluxoScene();
  if (G && G.mode === 'con') return tvConScene();
  if (G && G.mode === 'rabisco') return tvRabiscoScene();
  if (G && G.mode === 'senha') return tvSenhaScene();
  return tvFreeScene();
}
function tvPairScene(){
  const P = TV.pair, joining = TV.seek ? TV.seek.code : null;
  if (joining) return {k:'joining', t:'Telão', s:'conectando', strip:false, h:`<div class="tv-wait" data-k="w"><span class="tv-spin"></span><b>Entrando na sala ${esc(joining)}…</b><span>${esc(TV.note || '')}</span></div>`};
  const ok = relayOK(), up = TVC.R && TVC.R.ok();
  return {k:'pair', t:'', strip:false, cls:'sc-pair', h:`
    <div class="tvpair-art" data-k="art">${['stop', 'fluxo', 'con', 'rabisco', 'senha'].map(m => `<div class="tvpair-g"><div class="tvpair-ar"><div class="tv-art">${loungeArt(m)}</div></div><b>${TVG[m][0]}</b></div>`).join('')}</div>
    <div class="tvpair-h" data-k="h"><b>Telão da festa</b><span>Adedonha, Segue o Fluxo, Conexões, Rabisco Sem Fio e Super Senha na tela grande</span></div>
    ${ok ? `<div class="tvpair-code" data-k="code${P ? P.code : ''}">${P ? [...P.code].map((L, i) => `<b style="--i:${i}">${L}</b>`).join('') : '<span class="tv-spin"></span>'}</div>
    <p class="tvpair-how" data-k="how">No celular de quem criou a sala: <b>Sala</b> › <b>Telão</b> › digite estas letras</p>
    <label class="tvpair-or" data-k="or" data-keep>ou o código da sala aqui <input id="tvCode" inputmode="numeric" maxlength="4" placeholder="0000" autocomplete="off"></label>`
    : `<p class="tvpair-how" data-k="how">Este navegador não consegue abrir o telão. Tente outro navegador nesta TV.</p>`}
    ${ok && !up && TVC.R ? `<p class="tvpair-note" data-k="slow">${Date.now() - (TV.t0 || 0) > 12000 ? 'Ainda conectando ao servidor do telão… confira a internet da TV' : 'Conectando ao servidor do telão…'}</p>` : ''}
    ${TV.note ? `<p class="tvpair-note" data-k="note">${esc(TV.note)}</p>` : ''}
    `};
}
function tvEngine(){ const u = navigator.userAgent, c = u.match(/Chrom(?:e|ium)\/(\d+)/), w = u.match(/Web0S|webOS/i); return (w ? 'webOS · ' : '') + (c ? 'Chromium ' + c[1] : (u.match(/Version\/(\d+)[^ ]* Safari/) ? 'Safari ' + RegExp.$1 : 'navegador')) + (GAPF ? ' · compat' : '') + (CMIX.on ? '+' : ''); }
function tvFreeScene(){
  if (NET.phase === 'revealed') return tvGallery('Revelação');
  const rs = gPlayers(), c = TV.cfg || {};
  // sem jogo: sala de espera (quem já entrou e o que dá para jogar); os quadros ao vivo só se o anfitrião pedir ou der o valendo
  if (rs.length < 2 || (c.free !== 'live' && !TM.run && !TM.paused)) return tvLobby(rs);
  return tvWriting(TM.run ? 'Valendo!' : 'Na lousa', NET.secret ? 'cada um escreve no seu celular · segredo até a revelação' : 'quadros ao vivo');
}
function tvLobby(rs){
  const games = [['stop', 'Adedonha'], ['fluxo', 'Segue o Fluxo'], ['con', 'Conexões'], ['rabisco', 'Rabisco Sem Fio'], ['senha', 'Super Senha']];
  return {k:'lobby', t: rs.length < 2 ? 'Chama a turma!' : 'Sala de espera', s:`sala de ${esc(NET.hostName || 'anfitrião')}`, qr:true, strip:false, cls:'sc-lobby', h:`
    <div class="tvlb-row" data-k="row" data-list>
      <section class="tvlb-join" data-k="join" data-list>${tvJoinBig('Entre pelo celular')}</section>
      <section class="tvlb-who" data-k="who" data-list><h3 data-k="h"><b>${rs.length}</b> ${rs.length === 1 ? 'na sala' : 'na sala'}</h3>
        <div class="tvlb-ppl" data-k="ppl" data-list style="--n:${rs.length}">${rs.map((r, i) => `<div class="tvlb-p" data-k="${esc(r.id)}" data-snd="pop" style="--i:${i % 8}">${tvAv(r.id, 'lg')}<b>${esc(r.name || 'Jogador')}</b>${r.host ? '<small>anfitrião</small>' : ''}</div>`).join('')}</div></section>
    </div>
    <div class="tvlb-games" data-k="games"><p>O anfitrião escolhe o jogo no celular</p><div>${games.map(([m, n], i) => `<span style="--i:${i};--g:${TVG[m][1]}"><i class="tv-art">${loungeArt(m)}</i><b>${n}</b></span>`).join('')}</div></div>`};
}
function tvStopScene(){
  const ph = G.phase, ids = tvIds();
  if (ph === 'setup'){
    const cats = stopCats();
    return tvLounge('stop', `<div class="tvl-cats" data-k="cats" data-list>${cats.map((c, i) => `<span data-k="${esc(c.id)}" style="--i:${i}">${esc(c.name)}</span>`).join('')}</div>`);
  }
  if (ph === 'draw'){
    // a mesma animação dos celulares (mesmo estilo, mesmas enganadinhas, mesmo tempo), começando no mesmo instante
    const need = half(ids.length);
    return {k:'draw' + G.round + '-' + G.spin, t:`Rodada ${G.round + 1}`, s:'sorteando a letra', cls:'sc-draw', h:`
      <div class="tvd" data-k="d${G.spin}" data-keep><div class="tvd-fx"><div class="mlab dlab">Sorteando a letra…</div><div class="dstage"><div class="bigletter dq">?</div></div></div></div>
      <div class="tvd-cats" data-k="cats">${G.final.map((c, i) => `<span style="--i:${i}">${esc(c)}</span>`).join('')}</div>
      <div class="tvd-sw" data-k="sw">${G.swap.length ? `${G.swap.map(id => tvAv(id)).join('')}<span><b>${G.swap.length} de ${need}</b> pediram troca de letra</span>` : G.swapped ? `<span>Letra trocada ${G.swapped} ${G.swapped === 1 ? 'vez' : 'vezes'}</span>` : '<span>Quando o anfitrião der o valendo, o tempo começa</span>'}</div>`};
  }
  if (ph === 'play'){
    const full = G.full || [];
    return {k:'play' + G.round, t:`Letra ${G.letter}`, s:`rodada ${G.round} · ${G.cfg.time ? 'contra o relógio' : 'até alguém gritar STOP'}`, cls:'sc-play',
      badge: id => full.includes(id) ? {c:'ok', h:'completou!'} : null, h:`
      <div class="tvp-l" data-k="l" data-list><div class="tvp-let" data-k="let">${G.letter}</div>${TM.run || TM.paused ? tvClockHTML() : ''}</div>
      <ol class="tvp-cats" data-k="cats">${G.final.map((c, i) => `<li style="--i:${i}"><span>${i + 1}</span>${esc(c)}</li>`).join('')}</ol>
      ${tvRace(G.final.length, id => full.includes(id))}`};
  }
  if (ph === 'stopping' || ph === 'collect'){
    const by = G.stopBy, who = by && by !== 'host' ? `${tvAv(by, 'lg')}<span><b>${tvNm(by)}</b> gritou STOP!</span>` : by === 'host' ? '<span>O anfitrião encerrou a rodada</span>' : '<span>Acabou o tempo!</span>';
    return {k:'stop' + G.round, t:`Letra ${G.letter}`, s:`rodada ${G.round}`, cls:'sc-stop', h:`<div class="tvs" data-k="s"><div class="tvs-oct" data-snd="stop"><b>STOP!</b></div><div class="tvs-who">${who}</div></div>
      <div class="tvs-sub" data-k="sub">${ph === 'collect' ? '<span class="tv-spin"></span> recolhendo as respostas…' : 'larguem os lápis!'}</div>`};
  }
  if (ph === 'review') return tvStopReview();
  if (ph === 'summary'){
    const {tot} = stopScores(), adj = G.radj || {};
    const rows = [...new Set([...Object.keys(G.totals), ...Object.keys(tot)])].map(id => { const r = (tot[id] || 0) + (adj[id] || 0); return {id, t: (G.totals[id] || 0) + r, r}; }).sort((a, b) => b.t - a.t);
    return {k:'sum' + G.round, t:`Placar da rodada ${G.round}`, s:`Adedonha · letra ${G.letter}`, cls:'sc-rank', snd:'rank', h: tvRank(rows.map(x => ({id: x.id, t: x.t, v: `${x.t}`, add: x.r ? `+${x.r}` : ''})))};
  }
  if (ph === 'end'){
    const ids2 = [...new Set([...gAll(), ...Object.keys(G.totals)])], rows = ids2.map(id => ({id, t: G.totals[id] || 0})).sort((a, b) => b.t - a.t);
    return tvPodium(rows.map(x => ({id: x.id, s: x.t, v: `${x.t} pts`})), `Adedonha · ${G.round} ${G.round === 1 ? 'rodada' : 'rodadas'}`, stopAwards());
  }
  return {k:'w', t:'Adedonha', h:'<div class="tv-wait" data-k="w"><b>Um instante…</b></div>'};
}
const tvChip = r => !r.t ? ['b', 'em branco'] : normT(r.t)[0] !== (G.letter || '').toLowerCase() ? ['b', 'letra errada'] : r.st !== 'ok' ? ['x', r.why === 'anulada' ? 'anulada' : r.why || 'anulada'] : r.zero ? ['x', 'já usada'] : r.bon ? ['g', `criativa +${r.bon}`] : r.dup.length ? ['r', 'repetida'] : ['u', 'única'];
function tvStopList(ci, title){
  const rows = stopScores().res[ci] || [];
  return {k:'rv' + G.round + '-' + ci + (title ? 'r' : ''), t: esc(G.final[ci]), s:`${title || 'correção'} · categoria ${ci + 1} de ${G.final.length} · letra ${G.letter}`, cls:'sc-rv', h:`
    <div class="tvc-grid" data-k="g" data-list style="--n:${rows.length}">${rows.map((r, i) => { const [k, l] = tvChip(r);
      return `<div class="tvc ${k}" data-k="${esc(r.id)}" style="--i:${i};--c:${tvAcc(r.id)}"><div class="tvc-who">${tvAv(r.id)}<span>${tvNm(r.id)}</span></div><b class="tvc-t">${r.t ? esc(r.t) : '—'}</b><div class="tvc-f"><i class="tvc-k">${l}</i><b class="tvc-p" data-flash>${r.pts}</b></div></div>`; }).join('')}</div>`};
}
const TV_STW = 560, TV_STH = 470;
function tvStopReview(){
  if (!G.seq) return tvStopList(G.ci);
  const it = G.seq[G.si]; if (!it) return tvStopList(0);
  if (it.recap) return tvStopList(it.ci, 'resumo');
  const ci = it.ci, all = stopScores().res, res = all[ci] || [];
  // o cartão é o mesmo do celular (mesmo HTML, mesmos carimbos e contagem), num palco ampliado
  const V = stVtCard(it, ci, all), {m, ck, memo, grp, done, r, vk} = V;
  const before = G.seq.slice(0, G.si).filter(x => x.ci === ci && !x.recap);
  const port = innerHeight > innerWidth * 1.05;
  const k = Math.max(.5, Math.min((innerHeight * (port ? .46 : .68)) / TV_STH, (innerWidth * (port ? .9 : .5)) / TV_STW)).toFixed(3);
  const vrow = (l, c, lb) => `<div class="tvsv-v ${c}"><span class="tvsv-n">${l.length}</span><span class="tvsv-av">${l.map(id => tvAv(id)).join('')}</span><small>${lb}</small></div>`;
  const hist = before.map(x => { const rr = res.find(y => y.id === x.id) || {t:''}; return `<span class="${rr.st === 'ok' ? 'ok' : 'no'}" data-k="${esc(x.id)}">${tvAv(x.id)}<i>${esc(rr.t || '–')}</i><b>${rr.st === 'ok' ? rr.pts : 0}</b></span>`; }).reverse().join('');
  const info = ck || memo ? `<div class="tvsv-note" data-k="nt">${ck ? 'Mesma resposta: não precisa votar de novo' : 'Já foi decidida em outra rodada'}</div>` : '';
  return {k:'rs' + G.round + '-' + ci, t: esc(G.final[ci]), s:`votação · letra ${G.letter} · categoria ${ci + 1} de ${G.final.length}`, cls:'sc-vote', sm:true, h:`
    <div class="tvsv ${port ? 'port' : ''}" data-k="sv">
      <div class="tvstp-box" data-k="b${G.si}-${esc(vk)}" data-keep style="--tvk:${k};width:${(TV_STW * k).toFixed(0)}px;height:${(TV_STH * k).toFixed(0)}px"><div class="tvstp">${V.card}</div></div>
      <div class="tvsv-r" data-k="r">
        ${ck || memo ? info : `<div class="tvsv-votes" data-k="vt">${vrow(m.ok || [], 'ok', 'Vale')}${vrow(m.bad || [], 'no', 'Não vale')}</div>`}
        <div class="tvsv-hl" data-k="hl"><span>Já votadas</span><span>${before.length}</span></div>
        <div class="tvsv-hist" data-k="h" data-list>${hist}</div>
      </div>
    </div>`};
}
/* depois de cada redesenho da TV: mede a ampliação e deixa o código do celular animar o cartão de votação */
function tvStopPost(root){
  // STOP: o mesmo efeito de tela cheia do celular (círculo vermelho, letras, "Hora da verdade")
  if (G && G.mode === 'stop' && (G.phase === 'stopping' || G.phase === 'collect')){
    try{ stopFxShow(G.stopBy); if (G.phase === 'collect') stopFxStage(); }catch(e){ nlog('tv-sfx', String(e && e.message)); }
  } else if (!stopFx.hidden) stopFxHide();
  const p = root.querySelector('.tvstp');
  if (!p || !G || G.mode !== 'stop' || G.phase !== 'review'){ if (!root.querySelector('.tvcxp')) FXK = 1; return; }
  const w = p.getBoundingClientRect().width; FXK = w && p.offsetWidth ? w / p.offsetWidth : 1;
  try{ vfxRun(p); }catch(e){ nlog('tv-st', String(e && e.message)); }
}
function tvFluxoScene(){
  const ph = G.phase;
  if (ph === 'setup') return tvLounge('fluxo');
  const holdGal = ph === 'judge' && TV.galAt && TV.galR === G.round && Date.now() - TV.galAt < 7000;
  if ((ph === 'write' && NET.phase === 'revealed') || holdGal) return tvGallery(`Rodada ${G.round}`, 'as respostas');
  if (ph === 'write') return tvWriting(`Rodada ${G.round}`, 'escreva o que a maioria vai escrever', tvPool());
  if (ph === 'judge'){
    const flow = fluxoFlow(), f = fluxoFish(), all = gAll(), fg = flow >= 0 ? G.groups[flow] : null;
    const order = G.groups.map((g, i) => i).sort((a, b) => (b === flow) - (a === flow) || G.groups[b].ids.length - G.groups[a].ids.length);
    const out = all.reduce((t, id) => t + (f[id] || 0), 0);
    return {k:'judge' + G.round, t:`Rodada ${G.round}`, s:`${out ? `${out} ${out === 1 ? 'peixe sai' : 'peixes saem'} do cardume` : 'ninguém pega peixe'}`, cls:'sc-judge', snd: fg ? 'chord' : 'sad', h:`
      <div class="tvf-hero ${fg ? 'ok' : 'none'}" data-k="hero${fg ? esc(fg.label) : '-'}">${fg ? `<small>O fluxo foi</small><b class="tvf-w">${esc(fg.label)}</b><span>${fg.ids.length === all.length ? '<b>Mesa afinada!</b> Todo mundo pensou igual' : `<b>${fg.ids.length}</b> de ${all.length} seguiram o fluxo`}</span><div class="tvf-av">${fg.ids.map((id, i) => `<i style="--i:${i}">${tvAv(id, 'lg')}</i>`).join('')}</div>` : `<b class="tvf-w">Sem fluxo!</b><span>${G.groups.every(g => g.ids.length < 2) ? 'Cada um escreveu uma coisa diferente.' : 'Deu empate entre as respostas mais comuns.'}</span>`}
        <svg class="tvf-wave" viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 34 Q50 14 100 34 T200 34 T300 34 T400 34 V60 H0z"/><path d="M0 42 Q50 24 100 42 T200 42 T300 42 T400 42 V60 H0z"/></svg></div>
      <div class="tvf-groups" data-k="g" data-list>${order.filter(gi => gi !== flow).map((gi, i) => { const g = G.groups[gi], v = g.ids.reduce((t, id) => t + (f[id] || 0), 0);
        return `<div class="tvf-g" data-k="${esc(g.label)}" style="--i:${i}"><b>${esc(g.label)}</b><span class="tvf-gav">${g.ids.map(id => tvAv(id)).join('')}</span><i class="tvf-fish">${v ? `+${v / g.ids.length > 1 ? (v / g.ids.length) + ' ' : ''}${svg(FISH, 1.8)}` : 'sem peixe'}</i></div>`; }).join('')}${(() => { const inG = new Set(G.groups.flatMap(g => g.ids)), miss = all.filter(id => !inG.has(id)); return miss.length ? `<div class="tvf-g miss" data-k="sem-resposta" style="--i:${order.length}"><b>Sem resposta</b><span class="tvf-gav">${miss.map(id => tvAv(id)).join('')}</span><i class="tvf-fish">sem peixe</i></div>` : ''; })()}</div>`};
  }
  if (ph === 'break'){
    const last = (G.hist || [])[(G.hist || []).length - 1], lf = (last && last.f) || {};
    const rows = gAll().map(id => ({id, t: G.fish[id] || 0})).sort((a, b) => a.t - b.t);
    return {k:'break' + G.round, t:'Intervalo', s:`próxima: rodada ${G.round}`, cls:'sc-rank', snd:'rank', h:`${tvPool()}${tvRank(rows.map(x => ({id: x.id, t: x.t, v: `${svg(FISH, 1.8)}${x.t}`, add: lf[x.id] ? `+${lf[x.id]}` : ''})))}`};
  }
  if (ph === 'end'){
    const rows = gAll().map(id => ({id, f: G.fish[id] || 0})).sort((a, b) => a.f - b.f);
    return tvPodium(rows.map(x => ({id: x.id, s: -x.f, v: `${x.f} ${x.f === 1 ? 'peixe' : 'peixes'}`})), `O cardume acabou! · ${G.round} rodadas`, fluxoAwards());
  }
  return {k:'w', t:'Segue o Fluxo', h:'<div class="tv-wait" data-k="w"><b>Um instante…</b></div>'};
}
function tvDie(k, big){ const f = cxFace(k); return `<span class="tvx-die ${big ? 'big' : ''}" style="--c:var(--x${k})"><i>${cxIcon(f[0])}</i><b>${esc(cxWord(k))}</b><em>${CX_COL[k].sh}</em></span>`; }
const tvPair = pi => CX_PAIRS[pi].map(k => tvDie(k)).join('<i class="tvx-plus">+</i>');
function tvConScene(){
  const c = G, ph = c.phase;
  if (ph === 'setup') return tvLounge('con');
  if (ph === 'roll'){
    const port = innerHeight > innerWidth * 1.05, W = port ? 560 : 1180, Hh = port ? 840 : 420;
    const k = Math.max(.5, Math.min((innerHeight * (port ? .6 : .58)) / Hh, (innerWidth * .94) / W)).toFixed(3);
    return {k:'roll' + c.round, t:`Rodada ${c.round}`, s: c.cfg.roll === 'deck' ? 'as cartas da rodada' : 'os dados da rodada', cls:'sc-roll', sm:true, h:`
      <div class="tvcx-box" data-k="rl${c.round}${port ? 'p' : ''}" data-keep style="--tvk:${k};width:${(W * k).toFixed(0)}px;height:${(Hh * k).toFixed(0)}px"><div class="tvcxp tvrl ${port ? 'port' : ''}">${cxRollBox(false)}<div class="tvrp" id="tvRp"></div></div></div>`};
  }
  if (ph === 'write' || ph === 'collect'){
    const done = c.done || [];
    return {k:'cwrite' + c.round, t: ph === 'collect' ? 'Tempo!' : 'Conectem!', s: ph === 'collect' ? 'recolhendo as conexões…' : `rodada ${c.round} · uma conexão para cada par`, cls:'sc-cwrite',
      badge: id => done.includes(id) ? {c:'ok', h:'terminou'} : null, h:`
      <div class="tvx-pairs w" data-k="p" data-list>${CX_PAIRS.map((_, i) => `<div class="tvx-pr" data-k="${i}" style="--i:${i}"><span class="tvx-n">${i + 1}</span>${tvPair(i)}</div>`).join('')}</div>
      <div class="tvx-side" data-k="side" data-list>${TM.run || TM.paused ? `<div class="tvx-clk" data-k="ck" data-list>${tvClockHTML()}<small data-k="cap">Tempo restante</small></div>` : ''}${tvRace(10, id => done.includes(id))}</div>`};
  }
  if (ph === 'reveal') return tvConReveal();
  if (ph === 'score'){
    const rows = [...new Set([...gAll(), ...Object.keys(c.totals)])].map(id => ({id, t: c.totals[id] || 0, s: (c.stars || {})[id] || 0, r: (c.rt || {})[id] || 0})).sort((a, b) => b.t - a.t || b.s - a.s);
    return {k:'cscore' + c.round, t:`Placar da rodada ${c.round}`, s:`Conexões · ${c.cfg.rounds - c.round > 0 ? `faltam ${c.cfg.rounds - c.round}` : 'última rodada'}`, cls:'sc-rank', snd:'rank', h: tvRank(rows.map(x => ({id: x.id, t: x.t, v: `${x.t}${x.s ? ` <small>${ico('star')}${x.s}</small>` : ''}`, add: x.r ? `+${x.r}` : ''})))};
  }
  if (ph === 'end'){
    const rows = [...new Set([...gAll(), ...Object.keys(c.totals)])].map(id => ({id, t: c.totals[id] || 0, s: (c.stars || {})[id] || 0})).sort((a, b) => b.t - a.t || b.s - a.s);
    return tvPodium(rows.map(x => ({id: x.id, s: x.t * 100 + x.s, v: `${x.t} pts`})), `Conexões · ${c.round} ${c.round === 1 ? 'rodada' : 'rodadas'}`);
  }
  return {k:'w', t:'Conexões', h:'<div class="tv-wait" data-k="w"><b>Um instante…</b></div>'};
}
/* revelação: o palco é o MESMO do celular (cxRvSync dirige carta, carimbos, match, voto e lista), só ampliado; a TV põe o par grande ao lado */
const TV_CXW = 1180, TV_CXH = 560, TV_CXPW = 560, TV_CXPH = 1040;
function tvConReveal(){
  const c = G, cur = c.cur;
  // em cima, centralizado, o par colorido e o status; embaixo, em duas colunas, a palavra que está saindo (palco do celular) e a lista das que já saíram
  const port = innerHeight > innerWidth * 1.05, W = port ? TV_CXPW : TV_CXW, Hh = port ? TV_CXPH : TV_CXH;
  const k = Math.max(.5, Math.min((innerHeight * (port ? .68 : .66)) / Hh, (innerWidth * .94) / W)).toFixed(3);
  const nx = (c.ord || [])[c.ri];
  const st = cur ? (cur.st === 'vote' ? 'Votação' : cur.st === 'match' ? 'Match!' : cur.st === 'verdict' ? (cur.ok ? 'Vale!' : 'Não vale') : 'Revelando…') : c.pend ? 'Par fechado' : nx ? 'Vez de ' + tvNm(nx) : '';
  const panel = `<div class="tvcxp ${port ? 'port' : ''}"><div class="cxrv" data-sig="cxrv|${c.round}|${c.pi}">
      <div class="tvcxt">${cxPairCards(CX_PAIRS[c.pi][0], CX_PAIRS[c.pi][1])}</div>
      <div class="cxstage" id="cxStage"><div class="cxord" id="cxOrd"></div><div class="cxfocus"><div class="cxfc" id="cxFc"><div class="cxback" id="cxBack"></div><div class="cxfront" id="cxFront"></div></div></div><div class="cxtally" id="cxTally"></div><div class="cxnote" id="cxNote" hidden></div></div>
      <div class="tvcxr"><div class="cxlh"><span>Já saíram</span><span id="cxCnt"></span></div><div class="cxlist" id="cxList"></div></div></div><div class="cxfx" id="cxFx"></div></div>`;
  return {k:'rev' + c.round + '-' + c.pi, t:`Par ${c.pi + 1} de 10`, s:`rodada ${c.round} · revelação`, cls:'sc-rev', sm:true, h:`
    <div class="tvcx-box" data-k="bx${c.round}-${c.pi}${port ? 'p' : ''}" data-keep style="--tvk:${k};width:${(W * k).toFixed(0)}px;height:${(Hh * k).toFixed(0)}px">${panel}</div>`};
}
/* depois de cada redesenho da TV: mede a ampliação e deixa o código do celular dirigir o palco */
function tvCxPost(root){
  const p = root.querySelector('.tvcxp');
  if (p && p.classList.contains('tvrl') && G && G.mode === 'con' && G.phase === 'roll'){
    const w = p.getBoundingClientRect().width; FXK = w && p.offsetWidth ? w / p.offsetWidth : 1;
    try{ cxRollSync(); }catch(e){ nlog('tv-cx', String(e && e.message)); }
    const rp = p.querySelector('#tvRp'), sg = G.roll.face.join();
    if (rp && rp.dataset.k !== sg){ rp.dataset.k = sg; rp.innerHTML = CX_PAIRS.map((_, i) => `<div class="tvx-pr"><span class="tvx-n">${i + 1}</span>${tvPair(i)}</div>`).join(''); }
    return;
  }
  if (!p || !G || G.mode !== 'con' || G.phase !== 'reveal'){ if (!root.querySelector('.tvstp')) FXK = 1; return; }
  const w = p.getBoundingClientRect().width; FXK = w && p.offsetWidth ? w / p.offsetWidth : 1;
  try{ cxRvSync(); }catch(e){ nlog('tv-cx', String(e && e.message)); }
  const ls = p.querySelector('#cxList'); if (ls) ls.classList.toggle('many', false);
  const sx = p.querySelector('#tvcxSt'); if (sx){ const cur = G.cur, nx = (G.ord || [])[G.ri]; setTx(sx, cur ? (cur.st === 'vote' ? 'Votação' : cur.st === 'match' ? 'Match!' : cur.st === 'verdict' ? (cur.ok ? 'Vale!' : 'Não vale') : 'Revelando…') : G.pend ? 'Par fechado' : nx ? 'Vez de ' + gName(nx) : ''); }
}

/* ================= sala online: pareamento por código, via rede pública Nostr (Trystero) ================= */
// a internet só é usada para os celulares se acharem; depois o jogo segue direto entre eles
const onlineOK = () => !!(window.TrysteroLib && window.isSecureContext && window.crypto && crypto.subtle);
const APP_ID = 'lousa-party-games-v1';
const WORDS = ['GATO','PATO','BOLO','LUA','SOL','PIPA','DADO','FOCA','MILHO','CAFE','URSO','SAPO','LOBO','RATO','PERA','UVA','MEL','NAVE','ROBO','JOIA','FADA','POTE','TACO','SINO','VELA','ZEBRA','COCO','KIWI','LIMA','PUMA'];
const genCode = () => String(1000 + Math.floor(Math.random()*9000));
// códigos novos: 4 números (os antigos, tipo GATO-27, continuam valendo)
const normCode = v => {
  const t = String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (/^\d{4}$/.test(t)) return t;
  const m = t.match(/^([A-Z]{2,6})(\d{2})$/); return m ? `${m[1]}-${m[2]}` : '';
};
const roomLink = code => location.protocol.startsWith('http') ? `${location.origin}${location.pathname}#sala-${code}` : code;
/* registro curto do que a rede fez (para diagnóstico) */
// guardado na aba (sobrevive às recargas automáticas de quando a conexão cai)
const NLOG = (() => { try{ return JSON.parse(sessionStorage.getItem('lousa.nlog') || '[]'); }catch(_){ return []; } })(); let nlogT = 0;
const nlog = (...a) => { const d = new Date(); NLOG.push([d.toTimeString().slice(0, 8) + '.' + String(d.getMilliseconds()).padStart(3, '0'), ...a]); if (NLOG.length > 300) NLOG.shift();
  clearTimeout(nlogT); nlogT = setTimeout(() => { try{ sessionStorage.setItem('lousa.nlog', JSON.stringify(NLOG)); }catch(_){} }, 400); };
function relayCfg(){
  let urls = null;
  try{ urls = JSON.parse(localStorage.getItem('lousa.relays') || 'null'); }catch(_){}
  return urls ? {urls, redundancy: urls.length} : {redundancy: 6};
}
function openRoomOnline(code){
  const room = TrysteroLib.joinRoom({appId: APP_ID, password: code, relayConfig: relayCfg()}, 'sala-' + code);
  const act = room.makeAction('m');
  NET.room = room; NET.act = act; NET.code = code; NET.usedRoom = true;
  return {room, act};
}
/* a sala do anfitrião (abre de novo, com o mesmo código, quando o navegador volta do fundo) */
function hostWire(code){
  const {room, act} = openRoomOnline(code);
  NET.hostAt = Date.now();
  room.onPeerJoin(({peerId}) => { nlog('h-join', peerId); act.send({k:'iam-host', name: NET.hostName}, {target: peerId}).catch(e => nlog('h-iam-fail', peerId, String(e))); });
  room.onPeerLeave(({peerId}) => { const pe = NET.peers.get(peerId); if (pe && pe.open){ pe.open = false; if (pe.card){ balloon(pe.card, 'leave'); pushRoster(); } } });
  act.onMessage((m, ctx) => {
    if (NET.role !== 'host' || !m || typeof m !== 'object') return;
    // quem volta depois de recarregar pode ter o mesmo id de antes: responde a quem está procurando a sala
    if (m.k === 'seek'){ nlog('h-seek', ctx.peerId); act.send({k:'iam-host', name: NET.hostName}, {target: ctx.peerId}).catch(e => nlog('h-iam-fail2', String(e))); return; }
    let pe = NET.peers.get(ctx.peerId);
    if (!pe){ pe = {close: () => {}, open:true, st:'idle', card:null}; NET.peers.set(ctx.peerId, pe); }
    // sempre pela sala atual (depois de reabrir, a antiga não entrega mais nada)
    pe.send = obj => act.send(obj, {target: ctx.peerId}).catch(() => {});
    pe.open = true;
    hostMsg(pe, m);
    if (m.k === 'hello' && NV.mode === 'inviteOn') nvOnlineCount();
  });
}
/* anfitrião volta ao app depois de minimizar: as conexões com a rede costumam morrer no fundo.
   Reabre a sala com o mesmo código e avisa a todos; quem estava nela se apresenta de novo sem recarregar */
let hostHidAt = 0;
function hostRefresh(){
  if (NET.role !== 'host' || NET.mode !== 'online' || !NET.code) return;
  const old = NET.room, code = NET.code; NET.room = null;
  nlog('h-refresh');
  // quem estava conectado continua na lista; volta a contar como presente quando se apresentar de novo
  for (const [k, pe] of NET.peers) if (pe.card){ pe.seen = Date.now(); }
  Promise.race([old ? old.leave() : null, new Promise(r => setTimeout(r, 1200))]).catch(() => {}).then(() => {
    if (NET.role !== 'host' || NET.code !== code) return;
    hostWire(code);
    hostAnnounce(code);
  });
}
function hostAnnounce(code){
  let k = 0; clearInterval(NET.annIv);
  const go = () => { if (NET.role !== 'host' || NET.code !== code || ++k > 12){ clearInterval(NET.annIv); return; } NET.act.send({k:'iam-host', name: NET.hostName}).catch(() => {}); };
  go(); NET.annIv = setInterval(go, 2500);
}
document.addEventListener('visibilitychange', () => {
  if (NET.role !== 'host' || NET.mode !== 'online') return;
  if (document.visibilityState === 'hidden'){ hostHidAt = Date.now(); return; }
  // ficou no fundo por mais de alguns segundos: confere quem ainda responde. Reabrir a sala derruba todo mundo
  // (todos recarregam), então só reabre se ninguém respondeu; quem caiu sozinho volta pelo próprio caminho
  if (hostHidAt && Date.now() - hostHidAt > 6000){
    const t = Date.now(), had = [...NET.peers.values()].filter(pe => pe.open && pe.card).length;
    hostAnnounce(NET.code); netBroadcast({k:'hb', t});
    setTimeout(() => {
      if (NET.role !== 'host' || NET.mode !== 'online') return;
      const alive = [...NET.peers.values()].filter(pe => pe.card && (pe.seen || 0) >= t).length;
      nlog('h-wake', had, alive);
      if (had && !alive) hostRefresh();
    }, 4000);
  } else if (hostHidAt) hostAnnounce(NET.code);
  hostHidAt = 0;
});
function createRoomOnline(restore){
  if (!onlineOK()) return;
  const code = restore ? restore.code : genCode();
  NET.role = 'host'; NET.mode = 'online'; NET.hostName = P().name || 'Anfitrião'; NET.phase = 'writing'; NET.gallery = null; NET.live = {}; NET.feed = []; roomAwake(true);
  hostWire(code);
  if (restore && restore.tvr){ TVR.id = restore.tvr.id; TVR.key = restore.tvr.key; }
  setTimeout(tvRelayHost, 0);
  if (restore){
    NET.scores = restore.scores || {}; NET.secret = restore.secret !== false; NET.phase = restore.phase || 'writing';
    NET.banned = new Set(restore.banned || []); G = restore.G || null; NET.feed = [];
    if (G && G.mode === 'rabisco'){ try{ const r = JSON.parse(localStorage.getItem('lousa.rsd') || 'null'); if (r && r.code === code) Object.assign(RSD, r.d || {}); }catch(_){} }
    gaSeenLoad(restore.gas); tmRestore(restore.tm);
    pushRoster(); renderMode(); armBack();
    toast(`Sala ${code} reaberta. Quem estava nela volta sozinho`);
    if (G && G.mode === 'rabisco') setTimeout(() => netBroadcast({k:'rsback'}), 2500);
    hostAnnounce(code);
    return;
  }
  pushRoster(); armBack();
  openInviteOnline();
}
let joinSeq = 0;
function joinSay(t, retry){
  if (TV.on){ TV.note = t; tvSoon(); }
  const e = $('#nvSt'); if (e) e.textContent = t;
  const g = nv.querySelector('[data-nv=go]'); if (g) g.textContent = retry ? 'Tentar de novo' : 'Entrar';
}
function joinStop(){ clearTimeout(NET.joinT); clearInterval(NET.joinIv); NV.joining = null; }
async function joinRoomOnline(raw){
  const code = normCode(raw);
  if (!code){ joinSay('Digite os 4 números do código'); return false; }
  if (!onlineOK()){ joinSay('Modo online indisponível aqui. Abra o app pelo endereço do site'); return false; }
  if (NET.role) return false;
  if (NV.joining === code) return true;
  // esta página já abriu uma sala antes: as conexões antigas atrapalham. Entra numa página novinha, como pelo QR
  if (NET.usedRoom && !NV.resume){
    joinSay('Entrando…'); NV.joining = code;
    try{ history.replaceState(null, '', location.pathname + location.search + (TV.on ? '#telao-' : '#sala-') + code); }catch(_){}
    setTimeout(() => location.reload(), 150);
    return true;
  }
  joinStop(); NV.joining = code;
  const my = ++joinSeq; nlog('join', code, my);
  // uma tentativa anterior presa impede entrar de novo na mesma sala: sai dela antes
  if (NET.room){ const r = NET.room; NET.room = null; try{ await Promise.race([r.leave(), new Promise(res => setTimeout(res, 1500))]); }catch(_){} }
  if (my !== joinSeq || NET.role) return false;
  if (!navigator.onLine){
    joinStop();
    if (NV.resume){
      // celular acabou de acordar e o Wi-Fi ainda não voltou: espera a internet e tenta de novo, sem desistir
      nlog('join-offline-wait'); toast('Sem internet no momento. Volto para a sala assim que ela voltar');
      addEventListener('online', () => { if (!NET.role && NV.resume) setTimeout(() => joinRoomOnline(code), 600); }, {once: true});
      return true;
    }
    joinSay('Sem internet. Conecte-se ou use o modo sem internet', true); return false; }
  joinSay('Conectando…');
  let room, act;
  try{ ({room, act} = openRoomOnline(code)); }
  catch(_){ joinStop(); joinSay('Não foi possível abrir a sala. Tente de novo', true); return false; }
  NET.mode = 'online';
  const t0 = Date.now();
  NET.joinIv = setInterval(() => { if (my === joinSeq && !NET.host) joinSay(`Procurando a sala ${code}… ${Math.round((Date.now() - t0)/1000)} s`); }, 1000);
  NET.joinT = setTimeout(() => {
    if (NET.host || my !== joinSeq) return;
    joinStop();
    joinSay('Sala não encontrada. Confira o código e se quem criou está com o app aberto na tela', true);
    if (NV.resume && Date.now() < NV.resume.until){
      // no iPhone as conexões da página podem ficar mortas depois de ir para o fundo: recarrega e tenta de novo do zero
      saveSess({role:'guest', code: NV.resume.code, retry: NV.resume.base}); setTimeout(() => { if (!NET.role) location.reload(); }, 800);
    }
    else if (NV.resume){ const rc = NV.resume.code; NV.resume = null; toast('Não deu para voltar à sala', 'Tentar de novo', () => { saveSess({role:'guest', code: rc, retry: Date.now()}); location.reload(); }); }
    try{ room.leave(); }catch(_){} if (NET.room === room) NET.room = null;
  }, NV.resume ? 16000 : 20000);
  const seekIv = setInterval(() => { if (my !== joinSeq || NET.host || !NET.room){ clearInterval(seekIv); return; } nlog('g-seek', Object.keys(room.getPeers()).length); act.send({k:'seek'}).catch(e => nlog('g-seek-fail', String(e))); }, 2000);
  act.onMessage((m, ctx) => {
    if (!m || typeof m !== 'object') return;
    if (m.k === 'iam-host' && NET.host && NET.role === 'guest' && NET.room === room){
      // o anfitrião recarregou e reabriu a sala: apresenta-se de novo
      NET.hostSeen = Date.now(); NET.host.peerId = ctx.peerId; NET.host.send = obj => act.send(obj, {target: ctx.peerId}).catch(() => {});
      hostSend({k:'hello', p: meCard()}); if (NET.myReady) hostSend({k:'ready', v:true}); NET.offOk = false; clockSync();
      oqLoad(); setTimeout(() => oqFlush(), 500);
      return;
    }
    if (m.k === 'iam-host' && !NET.host){
      if (my !== joinSeq) return;
      joinStop();
      NET.hostSeen = Date.now();
      NET.host = {peerId: ctx.peerId, open:true, send: obj => act.send(obj, {target: ctx.peerId}).catch(() => {}), close: () => { if (NET.room === room) NET.room = null; room.leave().catch(() => {}); }};
      NET.role = 'guest'; NET.hostName = m.name || 'Anfitrião'; NET.gallery = null; NET.live = {}; NET.feed = [];
      hostSend({k:'hello', p: meCard()});
      const wasResume = !!NV.resume; NV.resume = null;
      nvClose(); toast(wasResume ? `De volta à sala de ${NET.hostName}` : `Conectado à sala de ${NET.hostName}`); sfx('show'); roomAwake(true); armBack();
      saveSess({role:'guest', code}); NET.offOk = false; clockSync();
      oqLoad(); setTimeout(() => oqFlush(), 500);
      if (TV.on){ TV.note = ''; tvSoon(); }
      else if (!wasResume){ gtab = 'sala'; if (win === 'room') syncSheet(true); else openSheet('room'); }
      renderScoreTag();
      return;
    }
    if (NET.host && ctx.peerId === NET.host.peerId){ NET.hostSeen = Date.now(); guestMsg(m); }
  });
  room.onPeerJoin(({peerId}) => { nlog('g-join', peerId); if (!NET.host && my === joinSeq) joinSay('Achei alguém na sala, entrando…'); });
  // o anfitrião saiu da rede: pode estar só reabrindo a sala (voltou do fundo). Espera ele se anunciar antes de recarregar
  room.onPeerLeave(({peerId}) => {
    if (!NET.host || peerId !== NET.host.peerId) return;
    const t = Date.now(); nlog('g-hostleft');
    setTimeout(() => { if (NET.role === 'guest' && NET.room === room && (NET.hostSeen || 0) < t) guestDropped(code); }, 9000);
  });
  return true;
}
/* gesto de voltar do celular: fecha janela ou apresentação em vez de sair do app; na sala, avisa */
let backArmed = false;
function armBack(){ if (backArmed) return; try{ history.pushState({lousa:1}, ''); backArmed = true; }catch(_){} }
addEventListener('popstate', () => {
  backArmed = false;
  if (!moreMenu.hidden){ toggleMore(false); armBack(); return; }
  if (win){ closeSheet(); armBack(); return; }
  if (presenting){ exitPresent(); armBack(); return; }
  if (G && modeOpen()){ modeMin = true; renderMode(); armBack(); return; }
  if (NET.role){ toast('Você está numa sala. Para sair, use Sair da sala'); armBack(); return; }
});
addEventListener('beforeunload', e => { if (NET.role && NET.role !== 'guest'){ e.preventDefault(); e.returnValue = ''; } });
/* tela acesa enquanto estiver numa sala (celular apagado = sai da sala) */
let roomLock = null;
async function roomAwake(on){
  try{
    if (on && 'wakeLock' in navigator && !roomLock){ roomLock = await navigator.wakeLock.request('screen'); roomLock.addEventListener('release', () => { roomLock = null; }); }
    if (!on && roomLock){ const l = roomLock; roomLock = null; l.release().catch(() => {}); }
  }catch(_){}
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && NET.role) roomAwake(true); });
function openInviteOnline(){
  NV.mode = 'inviteOn';
  const code = NET.code, link = roomLink(code);
  nvShell('Convidar', `
    <div class="nv-step"><div class="nv-lb">Código da sala</div><div class="bigcode">${code}</div>
      <div class="nv-lb">Os outros tocam em <b>Entrar na sala</b> e digitam o código, ou escaneiam com a câmera do celular</div>
      <div class="qrbox"><canvas id="nvQR"></canvas></div></div>
    <div class="nv-status" id="nvSt"></div>
    <div class="nv-row"><button class="nbtn press" data-nv="copylink">Copiar link</button><button class="nbtn pri press" data-nv="close">Concluir</button></div>`);
  drawQR($('#nvQR'), link);
  nvOnlineCount();
}
function nvOnlineCount(){
  const st = $('#nvSt'); if (!st) return;
  const l = [...NET.peers.values()].filter(p => p.open && p.card && !p.tv).map(p => p.card);
  st.innerHTML = l.length ? `<div class="nv-joined">${l.map(c => { const k = /^#[0-9a-f]{6}$/i.test(c.accent || '') ? c.accent : '#ffad2a'; return `<span><i style="--c:${k};--oc:${lum(k) > .45 ? '#161616' : '#fff'}">${avatarHTML(c)}</i>${esc(c.name || 'Jogador')}</span>`; }).join('')}</div>` : 'Aguardando jogadores…';
}
/* anfitrião remove alguém da sala (não consegue voltar enquanto a sala durar) */
function kickPlayer(id){
  if (NET.role !== 'host') return;
  ((NET.banned || (NET.banned = new Set()))).add(id);
  for (const [k, pe] of NET.peers) if (pe.card && pe.card.id === id){
    if (pe.open) pe.send({k:'kick'});
    balloon(pe.card, 'kick');
    pe.open = false; NET.peers.delete(k);
    setTimeout(() => { try{ pe.close(); }catch(_){} }, 400);
  }
  delete NET.scores[id];
  pushRoster();
}
function openJoinOnline(prefill){
  NV.mode = 'joinOn';
  nvShell('Entrar na sala', `
    <div class="nv-step"><div class="nv-lb">Digite o código da sala</div>
      <input class="codein" id="nvCode" maxlength="7" placeholder="0000" inputmode="numeric" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" value="${esc(prefill || '')}">
      <button class="nbtn pri press" data-nv="go" style="width:min(76vw,320px)">Entrar</button></div>
    <div class="nv-status" id="nvSt"></div>
    <div class="nv-row"><button class="nbtn press" data-nv="scanon">Ler QR Code</button></div>
    <div class="nv-step" id="nvScanStep" hidden><div class="cam"><video id="nvVid"></video></div></div>`);
  const inp = $('#nvCode');
  inp.addEventListener('input', () => { const c = inp.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''); inp.value = c; if (/^\d{4}$/.test(c)) joinRoomOnline(c); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') joinRoomOnline(inp.value); });
  if (prefill) joinRoomOnline(prefill); else setTimeout(() => inp.focus(), 250);
}

/* ---------- convidado ---------- */
async function guestJoin(code){
  const d = unpackDesc(code);
  if (!d || d.kind !== 'o') return null;
  const {pc, dc} = newPC();
  await pc.setRemoteDescription({type:'offer', sdp: d.sdp});
  await pc.setLocalDescription(await pc.createAnswer());
  await gathered(pc);
  const ans = packDesc(pc.localDescription.sdp, 'a', [d.extra[0], P().name || 'Jogador']);
  NET.host = {send: obj => dcSend(dc, obj), close: () => { try{ pc.close(); }catch(_){} }, open:false};
  NET.hostName = d.extra[1] || 'Anfitrião';
  dc.onopen = () => {
    NET.host.open = true; NET.role = 'guest'; NET.mode = 'offline'; NET.gallery = null; NET.live = {}; NET.feed = []; roomAwake(true);
    dcBind(dc, guestMsg, () => guestLost());
    hostSend({k:'hello', p: meCard()}); NET.offOk = false; clockSync();
    nvClose(); toast(`Conectado à sala de ${NET.hostName}`); sfx('show');
    gtab = 'sala'; if (win === 'room') syncSheet(true); else openSheet('room');
  };
  pc.addEventListener('connectionstatechange', () => { if (['failed','closed'].includes(pc.connectionState)) guestLost(); });
  return ans;
}
/* caiu a conexão (gesto de sair, tela apagada, rede): tenta voltar sozinho por um tempo */
function guestDropped(code){
  if (NET.role !== 'guest') return;
  nlog('g-dropped', NET.mode, Date.now() - (NET.hostSeen || 0));
  try{ sessionStorage.setItem('lousa.nlog', JSON.stringify(NLOG)); }catch(_){}
  if (TV.on && NET.host && NET.host.relay){
    // telão pela ponte: não recarrega (o código mudaria e piscaria a tela); a ponte se reconecta sozinha
    if (!TV.lost){ TV.lost = true; TV.note = 'Reconectando com a sala…'; tvSoon(); hostSend({k:'hello', p: meCard()}); }
    return;
  }
  if (NET.mode === 'online'){
    // voltar com a mesma identidade de conexão costuma travar (o anfitrião ainda guarda a antiga):
    // recarrega o app, que volta sozinho para a sala com uma conexão nova
    saveSess({role:'guest', code, retry: Date.now()});
    NET.role = null; toast('A conexão caiu. Voltando para a sala…');
    setTimeout(() => location.reload(), 900);
    return;
  }
  guestLost('A conexão caiu. Entre de novo pelo QR', false);
}
/* sinal de vida: o anfitrião responde aos pings; sem resposta por um tempo, a conexão morreu sem avisar */
setInterval(() => {
  if (NET.role === 'guest'){
    hostSend({k:'ping', t: Date.now()});
    if (NET.mode === 'online' && NET.hostSeen && Date.now() - NET.hostSeen > 22000) guestDropped(NET.code);
  }
  if (NET.role === 'host'){ const tp = tvPeers(); if (tp.length){ const hb = {k:'tvhb', sig: tvSig()}; tp.forEach(pe => pe.send(hb)); } }
  if (NET.role === 'host' && NET.mode === 'online'){
    for (const [k, pe] of NET.peers) if (pe.open && pe.card && pe.seen && Date.now() - pe.seen > 40000){ pe.open = false; balloon(pe.card, 'leave'); pushRoster(); }
  }
}, 6000);
let guestHidAt = 0;
document.addEventListener('visibilitychange', () => {
  if (NET.role !== 'guest' || NET.mode !== 'online') return;
  if (document.visibilityState === 'hidden'){ guestHidAt = Date.now(); return; }
  // voltou ao app (tela desbloqueada, troca de app): confere se a sala ainda responde.
  // Depois de muito tempo no fundo a conexão quase sempre morreu: espera menos para começar a voltar
  const away = guestHidAt ? Date.now() - guestHidAt : 0; guestHidAt = 0;
  const t = Date.now(); hostSend({k:'ping', t}); nlog('g-wake', away);
  setTimeout(() => { if (NET.role === 'guest' && (NET.hostSeen || 0) < t) guestDropped(NET.code); }, away > 30000 ? 2500 : 5000);
});
const SESS = TV.on ? 'lousa.tvsess' : 'lousa.sess';
function saveSess(o){ try{ localStorage.setItem(SESS, JSON.stringify(Object.assign({t: Date.now()}, o))); }catch(_){} }
function clearSess(){ try{ localStorage.removeItem(SESS); localStorage.removeItem('lousa.rsd'); }catch(_){} oqClear(); }
let hostSaveT = 0;
function saveHostSess(){
  if (NET.role !== 'host' || NET.mode !== 'online') return;
  clearTimeout(hostSaveT);
  hostSaveT = setTimeout(() => saveSess({role:'host', code: NET.code, tvr: TVR.id ? {id: TVR.id, key: TVR.key} : null, scores: NET.scores, secret: NET.secret, phase: NET.phase, banned: [...(NET.banned || [])], G, tm: tmSnap(), gas: gaSeenSnap()}), 300);
  // desenhos do Rabisco ficam fora de G (que vai inteiro a cada envio): guardados à parte, só na sessão do anfitrião
  if (G && G.mode === 'rabisco') setTimeout(() => { try{ localStorage.setItem('lousa.rsd', JSON.stringify({code: NET.code, d: RSD})); }catch(_){} }, 350);
}
/* o cronômetro vai junto na sessão: se o anfitrião recarregar a página no meio da rodada, o tempo continua de onde estava */
function tmSnap(){ return TM.run ? {end: TM.end, dur: TM.dur} : TM.paused ? {left: TM.left, dur: TM.dur, paused: true} : null; }
function tmRestore(t){
  if (!t) return;
  if (t.paused){ startTimer(Math.max(1000, t.left || 1000), true, t.dur); pauseTimer(t.left, true); return; }
  if (!t.end) return;
  const ms = t.end - Date.now();
  if (ms > 0) startTimer(ms, true, t.dur);
  else { startTimer(1, true, t.dur); }   // o prazo já passou enquanto a página estava fora: termina na hora
}
/* ---------- aviso de conexão: aparece só enquanto está sem sinal; ao voltar, um aviso curto ---------- */
const NS = {down: false, since: 0, el: null};
const NS_ICON = svg('<path d="M5 12.5a10 10 0 0 1 14 0"/><path d="M8.5 16a5 5 0 0 1 7 0"/><path d="M12 19.5h.01"/><path d="M3 3l18 18"/>', 2);
function netStateTick(){
  if (TV.on || !NET.role || NET.mode === 'sim'){ if (NS.down) netStateSet(false); return; }
  const off = navigator.onLine === false, silent = NET.role === 'guest' && NET.mode === 'online' && NET.hostSeen && Date.now() - NET.hostSeen > 13000;
  netStateSet(off || !!silent, off);
}
function netStateSet(down, off){
  if (down === NS.down) return;
  NS.down = down;
  if (!NS.el){ NS.el = document.createElement('div'); NS.el.id = 'netStrip'; NS.el.setAttribute('role', 'status'); document.body.appendChild(NS.el); }
  if (down){
    NS.since = Date.now();
    NS.el.innerHTML = `${NS_ICON}<span>${off ? 'Sem internet neste celular' : NET.role === 'guest' ? 'Sem sinal da sala · suas ações ficam guardadas' : 'Sem conexão · a sala volta sozinha'}</span>`;
    requestAnimationFrame(() => NS.el.classList.add('on'));
  } else {
    NS.el.classList.remove('on');
    if (Date.now() - NS.since > 2500) toast('Conexão de volta');
    if (NET.role === 'guest'){ hostSend({k:'ping', t: Date.now()}); oqFlush(); }
  }
}
setInterval(netStateTick, 2000);
addEventListener('offline', netStateTick); addEventListener('online', () => { netStateTick(); if (NET.role === 'guest') hostSend({k:'ping', t: Date.now()}); });
/* o anfitrião volta ao app (tela desbloqueada, troca de app): o que venceu enquanto estava fora roda na hora e todos recebem o estado de novo */
let hostAwayAt = 0;
document.addEventListener('visibilitychange', () => {
  if (NET.role !== 'host') return;
  if (document.visibilityState === 'hidden'){ hostAwayAt = Date.now(); return; }
  const away = hostAwayAt ? Date.now() - hostAwayAt : 0; hostAwayAt = 0;
  if (TM.run) tickTimer();
  if (away < 2500) return;
  const n = hostCatchUp(); nlog('h-catchup', away, n);
  if (NET.role !== 'host') return;
  if (TM.run) netBroadcast({k:'timer', at: TM.end, ms: tmLeft(), dur: TM.dur});
  pushRoster(); if (G) gPush();
});
/* convidado volta ao app: relógio do cronômetro na hora (o intervalo de 200 ms fica congelado no fundo) */
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && TM.run) tickTimer(); });
function guestLost(msg, keepSess){
  if (NET.role !== 'guest') return;
  NET.lostMsg = msg;
  NET.role = null; NET.host = null; NET.roster = []; NET.myReady = false; NET.secret = true; NET.phase = 'writing'; G = null; setTimeout(renderMode, 0);
  if (NET.room){ const r = NET.room; NET.room = null; r.leave().catch(() => {}); }
  if (TVC.r){ if (TVC.R) TVC.R.unsub('r/' + TVC.r + '/d'); TVC.r = null; TVC.q = []; }
  toast(NET.lostMsg || 'Conexão com a sala encerrada'); NET.lostMsg = null; roomAwake(false); setLock(null);
  if (!keepSess) clearSess();
  syncRoom();
  renderScoreTag();
}
function guestMsg(m){
  if (TV.on && tvMsg(m)){ tvSoon(); return; }
  guestMsg0(m);
  if (TV.on) tvSoon();
}
function guestMsg0(m){
  if (m.k === 'roster'){
    const wasSecret = NET.secret;
    NET.roster = m.list; NET.secret = m.room.secret;
    if (wasSecret && !NET.secret) myContentChanged(); NET.phase = m.room.phase; NET.hostName = m.room.name; if (G) setTimeout(renderMode, 0); NET.rules = {tEnd: m.room.tEnd, lockW: m.room.lockW, rev: m.room.rev, tick: m.room.tick, tickFrom: m.room.tickFrom, tSnd: m.room.tSnd, tEndSnd: m.room.tEndSnd, undoReady: m.room.undoReady, tPill: m.room.tPill, tFuse: m.room.tFuse, tEdge: m.room.tEdge, tRim: m.room.tRim, tBig: m.room.tBig, rvl: m.room.rvl, rvlFx: m.room.rvlFx, lobby: m.room.lobby};
    const mine = m.list.find(r => r.id === myId()); if (mine) NET.myReady = !!mine.ready;
    syncRoom();
    renderScoreTag();
    return;
  }
  if (m.k === 'act'){ const pl = NET.roster.find(r => r.id === m.id); if (pl && m.id !== myId() && PHRASES[m.s]) balloon(pl, m.s); return; }
  if (m.k === 'lock'){ setLock(m.w); return; }
  if (m.k === 'spect'){ toast('A rodada já começou: você entra na próxima. Enquanto isso, pode escrever à vontade'); return; }
  if (m.k === 'collect'){ NET.phase = 'revealed'; sendFinalSnap(); updateRoomUI(); return; }
  if (m.k === 'lob'){ if (m.who !== myId()) lobAdd(m.id, m.c, m.w, m.p || [], m.n, m.who); return; }
  if (m.k === 'react'){ if (m.id !== myId()) floatReact(NET.roster.find(r => r.id === m.id), m.e); return; }
  if (m.k === 'rsd'){ RSD[m.key] = m.d; if (G && G.mode === 'rabisco') renderMode(); return; }
  if (m.k === 'rsback'){ if (G && G.mode === 'rabisco' && Object.keys(RSD).length) act({t:'rsPut', all: RSD}); return; }
  if (m.k === 'rsdall'){ Object.assign(RSD, m.all || {}); if (G && G.mode === 'rabisco') renderMode(); return; }
  if (m.k === 'gs'){ G = m.g; renderMode(); renderScoreTag(); if (win === 'room') syncSheet(); return; }
  if (m.k === 'fishmsg'){ setTimeout(() => fishToast(m.f), 300); return; }
  if (m.k === 'timer'){ const ms = m.at && NET.offOk ? m.at - NET.off - Date.now() : m.ms; const wasP = TM.paused; startTimer(Math.max(0, ms), true, m.dur); if (wasP) toast('Valendo de novo!'); return; }
  if (m.k === 'pong'){ clockSample(m); return; }
  if (m.k === 'gak'){ oqAck(m); return; }
  if (m.k === 'hb'){ hostSend({k:'ping', t: Date.now()}); return; }
  if (m.k === 'tpause'){ TM.dur = m.dur || TM.dur; pauseTimer(m.ms, true); return; }
  if (m.k === 'timerStop'){ stopTimer(true); return; }
  if (m.k === 'unveil'){ NET.veil = false; const d = m.at && NET.offOk ? m.at - NET.off - Date.now() : 0; setTimeout(() => { if (presenting && coverOn) hideCover(true); }, Math.max(0, Math.min(1000, d))); return; }
  if (m.k === 'reveal'){ NET.phase = 'revealed'; NET.myReady = false; setLock(null); updateRoomUI(); countdownThenShow(); return; }
  if (m.k === 'gallery'){ NET.gallery = m.list; syncRoom(); return; }
  if (m.k === 'live'){ NET.live[m.id] = m.d; syncRoomSoon(); return; }
  if (m.k === 'round'){ NET.gallery = null; NET.live = {}; NET.phase = 'writing'; NET.myReady = false; setLock(null); updateRoomUI(); roundClear(); syncRoom(); return; }
  if (m.k === 'bye'){ try{ NET.host.close(); }catch(_){} guestLost('O anfitrião encerrou a sala'); return; }
  if (m.k === 'kick'){ const h = NET.host; guestLost('Você foi removido da sala'); try{ h && h.close(); }catch(_){} return; }
}
function leaveRoom(){ if (NET.host){ try{ NET.host.close(); }catch(_){} } NET.role = 'guest'; guestLost(); }

/* ---------- meu estado (vale para anfitrião e convidado) ---------- */
let stT = 0;
function myStatus(s, holdMs){
  if (!NET.role) return;

  clearTimeout(stT);
  if (holdMs) stT = setTimeout(() => myStatus(editing ? 'typing' : 'idle'), holdMs);
  const now = performance.now();
  if (NET.mySt === s){
    // atividade contínua: repete o aviso de tempos em tempos (para os balões de quem gosta de "Muitos")
    if (s === 'idle' || now - (NET.stAt || 0) < 4500) return;
    NET.stAt = now;
    if (NET.role === 'host') netBroadcast({k:'act', id: myId(), s}); else hostSend({k:'st', s});
    return;
  }
  NET.mySt = s; NET.stAt = now;
  if (NET.role === 'host'){ pushRoster(); netBroadcast({k:'act', id: myId(), s}); }
  else hostSend({k:'st', s});
}
let liveT = 0;
function myContentChanged(){
  if (!NET.role || NET.secret) return;
  clearTimeout(liveT);
  liveT = setTimeout(() => {
    const d = snapOf(P());
    if (NET.role === 'host'){ NET.live[myId()] = d; netBroadcast({k:'live', id: myId(), d}); }
    else hostSend({k:'snap', d});
  }, 900);
}
function sendFinalSnap(){
  const d = snapOf(P());
  if (NET.role === 'host'){ if (NET.collect){ NET.collect[myId()] = d; maybeGallery(); } }
  else if (NET.role === 'guest') hostSend({k:'snap', d, final:true});
}
function roundClear(){
  const p = P();
  if (presenting) finishExit();
  stopTimer(true);
  if (!S.g.roundClear || (!p.text && !p.strokes.length)) return;
  const snap = {text:p.text, strokes:p.strokes, ref:p.ref};
  p.text = ''; p.strokes = []; p.ref = null; hist[p.id] = {u:[], r:[]}; txt.textContent = '';
  save(); applyTheme(true);
  if (!G) toast('Nova rodada', 'Desfazer', () => { Object.assign(P(), snap); txt.textContent = P().text; save(); applyTheme(true); });
}
const rvlFxNow = () => (NET.role === 'guest' ? (NET.rules || {}).rvlFx : S.g.rvlFx) || 'own';
const rvlNow = () => (NET.role === 'guest' ? (NET.rules || {}).rvl : S.g.rvl) || 'count';
function countdownThenShow(){
  closeLobby();
  if (editing) txt.blur();
  cur = null; // traço pela metade não continua durante a contagem
  closeSheet(); closeRing();
  if (presenting) finishExit();
  const how = rvlNow();
  NET.veil = how === 'host'; NET.veilAll = false;
  if (how !== 'count'){
    // sem contagem: entra direto; no modo do anfitrião, fica coberto até ele tocar
    forceCover = how === 'host' || rvlFxNow() === 'card'; present(); setTimeout(sendFinalSnap, 300);
    if (how === 'now' && forceCover) setTimeout(() => { if (presenting && coverOn) hideCover(true); }, 700);
    return;
  }
  const cd = $('#cd');
  cd.hidden = false; cd.classList.remove('out'); cd.classList.add('in'); cd.animate([{opacity:0}, {opacity:1}], {duration:250, easing:'ease'});
  if (navigator.vibrate) try{ navigator.vibrate(20); }catch(_){}
  const step = n => {
    if (n === 0){
      cd.classList.add('out');
      setTimeout(() => { cd.hidden = true; cd.innerHTML = ''; cd.classList.remove('in', 'out'); }, 260);
      const card = rvlFxNow() === 'card';
      forceCover = card; present(); setTimeout(sendFinalSnap, 300);
      if (card) setTimeout(() => { if (presenting && coverOn) hideCover(true); }, 1100);
      return;
    }
    cd.innerHTML = `<div class="cd-ring"></div><span>${n}</span><small>${n === 3 ? 'Virem os celulares para a mesa' : n === 2 ? 'Prontos?' : 'Já!'}</small>`;
    if (!S.g.mute && ac()) try{ tone({f: n === 1 ? 990 : 520, type:'triangle', dur: n === 1 ? .22 : .14, vol:.09}); tone({f: n === 1 ? 495 : 260, type:'sine', dur:.3, vol:.06}); }catch(_){}
    if (navigator.vibrate) try{ navigator.vibrate(n === 1 ? 45 : 18); }catch(_){}
    setTimeout(() => step(n - 1), 900);
  };
  step(3);
}
let forceUncover = false, forceCover = false;

/* ---------- relógio da sala: todos contam o tempo pelo relógio do anfitrião ---------- */
// mede a diferença de relógio com várias idas e voltas e fica com a mais rápida (a mais precisa)
function clockSample(m){
  const now = Date.now(), rtt = now - m.t; if (rtt < 0 || rtt > 5000) return;
  if (!NET.offOk || rtt <= NET.rtt * 1.3 || now - NET.offAt > 60000){ NET.off = m.h + rtt / 2 - now; NET.rtt = rtt; NET.offOk = true; NET.offAt = now; }
}
function clockSync(){
  if (NET.role !== 'guest') return;
  let k = 0; const burst = () => { if (NET.role !== 'guest' || ++k > 6) return; hostSend({k:'ping', t: Date.now()}); setTimeout(burst, 350); };
  burst();
  clearInterval(NET.syncIv); NET.syncIv = setInterval(() => { if (NET.role === 'guest') hostSend({k:'ping', t: Date.now()}); else clearInterval(NET.syncIv); }, 15000);
}
function endSound(kind){
  if (kind === 'nada') return;
  if (kind === 'buzina'){ [0, .02].forEach(d => tone({f:220 + d * 400, type:'sawtooth', dur:.9, vol:.07, delay:d})); tone({f:277, type:'square', dur:.9, vol:.035}); return; }
  if (kind === 'gongo'){ tone({f:110, type:'sine', dur:2.2, vol:.16}); tone({f:220.7, type:'sine', dur:1.6, vol:.06}); tone({f:331, type:'triangle', dur:1.1, vol:.03}); return; }
  if (kind === 'apito'){ [0, .3].forEach(d => tone({f:2300, f2:2100, type:'sine', dur: d ? .5 : .2, vol:.06, delay:d})); return; }
  if (kind === 'fanfarra'){ [[523, 0], [659, .14], [784, .28], [1047, .44]].forEach(([f, d]) => tone({f, type:'square', dur: d === .44 ? .5 : .13, vol:.045, delay:d})); return; }
  [0, .16, .32].forEach(d => tone({f:880, f2:660, type:'triangle', dur:.14, vol:.09, delay:d}));
}
function tickSound(kind, k, sec){
  const v = .05 + k * .07;
  if (kind === 'relogio'){ tone({f: sec % 2 ? 1900 : 1500, type:'square', dur:.025, vol: v * .7}); return; }
  if (kind === 'tambor'){ tone({f: 95 + k * 40, type:'sine', dur:.18, vol: v * 2.2}); tone({f: 180, type:'triangle', dur:.05, vol: v * .6}); if (sec <= 3) tone({f: 110 + k * 40, type:'sine', dur:.16, vol: v * 2, delay:.18}); return; }
  if (kind === 'sino'){ tone({f: 880 + k * 220, type:'sine', dur:.5, vol: v * 1.1}); tone({f: (880 + k * 220) * 2.01, type:'sine', dur:.35, vol: v * .35}); return; }
  tone({f: 520 + k * 520, type:'triangle', dur: .09 + k * .06, vol: v}); if (sec <= 3) tone({f: 620 + k * 560, type:'triangle', dur:.08, vol:.06, delay:.16});
}
/* aviso final do cronômetro: som e/ou vibração que aumentam nos últimos segundos */
function timerTick(sec){
  const R = NET.role === 'guest' ? (NET.rules || {}) : S.g, mode = R.tick || 'som', from = R.tickFrom || 5;
  if (sec > from || sec <= 0) return;
  const k = 1 - (sec - 1) / Math.max(1, from);
  if (tRule('tEdge')) edgePulse(.35 + k * .9);
  if (mode === 'off') return;
  if ((mode === 'som' || mode === 'ambos') && !S.g.mute && ac()){ try{ tickSound(R.tSnd || 'bip', k, sec); }catch(_){} }
  if ((mode === 'vibra' || mode === 'ambos') && navigator.vibrate){ try{ navigator.vibrate(sec <= 3 ? [40 + k * 120, 70, 40 + k * 120] : 30 + k * 90); }catch(_){} }
}

/* ---------- reações (quem já terminou manda; quem ainda escreve vê no ritmo escolhido) ---------- */
const REACTS = ['😂','🔥','👏','😱','🤔','❤️','💀','👀'];
let rxLast = 0;
function floatReact(pl, e, own){
  if (!pl || !REACTS.includes(e) || presenting) return;
  if (!own && roomWriting() && !NET.myReady){
    const bf = nz(S.g.balF, 2); if (!bf) return;
    const now = performance.now(); if (now - rxLast < [0, 6000, 2500, 900][bf]) return; rxLast = now;
  }
  const box = $('#rx'); if (box.children.length > 28) box.firstChild.remove();
  const c = /^#[0-9a-f]{6}$/i.test(pl.accent || '') ? pl.accent : '#ffad2a';
  const i = document.createElement('i');
  const dur = 2.8 + Math.random() * 1.2;
  i.style.cssText = `--c:${c};--oc:${lum(c) > .78 ? '#161616' : '#fff'};right:${Math.round(Math.random()*30)}px;--dur:${dur.toFixed(2)}s;--sw:${(.8 + Math.random() * .7).toFixed(2)}s;--sd:-${(Math.random()).toFixed(2)}s;--amp:${Math.round(6 + Math.random() * 12)}px;--fs:${Math.round(28 + Math.random() * 12)}px`;
  i.innerHTML = `<span><span>${e}<b>${avatarHTML(pl)}</b></span></span>`;
  box.appendChild(i); setTimeout(() => i.remove(), dur * 1000 + 100);
}
/* convidado pede mais tempo; o anfitrião decide com um toque */
function askMoreTime(){
  if (Date.now() - (NET.askT || 0) < 20000){ toast('Pedido já enviado'); return; }
  NET.askT = Date.now(); hostSend({k:'askT'}); toast('Pedido enviado ao anfitrião');
}
function sendReact(e){
  floatReact(meCard(), e, true);
  if (navigator.vibrate) try{ navigator.vibrate(12); }catch(_){}
  if (NET.role === 'host') netBroadcast({k:'react', id: myId(), e}); else hostSend({k:'react', e});
}
const rbar = $('#rbar');
rbar.innerHTML = REACTS.map(e => `<button data-rx="${e}" aria-label="Reação">${e}</button>`).join('') + `<button class="rlob" data-lob="1" aria-label="Saguão">${svg('<path d="M4 20l1-4.5L16 4.5a2.1 2.1 0 0 1 3 3L8 18.5z"/><path d="M14 6.5l3 3"/>', 2)}</button>`;
rbar.addEventListener('click', e => { if (e.target.closest('[data-lob]')){ LOB.open ? closeLobby() : openLobby(); return; } const b = e.target.closest('[data-rx]'); if (b) sendReact(b.dataset.rx); });
function updateReactBar(){ if (LOB.open && (!NET.role || !NET.myReady || presenting || !lobAllowed())) closeLobby(); rbar.hidden = !(NET.role && NET.myReady && !presenting && !win && !modeOpen()); const lb = rbar.querySelector('[data-lob]'); if (lb){ lb.hidden = !lobAllowed(); lb.classList.toggle('on', LOB.open); } if (!rbar.hidden) pill.hidden = true; else if (G && !modeOpen() && !presenting && !win && pill.innerHTML && !rsDrawing()) pill.hidden = false; }


/* ---------- saguão: enquanto esperam, quem já terminou desenha junto numa tela só (a tinta some sozinha) ---------- */
const LOB = {open:false, strokes:new Map(), raf:0, cur:null, buf:[], sendT:0, w:6};
const lobEl = document.createElement('section'); lobEl.className = 'lobby'; lobEl.hidden = true;
lobEl.innerHTML = `<div class="lh"><div class="mt"><b>Saguão</b><span>desenhem juntos enquanto esperam</span></div><div class="lwho" id="lobWho"></div><button class="nbtn press" id="lobClose">Voltar</button></div>
  <div class="lwrap"><canvas id="lobCv"></canvas><div class="lhint" id="lobHint">Desenhe com o dedo. A tinta some sozinha.</div></div>
  <div class="lsz">${[3,6,12].map(w => `<button class="press ${w === 6 ? 'on' : ''}" data-lw="${w}"><i style="width:${w + 4}px;height:${w + 4}px"></i></button>`).join('')}</div>`;
document.getElementById('app').appendChild(lobEl);
const lobCv = lobEl.querySelector('#lobCv'), lctx = lobCv.getContext('2d');
const lobAllowed = () => (NET.role === 'host' ? S.g.lobby : (NET.rules || {}).lobby) !== false;
function lobSize(){
  const wrap = lobEl.querySelector('.lwrap'), side = Math.max(100, Math.min(wrap.clientWidth - 28, wrap.clientHeight - 158)), d = Math.min(devicePixelRatio || 1, 2);
  lobCv.style.width = lobCv.style.height = side + 'px'; lobCv.width = lobCv.height = Math.round(side * d);
  LOB.k = side * d / 1000; LOB.side = side;
}
function openLobby(){
  if (!NET.role || !lobAllowed()) return;
  LOB.open = true; lobEl.hidden = false; document.body.classList.add('inlobby'); lobEl.style.top = Math.max(0, $('.top').getBoundingClientRect().bottom) + 'px';
  lobSize(); lobLoop(); updateReactBar(); sfx('ui'); checkTurn();
}
function closeLobby(){ if (!LOB.open) return; LOB.open = false; lobEl.hidden = true; setTimeout(checkTurn, 0); document.body.classList.remove('inlobby'); cancelAnimationFrame(LOB.raf); LOB.raf = 0; updateReactBar(); }
lobEl.querySelector('#lobClose').addEventListener('click', closeLobby);
lobEl.querySelector('.lsz').addEventListener('click', e => { const b = e.target.closest('[data-lw]'); if (!b) return; LOB.w = +b.dataset.lw; lobEl.querySelectorAll('[data-lw]').forEach(x => x.classList.toggle('on', x === b)); });
addEventListener('resize', () => { if (LOB.open) lobSize(); });
function lobPt(e){ const r = lobCv.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * 1000), Math.round((e.clientY - r.top) / r.height * 1000)]; }
function lobAdd(id, c, w, pts, fresh, who){
  let st = LOB.strokes.get(id);
  if (!st || fresh){ st = {c, w, p:[], t:0, who}; LOB.strokes.set(id, st); }
  for (let i = 0; i < pts.length; i += 2) st.p.push([pts[i], pts[i+1]]);
  st.t = performance.now();
  if (LOB.strokes.size > 200){ const k = LOB.strokes.keys().next().value; LOB.strokes.delete(k); }
  if (LOB.open && !LOB.raf) lobLoop();
}
function lobFlush(){
  LOB.sendT = 0; if (!LOB.cur || !LOB.buf.length) return;
  const m = {k:'lob', id: LOB.cur.id, c: LOB.cur.c, w: LOB.cur.w, p: LOB.buf, n: LOB.cur.n};
  LOB.buf = []; LOB.cur.n = false;
  if (NET.role === 'host') netBroadcast(Object.assign({who: myId()}, m)); else hostSend(m);
}
lobCv.addEventListener('pointerdown', e => {
  e.preventDefault(); try{ lobCv.setPointerCapture(e.pointerId); }catch(_){}
  $('#lobHint').classList.add('off');
  LOB.cur = {id: myId().slice(0, 4) + uid().slice(0, 5), c: /^#[0-9a-f]{6}$/i.test(P().accent || '') ? P().accent : '#ffad2a', w: LOB.w, n: true};
  const pt = lobPt(e); lobAdd(LOB.cur.id, LOB.cur.c, LOB.cur.w, pt, true, myId()); LOB.buf.push(...pt);
  LOB.sendT = setTimeout(lobFlush, 40);
});
lobCv.addEventListener('pointermove', e => {
  if (!LOB.cur) return;
  const pt = lobPt(e); lobAdd(LOB.cur.id, LOB.cur.c, LOB.cur.w, pt, false, myId()); LOB.buf.push(...pt);
  if (!LOB.sendT) LOB.sendT = setTimeout(lobFlush, 40);
});
['pointerup','pointercancel'].forEach(ev => lobCv.addEventListener(ev, () => { if (!LOB.cur) return; clearTimeout(LOB.sendT); lobFlush(); LOB.cur = null; }));
function lobLoop(){
  const now = performance.now(), k = LOB.k || 1;
  lctx.clearRect(0, 0, lobCv.width, lobCv.height);
  lctx.lineCap = lctx.lineJoin = 'round';
  const who = new Set();
  for (const [id, st] of LOB.strokes){
    const age = now - st.t, a = age < 6000 ? 1 : 1 - (age - 6000) / 3000;
    if (a <= 0){ LOB.strokes.delete(id); continue; }
    if (age < 8000 && st.who) who.add(st.who);
    lctx.globalAlpha = a; lctx.strokeStyle = st.c; lctx.lineWidth = st.w * k * 1.6;
    lctx.beginPath(); const p = st.p;
    lctx.moveTo(p[0][0] * k, p[0][1] * k);
    if (p.length === 1) lctx.lineTo(p[0][0] * k + .1, p[0][1] * k);
    for (let i = 1; i < p.length - 1; i++){ const mx = (p[i][0] + p[i+1][0]) / 2, my = (p[i][1] + p[i+1][1]) / 2; lctx.quadraticCurveTo(p[i][0] * k, p[i][1] * k, mx * k, my * k); }
    if (p.length > 1){ const l = p[p.length - 1]; lctx.lineTo(l[0] * k, l[1] * k); }
    lctx.stroke();
  }
  lctx.globalAlpha = 1;
  const wl = [...who].slice(0, 5).map(id => avChip(id)).join(''), el = $('#lobWho'); if (el && el._h !== wl){ el.innerHTML = wl; el._h = wl; }
  LOB.raf = LOB.open && LOB.strokes.size ? requestAnimationFrame(lobLoop) : 0;
}

/* ---------- Pronto ---------- */
/* revelação juntos (Pronto + contagem para todos) ou cada um mostra quando quiser */
const revModeNow = () => (NET.role === 'host' ? S.g.revMode : (NET.rules || {}).rev) || 'together';
const revTogether = () => revModeNow() !== 'each';
const roomWriting = () => !!NET.role && NET.phase === 'writing' && revTogether();
const hostNewRoundBtn = () => NET.role === 'host' && NET.phase === 'revealed' && !G;
/* depois do Pronto o quadro trava; mudar de ideia (tocar em Pronto de novo) depende da regra da sala */
const canUndoReady = () => (NET.role === 'guest' ? (NET.rules || {}) : S.g).undoReady !== false;
const readyLocked = () => !!NET.role && NET.myReady && NET.phase === 'writing' && revTogether();
function readyMsg(){ hint(canUndoReady() ? 'Você marcou Pronto. Toque em Pronto de novo para mudar' : 'Pronto confirmado: nesta sala não dá para mudar'); }
function setReady(v, quiet){
  if (!NET.role || NET.myReady === v) return;
  if (!v && !canUndoReady()){ readyMsg(); return; }
  NET.myReady = v;
  if (v){ if (editing) txt.blur(); if (cur) cur = null; board.classList.add('readylock'); placePanel(); stampReady(); sfx('show'); if (navigator.vibrate) try{ navigator.vibrate(30); }catch(_){} }
  else if (!quiet) sfx('ui');
  if (NET.role === 'host'){ pushRoster(); netBroadcast({k:'act', id: myId(), s: v ? 'ready' : 'unready'}); checkAutoReveal(); }
  else { hostSend({k:'ready', v}); const r = NET.roster.find(x => x.id === myId()); if (r) r.ready = v; updateRoomUI(); }
  if (quiet && !v) toast('Pronto desmarcado');
}
function stampReady(){
  const st = document.createElement('div');
  st.className = 'stamp'; st.textContent = 'Pronto';
  board.appendChild(st); setTimeout(() => st.remove(), 1200);
}
/* tocar duas vezes / Mostrar: na sala, enquanto escrevem, vira o botão Pronto */
function wantShow(){
  if (presenting) return;
  if (rsDrawing()){ rsSubmit(false); return; }
  if (hostNewRoundBtn()){ newRound(); return; }
  if (!roomWriting()){ present(); return; }
  if (NET.role === 'host' && NET.myReady){ revealAll(); return; }
  setReady(!NET.myReady);
}
function updateRoomUI(){
  const rl = readyLocked(); if (board.classList.contains('readylock') !== rl){ board.classList.toggle('readylock', rl); placePanel(); }
  const sb = $('#showBtn'), lb = sb.querySelector('.lb');
  let cnt = sb.querySelector('.cnt');
  const ic = sb.querySelector('svg');
  if (!ic.dataset.orig) ic.dataset.orig = ic.innerHTML;
  const rsd = rsDrawing();
  const want = (rsd || roomWriting()) ? '<path d="M5 12.5l4.5 4.5L19 7.5"/>' : hostNewRoundBtn() ? '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4.5V11h-6.5"/>' : ic.dataset.orig;
  setHTML(ic, want);
  if (rsd){
    const on = G.order.filter(gOnline), dn = on.filter(id => G.done[id]).length;
    setTx(lb, 'Pronto'); sb.classList.remove('ready', 'all');
    if (!cnt){ cnt = document.createElement('span'); cnt.className = 'cnt'; sb.appendChild(cnt); }
    setTx(cnt, `${dn}/${on.length}`); sb.style.setProperty('--rp', on.length ? (dn / on.length).toFixed(3) : 0); sb.classList.add('rp');
  } else if (roomWriting()){
    const [r, n] = readyCount();
    const hostGo = NET.role === 'host' && NET.myReady;
    setTx(lb, hostGo ? 'Revelar' : NET.myReady ? 'Esperando' : 'Pronto');
    sb.classList.toggle('ready', NET.myReady && !hostGo);
    if (!cnt){ cnt = document.createElement('span'); cnt.className = 'cnt'; sb.appendChild(cnt); }
    setTx(cnt, `${r}/${n}`);
    // barrinha de progresso de quem já está pronto; quando todos estão, o botão pulsa
    sb.style.setProperty('--rp', n ? (r / n).toFixed(3) : 0);
    sb.classList.add('rp'); sb.classList.toggle('all', n >= 2 && r === n);
  } else { sb.classList.remove('rp', 'all'); lb.textContent = hostNewRoundBtn() ? 'Nova rodada' : (NET.role === 'host' && !revTogether() && G && G.mode === 'fluxo' && G.phase === 'write' && NET.phase === 'writing') ? 'Conferir' : 'Mostrar'; sb.classList.remove('ready'); if (cnt) cnt.remove(); }
  if (hostTimerGate()){ lb.textContent = TM.paused ? 'Continuar' : 'Iniciar tempo'; if (cnt) cnt.remove(); }
  fitDock();
  const rb = $('#roomBtn');
  document.body.classList.toggle('inroom', !!NET.role);
  if (NET.role){
    const list = roomPlayers(), sh = list.slice(0, 2);
    rb.classList.add('in');
    setHTML(rb, `<span class="avs">${sh.map(r => { const c = /^#[0-9a-f]{6}$/i.test(r.accent || '') ? r.accent : '#ffad2a'; return `<i style="--c:${c};--oc:${lum(c) > .78 ? '#161616' : '#fff'}">${avatarHTML(r)}</i>`; }).join('')}</span><span class="rn">${list.length}</span><i class="ldot"></i>`);
  } else { rb.classList.remove('in'); setHTML(rb, svg('<circle cx="9" cy="8" r="3.2"/><path d="M3 19a6 6 0 0 1 12 0"/><path d="M16 5.3a3 3 0 0 1 0 5.4M18 13.5a6 6 0 0 1 3 5.5"/>', 1.9) + '<span>Sala</span>'); }
  updateReactBar();
  const sec = $('#secretBtn');
  sec.hidden = NET.role !== 'host';
  if (!sec.hidden){
    setHTML(sec, svg(NET.secret ? '<path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c6 0 9.5 7 9.5 7a17 17 0 0 1-3 3.8M6.6 6.6A17 17 0 0 0 2.5 12S6 19 12 19a9.7 9.7 0 0 0 4.4-1.1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>' : '<path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z"/><circle cx="12" cy="12" r="3"/>', 1.8) + `<span>Quadros dos outros</span><small>${NET.secret ? 'escondidos' : 'visíveis'}</small>`);
    sec.classList.toggle('on', !NET.secret);
    sec.setAttribute('aria-label', NET.secret ? 'Segredo ligado' : 'Prévias ao vivo');
  }
}
function setSecret(v){
  if (NET.role !== 'host') return;
  NET.secret = v; if (!v) myContentChanged();
  pushRoster();
  toast(v ? 'Segredo: ninguém vê os quadros' : 'Prévias ao vivo para todos');
}
$('#secretBtn').addEventListener('click', () => { setSecret(!NET.secret); sfx('ui'); });
/* nome, ícone e cor novos chegam a todos na sala */
let annT = 0;
function announceMe(){
  if (!NET.role) return;
  clearTimeout(annT);
  annT = setTimeout(() => {
    if (NET.role === 'guest') hostSend({k:'hello', p: meCard()});
    else if (NET.role === 'host'){ NET.hostName = P().name || 'Anfitrião'; pushRoster(); }
  }, 350);
}

/* ---------- placar no quadro ---------- */
function myScore(){
  if (NET.role){ const r = NET.roster.find(x => x.id === myId()); return r ? r.score || 0 : 0; }
  return P().score || 0;
}
$('#nameScore').addEventListener('click', e => { e.stopPropagation(); if (presenting) return; openSheet('room', 'placar'); });
$('#nameScore').addEventListener('pointerdown', e => e.stopPropagation());
function renderScoreTag(){
  const el = $('#nameScore');
  if (G && (G.mode === 'fluxo' || G.mode === 'stop' || G.mode === 'con' || G.mode === 'rabisco' || G.mode === 'senha') && G.phase !== 'setup'){
    // no modo de jogo o placar vem do próprio jogo: peixes (menos é melhor) ou pontos
    const fl = G.mode === 'fluxo', ids = gAll(), val = id => fl ? (G.fish[id] || 0) : (G.totals[id] || 0);
    const me = val(myId()), pos = 1 + ids.filter(id => fl ? val(id) < me : val(id) > me).length;
    el.hidden = false; setTx(el, `· ${pos}º · ${me} ${fl ? (me === 1 ? 'peixe' : 'peixes') : 'pts'}`);
  } else {
    el.hidden = !S.g.showScore;
    setTx(el, S.g.showScore ? `· ${myScore()} pts` : '');
  }
  updateRoomUI();
}

/* ================= sobreposição de convite / entrada (QR e câmera) ================= */
const NV = {mode:null, stream:null, raf:0, det:null, busy:false};
const nv = $('#netov');
function drawQR(canvas, text){
  const q = qrcode(0, 'L'); q.addData(text, 'Byte'); q.make();
  const n = q.getModuleCount(), quiet = 3, cell = Math.max(2, Math.floor(600 / (n + quiet*2)));
  canvas.width = canvas.height = (n + quiet*2) * cell;
  const c = canvas.getContext('2d');
  c.fillStyle = '#fff'; c.fillRect(0, 0, canvas.width, canvas.height);
  c.fillStyle = '#000';
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) c.fillRect((k + quiet)*cell, (r + quiet)*cell, cell, cell);
}
async function camStart(video, onCode){
  camStop();
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('nocam');
  NV.stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment', width:{ideal:960}, height:{ideal:540}}, audio:false});
  video.srcObject = NV.stream; video.setAttribute('playsinline', ''); video.muted = true;
  await video.play().catch(() => {});
  let det = null;
  try{ if ('BarcodeDetector' in window && (await BarcodeDetector.getSupportedFormats()).includes('qr_code')) det = new BarcodeDetector({formats:['qr_code']}); }catch(_){}
  const cv = document.createElement('canvas'), cx = cv.getContext('2d', {willReadFrequently:true});
  let last = 0;
  const loop = async now => {
    if (!NV.stream) return;
    NV.raf = requestAnimationFrame(loop);
    if (now - last < (det ? 250 : 350) || NV.busy || video.readyState < 2) return;
    last = now; NV.busy = true;
    try{
      let val = null;
      if (det){ const r = await det.detect(video); if (r && r[0]) val = r[0].rawValue; }
      else if (window.jsQR){
        const w = video.videoWidth, h = video.videoHeight, k = Math.min(1, 480 / Math.max(w, h));
        cv.width = Math.round(w*k); cv.height = Math.round(h*k);
        cx.drawImage(video, 0, 0, cv.width, cv.height);
        const img = cx.getImageData(0, 0, cv.width, cv.height);
        const r = jsQR(img.data, cv.width, cv.height, {inversionAttempts:'dontInvert'});
        if (r) val = r.data;
      }
      if (val) onCode(val);
    }catch(_){}
    NV.busy = false;
  };
  NV.raf = requestAnimationFrame(loop);
}
function camStop(){ cancelAnimationFrame(NV.raf); if (NV.stream){ NV.stream.getTracks().forEach(t => t.stop()); NV.stream = null; } }
function nvClose(){
  const wasJoin = NV.mode === 'joinOn';
  camStop(); NV.mode = null; nv.hidden = true; nv.innerHTML = '';
  if (wasJoin && !NET.role){ joinStop(); joinSeq++; if (NET.room){ const r = NET.room; NET.room = null; r.leave().catch(() => {}); } }
  if (NET.role === 'host') for (const [id, sl] of NET.slots){ try{ sl.pc.close(); }catch(_){} NET.slots.delete(id); }
}
function nvShell(title, body){
  nv.innerHTML = `<div class="nv-head"><h2>${title}</h2><button class="x-btn press" data-nv="close" aria-label="Fechar">${svg('<path d="M6 6l12 12M18 6 6 18"/>', 2.2)}</button></div>${body}`;
  nv.hidden = false;
}
async function openInvite(){
  NV.mode = 'invite';
  nvShell('Convidar', `
    <div class="nv-step"><div class="nv-n">1</div><div class="nv-lb">Peça para o convidado tocar em <b>Entrar na sala</b> e escanear este código</div>
      <div class="qrbox"><canvas id="nvQR"></canvas><div class="qrwait" id="nvQRw">Gerando…</div></div></div>
    <div class="nv-step"><div class="nv-n">2</div><div class="nv-lb">Depois, aponte a câmera para o código que aparecer no celular dele</div>
      <div class="cam small"><video id="nvVid"></video></div></div>
    <div class="nv-status" id="nvSt"></div>
    <div class="nv-row"><button class="nbtn press" data-nv="text">Código de texto</button></div>
    <div class="nv-text" id="nvText" hidden>
      <div class="nv-lb">Código do convite</div><textarea id="nvMine" readonly></textarea>
      <div class="nv-row"><button class="nbtn press" data-nv="copy">Copiar</button></div>
      <div class="nv-lb">Resposta do convidado</div><textarea id="nvIn" placeholder="Cole aqui"></textarea>
      <div class="nv-row"><button class="nbtn pri press" data-nv="apply">Conectar</button></div></div>`);
  // a câmera primeiro: com a permissão concedida, os endereços locais reais entram no convite (mais confiável na rede local)
  try{ await camStart($('#nvVid'), code => nvHostRead(code)); }catch(_){ $('#nvSt').textContent = 'Câmera indisponível: use o código de texto'; $('#nvText').hidden = false; }
  nvInviteNext(false);
}
async function nvInviteNext(joined){
  if (NV.mode !== 'invite') return;
  if (joined){ $('#nvSt').textContent = 'Jogador conectado. Próximo convite pronto'; sfx('show'); }
  const w = $('#nvQRw'); if (w) w.hidden = false;
  const slot = await newSlot();
  if (NV.mode !== 'invite') return;
  NV.slot = slot;
  drawQR($('#nvQR'), slot.code);
  if (w) w.hidden = true;
  const mine = $('#nvMine'); if (mine) mine.value = slot.code;
}
async function nvHostRead(code){
  const d = unpackDesc(code);
  if (!d || d.kind !== 'a') return;
  const slot = NET.slots.get(d.extra[0]);
  if (!slot || slot.pc.signalingState !== 'have-local-offer') return;
  $('#nvSt').textContent = `Conectando ${d.extra[1] || ''}…`;
  try{ await slot.pc.setRemoteDescription({type:'answer', sdp: d.sdp}); }catch(_){ $('#nvSt').textContent = 'Código inválido'; }
}
function openJoin(){
  NV.mode = 'join';
  nvShell('Entrar na sala', `
    <div class="nv-step" id="nvScanStep"><div class="nv-lb">Aponte a câmera para o código do anfitrião</div>
      <div class="cam"><video id="nvVid"></video></div></div>
    <div class="nv-step" id="nvAnsStep" hidden><div class="nv-lb">Mostre esta tela para a câmera do anfitrião</div>
      <div class="qrbox"><canvas id="nvQR"></canvas></div></div>
    <div class="nv-status" id="nvSt"></div>
    <div class="nv-row"><button class="nbtn press" data-nv="text">Código de texto</button></div>
    <div class="nv-text" id="nvText" hidden>
      <div class="nv-lb">Código do convite</div><textarea id="nvIn" placeholder="Cole aqui"></textarea>
      <div class="nv-row"><button class="nbtn pri press" data-nv="apply">Continuar</button></div>
      <div id="nvMineWrap" hidden><div class="nv-lb">Sua resposta</div><textarea id="nvMine" readonly></textarea>
      <div class="nv-row"><button class="nbtn press" data-nv="copy">Copiar</button></div></div></div>`);
  camStart($('#nvVid'), code => nvGuestRead(code)).catch(() => { $('#nvSt').textContent = 'Câmera indisponível: use o código de texto'; $('#nvText').hidden = false; });
}
async function nvGuestRead(code){
  if (NV.reading) return;
  const d = unpackDesc(code);
  if (!d || d.kind !== 'o') return;
  NV.reading = true;
  $('#nvSt').textContent = 'Preparando resposta…';
  try{
    const ans = await guestJoin(code);
    camStop();
    $('#nvScanStep').hidden = true; $('#nvAnsStep').hidden = false;
    drawQR($('#nvQR'), ans);
    const mw = $('#nvMineWrap'); if (mw){ mw.hidden = false; $('#nvMine').value = ans; }
    $('#nvSt').textContent = `Aguardando ${NET.hostName}…`;
    sfx('ui');
  }catch(_){ $('#nvSt').textContent = 'Não foi possível ler o convite'; }
  NV.reading = false;
}
nv.addEventListener('input', e => { if (e.target.id === 'tvVol'){ S.g.tvc = Object.assign({}, S.g.tvc || {}, {vol: +e.target.value}); save(); clearTimeout(nv._vt); nv._vt = setTimeout(tvCfgSend, 120); } });
nv.addEventListener('change', e => { if (e.target.id === 'tvVol') tvCfgSend(); });
nv.addEventListener('toggle', e => { if (e.target.id === 'tvMore') tvMoreOpen = e.target.open; }, true);
nv.addEventListener('click', e => {
  const sv = e.target.closest('[data-tvc] button'); if (sv){ const k = sv.parentNode.dataset.tvc, v = sv.dataset.v; tvCtlSet(k, /^\d+$/.test(v) ? +v : v); sfx('ui'); return; }
  const ts = e.target.closest('[data-tvs]'); if (ts){ const k = ts.dataset.tvs, c = tvCfg(), d = +ts.dataset.d; tvCtlSet(k, k === 'safe' ? Math.max(0, Math.min(10, c.safe + d)) : Math.max(70, Math.min(150, c.size + d * 5))); sfx('ui'); return; }
  const tt = e.target.closest('[data-tvt]'); if (tt){ tvCtlSet(tt.dataset.tvt, tvCfg()[tt.dataset.tvt] ? 0 : 1); sfx('ui'); return; }
  const b = e.target.closest('[data-nv]'); if (!b) return;
  const a = b.dataset.nv;
  if (a === 'close') nvClose();
  if (a === 'text'){ const t = $('#nvText'); t.hidden = !t.hidden; }
  if (a === 'copy'){ const m = $('#nvMine'); m.select(); try{ navigator.clipboard.writeText(m.value).then(() => toast('Copiado'), () => document.execCommand('copy')); }catch(_){ document.execCommand('copy'); } }
  if (a === 'go') joinRoomOnline($('#nvCode').value);
  if (a === 'tvtab'){ const w = window.open(tvLink(NET.code), 'lousa-telao'); if (!w) toast('O navegador bloqueou a aba. Use Copiar link'); else toast('Telão aberto. Agora transmita aquela aba'); return; }
  if (a === 'tvreload'){ for (const pe of tvPeers()) pe.send({k:'tvreload'}); toast('Recarregando o telão…'); return; }
  if (a === 'tvsync'){ const ps = tvPeers(); if (!ps.length) return; ps.forEach(pe => tvFull(pe)); if (TVR.R) TVR.R.kick(); toast('Telão sincronizado'); return; }
  if (a === 'tvbye'){ for (const pe of tvPeers()){ pe.send({k:'tvbye'}); const p2 = pe; setTimeout(() => { p2.open = false; for (const [k, o] of NET.peers) if (o === p2) NET.peers.delete(k); pushRoster(); }, 600); } toast('Telão desligado'); setTimeout(() => { if (NV.mode === 'tv') openTvPair(); }, 800); return; }
  if (a === 'tvlink'){ const l = tvLink(NET.code); try{ navigator.clipboard.writeText(l).then(() => toast('Link do telão copiado'), () => toast(l)); }catch(_){ toast(l); } return; }
  if (a === 'copylink'){ const l = roomLink(NET.code); try{ navigator.clipboard.writeText(l).then(() => toast('Link copiado'), () => toast(l)); }catch(_){ toast(l); } }
  if (a === 'scanon'){ const st = $('#nvScanStep'); st.hidden = false; camStart($('#nvVid'), v => { const c = normCode(String(v).split('#sala-').pop()); if (c){ camStop(); st.hidden = true; $('#nvCode').value = c; joinRoomOnline(c); } }).catch(() => { $('#nvSt').textContent = 'Câmera indisponível'; }); }
  if (a === 'apply'){ const v = $('#nvIn').value.trim(); if (!v) return; if (NV.mode === 'invite') nvHostRead(v); else nvGuestRead(v); }
});

/* ================= janela Jogo ================= */
let gtab = 'sala';
const GTABS = [['sala','Sala'],['modos','Jogos'],['rodada','Rodada'],['placar','Placar']];
const DURS = [15, 30, 45, 60, 90, 120, 180, 300];
const ST_LB = {show:'mostrou', idle:'parado', typing:'escrevendo', drawing:'desenhando', erasing:'apagando', ready:'pronto', off:'desconectado'};
function playerRow(r, canEdit, kick){
  const ac = /^#[0-9a-f]{6}$/i.test(r.accent || '') ? r.accent : '#ffad2a';
  return `<div class="prow${r.st === 'off' ? ' off' : ''}"><span class="mav" style="--c:${ac};--oc:${lum(ac) > .78 ? '#161616' : '#fff'}">${avatarHTML(r)}</span>
    <span class="pn"><b>${esc(r.name || 'Jogador')}</b><span class="psub">${r.ready && r.st !== 'off' ? '<span class="stc ready">pronto</span>' : r.st ? `<span class="stc ${r.st}">${ST_LB[r.st] || r.st}</span>` : ''}${r.id === myId() ? '<span class="youb">você</span>' : r.host ? '<span class="hostb">anfitrião</span>' : ''}</span></span>
    ${kick && !r.host && r.id !== myId() ? `<button class="kbtn press" data-kick="${r.id}" aria-label="Remover">${svg('<path d="M6 6l12 12M18 6 6 18"/>', 2.2)}</button>` : ''}
    <span class="score">${canEdit ? `<button class="sbtn press" data-sc="${r.id}" data-d="-1">−</button>` : ''}<b>${r.score || 0}</b>${canEdit ? `<button class="sbtn press" data-sc="${r.id}" data-d="1">+</button>` : ''}</span></div>`;
}
/* passos do cronômetro: 5 s até 1 min, 15 s até 3 min, depois 30 s */
function tStep(v, dir){ const st = (dir > 0 ? v : v - 1) < 60 ? 5 : (dir > 0 ? v : v - 1) < 180 ? 15 : 30; return Math.min(900, Math.max(5, Math.round((v + dir*st) / st) * st)); }
function stepTimer(dir){
  if (TM.run){
    const left = tmLeft(), nl = Math.max(1000, left + dir * (left > 60000 ? 15000 : 5000));
    TM.end = Date.now() + nl; TM.dur = Math.max(TM.dur, nl); TM.lastSec = -1;
    if (NET.role === 'host') netBroadcast({k:'timer', at: Date.now() + nl, ms: nl, dur: TM.dur});
    tickTimer();
  } else { S.g.timerDur = tStep(S.g.timerDur, dir); save(); }
  sfx('ui'); syncSheet();
}
const fsub = t => `<div class="f-sub">${t}</div>`;
/* controle da rodada: como revelar e nova rodada (fica no topo da janela Sala e em Jogo › Rodada) */
const RVLFX_TX = {own:'Cada quadro aparece com a transição que o jogador escolheu no Tema.', card:'Todos os quadros viram como uma carta, do mesmo jeito.'};
const RVL_TX = {count:'Contagem de 3 s para todos virarem o celular para a mesa; depois os quadros aparecem.', now:'Os quadros aparecem na hora, sem contagem.', host:'Os quadros aparecem cobertos. Quando todos estiverem com a tela virada, o anfitrião toca na própria tela e revela todos juntos.'};
const TEND_LB = {warn:'Só avisar', lock:'Travar', reveal:'Revelar'};
// Conexões: duas palavras (etiquetas) que se juntam numa ideia só
// Conexões: duas ideias que se cruzam; o que liga as duas é o miolo
const CON_I = '<circle cx="8.6" cy="12" r="6.1"/><circle cx="15.4" cy="12" r="6.1"/><path d="M12 7.05a6.1 6.1 0 0 1 0 9.9a6.1 6.1 0 0 1 0-9.9z" fill="currentColor" stroke="none"/>';
/* Rabisco Sem Fio: dois cadernos, um com rabisco e outro com linhas */
const RS_ICON = '<rect x="3" y="4" width="9" height="11" rx="1.6"/><rect x="12" y="9" width="9" height="11" rx="1.6"/><path d="M5.5 11c1-3 2-3 3-1s1.6 1.6 2-.5"/><path d="M14.5 14.5h4M14.5 17h2.5"/>';
const SS_ICON = '<rect x="6" y="3" width="12" height="18" rx="2.5" transform="rotate(-8 12 12)"/><path d="M9.5 9.5a2.6 2.6 0 1 1 3.6 2.4c-.7.3-1.1.9-1.1 1.6"/><path d="M12 16.6v.1"/>';
const MODES = [['stop','Adedonha / Stop','Letra sorteada, categorias votadas, STOP! e correção juntos.','<path d="M4 5h16v14H4z"/><path d="M8 9h8M8 13h5"/><path d="M15.5 15.5l2 2"/>', '2 ou mais jogadores'],
  ['fluxo','Segue o Fluxo','Responda o que a maioria vai responder. Use as cartas do jogo; o resto fica no celular.', FISH, '4 a 8 jogadores · roda com mais'],
  ['con','Conexões','Cinco dados de cores, dez pares de conceitos. Ache o que liga os dois; resposta igual à de alguém é match.',CON_I, '2 a 8 jogadores · melhor de 4 a 6'],
  ['rabisco','Rabisco Sem Fio','Desenhe a palavra, passe adiante, adivinhe o desenho do colega. Veja no que a palavra virou.',RS_ICON, '4 a 8 jogadores · roda com mais'],
  ['senha','Super Senha','Dê a dica sem dizer a palavra: Carta na Testa ou Rajada, em equipes ou todos com todos.', SS_ICON, '2 ou mais · melhor de 4 a 10']];

// quantos jogadores: só uma indicação para o anfitrião (nada é bloqueado)
const PPL_I = '<circle cx="9" cy="8" r="3.2"/><path d="M3 19c.6-3.2 3-5 6-5s5.4 1.8 6 5"/><path d="M15.5 5.2a3 3 0 0 1 0 5.6M17.5 14.3c1.8.7 3 2.3 3.4 4.7"/>';
const pplHTML = t => t ? `<em class="mppl">${svg(PPL_I, 2)}${t}</em>` : '';
const GTAG = {stop:'Uma letra, várias categorias, um STOP!', fluxo:'Pense como a maioria', con:'Ache o que liga dois conceitos', rabisco:'Desenhe, passe, adivinhe e ria', senha:'Dê a dica, a mesa adivinha'};
/* vitrine dos jogos: cada um com a sua cor e a sua arte; a lousa livre fica à parte, mais discreta */
/* arte do cartão "Só a lousa": um quadro com moldura de madeira, um rabisco de giz e o giz no canto */
const LOUSA_ART = `<svg class="lousa-art" viewBox="0 0 120 84" width="120" height="84"><rect x="6" y="6" width="108" height="66" rx="8" fill="#c8894a"/><rect x="11" y="11" width="98" height="56" rx="4" fill="#24493a"/>
  <path class="lz1" d="M22 44c6-14 12-14 14 0s8 12 12-2 9-12 12 4" fill="none" stroke="#f4f1e8" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity=".92"/>
  <path class="lz2" d="M76 24l3 7 7 1-5 5 1.5 7-6.5-3.5-6.5 3.5 1.5-7-5-5 7-1z" fill="none" stroke="#ffd27a" stroke-width="2.4" stroke-linejoin="round"/>
  <path class="lz3" d="M70 56h26" stroke="#9fd8ff" stroke-width="3" stroke-linecap="round" opacity=".85"/>
  <rect x="84" y="70" width="18" height="6" rx="2" fill="#f4f1e8" transform="rotate(-8 93 73)"/></svg>`;
function gamePickHTML(host, info){
  const cur = G ? G.mode : 'free';
  const card = ([k, l, dsc, ic, pp], i) => { const on = !info && cur === k, dis = info ? '' : host || on ? '' : 'disabled';
    return `<${info ? 'div' : 'button'} class="mcard gcard g-${k} ${info ? '' : 'press'} ${on ? 'on' : ''}" ${info ? '' : `data-mode="${k}"`} ${dis} style="--i:${i}">
      <span class="gc-tx"><span class="gc-ic">${svg(ic, 1.9)}</span><b>${l}</b><small>${GTAG[k]}</small>${pplHTML(pp)}</span>
      <span class="gc-art" aria-hidden="true">${loungeArt(k)}</span>${on ? '<i class="gc-now">em jogo</i>' : ''}</${info ? 'div' : 'button'}>`; };
  // a lousa é onde o app nasceu: cartão igual aos jogos, com arte própria (um quadro com giz)
  const freeOn = cur === 'free';
  const free = info ? '' : `<button class="mcard gcard g-free press ${freeOn ? 'on' : ''}" data-mode="free" ${host || freeOn ? '' : 'disabled'} style="--i:${MODES.length}">
      <span class="gc-tx"><span class="gc-ic">${svg('<path d="M4 20l1-4.5L16 4.5a2.1 2.1 0 0 1 3 3L8 18.5z"/>', 1.9)}</span><b>Só a lousa</b><small>Escreva ou desenhe; todos revelam juntos</small>${pplHTML('qualquer número de pessoas')}</span>
      <span class="gc-art" aria-hidden="true">${LOUSA_ART}</span>${freeOn ? '<i class="gc-now">agora</i>' : ''}</button>`;
  // sem "ani" aqui: a entrada só toca quando a folha abre (syncSheet com fade), não a cada atualização da sala
  return `<div class="gpick">${MODES.map(card).join('')}${free}</div>`;
}
/* ---------- Jogo › Rodada: tudo da rodada num lugar só, na ordem em que ela acontece ---------- */
let foldT = false;
const REV_LB = {together:'Pronto', timer:'Com tempo', each:'Cada um'}, RVL_LB = {count:'Contagem', now:'Direto', host:'Anfitrião vira'};
function rodadaSummary(){
  const inRoom = !!NET.role, guest = NET.role === 'guest', R = guest ? (NET.rules || {}) : S.g;
  const rm = inRoom ? revModeNow() : null, parts = [];
  if (inRoom) parts.push(REV_LB[rm]);
  if (!guest) parts.push('Tempo ' + fmtT(S.g.timerDur * 1000));
  const tE = (guest ? R.tEnd : S.g.tEnd) || 'reveal';
  parts.push('No fim: ' + (tE === 'reveal' && !inRoom ? 'mostrar' : (TEND_LB[tE] || 'Revelar').toLowerCase()));
  if (inRoom && rm !== 'each') parts.push(RVL_LB[rvlNow()]);
  return parts.join(' · ');
}
function rodadaHTML(){
  const inRoom = !!NET.role, guest = NET.role === 'guest', host = NET.role === 'host', R = NET.rules || {};
  const rm = inRoom ? revModeNow() : null, tog = inRoom && rm !== 'each';
  if (G && G.mode === 'stop') return `<div class="rsum">Adedonha · tempo da rodada ${fmtT(G.cfg.time * 1000)}</div>
    ${fsub('Na Adedonha, a duração fica nas Regras do modo e a rodada acaba com o STOP ou quando o tempo zera. Aqui ficam os avisos e o visual do tempo.')}
    ${host ? '<div class="nv-row" style="margin:8px 0 14px"><button class="nbtn press" data-g="modeopen">Voltar ao jogo</button></div>' : ''}
    ${guest ? '' : tLookHTML(host, true)}`;
  const te = S.g.tEnd || 'reveal', lw = S.g.lockW || 'all';
  const teDesc = {warn:'Toca o alarme e o jogo segue.', lock: lw === 'all' ? 'Ninguém mexe mais no quadro até a próxima rodada.' : 'A escrita trava; ainda dá para desenhar.', reveal: inRoom ? 'Os quadros de todos aparecem juntos.' : 'O quadro é mostrado na hora.'}[te];
  const sum = `<div class="rsum">${esc(rodadaSummary())}</div>`;
  if (guest) return `${sum}
    <div class="sec"><div class="sec-t">Como a rodada termina</div>${fsub(tog
      ? (rm === 'timer' ? 'Com tempo: o anfitrião inicia o tempo para todos; quando acabar, os quadros aparecem juntos. Terminou antes? Toque em Pronto.' : 'Quando terminar, toque em Pronto (ou dois toques no quadro). Todos mostram ao mesmo tempo.')
      : 'Cada um mostra quando quiser, como na mesa: dois toques no quadro ou Mostrar.')}</div>
    <div class="sec"><div class="sec-t">Tempo</div>${TM.run ? `<div class="bigtime">${fmtT(tmLeft())}</div>` : ''}
      ${fsub(`Quando acabar: ${TEND_LB[R.tEnd || 'reveal'].toLowerCase()}${R.tEnd === 'lock' ? (R.lockW === 'text' ? ' só a escrita' : ' escrita e desenho') : ''}. O anfitrião define e inicia o tempo.`)}</div>
    ${tog ? `<div class="sec"><div class="sec-t">Revelação</div>${fsub(RVL_TX[rvlNow()] + ' ' + RVLFX_TX[rvlFxNow()])}</div>` : `<div class="sec"><div class="sec-t">Revelação</div>
      <div class="f-row"><span class="f-lb">Capa antes de revelar</span>${tg('data-gtg="cover"', S.g.cover)}</div>${fsub('O seu quadro aparece coberto e vira como uma carta.')}</div>`}
    ${fsub('Quem decide as regras da rodada é o anfitrião.')}`;
  return `${sum}
    ${inRoom ? `<div class="sec"><div class="sec-t">Como a rodada termina</div>
      ${seg('revmode', [['together','Pronto'],['timer','Com tempo'],['each','Cada um']], rm)}
      ${fsub(rm === 'each' ? 'Sem Pronto e sem contagem: cada um vira a tela no seu tempo, quando a mesa combinar.' : rm === 'timer' ? 'O seu botão principal vira Iniciar tempo: o tempo começa para todos ao mesmo tempo e, quando acaba, os quadros aparecem juntos. Quem terminar antes toca em Pronto. Tocar no tempo do quadro pausa, ajusta ou cancela.' : 'Cada um toca em Pronto quando terminar; os quadros aparecem juntos.')}
      ${tog ? `<div class="f-row" style="margin-top:6px"><span class="f-lb">${rm === 'timer' ? 'Revelar antes se todos ficarem prontos' : 'Revelar sozinho quando todos estiverem prontos'}</span>${tg('data-gtg="autoAll"', S.g.autoAll !== false)}</div>
      <div class="f-row"><span class="f-lb">Permitir mudar de ideia depois do Pronto</span>${tg('data-gtg="undoReady"', S.g.undoReady !== false)}</div>` : ''}
      ${roundActs()}</div>` : ''}
    <div class="sec"><div class="sec-t">Tempo</div>
      <div class="tstep"><button class="sbtn press" data-g="tminus" aria-label="Menos">−</button><span class="tv" id="tVal">${TM.run ? fmtT(tmLeft()) : fmtT(S.g.timerDur * 1000)}</span><button class="sbtn press" data-g="tplus" aria-label="Mais">+</button></div>
      <div class="opt-grid" data-seg="dur">${DURS.map(d => `<button class="press" data-v="${d}" ${pressed(d === S.g.timerDur)}>${d < 60 ? d + ' s' : d % 60 ? fmtT(d*1000) : (d/60) + ' min'}</button>`).join('')}</div>
      <div class="nv-row" style="margin-top:12px">${TM.run || TM.paused ? '<button class="nbtn press" data-g="stopT">Parar</button>' : '<button class="nbtn pri press" data-g="startT">Iniciar</button>'}</div>
      ${host ? fsub('Vale para todos da sala, pelo mesmo relógio. Com o tempo correndo, − e + ajustam para todos.') : ''}
      <div class="f-stack" style="margin-top:12px"><span class="f-lb">Quando o tempo acabar</span>${seg('tend', [['warn','Só avisar'],['lock','Travar'],['reveal', inRoom ? 'Revelar todos' : 'Mostrar']], te)}</div>
      ${te === 'lock' ? `<div style="margin-top:8px">${seg('lockw', [['all','Escrita e desenho'],['text','Só a escrita']], lw)}</div>` : ''}
      ${fsub(teDesc)}</div>
    <div class="sec"><div class="sec-t">Revelação</div>
      ${tog ? `<div class="f-stack"><span class="f-lb">Na hora de revelar</span>${seg('rvl', [['count','Contagem'],['now','Direto'],['host','Anfitrião vira']], S.g.rvl || 'count')}</div>${fsub(RVL_TX[S.g.rvl || 'count'])}
        <div class="f-stack" style="margin-top:10px"><span class="f-lb">Efeito ao aparecer</span>${seg('rvlfx', [['own','Transição de cada um'],['card','Virar carta']], rvlFxNow())}</div>${fsub(RVLFX_TX[rvlFxNow()])}`
        : `<div class="f-row"><span class="f-lb">Capa antes de revelar</span>${tg('data-gtg="cover"', S.g.cover)}</div>${fsub('O quadro aparece coberto e vira como uma carta.')}`}
      <div class="f-row" style="margin-top:6px"><span class="f-lb">Limpar quadros na nova rodada</span>${tg('data-gtg="roundClear"', S.g.roundClear)}</div>
      ${inRoom ? `<div class="f-row"><span class="f-lb">Saguão de desenho para quem terminou</span>${tg('data-gtg="lobby"', S.g.lobby !== false)}</div>` : ''}</div>
    ${tLookHTML(host)}`;
}
function tLookHTML(host, open){
  return `<details class="fold sec" ${open || foldT ? 'open' : ''} data-fold="t"><summary><span class="sec-t">Avisos e visual do tempo</span>${svg('<path d="M6 9l6 6 6-6"/>', 2)}</summary>
      <div class="f-stack" style="margin-top:6px"><span class="f-lb">Aviso nos últimos segundos</span>${seg('tick', [['off','Nenhum'],['som','Som'],['vibra','Vibração'],['ambos','Os dois']], S.g.tick || 'som')}</div>
      <div class="f-stack"><span class="f-lb">Começa a avisar em</span>${seg('tickfrom', [['3','3 s'],['5','5 s'],['10','10 s'],['15','15 s']], String(S.g.tickFrom || 5))}</div>
      <div class="f-stack"><span class="f-lb">Som do aviso</span>${seg('tsnd', [['bip','Bipe'],['relogio','Relógio'],['tambor','Tambor'],['sino','Sino']], S.g.tSnd || 'bip')}</div>
      <div class="f-stack"><span class="f-lb">Som quando o tempo acaba</span>${seg('tendsnd', [['bipes','Bipes'],['buzina','Buzina'],['gongo','Gongo'],['apito','Apito'],['fanfarra','Fanfarra'],['nada','Nenhum']], S.g.tEndSnd || 'bipes')}</div>
      <div class="f-row"><span class="f-lb">Contorno do quadro</span>${tg('data-gtg="tRim"', S.g.tRim !== false)}</div>
      <div class="f-row"><span class="f-lb">Números grandes no fim</span>${tg('data-gtg="tBig"', S.g.tBig !== false)}</div>
      <div class="f-row"><span class="f-lb">Tempo embaixo do nome</span>${tg('data-gtg="tPill"', S.g.tPill !== false)}</div>
      <div class="f-row"><span class="f-lb">Pavio de bomba no topo</span>${tg('data-gtg="tFuse"', !!S.g.tFuse)}</div>
      <div class="f-row"><span class="f-lb">Bordas pulsando no fim</span>${tg('data-gtg="tEdge"', !!S.g.tEdge)}</div>
      ${fsub(host ? 'Som e visual valem para todos os celulares da sala.' : 'Valem para este celular.')}</details>`;
}
function roundActs(){
  if (NET.role !== 'host') return '';
  const rm = revModeNow();
  return `<div class="room-act">${rm !== 'each' && NET.phase === 'writing' ? '<button class="nbtn press" data-g="reveal">Revelar agora</button>' : ''}${rm === 'each' && G && G.mode === 'fluxo' ? '<button class="nbtn press" data-g="collect">Conferir respostas</button>' : ''}${!G ? '<button class="nbtn pri press" data-g="round">Nova rodada</button>' : ''}</div>`;
}
let zeroArm = 0;
function gameHTML(){
  const inRoom = !!NET.role, guest = NET.role === 'guest', host = NET.role === 'host';
  if (gtab === 'sala') return roomHTML();
  if (gtab === 'modos'){
    // fora da sala: mostra o que dá para jogar; criar ou entrar fica na aba Sala
    if (!inRoom) return `<div class="sec"><div class="note">Todos entram na mesma sala, cada um no seu celular. Quem cria a sala escolhe o jogo, ou fica só na lousa.</div>
      <div class="nv-row" style="margin-top:12px"><button class="nbtn pri press" data-g="gotab" data-tab2="sala">Criar ou entrar numa sala</button></div></div>
      <div class="sec"><div class="sec-t">Jogos</div>${gamePickHTML(false, true)}</div>`;
    return `<div class="sec"><div class="gp-h"><b>${host ? 'Escolha um jogo' : 'Jogos'}</b>${G ? `<span>em jogo: ${esc(MODE_NM[G.mode] || '')}</span>` : ''}</div>
      ${gamePickHTML(host, false)}
      ${guest ? fsub('Quem escolhe o modo é o anfitrião.') : ''}
      ${G ? `<div class="nv-row" style="margin-top:12px">${host ? `<button class="nbtn press" data-g="restart">Recomeçar partida</button>` : ''}<button class="nbtn pri press" data-g="modeopen">Voltar ao jogo</button></div>${host && G.phase !== 'setup' ? fsub('Recomeçar volta para a configuração deste jogo, com o placar zerado.') : ''}` : ''}</div>`;
  }
  if (gtab === 'rodada') return rodadaHTML();
  // placar
  if (G && G.mode === 'fluxo') return `<div class="sec"><div class="sec-t">Segue o Fluxo · rodada ${G.round}</div>${fishTable(null, NET.role === 'host')}
      <div class="pool"><span style="--p:${Math.max(0, G.left / G.cfg.pool * 100).toFixed(1)}%"></span></div>${fsub(`${G.left} de ${G.cfg.pool} peixes ainda no cardume. Vence quem tiver menos.${NET.role === 'host' ? ' − e + corrigem o placar de qualquer um, inclusive de quem saiu.' : ''}`)}
      ${NET.role === 'host' && G.hist && G.hist.length && G.phase === 'write' ? `<div class="nv-row" style="margin-top:12px"><button class="nbtn press" data-g="undoround">Reabrir a rodada ${G.hist[G.hist.length - 1].round}</button></div>` : ''}</div>`;
  // Adedonha em andamento: a classificação da partida vem primeiro; o placar da sala soma as partidas
  const playing = G && !['setup', 'end'].includes(G.phase);
  const zeroBtn = (k) => playing ? fsub('Termine o jogo para zerar o placar.') : `<div class="nv-row" style="margin-top:12px"><button class="nbtn press ${zeroArm > Date.now() ? 'warn' : ''}" data-g="${k}">${zeroArm > Date.now() ? 'Toque de novo para zerar' : 'Zerar placar'}</button></div>${zeroArm > Date.now() ? fsub('Todos os pontos voltam para 0.') : ''}`;
  const conTab = G && G.mode === 'con' && G.phase !== 'setup' ? (() => { const tot = id => (G.totals[id] || 0), ids = gAll().sort((a, b) => tot(b) - tot(a) || (G.stars[b] || 0) - (G.stars[a] || 0));
    return `<div class="sec"><div class="sec-t">Conexões · ${G.phase === 'end' ? 'fim de jogo' : `rodada ${G.round}`}</div><div class="plist">${ids.map((id, i) => `<div class="gsrow pvok ${id === myId() ? 'me' : ''}" data-pv="${id}"><span class="gsn">${i + 1}º</span>${avChip(id)}<span class="gsname">${esc(gName(id))}</span><b class="gspts">${tot(id)} pts${G.stars[id] ? ` ${ico('star')}${G.stars[id]}` : ''}</b></div>`).join('')}</div>${fsub(`Pontos somados ao fim de cada rodada. Desempate: mais matches ${ico('star')}.`)}</div>`; })() : '';
  const stopTab = G && G.mode === 'stop' && G.phase !== 'setup' ? (() => {
    // no resultado da rodada, os pontos dela já entram (como na tela de resultado)
    const live = {}; if (G.phase === 'summary'){ const r = stopScores(), adj = G.radj || {}; gAll().forEach(id => live[id] = (r.tot[id] || 0) + (adj[id] || 0)); }
    const tot = id => (G.totals[id] || 0) + (live[id] || 0), ids = gAll().sort((a, b) => tot(b) - tot(a));
    return `<div class="sec"><div class="sec-t">Adedonha · ${G.phase === 'end' ? 'fim de jogo' : `rodada ${G.round}`}</div><div class="plist">${ids.map((id, i) => `<div class="gsrow pvok ${id === myId() ? 'me' : ''}" data-pv="${id}"><span class="gsn">${i + 1}º</span>${avChip(id)}<span class="gsname">${esc(gName(id))}</span><b class="gspts">${tot(id)} pts</b></div>`).join('')}</div>${fsub(G.phase === 'summary' ? 'Já com os pontos desta rodada.' : 'Pontos somados ao fim de cada rodada.')}</div>`; })() : '';
  const rsTab = G && G.mode === 'rabisco' && G.phase !== 'setup' && G.cfg.score !== 'none' ? (() => { const tot = id => (G.totals[id] || 0), ids = gAll().filter(id => id in G.totals).sort((a, b) => tot(b) - tot(a));
    return `<div class="sec"><div class="sec-t">Rabisco Sem Fio · ${G.phase === 'end' ? 'fim de jogo' : `rodada ${G.round}`}</div><div class="plist">${ids.map((id, i) => `<div class="gsrow pvok ${id === myId() ? 'me' : ''}" data-pv="${id}"><span class="gsn">${i + 1}º</span>${avChip(id)}<span class="gsname">${esc(gName(id))}</span><b class="gspts">${tot(id)} pts</b></div>`).join('')}</div>${fsub('Pontos somados ao fim de cada caderno revelado.')}</div>`; })() : '';
  if (NET.role) return `${stopTab}${conTab}${rsTab}${ssTabHTML()}<div class="sec"><div class="sec-t">Placar da sala</div><div class="plist">${NET.roster.map(r => playerRow(r, host)).join('')}</div>
      ${fsub('Soma todas as partidas jogadas na sala.')}${host ? zeroBtn('zeroNet') : fsub('Só o anfitrião muda os pontos.')}</div>
      <div class="sec"><div class="f-row"><span class="f-lb">Exibir meus pontos no quadro</span>${tg('data-gtg="showScore"', S.g.showScore)}</div></div>`;
  return `<div class="sec"><div class="sec-t">Placar</div><div class="plist">${S.profiles.map(q => playerRow({id:q.id, name:q.name, icon:q.icon, accent:q.accent, score:q.score || 0}, true)).join('')}</div>
      ${zeroBtn('zero')}</div>
      <div class="sec"><div class="f-row"><span class="f-lb">Exibir pontos no quadro</span>${tg('data-gtg="showScore"', S.g.showScore)}</div></div>`;
}
/* ---------- janela Sala ---------- */
function ago(t){ const s = Math.round((Date.now() - t) / 1000); return s < 8 ? 'agora' : s < 60 ? `${s} s` : `${Math.floor(s/60)} min`; }
function feedHTML(){
  const f = NET.feed || [];
  if (!f.length) return `<div class="f-sub" style="margin:0">Nada por aqui ainda.</div>`;
  return f.slice(0, 14).map(e => `<div class="fd"><span class="fav" style="--c:${e.c};--oc:${lum(e.c) > .45 ? '#161616' : '#fff'}">${avatarHTML(e)}</span><span class="ft"><b>${esc(e.name)}</b> ${e.text}</span><span class="fw">${ago(e.t)}</span></div>`).join('');
}
function renderFeed(){ if (win !== 'room' || gtab !== 'sala') return; const el = sheetBody.querySelector('#feed'); if (el) el.innerHTML = feedHTML(); }
const BSTYLES = [['fala','Fala'],['pensamento','Pensamento'],['live','Live'],['quadrinho','Gibi'],['postit','Post-it'],['lateral','Lateral']];
function balloonsHTML(){
  const bs = S.g.balS || 'fala';
  return `<div class="sec"><div class="sec-t">Balões</div>${seg('balf', [['0','Desligados'],['1','Poucos'],['2','Normal'],['3','Muitos']], String(nz(S.g.balF, 2)))}
      ${fsub(['Nenhum aviso na tela.','Só quando alguém entra, sai ou fica pronto.','Avisos do que cada um está fazendo, de vez em quando.','Avisos a toda hora. Para quem gosta de fofoca.'][nz(S.g.balF, 2)])}
      <div class="bstyles">${BSTYLES.map(([k, l]) => `<button class="press" data-bs="${k}" ${pressed(k === bs)}>${l}</button>`).join('')}</div>
      <div class="nv-row" style="margin-top:10px"><button class="nbtn press" data-g="baltest">Testar</button></div></div>`;
}
function roomHTML(){
  if (!netOK) return `<div class="sec"><div class="note">Indisponível nesta versão. Abra o app pelo endereço do site para jogar em grupo.</div></div>`;
  if (!NET.role){
    const on = (S.g.netMode || 'online') === 'online';
    return `<div class="sec"><div class="sec-t">Você entra como</div><button class="idrow press" data-g="player">${(() => { const ac = /^#[0-9a-f]{6}$/i.test(P().accent || '') ? P().accent : '#ffad2a'; return `<span class="mav" style="--c:${ac};--oc:${lum(ac) > .78 ? '#161616' : '#fff'}">${avatarHTML(P())}</span>`; })()}<span class="idn"><b>${esc(P().name || 'Jogador')}</b><small>${/^Jogador \d+$/.test(P().name || '') ? 'Escolha seu nome, cor e ícone' : 'Mudar nome, cor e ícone'}</small></span><i class="chev">›</i></button></div>
      <div class="sec"><div class="room-btns" style="margin-top:0"><button class="rbtn press" data-g="create">${svg('<path d="M12 5v14M5 12h14"/>', 2.2)}<span>Criar sala</span></button>
      <button class="rbtn press" data-g="join">${svg('<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"/>', 2)}<span>Entrar na sala</span></button></div>
      ${fsub(on ? (onlineOK() ? 'Quem cria recebe um código de 4 números. Os outros entram com o código ou lendo o QR.' : 'Modo online indisponível aqui. Abra o app pelo endereço do site.') : 'Sem internet: todos no mesmo Wi-Fi ou no roteador do celular de quem cria. A entrada é pelo QR, nos dois sentidos.')}</div>
      <div class="sec"><div class="sec-t">Conexão</div>${seg('netmode', [['online','Com internet'],['offline','Sem internet']], on ? 'online' : 'offline')}</div>`;
  }
  const host = NET.role === 'host';
  const gal = NET.gallery || (NET.secret ? null : Object.entries(NET.live).filter(([id]) => id !== myId()).map(([id, d]) => Object.assign({id}, d)));
  return `<div class="sec">${host && NET.mode === 'online' ? `<div class="codebar"><div class="cbk"><span>Código da sala</span><b>${NET.code}</b></div><div class="cba"><button class="nbtn press" data-g="invite">${svg('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M19 8v6M22 11h-6"/>', 2)}Convidar</button><button class="nbtn press ${tvPeers().length ? 'on' : ''}" data-g="tv">${svg('<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>', 2)}${tvPeers().length ? `Telão ${ico('ok')}` : 'Telão'}</button></div></div>` : `<div class="sec-t">${host ? 'Sua sala' : 'Sala de ' + esc(NET.hostName)}</div>`}
      <div class="plist">${NET.roster.map(r => playerRow(r, false, host)).join('')}</div>
      <div class="nv-row" style="margin-top:12px">${host ? (NET.mode === 'online' ? '' : '<button class="nbtn press" data-g="invite">Convidar</button>') + '<button class="nbtn danger press" data-g="end">Encerrar sala</button>' : '<button class="nbtn quiet press" data-g="leave">Sair da sala</button>'}</div></div>
    <div class="sec"><div class="sec-t">Rodada</div><div class="rsum" style="margin:0 0 10px">${esc(rodadaSummary())}</div>
      ${roundActs()}
      <div class="nv-row" style="margin-top:8px">${host ? '<button class="nbtn press" data-g="gotab" data-tab2="modos">' + (G ? 'Trocar jogo' : 'Escolher um jogo') + '</button>' : ''}<button class="nbtn press" data-g="gotab" data-tab2="rodada">${host ? 'Opções da rodada' : 'Ver regras'}</button></div></div>
    <div class="sec"><div class="sec-t">Quadros dos outros</div>
      ${host ? seg('peek', [['0','Escondidos'],['1','Visíveis']], NET.secret ? '0' : '1') : ''}
      ${fsub(NET.secret ? (host ? 'Ninguém vê o quadro dos outros antes da revelação.' : 'O anfitrião deixou os quadros escondidos até a revelação.') : 'Todos podem espiar aqui, ao vivo, o que os outros estão fazendo.')}
      ${gal && gal.length ? `<div class="gal" style="margin-top:10px">${gal.map(g => `<button class="gitem" data-gal="${g.id}"><span class="gm" data-mini="${g.id}"></span><span class="gl"><span class="pi" style="color:${g.accent}">${g.icon && ICONS[g.icon] ? svg(ICONS[g.icon], 2) : '<i class="dot"></i>'}</span>${esc(g.name || 'Jogador')}</span></button>`).join('')}</div>` : ''}</div>
    <div class="sec"><div class="sec-t">${NET.gallery ? 'Respostas e atividade' : 'Atividade'}</div><div class="feed" id="feed">${feedHTML()}</div></div>`;
}
function galList(){ return NET.gallery || Object.entries(NET.live).map(([id, d]) => Object.assign({id}, d)); }
function afterGameRender(){
  if (win !== 'room' || gtab !== 'sala') return;
  const list = galList();
  sheetBody.querySelectorAll('[data-mini]').forEach(el => { const g = list.find(x => x.id === el.dataset.mini); if (g) renderMini(el, g); });
}
const syncRoom = () => { if (win === 'room') syncSheet(); };
/* prévias ao vivo chegam o tempo todo: atualiza só as miniaturas, sem redesenhar a janela */
let srT = 0;
function syncRoomSoon(){
  if (win !== 'room' || gtab !== 'sala' || srT) return;
  srT = setTimeout(() => {
    srT = 0; if (win !== 'room' || gtab !== 'sala') return;
    const list = NET.gallery || galList().filter(g => g.id !== myId()), have = [...sheetBody.querySelectorAll('[data-mini]')].map(e => e.dataset.mini);
    if (list.length !== have.length || list.some(g => !have.includes(g.id))) syncSheet(); else afterGameRender();
  }, 500);
}
/* ---------- Rabisco Sem Fio: desenhe, passe adiante, adivinhe ---------- */
const RS_DEF = {src:'cards', pick:'dice', rounds:3, dt:60, gt:0, score:'comp', bagN:4, swaps:2, own:true, revBy:'owner', maxp:8, wordAt:'last'};
const RS_WORDS = ('Zumbi,Pega-pega,Pizza,Foguete,Sereia,Vampiro,Churrasco,Sorvete,Balão,Castelo,Dinossauro,Robô,Piscina,Guarda-chuva,Violão,Bicicleta,Tubarão,Fantasma,Elefante,Girafa,Pirata,Palhaço,Astronauta,Bruxa,Dragão,Unicórnio,Árvore de Natal,Papai Noel,Boneco de neve,Moinho de vento,Farol,Ponte,Pirâmide,Torre Eiffel,Cristo Redentor,Pão de Açúcar,Carnaval,Samba,Feijoada,Brigadeiro,Coxinha,Pastel,Açaí,Churros,Hambúrguer,Cachorro-quente,Macarrão,Sushi,Taco,Bolo de aniversário,Pipoca,Algodão doce,Melancia,Banana,Abacaxi,Morango,Cenoura,Milho,Cogumelo,Girassol,Rosa,Cacto,Palmeira,Arco-íris,Relâmpago,Tornado,Vulcão,Cachoeira,Ilha deserta,Deserto,Iglu,Cabana,Barraca de camping,Fogueira,Lanterna,Mochila,Mapa do tesouro,Baú,Âncora,Submarino,Barco a vela,Jangada,Helicóptero,Balão de ar quente,Skate,Patins,Prancha de surfe,Esqui,Futebol,Basquete,Vôlei,Boliche,Xadrez,Dominó,Baralho,Quebra-cabeça,Pião,Pipa,Ioiô,Bambolê,Pula-corda,Escorregador,Gangorra,Balanço,Carrossel,Roda-gigante,Montanha-russa,Circo,Mágico,Cartola,Coelho,Pato,Galinha,Porco,Vaca,Cavalo,Ovelha,Cabra,Burro,Macaco,Gorila,Leão,Tigre,Urso,Panda,Canguru,Coala,Camelo,Zebra,Hipopótamo,Rinoceronte,Crocodilo,Cobra,Tartaruga,Sapo,Jacaré,Camaleão,Polvo,Caranguejo,Estrela-do-mar,Baleia,Golfinho,Pinguim,Coruja,Papagaio,Flamingo,Beija-flor,Águia,Morcego,Aranha,Borboleta,Abelha,Formiga,Joaninha,Minhoca,Caracol,Lagosta,Peixe-palhaço,Cavalo-marinho,Ornitorrinco,Preguiça,Tamanduá,Tatu,Onça,Capivara,Arara,Tucano,Boto,Saci,Curupira,Iara,Lobisomem,Mula sem cabeça,Chapeuzinho Vermelho,Cinderela,Branca de Neve,Rapunzel,Pinóquio,Peter Pan,Aladdin,Gênio da lâmpada,Tapete voador,Rei,Rainha,Princesa,Cavaleiro,Espada,Escudo,Arco e flecha,Capacete,Armadura,Coroa,Trono,Varinha mágica,Poção,Caldeirão,Vassoura,Corvo,Gato preto,Abóbora,Esqueleto,Caveira,Múmia,Casa mal-assombrada,Cemitério,Lápide,Teia de aranha,Morcego,Médico,Enfermeira,Dentista,Bombeiro,Policial,Padeiro,Cozinheiro,Garçom,Jardineiro,Pescador,Fazendeiro,Pedreiro,Carteiro,Professor,Cantor,Dançarino,Palhaço de circo,Detetive,Ladrão,Super-herói,Ninja,Cowboy,Sumô,Gladiador,Viking,Faraó,Índio,Esquimó,Camponês,Sol,Lua,Estrela cadente,Planeta,Saturno,Eclipse,Disco voador,Alienígena,Satélite,Telescópio,Constelação,Nuvem,Chuva,Neve,Furacão,Terremoto,Enchente,Incêndio,Raio,Vento,Geada,Orvalho,Escova de dentes,Pente,Espelho,Chuveiro,Banheira,Privada,Sabonete,Toalha,Chinelo,Meia furada,Cueca,Gravata,Óculos,Relógio,Anel,Colar,Chapéu,Boné,Bota,Salto alto,Mala,Carteira,Chave,Cadeado,Porta,Janela,Escada,Elevador,Telhado,Chaminé,Lareira,Sofá,Cama,Berço,Travesseiro,Cobertor,Despertador,Abajur,Ventilador,Geladeira,Fogão,Micro-ondas,Liquidificador,Torradeira,Panela de pressão,Frigideira,Colher,Garfo,Faca,Prato,Copo,Garrafa,Xícara,Bule,Rolo de macarrão,Ralador,Abridor de latas,Saca-rolhas,Vassoura de palha,Balde,Mangueira,Regador,Pá,Enxada,Carrinho de mão,Martelo,Serra,Chave de fenda,Alicate,Furadeira,Escada de pedreiro,Trator,Caminhão,Ônibus,Trem,Metrô,Avião,Navio,Motocicleta,Táxi,Carro de bombeiro,Ambulância,Carroça,Trenó,Patinete,Triciclo,Semáforo,Placa de pare,Pedágio,Posto de gasolina,Estacionamento,Aeroporto,Rodoviária,Hospital,Escola,Biblioteca,Museu,Cinema,Teatro,Estádio,Academia,Supermercado,Feira,Padaria,Açougue,Farmácia,Banco,Igreja,Cadeia,Zoológico,Aquário,Parque de diversões,Praia,Guarda-sol,Cadeira de praia,Boia,Castelo de areia,Mergulho,Pescaria,Piquenique,Churrasqueira,Rede de dormir,Violino,Piano,Bateria,Guitarra,Tambor,Flauta,Trombeta,Sanfona,Pandeiro,Microfone,Fone de ouvido,Televisão,Controle remoto,Videogame,Computador,Celular,Selfie,Foto,Câmera,Filme,Pipoca de cinema,Palco,Ingresso,Festa de aniversário,Casamento,Formatura,Natal,Ano-Novo,Páscoa,Festa junina,Fogos de artifício,Bandeirinha,Pescaria de prenda,Quadrilha,Fantasia,Máscara,Confete,Serpentina,Piñata,Presente,Cartão,Beijo,Abraço,Coração partido,Aperto de mão,Cócegas,Bocejo,Espirro,Soluço,Ronco,Pesadelo,Sonho,Mergulhar,Escalar,Pular corda,Dançar,Cozinhar,Pescar,Voar,Nadar,Surfar,Esquiar,Correr,Dormir,Chorar,Rir,Cantar,Escovar os dentes,Tomar banho,Lavar louça,Varrer,Regar plantas,Passear com o cachorro,Soltar pipa,Jogar bola,Fazer careta,Tirar foto').split(',').map(s => s.trim()).filter((s, i, a) => s && a.indexOf(s) === i);
/* desenhos ficam fora de G (G é espalhado inteiro a cada mudança): chave "rodada.caderno.página" */
const RSD = {};
const RS_NBC = [['vermelho','#e5484d'],['laranja','#f08a24'],['amarelo','#e7b416'],['verde','#2fa84f'],['azul','#2f7de1'],['roxo','#8b5cf6'],['rosa','#e5539b'],['turquesa','#12a594'],['marrom','#9a6b43'],['cinza','#7d8590'],['lima','#8ab81f'],['ciano','#2aa7d8']];
const rsNbC = i => RS_NBC[((i % RS_NBC.length) + RS_NBC.length) % RS_NBC.length][1];
const rsNbName = i => `${RS_NBC[((i % RS_NBC.length) + RS_NBC.length) % RS_NBC.length][0]}${i >= RS_NBC.length ? ' ' + (Math.floor(i / RS_NBC.length) + 1) : ''}`;
const rsNbTag = i => `<span class="rsnb" style="--nb:${rsNbC(i)}"><i></i>Caderno ${rsNbName(i)}</span>`;
const RS_COLS = ['#1b1b1f', '#e5484d', '#2f7de1', '#2fa84f', '#f5a524'], RS_OKC = new Set([...RS_COLS, '#ffffff']);
const rsBot = id => String(id).startsWith('bot-');
const rsShuf = a => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const rsKey = (nb, p) => `${G.round}.${nb}.${p}`;
/* quantas páginas tem cada caderno: com número par o dono desenha a própria palavra; com ímpar o caderno vai direto
   para o vizinho (uma página a menos), para que a última seja sempre um palpite */
function rsPages(n, maxp){ const full = n % 2 ? n - 1 : n; let S = Math.min(full, maxp || (G && G.cfg && G.cfg.maxp) || 8); if (S % 2) S--; return Math.max(2, S); }
const rsNbOf = (id, s) => { const i = G.order.indexOf(id), N = G.order.length; return i < 0 ? -1 : (((i - (s - 1) - G.shift) % N) + N) % N; };
const rsSame = (a, b) => !!a && !!b && (sameT(a, b) || nearT(a, b));
const rsMine = () => G && G.order && G.order.includes(myId());
function rsDeck(n){
  let pool = RS_WORDS.filter(w => !(G.usedW || []).includes(w));
  if (pool.length < n){ G.usedW = []; pool = RS_WORDS.slice(); }
  const out = rsShuf(pool).slice(0, n); G.usedW = (G.usedW || []).concat(out); return out;
}
/* saco preto: as palavras de todos, sem repetir; ninguém recebe a sua (se der) nem uma que já foi descartada */
function rsBagBuild(){
  const seen = new Set(), pool = [];
  for (const id of Object.keys(G.bag || {})) for (const w of G.bag[id]){ const k = coreT(w); if (!k || seen.has(k)) continue; seen.add(k); pool.push({w, by: id}); }
  G.pool = rsShuf(pool); G.burn = [];
}
function rsBagDraw(id){
  let i = !G.pool.length ? -1 : G.cfg.own ? G.pool.findIndex(x => x.by !== id) : 0;
  if (i < 0 && G.pool.length) i = 0;
  if (i < 0 && G.burn.length){ G.pool = rsShuf(G.burn.map(w => ({w, by:''}))); G.burn = []; return rsBagDraw(id); }
  if (i < 0) return rsDeck(1)[0];
  return G.pool.splice(i, 1)[0].w;
}
function rsDealFor(id, d){
  const src = G.cfg.src;
  if (src === 'bag'){ if (d.w) G.burn.push(d.w); d.w = rsBagDraw(id); d.opts = null; d.idx = -1; }
  else if (src === 'cards'){   // cartas do jogo de tabuleiro: o app só rola o dado, a pessoa digita a palavra da carta
    let n = 0; if (G.cfg.pick === 'dice') do { n = 1 + Math.floor(Math.random() * 6); } while (n === d.n && d.roll);
    d.n = n; d.w = ''; d.opts = null; d.idx = -1; d.ok = false;
  }
  else { d.opts = rsDeck(6); d.idx = G.cfg.pick === 'dice' ? Math.floor(Math.random() * 6) : -1; d.w = d.idx >= 0 ? d.opts[d.idx] : null; }
  d.roll = (d.roll || 0) + 1;
}
function rsStartRound(){
  const ids = gPlayers().map(r => r.id);
  if (ids.length < 2) return false;
  G.base = Object.assign({}, G.totals); G.round++; G.order = rsShuf(ids); G.shift = ids.length % 2; G.S = rsPages(ids.length);
  G.deal = {}; G.nb = []; G.step = 0; G.ri = 0; G.rp = 1; G.done = {}; G.phase = 'deal'; G.rgain = null;
  G.order.forEach(id => { const d = {used:0, ok:false}; rsDealFor(id, d); G.deal[id] = d; G.totals[id] = G.totals[id] || 0; });
  if (TM.run || TM.paused) stopTimer();
  return true;
}
function rsBegin(){
  G.order.forEach(id => { const d = G.deal[id]; if (!d.w){ d.opts = d.opts || rsDeck(6); d.w = d.opts[0]; } });
  G.nb = G.order.map(id => ({o: id, w: G.deal[id].w, pg:[]}));
  rsStep(1);
}
function rsStep(s){
  G.step = s; G.done = {}; G.phase = 'step';
  const t = s % 2 ? G.cfg.dt : G.cfg.gt;
  G.tEnd = t ? Date.now() + t * 1000 : 0; G.tDur = t * 1000; MV.rsTk = G.round + '.' + s;
  if (t) startTimer(t * 1000); else if (TM.run || TM.paused) stopTimer();
}
/* o cronômetro da página vem da hora de fim guardada na partida: depois de uma queda (tela apagada, página recarregada, troca de app)
   cada aparelho refaz a conta em vez de recomeçar o tempo; se o prazo passou enquanto o anfitrião estava fora, a página fecha */
function rsTimerSync(){
  if (!G || G.mode !== 'rabisco' || G.phase !== 'step' || !G.tEnd) return;
  const key = G.round + '.' + G.step;
  if (TM.run || TM.paused){ MV.rsTk = key; return; }
  if (MV.rsTk === key) return;
  MV.rsTk = key;
  const ms = G.tEnd - hostNow();
  if (ms > 800) startTimer(ms, true, G.tDur);
  else if (NET.role === 'host') setTimeout(rsTimeUp, 300);
}
/* fecha a página: quem não entregou fica em branco (nada trava a mesa) */
function rsAdvance(){
  const s = G.step;
  G.order.forEach(id => { if (G.done[id]) return; const nb = rsNbOf(id, s); if (nb < 0) return;
    G.nb[nb].pg[s - 1] = {by: id, k: s % 2 ? 'd' : 'g', t:'', skip: 1}; G.skips = G.skips || {}; G.skips[id] = (G.skips[id] || 0) + 1; });
  if (s < G.S) rsStep(s + 1);
  else { G.phase = 'reveal'; G.ri = -1; G.rp = 0; G.rdone = []; G.lastO = ''; if (TM.run || TM.paused) stopTimer(); }
  setTimeout(rsWatch, 0);
}
/* pontos de um caderno. Competitiva: palpite igual à palavra ou ao palpite anterior; desenho que levou ao palpite certo;
   dono se o último palpite acertou. Amistosa: os favoritos do dono + o último palpite. */
function rsScore(nb){
  const S = G.S, W = nb.w, cf = G.cfg.score, jd = nb.jd || {}, fav = nb.fav || {}, r = {pts:{}, ok:{}, why:{}, man:{}, det:[], fin:false};
  const add = (id, n) => { if (id && n) r.pts[id] = (r.pts[id] || 0) + n; };
  const lastT = nb.pg[S - 1] ? nb.pg[S - 1].t : '', own = gName(nb.o);
  const fin = rsSame(lastT, W);
  r.fin = 'o' in jd ? !!jd.o : fin; r.man.o = 'o' in jd;
  r.why.o = r.man.o ? 'ajustado na conferência' : r.fin ? 'o último palpite voltou igual à palavra' : lastT ? 'o último palpite não bateu com a palavra' : 'não houve palpite final';
  nb.pg.forEach((x, p) => { if (!x) return;
    let v = false, why = '';
    if (cf === 'comp'){
      if (x.k === 'g'){ const pv = p >= 2 && nb.pg[p - 2] ? nb.pg[p - 2].t : W, a = rsSame(x.t, W), b = rsSame(x.t, pv); v = a || b;
        why = !x.t ? 'ficou em branco' : a ? 'igual à palavra secreta' : b ? 'igual ao palpite anterior' : 'não bateu com a palavra nem com o palpite anterior'; }
      else { const nx = nb.pg[p + 1]; v = !!nx && rsSame(nx.t, W); why = x.skip ? 'ficou em branco' : v ? 'o palpite seguinte acertou a palavra' : 'o palpite seguinte não chegou na palavra'; }
    } else if (cf === 'friend'){ v = fav[x.k] === p; why = v ? 'favorito do dono do caderno' : ''; }
    r.man[p] = p in jd; if (p in jd){ v = !!jd[p]; why = 'ajustado na conferência'; }
    r.ok[p] = v; r.why[p] = why; if (cf !== 'none') add(x.by, v ? 1 : 0);
    r.det.push({id: x.by, it:{q: x.k === 'd' ? 'Desenho' : 'Palpite', a: x.k === 'g' ? x.t : `caderno de ${own}`, k: v ? 'ok' : 'x', p: v ? 1 : 0, n: x.k === 'd' ? (v ? 'levou ao palpite certo' : '') : (v ? 'acertou o caminho' : '')}});
  });
  if (cf !== 'none') add(nb.o, r.fin ? 1 : 0);
  r.det.push({id: nb.o, it:{q:'Sua palavra', a: `${W} → ${lastT || 'sem palpite'}`, k: r.fin ? 'ok' : 'x', p: r.fin ? 1 : 0, n: r.fin ? 'voltou certa' : 'se perdeu no caminho'}});
  return r;
}
function rsCalc(){
  const t = Object.assign({}, G.base || {});
  (G.nb || []).forEach(nb => { if (nb.fin) for (const id in nb.pts) t[id] = (t[id] || 0) + nb.pts[id]; });
  (G.order || []).forEach(id => { t[id] = t[id] || 0; }); G.totals = t;
}
function rsFinish(){
  const nb = G.nb[G.ri], sc = rsScore(nb);
  nb.fin = 1; nb.pts = sc.pts;
  const e = plogRound(G.round, `Rodada ${G.round}`); sc.det.forEach(x => plogAdd(e, x.id, x.it));
  (G.fh || (G.fh = [])).push({r: G.round, o: nb.o, w: nb.w, f: nb.pg[G.S - 1] ? nb.pg[G.S - 1].t : '', ok: sc.fin,
    d: Object.fromEntries(Object.entries(sc.ok).filter(([p, v]) => v && nb.pg[p] && nb.pg[p].k === 'd').map(([p]) => [nb.pg[p].by, 1])),
    g: Object.fromEntries(Object.entries(sc.ok).filter(([p, v]) => v && nb.pg[p] && nb.pg[p].k === 'g').map(([p]) => [nb.pg[p].by, 1]))});
  rsCalc();
  (G.rdone || (G.rdone = [])).push(G.ri); G.lastO = nb.o; G.ri = -1; G.rp = 0;
  const left = G.nb.map((_, i) => i).filter(i => !G.rdone.includes(i));
  if (!left.length){ G.rgain = {}; G.nb.forEach(n => { for (const id in n.pts) G.rgain[id] = (G.rgain[id] || 0) + n.pts[id]; }); G.phase = 'recap'; }
  else if (left.length === 1) G.ri = left[0];   // sobrou um só: não precisa escolher
}
/* quem escolhe o próximo caderno a revelar: o dono do caderno anterior (se estiver na mesa) ou o anfitrião */
function rsChooser(){ const lo = G.lastO; return G.cfg.revBy === 'owner' && lo && !rsBot(lo) && gOnline(lo) ? lo : hostId(); }
/* ordem dos cartões de um caderno: as páginas e a palavra secreta (no fim, para dar suspense, ou no começo) */
function rsSeq(){ const L = []; for (let p = 0; p < G.S; p++) L.push(p); return G.cfg.wordAt === 'first' ? ['w'].concat(L) : L.concat(['w']); }
function rsSendAll(to){
  if (NET.role !== 'host') return;
  const m = {k:'rsdall', all: RSD};
  for (const pe of NET.peers.values()) if (pe.open && (!to || (pe.card && pe.card.id === to))) pe.send(m);
}
let rsBusy = false;
function rsWatch(){
  if (NET.role !== 'host' || !G || G.mode !== 'rabisco' || rsBusy) return;
  rsBusy = true;
  try{
    const on = (G.order || []).filter(gOnline);
    if (G.phase === 'step'){ if (!on.length || on.every(id => G.done[id])) rsAdvance(), gPush(); }
    else if (G.phase === 'deal'){ if (on.length && on.every(id => G.deal[id] && G.deal[id].ok && G.deal[id].w)){ rsBegin(); gPush(); } }
    else if (G.phase === 'bag'){ const ids = gPlayers().map(r => r.id); if (ids.length && ids.every(id => G.bagOk[id])){ rsBagBuild(); rsStartRound(); gPush(); } }
  } finally { rsBusy = false; }
}
function rsAct(from, a, host){
  const c = G.cfg, n = gPlayers().length;
  if (a.t === 'rsNeed'){ rsSendAll(from); return; }
  if (a.t === 'rsPut'){ let n = 0; for (const k in (a.all || {})) if (!RSD[k]){ const d = rsClean(a.all[k]); if (d){ RSD[k] = d; n++; } } if (n){ rsSendAll(); saveHostSess(); renderMode(); } return; }
  if (a.t === 'cfg' && host && G.phase === 'setup'){
    const k = a.k; if (!(k in RS_DEF)) return;
    const ok = {src: v => ['cards', 'bag', 'app'].includes(v), wordAt: v => v === 'last' || v === 'first', pick: v => v === 'dice' || v === 'choose', score: v => ['comp', 'friend', 'none'].includes(v), revBy: v => v === 'owner' || v === 'host', own: v => typeof v === 'boolean'}[k];
    const rg = {rounds:[1, 8], dt:[0, 180], gt:[0, 120], bagN:[1, 10], swaps:[0, 5], maxp:[2, 12]}[k];
    if (ok && !ok(a.v)) return; if (rg) a.v = Math.max(rg[0], Math.min(rg[1], +a.v | 0));
    c[k] = a.v;
  }
  else if (a.t === 'start' && host && G.phase === 'setup'){
    if (n < 2){ toast('Chame mais alguém: o Rabisco Sem Fio precisa de pelo menos 2 jogadores'); return; }
    saveModeRules(); G.totals = {}; G.base = {}; G.round = 0; G.plog = []; G.fh = []; G.skips = {}; G.usedW = []; G.nb = []; G.order = [];
    Object.keys(RSD).forEach(k => delete RSD[k]);
    if (c.src === 'bag'){ G.bag = {}; G.bagOk = {}; G.phase = 'bag'; } else rsStartRound();
  }
  else if (a.t === 'bagAdd' && G.phase === 'bag'){
    const w = String(a.w || '').replace(/\s+/g, ' ').trim().slice(0, 40), l = (G.bag[from] || (G.bag[from] = []));
    if (!w || l.length >= c.bagN || l.some(x => coreT(x) === coreT(w))) return;
    l.push(w);
  }
  else if (a.t === 'bagDel' && G.phase === 'bag'){ const l = G.bag[from] || []; l.splice(+a.i, 1); if (l.length < c.bagN) delete G.bagOk[from]; }
  else if (a.t === 'bagOk' && G.phase === 'bag'){ if (G.bagOk[from]) delete G.bagOk[from]; else if ((G.bag[from] || []).length >= c.bagN) G.bagOk[from] = 1; }
  else if (a.t === 'bagGo' && host && G.phase === 'bag'){ rsBagBuild(); if (!rsStartRound()) return; }
  else if (a.t === 'swap' && G.phase === 'deal'){
    const d = G.deal[from]; if (!d || d.ok || d.used >= c.swaps) return;
    d.used++; rsDealFor(from, d);
  }
  else if (a.t === 'pickw' && G.phase === 'deal'){ const d = G.deal[from]; if (!d || d.ok || !d.opts || !d.opts[+a.i]) return; d.idx = +a.i; d.w = d.opts[+a.i]; }
  else if (a.t === 'dealOk' && G.phase === 'deal'){
    const d = G.deal[from]; if (!d) return;
    if (c.src === 'cards' && !d.ok){ const w = String(a.w || '').replace(/\s+/g, ' ').trim().slice(0, 40); if (!w) return; d.w = w; }
    if (!d.w) return; d.ok = !d.ok; }
  else if (a.t === 'dealGo' && host && G.phase === 'deal'){ rsBegin(); }
  else if (a.t === 'rsDraw' && G.phase === 'step' && G.step % 2 === 1 && rsNbOf(from, G.step) >= 0 && !G.done[from]){
    const d = rsClean(a.d); if (!d) return;
    const nb = rsNbOf(from, G.step), key = rsKey(nb, G.step);
    RSD[key] = d; G.nb[nb].pg[G.step - 1] = {by: from, k:'d', t:''}; G.done[from] = 1;
    netBroadcast({k:'rsd', key, d});
  }
  else if (a.t === 'rsGuess' && G.phase === 'step' && G.step % 2 === 0 && rsNbOf(from, G.step) >= 0 && !G.done[from]){
    const nb = rsNbOf(from, G.step), t = String(a.x || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    G.nb[nb].pg[G.step - 1] = {by: from, k:'g', t, skip: t ? 0 : 1}; G.done[from] = 1;
  }
  else if (a.t === 'rsRedo' && G.phase === 'step' && G.done[from]){
    const nb = rsNbOf(from, G.step); if (nb < 0) return;
    G.nb[nb].pg[G.step - 1] = null; delete G.done[from]; delete RSD[rsKey(nb, G.step)];
  }
  else if (a.t === 'rsSkip' && host && G.phase === 'step'){ rsAdvance(); }
  else if (G.phase === 'reveal'){
    const cur = G.ri >= 0 ? G.nb[G.ri] : null, ctl = host || (cur && c.revBy === 'owner' && from === cur.o), T = G.S + 1;
    if (a.t === 'rsPick'){
      if (G.ri !== -1 || !(host || from === rsChooser())) return;
      const i = +a.i; if (!G.nb[i] || (G.rdone || []).includes(i)) return; G.ri = i; G.rp = 0;
    }
    else if (!cur || !ctl) return;
    else if (a.t === 'rsNext'){ if (G.rp <= T) G.rp++; else rsFinish(); }
    else if (a.t === 'rsBack'){ if (G.rp > 0) G.rp--; else return; }
    else if (a.t === 'rsJudge' && G.rp > T && (a.p === 'o' || cur.pg[+a.p])){ const p = a.p === 'o' ? 'o' : +a.p, jd = (cur.jd || (cur.jd = {})); const sc = rsScore(cur), now = p === 'o' ? sc.fin : sc.ok[p]; jd[p] = !now; }
    else if (a.t === 'rsFav' && G.rp > T && cur.pg[+a.p]){ const k = cur.pg[+a.p].k, f = (cur.fav || (cur.fav = {})); if (f[k] === +a.p) delete f[k]; else f[k] = +a.p; }
    else return;
  }
  else if (a.t === 'rsRound' && host && G.phase === 'recap'){
    if (G.round >= c.rounds){ G.phase = 'end'; G.v0 = Date.now(); } else if (!rsStartRound()) return;
  }
  else if (a.t === 'again' && host && (G.phase === 'end' || G.phase === 'recap')){ G.phase = 'setup'; G.round = 0; G.totals = {}; G.base = {}; G.nb = []; G.order = []; G.plog = []; G.fh = []; Object.keys(RSD).forEach(k => delete RSD[k]); if (TM.run || TM.paused) stopTimer(); }
  else return;
  gPush();
  rsWatch();
}
/* ---- desenho: a própria lousa (todas as ferramentas, cores e pincéis dela) ---- */
const RS = {bk:'', stash:null};
function rsDrawing(){ return !!(G && G.mode === 'rabisco' && G.phase === 'step' && G.step % 2 === 1 && rsMine() && !G.done[myId()]); }
/* o desenho enviado é uma foto da lousa só com os traços (mesmo formato das miniaturas da galeria) */
function rsPack(){
  const o = snapOf(P()); o.text = ''; delete o.name; delete o.icon; delete o.accent;
  o.strokes = (o.strokes || []).map(st => Object.assign({}, st, st.p ? {p: st.p.map(q => q.map(n => +(+n).toFixed(1)))} : {}));
  return o;
}
function rsClean(d){
  if (!d || !Array.isArray(d.strokes) || d.strokes.length > 600) return null;
  const strokes = d.strokes.filter(st => st && typeof st.t === 'string' && Array.isArray(st.p)).slice(0, 600);
  const o = Object.assign({}, d, {strokes, text: ''});
  if (o.ref && !(o.ref.w > 0 && o.ref.h > 0)) o.ref = null;
  try{ if (JSON.stringify(o).length > 260000) return null; }catch(_){ return null; }
  return o;
}
/* a lousa vira a folha de desenho: limpa na primeira vez do passo, guarda o que o jogador tinha e devolve depois */
function rsBoardSync(){
  const on = rsDrawing();
  document.body.classList.toggle('rsdraw', on);
  if (on){
    const k = G.round + '.' + G.step, p = P();
    // página recarregada no meio do desenho: a lousa guardada é a do passo em andamento, não se limpa de novo
    if (!RS.bk){ try{ const sv = JSON.parse(localStorage.getItem('lousa.rsbk') || 'null'); if (sv && sv.k === k && sv.code === (NET.code || '')){ RS.bk = k; if (!RS.stash) RS.stash = sv.stash; } }catch(_){} }
    if (RS.bk !== k){
      RS.bk = k; if (!RS.stash) RS.stash = {text: p.text, strokes: p.strokes, ref: p.ref};
      try{ localStorage.setItem('lousa.rsbk', JSON.stringify({k, code: NET.code || '', stash: RS.stash})); }catch(_){}
      p.text = ''; p.strokes = []; p.ref = null; hist[p.id] = {u:[], r:[]}; txt.textContent = '';
      if (mode !== 'draw') setMode('draw'); else render();
      updateTools();
    } else if (mode !== 'draw') setMode('draw');
    rsBanner();
  } else {
    const b = document.getElementById('rsBanner'); if (b) b.remove();
    if (RS.stash && (!G || G.mode !== 'rabisco' || ['setup', 'recap', 'end'].includes(G.phase))){
      const p = P(), st = RS.stash; RS.stash = null; RS.bk = ''; try{ localStorage.removeItem('lousa.rsbk'); }catch(_){}
      p.text = st.text; p.strokes = st.strokes; p.ref = st.ref; hist[p.id] = {u:[], r:[]}; txt.textContent = p.text || ''; render(); updateTools(); save();
    }
  }
}
drawCv.addEventListener('pointerdown', () => { if (document.body.classList.contains('rsdraw')) document.body.classList.add('rsink'); });
['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => drawCv.addEventListener(ev, () => document.body.classList.remove('rsink')));
function rsBanner(){
  const nb = G.nb[rsNbOf(myId(), G.step)], prev = G.step > 1 && nb ? nb.pg[G.step - 2] : null, w = G.step === 1 ? nb.w : (prev && prev.t) || '';
  const on = G.order.filter(gOnline), d = on.filter(id => G.done[id]).length;
  let el = document.getElementById('rsBanner'); if (!el){ el = document.createElement('div'); el.id = 'rsBanner'; board.appendChild(el); }
  const ni = rsNbOf(myId(), G.step); el.style.setProperty('--nb', rsNbC(ni));
  const h = `<small>${G.step === 1 ? (G.shift ? 'Desenhe esta palavra' : 'Desenhe a sua palavra') : 'Desenhe este palpite'} · página ${G.step} de ${G.S}</small><b>${w ? esc(w) : 'Desenhe o que quiser'}</b><span>caderno ${rsNbName(ni)} · ${d} de ${on.length} ${d === 1 ? 'pronto' : 'prontos'}</span>`;
  if (el.innerHTML !== h) el.innerHTML = h;
}
/* um desenho recebido vira miniatura (a mesma peça das galerias da lousa) */
function rsMini(key, cls){
  const d = RSD[key], ar = d && d.ref ? (d.ref.w / d.ref.h).toFixed(3) : .75;
  return `<div class="rsmini ${cls || ''}" data-rsmini="${key}" data-keep style="--ar:${ar}">${d ? '' : '<span class="rsload">carregando o desenho…</span>'}</div>`;
}
function rsHydrate(root){
  root.querySelectorAll('[data-rsmini]').forEach(el => { const d = RSD[el.dataset.rsmini];
    if (!d){ if (el._s){ el._s = null; el.innerHTML = '<span class="rsload">carregando o desenho…</span>'; } return; }
    if ((el._s !== d || !el.firstChild || el.firstChild.classList.contains('rsload')) && el.clientWidth){ el._s = d; try{ renderMini(el, d); }catch(_){} } });
}
/* entrega do jogador (ou, no fim do tempo, do que já estava feito) */
function rsSubmit(auto){
  if (!G || G.mode !== 'rabisco' || G.phase !== 'step' || !rsMine() || G.done[myId()]) return;
  let a;
  if (G.step % 2){ const d = rsPack(); if (auto && !(d.strokes || []).length) return; a = {t:'rsDraw', d}; }
  else { const i = document.getElementById('rsGuess'), v = i ? i.value.trim() : '';
    if (!v && !auto){ toast('Escreva um palpite, mesmo que pareça bobo'); return; }
    MV.rsGuessTxt = {k: G.round + '.' + G.step, v}; rsSaveGuess(); a = {t:'rsGuess', x: v}; }
  // convidado: guarda a entrega até o anfitrião confirmar (a conexão pode cair no meio do caminho)
  if (NET.role === 'guest') MV.rsPend = {r: G.round, s: G.step, a, n: 0};
  act(a);
}
/* a entrega some do "pendente" quando o anfitrião confirma; se não confirmou, reenvia (o anfitrião ignora repetidas) */
setInterval(() => {
  const p = MV.rsPend; if (!p) return;
  if (!G || G.mode !== 'rabisco' || G.phase !== 'step' || G.round !== p.r || G.step !== p.s || G.done[myId()] || p.n >= 8 || NET.role !== 'guest'){ MV.rsPend = null; return; }
  if (NET.host && NET.host.open === false) return;
  p.n++; act(p.a);
}, 3000);
/* o palpite que está sendo escrito sobrevive a recarregar a página */
function rsSaveGuess(){ try{ if (MV.rsGuessTxt && MV.rsGuessTxt.v) localStorage.setItem('lousa.rsg', JSON.stringify(Object.assign({code: NET.code || '', t: Date.now()}, MV.rsGuessTxt))); else localStorage.removeItem('lousa.rsg'); }catch(_){} }
try{ const g = JSON.parse(localStorage.getItem('lousa.rsg') || 'null'); if (g && Date.now() - g.t < 30 * 60e3) MV.rsGuessTxt = {k: g.k, v: g.v, code: g.code}; }catch(_){}
modeEl.addEventListener('input', e => { if (e.target.id === 'rsGuess' && G && G.mode === 'rabisco'){ MV.rsGuessTxt = {k: G.round + '.' + G.step, v: e.target.value}; rsSaveGuess(); } });
function rsTimeUp(){
  if (!G || G.mode !== 'rabisco' || G.phase !== 'step') return;
  const st = G.step, r = G.round;   // fixa o passo antes: entregar pode fechar a página na hora, e o prazo é da página que acabou
  rsSubmit(true);
  if (NET.role === 'host'){ setTimeout(() => { if (G && G.mode === 'rabisco' && G.phase === 'step' && G.step === st && G.round === r){ rsAdvance(); gPush(); } }, 2600); }
}
/* ---- telas ---- */
const rsAv = (id, extra) => avChip(id, extra);
const RS_I = {die:'<rect x="3.5" y="3.5" width="17" height="17" rx="4"/>', bag:'<path d="M8 6c0-2 2-3 4-3s4 1 4 3"/><path d="M7 6h10l2 5v7a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-7z"/><path d="M9 6l3 3 3-3"/>', swap:'<path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/>', eye:'<path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z"/><circle cx="12" cy="12" r="3"/>', undo:'<path d="M9 7L4 12l5 5"/><path d="M4 12h10a6 6 0 0 1 0 12"/>', trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', eraser:'<path d="M7 21h11M5 13l8-8a2.5 2.5 0 0 1 3.5 0l2.5 2.5a2.5 2.5 0 0 1 0 3.5L11 19H8z"/><path d="M9.5 8.5l6 6"/>', star:'<path d="M12 3l2.4 5 5.6.8-4 3.9.9 5.5L12 15.6 7.1 18.2l.9-5.5-4-3.9 5.6-.8z"/>', check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>'};
const rsStepper = (k, v, txt) => `<div class="mstep"><button class="sbtn press" data-rs="cfg" data-k="${k}" data-d="-1">−</button><b>${txt != null ? txt : v}</b><button class="sbtn press" data-rs="cfg" data-k="${k}" data-d="1">+</button></div>`;
const rsTime = v => v ? fmtT(v * 1000) : 'sem tempo';
function rsHead(title, sub){
  const bar = TM.run || TM.paused ? `<i class="mbar" id="mBar"><b style="transform:scaleX(${(Math.max(0, (TM.run ? tmLeft() : TM.left)) / (TM.dur || 1)).toFixed(4)})"></b></i>` : '';
  return mHead(title, sub + (TM.run || TM.paused ? ` · <i id="mTime">${TM.run ? fmtT(tmLeft()) : ''}</i>${bar}` : ''));
}
function rsWaitHTML(){
  const dl = G.phase === 'deal', on = G.order.filter(gOnline), isOk = id => dl ? !!(G.deal[id] && G.deal[id].ok) : !!G.done[id];
  const done = on.filter(isOk), left = on.filter(id => !isOk(id));
  return `<span class="rsw-n"><b>${done.length}</b> de ${on.length} ${done.length === 1 ? 'pronto' : 'prontos'}</span><span class="rsw-av">${left.slice(0, 6).map(id => avChip(id)).join('')}${left.length > 6 ? `<i>+${left.length - 6}</i>` : ''}</span>`;
}
function rsSetupHTML(){
  const host = NET.role === 'host', c = G.cfg, n = gPlayers().length, S = rsPages(Math.max(2, n), c.maxp), odd = n % 2 === 1;
  if (!host) return `${mHead('Preparação', 'o anfitrião ajusta as regras')}<div class="mb">${loungeHTML('rabisco')}</div><div class="mf"><span class="mwait">O anfitrião começa</span></div>`;
  const need = n * c.rounds, cardsLike = c.src === 'cards';
  return `${mHead('Rabisco Sem Fio', 'preparação')}<div class="mb">
    <div class="mrules"><p><b>Cada um fica com o próprio celular.</b> Os cadernos viajam pelo app, ninguém passa o aparelho adiante.</p>
    <p>Cada jogador tem uma <b>palavra secreta</b> e a desenha na lousa. O caderno segue para outro jogador, que vê só o desenho e <b>dá um palpite</b>; o próximo <b>desenha esse palpite</b>, e assim por diante até o caderno voltar ao dono.</p>
    <p>No fim, os cadernos são abertos um a um, em cartões, para ver como a palavra se transformou.</p></div>
    <div class="mgt">Palavras</div><div class="mgroup">
    <div class="mrow col"><span>De onde vêm as palavras</span>${seg('rsrc', [['cards', 'Cartas do jogo'], ['bag', 'Saco preto'], ['app', 'Banco do app']], c.src)}</div>
    <div class="mdesc">${cardsLike ? 'Para quem tem as cartas do jogo de tabuleiro: cada um tira uma carta, o app rola o dado, e a pessoa digita a palavra daquele número. Quando todos estiverem prontos, a partida começa.' : c.src === 'bag' ? 'Cada um escreve palavras ou expressões e coloca no saco. Elas são sorteadas entre todos, sem repetir.' : 'Sem as cartas do jogo: o app sorteia uma carta com 6 palavras de um banco próprio dele.'}</div>
    ${c.src === 'bag' ? `<div class="mrow"><span>Palavras por jogador</span>${rsStepper('bagN', c.bagN)}</div>
      <div class="mdesc">${n} ${n === 1 ? 'jogador' : 'jogadores'} → até <b>${n * c.bagN}</b> palavras no saco. Cada rodada gasta ${n}${c.swaps ? `, mais as trocas` : ''}; ${n * c.bagN >= need + n * c.swaps ? 'dá de sobra.' : 'se acabar, o app completa com palavras do banco dele.'}</div>
      <div class="mrow"><span>Ninguém pega a própria palavra</span>${tg('data-rs="tg" data-k="own"', c.own)}</div>`
    : `<div class="mrow col"><span>${cardsLike ? 'Qual palavra da carta' : 'Como escolher a palavra'}</span>${seg('rpick', [['dice', cardsLike ? 'Dado do app' : 'Dado'], ['choose', cardsLike ? 'Livre escolha' : 'Escolher']], c.pick)}</div>
      <div class="mdesc">${cardsLike ? (c.pick === 'dice' ? 'O app rola um dado para cada jogador: vale a palavra com aquele número na carta que ele tirou.' : 'Cada um escolhe a palavra que quiser da carta que tirou.') : (c.pick === 'dice' ? 'Um dado sorteia uma das 6 palavras da carta.' : 'Cada um escolhe uma das 6 palavras da carta.')}</div>`}
    <div class="mrow"><span>${cardsLike ? 'Trocas de carta por rodada' : 'Trocas de palavra por rodada'}</span>${rsStepper('swaps', c.swaps, c.swaps || 'sem trocas')}</div>
    <div class="mdesc">${c.swaps ? (cardsLike ? 'Quem não gostar da palavra pode tirar outra carta e rolar o dado de novo.' : 'Quem não gostar da palavra pode trocar. A nova nunca é uma que outro jogador já tenha.') : 'A palavra sorteada é a palavra.'}</div>
    </div><div class="mgt">Rodadas e tempo</div><div class="mgroup">
    <div class="mrow"><span>Rodadas</span>${rsStepper('rounds', c.rounds)}</div>
    <div class="mrow"><span>Tempo para desenhar</span>${rsStepper('dt', c.dt, rsTime(c.dt))}</div>
    <div class="mrow"><span>Tempo para o palpite</span>${rsStepper('gt', c.gt, rsTime(c.gt))}</div>
    <div class="mrow"><span>Páginas por caderno (no máximo)</span>${rsStepper('maxp', c.maxp)}</div>
    <div class="mdesc">Com <b>${n}</b> ${n === 1 ? 'jogador' : 'jogadores'}: <b>${S}</b> páginas por caderno. ${odd ? 'Número ímpar: ninguém desenha a própria palavra. Cada um passa o caderno logo de cara e desenha a palavra de outra pessoa, assim a última página é sempre um palpite.' : 'Número par: cada um começa desenhando a própria palavra e a última página é sempre um palpite.'}</div>
    </div><div class="mgt">Revelação</div><div class="mgroup">
    <div class="mrow col"><span>Palavra secreta</span>${seg('rwat', [['last', 'No final'], ['first', 'No começo']], c.wordAt)}</div>
    <div class="mdesc">${c.wordAt === 'last' ? 'Cada caderno abre pelo primeiro desenho. A palavra só aparece por último, para a mesa confirmar a suspeita.' : 'A palavra aparece primeiro e os desenhos vêm em seguida.'}</div>
    <div class="mrow col"><span>Quem vira os cartões</span>${seg('rrev', [['owner', 'O dono do caderno'], ['host', 'Anfitrião']], c.revBy)}</div>
    <div class="mdesc">O anfitrião pode virar os cartões e conferir os pontos de qualquer caderno.</div>
    </div><div class="mgt">Pontos</div><div class="mgroup">
    <div class="mrow col"><span>Pontuação</span>${seg('rscore', [['comp', 'Competitiva'], ['friend', 'Amistosa'], ['none', 'Sem pontos']], c.score)}</div>
    <div class="mdesc">${{comp: 'Palpite igual à palavra ou ao palpite anterior vale 1. Desenho que levou ao palpite certo vale 1. O dono ganha 1 se o último palpite acertou. Ao fim de cada caderno, o anfitrião confere os pontos (palpites escritos errado, por exemplo).', friend: 'Ao fim de cada caderno, o desenho e o palpite favoritos valem 1 ponto cada. O dono também ganha 1 se o último palpite acertou.', none: 'Só diversão: sem placar.'}[c.score]}</div>
    </div></div>
    <div class="mf"><button class="nbtn press" data-m="end">Sair do modo</button><button class="nbtn pri press" data-rs="start">${c.src === 'bag' ? 'Abrir o saco' : 'Começar'}</button></div>`;
}
function rsBagHTML(){
  const host = NET.role === 'host', me = myId(), c = G.cfg, mine = G.bag[me] || [], ok = !!G.bagOk[me], all = gPlayers().map(r => r.id);
  const total = Object.values(G.bag).reduce((t, l) => t + l.length, 0), done = all.filter(id => G.bagOk[id]);
  return `${mHead('Saco preto', 'palavras de todos')}<div class="mb">
    <div class="mstate"><b>Escreva ${c.bagN} ${c.bagN === 1 ? 'palavra ou expressão' : 'palavras ou expressões'}</b><span>Coisas que dê para desenhar: um objeto, um bicho, um lugar, uma cena, um ditado. Elas vão para o saco e são sorteadas entre todos.</span></div>
    <form class="rsbag" id="rsBagForm" autocomplete="off"><input id="rsBagIn" maxlength="40" placeholder="${mine.length < c.bagN ? 'Escreva e toque em Adicionar' : 'Saco cheio'}" ${mine.length >= c.bagN || ok ? 'disabled' : ''} enterkeyhint="done"><button type="submit" class="nbtn pri press" ${mine.length >= c.bagN || ok ? 'disabled' : ''}>Adicionar</button></form>
    <div class="rschips" data-k="chips">${mine.map((w, i) => `<button class="rschip press" data-rs="bagdel" data-i="${i}" ${ok ? 'disabled' : ''}>${esc(w)}<span>${svg('<path d="M6 6l12 12M18 6 6 18"/>', 2.4)}</span></button>`).join('') || '<span class="rsnone">Nenhuma ainda</span>'}</div>
    <div class="f-sub">${mine.length} de ${c.bagN}${ok ? ' · pronto: esperando a mesa' : mine.length >= c.bagN ? ' · toque em Pronto' : ''}</div>
    <div class="rsbagn"><span>${svg(RS_I.bag, 1.8)}</span><p><b>${total}</b> ${total === 1 ? 'palavra' : 'palavras'} no saco · <b>${done.length}</b> de ${all.length} ${done.length === 1 ? 'pronto' : 'prontos'}</p></div></div>
    <div class="mf">${host ? '<button class="nbtn press" data-rs="baggo">Sortear agora</button>' : ''}<button class="nbtn pri press" data-rs="bagok" ${!ok && mine.length < c.bagN ? 'disabled' : ''}>${ok ? 'Desfazer pronto' : 'Pronto'}</button></div>`;
}
function rsDealHTML(){
  const host = NET.role === 'host', me = myId(), c = G.cfg, d = G.deal[me];
  if (!d) return `${mHead('Rodada ' + G.round, 'sorteando palavras')}<div class="mb mcenter"><div class="mstate"><b>A rodada já começou</b><span>Você entra na próxima. Enquanto isso, acompanhe a mesa.</span></div></div>`;
  const left = c.swaps - d.used, odd = G.order.length % 2 === 1, cards = c.src === 'cards', peek = MV.rsPeek;
  const on = G.order.filter(gOnline), nOk = on.filter(id => G.deal[id] && G.deal[id].ok).length;
  const oddTxt = odd ? `<div class="mhint">Somos ${G.order.length} (número ímpar): <b>ninguém desenha a própria palavra</b>. Seu caderno já segue para outro jogador, e você desenha a palavra do caderno que chegar até você.</div>` : '';
  const prog = `<div class="rsprog" id="rsWait">${rsWaitHTML()}</div>${host ? `<button class="lnk" data-rs="dealgo" style="align-self:center;margin-top:6px">Começar sem esperar</button>` : ''}`;
  const foot = `<div class="mf"><button class="nbtn press" data-rs="swap" ${left > 0 && !d.ok ? '' : 'disabled'}>${c.swaps ? `${cards ? 'Outra carta' : 'Trocar palavra'} · ${left}` : 'Sem trocas'}</button><button class="nbtn pri press" data-rs="dealok" ${d.w || cards ? '' : 'disabled'}>${d.ok ? 'Desfazer pronto' : 'Pronto'}</button></div>`;
  if (cards){
    const die = c.pick === 'dice' ? `<div class="rsdealc"><span class="rsdie big" data-k="d${d.roll}">${svg(RS_I.die, 1.5)}<b>${d.n}</b></span><p>Tire uma carta do jogo e procure a <b>palavra nº ${d.n}</b>.</p></div>` : `<div class="rsdealc"><p>Tire uma carta do jogo e <b>escolha uma das palavras</b>.</p></div>`;
    return `${mHead('Sua palavra', `rodada ${G.round} de ${c.rounds}`)}<div class="mb mcenter">${die}
      <form class="rsbag" id="rsDealForm" autocomplete="off" data-k="df${d.roll}"><input id="rsDealIn" maxlength="40" placeholder="${c.pick === 'dice' ? `Digite a palavra nº ${d.n}` : 'Digite a palavra escolhida'}" value="${esc(d.ok ? d.w : '')}" ${d.ok ? 'disabled' : ''} enterkeyhint="done"></form>
      <div class="f-sub">${d.ok ? 'Palavra registrada. Esperando a mesa.' : 'Só você vê a carta: digite a palavra e toque em Pronto.'}</div>
      ${oddTxt}${prog}</div>${foot}`;
  }
  const word = peek ? `<div class="rsword" data-k="w${d.roll}"><small>Sua palavra secreta</small><b>${d.w ? esc(d.w) : 'Escolha abaixo'}</b><button class="lnk" data-rs="peek">esconder</button></div>` : `<button class="rscover press" data-rs="peek"><span>${svg(RS_I.eye, 1.8)}</span><b>Toque para ver sua palavra</b><small>em sigilo: só você olha</small></button>`;
  const opts = d.opts ? (c.pick === 'dice' && peek ? `<div class="rsdice"><span class="rsdie" data-k="d${d.roll}">${svg(RS_I.die, 1.7)}<b>${d.idx + 1}</b></span><ol class="rsopts">${d.opts.map((w, i) => `<li class="${i === d.idx ? 'on' : ''}"><i>${i + 1}</i>${esc(w)}</li>`).join('')}</ol></div>`
    : c.pick === 'choose' && peek ? `<div class="rspick">${d.opts.map((w, i) => `<button class="rsopt press ${i === d.idx ? 'on' : ''}" data-rs="pickw" data-i="${i}" ${d.ok ? 'disabled' : ''}>${esc(w)}</button>`).join('')}</div>` : '') : '';
  return `${mHead('Sua palavra', `rodada ${G.round} de ${c.rounds}`)}<div class="mb mcenter">${word}${opts}${oddTxt}${prog}</div>${foot}`;
}
function rsStepHTML(){
  const host = NET.role === 'host', me = myId(), s = G.step, dr = s % 2 === 1, nbi = rsNbOf(me, s);
  const head = rsHead(dr ? 'Desenhe' : 'Adivinhe', `página ${s} de ${G.S}${nbi >= 0 ? ' · caderno ' + rsNbName(nbi) : ''}`);
  if (nbi < 0) return `${head}<div class="mb mcenter"><div class="mstate"><b>A rodada já começou</b><span>Você entra na próxima. Enquanto isso, acompanhe a mesa.</span></div><div class="rsprog" id="rsWait">${rsWaitHTML()}</div></div>`;
  const nb = G.nb[nbi], done = !!G.done[me], prev = s > 1 ? nb.pg[s - 2] : null;
  const prompt = s === 1 ? nb.w : (prev && prev.t) || '';
  if (done){
    const mine = nb.pg[s - 1];
    return `${head}<div class="mb mcenter"><div class="rsdone"><span class="rsok">${svg(RS_I.check, 2.4)}</span><b>${dr ? 'Desenho entregue' : 'Palpite entregue'}</b>
      ${dr ? rsMini(rsKey(nbi, s), 'small') : `<div class="rsguess"><b>${esc((mine && mine.t) || '')}</b></div>`}
      <span class="f-sub">${dr ? 'Seu desenho já seguiu para o próximo jogador.' : 'Seu palpite já seguiu para o próximo jogador.'} Aguarde a mesa terminar a página.</span></div>
      <div class="rsprog" id="rsWait">${rsWaitHTML()}</div></div>
      <div class="mf"><button class="nbtn press" data-rs="redo">Editar</button>${host ? '<button class="nbtn press" data-rs="skip">Seguir sem esperar</button>' : ''}</div>`;
  }
  if (dr) return `${head}<div class="mb mcenter"><div class="mstate"><b>Desenhe na lousa</b><span>A tela de desenho já está aberta.</span></div></div>`;
  const dk = rsKey(nbi, s - 1);
  return `${head}<div class="mb rsdraw" style="--nb:${rsNbC(nbi)}">
    <div class="rsprompt">${rsNbTag(nbi)}<small>O que é este desenho?</small><b>${prev && prev.skip ? 'Ninguém desenhou: invente!' : 'Dê o seu palpite'}</b></div>
    <div class="rsdw" data-k="dw">${rsMini(dk, 'wipe')}</div>
    <form class="rsbag" id="rsGuessForm" autocomplete="off"><input id="rsGuess" maxlength="60" placeholder="Escreva o seu palpite" value="${esc(MV.rsGuessTxt && MV.rsGuessTxt.k === G.round + '.' + G.step ? MV.rsGuessTxt.v : '')}" enterkeyhint="send"></form>
    <div class="rsprog" id="rsWait">${rsWaitHTML()}</div></div>
    <div class="mf"><button class="nbtn pri press" data-rs="submit">Pronto</button></div>`;
}
function rsCan(){ const nb = G.nb[G.ri]; return NET.role === 'host' || (G.cfg.revBy === 'owner' && !!nb && nb.o === myId()); }
/* rótulo e conteúdo de cada cartão do caderno (desenho, palpite ou a palavra secreta) */
function rsFaceHTML(nb, c, mini){
  if (c === 'w') return `<div class="rscf-h">${avChip(nb.o)}<span>${esc(gName(nb.o))}</span><small>${G.cfg.wordAt === 'first' ? 'A palavra secreta é' : 'A palavra secreta era'}</small></div><div class="rscf-b word"><b>${esc(nb.w)}</b></div>`;
  const x = nb.pg[c], dr = !!x && x.k === 'd';
  if (!x) return `<div class="rscf-h"><span>Página ${c + 1}</span><small>em branco</small></div><div class="rscf-b"><div class="rsguess"><b><i>sem resposta</i></b></div></div>`;
  return `<div class="rscf-h">${avChip(x.by)}<span>${esc(gName(x.by))}</span><small>${dr ? 'desenhou' : c === G.S - 1 ? 'palpite final' : 'palpitou'}</small></div>
    <div class="rscf-b">${dr ? (x.skip ? '<div class="rsguess"><b><i>deixou em branco</i></b></div>' : rsMini(rsKey(G.ri, c + 1), mini || '')) : `<div class="rsguess"><b>${x.t ? esc(x.t) : '<i>sem palpite</i>'}</b></div>`}</div>`;
}
function rsPickHTML(){
  const N = G.order.length, rd = G.rdone || [], ch = rsChooser(), mine = NET.role === 'host' || ch === myId();
  return `${mHead('Quem mostra agora?', `rodada ${G.round} · ${rd.length} de ${N} ${rd.length === 1 ? 'caderno aberto' : 'cadernos abertos'}`)}<div class="mb mcenter">
    <div class="rspickg" data-k="pg">${G.nb.map((nb, i) => { const done = rd.includes(i), sc = done ? rsScore(nb) : null;
      return `<button class="rsnbk press ${done ? 'done' : ''}" style="--nb:${rsNbC(i)}" data-k="n${i}" data-rs="pick" data-i="${i}" ${mine && !done ? '' : 'disabled'}>${avChip(nb.o)}<b>${esc(gName(nb.o))}</b><small>${done ? (sc.fin ? 'voltou certa' : 'se perdeu') : 'caderno ' + rsNbName(i)}</small>${done ? `<i class="rsnbk-ok">${svg(RS_I.check, 2.4)}</i>` : ''}</button>`; }).join('')}</div>
    <div class="f-sub">${mine ? 'Escolha de quem é o próximo caderno a abrir.' : `${esc(gName(ch))} escolhe o próximo caderno.`}</div></div>
    <div class="mf"><span class="mwait">${mine ? 'Toque num caderno' : 'Aguarde a escolha'}</span></div>`;
}
function rsVerdictHTML(nb, can){
  const S = G.S, cf = G.cfg.score, sc = rsScore(nb), fav = nb.fav || {}, lastT = nb.pg[S - 1] ? nb.pg[S - 1].t : '';
  const rows = nb.pg.map((x, p) => {
    if (!x) return '';
    const ok = sc.ok[p], pt = cf === 'friend'
      ? (can ? `<button class="rsj press ${fav[x.k] === p ? 'on' : ''}" data-rs="fav" data-i="${p}">${svg(RS_I.star, 1.9)}<span>${fav[x.k] === p ? '+1' : 'favorito'}</span></button>` : fav[x.k] === p ? `<span class="rspt on">+1</span>` : '')
      : (can ? `<button class="rsj press ${ok ? 'on' : ''}" data-rs="judge" data-i="${p}" aria-label="${ok ? 'tirar o ponto' : 'dar o ponto'}">${ok ? '+1' : '0'}</button>` : `<span class="rspt ${ok ? 'on' : ''}">${ok ? '+1' : '0'}</span>`);
    return `<div class="rsv ${ok ? 'on' : ''}" data-k="v${p}">${avChip(x.by)}<span class="rsv-t"><b>${esc(gName(x.by))}</b> <em>${x.k === 'd' ? (x.skip ? 'deixou em branco' : 'desenhou') : x.t ? `palpitou “${esc(x.t)}”` : 'sem palpite'}</em>${sc.why[p] ? `<small>${esc(sc.why[p])}</small>` : ''}</span>${pt}</div>`; }).join('');
  const own = cf === 'none' ? '' : `<div class="rsv own ${sc.fin ? 'on' : ''}" data-k="vo">${avChip(nb.o)}<span class="rsv-t"><b>${esc(gName(nb.o))}</b> <em>dono do caderno</em><small>${esc(sc.why.o)}</small></span>${can ? `<button class="rsj press ${sc.fin ? 'on' : ''}" data-rs="judge" data-i="o">${sc.fin ? '+1' : '0'}</button>` : `<span class="rspt ${sc.fin ? 'on' : ''}">${sc.fin ? '+1' : '0'}</span>`}</div>`;
  const tot = Object.entries(sc.pts).filter(([, v]) => v).sort((a, b) => b[1] - a[1]);
  return `<div class="rsverd ${sc.fin ? 'ok' : 'bad'}" data-k="verd"><div class="rsh">${sc.fin ? 'A palavra voltou certa!' : 'A palavra se perdeu no caminho'}</div>
    <p><b>${esc(nb.w)}</b> virou <b>${esc(lastT || '…')}</b></p>
    ${cf === 'none' ? '' : `<div class="rsvh"><b>${can ? 'Conferir os pontos' : 'Pontos do caderno'}</b><small>${can ? (cf === 'friend' ? 'toque na estrela dos favoritos' : 'toque no ponto para dar ou tirar') : ''}</small></div>
    <div class="rsvl">${rows}${own}</div>
    <div class="rspr">${tot.map(([id, v]) => `<span>${avChip(id)}<em>${esc(gName(id))}</em><b>+${v}</b></span>`).join('') || '<em class="rsnone">Ninguém pontuou neste caderno</em>'}</div>`}</div>`;
}
function rsRevHTML(){
  if (G.ri < 0) return rsPickHTML();
  const N = G.order.length, S = G.S, T = S + 1, rp = G.rp, nb = G.nb[G.ri], own = esc(gName(nb.o)), can = rsCan(), seq = rsSeq(), rd = G.rdone || [];
  const cur = rp >= 1 && rp <= T ? seq[rp - 1] : null;
  const left = N - rd.length - 1;
  const strip = `<div class="rsstrip" data-k="strip">${seq.map((c, i) => `<i class="${i < rp ? 'on' : ''} ${i === rp - 1 ? 'cur' : ''} ${c === 'w' ? 'wd' : ''}"></i>`).join('')}</div>`;
  let stage;
  if (rp === 0) stage = `<div class="rscard back" data-k="card" data-cid="${G.ri}.0"><span class="rsbk-i">${svg(RS_ICON, 1.6)}</span><b>Caderno de ${own}</b><small>${rsNbTag(G.ri)} · ${S} ${S === 1 ? 'página' : 'páginas'} para descobrir</small></div>`;
  else if (rp <= T) stage = `<div class="rscard ${cur === 'w' ? 'wd' : nb.pg[cur] && nb.pg[cur].k === 'd' ? 'dr' : 'gs'}" data-k="card" data-cid="${G.ri}.${rp}">${rsFaceHTML(nb, cur)}</div>`;
  else stage = rsVerdictHTML(nb, can);
  const trail = rp >= 2 && rp <= T ? `<div class="rstrail" data-k="trail">${seq.slice(0, rp - 1).map((c, i) => { const x = c === 'w' ? null : nb.pg[c];
    return `<div class="rstr ${c === 'w' ? 'wd' : ''}" data-k="t${i}">${c === 'w' ? `<span>${esc(nb.w)}</span>` : x && x.k === 'd' ? (x.skip ? '<span><i>em branco</i></span>' : rsMini(rsKey(G.ri, c + 1), 'tiny')) : `<span>${x && x.t ? esc(x.t) : '<i>sem palpite</i>'}</span>`}</div>`; }).join('')}</div>` : '';
  const label = rp === 0 ? 'Virar o primeiro cartão' : rp < T ? 'Virar o próximo cartão' : rp === T ? (G.cfg.score === 'none' ? 'Concluir o caderno' : 'Conferir os pontos') : left <= 0 ? 'Ver o placar' : 'Próximo caderno';
  return `${mHead(`Caderno de ${own}`, `${rd.length + 1} de ${N} · rodada ${G.round}`)}<div class="mb rsrev" style="--nb:${rsNbC(G.ri)}">${rp <= T ? strip : ''}<div class="rsstage ${rp > T ? 'vd' : ''}" data-k="stage">${stage}</div>${trail}</div>
    <div class="mf">${can ? `${rp > 0 ? '<button class="nbtn press" data-rs="back">Voltar</button>' : ''}<button class="nbtn pri press" data-rs="next">${label}</button>` : `<span class="mwait">${rsCan() ? '' : `${G.cfg.revBy === 'owner' ? own : 'O anfitrião'} ${rp > T ? 'confere os pontos' : 'está virando os cartões'}`}</span>`}</div>`;
}
function rsRecapHTML(){
  const host = NET.role === 'host', ids = gAll().filter(id => id in G.totals).sort((a, b) => (G.totals[b] || 0) - (G.totals[a] || 0)), last = G.round >= G.cfg.rounds;
  const fh = (G.fh || []).filter(x => x.r === G.round);
  return `${mHead('Fim da rodada', `rodada ${G.round} de ${G.cfg.rounds}`)}<div class="mb mcenter">
    ${G.cfg.score === 'none' ? '' : `<div class="stab" style="width:100%;max-width:420px">${ids.map((id, i) => `<div class="srow pvok ${id === myId() ? 'me' : ''}" data-pv="${id}" style="--d:${i * 70}ms"><span class="pos">${i + 1}</span>${avChip(id)}<span class="sn">${esc(gName(id))}</span>${(G.rgain || {})[id] ? `<i class="fgot" style="--d:${500 + i * 70}ms">+${G.rgain[id]}</i>` : ''}<b class="st">${G.totals[id] || 0}</b></div>`).join('')}</div>`}
    <div class="rsrec">${fh.map((x, i) => `<div class="${x.ok ? 'ok' : ''}" style="--d:${i * 60}ms">${avChip(x.o)}<span><b>${esc(x.w)}</b> → ${x.f ? esc(x.f) : '<i>sem palpite</i>'}</span></div>`).join('')}</div></div>
    <div class="mf">${host ? `<button class="nbtn press" data-m="end">Sair do modo</button><button class="nbtn pri press" data-rs="round">${last ? 'Ver o resultado' : `Rodada ${G.round + 1}`}</button>` : `<span class="mwait">${last ? 'O anfitrião mostra o resultado' : 'O anfitrião começa a próxima rodada'}</span>`}</div>`;
}
function rsEndHTML(){
  const host = NET.role === 'host', ids = gAll().filter(id => id in G.totals), rows = ids.map(id => ({id, s: G.totals[id] || 0})).sort((a, b) => b.s - a.s);
  return `${mHead('Fim da partida', `${G.round} ${G.round === 1 ? 'rodada' : 'rodadas'}`)}<div class="mb">
    ${G.cfg.score === 'none' ? `<div class="mstate"><b>Que rabiscos!</b><span>Partida sem pontos: o que valeu foi a risada.</span></div>` : cerHTML(rows.map(x => ({id: x.id, s: x.s, v: `${x.s} pts`})))}${awardsHTML(rsAwards())}</div>
    <div class="mf">${host ? '<button class="nbtn press" data-m="end">Sair do modo</button><button class="nbtn pri press" data-rs="again">Nova partida</button>' : '<span class="mwait">Boa partida!</span>'}</div>`;
}
function rsHTML(){
  if (G.phase === 'setup') return rsSetupHTML();
  if (G.phase === 'bag') return rsBagHTML();
  if (G.phase === 'deal') return rsDealHTML();
  if (G.phase === 'step') return rsStepHTML();
  if (G.phase === 'reveal') return rsRevHTML();
  if (G.phase === 'recap') return rsRecapHTML();
  if (G.phase === 'end') return rsEndHTML();
  return '';
}
function rsAwards(){
  const F = G.fh || [], ids = gAll(), d = {}, g = {}, ok = {}, A = (m, c, t, icon, dd, min) => { const w = topOf(ids, id => m[id] || 0, min); return w && {c, t, icon, who:[w.id], d: dd(w.v)}; };
  F.forEach(x => { for (const id in x.d) d[id] = (d[id] || 0) + 1; for (const id in x.g) g[id] = (g[id] || 0) + 1; if (x.ok) ok[x.o] = (ok[x.o] || 0) + 1; });
  const lost = F.filter(x => !x.ok && x.f), broke = lost.length ? lost[Math.floor(Math.random() * lost.length)] : null;
  return pickAwards([
    A(d, '#ffc53d', 'Mestre do traço', 'gold', v => `${v} ${v === 1 ? 'desenho levou' : 'desenhos levaram'} ao palpite certo`, 2),
    A(g, '#3fb6ff', 'Detetive', 'target', v => `${v} ${v === 1 ? 'palpite certeiro' : 'palpites certeiros'}`, 2),
    A(ok, '#57e389', 'Caderno intacto', 'star', v => `a palavra voltou certa ${v} ${vez(v)}`, 2),
    broke ? {c:'#ff8a3d', t:'Telefone quebrado', icon:'disc', who:[broke.o], d: `“${broke.w}” virou “${broke.f}”`} : null,
    A(G.skips || {}, '#a8a39a', 'Deu branco', 'blank', v => `deixou ${v} ${v === 1 ? 'página' : 'páginas'} em branco`, 2)
  ]);
}
/* ---- toques e teclado ---- */
function rsClick(e){
  const t = e.target.closest('[data-rs]'); if (!t || t.disabled) return false;
  const d = t.dataset, a = d.rs, host = NET.role === 'host';
  if (a === 'cfg'){ const k = d.k, dir = +d.d, c = G.cfg, st = {bagN:[1, 1, 10], swaps:[1, 0, 5], rounds:[1, 1, 8], dt:[15, 0, 180], gt:[15, 0, 120], maxp:[2, 2, 12]}[k];
    if (!st) return true; const v = c[k] + dir * st[0];
    act({t:'cfg', k, v: Math.max(st[1], Math.min(st[2], v))}); return true; }
  if (a === 'tg'){ act({t:'cfg', k: d.k, v: !G.cfg[d.k]}); return true; }
  if (a === 'start'){ act({t:'start'}); return true; }
  if (a === 'bagok'){ act({t:'bagOk'}); return true; }
  if (a === 'bagdel'){ act({t:'bagDel', i: +d.i}); return true; }
  if (a === 'baggo'){ act({t:'bagGo'}); return true; }
  if (a === 'peek'){ MV.rsPeek = !MV.rsPeek; renderMode(); return true; }
  if (a === 'swap'){ act({t:'swap'}); return true; }
  if (a === 'pickw'){ act({t:'pickw', i: +d.i}); return true; }
  if (a === 'dealok'){ MV.rsPeek = false; const i = document.getElementById('rsDealIn'); act({t:'dealOk', w: i ? i.value : ''}); return true; }
  if (a === 'pick'){ act({t:'rsPick', i: +d.i}); return true; }
  if (a === 'back'){ act({t:'rsBack'}); return true; }
  if (a === 'dealgo'){ act({t:'dealGo'}); return true; }
  if (a === 'submit'){ rsSubmit(false); return true; }
  if (a === 'redo'){ act({t:'rsRedo'}); return true; }
  if (a === 'skip'){ act({t:'rsSkip'}); return true; }
  if (a === 'next'){ act({t:'rsNext'}); return true; }
  if (a === 'judge'){ act({t:'rsJudge', p: d.i}); return true; }
  if (a === 'fav'){ act({t:'rsFav', p: +d.i}); return true; }
  if (a === 'round'){ act({t:'rsRound'}); return true; }
  if (a === 'again'){ act({t:'again'}); return true; }
  return false;
}
function rsSegClick(e){
  const t = e.target.closest('button[data-v]'); if (!t) return false;
  const m = {rsrc:'src', rpick:'pick', rscore:'score', rrev:'revBy', rwat:'wordAt'}, sg = t.closest('[data-seg]');
  if (sg && m[sg.dataset.seg]){ act({t:'cfg', k: m[sg.dataset.seg], v: t.dataset.v}); return true; }
  return false;
}
modeEl.addEventListener('click', e => { if (G && G.mode === 'rabisco' && G.phase === 'setup' && NET.role === 'host') rsSegClick(e); });
modeEl.addEventListener('submit', e => {
  if (!G || G.mode !== 'rabisco') return;
  if (e.target.id === 'rsBagForm'){ const i = document.getElementById('rsBagIn'); if (i && i.value.trim()){ act({t:'bagAdd', w: i.value}); i.value = ''; i.focus(); } }
  else if (e.target.id === 'rsGuessForm') rsSubmit(false);
  else if (e.target.id === 'rsDealForm'){ const i = document.getElementById('rsDealIn'); if (i && i.value.trim()){ MV.rsPeek = false; act({t:'dealOk', w: i.value}); } }
});
/* ---- depois de desenhar a tela ---- */
function rsLive(){
  if (!G || G.mode !== 'rabisco') return false;
  if (G.phase === 'step') return !!modeEl.querySelector('#rsGuess');
  if (G.phase === 'deal'){ const i = modeEl.querySelector('#rsDealIn'); return !!i && !i.disabled; }
  return false;
}
function rsStatus(){ const w = document.getElementById('rsWait'); if (w){ const h = rsWaitHTML(); if (w.innerHTML !== h) w.innerHTML = h; } }
function rsAfter(){
  if (G.phase !== 'deal') MV.rsPeek = false;
  rsHydrate(modeEl);
  // desenhos que ainda não chegaram (reconexão): pede de novo ao anfitrião, uma vez
  if ((G.phase === 'step' || G.phase === 'reveal') && NET.role === 'guest' && G.nb && G.nb.length){
    const miss = []; G.nb.forEach((nb, i) => nb.pg.forEach((x, p) => { if (x && x.k === 'd' && !x.skip && !RSD[rsKey(i, p + 1)]) miss.push(1); }));
    if (miss.length && Date.now() - (MV.rsAsk || 0) > 4000){ MV.rsAsk = Date.now(); act({t:'rsNeed'}); }
  }
  if (G.phase === 'reveal') rsFlip();
  else MV.rsCid = null;
}
/* antes de trocar o cartão na tela: guarda uma cópia do cartão que estava lá (com o desenho) para ele virar e sair */
function rsGhostPrep(html){
  MV.rsGhost = null;
  if (G.phase !== 'reveal') return;
  const old = modeEl.querySelector('.rsstage > .rscard'); if (!old) return;
  const m = /data-cid="([^"]*)"/.exec(html); if (m && m[1] === old.dataset.cid) return;
  const g = old.cloneNode(true), oc = old.querySelectorAll('canvas'), gc = g.querySelectorAll('canvas');
  oc.forEach((c, i) => { const t = gc[i]; if (t){ t.width = c.width; t.height = c.height; try{ t.getContext('2d').drawImage(c, 0, 0); }catch(_){} } });
  g.removeAttribute('data-k'); g.classList.add('rsghost');
  g.style.cssText = `left:${old.offsetLeft}px;top:${old.offsetTop}px;width:${old.offsetWidth}px;height:${old.offsetHeight}px`;
  MV.rsGhost = g;
}
/* virar o cartão: o antigo gira até ficar de lado (90°), some, e o novo desabrocha do outro lado.
   Curva em cada quadro-chave (a curva única encurtaria as pausas) */
function rsFlip(){
  const st = modeEl.querySelector('.rsstage'), card = st && st.firstElementChild, gh = MV.rsGhost; MV.rsGhost = null;
  const cid = card ? (card.dataset.cid || card.dataset.k) : '';
  if (cid === MV.rsCid) return;
  const first = MV.rsCid == null; MV.rsCid = cid;
  if (!S.g.mute && !first) sfx('show');
  const tr = modeEl.querySelector('.rstrail'); if (tr) tr.scrollLeft = tr.scrollWidth;
  if (!st || !card || !card.animate) return;
  const IN = 'cubic-bezier(.2,1.25,.4,1)';
  if (gh && !first){
    st.appendChild(gh);
    const out = gh.animate([{transform:'rotateY(0deg) scale(1)', opacity:1, easing:'cubic-bezier(.55,0,.9,.6)'}, {transform:'rotateY(90deg) scale(.96)', opacity:1}], {duration:200, fill:'forwards'});
    out.onfinish = () => gh.remove();
    card.animate([{transform:'rotateY(-90deg) scale(.96)', easing: IN}, {transform:'rotateY(0deg) scale(1)'}], {duration:420, delay:190, fill:'backwards'});
  } else {
    card.animate([{transform:'translateY(26px) scale(.92)', opacity:0, easing: IN}, {transform:'none', opacity:1}], {duration:520, fill:'backwards'});
  }
}
/* ---- jogadores de mentira ---- */
function rsScribble(){
  const R = (a, z) => a + Math.random() * (z - a), o = snapOf(P()), st = [], n = Math.round(R(2, 5));
  o.text = ''; delete o.name; delete o.icon; delete o.accent; o.ref = {w:300, h:400};
  for (let i = 0; i < n; i++){
    const cx = R(80, 220), cy = R(100, 300), r = R(30, 90), p = [], kind = Math.floor(R(0, 3));
    if (kind === 0) for (let a = 0; a <= 24; a++) p.push([+(cx + Math.cos(a / 24 * 6.4) * r).toFixed(1), +(cy + Math.sin(a / 24 * 6.4) * r * .8).toFixed(1)]);
    else if (kind === 1) for (let a = 0; a < 9; a++) p.push([+R(30, 270).toFixed(1), +R(40, 360).toFixed(1)]);
    else for (let a = 0; a < 14; a++) p.push([+(cx - r + a * r / 7).toFixed(1), +(cy + (a % 2 ? -r / 2 : r / 2)).toFixed(1)]);
    st.push({t:'pen', c: pick(['#e5484d', '#2f7de1', '#2fa84f', '#f5a524', '#ffffff']), s: pick([3, 5, 8]), p});
  }
  o.strokes = st; return o;
}
function rsBotThink(b, g){
  const me = b.card.id, key = [g.phase, g.round, g.step || 0, g.phase === 'deal' && g.deal && g.deal[me] ? g.deal[me].roll : ''].join(':');
  if (key === b.key) return; b.key = key;
  const ga = a => botSend(b, {k:'ga', a});
  if (g.phase === 'bag'){
    const have = (g.bag[me] || []).map(coreT), ws = rsShuf(RS_WORDS).filter(w => !have.includes(coreT(w))).slice(0, g.cfg.bagN - have.length);
    ws.forEach((w, i) => botLater(b, brnd(500, 2500) + i * 450, () => ga({t:'bagAdd', w})));
    botLater(b, 3500 + ws.length * 500, () => ga({t:'bagOk'}));
    return;
  }
  if (g.phase === 'deal'){
    const d = g.deal && g.deal[me]; if (!d || d.ok) return;
    if (g.cfg.swaps && Math.random() < .35) botLater(b, brnd(700, 1800), () => ga({t:'swap'}));
    if (g.cfg.src === 'app' && g.cfg.pick === 'choose') botLater(b, brnd(2200, 3000), () => ga({t:'pickw', i: Math.floor(Math.random() * 6)}));
    botLater(b, brnd(3200, 5000), () => { const dd = G && G.deal && G.deal[me]; if (dd && !dd.ok) ga({t:'dealOk', w: g.cfg.src === 'cards' ? pick(RS_WORDS) : ''}); });
    return;
  }
  if (g.phase === 'step'){
    const nbi = g.order.indexOf(me) < 0 ? -1 : (((g.order.indexOf(me) - (g.step - 1) - g.shift) % g.order.length) + g.order.length) % g.order.length;
    if (nbi < 0 || g.done[me]) return;
    const lim = Math.max(2500, ((g.step % 2 ? g.cfg.dt : g.cfg.gt) || 20) * 350), nb = g.nb[nbi];
    if (g.step % 2) botLater(b, brnd(1200, lim), () => ga({t:'rsDraw', d: rsScribble()}));
    else { const prev = g.step > 2 && nb.pg[g.step - 3] ? nb.pg[g.step - 3].t : nb.w, r = Math.random();
      botLater(b, brnd(1000, lim), () => ga({t:'rsGuess', x: r < .3 ? nb.w : r < .5 ? prev : pick(RS_WORDS)})); }
  }
}
/* ---- Telão ---- */
const TV_I = {pen:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>', ask:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01"/>'};
function tvRabiscoScene(){
  const ph = G.phase;
  if (ph === 'setup') return tvLounge('rabisco');
  if (ph === 'bag'){
    const all = gPlayers().map(r => r.id), total = Object.values(G.bag || {}).reduce((t, l) => t + l.length, 0), want = all.length * G.cfg.bagN;
    return {k:'rsbag', t:'Saco preto', s:'cada um coloca as suas palavras', cls:'sc-write', h:`<div class="tvrs-bag" data-k="bag"><span class="tvrs-bagi">${svg(RS_I.bag, 1.4)}</span><b data-flash>${total}</b><small>de ${want} palavras no saco</small></div>
      ${tvPriv() ? tvAnon(all.length, all.filter(id => (G.bagOk || {})[id]).length) : `<div class="tvw-grid" data-k="grid" data-list style="${tvGrid(all.length)}">${all.map((id, i) => { const ok = (G.bagOk || {})[id] && !tvPriv(), k = (G.bag[id] || []).length;
      return `<div class="tvw ${ok ? 'ready' : ''}" data-k="${esc(id)}" data-list style="--i:${i};--c:${tvAcc(id)}"><div class="tvw-back" data-k="b">${tvAv(id, 'xl')}${tvSaySlot(id, ok ? 'pronto!' : tvPriv() ? 'pensando…' : `${k} de ${G.cfg.bagN}`)}</div><b class="tvw-nm" data-k="n">${tvNm(id)}</b>${ok ? `<i class="tvw-ok" data-k="ok" data-snd="pop">${ico('ok', 3)}</i>` : ''}</div>`; }).join('')}</div>`}`};
  }
  if (ph === 'deal' || ph === 'step'){
    const ids = G.order, dr = ph === 'step' && G.step % 2 === 1, isDeal = ph === 'deal';
    const dn = id => isDeal ? !!(G.deal[id] && G.deal[id].ok) : !!G.done[id], cnt = ids.filter(dn).length;
    return {k:'rs' + ph + G.round + '.' + (G.step || 0), t: isDeal ? `Rodada ${G.round}` : dr ? 'Desenhem!' : 'Adivinhem!', s: isDeal ? (G.cfg.src === 'cards' ? 'cada um tira uma carta e digita a palavra' : 'cada um olha a sua palavra em segredo') : `página ${G.step} de ${G.S}`, cls:'sc-write', h:`
      <div class="tvw-top" data-k="top" data-list>${TM.run || TM.paused ? tvClockHTML() : ''}<div class="tvw-cnt" data-k="cnt"><b data-flash>${cnt}</b><span>de ${ids.length} ${cnt === 1 ? 'pronto' : 'prontos'}</span></div></div>
      ${isDeal ? '' : `<div class="tvrs-steps" data-k="steps" data-list>${Array.from({length: G.S}, (_, i) => { const n = i + 1, dw = n % 2 === 1;
        return `<span class="${n < G.step ? 'past' : n === G.step ? 'cur' : ''}" data-k="s${n}" style="--i:${i}">${svg(dw ? TV_I.pen : TV_I.ask, 2)}</span>`; }).join('<i></i>')}</div>`}
      ${tvPriv() ? tvAnon(ids.length, ids.filter(dn).length) : `<div class="tvw-grid" data-k="grid" data-list style="${tvGrid(ids.length)}">${ids.map((id, i) => { const ok = dn(id) && !tvPriv();
        return `<div class="tvw ${ok ? 'ready' : ''}" data-k="${esc(id)}" data-list style="--i:${i};--c:${tvAcc(id)}"><div class="tvw-back" data-k="b">${tvAv(id, 'xl')}${tvSaySlot(id, ok ? 'pronto!' : isDeal ? 'escolhendo…' : dr ? 'desenhando…' : 'pensando…')}</div><b class="tvw-nm" data-k="n">${tvNm(id)}</b>${ok ? `<i class="tvw-ok" data-k="ok" data-snd="pop">${ico('ok', 3)}</i>` : ''}</div>`; }).join('')}</div>`}`};
  }
  if (ph === 'reveal'){
    const S = G.S, T = S + 1, N = G.order.length, rd = G.rdone || [];
    if (G.ri < 0){
      return {k:'rspick' + G.round + '.' + rd.length, t:'Quem mostra agora?', s:`rodada ${G.round} · ${rd.length} de ${N} ${rd.length === 1 ? 'caderno aberto' : 'cadernos abertos'}`, cls:'sc-rsrev', snd:'whoosh', h:`
      <div class="tvrs-pick" data-k="pg" data-list style="--n:${N}">${G.nb.map((nb, i) => { const done = rd.includes(i);
        return `<div class="tvrs-nb ${done ? 'done' : ''}" data-k="n${i}" data-list style="--nb:${rsNbC(i)}">${tvAv(nb.o, 'xl')}<b>${tvNm(nb.o)}</b><small>${done ? (rsScore(nb).fin ? 'voltou certa' : 'se perdeu') : 'caderno fechado'}</small></div>`; }).join('')}</div>`};
    }
    const nb = G.nb[G.ri], rp = G.rp, seq = rsSeq(), sc = rp > T ? rsScore(nb) : null, cf = G.cfg.score, lastT = nb.pg[S - 1] ? nb.pg[S - 1].t : '';
    const nbc = `--nb:${rsNbC(G.ri)}`, lastIdx = seq.length - 1;
    // o que cada passo é: autor, ação, rótulo do passo
    const info = c => { if (c === 'w') return {by: nb.o, act: G.cfg.wordAt === 'first' ? 'a palavra secreta é' : 'a palavra secreta era', ic: RS_ICON, step: 'Palavra secreta', n: ''};
      const x = nb.pg[c] || {}, d = x.k === 'd'; return {by: x.by || nb.o, act: d ? 'desenhou' : c === S - 1 ? 'palpite final' : 'palpitou', ic: d ? TV_I.pen : TV_I.ask, step: `Página ${c + 1} de ${S}`, n: c + 1, d, x}; };
    const body = c => { if (c === 'w') return `<div class="rsguess word"><b>${esc(nb.w)}</b></div>`;
      const x = nb.pg[c]; if (!x) return '<div class="rsguess"><b>…</b></div>';
      return x.k === 'd' ? (x.skip ? '<div class="rsguess"><b>…</b></div>' : rsMini(rsKey(G.ri, c + 1), '')) : `<div class="rsguess"><b>${x.t ? esc(x.t) : '…'}</b></div>`; };
    let main, who;
    if (rp === 0){
      main = `<div class="tvrs-card back new" data-k="c0" style="${nbc}"><span class="rsbk-i">${svg(RS_ICON, 1.6)}</span><b>Caderno de ${tvNm(nb.o)}</b><small>${S} páginas para descobrir</small></div>`;
      who = `${tvAv(nb.o, 'xl')}<b>${tvNm(nb.o)}</b><small>dono do caderno</small><span class="tvrs-stp">${rsNbTag(G.ri)}</span>`;
    } else if (rp <= T){
      const c = seq[rp - 1], f = info(c), dr = f.d && f.x && !f.x.skip;
      main = `<div class="tvrs-card new ${c === 'w' ? 'wd' : ''} ${dr ? 'dr' : ''}" data-k="c${rp}" style="${nbc}">${body(c)}</div>`;
      who = `${tvAv(f.by, 'xl')}<b>${tvNm(f.by)}</b><small><i>${svg(f.ic, 2)}</i>${f.act}</small><span class="tvrs-stp">${f.step}</span>`;
    } else {
      main = `<div class="tvrs-res ${sc.fin ? 'ok' : 'bad'}" data-k="res${sc.fin ? 1 : 0}" style="${nbc}" data-snd="${sc.fin ? 'chord' : 'sad'}"><b>${sc.fin ? 'A palavra voltou certa!' : 'A palavra se perdeu no caminho'}</b><span>${esc(nb.w)} → ${esc(lastT || '…')}</span>
        ${cf === 'none' ? '' : `<div class="tvrs-pts">${Object.entries(sc.pts).filter(([, v]) => v).sort((a, b) => b[1] - a[1]).map(([id, v]) => `<span>${tvAv(id)}<b>+${v}</b></span>`).join('') || '<em>ninguém pontuou</em>'}</div>`}</div>`;
      who = `${tvAv(nb.o, 'xl')}<b>${tvNm(nb.o)}</b><small>dono do caderno</small><span class="tvrs-stp">${rsNbTag(G.ri)}</span>`;
    }
    // lista à direita: o que já passou, o mais novo em cima
    const shown = rp > T ? seq.length : Math.max(0, rp - 1);
    const rows = seq.slice(0, shown).map((c, i) => { const f = info(c), x = f.x;
      const ct = c === 'w' ? esc(nb.w) : x && x.k === 'd' ? (x.skip ? '…' : rsMini(rsKey(G.ri, c + 1), 'tiny')) : esc((x && x.t) || '…');
      return `<div class="tvrs-r ${c === 'w' ? 'wd' : ''}" data-k="r${i}" data-list><i class="tvrs-n">${c === 'w' ? svg(RS_ICON, 2) : f.n}</i>${tvAv(f.by)}<span class="tvrs-rn">${tvNm(f.by)}<small>${f.act}</small></span><span class="tvrs-ct ${x && x.k === 'd' ? 'dw' : ''}">${ct}</span></div>`; }).reverse().join('');
    return {k:'rsrev' + G.round + '.' + G.ri, t:`Caderno de ${esc(gName(nb.o))}`, s:`${rd.length + 1} de ${N} · rodada ${G.round} · ${rsNbName(G.ri)}`, cls:'sc-rsrev rsw', snd:'whoosh', h:`
      <div class="tvrs-strip" data-k="strip">${seq.map((c, i) => `<i class="${i < rp ? 'on' : ''} ${i === rp - 1 ? 'cur' : ''}"></i>`).join('')}</div>
      <div class="tvrs-lay" data-k="lay">
        <div class="tvrs-who" data-k="who${rp}" style="${nbc}">${who}</div>
        <div class="tvrs-stage" data-k="stage">${main}</div>
        <div class="tvrs-side" data-k="side"><div class="tvrs-sh"><span>Já passaram</span><span>${shown} de ${seq.length}</span></div><div class="tvrs-list" data-k="ls" data-list>${rows}</div></div>
      </div>`};
  }
  if (ph === 'recap'){
    const rows = gAll().filter(id => id in G.totals).map(id => ({id, t: G.totals[id] || 0})).sort((a, b) => b.t - a.t);
    return {k:'rsrec' + G.round, t:'Fim da rodada', s:`rodada ${G.round} de ${G.cfg.rounds}`, cls:'sc-rank', snd:'rank', h: tvRank(rows.map(x => ({id: x.id, t: x.t, v: x.t, add: (G.rgain || {})[x.id] ? '+' + G.rgain[x.id] : ''})))};
  }
  if (ph === 'end'){
    const rows = gAll().filter(id => id in G.totals).map(id => ({id, s: G.totals[id] || 0})).sort((a, b) => b.s - a.s);
    return tvPodium(rows.map(x => ({id: x.id, s: x.s, v: `${x.s} pts`})), `Fim de jogo · ${G.round} ${G.round === 1 ? 'rodada' : 'rodadas'}`, rsAwards());
  }
  return {k:'w', t:'Rabisco Sem Fio', h:'<div class="tv-wait" data-k="w"><b>Um instante…</b></div>'};
}
/* ---------- histórico da partida e resumo de cada jogador ---------- */
const nameList = ids => ids.map(id => gName(id)).join(', ').replace(/, ([^,]*)$/, ' e $1');
/* =====================================================================
   SUPER SENHA (modo 'senha'): adivinhar a palavra com a ajuda da mesa.
   Dois jeitos: Carta na Testa (cfg.mode 'nt', uma carta por vez até o tempo acabar)
   e Rajada (cfg.mode 'lr', uma lista fixa por vez; pular só gira dentro dela).
   Regras do bloco (para não quebrar o resto do app):
   - toda classe de CSS deste modo começa com "ss-" (o estilo fica no bloco "Super Senha" do app.css);
   - o palco da vez é uma camada própria (#ssPlay), fora de .mode, desenhada por SsStage;
   - o estado da partida é G; o baralho do anfitrião fica fora de G (SSD, guardado em lousa.ssd);
   - as marcas da vez (acertou/pulou/anulou) são um texto curto em G.tn.log ('o','s','f'),
     mandado inteiro por quem marca (ssLog, só a versão mais nova vale) e reproduzido por todos (ssView).
   ===================================================================== */
const SS_DEF = {mode:'nt', preset:'classic', where:'head', look:'pile', room:'off', dev:'host', who:'self', others:'all',
  fmt:'teams', tsize:2, tmake:'s', tdraw:'one', tguess:'r', rrrole:2, rrpts:'b', sgive:'all', giverPts:true,
  endm:'turns', turns:2, goal:20, time:60, tBonus:false, tOk:3, tSkip:2, tFoul:5, skipMode:'free', skips:3, skipPts:1, skipTo:'deck', foulPts:0,
  gest:'halves', tap1:'skip', sens:35, tiltTaps:true, vib:true, rounds:false, rSame:true,
  src:['app', 'dic'], diff:[1, 2], cats:[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
  bagN:3, bagEnd:'all', bagT:90, bagDup:'join', bagEmpty:'fill', judge:'vote', bagPen:1,
  enc:false, encWho:'last', encN:2, encWhere:'first', encSkip:'no', encPts:2, encLost:1,
  norep:true, tick:true, lrN:8, lrTime:60, lrBonus:2};
/* ícones próprios do modo (traço, 24×24) */
const SS_I = {phone:'<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>', tv:'<rect x="2.5" y="4.5" width="19" height="13" rx="2"/><path d="M8 21h8M12 17.5V21"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c.8-4 4-6 8-6s7.2 2 8 6"/>', users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.5 3.2-5.5 6.5-5.5s5.9 2 6.5 5.5"/><path d="M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c2 .8 3.2 2.6 3.5 5.2"/>',
  host:'<path d="M4 18 6 7l4 4 2-6 2 6 4-4 2 11z"/><path d="M4 21h16"/>', list:'<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.3"/><circle cx="4.5" cy="12" r="1.3"/><circle cx="4.5" cy="18" r="1.3"/>',
  clock:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9.5 2.5h5"/>', hand:'<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11m0-1V4a1.5 1.5 0 0 1 3 0v7m0-5.5a1.5 1.5 0 0 1 3 0V12m0-3.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1.5a6 6 0 0 1-4.9-2.5L3.7 14a1.6 1.6 0 0 1 2.5-2L8 13.5"/>',
  chat:'<path d="M4 5h16v11H9l-5 4z"/>', mask:'<path d="M3 7c3-2 6-2 9 0 3-2 6-2 9 0v4c0 5-4 8-9 9-5-1-9-4-9-9z"/><path d="M8 11h2M14 11h2"/>', one:'<path d="M9 7l4-3v16M9 20h8"/>',
  swap:'<path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>', bag:'<path d="M7.5 8h9l2.2 11.3a1.4 1.4 0 0 1-1.4 1.7H6.7a1.4 1.4 0 0 1-1.4-1.7z"/><path d="M9.2 8 7.8 4.2c2.8 1 5.6 1 8.4 0L14.8 8M9.5 8h5"/>',
  gift:'<rect x="3.5" y="8.5" width="17" height="12" rx="2"/><path d="M12 8.5v12M3.5 12.5h17M12 8.5c-1.5-3-5-3.5-5-1.3 0 1.3 2.5 1.3 5 1.3m0 0c1.5-3 5-3.5 5-1.3 0 1.3-2.5 1.3-5 1.3"/>',
  q:'<path d="M9 9.2a3 3 0 1 1 4.4 2.6c-.9.5-1.4 1.2-1.4 2.1v.6"/><path d="M12 17.6v.2" stroke-width="2.6"/>', pin:'<path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  brief:'<rect x="3.5" y="7.5" width="17" height="12" rx="2.5"/><path d="M9 7.5v-2a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5.5v2M3.5 12.5h17"/>', apple:'<path d="M12 7c-2-1.6-6-1.3-6.8 2.4-.8 3.8 1.6 9.6 4.4 10.4 1 .3 1.6-.3 2.4-.3s1.4.6 2.4.3c2.8-.8 5.2-6.6 4.4-10.4C18 5.7 14 5.4 12 7z"/><path d="M12 7c0-2 1-3.4 2.6-4"/>',
  lamp:'<path d="M9 18h6M10 21h4M8.5 14.5C6.9 13.4 6 11.7 6 9.8 6 6.6 8.7 4 12 4s6 2.6 6 5.8c0 1.9-.9 3.6-2.5 4.7-.6.4-.9 1-.9 1.7V17H9.4v-.8c0-.7-.3-1.3-.9-1.7z"/>',
  ball:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5l3.8 2.8-1.5 4.4H9.7l-1.5-4.4z"/><path d="M12 3.5v4M20.3 10.2l-4.5.1M17.4 19l-3.1-4.3M6.6 19l3.1-4.3M3.7 10.2l4.5.1"/>',
  shirt:'<path d="M8 3.5 3.5 6.5 5.5 10l2-1v11.5h9V9l2 1 2-3.5L16 3.5c-.6 1.6-2.2 2.6-4 2.6S8.6 5.1 8 3.5z"/>', car:'<path d="M4 16.5V12l2-5h12l2 5v4.5"/><path d="M3 12.5h18M4 16.5h16"/><circle cx="7.5" cy="17.5" r="1.8"/><circle cx="16.5" cy="17.5" r="1.8"/>',
  body:'<circle cx="12" cy="5" r="2.3"/><path d="M6 9.5h12M12 9.5v5.5M12 15l-3.5 6M12 15l3.5 6"/>', mount:'<path d="M2.5 19.5 9 8l4 6.5 2.5-3.5 6 8.5z"/><circle cx="17" cy="6" r="2"/>',
  run:'<circle cx="14.5" cy="4.5" r="2"/><path d="M8 21l3-6 3 3v4M6 12l3-4h5l3 3 3 1M11 15l-1-4"/>', tool:'<path d="M14.7 6.3a4 4 0 0 0 5 5L21 13l-8 8-3.5-3.5-5.5-5.5 8-8z"/><path d="M4 20l5-5"/>',
  undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>', skip:'<path d="M5 5l9 7-9 7zM17 5v14"/>', foul:'<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>',
  full:'<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>', trophy:'<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M12 14v4M8.5 21h7M9.5 18h5"/>',
  dice:'<rect x="4" y="4" width="16" height="16" rx="3.5"/><circle cx="9" cy="9" r="1.2" fill="currentColor"/><circle cx="15" cy="15" r="1.2" fill="currentColor"/><circle cx="15" cy="9" r="1.2" fill="currentColor"/><circle cx="9" cy="15" r="1.2" fill="currentColor"/>',
  shuffle:'<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>', reset:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>', del:'<path d="M5 7h14M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  plus:'<path d="M12 5v14M5 12h14"/>', x:'<path d="M6 6l12 12M18 6 6 18"/>', spark:'<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8"/>',
  tilt:'<rect x="5" y="7" width="14" height="10" rx="2" transform="rotate(-18 12 12)"/><path d="M3 18c2.5 2 5.5 2.6 8.5 2"/>', taps:'<circle cx="12" cy="9" r="3"/><circle cx="12" cy="9" r="6.5" opacity=".5"/><path d="M12 15v6"/>', halves:'<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M12 5v14"/>',
  card:'<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M5 8h14"/>', sign:'<rect x="3" y="6" width="18" height="12" rx="3"/><circle cx="6" cy="9" r=".8" fill="currentColor"/><circle cx="18" cy="9" r=".8" fill="currentColor"/><circle cx="6" cy="15" r=".8" fill="currentColor"/><circle cx="18" cy="15" r=".8" fill="currentColor"/>'};
const ssI = (k, w) => svg(SS_I[k] || ICO[k] || ICONS[k] || '', w || 2.1);
/* categorias do banco de palavras: id, nome, cor, ícone. A ordem é a do arquivo palavras.js (índice da coluna 2) */
const SS_CATS = [['animais', 'Animais', '#3ddc84', 'paw'], ['comidas', 'Comidas e bebidas', '#ffad2a', 'pizza'], ['frutas', 'Frutas e legumes', '#ff7a45', 'apple'], ['casa', 'Objetos da casa', '#b993ff', 'lamp'],
  ['lugares', 'Lugares', '#5aa9ff', 'pin'], ['profissoes', 'Profissões', '#ff8fb1', 'brief'], ['musica', 'Música e instrumentos', '#ffd24a', 'music'], ['esportes', 'Esportes e jogos', '#ff5d6c', 'ball'],
  ['roupas', 'Roupas e acessórios', '#e58cff', 'shirt'], ['veiculos', 'Veículos', '#4fc3f7', 'car'], ['corpo', 'Corpo', '#ffb38a', 'body'], ['plantas', 'Plantas', '#7bd88f', 'flower'],
  ['folclore', 'Folclore e mitos', '#3fd3c6', 'ghost'], ['natureza', 'Natureza', '#9ccc65', 'mount'], ['acoes', 'Ações e brincadeiras', '#ff9ec7', 'run'], ['ferramentas', 'Ferramentas', '#c9a27a', 'tool']];
const SS_CSHORT = ['Animais', 'Comidas', 'Frutas', 'Casa', 'Lugares', 'Profissões', 'Música', 'Esportes', 'Roupas', 'Veículos', 'Corpo', 'Plantas', 'Folclore', 'Natureza', 'Ações', 'Ferramentas'];
/* equipes: nome e cor */
const SS_TN = [['Laranja', '#ffad2a'], ['Azul', '#5aa9ff'], ['Verde', '#3ddc84'], ['Rosa', '#ff8fb1'], ['Roxa', '#b993ff'], ['Turquesa', '#3fd3c6'], ['Amarela', '#ffd24a'], ['Vermelha', '#ff5d6c']];
const SS_DIF = ['Fácil', 'Normal', 'Difícil'];
const SS_RULE = [['Fala livre', 'chat', 'Pode falar tudo, menos a palavra.'], ['Uma palavra só', 'one', 'Uma palavra de dica por carta.'], ['Mímica', 'mask', 'Sem falar nada.']];
const SS_RN = {o:'acertou', s:'pulou', f:'anulada', m:'não deu tempo'};

/* ---------- banco de palavras (arquivo à parte, carregado só quando o modo abre) ---------- */
let SSB = null, ssBankWait = null;
function ssBank(){
  if (SSB) return Promise.resolve(SSB);
  if (ssBankWait) return ssBankWait;
  ssBankWait = new Promise(res => {
    const done = () => { const b = window.SS_BANK; SSB = []; if (b && b.w) b.w.split('\n').forEach(l => { const p = l.split('|'); if (p.length >= 3 && p[0].trim()) SSB.push({w: p[0].trim(), c: +p[1] || 0, d: +p[2] || 1, s: p[3] === 'd' ? 'dic' : 'app'}); }); res(SSB); };
    if (window.SS_BANK) return done();
    const s = document.createElement('script'); s.src = 'palavras.js?v=' + SS_VER; s.onload = done; s.onerror = () => { ssBankWait = null; res(SSB = SSB || []); }; document.head.appendChild(s);
  });
  return ssBankWait;
}
const SS_VER = 125;
/* quantas palavras do banco entram com a escolha de agora (fontes, dificuldades, categorias) */
function ssBankFit(c){ if (!SSB) return null; const src = c.src, cats = new Set(c.cats), dif = new Set(c.diff); return SSB.filter(x => src.includes(x.s) && cats.has(x.c) && dif.has(x.d)); }

/* ---------- baralho do anfitrião (fora de G: ninguém vê as palavras que ainda não saíram) ---------- */
const SSD = {gid:'', deck:[], n:0};
function ssSaveDeck(){ try{ localStorage.setItem('lousa.ssd', JSON.stringify(SSD)); }catch(_){} }
function ssLoadDeck(){ if (!G || SSD.gid === G.gid) return; try{ const o = JSON.parse(localStorage.getItem('lousa.ssd') || 'null'); if (o && o.gid === G.gid){ SSD.deck = o.deck || []; SSD.n = o.n || 0; SSD.gid = o.gid; } }catch(_){} }
const ssUsed = () => (S.g.ssUsed || (S.g.ssUsed = []));
function ssShuffle(a){ for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const ssCard = (w, o) => Object.assign({id: 'c' + (SSD.n++).toString(36), w}, o);
/* monta o baralho da partida: banco (com os filtros) + saco preto, embaralhados; o que já saiu neste aparelho fica de fora */
function ssBuildDeck(bankOnly){
  const c = G.cfg, used = c.norep ? new Set(ssUsed()) : new Set();
  let bank = c.src.some(s => s !== 'bag') || bankOnly ? (ssBankFit(bankOnly ? Object.assign({}, c, {src: ['app', 'dic']}) : c) || []) : [];
  let pool = bank.filter(x => !used.has(normT(x.w)));
  if (bank.length && pool.length < 30){ pool = bank.slice(); if (c.norep) MV.ssReset = true; }
  const deck = pool.map(x => ssCard(x.w, {c: x.c, d: x.d, s: x.s}));
  if (!bankOnly && c.src.includes('bag')) ssBagCards().forEach(x => deck.push(x));
  return ssShuffle(deck);
}
/* cartas do saco preto: palavras iguais viram uma carta só (se a regra pedir) */
function ssBagCards(){
  const c = G.cfg, out = [], seen = {};
  Object.keys(G.bag || {}).forEach(id => (G.bag[id] || []).forEach(w => {
    const k = normT(w); if (c.bagDup === 'join' && seen[k]){ if (!seen[k].by.includes(id)) seen[k].by.push(id); return; }
    const card = ssCard(w, {c: -1, d: 0, s: 'bag', by: [id]}); seen[k] = card; out.push(card); }));
  return out;
}
function ssDraw(n){
  const out = [];
  while (out.length < n){
    if (!SSD.deck.length){
      const c = G.cfg, bagOnly = c.src.length === 1 && c.src[0] === 'bag';
      if (G.cfg.rounds && G.cfg.rSame) break;                       // três rodadas com as mesmas cartas: a rodada acaba quando o baralho acaba
      if (bagOnly && c.bagEmpty === 'end') break;
      const more = ssBuildDeck(bagOnly); if (!more.length) break; SSD.deck = more;
    }
    out.push(SSD.deck.shift());
  }
  return out;
}

/* ---------- jogadores, equipes e chaves do placar ---------- */
const ssPl = () => (G && G.pl) || [];
const ssHasDev = id => !!id && NET.roster.some(r => r.id === id && r.st !== 'off');
const ssTeamOf = id => (G.teams || []).findIndex(t => t.m.includes(id));
const ssKeyOf = id => G.cfg.fmt === 'teams' ? (ssTeamOf(id) >= 0 ? 't' + ssTeamOf(id) : id) : id;
const ssKeys = () => G.cfg.fmt === 'teams' ? (G.teams || []).map((_, i) => 't' + i) : ssPl().slice();
const ssIsTeam = k => /^t\d+$/.test(k);
const ssTC = k => ssIsTeam(k) ? SS_TN[+k.slice(1) % SS_TN.length][1] : (() => { const a = gCard(k).accent; return /^#[0-9a-f]{6}$/i.test(a || '') ? a : '#ffad2a'; })();
const ssKName = k => ssIsTeam(k) ? 'Equipe ' + SS_TN[+k.slice(1) % SS_TN.length][0] : gName(k);
const ssKMem = k => ssIsTeam(k) ? ((G.teams[+k.slice(1)] || {}).m || []) : [k];
const ssNm = id => esc(gName(id));
/* nomes da lista do anfitrião (quem joga sem celular): ficam no aparelho dele entre as partidas */
const ssNames = () => (S.g.ssNames || (S.g.ssNames = []));

/* ---------- pontos ---------- */
function ssPts(e){ const c = G.cfg; if (e.x) return 0;
  if (e.r === 'o') return e.s === 'enc' ? c.encPts : 1;
  if (e.r === 's') return c.skipMode === 'cost' ? -c.skipPts : 0;
  if (e.r === 'f') return -c.foulPts; return 0; }
const ssHPts = h => h.cards.reduce((s, e) => s + ssPts(e), 0) + (h.bonus || 0);
/* total de cada chave (equipe ou jogador): vezes jogadas + saco preto derrubado + encomendas perdidas + ajustes do anfitrião */
function ssTotals(upto){
  const c = G.cfg, T = {}; ssKeys().forEach(k => T[k] = 0);
  const add = (k, v) => { if (k == null) return; T[k] = (T[k] || 0) + v; };
  (G.hist || []).slice(0, upto == null ? undefined : upto).forEach(h => {
    const p = ssHPts(h); add(h.k, p);
    if (c.fmt === 'rr' && c.rrpts === 'b' && h.d[0]) add(h.d[0], p);
    if (c.fmt === 'solo' && c.sgive !== 'all' && c.giverPts && h.d[0]) add(h.d[0], p);
    h.cards.forEach(e => {
      if (e.s === 'bag' && e.x) (e.by || []).forEach(id => add(ssKeyOf(id), -c.bagPen));
      if (e.s === 'enc'){ if (e.x) add(e.by, -c.bagPen); else if (e.r !== 'o') add(e.by, c.encLost); }
    });
  });
  Object.keys(G.adj || {}).forEach(k => add(k, G.adj[k]));
  return T;
}
/* placar no formato do app (G.totals por jogador): o placar geral e o histórico do jogador usam isto */
function ssSyncTotals(){ const T = ssTotals(); G.totals = {}; ssPl().forEach(id => { G.totals[id] = T[ssKeyOf(id)] || 0; }); }
const ssRank = () => { const T = ssTotals(); return ssKeys().map(k => ({k, p: T[k] || 0})).sort((a, b) => b.p - a.p); };

/* ---------- a vez reproduzida a partir das marcas ---------- */
/* Q: fila de índices de G.tn.q ainda por resolver (a primeira é a carta da vez); done: o que já foi marcado, em ordem */
function ssView(tn, log){
  const c = G.cfg, lr = tn.lr, Q = tn.q.map((_, i) => i), done = []; let sk = 0, bonus = 0;
  for (const r of log || ''){ if (!Q.length) break; const i = Q.shift(); done.push({i, r});
    if (r === 's'){ sk++; if (lr || (c.skipTo === 'deck' && tn.q[i].s !== 'enc')) Q.push(i); }
    if (c.tBonus) bonus += r === 'o' ? c.tOk : r === 's' ? -c.tSkip : -c.tFoul; }
  const pts = done.reduce((s, x) => s + ssPts({r: x.r, s: tn.q[x.i].s}), 0);
  const ok = done.filter(x => x.r === 'o').length, full = lr && !Q.length && ok > 0;
  return {Q, done, sk, bonus, pts: pts + (full ? c.lrBonus : 0), ok, full, out: !Q.length};
}
const ssTEnd = (tn, v) => tn.t0 + tn.dur + (v ? v.bonus : 0) * 1000;
/* quanto ainda dá para pular */
function ssSkipsLeft(v){ const c = G.cfg; return c.skipMode === 'lim' ? Math.max(0, c.skips - v.sk) : Infinity; }
/* marcas que o aparelho de quem marca ainda não confirmou com o anfitrião */
const SSL = {id:'', log:'', v:0};
function ssLogNow(){ const tn = G && G.tn; if (!tn) return ''; if (SSL.id === tn.id && SSL.v > (tn.lv || 0)) return SSL.log; return tn.log || ''; }
const ssMeMark = () => !!(G && G.tn && G.tn.dev === myId());

/* ---------- agenda das vezes ---------- */
function ssPairs(ids){
  // todos com todos: rodízio em círculo, assim ninguém joga duas vezes seguidas sem precisar
  const a = ids.slice(); if (a.length % 2) a.push(null); const n = a.length, out = [];
  for (let r = 0; r < n - 1; r++){ for (let i = 0; i < n / 2; i++){ const x = a[i], y = a[n - 1 - i]; if (x && y) out.push(r % 2 ? [y, x] : [x, y]); } a.splice(1, 0, a.pop()); }
  return out;
}
function ssPassList(p){
  const c = G.cfg, ids = ssPl(), L = [];
  if (c.fmt === 'teams') G.teams.forEach((t, i) => { if (!t.m.length) return; const gi = c.tguess === 'r' ? (p - 1) % t.m.length : Math.floor(Math.random() * t.m.length);
    const g = t.m[gi]; L.push({k:'t' + i, g:[g], d: t.m.filter(x => x !== g)}); });
  else if (c.fmt === 'solo') ids.forEach((id, i) => { const o = ids.filter(x => x !== id);
    const d = c.sgive === 'all' ? o : c.sgive === 'nx' ? [ids[(i + 1) % ids.length]] : [pick(o)]; L.push({k: id, g:[id], d}); });
  else { const P = ssPairs(ids); P.forEach(([x, y]) => L.push({k: x, g:[x], d:[y]})); if (+c.rrrole === 2) P.forEach(([x, y]) => L.push({k: y, g:[y], d:[x]})); }
  return L;
}
/* quantas passadas (rodadas) tem a partida: cada jogador adivinha "turns" vezes */
function ssPassesMax(){ const c = G.cfg; if (c.endm === 'goal') return 40;
  const per = c.fmt === 'teams' ? Math.max(1, ...G.teams.map(t => t.m.length)) * c.turns : c.turns;
  return c.rounds && !c.rSame ? per * 3 : c.rounds ? 99 : per; }
const ssRuleIdx = () => { const c = G.cfg; if (!c.rounds) return -1; if (c.rSame) return G.rd || 0; const per = Math.max(1, Math.round(ssPassesMax() / 3)); return Math.min(2, Math.floor((G.round - 1) / per)); };

/* ---------- quem marca (o celular da vez) ---------- */
function ssPickDev(sp){
  const c = G.cfg, me = myId(), head = c.mode === 'nt' && c.where === 'head';
  if (c.room !== 'on') return me;
  if (c.who === 'opp'){ const opp = ssPl().filter(id => ssHasDev(id) && !sp.g.includes(id) && !sp.d.includes(id) && (c.fmt !== 'teams' || ssKeyOf(id) !== sp.k)); return opp.length ? pick(opp) : me; }
  if (c.dev === 'player'){ const id = head ? sp.g[0] : sp.d.find(ssHasDev); return id && ssHasDev(id) ? id : me; }
  return me;
}

/* ---------- começar a partida ---------- */
function ssStartPlayers(){
  const c = G.cfg, ids = [];
  if (c.room === 'on') gPlayers().forEach(r => ids.push(r.id));
  ssNames().filter(n => n.on).forEach(n => { ids.push(n.id); G.cards[n.id] = {id: n.id, name: n.name, icon: n.icon, accent: n.accent}; });
  return ids;
}
function ssBegin(){
  const c = G.cfg;
  G.cards = G.cards || {};
  G.pl = ssStartPlayers();
  if (G.pl.length < 2){ toast('Precisa de pelo menos 2 jogadores: chame alguém para a sala ou ponha nomes na lista'); return false; }
  if (c.fmt === 'teams' && G.pl.length < 4 && c.tsize > 1){ /* com menos de 4, cada equipe é uma dupla de 1+1 */ }
  if (c.src.some(s => s !== 'bag') && !SSB){ toast('Carregando as palavras… toque de novo'); ssBank().then(() => renderMode()); return false; }
  if (c.src.some(s => s !== 'bag') && !(ssBankFit(c) || []).length && !c.src.includes('bag')){ toast('Nenhuma palavra com essa escolha: marque mais categorias ou dificuldades'); return false; }
  saveModeRules();
  G.hist = []; G.adj = {}; G.round = 0; G.rd = 0; G.bag = {}; G.bagOk = {}; G.enc = {}; G.encDone = []; G.tn = null; G.vz = null; G.teams = []; G.v0 = 0; G.stats = {};
  SSD.gid = G.gid; SSD.deck = []; SSD.n = 0; MV.ssReset = false;
  if (c.src.includes('bag')){ G.phase = 'bag'; G.bagT0 = hostNow(); if (c.bagEnd === 't') G.bagTEnd = hostNow() + c.bagT * 1000; ssBagTimer(); return true; }
  return ssAfterBag();
}
function ssAfterBag(){
  const c = G.cfg;
  SSD.deck = ssBuildDeck(); ssSaveDeck();
  if (!SSD.deck.length){ toast('O saco ficou vazio e o banco está desligado: não há palavras'); G.phase = 'setup'; return false; }
  if (c.fmt === 'teams'){ ssTeamsInit(); G.phase = 'teams'; return true; }
  ssNextPass(); return true;
}
/* equipes: o anfitrião sorteia (um por um ou tudo de vez) ou monta à mão */
function ssTeamsInit(){
  const c = G.cfg, n = G.pl.length, nt = Math.max(2, Math.min(SS_TN.length, Math.floor(n / Math.max(2, c.tsize))));
  G.teams = Array.from({length: nt}, () => ({m:[]})); G.draw = {n: 0, seq: [], st: c.tmake === 'm' ? 'hand' : 'idle', mode: c.tdraw};
}
function ssDrawRun(mode){
  const L = G.pl.filter(id => ssTeamOf(id) < 0); if (!L.length) return;
  ssShuffle(L); const seq = [];
  L.forEach(id => { const cnt = G.teams.map((t, i) => [t.m.length + seq.filter(s => s[1] === i).length, i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]); seq.push([id, cnt[0][1]]); });
  G.draw = {n: G.draw.n + 1, seq, st: 'run', mode, t0: hostNow(), base: G.teams.map(t => t.m.slice())};
  seq.forEach(([id, t]) => G.teams[t].m.push(id));
  const ms = mode === 'all' ? 1500 + seq.length * 230 + 700 : seq.length * 1900 + 400;
  hostClear(MV.ssDrawT); MV.ssDrawT = hostLater(() => { if (G && G.mode === 'senha' && G.phase === 'teams' && G.draw.st === 'run'){ G.draw.st = 'done'; gPush(); } }, ms);
}
function ssNextPass(){
  const c = G.cfg;
  G.round++; G.sched = ssPassList(G.round); G.si = 0;
  if (!G.sched.length){ G.phase = 'end'; return; }
  ssPrep();
}
function ssPrep(){
  const c = G.cfg, sp = G.sched[G.si], lr = c.mode === 'lr';
  // as cartas da vez: na Rajada é a lista; na Carta na Testa, uma reserva grande (o que sobrar volta ao baralho)
  const q = ssDraw(lr ? c.lrN : 60), enc = G.enc[sp.k];
  if (enc && enc.w.length && !lr){
    const es = enc.w.map(w => ssCard(w, {c: -1, d: 0, s: 'enc', by: enc.from}));
    if (c.encWhere === 'mix'){ q.unshift(es[0]); let at = 1; es.slice(1).forEach(e => { at += 2 + Math.round(Math.random()); q.splice(Math.min(at, q.length), 0, e); }); }
    else q.unshift(...es);
    delete G.enc[sp.k];
  }
  ssSaveDeck();
  G.tn = {id: uid().slice(0, 6), k: sp.k, g: sp.g, d: sp.d, dev: ssPickDev(sp), st:'prep', q, log:'', lv:0, lr, dur: (lr ? c.lrTime : c.time) * 1000, t0: 0, c0: 0, rule: ssRuleIdx()};
  G.phase = 'prep'; G.vz = null;
}
/* "Estamos prontos": as cartas chegam, contagem 3-2-1 e vale. Tudo pela hora do anfitrião */
function ssGo(){ const tn = G.tn; if (!tn || tn.st !== 'prep') return; tn.st = 'go'; tn.c0 = hostNow() + 250; tn.t0 = tn.c0 + 3850; G.phase = 'play'; ssWatch(); }
let ssWT = 0;
function ssWatch(){
  hostClear(ssWT); ssWT = 0;
  if (NET.role !== 'host' || !G || G.mode !== 'senha' || G.phase !== 'play' || !G.tn) return;
  const tn = G.tn;
  if (tn.st === 'go'){ const v = ssView(tn, tn.log), now = hostNow();
    // lista completa (Rajada) ou baralho no fim: a vez acaba sem esperar o relógio
    if ((tn.lr && v.out) || (!tn.lr && v.out && tn.t0 && now > tn.t0)){ ssStop(v.full ? 'full' : 'out'); return; }
    if (tn.t0 && now >= ssTEnd(tn, v)){ ssStop('time'); return; } }
  ssWT = hostLater(ssWatch, 250);
}
function ssStop(why){ const tn = G.tn; if (!tn || tn.st !== 'go') return; tn.st = 'end'; tn.why = why; tn.te = hostNow(); gPush();
  // quem marca tem um respiro para a última marca chegar; depois vem o fim da vez
  hostClear(ssWT); ssWT = hostLater(() => { if (G && G.mode === 'senha' && G.tn === tn && G.phase === 'play') { ssClose(); gPush(); } }, why === 'full' ? 2600 : 2200); }
/* fecha a vez: o que foi marcado vai para o histórico, o que nem saiu volta para o baralho */
function ssClose(){
  const c = G.cfg, tn = G.tn, v = ssView(tn, tn.log), reached = new Set(v.done.map(x => x.i));
  const last = {}; v.done.forEach(x => last[x.i] = x.r);   // na Rajada a mesma carta pode ser pulada e depois acertada: vale a última marca
  const order = []; v.done.forEach(x => { if (!order.includes(x.i)) order.push(x.i); });
  const cards = order.map(i => ({w: tn.q[i].w, c: tn.q[i].c, d: tn.q[i].d, s: tn.q[i].s, by: tn.q[i].by, r: last[i], i}));
  if (tn.lr) tn.q.forEach((x, i) => { if (!reached.has(i)) cards.push({w: x.w, c: x.c, d: x.d, s: x.s, by: x.by, r:'m', i}); });
  // pulada na Rajada e nunca resolvida: conta como pulada
  // baralho: as que nem apareceram voltam para cima; puladas que voltam ao baralho vão para o fundo; encomenda não volta
  const back = [], bottom = [];
  if (!tn.lr){ v.Q.forEach(i => { const x = tn.q[i]; if (x.s === 'enc'){ if (!reached.has(i)) cards.push({w: x.w, c: x.c, d: x.d, s: x.s, by: x.by, r:'m', i}); return; } (reached.has(i) ? bottom : back).push(x); }); }
  SSD.deck = back.concat(SSD.deck, bottom); ssSaveDeck();
  if (c.norep){ const u = ssUsed(); cards.forEach(e => { if (e.s !== 'bag' && e.s !== 'enc' && e.r !== 'm'){ const k = normT(e.w); if (!u.includes(k)) u.push(k); } }); if (u.length > 6000) u.splice(0, u.length - 6000); save(); }
  const h = {k: tn.k, g: tn.g, d: tn.d, round: G.round, rule: tn.rule, lr: tn.lr, cards, bonus: v.full ? c.lrBonus : 0, why: tn.why, dev: tn.dev, at: tn.c0, dur: tn.dur, ts: ssTimes(tn)};
  G.hist.push(h); ssStats(h, tn);
  G.tn = null; G.phase = 'vez'; G.vz = {h: G.hist.length - 1, vote: null};
  ssSyncTotals();
  // baralho acabou numa partida de três rodadas com as mesmas cartas: fecha a rodada aqui
  G.deckOut = !tn.lr && v.out && c.rounds && c.rSame;
}
/* tempo de cada acerto (para o destaque "Relâmpago") vem das marcas com hora que o anfitrião guarda */
function ssTimes(tn){ return (tn.ts || []).slice(0, 80); }
function ssStats(h, tn){ const st = G.stats || (G.stats = {}); const g = h.g[0], d = h.d[0];
  const S0 = id => st[id] || (st[id] = {ok:0, sk:0, fo:0, best:0, gv:0});
  const ok = h.cards.filter(e => e.r === 'o').length;
  if (g){ const s = S0(g); s.ok += ok; s.sk += h.cards.filter(e => e.r === 's').length; s.fo += h.cards.filter(e => e.r === 'f').length; s.best = Math.max(s.best, ok); }
  if (d){ S0(d).gv += ok; }
  // relâmpago: o acerto mais rápido da partida (do aparecer da carta ao toque)
  (h.ts || []).forEach(x => { if (x.r === 'o' && x.dt > 300 && (!G.fast || x.dt < G.fast.dt)) G.fast = {id: g, w: x.w, dt: x.dt}; });
  if (G.cfg.fmt === 'teams'){ const pk = [g, d].filter(Boolean).sort().join('|'); if (ok > ((G.duo || {}).n || 0)) G.duo = {ids: [g, ...h.d].filter(Boolean), n: ok}; void pk; }
  h.cards.forEach(e => { if (e.s === 'bag' && e.r === 's'){ const b = G.cruel || (G.cruel = {}); b[e.w] = (b[e.w] || 0) + 1; } });
}
/* depois do fim da vez: próxima vez, placar da rodada ou fim */
function ssAfterVez(){
  const c = G.cfg;
  if (G.deckOut){ G.deckOut = false; G.si = G.sched.length; }
  G.si++;
  if (G.si < G.sched.length){ ssPrep(); return; }
  G.phase = 'score'; G.vz = null;
  G.scoreEnd = ssShouldEnd();
}
function ssShouldEnd(){
  const c = G.cfg, T = ssTotals(), top = Math.max(0, ...Object.values(T));
  if (c.rounds && c.rSame){ if (!SSD.deck.length && (G.rd || 0) >= 2) return true; }
  const byTurns = G.round >= ssPassesMax(), byGoal = top >= c.goal;
  if (c.endm === 'turns') return byTurns; if (c.endm === 'goal') return byGoal || G.round >= 40; return byTurns || byGoal;
}
/* placar → encomenda → próxima rodada (ou fim) */
function ssAfterScore(){
  const c = G.cfg;
  if (G.scoreEnd){ ssFinish(); return; }
  if (c.rounds && c.rSame && !SSD.deck.length){ G.rd = (G.rd || 0) + 1; SSD.deck = ssShuffle(G.hist.flatMap(h => h.cards).filter(e => e.s !== 'enc' && (e.r === 'o' || e.r === 'f' || e.r === 's')).filter((e, i, a) => a.findIndex(x => normT(x.w) === normT(e.w)) === i).map(e => ssCard(e.w, {c: e.c, d: e.d, s: e.s, by: e.by}))); ssSaveDeck(); }
  if (c.enc && c.fmt === 'teams' && !c.rounds){ const e = ssEncPair(); if (e){ G.encW = {from: e.from, to: e.to, w: [], who: null}; G.phase = 'enc'; return; } }
  ssNextPass();
}
/* encomenda: a equipe em último manda palavras para a que está na frente */
function ssEncPair(){ const r = ssRank(); if (r.length < 2 || r[0].p === r[r.length - 1].p) return null;
  const c = G.cfg; let from = r[r.length - 1].k;
  if (c.encWho === 'once'){ const left = r.slice().reverse().find(x => x.k !== r[0].k && !G.encDone.includes(x.k)); if (!left) return null; from = left.k; }
  return {from, to: r[0].k}; }
function ssFinish(){ G.phase = 'end'; G.v0 = hostNow(); ssSyncTotals();
  // histórico do jogador ("Resumo da partida"): uma linha por vez em que adivinhou ou deu a dica
  G.plog = [];
  (G.hist || []).forEach((h, i) => { if (h.why === 'skip') return; const e = plogRound(h.round, `Rodada ${h.round}`), ok = h.cards.filter(x => x.r === 'o').map(x => x.w), p = ssHPts(h);
    const it = {a: ok.length ? ok.join(', ') : 'nenhum acerto', k: ok.length ? 'ok' : 'x', p, n: `${ssPl2(ok.length, 'acerto', 'acertos')}${h.bonus ? ' · lista completa' : ''}`};
    h.g.forEach(id => { plogAdd(e, id, Object.assign({q: `Adivinhou${h.d.length && h.d.length <= 2 ? ' · dica de ' + h.d.map(gName).join(' e ') : ''}`}, it)); (e.tot || (e.tot = {}))[id] = ((e.tot || {})[id] || 0) + p; });
    if (h.d.length <= 2) h.d.forEach(id => plogAdd(e, id, Object.assign({q: `Deu a dica para ${gName(h.g[0])}`}, it))); });
}

/* ---------- ações (só o anfitrião executa) ---------- */
function ssCfgOk(k, v){
  const E = {mode:['nt', 'lr'], where:['head', 'tv'], look:['pile', 'plate'], room:['off', 'on'], dev:['host', 'player', 'pick'], who:['self', 'opp'], others:['all', 'need'], fmt:['teams', 'rr', 'solo'],
    tmake:['s', 'm'], tdraw:['one', 'all'], tguess:['r', 's'], rrpts:['b', 'g'], sgive:['all', 'nx', 'rd'], endm:['turns', 'goal', 'both'], skipMode:['free', 'lim', 'cost'], skipTo:['deck', 'out'],
    gest:['halves', 'taps', 'tilt'], tap1:['skip', 'ok'], bagEnd:['all', 't', 'h'], bagDup:['join', 'keep'], bagEmpty:['fill', 'end'], judge:['vote', 'host', 'no'], encWho:['last', 'once'], encWhere:['first', 'mix'], encSkip:['no', 'yes']};
  const R = {tsize:[2, 4], rrrole:[1, 2], turns:[1, 10], goal:[5, 60], time:[20, 180], tOk:[1, 10], tSkip:[0, 10], tFoul:[0, 10], skips:[1, 10], skipPts:[1, 3], foulPts:[0, 3], sens:[20, 60],
    bagN:[1, 10], bagT:[30, 300], bagPen:[0, 3], encN:[1, 3], encPts:[1, 3], encLost:[0, 2], lrN:[3, 15], lrTime:[30, 180], lrBonus:[0, 5]};
  if (E[k]) return E[k].includes(String(v)) ? String(v) : undefined;
  if (R[k]){ const n = +v; return isFinite(n) ? Math.max(R[k][0], Math.min(R[k][1], Math.round(n))) : undefined; }
  if (['tBonus', 'giverPts', 'tiltTaps', 'vib', 'rounds', 'rSame', 'enc', 'norep', 'tick'].includes(k)) return !!v;
  if (k === 'src') return Array.isArray(v) && v.length ? v.filter(x => ['app', 'dic', 'bag'].includes(x)) : undefined;
  if (k === 'diff') return Array.isArray(v) && v.length ? v.map(Number).filter(x => x >= 1 && x <= 3) : undefined;
  if (k === 'cats') return Array.isArray(v) && v.length ? v.map(Number).filter(x => x >= 0 && x < SS_CATS.length) : undefined;
  return undefined;
}
function ssAct(from, a, host){
  const c = G.cfg, tn = G.tn;
  if (a.t === 'ssCfg' && host && G.phase === 'setup'){
    if (a.preset){ const p = ssPresets(c.mode).find(x => x[0] === a.preset); if (!p) return; Object.assign(c, p[5]); c.preset = a.preset; }
    else if (a.k === 'mode'){ const m = ssCfgOk('mode', a.v); if (!m || m === c.mode) return; c.mode = m; const p = ssPresets(m)[0]; Object.assign(c, p[5]); c.preset = p[0]; }
    else { const v = ssCfgOk(a.k, a.v); if (v === undefined) return; c[a.k] = v; c.preset = 'custom';
      if (a.k === 'room' && v === 'off') c.who = 'self'; if (a.k === 'who' && v === 'opp') c.room = 'on'; }
  }
  else if (a.t === 'ssStart' && host && G.phase === 'setup'){ if (!ssBegin()) return; }
  else if (a.t === 'ssBagAdd' && G.phase === 'bag'){
    const id = host && a.for ? a.for : from; if (!G.pl.includes(id)) return;
    const w = String(a.w || '').trim().replace(/\s+/g, ' ').slice(0, 30), L = G.bag[id] || (G.bag[id] = []);
    if (ssWordErr(w, L) || L.length >= c.bagN) return; L.push(w);
    if (c.bagEnd === 'all' && G.pl.every(x => (G.bag[x] || []).length >= c.bagN)) ssBagClose();
  }
  else if (a.t === 'ssBagDel' && G.phase === 'bag'){ const id = host && a.for ? a.for : from, L = G.bag[id] || []; if (a.i >= 0 && a.i < L.length) L.splice(a.i, 1); delete G.bagOk[id]; }
  else if (a.t === 'ssBagClose' && host && G.phase === 'bag'){ ssBagClose(); }
  else if (a.t === 'ssBagGo' && host && G.phase === 'bag' && G.bagShut){ hostClear(MV.ssBagT); if (!ssAfterBag()) return; }
  else if (a.t === 'ssDraw' && host && G.phase === 'teams'){ if (G.draw.st === 'run') return; if (a.redo){ G.teams.forEach(t => t.m = []); } ssDrawRun(a.mode === 'all' ? 'all' : 'one'); }
  else if (a.t === 'ssDrawSkip' && host && G.phase === 'teams'){ hostClear(MV.ssDrawT); if (G.draw.st !== 'done' && G.draw.st !== 'hand'){ if (G.draw.st !== 'run'){ G.teams.forEach(t => t.m = []); ssDrawRun('all'); } hostClear(MV.ssDrawT); G.draw.st = 'done'; G.draw.t0 = 0; } }
  else if (a.t === 'ssTeam' && host && G.phase === 'teams'){ if (G.draw.st === 'run') return; const t = +a.to; G.teams.forEach(x => x.m = x.m.filter(id => id !== a.id)); if (t >= 0 && G.teams[t]) G.teams[t].m.push(a.id); if (G.draw.st === 'idle') G.draw.st = 'hand'; G.draw.t0 = 0; }
  else if (a.t === 'ssTeamsOk' && host && G.phase === 'teams'){
    if (G.pl.some(id => ssTeamOf(id) < 0)){ toast('Ainda tem gente sem equipe'); return; }
    if (G.teams.filter(t => t.m.length).length < 2){ toast('Precisa de pelo menos 2 equipes com gente'); return; }
    G.teams = G.teams.filter(t => t.m.length); ssNextPass();
  }
  else if (a.t === 'ssDev' && host && G.phase === 'prep' && tn){ if (a.id === myId() || ssHasDev(a.id)) tn.dev = a.id; }
  else if (a.t === 'ssReady' && G.phase === 'prep' && tn && tn.st === 'prep'){ if (!host && from !== tn.dev && !tn.g.includes(from) && !tn.d.includes(from)) return; ssGo(); }
  else if (a.t === 'ssSkipTurn' && host && G.phase === 'prep'){ G.si = G.si; G.hist.push({k: tn.k, g: tn.g, d: tn.d, round: G.round, rule: tn.rule, lr: tn.lr, cards: [], bonus: 0, why:'skip', at: hostNow(), dur: 0, ts: []}); SSD.deck = tn.q.filter(x => x.s !== 'enc').concat(SSD.deck); G.tn = null; ssAfterVez(); }
  else if (a.t === 'ssLog' && tn && tn.id === a.id && (tn.st === 'go' || tn.st === 'end') && from === tn.dev){
    const v = +a.v || 0; if (v <= (tn.lv || 0)) return;
    if (tn.st === 'end' && hostNow() - tn.te > 2400) return;
    const log = String(a.log || '').replace(/[^osf]/g, '').slice(0, 400);
    // hora de cada acerto (para os destaques): a primeira vez que o anfitrião vê a marca
    const old = tn.log || '', ts = tn.ts || (tn.ts = []);
    if (log.length > old.length && log.startsWith(old)){ const vw = ssView(tn, log); for (let j = old.length; j < log.length; j++){ const x = vw.done[j]; if (!x) break; const prev = j ? (ts[j - 1] || {}).at || tn.t0 : tn.t0; ts[j] = {r: log[j], w: tn.q[x.i].w, at: hostNow(), dt: hostNow() - prev}; } }
    else ts.length = Math.min(ts.length, log.length);
    tn.log = log; tn.lv = v;
    if (tn.st === 'go') ssWatch();
  }
  else if (a.t === 'ssEndTurn' && host && G.phase === 'play' && tn && tn.st === 'go'){ ssStop('host'); return; }
  else if (a.t === 'ssFix' && G.phase === 'vez' && G.vz){ const h = G.hist[G.vz.h]; if (!h || !(host || from === h.dev)) return; const e = h.cards[a.i]; if (!e || !['o', 's', 'f'].includes(a.r)) return; e.r = a.r; e.fixed = 1; ssSyncTotals(); }
  else if (a.t === 'ssContest' && G.phase === 'vez' && G.vz && !G.vz.vote && c.judge !== 'no'){
    const h = G.hist[G.vz.h], e = h && h.cards[a.i]; if (!e || e.r === 'o' || (e.s !== 'bag' && e.s !== 'enc') || e.judged) return;
    const writers = e.s === 'bag' ? (e.by || []) : ssKMem(e.by);
    const voters = c.judge === 'vote' ? ssPl().filter(id => ssHasDev(id) && !writers.includes(id)) : [];
    G.vz.vote = {i: a.i, y: [], n: [], who: from, t0: hostNow(), end: hostNow() + 10000, voters, host: c.judge === 'host' || !voters.length};
    hostClear(MV.ssVoteT); if (!G.vz.vote.host) MV.ssVoteT = hostLater(() => { if (G && G.vz && G.vz.vote){ ssVerdict(); gPush(); } }, 10200);
  }
  else if (a.t === 'ssVote' && G.phase === 'vez' && G.vz && G.vz.vote){ const vt = G.vz.vote; if (vt.host){ if (!host) return; ssVerdict(a.v === 0); }
    else { if (!vt.voters.includes(from)) return; vt.y = vt.y.filter(x => x !== from); vt.n = vt.n.filter(x => x !== from); (a.v ? vt.y : vt.n).push(from);
      if (vt.y.length + vt.n.length >= vt.voters.length){ hostClear(MV.ssVoteT); MV.ssVoteT = hostLater(() => { if (G && G.vz && G.vz.vote === vt){ ssVerdict(); gPush(); } }, 900); } } }
  else if (a.t === 'ssNext' && G.phase === 'vez' && (host || from === (G.hist[G.vz.h] || {}).dev)){ if (G.vz.vote) return; ssAfterVez(); }
  else if (a.t === 'ssAdj' && host && (G.phase === 'score' || G.phase === 'vez' || G.phase === 'prep') && ssKeys().includes(a.k)){ G.adj[a.k] = (G.adj[a.k] || 0) + (a.d > 0 ? 1 : -1); ssSyncTotals(); if (G.phase === 'score') G.scoreEnd = ssShouldEnd(); }
  else if (a.t === 'ssScoreGo' && host && G.phase === 'score'){ ssAfterScore(); }
  else if (a.t === 'ssEncAdd' && G.phase === 'enc' && G.encW){ const e = G.encW; if (!(host || ssKMem(e.from).includes(from))) return; const w = String(a.w || '').trim().replace(/\s+/g, ' ').slice(0, 30);
    if (ssWordErr(w, e.w) || e.w.length >= c.encN) return; e.w.push(w); e.who = from; }
  else if (a.t === 'ssEncDel' && G.phase === 'enc' && G.encW){ const e = G.encW; if (!(host || ssKMem(e.from).includes(from))) return; if (a.i >= 0 && a.i < e.w.length) e.w.splice(a.i, 1); }
  else if (a.t === 'ssEncSend' && G.phase === 'enc' && G.encW){ const e = G.encW; if (!(host || ssKMem(e.from).includes(from)) || !e.w.length) return; G.enc[e.to] = {from: e.from, w: e.w.slice()}; G.encDone.push(e.from); G.encW = null; G.encSent = {from: e.from, to: e.to, n: e.w.length, at: hostNow()}; ssNextPass(); }
  else if (a.t === 'ssEncSkip' && host && G.phase === 'enc'){ G.encW = null; ssNextPass(); }
  else if (a.t === 'ssEndNow' && host && G.phase !== 'setup' && G.phase !== 'end'){ if (G.tn && G.phase === 'play'){ G.tn.st = 'end'; ssClose(); } G.tn = null; ssFinish(); }
  else if (a.t === 'again' && host && G.phase === 'end'){ G.phase = 'setup'; G.round = 0; G.hist = []; G.adj = {}; G.totals = {}; G.tn = null; G.vz = null; G.teams = []; G.plog = []; G.gid = uid().slice(0, 6); G.stats = {}; G.fast = null; G.duo = null; G.cruel = null; }
  else if (a.t === 'ssReset' && host && G.phase === 'setup'){ S.g.ssUsed = []; save(); }
  else return;
  gPush();
}
/* palavra que entra no saco ou na encomenda: palavra de verdade, sem repetir */
function ssWordErr(w, mine){
  const L = w.replace(/[^\p{L}]/gu, ''), n = normT(w).replace(/ /g, '');
  if (L.length < 2) return 'Precisa de 2 letras ou mais';
  if (/^(.)\1+$/.test(n)) return 'Letra repetida não vale';
  if (!/[aeiouy]/.test(n) || /(.)\1\1\1/.test(n)) return 'Isso não parece uma palavra';
  if (w.length > 30) return 'No máximo 30 letras';
  if ((mine || []).some(x => normT(x) === normT(w))) return 'Você já pôs essa';
  return '';
}
function ssBagTimer(){ hostClear(MV.ssBagT); if (G.cfg.bagEnd === 't' && G.bagTEnd) MV.ssBagT = hostLater(() => { if (G && G.mode === 'senha' && G.phase === 'bag' && !G.bagShut){ ssBagClose(); gPush(); } }, Math.max(0, G.bagTEnd - hostNow())); }
function ssBagClose(){ if (G.bagShut) return; G.bagShut = hostNow(); hostClear(MV.ssBagT); MV.ssBagT = hostLater(() => { if (G && G.mode === 'senha' && G.phase === 'bag' && G.bagShut){ ssAfterBag(); gPush(); } }, 4600); }
function ssVerdict(forceDown){
  const vt = G.vz.vote, h = G.hist[G.vz.h], e = h.cards[vt.i]; hostClear(MV.ssVoteT);
  const down = forceDown != null ? forceDown : vt.n.length > vt.y.length;
  e.judged = 1; e.x = down ? 1 : 0; G.vz.last = {i: vt.i, down, at: hostNow()}; G.vz.vote = null; ssSyncTotals();
}

/* ---------- Super Senha: sons ---------- */
function ssSnd(k, g){
  g = g == null ? 1 : g;
  if (S.g.mute || (TV.on && !TV.snd)) return; if (!ac()) return;
  const T = (f, d0, dur, type, vol, f2) => tone({f, f2, delay: d0, dur, type, vol: vol * g, att: .008}), N = (d0, dur, f, f2, vol) => noise({f, f2, dur, vol: vol * g, delay: d0, q: 1.4});
  try{ ({
    ok(){ T(784, 0, .16, 'triangle', .22); T(1175, .07, .28, 'triangle', .2); T(2349, .12, .35, 'sine', .05); },
    enc(){ [784, 988, 1175, 1568].forEach((f, i) => T(f, i * .06, .3, 'triangle', .18)); },
    s(){ N(0, .26, 2400, 500, .32); T(520, 0, .12, 'sine', .06, 380); },
    f(){ T(330, 0, .32, 'square', .07, 150); T(110, .16, .3, 'sine', .35, 55); N(.17, .12, 300, 120, .3); },
    flip(){ N(0, .08, 4000, 2500, .12); }, tick(){ T(1300, 0, .04, 'square', .05); }, tock(){ T(1700, 0, .06, 'square', .07); },
    beep(){ T(660, 0, .14, 'triangle', .2); }, go(){ T(990, 0, .3, 'triangle', .24); T(1480, .02, .3, 'sine', .08); },
    end(){ T(196, 0, .7, 'sawtooth', .09); T(147, 0, .7, 'sawtooth', .07); }, pop(){ T(900, 0, .07, 'sine', .12, 1400); }, down(){ T(600, 0, .1, 'sine', .1, 380); },
    plop(){ T(240, 0, .16, 'sine', .3, 90); N(0, .1, 900, 300, .18); }, shuf(){ for (let i = 0; i < 7; i++) N(i * .045, .05, 3000, 1800, .14); },
    land(){ T(523, 0, .14, 'triangle', .2); T(784, .08, .22, 'triangle', .18); }, done(){ [523, 659, 784, 1047].forEach((f, i) => T(f, i * .09, .35, 'triangle', .18)); }
  })[k](); }catch(_){}
}
const ssBuzz = p => { try{ if (G && G.cfg.vib && navigator.vibrate) navigator.vibrate(p); }catch(_){} };
const ssCss = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim() || {'--okc':'#22c55e', '--skc':'#3d8fe8', '--noc':'#ff5d6c'}[v];
const ssOk = () => '#2fd27a', ssSk = () => '#4b9dff', ssNo = () => '#ff5d6c';
const ssFmtT = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const ssPl2 = (n, a, b) => `${n} ${n === 1 ? a : b}`;
/* cor do tempo: verde → amarelo → laranja → vermelho */
function ssTCol(k){ const S0 = [[0, [47, 210, 122]], [.5, [255, 210, 74]], [.75, [255, 154, 60]], [.9, [255, 93, 108]], [1, [255, 93, 108]]];
  for (let i = 1; i < S0.length; i++) if (k <= S0[i][0]){ const [a, A] = S0[i - 1], [b, B] = S0[i], q = (k - a) / (b - a || 1); return `rgb(${A.map((v, j) => Math.round(v + (B[j] - v) * q)).join(',')})`; }
  return '#ff5d6c'; }
/* o raio do vermelho que fecha no dedo (segurar para anular) é uma propriedade registrada, para animar */
try{ CSS.registerProperty({name:'--ss-hr', syntax:'<length>', inherits:false, initialValue:'0px'}); }catch(_){}

/* ---------- a carta: papel com a faixa da categoria; saco preto é preta; encomenda é laranja ---------- */
function ssMeta(o){
  if (o.s === 'bag') return {c:'#16151a', i:'bag', n:'Saco preto', t:'Palavra da mesa'};
  if (o.s === 'enc') return {c:'#3a1606', i:'gift', n:'Encomenda', t:`da ${esc(ssKName(o.by))} · vale ${G.cfg.encPts}`};
  const k = SS_CATS[o.c] || SS_CATS[0]; return {c: k[2], i: k[3], n: SS_CSHORT[o.c] || k[1], t: SS_DIF[(o.d || 1) - 1] || ''};
}
/* tamanho da palavra: cabe numa linha se der; senão quebra em duas com o maior pedaço inteiro */
function ssK(w){ const segs = String(w).split(/[\s-]/), L = Math.max(...segs.map(s => s.length)), tot = w.length;
  const one = tot <= 11 || segs.length === 1, line = one ? tot : Math.max(L, Math.ceil(tot / 2) + 1); return Math.min(26, 138 / line).toFixed(2); }
function ssFace(o){
  const m = ssMeta(o), bt = o.s === 'bag' ? '#d9d4ff' : o.s === 'enc' ? '#ffd9b0' : lum(m.c) > .42 ? '#16130c' : '#fff';
  return `<div class="ss-band" style="--cc:${m.c};--bt:${bt}">${ssI(m.i, 2.2)}<span>${m.n}</span></div><div class="ss-wd"><b style="--k:${ssK(o.w)}">${esc(o.w)}</b></div>
    <div class="ss-ft" style="--cc:${o.s === 'bag' ? '#9d8cff' : o.s === 'enc' ? '#fff' : m.c}"><span class="${o.s === 'bag' || o.s === 'enc' ? 'ss-tagb' : ''}">${m.t}</span>${ssI(o.s === 'enc' ? 'gift' : m.i, 2.2)}</div><div class="ss-glow"></div><div class="ss-stamp">Anulada</div>`;
}
const ssT = d => `translate(-50%,-50%) translateY(${-d * 2.8}%) scale(${1 - d * .045}) rotate(${[0, -1.3, 1.5, 0][d] || 0}deg)`;
const ssCurT = el => { const t = getComputedStyle(el).transform; return t === 'none' ? 'translate(-50%,-50%)' : t; };
/* anel que se abre em volta de um elemento */
function ssRing(el, col, host){ host = host || el.offsetParent || el.parentElement; if (!host || !el.isConnected) return; const a = el.getBoundingClientRect(), h = host.getBoundingClientRect(); if (!a.width) return;
  const k = ssK0(host), g = document.createElement('i'); g.className = 'ss-pring'; const s = Math.max(a.width, a.height) / k + 6;
  g.style.cssText = `left:${(a.left - h.left + a.width / 2) / k}px;top:${(a.top - h.top + a.height / 2) / k}px;width:${s}px;height:${s}px;--rc:${col}`;
  host.append(g); g.animate([{transform:'translate(-50%,-50%) scale(.6)', opacity:1, easing:'cubic-bezier(.2,.8,.3,1)'}, {transform:'translate(-50%,-50%) scale(1.9)', opacity:0}], {duration:620}).onfinish = () => g.remove(); }
/* na TV o palco é ampliado por transform: medidas da tela divididas pela escala */
function ssK0(el){ const b = el.closest && el.closest('[data-ssk]'); return b ? +b.dataset.ssk || 1 : 1; }
function ssRel(el, base){ const a = el.getBoundingClientRect(), s = base.getBoundingClientRect(), k = ssK0(base); return {x:(a.left - s.left + a.width / 2) / k, y:(a.top - s.top + a.height / 2) / k, w:a.width / k, h:a.height / k, l:(a.left - s.left) / k, t:(a.top - s.top) / k}; }
/* tempo que entra e sai: o selo "+3 s" voa da carta para o relógio; o "−2 s" cai do relógio, que treme em vermelho */
function ssTimeFx(host, base, clk, bar, from, dt, l0, dur){
  if (!host || !clk || !clk.isConnected) return;
  const c = ssRel(clk, base), cx = c.x, cy = c.y, plus = dt > 0, col = plus ? ssOk() : ssNo(), chip = document.createElement('div'); chip.className = 'ss-tchip ' + (plus ? 'up' : 'dn');
  chip.innerHTML = `${ssI('clock', 2.4)}${plus ? '+' : '−'}${Math.abs(dt)} s`; host.append(chip);
  const w = chip.offsetWidth, h = chip.offsetHeight;
  if (plus && from){ const sx = from.x - w / 2, sy = from.t - h * .7, ex = cx - w / 2, ey = cy - h / 2;
    chip.animate([{transform:`translate(${sx}px,${sy + 18}px) scale(.3)`, opacity:0, easing:'cubic-bezier(.34,1.7,.64,1)'}, {transform:`translate(${sx}px,${sy}px) scale(1.12)`, opacity:1, offset:.28},
      {transform:`translate(${sx}px,${sy - 4}px) scale(1)`, opacity:1, offset:.46, easing:'cubic-bezier(.55,0,.4,1)'}, {transform:`translate(${ex}px,${ey}px) scale(.45)`, opacity:.9}], {duration:900, fill:'forwards'}).onfinish = () => {
      chip.remove(); ssSnd('pop', .8); clk.animate([{transform:'scale(1)', textShadow:`0 0 0 ${col}`, easing:'cubic-bezier(.34,1.8,.64,1)'}, {transform:'scale(1.35)', textShadow:`0 0 22px ${col}`, offset:.35}, {transform:'scale(1)', textShadow:'0 0 0 transparent'}], {duration:620});
      ssRing(clk, col, host); ssBarPiece(bar, l0, dt, dur, col, true); };
  } else {
    chip.animate([{transform:`translate(${cx - w / 2}px,${cy + h * .7}px) scale(.4)`, opacity:0, easing:'cubic-bezier(.34,1.6,.64,1)'}, {transform:`translate(${cx - w / 2}px,${cy + h * .9}px) scale(1.1)`, opacity:1, offset:.3},
      {transform:`translate(${cx - w / 2}px,${cy + h * .9}px) scale(1)`, opacity:1, offset:.7, easing:'cubic-bezier(.5,0,.75,0)'}, {transform:`translate(${cx - w / 2 + 6}px,${cy + h * 3}px) rotate(14deg) scale(.9)`, opacity:0}], {duration:1100, fill:'forwards'}).onfinish = () => chip.remove();
    ssSnd('down', .8); clk.dataset.hold = ''; clk.style.color = col; setTimeout(() => delete clk.dataset.hold, 520);
    clk.animate([{translate:'0 0'}, {translate:'-6px 0'}, {translate:'5px 0'}, {translate:'-3px 0'}, {translate:'0 0'}], {duration:420});
    ssBarPiece(bar, l0, dt, dur, col, false); } }
function ssBarPiece(bar, l0, dt, dur, col, plus){ const box = bar && bar.parentElement; if (!box) return; const f0 = Math.max(0, Math.min(1, l0 / dur)), f1 = Math.max(0, Math.min(1, (l0 + dt * 1000) / dur));
  const a = Math.min(f0, f1), b = Math.max(f0, f1); if (b - a < .002) return; const g = document.createElement('i'); g.className = 'ss-bpiece';
  g.style.cssText = `left:${a * 100}%;width:${(b - a) * 100}%;background:${col}`; box.append(g);
  g.animate(plus ? [{opacity:1, filter:'brightness(1.8)'}, {opacity:1, offset:.4}, {opacity:0}] : [{opacity:1, transform:'none'}, {opacity:1, transform:'scaleY(1.6)', offset:.25}, {opacity:0, transform:'scaleY(.2)'}], {duration:plus ? 900 : 700, easing:'ease-out'}).onfinish = () => g.remove(); }
/* lâmpadas do letreiro: um retângulo SVG do tamanho exato da placa, com pontos de espaçamento igual */
function ssLamps(p){ const pin = p && p.querySelector('.ss-pin'); if (!pin) return; const w = pin.clientWidth, h = pin.clientHeight; if (!w) return;
  let s = pin.querySelector('.ss-lamps'); if (!s){ s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.classList.add('ss-lamps'); pin.prepend(s); }
  if (s._k === w + 'x' + h) return; s._k = w + 'x' + h;
  const m = 9, rw = w - m * 2, rh = h - m * 2, r = 14, per = 2 * (rw + rh) - (8 - 2 * Math.PI) * r, n = Math.max(12, Math.round(per / 17) & ~1), L = n * 10;
  s.setAttribute('width', w); s.setAttribute('height', h); s.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const R = (cls, da, off) => `<rect class="${cls}" x="${m}" y="${m}" width="${rw}" height="${rh}" rx="${r}" pathLength="${L}" stroke-dasharray="${da}" stroke-dashoffset="${off}"/>`;
  s.innerHTML = R('ss-lo', '0 10', 0) + R('ss-la', '0 20', 0) + R('ss-lb', '0 20', 10); }

/* ---------- o palco: o mesmo para a testa, o controle, quem assiste e o telão ---------- */
class SsStage {
  constructor(el, kind, ref){
    this.el = el; this.kind = kind; this.tv = kind === 'tv' || kind === 'watch'; this.ref = ref || {}; this.cards = []; this.tid = ''; this.n = 0; this.log = ''; this.cnt = -9; this.ended = false;
    el.classList.add('ss-stage', 'ss-s-' + kind);
    el.innerHTML = `<div class="ss-flash"></div><div class="ss-half l"></div><div class="ss-half r"></div><div class="ss-pile"></div><div class="ss-fx"></div><div class="ss-over"></div>`;
    this.pile = el.querySelector('.ss-pile'); this.fx = el.querySelector('.ss-fx'); this.over = el.querySelector('.ss-over');
    this.ro = new ResizeObserver(() => { const p = this.cards[0]; if (p && p.classList.contains('ss-plate')) ssLamps(p); }); this.ro.observe(el);
  }
  get look(){ return G.cfg.mode === 'lr' ? 'pile' : G.cfg.look; }
  o(i){ const x = this.tn.q[i]; return x; }
  flash(col){ const f = this.el.querySelector('.ss-flash'); f.style.setProperty('--fc', col); f.animate([{opacity:0, easing:'cubic-bezier(.2,.8,.3,1)'}, {opacity:.5, offset:.18, easing:'ease-out'}, {opacity:0}], {duration:520}); }
  sparks(x, y, col, n, host){ host = host || this.fx; for (let i = 0; i < (n || 12); i++){ const s = document.createElement('i'); s.className = 'ss-spark'; s.style.background = i % 3 ? col : '#fff6d6'; s.style.left = x + 'px'; s.style.top = y + 'px'; host.append(s);
    const a = (i / n) * Math.PI * 2 + Math.random() * .4, r = (this.tv ? 80 : 60) + Math.random() * 70, sz = .5 + Math.random() * .8;
    s.animate([{transform:`translate(0,0) scale(${sz})`, opacity:1, easing:'cubic-bezier(.15,.8,.3,1)'}, {transform:`translate(${Math.cos(a) * r}px,${Math.sin(a) * r * .75}px) scale(0)`, opacity:.2}], {duration:620 + Math.random() * 260}).onfinish = () => s.remove(); } }
  floatTxt(x, y, txt, col){ const p = document.createElement('div'); p.className = 'ss-plus'; p.textContent = txt; p.style.color = col; p.style.left = x + 'px'; p.style.top = y + 'px'; this.fx.append(p);
    p.animate([{transform:'translateY(6px) scale(.4)', opacity:0, easing:'cubic-bezier(.34,1.6,.64,1)'}, {transform:'translateY(-10px) scale(1.15)', opacity:1, offset:.3, easing:'ease-in'}, {transform:'translateY(-34px) scale(1)', opacity:0}], {duration:1000}).onfinish = () => p.remove(); }
  bump(delta, val){ const b = this.ref.scN, sc = this.ref.sc; if (!b) return; ssRing(b, delta > 0 ? ssOk() : ssNo(), this.ref.fxh || null);
    b.animate([{transform:'translateY(0)', opacity:1, easing:'ease-in'}, {transform:`translateY(${delta > 0 ? -9 : 9}px)`, opacity:0, offset:.4}, {transform:`translateY(${delta > 0 ? 9 : -9}px)`, opacity:0, offset:.41, easing:'cubic-bezier(.34,1.6,.64,1)'}, {transform:'translateY(0)', opacity:1}], {duration:360});
    setTimeout(() => { b.textContent = val; }, 145);
    sc && sc.animate([{transform:'scale(1)', easing:'cubic-bezier(.34,1.8,.64,1)'}, {transform:`scale(${delta > 0 ? 1.2 : .9})`, offset:.35, easing:'cubic-bezier(.34,1.4,.64,1)'}, {transform:'scale(1)'}], {duration:520}); }
  timeFx(dt, l0){ const host = this.ref.tfx || this.fx, base = this.ref.tfx || this.el; const from = dt > 0 ? ssRel(this.pile, base) : null; ssTimeFx(host, base, this.ref.clk, this.ref.bar, from, dt, l0, this.tn.dur); }
  setTime(left){ const dur = this.tn ? this.tn.dur : 60000, k = 1 - Math.max(0, Math.min(1, left / dur)), c = ssTCol(k), bar = this.ref.bar, clk = this.ref.clk;
    if (bar){ bar.style.transform = `scaleX(${Math.max(0, Math.min(1, left / dur))})`; bar.style.backgroundColor = c; }
    if (clk){ if (!('hold' in clk.dataset)) clk.style.color = c; const t = ssFmtT(left); if (clk.textContent !== t) clk.textContent = t; } }
  mk(o, up){ const c = document.createElement('div'); c.className = 'ss-card' + (up ? ' up' : '') + (o.s === 'enc' ? ' enc' : '') + (o.s === 'bag' ? ' sbag' : ''); c._o = o;
    c.innerHTML = `<div class="ss-cin"><div class="ss-face">${ssFace(o)}</div><div class="ss-back"><i>${ssI('q', 2.4)}</i></div></div>`; return c; }
  place(el, d, ms, delay){ const to = ssT(d), op = d >= 3 ? 0 : 1, fl = d ? `brightness(${(1 - d * .07).toFixed(2)})` : 'none'; el.style.zIndex = 50 - d;
    if (ms){ const from = ssCurT(el), fo = getComputedStyle(el).opacity, ff = getComputedStyle(el).filter; el.getAnimations().forEach(a => a.cancel());
      el.animate([{transform:from, opacity:fo, filter:ff}, {transform:to, opacity:op, filter:fl}], {duration:ms, delay: delay || 0, easing:'cubic-bezier(.34,1.4,.64,1)', fill:'backwards'}); }
    el.style.transform = to; el.style.opacity = op; el.style.filter = fl; }
  turnUp(c, delay){ if (!c) return; const cin = c.querySelector('.ss-cin');
    setTimeout(() => { if (!c.isConnected) return; cin.animate([{transform:'rotateY(0deg)'}, {transform:'perspective(900px) rotateY(90deg) scale(1.03)'}], {duration:150, easing:'cubic-bezier(.55,0,.9,.45)', fill:'forwards'}).onfinish = () => {
      c.classList.add('up'); cin.getAnimations().forEach(a => a.cancel()); if (this.loud) ssSnd('flip', .5);
      cin.animate([{transform:'perspective(900px) rotateY(-90deg) scale(1.03)', easing:'cubic-bezier(.3,1.45,.55,1)'}, {transform:'none'}], {duration:380}); }; }, delay); }
  setPlate(p, o, blank){ p._o = o; const m = ssMeta(o), pin = p.querySelector('.ss-pin');
    pin.classList.toggle('blank', !!blank); pin.classList.toggle('enc', !blank && o.s === 'enc'); pin.classList.toggle('sbag', !blank && o.s === 'bag');
    pin.style.setProperty('--cc', o.s === 'enc' ? '#ffa04d' : o.s === 'bag' ? '#c9b8ff' : m.c);
    const keep = pin.querySelector('.ss-lamps'); [...pin.children].forEach(x => { if (x !== keep) x.remove(); }); // as lâmpadas ficam (tirar e pôr reinicia o pisca)
    pin.insertAdjacentHTML('beforeend', `<div class="ss-pwm">${ssI(o.s === 'enc' ? 'gift' : m.i, 1.4)}</div><div class="ss-mist"></div><div class="ss-pc">${m.n}</div>
      <div class="ss-wd"><b style="--k:${blank ? ssK('Prepare-se') : ssK(o.w)}">${blank ? 'Prepare-se' : esc(o.w)}</b></div><div class="ss-pf">${m.t}</div><div class="ss-glow"></div>`);
    ssLamps(p); }
  /* monta o palco do zero para o estado de agora (entrou no meio, desfez mais de um, mudou a vez) */
  build(up){
    this.pile.innerHTML = ''; this.cards = []; const v = this.v, win = v.Q.slice(0, this.look === 'pile' ? 4 : 1);
    if (this.look === 'pile'){ win.forEach((i, d) => { const c = this.mk(this.o(i), d === 0 && up); this.pile.prepend(c); this.place(c, d); this.cards.push(c); }); }
    else if (win.length){ const p = document.createElement('div'); p.className = 'ss-plate' + (up ? ' lit' : ''); p.innerHTML = '<div class="ss-pin"></div>'; this.pile.append(p); this.setPlate(p, this.o(win[0]), !up); this.cards = [p]; }
    this.win = win.slice();
  }
  /* uma marca nova: a carta da vez sai do jeito da marca e a próxima entra */
  act(r, i, delta){
    const o = this.o(i), nv = this.v, win = nv.Q.slice(0, this.look === 'pile' ? 4 : 1);
    if (this.look === 'pile') this.pileAct(r, o, win); else this.plateAct(r, o, win);
    this.win = win.slice();
    if (this.loud){ ssSnd(r === 'o' ? (o.s === 'enc' ? 'enc' : 'ok') : r); }
    if (delta && this.ref.scN) setTimeout(() => { this.bump(delta, this.score()); if (!this.tv && this.ref.sc){ const t = ssRel(this.ref.sc, this.el); this.floatTxt(t.x - 20, t.y + 34, (delta > 0 ? '+' : '−') + Math.abs(delta), delta > 0 ? ssOk() : ssNo()); } }, r === 'o' ? 560 : 520);
    if (this.ref.list && !(r === 'o' && this.look === 'pile')) this.listAdd(o, r, 140);
  }
  score(){ return this.v ? this.v.pts : 0; }
  listAdd(o, r, delay){ const l = this.ref.list; if (!l) return null; const it = document.createElement('div'); it.className = 'ss-li ' + r;
    it.innerHTML = `<i>${ssI(r === 'o' ? 'ok' : r === 's' ? 'skip' : 'foul', 2.6).replace('<svg ', '<svg class="ico" ')}</i><span>${esc(o.w)}</span>`; l.prepend(it);
    it.animate([{height:'0px', opacity:0, transform:'translateX(30px)', marginBottom:'-6px', easing:'cubic-bezier(.34,1.3,.64,1)'}, {height:'var(--lih)', opacity:1, transform:'none', marginBottom:'0px'}], {duration:480, delay: delay || 0, fill:'backwards'});
    while (l.children.length > 16) l.lastElementChild.remove(); this.ref.onList && this.ref.onList(); return it; }
  /* telão: a carta acertada voa do palco até a linha nova da lista e vira essa linha.
     O caminho é uma linha reta que só desce ou sobe até a altura da linha (nunca passa por cima do relógio no alto) */
  flyToList(top, o){ const scr = this.ref.tfx, it = this.listAdd(o, 'o', 120); if (!scr || !it){ top.remove(); return; } it.classList.add('wait');
    const cr = ssRel(top.querySelector('.ss-cin'), scr), lr = ssRel(it, scr), tx = lr.l + 20, ty = lr.t + lr.h / 2;
    const fly = document.createElement('div'); fly.className = 'ss-flyc'; fly.style.width = cr.w + 'px'; fly.style.height = cr.h + 'px';
    const cl = top.querySelector('.ss-cin').cloneNode(true); fly.append(cl); scr.append(fly); top.remove();
    const k = 24 / cr.h, x0 = cr.l, y0 = cr.t, x1 = tx - cr.w / 2, y1 = ty - cr.h / 2;
    const P = (q, sag) => `translate(${x0 + (x1 - x0) * q}px,${y0 + (y1 - y0) * q + sag}px)`;
    fly.animate([{transform:`${P(0, 0)} scale(1)`, easing:'cubic-bezier(.3,1.4,.6,1)'}, {transform:`${P(0, 0)} scale(1.05) rotate(-2deg)`, offset:.18, easing:'cubic-bezier(.55,0,.4,1)'},
      {transform:`${P(.55, cr.h * .05)} scale(${(1 + k) / 2.4}) rotate(5deg)`, offset:.62, easing:'cubic-bezier(.3,0,.3,1)'}, {transform:`${P(1, 0)} scale(${k}) rotate(0deg)`}], {duration:760, fill:'forwards'});
    fly.animate([{opacity:1}, {opacity:1, offset:.84}, {opacity:0}], {duration:760, fill:'forwards'}).onfinish = () => fly.remove();
    setTimeout(() => { if (!it.isConnected) return; it.classList.remove('wait'); const ic = it.querySelector('i'), sp = it.querySelector('span');
      ic.animate([{transform:'scale(.2)', easing:'cubic-bezier(.34,1.9,.64,1)'}, {transform:'scale(1.25)', offset:.45}, {transform:'none'}], {duration:520});
      sp.animate([{opacity:0, transform:'translateX(-10px)', easing:'cubic-bezier(.3,1.3,.5,1)'}, {opacity:1, transform:'none'}], {duration:420, delay:60, fill:'backwards'});
      ssRing(ic, ssOk(), scr); this.sparks(tx, ty, ssOk(), 8, scr); }, 700); }
  pileAct(r, o, win){
    const top = this.cards.shift(); if (!top) return this.build(true);
    top.getAnimations().forEach(a => a.cancel()); top.style.zIndex = 60;
    const from = ssT(0), glow = top.querySelector('.ss-glow'), st = top.querySelector('.ss-stamp');
    const back = r === 's' && (this.tn.lr || (G.cfg.skipTo === 'deck' && o.s !== 'enc'));
    if (r === 'o'){
      const okc = o.s === 'enc' ? '#ffa04d' : ssOk(), c = ssRel(top, this.el);
      glow.style.setProperty('--gc', okc); glow.animate([{opacity:0}, {opacity:1, offset:.25}, {opacity:1}], {duration:620, fill:'forwards'});
      this.sparks(c.x, c.y, okc, this.tv ? 18 : 14); this.flash(okc);
      if (this.ref.list && this.ref.tfx) this.flyToList(top, o);
      else { const s = this.ref.sc ? ssRel(this.ref.sc, this.el) : {x: c.x, y: -40}, dx = s.x - c.x, dy = s.y - c.y;
        top.animate([{transform:from, opacity:1, easing:'cubic-bezier(.3,1.5,.6,1)'}, {transform:`${from} translateY(-4%) scale(1.06)`, opacity:1, offset:.24, easing:'cubic-bezier(.55,0,.75,.3)'},
          {opacity:1, offset:.8}, {transform:`translate(-50%,-50%) translate(${dx}px,${dy}px) scale(.07) rotate(12deg)`, opacity:0}], {duration:640, fill:'forwards'}).onfinish = () => top.remove();
        setTimeout(() => this.sparks(s.x, s.y, okc, 8), 580); }
    } else if (r === 's'){
      glow.style.setProperty('--gc', ssSk()); glow.animate([{opacity:0}, {opacity:1, offset:.3}, {opacity:0}], {duration:600});
      if (back) this.skipBack(top);
      else top.animate([{transform:from, opacity:1, easing:'cubic-bezier(.45,0,.55,1)'}, {transform:`${from} translateX(-150%) rotate(-14deg) scale(.92)`, opacity:0}], {duration:480, fill:'forwards'}).onfinish = () => top.remove();
      this.flash(ssSk());
    } else {
      st.animate([{opacity:0, transform:'rotate(-10deg) scale(1.7)', easing:'cubic-bezier(.5,0,.8,.4)'}, {opacity:1, transform:'rotate(-10deg) scale(.95)', offset:.55, easing:'cubic-bezier(.3,1.6,.6,1)'}, {opacity:1, transform:'rotate(-10deg) scale(1)'}], {duration:260, fill:'forwards'});
      glow.style.setProperty('--gc', ssNo()); glow.animate([{opacity:0}, {opacity:1}], {duration:200, fill:'forwards'});
      top.animate([{transform:from, easing:'ease-in-out'}, {transform:`${from} rotate(-2.5deg)`, offset:.09, easing:'ease-in-out'}, {transform:`${from} rotate(2.5deg)`, offset:.18, easing:'ease-in-out'},
        {transform:from, offset:.3, easing:'cubic-bezier(.45,0,.85,.35)'}, {transform:'translate(-50%,-50%) translateY(165%) translateX(6%) rotate(21deg)'}], {duration:900, fill:'forwards'}).onfinish = () => top.remove();
      setTimeout(() => { this.flash(ssNo()); this.el.animate([{transform:'translateY(0)'}, {transform:'translateY(3px)'}, {transform:'translateY(0)'}], {duration:180, delay:560}); }, 90);
    }
    // a de trás que entra no fundo (a 4ª da janela nova)
    const nw = win[3] != null && win.length > this.cards.length ? win[this.cards.length] : null;
    if (nw != null && !(back && win[3] === (this.v.Q[this.v.Q.length - 1]) && this.v.Q.length <= 4 && false)){ const c = this.mk(this.o(nw), false); this.pile.prepend(c); c.style.transform = ssT(3); c.style.opacity = 0; c.style.zIndex = 47; this.cards.push(c); }
    const base = r === 'f' ? 320 : r === 's' ? 120 : 110;
    // as de trás avançam com uma leve subida, como se a pilha respirasse; pulo que volta ao fundo: a de trás espera a pulada chegar
    this.cards.forEach((c, d) => { if (back && d === this.cards.length - 1 && d >= 2){ c.getAnimations().forEach(a => a.cancel()); c.style.transform = ssT(Math.min(d, 2)); c.style.opacity = 0; c.style.zIndex = 47; c.style.filter = 'brightness(.86)'; this.pend = c; return; } this.place(c, d, 520, base + d * 60); });
    this.turnUp(this.cards[0], back ? (this.tv ? 500 : 460) : base + 60);
  }
  /* a pulada sai pela esquerda virando de costas, dá a volta por fora e assenta no fundo */
  skipBack(top){ const cin = top.querySelector('.ss-cin'), t0 = performance.now(), dur = this.tv ? 980 : 900;
    const P = [[0, 0, 0, 1], [-150, -4, -15, .99], [-128, -26, -7, .93], [0, -5.6, 1.5, .91]];
    const bz = (t, i) => { const u = 1 - t; return u * u * u * P[0][i] + 3 * u * u * t * P[1][i] + 3 * u * t * t * P[2][i] + t * t * t * P[3][i]; };
    const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; let fl = false, under = false;
    const step = now => { if (!top.isConnected) return; const k = Math.min(1, (now - t0) / dur), t = ease(k);
      top.style.transform = `translate(-50%,-50%) translate(${bz(t, 0)}%,${bz(t, 1)}%) rotate(${bz(t, 2)}deg) scale(${bz(t, 3)})`; top.style.filter = `brightness(${(1 - .14 * t).toFixed(3)})`;
      const a = Math.max(0, Math.min(180, (t - .1) / .3 * 180));
      if (a < 90) cin.style.transform = `perspective(900px) rotateY(${-a}deg)`; else { if (!fl){ fl = true; top.classList.remove('up'); } cin.style.transform = `perspective(900px) rotateY(${180 - a}deg)`; }
      if (!under && t >= .5){ under = true; top.style.zIndex = 48; }
      if (k < 1) return requestAnimationFrame(step);
      const p = this.pend; this.pend = null; if (p){ p.style.opacity = 1; p.style.zIndex = 48; } top.remove(); };
    top.style.zIndex = 60; requestAnimationFrame(step); }
  plateAct(r, o, win){
    const p = this.cards[0]; if (!p) return this.build(true); const base = 'translate(-50%,-50%)', pin = p.querySelector('.ss-pin'), nxt = win.length ? this.o(win[0]) : null;
    p.getAnimations().forEach(a => a.cancel());
    if (r === 'o' || r === 's'){
      const ax = r === 'o' ? 'rotateX' : 'rotateY', sg = r === 'o' ? 1 : -1, col = r === 'o' ? ssOk() : ssSk(), gl = pin.querySelector('.ss-glow');
      gl.style.setProperty('--gc', col); gl.animate([{opacity:0}, {opacity:1, offset:.4}, {opacity:0}], {duration:380});
      p.animate([{transform:`${base} perspective(1000px) ${ax}(0deg)`}, {transform:`${base} perspective(1000px) ${ax}(${90 * sg}deg) scale(.96)`}], {duration:170, easing:'cubic-bezier(.55,0,.9,.45)', fill:'forwards'}).onfinish = () => {
        if (nxt) this.setPlate(p, nxt); p.getAnimations().forEach(a => a.cancel());
        p.animate([{transform:`${base} perspective(1000px) ${ax}(${-90 * sg}deg) scale(.96)`, easing:'cubic-bezier(.3,1.5,.55,1)'}, {transform:base}], {duration:440}); };
      if (r === 'o'){ const c = ssRel(p, this.el); this.sparks(c.x, c.y - c.h * .3, col, 12); }
      this.flash(col);
    } else {
      const ghost = p.cloneNode(true); ghost.style.zIndex = 3; this.pile.append(ghost); const g = ghost.querySelector('.ss-glow');
      ghost.classList.remove('lit'); g.style.setProperty('--gc', ssNo()); g.animate([{opacity:0}, {opacity:1}], {duration:160, fill:'forwards'});
      ghost.animate([{transform:base, easing:'ease-in-out'}, {transform:`${base} rotate(-2deg)`, offset:.1}, {transform:`${base} rotate(2deg)`, offset:.2}, {transform:base, offset:.3, easing:'cubic-bezier(.45,0,.85,.35)'}, {transform:`${base} translateY(160%) rotate(-16deg)`}], {duration:820, fill:'forwards'}).onfinish = () => ghost.remove();
      if (nxt) this.setPlate(p, nxt);
      p.animate([{transform:`${base} translateY(-170%)`}, {transform:`${base} translateY(-170%)`, offset:.38, easing:'cubic-bezier(.3,1.35,.55,1)'}, {transform:base}], {duration:1050, fill:'backwards'});
      setTimeout(() => this.flash(ssNo()), 90);
    }
  }
  overShow(html, ms){ this.over.innerHTML = html; const k = this.over.firstElementChild;
    if (k) k.animate([{transform:'scale(.4)', opacity:0, easing:'cubic-bezier(.34,1.7,.64,1)'}, {transform:'scale(1)', opacity:1}], {duration:420});
    if (ms) setTimeout(() => { if (k && k.isConnected) k.animate([{opacity:1, transform:'scale(1)'}, {opacity:0, transform:'scale(1.25)'}], {duration:220, fill:'forwards'}); }, ms); }
  goShow(){ this.over.innerHTML = '<div class="ss-big go">Vai!</div>'; const k = this.over.firstElementChild;
    k.animate([{transform:'scale(2.3) rotate(-8deg)', opacity:0, easing:'cubic-bezier(.2,1.5,.4,1)'}, {transform:'scale(1) rotate(-3deg)', opacity:1, offset:.45}, {transform:'scale(1.06) rotate(-3deg)', opacity:1, offset:.72, easing:'cubic-bezier(.5,0,.75,0)'}, {transform:'scale(1.5) rotate(-3deg)', opacity:0}], {duration:700, fill:'forwards'}); }
  /* as cartas chegam de baixo, viradas; a contagem acontece com elas desfocadas atrás */
  deal(){
    this.build(false); this.over.innerHTML = '';
    if (this.look === 'plate'){ const p = this.cards[0]; if (!p) return; p.classList.remove('lit');
      p.animate([{transform:'translate(-50%,-50%) translateY(-150%)', easing:'cubic-bezier(.3,1.3,.55,1)'}, {transform:'translate(-50%,-50%)'}], {duration:700, fill:'backwards'}); return; }
    this.cards.forEach((c, d) => { if (d > 2) return; c.animate([{transform:`translate(-50%,-50%) translateY(130%) rotate(${8 - d * 5}deg)`, opacity:1, easing:'cubic-bezier(.3,1.3,.55,1)'}, {transform:ssT(d), opacity:1}], {duration:620, delay:(2 - d) * 110, fill:'backwards'}); });
    if (this.loud) ssSnd('shuf', .5); }
  /* a carta só vira quando o "Vai!" já está saindo (nada de texto sobre texto); até lá o fundo segue apagado */
  reveal(){ const D = 470; setTimeout(() => { if (this.el.isConnected && this.cnt >= 4 && !this.ended) this.el.classList.remove('cnt'); }, D - 120);
    if (this.look === 'pile') this.turnUp(this.cards[0], D);
    else { const p = this.cards[0]; if (!p) return; p.animate([{transform:'translate(-50%,-50%) perspective(1000px) rotateX(0)'}, {transform:'translate(-50%,-50%) perspective(1000px) rotateX(90deg) scale(.96)'}], {duration:170, delay:D, easing:'cubic-bezier(.55,0,.9,.45)', fill:'forwards'}).onfinish = () => {
      this.setPlate(p, this.o(this.win[0])); p.classList.add('lit'); p.getAnimations().forEach(a => a.cancel());
      p.animate([{transform:'translate(-50%,-50%) perspective(1000px) rotateX(-90deg) scale(.96)', easing:'cubic-bezier(.3,1.5,.55,1)'}, {transform:'translate(-50%,-50%)'}], {duration:460}); }; } }
  end(){ const n = this.cards.length; this.el.classList.remove('cnt');
    this.cards.forEach((c, d) => { if (!c.isConnected) return; const from = ssCurT(c), fo = getComputedStyle(c).opacity; c.getAnimations().forEach(a => a.cancel()); c.classList.remove('lit');
      c.animate([{transform:from, opacity:fo, easing:'cubic-bezier(.45,0,.8,.4)'}, {transform:`${from} translateY(175%) rotate(${d % 2 ? -12 : 10}deg)`, opacity:fo}], {duration:620, delay:(n - d) * 60, fill:'forwards'}); }); }
  undo(){ this.build(true); const t = this.cards[0]; if (!t) return;
    t.animate([{transform:'translate(-50%,-50%) translateY(-140%) rotate(-8deg)', opacity:0, easing:'cubic-bezier(.3,1.4,.55,1)'}, {transform:ssT(0), opacity:1}], {duration:560}); if (this.loud) ssSnd('down'); }
  nope(msg){ const c = this.cards[0]; if (c) c.animate([{translate:'0 0'}, {translate:'-14px 0'}, {translate:'11px 0'}, {translate:'-7px 0'}, {translate:'4px 0'}, {translate:'0 0'}], {duration:420, easing:'ease-out'});
    if (this.loud) ssSnd('down', .8);
    if (msg && !this.tv){ this.el.querySelectorAll('.ss-nope').forEach(x => x.remove()); const t = document.createElement('div'); t.className = 'ss-nope'; t.textContent = msg; this.el.append(t); this.el.classList.add('nopeon'); clearTimeout(this._np); this._np = setTimeout(() => this.el.classList.remove('nopeon'), 1500);
      t.animate([{opacity:0, transform:'translate(-50%,10px) scale(.9)', easing:'cubic-bezier(.3,1.5,.5,1)'}, {opacity:1, transform:'translate(-50%,0)', offset:.2}, {opacity:1, transform:'translate(-50%,0)', offset:.8}, {opacity:0, transform:'translate(-50%,-6px)'}], {duration:1500, fill:'forwards'}).onfinish = () => t.remove(); } }
  /* acompanha o estado: monta, anima a marca nova, desfaz, contagem, fim */
  sync(tn, log, now){
    const fresh = this.tid !== tn.id; this.tn = tn;
    if (fresh){ this.tid = tn.id; this.n = 0; this.log = ''; this.cnt = -9; this.ended = false; this.v = ssView(tn, log); this.over.innerHTML = ''; if (this.ref.list) this.ref.list.innerHTML = '';
      if (now >= tn.t0){ this.cnt = 4; this.build(true); this.el.classList.remove('cnt'); this.v.done.forEach(x => this.ref.list && this.listAdd(this.o(x.i), x.r, 0)); }
      else { this.deal(); this.cnt = 0; }
      this.n = log.length; this.log = log; if (this.ref.scN) this.ref.scN.textContent = this.v.pts;
    } else if (log !== this.log){
      const prev = this.v; this.v = ssView(tn, log);
      if (log.length === this.log.length + 1 && log.startsWith(this.log) && this.cnt >= 4){ const x = this.v.done[this.v.done.length - 1]; this.act(log[log.length - 1], x.i, this.v.pts - prev.pts);
        if (G.cfg.tBonus && !this.quiet){ const r = log[log.length - 1], dt = r === 'o' ? G.cfg.tOk : -(r === 's' ? G.cfg.tSkip : G.cfg.tFoul); if (dt){ const l0 = ssTEnd(tn, prev) - now; setTimeout(() => this.timeFx(dt, l0), 200); } } }
      else if (log.length === this.log.length - 1 && this.log.startsWith(log) && this.cnt >= 4){ this.undo(); const d = this.v.pts - prev.pts; if (d) this.bump(d, this.v.pts); if (this.ref.list && this.ref.list.firstElementChild) this.ref.list.firstElementChild.remove(); this.ref.onList && this.ref.onList();
        if (G.cfg.tBonus){ const r = this.log[this.log.length - 1], dt = r === 'o' ? G.cfg.tOk : -(r === 's' ? G.cfg.tSkip : G.cfg.tFoul); if (dt) this.timeFx(-dt, ssTEnd(tn, prev) - now); } }
      else { if (this.cnt >= 4) this.build(true); if (this.ref.list){ this.ref.list.innerHTML = ''; this.v.done.forEach(x => this.listAdd(this.o(x.i), x.r, 0)); } if (this.ref.scN) this.ref.scN.textContent = this.v.pts; }
      this.log = log; this.n = log.length;
    }
    this.tick(now);
  }
  /* a cada quadro: contagem 3-2-1, "Vai!", relógio, tique-taque e "Tempo!" */
  tick(now){
    const tn = this.tn; if (!tn) return; const v = this.v;
    if (this.cnt < 4){ const e = now - tn.c0, steps = [1150, 2050, 2950, 3850];
      if (e >= 850 && this.cnt >= 0) this.el.classList.add('cnt'); // o fundo apaga antes do 3 (nada de número sobre texto)
      while (this.cnt < 4 && e >= steps[this.cnt]){ const i = this.cnt++;
        if (i === 0) setTimeout(() => this.el.classList.add('cnt'), 0);
        if (i < 3){ if (e - steps[i] < 600){ this.overShow(`<div class="ss-big n">${3 - i}</div>`, 700); if (this.loud || this.cue) ssSnd('beep'); } }
        else { this.goShow(); this.reveal(); if (this.loud || this.cue) ssSnd('go'); } } }
    const end = ssTEnd(tn, v), left = this.cnt < 4 ? tn.dur : Math.max(0, end - now);
    this.setTime(tn.st === 'end' ? Math.max(0, end - (tn.te || now)) : left);
    const s = Math.ceil(left / 1000);
    if (this.cnt >= 4 && s !== this.lastS && !this.ended){ this.lastS = s; if (s <= 10 && s > 0 && this.ref.clk){ if (G.cfg.tick && (this.loud || this.cue)) ssSnd(s <= 3 ? 'tock' : 'tick'); this.ref.clk.animate([{scale:'1.22', easing:'cubic-bezier(.34,1.5,.64,1)'}, {scale:'1'}], {duration:400}); } }
    const over = tn.st === 'end' || (this.cnt >= 4 && (left <= 0 || (tn.lr && v.out)));
    if (over && !this.ended){ this.ended = true; this.finish(); }
  }
  finish(){
    const tn = this.tn, v = this.v, full = v.full;
    if (!full){ this.end(); if (this.loud || this.cue) ssSnd('end'); if (this.kind === 'head' || this.kind === 'ctl') ssBuzz([120, 60, 220]); }
    else { if (this.loud || this.cue) ssSnd('done'); }
    const ok = v.done.filter(x => x.r === 'o').length, sk = v.done.filter(x => x.r === 's').length, fo = v.done.filter(x => x.r === 'f').length;
    const sum = tn.lr ? `${ok} de ${tn.q.length} · ${ssPl2(v.pts, 'ponto', 'pontos')}` : `${ssPl2(ok, 'acerto', 'acertos')} · ${ssPl2(sk, 'pulo', 'pulos')} · ${ssPl2(fo, 'anulada', 'anuladas')}`;
    setTimeout(() => { if (!this.el.isConnected) return; this.el.classList.add('cnt');
      this.over.innerHTML = `<div class="ss-endx"><div class="ss-big n">${full ? 'Completa!' : tn.why === 'host' ? 'Encerrada' : tn.why === 'out' ? 'Acabaram!' : 'Tempo!'}</div><div class="ss-sub">${sum}${full ? ` · +${G.cfg.lrBonus} de bônus` : ''}</div></div>`;
      this.over.firstElementChild.animate([{transform:'translateY(18px) scale(.7)', opacity:0, easing:'cubic-bezier(.34,1.6,.64,1)'}, {transform:'none', opacity:1}], {duration:520}); }, full ? 300 : 640);
  }
  kill(){ try{ this.ro.disconnect(); }catch(_){} }
}

/* ---------- camada da vez (#ssPlay): testa, controle, quem adivinha, quem assiste ---------- */
let ssPlayEl = null, ssStg = null, ssRaf = 0;
function ssKind(){
  const tn = G.tn, me = myId(), c = G.cfg;
  if (tn.dev === me) return c.mode === 'nt' && c.where === 'head' ? 'head' : 'ctl';
  if (tn.g.includes(me)) return 'guess';
  if (c.others === 'need' && NET.role !== 'host') return 'wait';
  return 'watch';
}
const ssPlayOn = () => !!(G && G.mode === 'senha' && G.phase === 'play' && G.tn && !TV.on);
function ssRolesHTML(tn, cls){
  const g = tn.g[0], d = tn.d;
  return `<div class="ss-roles ${cls || ''}"><div class="ss-rl g">${avChip(g)}<span><small>Adivinha</small><b>${ssNm(g)}</b></span></div><div class="ss-rl d">${d.length ? avChip(d[0]) : ''}<span><small>Dá a dica</small><b>${d.length > 2 ? 'Todos' : d.map(ssNm).join(' e ') || '–'}</b></span></div></div>`;
}
function ssTurnTitle(tn){ return ssIsTeam(tn.k) ? `Vez da ${esc(ssKName(tn.k))}` : `Vez de ${ssNm(tn.k)}`; }
function ssPlayHTML(kind){
  const tn = G.tn, c = G.cfg, host = NET.role === 'host', rule = tn.rule >= 0 ? SS_RULE[tn.rule] : null;
  const ruleTag = rule ? `<span class="ss-rule">${ssI(rule[1], 2.2)}${rule[0]}</span>` : '';
  const endBtn = host && tn.dev !== myId() ? `<button class="ss-endt press" data-ss="endturn">${ssI('x', 2.4)}Encerrar a vez</button>` : '';
  if (kind === 'head') return `<div class="ss-headw"><div class="ss-st"></div>
    <div class="ss-hud"><div class="ss-who">${avChip(tn.g[0])}<span>${ssNm(tn.g[0])} adivinha${tn.d.length && tn.d.length <= 2 ? ` · dica de ${tn.d.map(ssNm).join(' e ')}` : ''}</span></div><div class="ss-clk">0:00</div><div class="ss-sc">${ssI('ok', 2.6)}<b>0</b></div></div>
    <div class="ss-tbar"><i></i></div><div class="ss-zones"><span class="z-s">${ssI('skip', 2.4)}<em>Pular</em></span><span class="z-o"><em>Acertou</em>${ssI('ok', 2.6)}</span></div>
    ${ruleTag ? `<div class="ss-hrule">${ruleTag}</div>` : ''}<button class="ss-fsb press" data-ss="full" aria-label="Tela cheia">${ssI('full', 2.2)}</button><div class="ss-rot"><div>${ssI('phone', 2)}<b>Deite o celular</b><span>A carta fica de lado, na testa, com a tela para a mesa</span></div></div></div>`;
  if (kind === 'ctl') return `<div class="ss-ctlw"><div class="ss-ctlh">${ssRolesHTML(tn, 'sm')}<div class="ss-clk">0:00</div>${ruleTag}<div class="ss-sc">${ssI('ok', 2.6)}<b>0</b></div></div>
    <div class="ss-tbar"><i></i></div><div class="ss-st"></div>${tn.lr ? '<div class="ss-lrl"></div>' : ''}
    <div class="ss-kp"><button class="ss-kb ss-kb-fo press" data-ssk="f">${ssI('foul', 2.4)}<b>Anular</b></button><button class="ss-kb ss-kb-ok press" data-ssk="o">${ssI('ok', 2.8)}<b>Acertou</b></button>
      <button class="ss-kb ss-kb-sk press" data-ssk="s">${ssI('skip', 2.4)}<b>Pular</b><small></small></button>
      <button class="ss-kb ss-kb-un press" data-ssk="u">${ssI('undo', 2.4)}<b>Desfazer</b><small>nada ainda</small></button></div>${host ? `<button class="ss-endt in press" data-ss="endturn">Encerrar a vez</button>` : ''}<div class="ss-tfx"></div></div>`;
  if (kind === 'guess') return `<div class="ss-gw"><div class="ss-gtop">${ssRolesHTML(tn)}</div>${ruleTag}<div class="ss-gclk ss-clk">0:00</div><div class="ss-tbar"><i></i></div>
    <div class="ss-gsc"><b>0</b><span>acertos</span></div><div class="ss-ghits"></div><p class="ss-gnote">${c.where === 'tv' || tn.lr ? 'A palavra aparece na TV e no celular de quem dá a dica. Não vire para trás!' : 'A palavra está no celular da testa. Não espie!'}</p>${endBtn}</div>`;
  if (kind === 'wait') return `<div class="ss-gw"><div class="ss-gtop"><span class="ss-tt">${ssTurnTitle(tn)}</span>${ssRolesHTML(tn)}</div><div class="ss-gclk ss-clk">0:00</div><div class="ss-tbar"><i></i></div><p class="ss-gnote">Acompanhe pela TV ou pela mesa.</p>${endBtn}</div>`;
  return `<div class="ss-ww"><div class="ss-wh"><span class="ss-tt">${ssTurnTitle(tn)}</span>${ruleTag}</div><div class="ss-whr">${ssRolesHTML(tn, 'sm')}<div class="ss-clk">0:00</div><div class="ss-sc">${ssI('ok', 2.6)}<b>0</b></div></div><div class="ss-tbar"><i></i></div>
    <div class="ss-st"></div><div class="ss-wl"><h6>Já saíram<b class="ss-wn"></b></h6><div class="ss-lst"></div></div>${endBtn}<div class="ss-tfx"></div></div>`;
}
/* abre, troca ou fecha a camada da vez conforme o estado */
function ssPlaySync(){
  if (!ssPlayOn()){ if (ssPlayEl){ const el = ssPlayEl; ssPlayEl = null; if (ssStg) ssStg.kill(); ssStg = null; ssGestOff(); el.classList.add('out'); setTimeout(() => el.remove(), 320); document.body.classList.remove('ssplay'); ssFull(false); checkTurn(); } return; }
  const tn = G.tn, kind = ssKind(), key = tn.id + kind;
  if (!ssPlayEl || ssPlayEl.dataset.k !== key){
    if (ssPlayEl){ ssPlayEl.remove(); if (ssStg) ssStg.kill(); ssStg = null; }
    const el = document.createElement('div'); el.id = 'ssPlay'; el.className = 'ss-play ss-k-' + kind; el.dataset.k = key; el.innerHTML = ssPlayHTML(kind); document.body.appendChild(el); ssPlayEl = el;
    document.body.classList.add('ssplay'); checkTurn();
    const st = el.querySelector('.ss-st');
    if (st){ const list = el.querySelector('.ss-lst');
      ssStg = new SsStage(st, kind === 'watch' ? 'watch' : kind, {clk: el.querySelector('.ss-clk'), bar: el.querySelector('.ss-tbar i'), sc: el.querySelector('.ss-sc'), scN: el.querySelector('.ss-sc b'), list, tfx: el.querySelector('.ss-tfx') || null,
        onList: () => { const n = el.querySelector('.ss-wn'); if (n){ const k = ssView(tn, ssLogNow()).ok; n.textContent = k ? ssPl2(k, 'acerto', 'acertos') : ''; } }});
      ssStg.loud = kind === 'head' || kind === 'ctl'; ssStg.cue = kind === 'watch' && NET.role === 'host'; }
    if (kind === 'head') ssGestOn(el); else ssGestOff();
    el.animate([{opacity:0}, {opacity:1}], {duration:260});
    if (kind === 'head') ssFull(true);
  }
  ssPlayTick();
  if (!ssRaf) ssRaf = requestAnimationFrame(ssLoop);
}
function ssLoop(){ ssRaf = 0; if (!ssPlayEl) return; ssPlayTick(); ssRaf = requestAnimationFrame(ssLoop); }
function ssPlayTick(){
  if (!ssPlayEl || !G || !G.tn) return;
  const tn = G.tn, log = ssLogNow(), now = hostNow(), el = ssPlayEl;
  if (ssStg) ssStg.sync(tn, log, now);
  const v = ssStg ? ssStg.v : ssView(tn, log);
  if (!ssStg){ // quem adivinha ou espera: só o relógio e os acertos
    const end = ssTEnd(tn, v), left = now < tn.t0 ? tn.dur : tn.st === 'end' ? Math.max(0, end - tn.te) : Math.max(0, end - now), k = 1 - Math.max(0, Math.min(1, left / tn.dur)), col = ssTCol(k);
    const clk = el.querySelector('.ss-clk'), bar = el.querySelector('.ss-tbar i');
    if (clk){ const t = now < tn.c0 + 1150 ? ssFmtT(tn.dur) : now < tn.t0 ? String(Math.max(1, 3 - Math.floor((now - tn.c0 - 1150) / 900))) : ssFmtT(left); if (clk.textContent !== t) clk.textContent = t; clk.style.color = now < tn.t0 ? '' : col; }
    if (bar){ bar.style.transform = `scaleX(${1 - k})`; bar.style.backgroundColor = col; }
    const g = el.querySelector('.ss-gsc b'); if (g && g.textContent !== String(v.ok)){ g.textContent = v.ok; g.animate([{scale:'1.4', easing:'cubic-bezier(.34,1.7,.64,1)'}, {scale:'1'}], {duration:420}); const h = el.querySelector('.ss-ghits'); if (h) h.innerHTML = Array.from({length: Math.min(30, v.ok)}, () => `<i>${ssI('ok', 3)}</i>`).join(''); }
  }
  // controle: o Pular diz quantos pulos restam; o Desfazer diz o que vai desfazer
  if (el.classList.contains('ss-k-ctl')){
    const cur = v.Q.length ? tn.q[v.Q[0]] : null, encNo = !!(cur && cur.s === 'enc' && G.cfg.encSkip !== 'yes'), left = ssSkipsLeft(v), last = tn.lr && v.Q.length === 1;
    const sk = el.querySelector('.ss-kb-sk'), un = el.querySelector('.ss-kb-un'), run = tn.st === 'go' && now >= tn.t0 && now < ssTEnd(tn, v) && !v.out;
    const skTxt = encNo ? 'Encomenda: sem pular' : left <= 0 ? 'Sem pulos' : 'Pular', skSub = encNo || left <= 0 ? '' : last ? 'é a última' : left !== Infinity ? `${left} ${left === 1 ? 'restante' : 'restantes'}` : tn.lr ? 'vai para o fim da lista' : '';
    if (sk){ sk.classList.toggle('lock', encNo || left <= 0 || last); const b = sk.querySelector('b'), s = sk.querySelector('small'); if (b.textContent !== skTxt) b.textContent = skTxt; if (s.textContent !== skSub) s.textContent = skSub; }
    el.querySelectorAll('.ss-kb-ok,.ss-kb-fo,.ss-kb-sk').forEach(b => b.disabled = !run);
    if (un){ const lg = ssLogNow(), on = !!lg.length && run; un.disabled = !on; const lx = on ? v.done[v.done.length - 1] : null, t = lx ? `${tn.q[lx.i].w} · ${SS_RN[lx.r]}` : 'nada ainda'; const s = un.querySelector('small'); if (s.textContent !== t) s.textContent = t; }
    const lrl = el.querySelector('.ss-lrl'); if (lrl){ const h = ssLrListHTML(tn, v, now >= tn.t0); if (lrl._h !== h){ lrl._h = h; lrl.innerHTML = h; } }
  }
  if (el.classList.contains('ss-k-head')){
    const z = el.querySelector('.z-s em'); if (z){ const left = ssSkipsLeft(v), t = left <= 0 ? 'Sem pulos' : left !== Infinity ? `Pular · ${left}` : 'Pular'; if (z.textContent !== t) z.textContent = t; }
    el.querySelector('.ss-zones').classList.toggle('off', G.cfg.gest !== 'halves'); el.querySelector('.ss-pile') && el.querySelector('.ss-pile').classList.toggle('tall', G.cfg.gest !== 'halves');
  }
}
/* Rajada: a lista da vez (no controle e no telão) */
function ssLrListHTML(tn, v, open){
  const last = {}; v.done.forEach(x => last[x.i] = x.r); const cur = v.Q[0], ok = v.done.filter(x => x.r === 'o').length;
  return `<h6><span>Lista da vez</span><span>${ok} de ${tn.q.length}</span></h6><div class="ss-lrg">${tn.q.map((o, i) => { const r = last[i], isCur = i === cur && open && tn.st === 'go';
    const st = r === 'o' ? 'o' : r === 'f' ? 'f' : r === 's' ? 's' : ''; return `<div class="ss-lri ${isCur ? 'cur' : st}"><span class="n">${r === 'o' ? ssI('ok', 3) : r === 'f' ? ssI('foul', 2.6) : i + 1}</span><span class="w">${open || tn.st !== 'go' ? esc(o.w) : '•••'}</span></div>`; }).join('')}</div>`;
}

/* ---------- marcar (só no aparelho de quem marca) ---------- */
function ssMark(r){
  const tn = G && G.tn; if (!tn || tn.dev !== myId() || tn.st !== 'go') return;
  const now = hostNow(); if (now < tn.t0) return;
  const log = ssLogNow(), v = ssView(tn, log); if (now >= ssTEnd(tn, v) || v.out) return;
  if ((MV.ssBusy || 0) > performance.now()) return;
  if (r === 's'){ const cur = tn.q[v.Q[0]];
    if (cur && cur.s === 'enc' && G.cfg.encSkip !== 'yes'){ ssStg && ssStg.nope('Encomenda não pode ser pulada'); ssBuzz([30, 40, 30]); return; }
    if (ssSkipsLeft(v) <= 0){ ssStg && ssStg.nope('Acabaram os pulos'); ssBuzz([30, 40, 30]); return; }
    if (tn.lr && v.Q.length === 1){ ssStg && ssStg.nope('É a última da lista'); return; } }
  MV.ssBusy = performance.now() + (r === 'f' ? 380 : 260);
  ssBuzz(r === 'o' ? 30 : r === 's' ? 15 : [40, 40, 60]);
  ssSetLog(log + r);
}
function ssUndo(){ const tn = G && G.tn; if (!tn || tn.dev !== myId() || tn.st !== 'go') return; const log = ssLogNow(); if (!log) return; ssSetLog(log.slice(0, -1)); }
function ssSetLog(nl){ const tn = G.tn, v = Math.max(SSL.id === tn.id ? SSL.v : 0, tn.lv || 0) + 1; SSL.id = tn.id; SSL.log = nl; SSL.v = v;
  act({t:'ssLog', id: tn.id, log: nl, v}); if (NET.role !== 'host') ssPlaySync(); }
/* quem marca reenvia sozinho se a marca não chegou (a fila do app já reenvia; isto cobre a troca de conexão) */
setInterval(() => { if (!G || G.mode !== 'senha' || !G.tn || NET.role !== 'guest' || SSL.id !== G.tn.id || SSL.v <= (G.tn.lv || 0)) return; if (Date.now() - (SSL.at || 0) > 2500){ SSL.at = Date.now(); act({t:'ssLog', id: G.tn.id, log: SSL.log, v: SSL.v}); } }, 1000);

/* ---------- gestos na testa: metades, toques ou inclinar; segurar = anular ---------- */
let ssPd = null, ssTapT = 0, ssRingEl = null, ssTiltOn = false, ssArmed = true, ssTiltBase = null;
function ssGestOn(el){
  const st = el.querySelector('.ss-st');
  st.addEventListener('pointerdown', e => {
    if (!G || !G.tn || G.tn.st !== 'go' || hostNow() < G.tn.t0 || e.target.closest('button')) return;
    const r = st.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    ssPd = {x, y, side: x > r.width / 2 ? 'o' : 's', done: false};
    if (G.cfg.gest === 'halves'){ const h = st.querySelector(x > r.width / 2 ? '.ss-half.r' : '.ss-half.l'); h.getAnimations().forEach(a => a.cancel()); h.animate([{opacity:0}, {opacity:1}], {duration:120, fill:'forwards'}); ssPd.h = h; }
    ssHoldStart(st, x, y);
  });
  if (G.cfg.gest === 'tilt') ssTiltStart();
}
function ssGestOff(){ ssPd = null; if (ssTiltOn){ ssTiltOn = false; removeEventListener('deviceorientation', ssTilt); } }
function ssHoldStart(st, x, y){ const r = st.getBoundingClientRect(), R0 = Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y)) + 30;
  ssRingEl = document.createElement('div'); ssRingEl.className = 'ss-hold'; ssRingEl.style.setProperty('--hx', x + 'px'); ssRingEl.style.setProperty('--hy', y + 'px'); ssRingEl.style.setProperty('--ss-hr', R0 + 'px'); st.append(ssRingEl);
  ssRingEl._R = R0; ssRingEl.animate([{opacity:0}, {opacity:0, offset:.2}, {opacity:1, offset:.45}, {opacity:1}], {duration:700, fill:'forwards'});
  const pd = ssPd; pd.anim = ssRingEl.animate([{'--ss-hr':R0 + 'px'}, {'--ss-hr':R0 + 'px', offset:.2, easing:'cubic-bezier(.55,0,.85,.4)'}, {'--ss-hr':'34px'}], {duration:700, fill:'forwards'});
  pd.anim.onfinish = () => { if (ssPd === pd && !pd.done){ pd.done = true; clearTimeout(ssTapT); ssTapT = 0; const h = ssRingEl; ssRingEl = null; ssMark('f'); ssHoldBurst(h); ssHalfOut(pd.h); } }; }
function ssHoldBurst(h){ if (!h) return; h.getAnimations().forEach(a => a.cancel()); h.style.opacity = 1;
  h.animate([{'--ss-hr':'34px', easing:'cubic-bezier(.5,0,.75,0)'}, {'--ss-hr':'0px', offset:.3, easing:'cubic-bezier(.2,.8,.3,1)'}, {'--ss-hr':h._R + 'px'}], {duration:620, fill:'forwards'});
  h.animate([{opacity:1}, {opacity:1, offset:.35}, {opacity:0}], {duration:620, fill:'forwards'}).onfinish = () => h.remove(); }
function ssRingOut(){ const r = ssRingEl; ssRingEl = null; if (!r) return; const hr = getComputedStyle(r).getPropertyValue('--ss-hr'), o = getComputedStyle(r).opacity; r.getAnimations().forEach(a => a.cancel());
  r.animate([{'--ss-hr':hr, opacity:o}, {'--ss-hr':r._R + 'px', opacity:0}], {duration:240, easing:'cubic-bezier(.2,.8,.3,1)', fill:'forwards'}).onfinish = () => r.remove(); }
function ssHalfOut(h){ if (!h) return; const o = getComputedStyle(h).opacity; h.getAnimations().forEach(a => a.cancel()); h.animate([{opacity:o}, {opacity:0}], {duration:380, fill:'forwards'}); }
addEventListener('pointerup', () => { if (!ssPd) return; const p = ssPd; ssPd = null; if (p.anim) p.anim.cancel(); ssRingOut(); ssHalfOut(p.h); if (p.done || !G || !G.tn) return;
  const gest = G.cfg.gest;
  if (gest === 'halves') ssMark(p.side);
  else if (gest === 'taps' || (gest === 'tilt' && G.cfg.tiltTaps)){ const one = G.cfg.tap1 === 'ok' ? 'o' : 's', two = one === 'o' ? 's' : 'o';
    if (ssTapT){ clearTimeout(ssTapT); ssTapT = 0; ssMark(two); } else ssTapT = setTimeout(() => { ssTapT = 0; ssMark(one); }, 300); } });
addEventListener('pointercancel', () => { if (ssPd){ if (ssPd.anim) ssPd.anim.cancel(); ssHalfOut(ssPd.h); } ssPd = null; ssRingOut(); });
/* inclinar: para baixo = acertou, para cima = pular; precisa voltar ao centro antes da próxima */
async function ssTiltStart(){
  try{ if (window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission){ const r = await DeviceOrientationEvent.requestPermission(); if (r !== 'granted') return; } }catch(_){ }
  if (ssTiltOn) return; ssTiltOn = true; ssTiltBase = null; ssArmed = true; addEventListener('deviceorientation', ssTilt);
}
function ssTilt(e){ const land = Math.abs((screen.orientation && screen.orientation.angle) || window.orientation || 0) === 90, v = land ? e.gamma : e.beta; if (v == null || !G || !G.tn) return;
  if (G.tn.st !== 'go' || hostNow() < G.tn.t0){ ssTiltBase = v; return; } if (ssTiltBase == null) ssTiltBase = v;
  const a = Math.max(-80, Math.min(80, v - ssTiltBase)), S0 = G.cfg.sens;
  if (ssArmed && Math.abs(a) >= S0){ ssArmed = false; ssMark(a > 0 ? 'o' : 's'); } else if (!ssArmed && Math.abs(a) < S0 * .4) ssArmed = true; }
/* tela cheia e celular deitado (Android). No iPhone as páginas não podem: a dica "Deite o celular" cobre o caso */
async function ssFull(on){
  try{
    if (on){ if (!document.fullscreenElement && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen({navigationUI:'hide'}); try{ await screen.orientation.lock('landscape'); }catch(_){} }
    else if (document.fullscreenElement && MV.ssFs){ try{ screen.orientation.unlock(); }catch(_){} await document.exitFullscreen(); }
    MV.ssFs = on;
  }catch(_){}
}
document.addEventListener('click', e => {
  const t = e.target.closest('#ssPlay [data-ssk], #ssPlay [data-ss]'); if (!t || t.disabled) return;
  const k = t.dataset.ssk, a = t.dataset.ss;
  if (k === 'u') return ssUndo();
  if (k){ if (t.classList.contains('lock')){ ssMark('s'); t.animate([{translate:'0 0'}, {translate:'-8px 0'}, {translate:'6px 0'}, {translate:'-3px 0'}, {translate:'0 0'}], {duration:360}); return; } return ssMark(k); }
  if (a === 'full') return ssFull(!document.fullscreenElement);
  if (a === 'endturn') confirmBox({title:'Encerrar a vez agora?', text:'O que já foi marcado vale; a vez vai para a conferência.', ok:'Encerrar', no:'Voltar', warn:true, onOk: () => act({t:'ssEndTurn'})});
});

/* ---------- Super Senha: telas do celular (dentro de .mode) ---------- */
function ssPresets(m){
  return m === 'lr' ? [['lclassic', 'Clássica', 'list', '#ffad2a', '8 palavras, 60 s, bônus 2', {lrN:8, lrTime:60, lrBonus:2, fmt:'teams', diff:[1, 2], skipMode:'free', tBonus:false}],
    ['marathon', 'Maratona', 'clock', '#5aa9ff', '12 palavras, 90 s, bônus 3', {lrN:12, lrTime:90, lrBonus:3, fmt:'teams', diff:[1, 2, 3], skipMode:'free'}],
    ['kids', 'Para crianças', 'smile', '#3ddc84', '5 fáceis, 60 s, nada desconta', {lrN:5, lrTime:60, lrBonus:1, diff:[1], skipMode:'free', foulPts:0, tBonus:false}],
    ['lbag', 'Lista da mesa', 'bag', '#b993ff', 'Listas tiradas do saco preto', {lrN:6, lrTime:60, src:['bag'], bagN:4, judge:'vote'}],
    ['custom', 'Personalizado', 'pencil', '#8a867f', 'Acende quando você mexe', {}]]
  : [['classic', 'Clássico', 'users', '#ffad2a', 'Duplas, 60 s, pulos livres', {fmt:'teams', tsize:2, time:60, skipMode:'free', endm:'turns', turns:2, tBonus:false, src:['app', 'dic'], rounds:false, enc:false, foulPts:0}],
    ['rapid', 'Rapidinha', 'bolt', '#5aa9ff', '45 s; acerto +3 s, pulo −2 s', {fmt:'teams', tsize:2, time:45, tBonus:true, tOk:3, tSkip:2, tFoul:5, skipMode:'free', endm:'turns', turns:1, src:['app', 'dic'], rounds:false, enc:false}],
    ['bag', 'Saco preto', 'bag', '#b993ff', 'Só palavras da mesa, com voto', {fmt:'teams', tsize:2, time:60, src:['bag'], bagN:4, judge:'vote', rounds:false, enc:true, skipMode:'free', endm:'turns', turns:2}],
    ['three', 'Três rodadas', 'mask', '#3ddc84', 'Fala livre, uma palavra, mímica', {fmt:'teams', tsize:2, time:60, src:['bag'], bagN:5, rounds:true, rSame:true, enc:false, skipMode:'free', endm:'turns', turns:1}],
    ['rr', 'Todos com todos', 'swap', '#ff8fb1', 'Cada dupla joga uma vez', {fmt:'rr', rrrole:2, rrpts:'b', time:45, src:['app', 'dic'], rounds:false, enc:false, endm:'turns', turns:1}],
    ['custom', 'Personalizado', 'pencil', '#8a867f', 'Acende quando você mexe', {}]];
}
/* peças dos ajustes (no estilo do app: .mgroup/.mrow/.mdesc, seg e stepper) */
const ssSeg = (k, opts, cur) => seg('ss:' + k, opts.map(([v, l]) => [String(v), l]), String(cur));
const ssRow = (label, ctl, col, sub) => `<div class="mrow ${col ? 'col' : ''}" data-ssrow><span>${label}${sub ? `<small class="ss-sub">${sub}</small>` : ''}</span>${ctl}</div>`;
const ssDesc = t => `<div class="mdesc">${t}</div>`;
const SS_LAB = {foulPts: v => v ? v + ' pt' : 'só anula', bagPen: v => v ? v + ' pt' : 'nada', encLost: v => v ? v + ' pt' : 'nada', tSkip: v => v ? v + ' s' : 'nada', tFoul: v => v ? v + ' s' : 'nada', lrBonus: v => v ? v + ' pt' : 'nada', skipPts: v => v + ' pt', encPts: v => v + ' pt'};
const SS_STEP = {turns:1, goal:5, time:10, tOk:1, tSkip:1, tFoul:1, skips:1, skipPts:1, foulPts:1, sens:5, bagN:1, bagT:30, bagPen:1, encN:1, encPts:1, encLost:1, lrN:1, lrTime:15, lrBonus:1};
const SS_UNIT = {time:' s', tOk:' s', lrTime:' s', bagT:' s', sens:'°'};
const ssStep = k => { const v = G.cfg[k], txt = SS_LAB[k] ? SS_LAB[k](v) : v + (SS_UNIT[k] || ''); return `<div class="mstep"><button class="sbtn press" data-ssc="${k}" data-d="-1" aria-label="Menos">−</button><b>${txt}</b><button class="sbtn press" data-ssc="${k}" data-d="1" aria-label="Mais">+</button></div>`; };
const ssTg = k => tg(`data-sst="${k}"`, G.cfg[k]);
const ssSec = (t, html) => `<div class="mgt">${t}</div><div class="mgroup">${html}</div>`;
function ssRolesBox(){
  const c = G.cfg, lr = c.mode === 'lr', room = c.room === 'on', tvw = lr || c.where === 'tv', R = [];
  const r = (col, ic, b, t) => R.push(`<div class="ss-role" style="--rc:${col}"><i>${ssI(ic, 2)}</i><div><b>${b}</b><span>${t}</span></div></div>`);
  r('#5aa9ff', 'tv', 'Telão (se tiver)', lr ? 'Mostra a palavra da vez e a lista. No fim, o que foi acertado, pulado e o que não deu tempo.' : tvw ? 'Mostra a palavra em tamanho grande e o que já saiu.' : 'Mostra a mesma carta da testa e o que já saiu, para a mesa acompanhar.');
  if (tvw) r('#ffad2a', 'user', 'Quem adivinha', room ? 'Senta de costas para a TV. O celular dele só mostra o tempo e os acertos; a palavra nunca aparece.' : 'Senta de costas para a TV e não segura nada.');
  else r('#ffad2a', 'user', 'Quem adivinha', 'Segura o celular da vez na testa e marca com gestos.');
  const ctl = c.who === 'opp' ? 'Um adversário sorteado a cada vez' : tvw ? 'Quem dá a dica' : null;
  if (ctl) r('#3ddc84', 'hand', ctl, `Usa o ${room && c.who === 'opp' ? 'próprio celular' : 'celular da vez'} como controle: vê a palavra${lr ? ' e a lista' : ''} e toca em Acertou, Pular ou Anular. Pode desfazer o último toque.`);
  if (!room) r('#b993ff', 'phone', 'Só este celular', tvw ? 'Passa de mão em mão: a cada vez fica com quem dá a dica.' : 'Passa de mão em mão: a cada vez vai para a testa de quem adivinha.');
  else { const dv = {host:'o do anfitrião', player: tvw ? 'o de quem dá a dica' : 'o de quem adivinha', pick:'o que o anfitrião escolher antes de cada vez'}[c.dev];
    if (c.who !== 'opp') r('#b993ff', 'phone', 'Celular da vez', `É ${dv}. Quem joga sem celular usa o do anfitrião.`);
    r('#8a867f', 'users', 'Celulares do resto da mesa', c.others === 'all' ? 'Acompanham a palavra, o tempo e o placar ao vivo. Escrevem o saco preto, votam e mandam encomendas.' : 'Ficam numa tela de espera. Só acendem para o saco preto, as votações e as encomendas.');
    r('#ff8fb1', 'host', 'Anfitrião', 'Em qualquer celular dele: encerrar a vez, corrigir pontos e pular a vez.'); }
  return `<div class="ss-roleh">O que cada um faz</div><div class="ss-rolel">${R.join('')}</div>`;
}
function ssPlayersBox(){
  const c = G.cfg, room = c.room === 'on', L = ssNames(), on = gPlayers();
  G.cards = G.cards || {}; L.forEach(n => { G.cards[n.id] = {id: n.id, name: n.name, icon: n.icon, accent: n.accent}; }); // avatar dos nomes da lista
  return `${room ? `<div class="ss-inroom"><span>Na sala</span><div>${on.map(r => `<span class="ss-pchip">${avChip(r.id)}<b>${esc(r.name || 'Jogador')}</b></span>`).join('')}</div></div>` : ''}
    <div class="ss-nmh"><span>${room ? 'Sem celular' : 'Quem joga'}<small class="ss-sub">${room ? 'jogam pelo celular do anfitrião' : 'a lista fica salva neste aparelho'}</small></span>${L.length ? `<span class="ss-nmall"><button class="lnk press" data-ss="nmall">Todos</button><button class="lnk press" data-ss="nmnone">Nenhum</button></span>` : ''}</div>
    <div class="ss-nml">${L.map((n, i) => `<div class="ss-nm ${n.on ? 'on' : ''}"><button class="ss-nmck press" data-ss="nmtg" data-i="${i}" role="checkbox" aria-checked="${!!n.on}" aria-label="Joga">${ssI('ok', 3)}</button>${avChip(n.id)}<b>${esc(n.name)}</b><button class="ss-nmx press" data-ss="nmdel" data-i="${i}" aria-label="Tirar ${esc(n.name)}">${ssI('x', 2.4)}</button></div>`).join('')}</div>
    <form class="ss-addf" data-ssf="name"><input id="ssNmIn" maxlength="18" placeholder="Nome de quem joga" autocomplete="off"><button class="nbtn press" type="submit">${ssI('plus', 2.4)}Pôr</button></form>`;
}
function ssSetupHTML(){
  const host = NET.role === 'host', c = G.cfg, lr = c.mode === 'lr';
  if (!host) return `${mHead('Preparação', 'o anfitrião ajusta as regras')}<div class="mb">${loungeHTML('senha')}</div><div class="mf"><span class="mwait">O anfitrião começa</span></div>`;
  const fit = ssBankFit(c), avail = fit ? fit.length : null, used = ssUsed().length, bag = c.src.includes('bag'), bagOnly = bag && c.src.length === 1;
  const est = ssEst();
  return `${mHead('Super Senha', 'preparação')}<div class="mb ss-setup">
    <div class="mgt">Jogo</div><div class="ss-gpick">${[['nt', 'Carta na Testa', 'card', 'Uma palavra por vez, até o tempo acabar'], ['lr', 'Rajada', 'list', 'Uma lista fixa por vez; pular só gira dentro dela']].map(([v, n, ic, d]) => `<button class="ss-gp press" data-ss="mode" data-v="${v}" aria-pressed="${c.mode === v}"><i>${ssI(ic, 2)}</i><b>${n}</b><small>${d}</small></button>`).join('')}</div>
    <div class="mgt">Regras prontas</div><div class="ss-presets">${ssPresets(c.mode).map(([k, n, ic, col, d]) => `<button class="ss-pset press" data-ss="preset" data-v="${k}" aria-pressed="${c.preset === k}" style="--pc:${col}"><span class="ss-pi"><i>${ssI(ic, 2.1)}</i>${n}</span><small>${d}</small></button>`).join('')}</div>
    ${ssSec('Jogadores', ssPlayersBox())}
    ${ssSec('Celulares e telão', (lr ? '' : ssRow('Onde fica a palavra', ssSeg('where', [['head', 'Na testa'], ['tv', 'No telão']], c.where), 1) + ssDesc(c.where === 'head' ? 'O celular vai na testa de quem adivinha.' : 'Quem adivinha fica de costas para a TV; quem dá a dica segura o celular.')
      + ssRow('Carta', ssSeg('look', [['pile', 'Pilha de cartas'], ['plate', 'Letreiro']], c.look), 1) + ssDesc(c.look === 'pile' ? 'Cartas de papel com a categoria na faixa. Acertou: voa para o placar. Pular: volta para o fundo. Anular: leva o carimbo e despenca.' : 'Placa de letreiro com lâmpadas na borda. Acertou: gira para cima. Pular: gira de lado. Anular: a placa cai e outra desce.'))
      + ssRow('Celulares', ssSeg('room', [['off', 'Só este'], ['on', 'Sala com celulares']], c.room), 1)
      + (c.room === 'on' ? ssRow('Celular da vez', ssSeg('dev', [['host', 'Anfitrião'], ['player', 'De quem joga'], ['pick', 'Escolhido']], c.dev), 1, 'o que mostra a palavra e marca')
        + ssRow('Quem marca', ssSeg('who', [['self', c.where === 'tv' || lr ? 'Quem dá a dica' : 'Quem adivinha'], ['opp', 'Adversário']], c.who), 1)
        + ssRow('Celulares da mesa', ssSeg('others', [['all', 'Acompanham tudo'], ['need', 'Só o preciso']], c.others), 1) : '')
      + ssRolesBox())}
    ${ssSec('Formato', ssRow('Como a mesa joga', ssSeg('fmt', [['teams', 'Equipes'], ['rr', 'Todos com todos'], ['solo', 'Cada um por si']], c.fmt), 1)
      + (c.fmt === 'teams' ? ssRow('Tamanho das equipes', ssSeg('tsize', [[2, 'Duplas'], [3, 'Trios'], [4, 'De 4']], c.tsize), 1) + ssRow('Montar equipes', ssSeg('tmake', [['s', 'Sorteio'], ['m', 'À mão']], c.tmake), 1)
        + (c.tmake === 's' ? ssRow('Sorteio', ssSeg('tdraw', [['one', 'Um por um'], ['all', 'Tudo de vez']], c.tdraw), 1) : '') + ssRow('Quem adivinha na equipe', ssSeg('tguess', [['r', 'Rodízio'], ['s', 'Sorteio']], c.tguess), 1) : '')
      + (c.fmt === 'rr' ? ssRow('Papéis', ssSeg('rrrole', [[2, 'Ida e volta'], [1, 'Só ida']], c.rrrole), 1) + ssDesc(+c.rrrole === 2 ? 'Cada dupla joga duas vezes: cada um adivinha uma.' : 'Cada dupla joga uma vez.') + ssRow('Ponto vai para', ssSeg('rrpts', [['b', 'Os dois'], ['g', 'Quem adivinha']], c.rrpts), 1) : '')
      + (c.fmt === 'solo' ? ssRow('Quem dá a dica', ssSeg('sgive', [['all', 'Todos'], ['nx', 'Vizinho'], ['rd', 'Sorteado']], c.sgive), 1) + (c.sgive !== 'all' ? ssRow('Quem deu a dica também pontua', ssTg('giverPts')) : '') : ''))}
    ${ssSec('Fim da partida', ssRow('Termina', ssSeg('endm', [['turns', 'Por vezes'], ['goal', 'Por pontos'], ['both', 'O que vier antes']], c.endm), 1)
      + (c.endm !== 'goal' ? ssRow('Vezes de cada um', ssStep('turns')) : '') + (c.endm !== 'turns' ? ssRow('Meta de pontos', ssStep('goal')) + ssDesc('Quem chega à meta dispara a última rodada: todos jogam o mesmo número de vezes e os pontos continuam contando. Ganha quem tiver mais.') : ''))}
    ${ssSec('A vez', (lr ? ssRow('Palavras na lista', ssStep('lrN')) + ssRow('Tempo', ssStep('lrTime')) + ssRow('Lista completa dá', ssStep('lrBonus'), 0, 'bônus para quem acerta todas') : ssRow('Tempo', ssStep('time')))
      + ssRow('Tempo extra', ssTg('tBonus'), 0, 'acerto dá tempo, erro tira') + (c.tBonus ? ssRow('Cada acerto dá', ssStep('tOk')) + ssRow('Cada pulo tira', ssStep('tSkip')) + ssRow('Cada anulada tira', ssStep('tFoul')) : '')
      + ssRow('Pulos', ssSeg('skipMode', [['free', 'Livres'], ['lim', 'Limitados'], ['cost', 'Custam ponto']], c.skipMode), 1) + (lr && c.skipMode === 'free' ? ssDesc('Pular passa para a próxima da lista; a pulada volta na próxima volta.') : '')
      + (c.skipMode === 'lim' ? ssRow('Pulos por vez', ssStep('skips')) + ssDesc('O botão Pular mostra quantos ainda restam.') : '') + (c.skipMode === 'cost' ? ssRow('Cada pulo tira', ssStep('skipPts')) : '')
      + (lr ? '' : ssRow('Palavra pulada', ssSeg('skipTo', [['deck', 'Volta ao baralho'], ['out', 'Sai do jogo']], c.skipTo), 1) + ssDesc(c.skipTo === 'deck' ? 'Vai para o fundo e pode sair de novo mais tarde, para qualquer um.' : 'Não sai mais nesta partida.'))
      + ssRow('Anular tira', ssStep('foulPts'), 0, 'quando a dica quebra uma regra'))}
    ${!lr && c.where === 'head' ? ssSec('Controle na testa', ssRow('Gesto', ssSeg('gest', [['halves', 'Metades'], ['taps', 'Toques'], ['tilt', 'Inclinar']], c.gest), 1)
      + ssDesc({halves:'Toque à direita: acertou. À esquerda: pular. Segure: anular.', taps: c.tap1 === 'ok' ? 'Um toque: acertou. Dois toques: pular. Segure: anular.' : 'Um toque: pular. Dois toques: acertou. Segure: anular.', tilt:'Incline para baixo: acertou. Para cima: pular. Segure: anular.'}[c.gest])
      + (c.gest === 'taps' ? ssRow('Um toque é', ssSeg('tap1', [['skip', 'Pular'], ['ok', 'Acertou']], c.tap1), 1) : '')
      + (c.gest === 'tilt' ? ssRow('Sensibilidade', ssStep('sens'), 0, 'quanto inclinar para marcar') + ssRow('Toques valem junto', ssTg('tiltTaps')) : '') + ssRow('Vibrar', ssTg('vib'))) : ''}
    ${lr ? '' : ssSec('Rodadas', ssRow('Regras diferentes por rodada', ssTg('rounds'), 0, 'fala livre, uma palavra, mímica')
      + (c.rounds ? `<div class="ss-rolel">${SS_RULE.map(([n, ic, t], i) => `<div class="ss-role" style="--rc:#3ddc84"><i>${ssI(ic, 2)}</i><div><b>Rodada ${i + 1}: ${n}</b><span>${t}</span></div></div>`).join('')}</div>`
        + ssRow('Mesmas cartas nas três', ssTg('rSame'), 0, 'quem lembra das dicas leva vantagem') + (c.rSame ? ssDesc('A rodada acaba quando as cartas da partida acabam; aí todas voltam para a próxima rodada.') : '') : ''))}
    ${ssSec('Palavras', `<div class="mrow col"><span>Dificuldade</span><div class="ss-chips">${[[1, 'Fáceis', '#3ddc84'], [2, 'Normais', '#ffad2a'], [3, 'Difíceis', '#ff5d6c']].map(([v, n, col]) => `<button class="ss-chip press" data-ss="chip" data-k="diff" data-v="${v}" aria-pressed="${c.diff.includes(v)}" style="--cc:${col}"><i></i>${n}</button>`).join('')}</div></div>`
      + `<div class="mrow col"><span>De onde vêm</span><div class="ss-chips">${[['app', 'Banco do app'], ['dic', 'Dicionário'], ['bag', 'Saco preto']].map(([v, n]) => `<button class="ss-chip press" data-ss="chip" data-k="src" data-v="${v}" aria-pressed="${c.src.includes(v)}"><i></i>${n}</button>`).join('')}</div></div>`
      + `<div class="mrow col"><span class="ss-cath">Categorias<span><button class="lnk press" data-ss="catall">Todas</button><button class="lnk press" data-ss="catnone">Nenhuma</button></span></span><div class="ss-chips">${SS_CATS.map(([id, n, col], i) => `<button class="ss-chip press" data-ss="chip" data-k="cats" data-v="${i}" aria-pressed="${c.cats.includes(i)}" style="--cc:${col}"><i></i>${n}</button>`).join('')}</div></div>`
      + ssDesc('Palavras do saco preto não têm categoria nem dificuldade: entram sempre.') + ssRow('Disponíveis com essa escolha', `<b class="ss-num">${bagOnly ? 'só o saco' : avail == null ? '…' : avail.toLocaleString('pt-BR')}</b>`))}
    ${bag ? ssSec('Saco preto', ssRow('Palavras de cada um', ssStep('bagN')) + ssRow('O saco fecha', ssSeg('bagEnd', [['all', 'Todos prontos'], ['t', 'Por tempo'], ['h', 'Anfitrião']], c.bagEnd), 1)
      + ssDesc({all:'Fecha sozinho quando todos escreveram as suas.', t:'Fecha quando o tempo acabar, com o que tiver entrado.', h:'Fecha quando o anfitrião tocar em Fechar o saco.'}[c.bagEnd]) + (c.bagEnd === 't' ? ssRow('Tempo para escrever', ssStep('bagT')) : '')
      + ssRow('Palavras iguais', ssSeg('bagDup', [['join', 'Juntar numa só'], ['keep', 'Deixar repetir']], c.bagDup), 1) + ssDesc(c.bagDup === 'join' ? 'Duas pessoas mandaram a mesma: vira uma carta só, e as duas contam como escritas.' : 'Cada uma vira uma carta; a palavra pode sair duas vezes.')
      + (bagOnly ? ssRow('Se o saco esvaziar', ssSeg('bagEmpty', [['fill', 'Completa com o banco'], ['end', 'Acaba a rodada']], c.bagEmpty), 1) : '')
      + ssRow('Contestar palavra injusta', ssSeg('judge', [['vote', 'Mesa vota'], ['host', 'Anfitrião'], ['no', 'Não']], c.judge), 1)
      + ssDesc({vote:'No fim da vez, qualquer um pode contestar uma palavra do saco que não foi acertada. A mesa vota em 10 s; quem escreveu não vota.', host:'No fim da vez, o anfitrião decide se a palavra contestada vale.', no:'Toda palavra do saco vale.'}[c.judge])
      + (c.judge !== 'no' ? ssRow('Quem escreveu a derrubada perde', ssStep('bagPen')) : '')) : ''}
    ${lr || c.fmt !== 'teams' ? '' : ssSec('Pimenta', ssRow('Encomendas', ssTg('enc'), 0, 'a equipe em último manda palavras para a que lidera')
      + (c.enc ? ssRow('Quem manda', ssSeg('encWho', [['last', 'Último lugar'], ['once', 'Todos, 1 vez']], c.encWho), 1) + ssRow('Palavras por encomenda', ssStep('encN'))
        + ssRow('Onde entram', ssSeg('encWhere', [['first', 'No começo'], ['mix', 'Misturadas']], c.encWhere), 1) + ssDesc(c.encWhere === 'first' ? 'Todas abrem a vez de quem recebe.' : 'A primeira abre a vez; as outras entram a cada 2 ou 3 cartas.')
        + ssRow('Pular encomenda', ssSeg('encSkip', [['no', 'Não pode'], ['yes', 'Pode']], c.encSkip), 1) + ssDesc(c.encSkip === 'no' ? 'Quem recebe tem que acertar ou anular; o tempo continua correndo.' : 'Pulada conta como perdida e não volta.')
        + ssRow('Encomenda acertada vale', ssStep('encPts')) + ssRow('Perdida dá a quem mandou', ssStep('encLost'), 0, 'pulada, anulada ou sem tempo') : ''))}
    ${ssSec('Repetição', ssRow('Evitar as que já saíram', ssTg('norep')) + (c.norep ? ssRow('Já saíram neste aparelho', `<b class="ss-num">${used.toLocaleString('pt-BR')}</b>`) + `<div class="mrow ss-btns"><button class="nbtn press" data-ss="reset">${ssI('reset', 2.2)}Zerar</button></div>` : ''))}
    ${ssSec('Som', ssRow('Tique-taque no fim', ssTg('tick')))}
    <div class="ss-est"><span>${est[0]}</span><b>${est[1]}</b></div>
    </div><div class="mf"><button class="nbtn press" data-m="end">Sair do modo</button><button class="nbtn pri press" data-ss="start">${bag ? 'Abrir o saco' : 'Começar'}</button></div>`;
}
/* estimativa de duração para a mesa de agora */
function ssEst(){
  const c = G.cfg, P = Math.max(2, (c.room === 'on' ? gPlayers().length : 0) + ssNames().filter(n => n.on).length), tm = c.mode === 'lr' ? c.lrTime : c.time; let turns, label;
  if (c.fmt === 'teams'){ const t = Math.max(2, Math.floor(P / c.tsize)); label = `${P} jogadores · ${t} ${c.tsize === 2 ? 'duplas' : c.tsize === 3 ? 'trios' : 'equipes'}`; turns = P * c.turns; }
  else if (c.fmt === 'rr'){ const pairs = P * (P - 1) / 2; turns = pairs * (+c.rrrole) * c.turns; label = `${P} jogadores · ${pairs} duplas`; }
  else { turns = P * c.turns; label = `${P} jogadores`; }
  let min = Math.round(turns * (tm + 25) / 60);
  if (c.endm !== 'turns'){ const g = Math.round(c.goal / 4 * (c.fmt === 'teams' ? Math.floor(P / c.tsize) : P) * (tm + 25) / 60); min = c.endm === 'goal' ? g : Math.min(min, g); }
  if (c.rounds) min *= 3;
  return [label, `cerca de ${Math.max(1, min)} min`];
}

/* ---------- saco preto ---------- */
const ssBagSVG = () => `<svg class="ss-bagsvg" viewBox="0 0 160 180"><ellipse cx="80" cy="174" rx="56" ry="5" fill="rgba(0,0,0,.25)"/>
  <path d="M54 60C27 78 14 114 18 144c4 22 28 28 62 28s58-6 62-28c4-30-9-66-36-84z" fill="#17171b"/><path d="M44 74c-12 14-18 32-18 50" stroke="rgba(255,255,255,.09)" stroke-width="7" fill="none" stroke-linecap="round"/>
  <g class="ss-mouth" style="transform-origin:80px 62px"><path d="M54 62Q46 42 33 33Q80 22 127 33Q114 42 106 62z" fill="#232329"/><ellipse cx="80" cy="32" rx="47" ry="9" fill="#050506" stroke="#2e2e35" stroke-width="2"/></g>
  <g class="ss-tuft" style="transform-origin:80px 60px;opacity:0"><path d="M70 62Q67 44 56 33Q80 40 104 33Q93 44 90 62z" fill="#232329"/><path d="M62 36q18 6 36 0" stroke="#34343c" stroke-width="2" fill="none"/></g>
  <path class="ss-rope" d="M66 58q14 7 28 0" stroke="#ffad2a" stroke-width="6" fill="none" stroke-linecap="round" pathLength="10" stroke-dasharray="10" stroke-dashoffset="10"/>
  <g class="ss-knot" style="transform-origin:95px 58px;transform:scale(0)"><path d="M95 58q15-12 15 2t-15-2M95 58q-3 13 6 18M95 58q8 10 2 20" stroke="#ffad2a" stroke-width="4.5" fill="none" stroke-linecap="round"/><circle cx="95" cy="58" r="4" fill="#ffad2a"/></g></svg>`;
const ssBagTot = () => Object.values(G.bag || {}).reduce((s, l) => s + l.length, 0);
function ssBagFor(){ const me = myId(), host = NET.role === 'host'; if (G.pl.includes(me) && !(host && MV.ssFor && MV.ssFor !== me)) return me; if (host){ const nd = G.pl.filter(id => !ssHasDev(id)); return nd.includes(MV.ssFor) ? MV.ssFor : nd[0] || null; } return null; }
function ssBagHTML(){
  const c = G.cfg, host = NET.role === 'host', who = ssBagFor(), mine = who ? G.bag[who] || [] : [], shut = !!G.bagShut, tot = ssBagTot(), nodev = G.pl.filter(id => !ssHasDev(id));
  const left = Math.max(0, c.bagN - mine.length), tEnd = G.bagTEnd && !shut ? `<span class="ss-bagt" data-ssclock="${G.bagTEnd}"></span>` : '';
  return `${mHead('Saco preto', 'palavras de todos')}<div class="mb ss-bagm">
    <div class="ss-bagbox" data-k="bagbox"><div class="ss-bagw" data-sig="bag${G.gid}">${ssBagSVG()}<div class="ss-bagmsg"><b>Saco fechado!</b><span>${ssPl2(tot, 'palavra misturada', 'palavras misturadas')}</span></div></div><b class="ss-bagn"><span data-k="bn">${tot}</span><small>no saco</small></b>${tEnd}</div>
    <div class="mstate"><b>${shut ? 'O saco está fechado' : `Escreva ${ssPl2(c.bagN, 'palavra', 'palavras')} ou expressões`}</b><span>${shut ? 'As palavras vão aparecer misturadas nas cartas, com o selo do saco.' : 'Ninguém sabe ainda a própria equipe. Coisas que a mesa consiga adivinhar: um bicho, um objeto, uma pessoa famosa, um ditado.'}</span></div>
    ${host && nodev.length ? `<div class="ss-for"><span>Escrevendo por</span><div>${(G.pl.includes(myId()) ? [myId()] : []).concat(nodev).map(id => `<button class="ss-forb press" data-ss="for" data-id="${esc(id)}" aria-pressed="${id === who}">${avChip(id)}<b>${ssNm(id)}</b><em>${(G.bag[id] || []).length}/${c.bagN}</em></button>`).join('')}</div></div>` : ''}
    ${who && !shut ? `<form class="ss-addf" data-ssf="bag"><input id="ssBagIn" maxlength="30" placeholder="${left ? 'Uma palavra ou expressão' : 'Já pôs as suas'}" autocomplete="off" ${left ? '' : 'disabled'}><button class="nbtn pri press" type="submit" ${left ? '' : 'disabled'}>${ssI('plus', 2.4)}Pôr no saco</button></form><div class="ss-berr" id="ssBagErr"></div>
      <div class="ss-mine">${mine.map((w, i) => `<span>${who === myId() || !host ? esc(w) : '•••'}<button class="press" data-ss="bagdel" data-i="${i}" aria-label="Tirar">${ssI('x', 2.6)}</button></span>`).join('')}</div>` : ''}
    <div class="ss-prog">${G.pl.map(id => { const k = (G.bag[id] || []).length; return `<div class="${k >= c.bagN ? 'done' : ''}">${avChip(id)}<span>${ssNm(id)}</span><span class="ss-dots">${Array.from({length: c.bagN}, (_, i) => `<i class="${i < k ? 'on' : ''}"></i>`).join('')}</span></div>`; }).join('')}</div>
    </div><div class="mf">${host ? (shut ? '<span class="mwait">Misturando as palavras…</span>' : `<button class="nbtn press" data-m="end">Sair do modo</button><button class="nbtn pri press" data-ss="bagclose">Fechar o saco</button>`) : `<span class="mwait">${shut ? 'Misturando as palavras…' : left ? `Faltam ${left}` : 'Suas palavras estão no saco'}</span>`}</div>`;
}
/* fechar: a boca franze, a corda dá a volta, o laço estoura, o saco pula */
function ssBagCloseFx(root, ms){
  const w = root.querySelector('.ss-bagw'); if (!w || w._shut) return; w._shut = 1; const bag = w.querySelector('.ss-bagsvg'); if (!bag) return;
  const d = -Math.min(1700, Math.max(0, ms || 0)), A = (el, k, o) => el && el.animate(k, Object.assign({fill:'forwards'}, o, {delay: (o.delay || 0) + d}));
  A(bag, [{transform:'scale(1)'}, {transform:'scale(1.06,.96)', offset:.5, easing:'cubic-bezier(.34,1.6,.64,1)'}, {transform:'scale(1)'}], {duration:360, fill:'none'});
  A(bag.querySelector('.ss-mouth'), [{transform:'none', easing:'cubic-bezier(.5,0,.3,1.4)'}, {transform:'scale(.26,.62)'}], {duration:420, delay:200});
  A(bag.querySelector('.ss-tuft'), [{opacity:0, transform:'scale(.4,.2)', easing:'cubic-bezier(.34,1.6,.64,1)'}, {opacity:1, transform:'none'}], {duration:440, delay:380});
  A(bag.querySelector('.ss-rope'), [{strokeDashoffset:10}, {strokeDashoffset:0}], {duration:380, delay:640, easing:'cubic-bezier(.5,0,.3,1)'});
  A(bag.querySelector('.ss-knot'), [{transform:'scale(0) rotate(-40deg)', easing:'cubic-bezier(.34,1.9,.64,1)'}, {transform:'scale(1)'}], {duration:420, delay:1000});
  if (ms < 1500){ A(bag, [{transform:'none'}, {transform:'translateY(-18px) rotate(-7deg)', offset:.28, easing:'cubic-bezier(.34,1.6,.64,1)'}, {transform:'translateY(0) rotate(5deg)', offset:.55}, {transform:'rotate(-2deg)', offset:.78}, {transform:'none'}], {duration:760, delay:1180, fill:'none'});
    setTimeout(() => ssSnd('shuf', .7), 200); setTimeout(() => { ssSnd('tick'); ssSnd('pop', .6); }, 1000); setTimeout(() => ssSnd('plop'), 1250); setTimeout(() => ssSnd('done'), 1700); }
  const m = w.querySelector('.ss-bagmsg');
  if (ms < 3600) setTimeout(() => { if (!m.isConnected) return; bag.animate([{opacity:1, easing:'ease-out'}, {opacity:.16, offset:.22}, {opacity:.16, offset:.78, easing:'ease-in'}, {opacity:1}], {duration:2400, delay:120});
    m.animate([{opacity:0, transform:'translate(-50%,-50%) scale(.5)', easing:'cubic-bezier(.34,1.7,.64,1)'}, {opacity:1, transform:'translate(-50%,-50%) scale(1)', offset:.2}, {opacity:1, transform:'translate(-50%,-50%) scale(1)', offset:.8, easing:'ease-in'}, {opacity:0, transform:'translate(-50%,-50%) scale(.9)'}], {duration:2400}); }, Math.max(0, 1700 - (ms || 0)));
}
/* papelzinho que voa até a boca do saco */
function ssSlip(root, from, text){
  const w = root.querySelector('.ss-bagw'); if (!w) return; const host = root.querySelector('.ss-bagbox') || root, R = host.getBoundingClientRect(), b = w.getBoundingClientRect();
  const mx = b.left + b.width / 2 - R.left, my = b.top + b.height * .17 - R.top, s = document.createElement('div'); s.className = 'ss-slip'; s.textContent = text; host.append(s);
  const sx = from.x - R.left - s.offsetWidth / 2, sy = from.y - R.top - s.offsetHeight / 2; s.style.left = sx + 'px'; s.style.top = sy + 'px';
  const dx = mx - sx - s.offsetWidth / 2, dy = my - sy - s.offsetHeight / 2;
  s.animate([{transform:'translate(0,0) rotate(0) scale(1)', easing:'cubic-bezier(.3,.7,.4,1)'}, {transform:`translate(${dx * .55}px,${Math.min(dy, 0) - 50}px) rotate(-14deg) scale(1.05)`, offset:.5, easing:'cubic-bezier(.5,0,.8,.5)'}, {transform:`translate(${dx}px,${dy}px) rotate(8deg) scale(.25)`, opacity:.6}], {duration:720}).onfinish = () => {
    s.remove(); const g = w.querySelector('.ss-bagsvg'); g && g.animate([{transform:'scale(1,1)'}, {transform:'scale(1.08,.9)', offset:.3, easing:'cubic-bezier(.34,1.6,.64,1)'}, {transform:'scale(.97,1.04)', offset:.6}, {transform:'scale(1,1)'}], {duration:520}); ssSnd('plop', .6); };
}

/* ---------- sorteio das equipes ---------- */
function ssDrawPos(){ // quem já está em qual equipe, pelo relógio do sorteio (todos os aparelhos veem o mesmo momento)
  const d = G.draw, at = {}; G.teams.forEach((t, i) => t.m.forEach(id => at[id] = i));
  if (d.st !== 'run' || !d.t0) return {at, cur: null, k: d.seq.length};
  const e = hostNow() - d.t0, step = d.mode === 'all' ? 230 : 1900, lead = d.mode === 'all' ? 1200 : 0, k = Math.max(0, Math.min(d.seq.length, Math.floor((e - lead) / step) + (d.mode === 'all' ? 1 : 0)));
  const base = {}; (d.base || []).forEach((m, i) => m.forEach(id => base[id] = i));
  d.seq.forEach(([id], j) => { if (j >= k) { if (base[id] == null) delete at[id]; else at[id] = base[id]; } });
  return {at, cur: d.mode === 'one' && k < d.seq.length ? d.seq[k] : null, k};
}
function ssTeamsHTML(){
  const host = NET.role === 'host', d = G.draw, run = d.st === 'run';
  return `${mHead('Equipes', d.st === 'hand' ? 'montar à mão · arraste' : run ? 'sorteando…' : d.st === 'done' ? 'prontas · arraste para trocar' : 'sorteio')}<div class="mb ss-drawm">
    ${ssDrawBoxHTML()}
    ${host ? `<p class="mdesc ss-dnote">${d.st === 'hand' ? 'Arraste cada jogador para uma equipe.' : 'Depois do sorteio, arraste para trocar alguém de equipe.'}</p>` : ''}
    </div><div class="mf">${host ? (run ? `<button class="nbtn press" data-ss="drawskip">Pular a animação</button>` :
      d.st === 'done' || d.st === 'hand' ? `<button class="nbtn press" data-ss="drawgo" data-v="${G.cfg.tdraw}" data-redo="1">${d.st === 'hand' ? 'Sortear' : 'Refazer'}</button><button class="nbtn pri press" data-ss="teamsok">Começar</button>`
      : `<button class="nbtn press" data-ss="drawgo" data-v="${G.cfg.tdraw === 'one' ? 'all' : 'one'}">${G.cfg.tdraw === 'one' ? 'Tudo de vez' : 'Um por um'}</button><button class="nbtn pri press" data-ss="drawgo" data-v="${G.cfg.tdraw}">Sortear</button>`)
      : `<span class="mwait">${run ? 'Sorteando…' : 'O anfitrião monta as equipes'}</span>`}</div>`;
}
/* animação do sorteio: o destaque passa pela mesa e cai em quem foi sorteado; o avatar voa em arco até a equipe */
let ssDrawSeen = '';
function ssDrawAnim(root){
  const d = G.draw; if (!d || d.st !== 'run' || !d.t0) return; const sig = d.n + ':' + G.gid; const box = root.querySelector('.ss-draw'); if (!box || box._sig === sig) return; box._sig = sig;
  const t0 = d.t0, step = d.mode === 'all' ? 230 : 1900, lead = d.mode === 'all' ? 1200 : 0;
  if (d.mode === 'all'){ const e0 = hostNow() - t0; if (e0 < lead){ box.querySelectorAll('.ss-dpool .ss-dv .mav').forEach((m, i) => m.animate([{transform:'none'}, {transform:'translateY(-9px) scale(1.12) rotate(-6deg)', offset:.25, easing:'cubic-bezier(.34,1.6,.64,1)'}, {transform:'none', offset:.5}, {transform:'translateY(-6px) rotate(5deg)', offset:.72}, {transform:'none'}], {duration:560, delay:(i % 8) * 50, iterations:2})); for (let i = 0; i < 10; i++) setTimeout(() => ssSnd('flip', .6), i * 95); } }
  d.seq.forEach(([id, t], j) => { const at = t0 + lead + j * step + (d.mode === 'one' ? 1300 : 0), wait = at - hostNow(); if (wait < -200) return;
    if (d.mode === 'one'){ // a roleta: o destaque passa por quem ainda está na mesa
      const rs = at - 1300 - hostNow(); if (rs > -100) for (let i = 0; i < 9; i++) setTimeout(() => { const pool = [...box.querySelectorAll('.ss-dpool .ss-dv')]; pool.forEach(x => x.classList.add('dim')); const x = i === 8 ? box.querySelector(`.ss-dpool [data-dv="${CSS.escape(id)}"]`) : pick(pool); if (x){ x.classList.remove('dim'); x.classList.add('hi'); setTimeout(() => x.classList.remove('hi'), i === 8 ? 600 : 110); } ssSnd('tick', .5 + i / 18); }, Math.max(0, rs) + 45 * i + 190 * Math.pow(i / 9, 2.2) * 4);
    }
    setTimeout(() => { if (!box.isConnected) return; box.querySelectorAll('.ss-dv.dim').forEach(x => x.classList.remove('dim')); ssMoveDv(box, id, t, true); ssSnd('land', .55); }, Math.max(0, wait));
  });
}
function ssMoveDv(box, id, t, arc){
  const el = box.querySelector(`[data-dv="${CSS.escape(id)}"]`), dest = t < 0 ? box.querySelector('.ss-dpool .ss-din') : box.querySelector(`.ss-tbox[data-ssdrop="${t}"] .ss-din`); if (!el || !dest || el.parentElement === dest) return;
  const a = el.getBoundingClientRect(), sibs = [...box.querySelectorAll('.ss-dv')].filter(x => x !== el), before = new Map(sibs.map(x => [x, x.getBoundingClientRect()]));
  dest.append(el); el.style.zIndex = 30; const b = el.getBoundingClientRect(), k = (b.width / el.offsetWidth) || 1, dx = (a.left - b.left) / k, dy = (a.top - b.top) / k; // no telão a cena pode estar reduzida
  el.animate(arc ? [{transform:`translate(${dx}px,${dy}px) scale(1.15)`, easing:'cubic-bezier(.3,.6,.4,1)'}, {transform:`translate(${dx * .45}px,${dy * .45 - 46}px) scale(1.3)`, offset:.45, easing:'cubic-bezier(.5,0,.6,1)'}, {transform:'translate(0,-4px) scale(.92)', offset:.82, easing:'cubic-bezier(.34,1.6,.64,1)'}, {transform:'none'}]
    : [{transform:`translate(${dx}px,${dy}px)`, easing:'cubic-bezier(.34,1.25,.64,1)'}, {transform:'none'}], {duration: arc ? 760 : 520}).onfinish = () => { el.style.zIndex = ''; };
  sibs.forEach(x => { const p = before.get(x), q = x.getBoundingClientRect(), ex = (p.left - q.left) / k, ey = (p.top - q.top) / k; if (Math.abs(ex) + Math.abs(ey) > .5) x.animate([{transform:`translate(${ex}px,${ey}px)`, easing:'cubic-bezier(.34,1.25,.64,1)'}, {transform:'none'}], {duration:520}); });
  const tb = dest.closest('.ss-tbox'); if (tb){ setTimeout(() => tb.animate([{transform:'scale(1)', easing:'cubic-bezier(.34,1.6,.64,1)'}, {transform:'scale(1.05)', offset:.35}, {transform:'scale(1)'}], {duration:460}), arc ? 640 : 300);
    const em = tb.querySelector('h6 em'); if (em) em.textContent = tb.querySelectorAll('.ss-dv').length; }
}
/* arrastar (anfitrião): leva qualquer um para outra equipe ou de volta para a mesa */
let ssDG = null;
document.addEventListener('pointerdown', e => { const dv = e.target.closest('.mode .ss-draw .ss-dv'); if (!dv || NET.role !== 'host' || !G || G.mode !== 'senha' || G.phase !== 'teams' || G.draw.st === 'run') return; ssDG = {dv, x: e.clientX, y: e.clientY, on: false}; });
addEventListener('pointermove', e => { if (!ssDG) return; const D = ssDG;
  if (!D.on){ if (Math.hypot(e.clientX - D.x, e.clientY - D.y) < 6) return; D.on = true; D.g = document.createElement('div'); D.g.className = 'ss-dghost'; D.g.innerHTML = D.dv.innerHTML; document.body.append(D.g); D.dv.classList.add('lift'); ssSnd('tick'); }
  e.preventDefault(); D.g.style.left = e.clientX + 'px'; D.g.style.top = e.clientY + 'px';
  const over = document.elementsFromPoint(e.clientX, e.clientY).map(x => x.closest && x.closest('[data-ssdrop]')).find(Boolean) || null;
  document.querySelectorAll('.ss-tbox.dov').forEach(b => b !== over && b.classList.remove('dov'));
  if (over && over.classList.contains('ss-tbox') && !over.classList.contains('dov')){ over.classList.add('dov'); ssSnd('tick', .5); } D.over = over; }, {passive:false});
addEventListener('pointerup', () => { if (!ssDG) return; const D = ssDG; ssDG = null; if (!D.on) return; D.dv.classList.remove('lift'); document.querySelectorAll('.ss-tbox.dov').forEach(b => b.classList.remove('dov')); D.g.remove();
  if (!D.over) return; const t = +D.over.dataset.ssdrop, id = D.dv.dataset.dv; if (t === ssTeamOf(id) || (t === -1 && ssTeamOf(id) < 0)) return;
  const box = D.dv.closest('.ss-draw'); if (box) ssMoveDv(box, id, t, false); ssSnd('land'); act({t:'ssTeam', id, to: t}); });

/* ---------- antessala: antes de cada vez, quem vai para onde ---------- */
function ssFlowHTML(tn, sz, tv){
  const c = G.cfg, head = c.mode === 'nt' && c.where === 'head', g = tn.g[0], d = tn.d;
  const gT = head ? 'Celular na testa, tela para a mesa' : 'Senta de costas para a TV', dT = head ? `Fica de frente para ${ssNm(g)}` : tv ? 'Pega o celular' : tn.dev === myId() ? 'Pega este celular' : 'Pega o celular da vez';
  const av = id => `<span class="ss-axav" style="--av:${sz}px">${avChip(id)}</span>`;
  return `<div class="ss-axflow" style="--av:${sz}px"><div class="ss-axp ss-axd">${d.length ? av(d[0]) : ''}<small>Dá a dica</small><b>${d.length > 2 ? 'Todos os outros' : d.map(ssNm).join(' e ') || '–'}</b><span class="ss-axtx">${dT}</span></div>
    <div class="ss-axway" aria-hidden="true"><i class="ss-axpu"></i><i class="ss-axpu"></i><i class="ss-axpu"></i><span class="ss-axhd">${svg('<path d="M9 5l7 7-7 7"/>', 2.6)}</span></div>
    <div class="ss-axp ss-axg"><em class="ss-axrg"></em>${av(g)}<small>Adivinha</small><b>${ssNm(g)}</b><span class="ss-axtx">${gT}</span></div></div>`;
}
function ssEncInfo(tn){ const n = tn.q.filter(x => x.s === 'enc').length; if (!n || tn.lr) return ''; const c = G.cfg, from = tn.q.find(x => x.s === 'enc').by;
  const where = c.encWhere === 'mix' ? 'a 1ª vem primeiro, as outras no meio' : n > 1 ? 'vêm primeiro' : 'vem primeiro';
  return `<div class="ss-axenc"><span class="ss-axgift">${ssI('gift', 2.2)}</span><span><b>Encomenda da ${esc(ssKName(from))}</b><small>${ssPl2(n, 'palavra', 'palavras')}, ${where} · acertou: +${c.encPts}${c.encSkip === 'yes' ? '' : ' · não dá para pular'}</small></span></div>`; }
function ssPrepHTML(){
  const tn = G.tn, c = G.cfg, host = NET.role === 'host', me = myId(), mine = tn.dev === me || tn.g.includes(me) || tn.d.includes(me) || host, rule = tn.rule >= 0 ? SS_RULE[tn.rule] : null;
  const devs = c.room === 'on' && c.dev === 'pick' && host ? [me].concat(ssPl().filter(id => ssHasDev(id) && id !== me)) : [];
  return `${mHead(ssTurnTitle(tn), `rodada ${G.round}${tn.lr ? ` · lista de ${tn.q.length}` : ''}`)}<div class="mb ss-prepm"><div class="ss-ax">
    <div class="ss-axtop"><i style="background:${ssTC(tn.k)}"></i><span>${ssTurnTitle(tn)}</span></div>${ssFlowHTML(tn, 66)}
    ${rule ? `<div class="ss-axrule"><i>${ssI(rule[1], 2.2)}</i><span><b>Rodada ${tn.rule + 1}: ${rule[0]}</b><small>${rule[2]}</small></span></div>` : ''}${ssEncInfo(tn)}
    ${devs.length > 1 ? `<div class="ss-for"><span>Qual celular mostra a palavra</span><div>${devs.map(id => `<button class="ss-forb press" data-ss="dev" data-id="${esc(id)}" aria-pressed="${tn.dev === id}">${avChip(id)}<b>${id === me ? 'Este' : ssNm(id)}</b></button>`).join('')}</div></div>`
      : c.room === 'on' ? `<p class="ss-axdev">${ssI('phone', 2)}${tn.dev === me ? 'A palavra vai aparecer <b>neste celular</b>.' : `A palavra vai aparecer no celular de <b>${ssNm(tn.dev)}</b>.`}</p>` : ''}
    </div></div><div class="mf">${host ? `<button class="nbtn press" data-ss="skipturn">Pular esta vez</button>` : ''}${mine ? `<button class="nbtn pri press" data-ss="ready">Estamos prontos</button>` : `<span class="mwait">Esperando a dupla da vez</span>`}</div>`;
}

/* ---------- fim da vez: conferência e contestação ---------- */
const SS_RI = {o:0, s:1, f:2};
function ssVezHTML(){
  const h = G.hist[G.vz.h], c = G.cfg, host = NET.role === 'host', me = myId(), canFix = host || me === h.dev, vt = G.vz.vote, p = ssHPts(h);
  const ok = h.cards.filter(e => e.r === 'o').length, sk = h.cards.filter(e => e.r === 's').length, fo = h.cards.filter(e => e.r === 'f').length, ms = h.cards.filter(e => e.r === 'm').length;
  const row = (e, i) => { const sp = e.s === 'bag' || e.s === 'enc', canCt = sp && e.r !== 'o' && !e.judged && c.judge !== 'no' && !vt && e.r !== 'm';
    const meta = sp ? `<span class="ss-wm">${ssI(e.s === 'bag' ? 'bag' : 'gift', 2.2)}${e.s === 'bag' ? 'Saco preto' : 'Encomenda da ' + esc(ssKName(e.by))}${canCt ? '<button class="lnk ss-ct press" data-ss="contest" data-i="' + i + '">Contestar</button>' : e.judged ? `<b class="ss-vd ${e.x ? 'no' : 'ok'}">${e.x ? 'derrubada' : 'valeu'}</b>` : ''}</span>` : '';
    const voting = vt && vt.i === i;
    return `<div class="ss-wr ${sp ? 'sp' : ''} ${voting ? 'voting' : ''}" data-k="w${i}"><div class="ss-wl"><div class="ss-wcol"><span class="ss-w ${e.x ? 'x' : ''}">${esc(e.w)}</span>${meta}</div>
      ${e.r === 'm' ? `<span class="ss-miss">não deu tempo</span>` : `<div class="ss-tri ${canFix ? '' : 'ro'}" style="--ti:${SS_RI[e.r]}">${['o', 's', 'f'].map(r => `<button class="press" data-ss="fix" data-i="${i}" data-r="${r}" aria-pressed="${e.r === r}" aria-label="${SS_RN[r]}" ${canFix ? '' : 'disabled'}>${ssI(r === 'o' ? 'ok' : r === 's' ? 'skip' : 'foul', 2.6)}</button>`).join('')}</div>`}</div>
      ${voting ? ssVoteHTML(e, vt) : ''}</div>`; };
  return `${mHead('Fim da vez', ssTurnTitle({k: h.k}))}<div class="mb ss-vezm">
    <div class="ss-vhero">${ssRolesHTML(h, 'vz')}<em class="${p < 0 ? 'neg' : ''}">${p > 0 ? '+' : ''}${p}</em></div>
    <div class="ss-vsum">${[[ok, 'Acertos', 'var(--g)'], [sk, 'Pulos', 'var(--ss-sk)'], [fo, 'Anuladas', 'var(--r)']].concat(ms ? [[ms, 'Sem tempo', 'var(--tx3)']] : []).map(([n, l, col]) => `<div><b style="color:${col}">${n}</b><span>${l}</span></div>`).join('')}</div>
    ${h.bonus ? `<div class="ss-lrbonus">Lista completa: +${h.bonus} de bônus</div>` : ''}
    ${h.cards.length ? `<div class="ss-wlist">${h.cards.map(row).join('')}</div>` : `<div class="mstate"><b>Nenhuma carta marcada</b><span>${h.why === 'skip' ? 'O anfitrião pulou esta vez.' : 'O tempo acabou antes da primeira marca.'}</span></div>`}
    ${canFix && h.cards.length ? ssDesc('Errou o toque? Toque no certo para corrigir: os pontos se ajustam.') : ''}
    </div><div class="mf">${host || me === h.dev ? `${host ? '<button class="nbtn press" data-ss="endnow">Encerrar partida</button>' : ''}<button class="nbtn pri press" data-ss="next" ${vt ? 'disabled' : ''}>${G.si + 1 < G.sched.length ? 'Próxima vez' : 'Ver o placar'}</button>` : `<span class="mwait">${vt ? 'Votação aberta' : 'Conferindo a vez'}</span>`}</div>`;
}
function ssVoteHTML(e, vt){
  const me = myId(), can = vt.host ? NET.role === 'host' : vt.voters.includes(me), mine = vt.y.includes(me) ? 1 : vt.n.includes(me) ? 0 : -1;
  const left = Math.max(0, vt.end - hostNow());
  return `<div class="ss-vote" data-k="vote"><p>"${esc(e.w)}" foi justa?${vt.host ? ' O anfitrião decide.' : ' A mesa vota; quem escreveu não vota.'}</p>${vt.host ? '' : `<div class="ss-cbar"><i style="animation-duration:${left}ms"></i></div>`}
    <div class="ss-vv">${[[1, 'Vale', 'ok'], [0, 'Não vale', 'no']].map(([v, l, k]) => `<button class="ss-vb ${k} press" data-ss="vote" data-v="${v}" aria-pressed="${mine === v}" ${can ? '' : 'disabled'}><b>${l}</b><span>${(v ? vt.y : vt.n).map(id => avChip(id)).join('')}</span></button>`).join('')}</div></div>`;
}

/* ---------- placar entre as rodadas ---------- */
function ssBoardHTML(edit){
  const R = ssRank(), T = ssTotals(G.hist.length), c = G.cfg, max = c.endm === 'turns' ? Math.max(1, ...R.map(x => x.p)) : c.goal;
  return `<div class="ss-board">${R.map((x, i) => { const mem = ssKMem(x.k), team = ssIsTeam(x.k);
    return `<div class="ss-trow" data-k="${esc(x.k)}" style="--tc:${ssTC(x.k)}"><div class="ss-thd"><span class="ss-pos">${i + 1}º</span>
      <span class="ss-nm2"><em>${esc(ssKName(x.k))}</em><span class="ss-sub2"><span class="ss-avrow">${mem.slice(0, 4).map(id => avChip(id)).join('')}${mem.length > 4 ? `<span class="ss-more">+${mem.length - 4}</span>` : ''}</span>${team ? `<small>${mem.map(ssNm).join(', ')}</small>` : ''}</span>
      <span class="ss-bar"><i style="transform:scaleX(${Math.max(0, Math.min(1, x.p / max)).toFixed(3)})"></i></span></span>
      <span class="ss-pts">${edit ? `<button class="press" data-ss="adj" data-k="${esc(x.k)}" data-d="-1" aria-label="Menos um">−</button>` : ''}<b>${x.p}</b>${edit ? `<button class="press" data-ss="adj" data-k="${esc(x.k)}" data-d="1" aria-label="Mais um">+</button>` : ''}</span></div></div>`; }).join('')}</div>`;
}
function ssScoreHTML(){
  const host = NET.role === 'host', c = G.cfg, end = G.scoreEnd, R = ssRank(), rule = ssRuleIdx();
  const goalTxt = c.endm === 'turns' ? `rodada ${G.round} de ${ssPassesMax()}` : `meta: ${c.goal} pontos`;
  const turns = G.hist.filter(h => h.round === G.round);
  return `${mHead('Placar', goalTxt)}<div class="mb ss-scm">
    ${end ? `<div class="mstate"><b>${R[0] && R[0].p >= c.goal && c.endm !== 'turns' ? `${esc(ssKName(R[0].k))} chegou à meta!` : 'Última rodada concluída'}</b><span>Hora de ver quem ganhou.</span></div>` : ''}
    ${ssBoardHTML(host)}
    ${host ? ssDesc('Toque em − ou + para corrigir os pontos de alguém.') : ''}
    <div class="mgt">Nesta rodada</div><div class="ss-past">${turns.map(h => `<div class="ss-pastr">${avChip(h.g[0])}<span><b>${ssNm(h.g[0])}</b><small>${h.cards.filter(e => e.r === 'o').map(e => esc(e.w)).join(', ') || 'nenhum acerto'}</small></span><em>${ssHPts(h) > 0 ? '+' : ''}${ssHPts(h)}</em></div>`).join('')}</div>
    ${c.rounds && !end ? `<div class="ss-axrule"><i>${ssI(SS_RULE[Math.min(2, c.rSame && !SSD.deck.length && NET.role === 'host' ? (G.rd || 0) + 1 : rule)][1], 2.2)}</i><span><b>Rodada com regra: ${SS_RULE[Math.min(2, rule)][0]}</b><small>${SS_RULE[Math.min(2, rule)][2]}</small></span></div>` : ''}
    </div><div class="mf">${host ? `<button class="nbtn press" data-ss="endnow">Encerrar partida</button><button class="nbtn pri press" data-ss="scorego">${end ? 'Ver o resultado' : 'Próxima rodada'}</button>` : `<span class="mwait">${end ? 'O resultado vem aí' : 'O anfitrião segue'}</span>`}</div>`;
}

/* ---------- encomenda: a equipe em último escreve para a que lidera ---------- */
function ssEncHTML(){
  const e = G.encW, c = G.cfg, host = NET.role === 'host', me = myId(), can = host || ssKMem(e.from).includes(me);
  const rules = [['var(--g)', 'ok', `A ${esc(ssKName(e.to))} acertou: <b>ela</b> ganha ${c.encPts} por palavra`], ['var(--ss-sk)', 'skip', `${c.encSkip === 'yes' ? 'Pulou, anulou' : 'Anulou'} ou o tempo acabou nela: <b>${can ? 'vocês ganham' : `a ${esc(ssKName(e.from))} ganha`}</b> ${c.encLost}`], ['var(--r)', 'foul', `A mesa derrubou por injusta: ninguém ganha e <b>${can ? 'vocês perdem' : 'quem mandou perde'}</b> ${c.bagPen}`]];
  return `${mHead('Encomenda', `da ${esc(ssKName(e.from))} para a ${esc(ssKName(e.to))}`)}<div class="mb ss-encm">
    <div class="ss-encto"><span class="ss-encg">${ssI('gift', 2)}</span><span><b>${can ? `Encomenda para a ${esc(ssKName(e.to))}` : `A ${esc(ssKName(e.from))} prepara uma encomenda`}</b><small>${can ? `Escreva ${ssPl2(c.encN, 'palavra difícil', 'palavras difíceis')} (e justas) para quem está na frente.` : `As palavras vão para a ${esc(ssKName(e.to))}.`}</small></span></div>
    ${can ? `<form class="ss-addf" data-ssf="enc"><input id="ssEncIn" maxlength="30" placeholder="Palavra da encomenda" autocomplete="off" ${e.w.length >= c.encN ? 'disabled' : ''}><button class="nbtn press" type="submit" ${e.w.length >= c.encN ? 'disabled' : ''}>${ssI('plus', 2.4)}Pôr</button></form><div class="ss-berr" id="ssEncErr"></div>
      <div class="ss-mine">${e.w.map((w, i) => `<span>${esc(w)}<button class="press" data-ss="encdel" data-i="${i}" aria-label="Tirar">${ssI('x', 2.6)}</button></span>`).join('')}</div>` : `<div class="ss-encwait">${Array.from({length: c.encN}, (_, i) => `<i class="${i < e.w.length ? 'on' : ''}"></i>`).join('')}</div>`}
    <div class="ss-encr">${rules.map(([col, ic, t]) => `<div style="--rc:${col}"><i>${ssI(ic, 2.6)}</i><span>${t}</span></div>`).join('')}</div>
    </div><div class="mf">${host ? '<button class="nbtn press" data-ss="encskip">Sem encomenda</button>' : ''}${can ? `<button class="nbtn pri press" data-ss="encsend" ${e.w.length ? '' : 'disabled'}>Enviar (${e.w.length} de ${c.encN})</button>` : '<span class="mwait">Esperando a encomenda</span>'}</div>`;
}

/* ---------- fim da partida: o mesmo pódio do app, com equipes ---------- */
function ssEndRows(){ const T = ssTotals(); return ssKeys().map(k => ({k, s: T[k] || 0})).sort((a, b) => b.s - a.s).map(x => ({id: ssIsTeam(x.k) ? ssKMem(x.k)[0] : x.k, s: x.s, v: `${x.s} pts`,
  av: ssIsTeam(x.k) ? `<span class="ss-tav" style="--n:${ssKMem(x.k).length}">${ssKMem(x.k).map(id => avChip(id)).join('')}</span>` : null, nm: ssIsTeam(x.k) ? `<i class="ss-tdot" style="background:${ssTC(x.k)}"></i>${esc(SS_TN[+x.k.slice(1)][0])}` : null})); }
function ssEndHTML(){
  const host = NET.role === 'host';
  return `${mHead('Fim da partida', `${ssPl2(G.round, 'rodada', 'rodadas')} · ${ssPl2(G.hist.length, 'vez', 'vezes')}`)}<div class="mb">${cerHTML(ssEndRows())}${awardsHTML(ssAwards())}</div>
    <div class="mf">${host ? '<button class="nbtn press" data-m="end">Sair do modo</button><button class="nbtn pri press" data-ss="again">Nova partida</button>' : '<span class="mwait">Boa partida!</span>'}</div>`;
}
function ssAwards(){
  const st = G.stats || {}, ids = Object.keys(st), A = (k, col, t, icon, d, min) => { const w = topOf(ids, id => st[id][k] || 0, min); return w && {c: col, t, icon, who:[w.id], d: d(w.v)}; };
  const cruel = Object.entries(G.cruel || {}).sort((a, b) => b[1] - a[1])[0], fast = G.fast, duo = G.duo;
  const auth = cruel ? (G.hist.flatMap(h => h.cards).find(e => e.s === 'bag' && e.w === cruel[0]) || {}).by || [] : [];
  const fixed = [fast ? {c:'#ffad2a', t:'Relâmpago', icon:'bolt', who:[fast.id], d:`acertou “${fast.w}” em ${(fast.dt / 1000).toFixed(1).replace('.', ',')} s`} : null,
    duo && duo.n >= 3 ? {c:'#ff5470', t:'Dupla afinada', icon:'two', who: duo.ids.slice(0, 3), d:`${duo.n} acertos numa vez só`} : null,
    cruel && cruel[1] >= 2 && auth.length ? {c:'#b77dff', t:'Palavra mais cruel do saco', icon:'target', who: auth.slice(0, 2), d:`“${cruel[0]}”, pulada ${cruel[1]} vezes`} : null].filter(Boolean);
  const rest = pickAwards([A('ok', '#57e389', 'Leitor de mentes', 'star', v => `adivinhou ${v} palavras`, 3), A('gv', '#3fb6ff', 'Dica de ouro', 'gold', v => `deu a dica de ${v} acertos`, 3),
    A('sk', '#a8a39a', 'Rei do pulo', 'long', v => `pulou ${v} vezes`, 3), A('fo', '#ff6b6b', 'Dica proibida', 'stop', v => `teve ${v} ${v === 1 ? 'carta anulada' : 'cartas anuladas'}`, 2), A('best', '#ffcf3f', 'Vez de ouro', 'gold', v => `${v} acertos numa vez`, 4)]);
  return [...fixed, ...rest].slice(0, 6);
}

/* ---------- roteador da tela ---------- */
function ssHTML(){
  ssLoadDeck();
  if (G.phase === 'setup') return ssSetupHTML();
  if (G.phase === 'bag') return ssBagHTML();
  if (G.phase === 'teams') return ssTeamsHTML();
  if (G.phase === 'prep') return ssPrepHTML();
  if (G.phase === 'play') return `${mHead(ssTurnTitle(G.tn), 'valendo')}<div class="mb"><div class="mstate"><b>Valendo!</b><span>A vez está na tela da partida.</span></div></div>`;
  if (G.phase === 'vez') return ssVezHTML();
  if (G.phase === 'score') return ssScoreHTML();
  if (G.phase === 'enc') return G.encW ? ssEncHTML() : '';
  return ssEndHTML();
}
/* sorteio rodando: a tela não é refeita (as posições vêm da animação) */
const ssLive = () => !!(G && G.mode === 'senha' && G.phase === 'teams' && G.draw && G.draw.st === 'run' && modeEl.querySelector('.ss-draw'));
function ssAfter(){
  if (G.phase === 'teams') ssDrawAnim(modeEl);
  if (G.phase === 'bag'){ if (G.bagShut) ssBagCloseFx(modeEl, hostNow() - G.bagShut); const n = modeEl.querySelector('[data-k="bn"]'); if (n && +n.textContent !== ssBagTot()) n.textContent = ssBagTot(); }
  if (G.phase === 'setup' && NET.role === 'host' && !SSB) ssBank().then(() => { if (G && G.mode === 'senha' && G.phase === 'setup') { MV.lastHtml = ''; renderMode(); } });
  if (G.phase === 'vez' && G.vz && G.vz.last && MV.ssLastV !== G.vz.last.at){ MV.ssLastV = G.vz.last.at; const L = G.vz.last; toast(L.down ? 'Não valeu: a palavra foi derrubada' : 'Valeu: fica como estava'); ssSnd(L.down ? 'f' : 'ok', .6); }
  if (G.phase === 'enc' && G.encSent && MV.ssEncS !== G.encSent.at){ MV.ssEncS = G.encSent.at; }
}
/* toques nas telas do modo */
function ssClick(e){
  const t = e.target.closest('[data-ss],[data-ssc],[data-sst],[data-seg^="ss:"] button[data-v]'); if (!t || t.disabled) return false;
  const d = t.dataset, a = d.ss, host = NET.role === 'host', c = G.cfg;
  const sg = t.closest('[data-seg^="ss:"]'); if (sg && !a){ const k = sg.dataset.seg.slice(3); act({t:'ssCfg', k, v: ['tsize', 'rrrole'].includes(k) ? +d.v : d.v}); return true; }
  if (d.ssc){ const k = d.ssc; act({t:'ssCfg', k, v: c[k] + (+d.d) * (SS_STEP[k] || 1)}); return true; }
  if (d.sst){ act({t:'ssCfg', k: d.sst, v: !c[d.sst]}); return true; }
  if (a === 'mode'){ act({t:'ssCfg', k:'mode', v: d.v}); return true; }
  if (a === 'preset'){ act({t:'ssCfg', preset: d.v}); return true; }
  if (a === 'chip'){ const k = d.k, v = k === 'src' ? d.v : +d.v, cur = c[k].slice(), i = cur.indexOf(v);
    if (i >= 0){ if (cur.length === 1){ toast('Deixe pelo menos uma marcada'); t.animate([{translate:'0 0'}, {translate:'4px 0'}, {translate:'-4px 0'}, {translate:'0 0'}], {duration:260}); return true; } cur.splice(i, 1); } else cur.push(v);
    act({t:'ssCfg', k, v: cur}); return true; }
  if (a === 'catall'){ act({t:'ssCfg', k:'cats', v: SS_CATS.map((_, i) => i)}); return true; }
  if (a === 'catnone'){ act({t:'ssCfg', k:'cats', v: [c.cats[0] || 0]}); return true; }
  if (a === 'nmtg' || a === 'nmdel' || a === 'nmall' || a === 'nmnone'){ const L = ssNames();
    if (a === 'nmtg' && L[+d.i]) L[+d.i].on = !L[+d.i].on;
    if (a === 'nmall') L.forEach(n => n.on = true); if (a === 'nmnone') L.forEach(n => n.on = false);
    if (a === 'nmdel' && L[+d.i]){ const n = L[+d.i]; confirmBox({title:`Tirar ${n.name} da lista?`, text:'O nome sai da lista salva neste aparelho.', ok:'Tirar', no:'Voltar', warn:true, onOk: () => { L.splice(L.indexOf(n), 1); save(); MV.lastHtml = ''; renderMode(); }}); return true; }
    save(); MV.lastHtml = ''; renderMode(); return true; }
  if (a === 'reset'){ const n = ssUsed().length; confirmBox({title:'Zerar o histórico?', text:`As ${n} palavras que já saíram neste aparelho voltam a poder sair.`, ok:'Zerar', no:'Voltar', warn:true, onOk: () => { act({t:'ssReset'}); toast('Histórico zerado'); }}); return true; }
  if (a === 'start'){ ssBank().then(() => act({t:'ssStart'})); return true; }
  if (a === 'for'){ MV.ssFor = d.id; MV.lastHtml = ''; renderMode(); return true; }
  if (a === 'bagdel'){ act({t:'ssBagDel', i: +d.i, for: ssBagFor()}); return true; }
  if (a === 'bagclose'){ confirmBox({title:'Fechar o saco agora?', text:`Ficam as ${ssBagTot()} palavras que já entraram. Quem não terminou não põe mais.`, ok:'Fechar', no:'Voltar', onOk: () => act({t:'ssBagClose'})}); return true; }
  if (a === 'drawgo'){ act({t:'ssDraw', mode: d.v, redo: !!d.redo}); return true; }
  if (a === 'drawskip'){ act({t:'ssDrawSkip'}); return true; }
  if (a === 'teamsok'){ act({t:'ssTeamsOk'}); return true; }
  if (a === 'dev'){ act({t:'ssDev', id: d.id}); return true; }
  if (a === 'ready'){ if (G.tn && G.tn.dev === myId() && c.mode === 'nt' && c.where === 'head'){ ssFull(true); if (c.gest === 'tilt') ssTiltStart(); } act({t:'ssReady'}); return true; }
  if (a === 'skipturn'){ confirmBox({title:'Pular esta vez?', text:'A vez passa sem pontos e as cartas voltam ao baralho.', ok:'Pular a vez', no:'Voltar', onOk: () => act({t:'ssSkipTurn'})}); return true; }
  if (a === 'fix'){ act({t:'ssFix', i: +d.i, r: d.r}); return true; }
  if (a === 'contest'){ act({t:'ssContest', i: +d.i}); return true; }
  if (a === 'vote'){ act({t:'ssVote', v: +d.v}); return true; }
  if (a === 'next'){ act({t:'ssNext'}); return true; }
  if (a === 'adj'){ act({t:'ssAdj', k: d.k, d: +d.d}); return true; }
  if (a === 'scorego'){ act({t:'ssScoreGo'}); return true; }
  if (a === 'encdel'){ act({t:'ssEncDel', i: +d.i}); return true; }
  if (a === 'encsend'){ act({t:'ssEncSend'}); return true; }
  if (a === 'encskip'){ act({t:'ssEncSkip'}); return true; }
  if (a === 'endnow'){ confirmBox({title:'Encerrar a partida?', text:'A partida acaba agora e vai para o pódio com os pontos de agora.', ok:'Encerrar', no:'Voltar', warn:true, onOk: () => act({t:'ssEndNow'})}); return true; }
  if (a === 'again'){ act({t:'again'}); return true; }
  return false;
}
modeEl.addEventListener('submit', e => {
  if (!G || G.mode !== 'senha') return; const f = e.target.dataset.ssf; if (!f) return; e.preventDefault();
  if (f === 'name'){ const i = document.getElementById('ssNmIn'), v = (i.value || '').trim().replace(/\s+/g, ' ').slice(0, 18); if (!v) return;
    const L = ssNames(); if (L.some(n => normT(n.name) === normT(v))){ toast('Esse nome já está na lista'); return; }
    const ik = Object.keys(ICONS); L.push({id: 'nm-' + uid().slice(0, 6), name: v, icon: ik[(L.length * 7 + 5) % ik.length], accent: ACCENTS[(L.length * 5 + 3) % ACCENTS.length], on: true}); save(); i.value = ''; MV.lastHtml = ''; renderMode(); setTimeout(() => { const j = document.getElementById('ssNmIn'); j && j.focus(); }, 30); return; }
  if (f === 'bag' || f === 'enc'){ const i = document.getElementById(f === 'bag' ? 'ssBagIn' : 'ssEncIn'), v = (i.value || '').trim().replace(/\s+/g, ' '), er = document.getElementById(f === 'bag' ? 'ssBagErr' : 'ssEncErr');
    const mine = f === 'bag' ? (G.bag[ssBagFor()] || []) : G.encW.w, err = v ? ssWordErr(v, mine) : 'Escreva uma palavra';
    let dup = '';
    if (!err && f === 'bag' && G.cfg.bagDup === 'join' && NET.role === 'host'){ /* só o anfitrião vê o saco inteiro */ if (Object.keys(G.bag).some(id => id !== ssBagFor() && (G.bag[id] || []).some(w => normT(w) === normT(v)))) dup = 'Alguém já tinha posto essa: virou uma carta só'; }
    if (err){ i.animate([{translate:'0 0'}, {translate:'5px 0'}, {translate:'-5px 0'}, {translate:'0 0'}], {duration:260}); ssSnd('down'); if (er){ er.textContent = err; er.classList.remove('info'); er.getAnimations().forEach(x => x.cancel()); er.animate([{opacity:0}, {opacity:1, offset:.1}, {opacity:1, offset:.85}, {opacity:0}], {duration:2600, fill:'forwards'}); } return; }
    if (f === 'bag'){ const r = i.getBoundingClientRect(); ssSlip(modeEl, {x: r.left + 60, y: r.top + r.height / 2}, v); act({t:'ssBagAdd', w: v, for: ssBagFor()}); if (dup && er){ er.textContent = dup; er.classList.add('info'); er.animate([{opacity:0}, {opacity:1, offset:.1}, {opacity:1, offset:.85}, {opacity:0}], {duration:2600, fill:'forwards'}); } }
    else { act({t:'ssEncAdd', w: v}); ssSnd('pop'); }
    i.value = ''; setTimeout(() => { const j = document.getElementById(i.id); j && j.focus(); }, 30); }
});

/* ---------- Super Senha: vitrine, sala de espera, telão, bots e laboratório ---------- */
function ssArt(){ return `<div class="lg-art lg-ss"><i class="b" style="--r:-11deg;--d:0ms"><b>?</b></i><i class="f" style="--r:2deg;--d:110ms"><em></em><b>senha</b></i><i class="k" style="--r:12deg;--d:220ms">${svg(SS_I.bag, 2)}</i></div>`; }
function ssLounge(){
  const c = G.cfg, B = s => `<b>${s}</b>`, lr = c.mode === 'lr', tm = lr ? c.lrTime : c.time, bag = c.src.includes('bag');
  const fmt = c.fmt === 'teams' ? `${B({2:'Duplas', 3:'Trios', 4:'Equipes de 4'}[c.tsize])}, ${c.tmake === 's' ? 'sorteadas' : 'montadas à mão'}` : c.fmt === 'rr' ? `${B('Todos com todos')}: cada dupla joga ${+c.rrrole === 2 ? 'ida e volta' : 'uma vez'}` : `${B('Cada um por si')}`;
  const end = c.endm === 'turns' ? `${B(ssPl2(c.turns, 'vez', 'vezes'))} de cada um` : c.endm === 'goal' ? `Até alguém chegar a ${B(c.goal + ' pontos')}` : `${B(ssPl2(c.turns, 'vez', 'vezes'))} ou ${B(c.goal + ' pontos')}, o que vier antes`;
  const sk = c.skipMode === 'free' ? `Pulos ${B('livres')}` : c.skipMode === 'lim' ? `${B(ssPl2(c.skips, 'pulo', 'pulos'))} por vez` : `Cada pulo tira ${B(ssPl2(c.skipPts, 'ponto', 'pontos'))}`;
  return {name:'Super Senha', tag: lr ? 'Rajada: uma lista inteira contra o relógio' : 'Carta na Testa: adivinhe antes do tempo',
    goal:`Fazer a sua ${c.fmt === 'teams' ? 'equipe' : 'parte'} adivinhar ${B('o máximo de palavras')} sem dizer a palavra.${lr ? ` Lista completa vale ${B('+' + c.lrBonus)}.` : ''}`,
    steps:[[bag ? 'bag' : 'card', bag ? 'Cada um põe palavras no saco preto; elas se misturam com as do app.' : 'As palavras saem do banco do app, nas categorias escolhidas.'],
      ['hand', lr ? 'Quem dá a dica vê uma lista e marca Acertou, Pular ou Anular no celular; pular manda a palavra para o fim da lista.' : c.where === 'head' ? 'Quem adivinha põe o celular na testa; a mesa dá as dicas e ele marca com gestos.' : 'Quem adivinha senta de costas para a TV; quem dá a dica marca no celular.'],
      ['star', 'Cada acerto vale 1 ponto. Dica que quebra regra é anulada.']],
    rules:[['fmt', 'list', fmt], ['end', 'stop', end], ['time', 'clock', `${B(tm + ' s')} por vez${c.tBonus ? ` · acerto ${B('+' + c.tOk + ' s')}` : ''}`],
      lr ? ['lr', 'card', `Lista de ${B(c.lrN + ' palavras')} por vez`] : ['look', 'card', `Carta: ${B(c.look === 'pile' ? 'pilha de cartas' : 'letreiro')}${c.where === 'tv' ? ', no telão' : ', na testa'}`],
      ['skip', 'rep', sk], bag && ['bag', 'bag', `Saco preto: ${B(ssPl2(c.bagN, 'palavra', 'palavras'))} de cada um${c.judge !== 'no' ? ', dá para contestar' : ''}`],
      c.enc && !lr && c.fmt === 'teams' && ['enc', 'gift', `${B('Encomendas')}: a equipe em último manda palavras para a que lidera`],
      c.rounds && !lr && ['rounds', 'eye', `${B('Três rodadas')}: fala livre, uma palavra, mímica`]].filter(Boolean)};
}

/* ---------- telão ---------- */
const SS_TVW = 1600, SS_TVH = 820;
const ssTvK = () => { const port = innerHeight > innerWidth * 1.05; return Math.max(.3, Math.min((innerWidth * .94) / SS_TVW, (innerHeight * (port ? .5 : .76)) / SS_TVH)); };
let ssTv = {st: null, raf: 0, id: ''};
function ssTvBoxHTML(tn){
  const k = ssTvK().toFixed(3);
  return `<div class="ss-tvbox" data-k="pb${tn.id}" data-keep style="width:${Math.round(SS_TVW * k)}px;height:${Math.round(SS_TVH * k)}px"><div class="ss-tvp ${tn.lr ? 'lr' : ''}" data-ssk="${k}" style="transform:scale(${k})"></div></div>`;
}
function ssTvFill(box, tn){
  const rule = tn.rule >= 0 ? SS_RULE[tn.rule] : null;
  box.innerHTML = `<div class="ss-tvh">${ssRolesHTML(tn)}<div class="ss-tvc"><div class="ss-clk">0:00</div><div class="ss-tbar"><i></i></div></div>${rule ? `<span class="ss-rule">${ssI(rule[1], 2.2)}${rule[0]}</span>` : ''}<div class="ss-sc">${ssI('ok', 2.6)}<b>0</b></div></div>
    <div class="ss-tvm"><div class="ss-st"></div><div class="ss-wl">${tn.lr ? '<div class="ss-lrl"></div>' : '<h6>Já saíram<b class="ss-wn"></b></h6><div class="ss-lst"></div>'}</div></div><div class="ss-tfx"></div>`;
  const st = box.querySelector('.ss-st');
  const S0 = new SsStage(st, 'tv', {clk: box.querySelector('.ss-clk'), bar: box.querySelector('.ss-tbar i'), sc: box.querySelector('.ss-sc'), scN: box.querySelector('.ss-sc b'), list: box.querySelector('.ss-lst'), tfx: box.querySelector('.ss-tfx'),
    onList: () => { const n = box.querySelector('.ss-wn'); if (n){ const v = ssView(tn, G.tn ? G.tn.log : ''); n.textContent = v.ok ? ssPl2(v.ok, 'acerto', 'acertos') : ''; } }});
  S0.loud = true; S0.cue = true; return S0;
}
function ssTvPost(root){
  if (!G || G.mode !== 'senha'){ ssTvStop(); return; }
  if (G.phase === 'play' && G.tn){
    const box = root.querySelector('.ss-tvp'); if (!box){ ssTvStop(); return; }
    if (!ssTv.st || ssTv.box !== box){ ssTvStop(); ssTv.box = box; ssTv.st = ssTvFill(box, G.tn); }
    if (!ssTv.raf) ssTv.raf = requestAnimationFrame(ssTvLoop);
  } else ssTvStop();
  if (G.phase === 'bag' && G.bagShut) ssBagCloseFx(root, hostNow() - G.bagShut);
  if (G.phase === 'teams'){ const b = root.querySelector('.ss-tvdraw'); if (b){ const sig = G.draw.n + G.draw.st + JSON.stringify(G.teams.map(t => t.m)); if (b._sig !== sig){ b._sig = sig; b.innerHTML = ssDrawBoxHTML(); } ssDrawAnim(b); } }
}
function ssTvLoop(){ ssTv.raf = 0; if (!ssTv.st || !ssTv.box || !ssTv.box.isConnected || !G || !G.tn){ ssTvStop(); return; }
  const tn = G.tn, now = hostNow(); ssTv.st.sync(tn, tn.log || '', now);
  const lrl = ssTv.box.querySelector('.ss-lrl'); if (lrl){ const h = ssLrListHTML(tn, ssTv.st.v, now >= tn.t0); if (lrl._h !== h){ lrl._h = h; lrl.innerHTML = h; } }
  ssTv.raf = requestAnimationFrame(ssTvLoop); }
function ssTvStop(){ if (ssTv.raf) cancelAnimationFrame(ssTv.raf); if (ssTv.st) ssTv.st.kill(); ssTv = {st: null, raf: 0, box: null}; }
/* caixas das equipes (celular e telão usam o mesmo HTML) */
function ssDrawBoxHTML(){
  const P = ssDrawPos(), pool = G.pl.filter(id => P.at[id] == null), d = G.draw;
  const dv = id => `<div class="ss-dv" data-k="${esc(id)}" data-dv="${esc(id)}">${avChip(id)}<span>${ssNm(id)}</span></div>`;
  return `<div class="ss-draw" data-sig="dr${d.n}${d.st === 'run' ? 'r' : ''}"><div class="ss-dpool" data-ssdrop="-1"><h6>Na mesa</h6><div class="ss-din" data-k="pool">${pool.map(dv).join('')}</div></div>
    <div class="ss-tboxes" style="--nt:${G.teams.length}">${G.teams.map((t, i) => `<div class="ss-tbox" data-ssdrop="${i}" style="--tc:${SS_TN[i][1]}"><h6><i></i>Equipe ${SS_TN[i][0]}<em>${G.pl.filter(id => P.at[id] === i).length}</em></h6><div class="ss-din" data-k="t${i}">${G.pl.filter(id => P.at[id] === i).map(dv).join('')}</div></div>`).join('')}</div></div>`;
}
function tvSenhaScene(){
  const c = G.cfg, ph = G.phase, tn = G.tn, sub = c.mode === 'lr' ? 'Rajada' : 'Carta na Testa';
  if (ph === 'setup') return tvLounge('senha');
  if (ph === 'bag'){ const tot = ssBagTot(), n = G.pl.length, done = G.pl.filter(id => (G.bag[id] || []).length >= c.bagN).length;
    return {k:'ssbag' + G.gid, t:'Saco preto', s:`${ssPl2(c.bagN, 'palavra', 'palavras')} de cada um`, cls:'sc-ss', h:`
      <div class="ss-tvbagr" data-k="br"><div class="ss-bagw ss-tvbag" data-k="bag${G.gid}" data-keep>${ssBagSVG()}<div class="ss-bagmsg"><b>Saco fechado!</b><span>${ssPl2(tot, 'palavra misturada', 'palavras misturadas')}</span></div></div>
        <div class="ss-tvbn" data-k="bn"><b data-flash>${tot}</b><span>no saco</span>${G.bagTEnd && !G.bagShut ? '<small>fecha quando o tempo acabar</small>' : ''}</div></div>
      ${tvPriv() ? tvAnon(n, done) : `<div class="ss-tvprog" data-k="pg" data-list>${G.pl.map(id => { const k = (G.bag[id] || []).length; return `<div class="${k >= c.bagN ? 'done' : ''}" data-k="${esc(id)}">${tvAv(id)}<b>${tvNm(id)}</b><span class="ss-dots">${Array.from({length: c.bagN}, (_, i) => `<i class="${i < k ? 'on' : ''}"></i>`).join('')}</span></div>`; }).join('')}</div>`}`};
  }
  if (ph === 'teams') return {k:'ssteams' + G.gid, t:'Equipes', s: G.draw.st === 'run' ? 'sorteando…' : G.draw.st === 'hand' ? 'o anfitrião monta à mão' : G.draw.st === 'done' ? 'prontas' : 'o sorteio vem aí', strip:false, cls:'sc-ss', h:`<div class="ss-tvdraw" data-k="dr" data-keep></div>`};
  if (ph === 'prep' && tn){ const rule = tn.rule >= 0 ? SS_RULE[tn.rule] : null;
    return {k:'ssprep' + tn.id, t: ssTurnTitle(tn), s:`rodada ${G.round} · ${sub}`, strip:false, cls:'sc-ss', snd:'whoosh', h:`<div class="ss-tvax" data-k="ax">${ssFlowHTML(tn, 150, true)}</div>
      ${rule ? `<div class="ss-axrule ss-tvrule" data-k="rl"><i>${ssI(rule[1], 2.2)}</i><span><b>Rodada ${tn.rule + 1}: ${rule[0]}</b><small>${rule[2]}</small></span></div>` : ''}${ssEncInfo(tn) ? `<div class="ss-tvenc" data-k="enc">${ssEncInfo(tn)}</div>` : ''}
      <p class="ss-tvhint" data-k="hint">Quando estiverem prontos, toquem em <b>Estamos prontos</b> no celular</p>`};
  }
  if (ph === 'play' && tn) return {k:'ssplay' + tn.id, t: ssTurnTitle(tn), s:`rodada ${G.round} · ${sub}`, strip:false, cls:'sc-ss', h: ssTvBoxHTML(tn)};
  if (ph === 'vez' && G.vz){ const h = G.hist[G.vz.h], p = ssHPts(h), vt = G.vz.vote;
    const rows = h.cards.map((e, i) => `<div class="ss-tvw ${e.r} ${e.x ? 'x' : ''}" data-k="w${i}" style="--i:${i}"><i>${e.r === 'm' ? ssI('clock', 2.4) : ssI(e.r === 'o' ? 'ok' : e.r === 's' ? 'skip' : 'foul', 2.6)}</i><b>${esc(e.w)}</b>${e.s === 'bag' ? `<small>${ssI('bag', 2.2)}saco</small>` : e.s === 'enc' ? `<small>${ssI('gift', 2.2)}encomenda</small>` : ''}${e.judged ? `<em class="${e.x ? 'no' : 'ok'}">${e.x ? 'derrubada' : 'valeu'}</em>` : ''}</div>`).join('');
    return {k:'ssvez' + G.vz.h, t:'Fim da vez', s: ssTurnTitle({k: h.k}), cls:'sc-ss', h:`<div class="ss-tvvh" data-k="vh">${ssRolesHTML(h)}<em class="${p < 0 ? 'neg' : ''}" data-flash>${p > 0 ? '+' : ''}${p}</em></div>
      ${vt ? `<div class="ss-tvvote" data-k="vt"><p>“${esc(h.cards[vt.i].w)}” foi justa?</p><div>${[[vt.y, 'ok', 'Vale'], [vt.n, 'no', 'Não vale']].map(([l, k, t]) => `<span class="${k}"><b>${l.length}</b><span>${l.map(id => tvAv(id)).join('')}</span><small>${t}</small></span>`).join('')}</div></div>` : ''}
      <div class="ss-tvws" data-k="ws" data-list>${rows || '<p class="ss-tvhint">Nenhuma carta marcada</p>'}</div>`};
  }
  if (ph === 'score') return {k:'ssscore' + G.round, t: G.scoreEnd ? 'Placar final' : `Placar da rodada ${G.round}`, s:'Super Senha', strip:false, cls:'sc-ss', snd:'rank', h:`<div class="ss-tvsc" data-k="b">${ssBoardHTML(false)}</div>`};
  if (ph === 'enc' && G.encW){ const e = G.encW;
    return {k:'ssenc' + G.round, t:'Encomenda', s:`da ${esc(ssKName(e.from))} para a ${esc(ssKName(e.to))}`, cls:'sc-ss', h:`<div class="ss-tvencw" data-k="e"><span class="ss-encg">${ssI('gift', 2)}</span><b>A ${esc(ssKName(e.from))} prepara palavras difíceis para a ${esc(ssKName(e.to))}</b>
      <div class="ss-encwait">${Array.from({length: c.encN}, (_, i) => `<i class="${i < e.w.length ? 'on' : ''}"></i>`).join('')}</div></div>`};
  }
  if (ph === 'end') return tvPodium(ssEndRows(), `Super Senha · ${ssPl2(G.hist.length, 'vez', 'vezes')}`, ssAwards());
  return {k:'ssw', t:'Super Senha', h:'<div class="tv-wait" data-k="w"><b>Um instante…</b></div>'};
}

/* ---------- placar na folha da sala ---------- */
function ssTabHTML(){
  if (!G || G.mode !== 'senha' || G.phase === 'setup' || G.phase === 'bag') return '';
  return `<div class="sec"><div class="sec-t">Super Senha · ${G.phase === 'end' ? 'fim de jogo' : `rodada ${G.round}`}</div>${ssBoardHTML(false)}</div>`;
}

/* ---------- jogadores de mentira ---------- */
const SS_BOTW = ['Pastel de feira', 'Saci', 'Geladeira', 'Bicicleta', 'Arco-íris', 'Escova de dente', 'Pipoca', 'Girafa', 'Roda-gigante', 'Guarda-chuva', 'Paçoca', 'Astronauta', 'Chinelo', 'Cachoeira', 'Violão', 'Brigadeiro'];
function ssBotThink(b, g){
  const me = b.card.id, tn = g.tn, vt = g.vz && g.vz.vote, key = [g.phase, g.round, g.si, tn ? tn.id + tn.st : '', vt ? vt.i + ':' + vt.y.length + vt.n.length : '', g.encW ? g.encW.w.length : ''].join(':');
  if (key === b.key) return; b.key = key;
  const ga = a => botSend(b, {k:'ga', a});
  if (g.phase === 'bag' && !g.bagShut && g.pl.includes(me)){ const have = (g.bag[me] || []).length; if (b.ssBag === g.gid) return; b.ssBag = g.gid;
    ssShuffle(SS_BOTW.slice()).slice(0, g.cfg.bagN - have).forEach((w, i) => botLater(b, brnd(700, 2200) + i * 900, () => ga({t:'ssBagAdd', w}))); return; }
  if (g.phase === 'prep' && tn && (tn.g.includes(me) || tn.d.includes(me)) && tn.dev === me) botLater(b, brnd(1400, 2600), () => { if (G && G.tn && G.tn.id === tn.id && G.tn.st === 'prep') ga({t:'ssReady'}); });
  if (g.phase === 'play' && tn && tn.dev === me && tn.st === 'go' && b.ssTn !== tn.id){ b.ssTn = tn.id; let log = '', v = 0;
    const step = () => { if (!G || !G.tn || G.tn.id !== tn.id || G.tn.st !== 'go'){ return; } const r = Math.random(), m = r < .62 ? 'o' : r < .9 ? 's' : 'f';
      const vw = ssView(G.tn, log); if (!vw.out && (m !== 's' || ssSkipsLeft(vw) > 0) && !(m === 's' && G.tn.q[vw.Q[0]] && G.tn.q[vw.Q[0]].s === 'enc')){ log += m; ga({t:'ssLog', id: tn.id, log, v: ++v}); }
      botLater(b, brnd(1500, 3400), step); };
    botLater(b, Math.max(0, tn.t0 - hostNow()) + brnd(1200, 2600), step); }
  if (g.phase === 'vez' && vt && !vt.host && vt.voters.includes(me) && !vt.y.includes(me) && !vt.n.includes(me)) botLater(b, brnd(1200, 5000), () => ga({t:'ssVote', v: Math.random() < .6 ? 1 : 0}));
  if (g.phase === 'enc' && g.encW && ssKMem(g.encW.from).includes(me) && b.ssEnc !== g.round){ b.ssEnc = g.round; const ws = ssShuffle(SS_BOTW.slice()).slice(0, g.cfg.encN);
    ws.forEach((w, i) => botLater(b, 1500 + i * 1200, () => ga({t:'ssEncAdd', w}))); botLater(b, 2200 + ws.length * 1200, () => ga({t:'ssEncSend'})); }
}

/* ---------- laboratório ---------- */
async function ssLab(what, W){
  if (TM.run) stopTimer(); startMode('senha'); await W(400); await ssBank();
  const cfg = {room:'on', dev:'host', who:'self', fmt:'teams', tsize:2, tmake:'s', tdraw:'all', src:['app', 'dic'], judge:'vote', enc:false, rounds:false, endm:'turns', turns:1, norep:false};
  if (what === 'sslr') Object.assign(cfg, {mode:'lr', lrN:8, lrTime:60, skipMode:'lim', skips:3});
  else Object.assign(cfg, {mode:'nt', where: what === 'sstv' ? 'tv' : 'head', look: what === 'ssplate' ? 'plate' : 'pile', time:60, tBonus: true, tOk:3, tSkip:2, tFoul:5, skipMode:'lim', skips:3});
  Object.assign(G.cfg, cfg); gPush(); await W(200);
  act({t:'ssStart'}); await W(400);
  if (G.phase === 'teams'){ act({t:'ssDraw', mode:'all'}); if (what === 'ssdraw') return; act({t:'ssDrawSkip'}); await W(200); act({t:'ssTeamsOk'}); await W(300); }
  if (what === 'ssend'){
    for (let i = 0; i < 3 && G.phase === 'prep'; i++){ const tn = G.tn; tn.log = 'oosoofo'.slice(0, 3 + i * 2); tn.st = 'go'; tn.t0 = hostNow(); ssClose(); ssAfterVez(); }
    ssFinish(); gPush(); return; }
  if (G.tn){ G.tn.dev = myId(); gPush(); await W(300); act({t:'ssReady'}); }
}

function ssClearT(){ hostClear(ssWT); ssWT = 0; hostClear(MV.ssBagT); hostClear(MV.ssDrawT); hostClear(MV.ssVoteT); }
function plogRound(r, t, fresh){ const L = (G.plog || (G.plog = [])); let e = L[L.length - 1]; if (!e || e.r !== r || fresh){ e = {r, t, it:{}}; L.push(e); } return e; }
function plogAdd(e, id, x){ (e.it[id] || (e.it[id] = [])).push(x); }
// o Segue o Fluxo já guarda cada rodada (para poder reabrir): o resumo lê dali
function plogOf(){
  if (!G) return [];
  if (G.mode === 'fluxo') return (G.hist || []).map(h => { const it = {}, tot = {};
    for (const id of Object.keys(h.ans || {})){ const n = (h.f || {})[id] || 0, g = (h.groups || []).find(x => (x.ids || []).includes(id)), w = g ? g.ids.length : 0;
      it[id] = [{q:'Resposta', a: String(h.ans[id] || '').trim(), k: n ? 'x' : 'ok', p: n, n: n ? (w <= 1 ? 'fugiu do fluxo sozinho' : 'fora do fluxo') : `no fluxo com ${Math.max(0, w - 1)}`}]; tot[id] = n; }
    return {r: h.round, t:`Rodada ${h.round}`, it, tot, fish:true}; });
  return G.plog || [];
}
function pvAwards(id){
  try{ const L = G.mode === 'con' ? conAwards() : G.mode === 'fluxo' ? fluxoAwards() : G.mode === 'rabisco' ? rsAwards() : G.mode === 'senha' ? ssAwards() : stopAwards(); return L.filter(a => a.who.includes(id)); }catch(_){ return []; }
}
function pvHTML(){
  const id = MV.pv, log = plogOf(), fish = G && G.mode === 'fluxo';
  if (!G || !id) return fsub('Nenhuma partida em andamento.');
  const ids = gAll(), score = x => fish ? (G.fish[x] || 0) : (G.totals[x] || 0);
  const rank = ids.slice().sort((a, b) => fish ? score(a) - score(b) : score(b) - score(a)), pos = rank.indexOf(id) + 1;
  const lbl = {m:'match', ok:'valeu', d:'repetida', x:'não valeu'};
  const pts = x => fish ? (x.p ? `+${x.p} ${svg(FISH, 2)}` : `${svg(FISH, 2)} 0`) : (x.k === 'x' ? '0' : `+${x.p}`);
  const rounds = log.slice().reverse().map(r => { const it = r.it[id] || []; if (!it.length && !(id in (r.tot || {}))) return '';
    const t = (r.tot || {})[id] || 0, aj = (r.adj || {})[id] || 0;
    return `<div class="pv-r"><div class="pv-rh"><b>${esc(r.t)}</b><span>${fish ? `${t} ${t === 1 ? 'peixe' : 'peixes'}` : `${t >= 0 ? '+' : ''}${t} pts`}${aj ? ` · ajuste ${aj > 0 ? '+' : ''}${aj}` : ''}</span></div>
      ${it.map(x => `<div class="pv-i k-${fish && x.k === 'ok' ? 'ok' : x.k}"><span class="pv-q">${esc(x.q)}</span><span class="pv-a">${x.a ? esc(x.a) : '<i>em branco</i>'}${x.n && x.a ? `<small>${esc(x.n)}</small>` : ''}</span><b class="pv-p" title="${lbl[x.k] || ''}">${pts(x)}</b></div>`).join('')}</div>`; }).join('');
  const aw = pvAwards(id);
  return `<div class="pv-who">${ids.map(x => `<button class="press ${x === id ? 'on' : ''}" data-pv="${x}" aria-label="${esc(gName(x))}">${avChip(x)}</button>`).join('')}</div>
    <div class="pv-hd">${avChip(id)}<div><b>${esc(gName(id))}</b><span>${pos}º lugar · ${fish ? `${score(id)} ${score(id) === 1 ? 'peixe' : 'peixes'}` : `${score(id)} pts`}${G.mode === 'con' && G.stars[id] ? ` · ${ico('star')}${G.stars[id]}` : ''}</span></div></div>
    ${aw.length ? `<div class="pv-aw">${aw.map(a => `<div class="pv-awi" style="--c:${a.c}"><span>${svg(AW_I[a.icon], 2)}</span><div><b>${a.t}</b><small>${esc(a.d)}</small></div></div>`).join('')}</div>` : ''}
    ${rounds || `<div class="pv-none">${fsub('As respostas aparecem aqui quando a primeira rodada terminar.')}</div>`}`;
}
function openPv(id){ MV.pv = id; if (win === 'pv' && document.body.classList.contains('settings')){ syncSheet(true); return; } openSheet('pv'); }
document.addEventListener('click', e => {
  const t = e.target.closest('[data-pv]'); if (!t || !G) return;
  if (e.target.closest('button') && !e.target.closest('button').hasAttribute('data-pv')) return;
  e.stopPropagation(); openPv(t.dataset.pv);
}, true);
/* dois toques para confirmar o que encerra uma partida. O estado fica fora do HTML porque a folha
   é redesenhada a cada mudança na sala */
/* confirmação: um cartão sobre tudo, que espera a resposta. Confirmado, a folha fecha e só depois o jogo muda */
function confirmBox(o){
  const old = $('#cfm'); if (old) old.remove();
  const el = document.createElement('div'); el.id = 'cfm';
  el.innerHTML = `<div class="cfm-s"></div><div class="cfm-c" role="dialog" aria-modal="true">${o.art || ''}<b>${o.title}</b><p>${o.text}</p>
    <div class="cfm-b"><button class="nbtn press" data-c="no">${o.no || 'Cancelar'}</button><button class="nbtn pri press ${o.warn ? 'warn' : ''}" data-c="ok">${o.ok}</button></div></div>`;
  document.body.appendChild(el);
  const card = el.querySelector('.cfm-c'), scr = el.querySelector('.cfm-s');
  scr.animate([{opacity:0}, {opacity:1}], {duration:200});
  card.animate([{opacity:0, transform:'translateY(16px) scale(.96)'}, {opacity:1, transform:'none'}], {duration:300, easing:'cubic-bezier(.2,1.2,.4,1)'});
  const close = () => { scr.animate([{opacity:1}, {opacity:0}], {duration:160, fill:'forwards'}); card.animate([{opacity:1, transform:'none'}, {opacity:0, transform:'translateY(10px) scale(.97)'}], {duration:160, fill:'forwards'}).onfinish = () => el.remove(); };
  el.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (e.target === scr || (b && b.dataset.c === 'no')){ close(); return; }
    if (b && b.dataset.c === 'ok'){ close(); closeSheet(); setTimeout(o.onOk, 320); } });
}
const MODE_NM = {stop:'Adedonha', fluxo:'Segue o Fluxo', con:'Conexões', rabisco:'Rabisco Sem Fio', senha:'Super Senha'};
function gameClick(t){
  const d = t.dataset;
  if (d.sc){ setScore(d.sc, +d.d); return true; }
  if (d.fadj){ act({t:'fishAdj', id: d.fadj, d: +d.d}); return true; }
  if (d.mode && t.classList.contains('mcard')){
    if (NET.role !== 'host') return true;
    if (d.mode === 'free'){ if (G) endMode(); closeSheet(); return true; }
    if (G && G.mode === d.mode){ modeMin = false; closeSheet(); return true; }
    // com uma partida em andamento, trocar de jogo pede um segundo toque
    if (G && G.phase !== 'setup'){ const k = d.mode;
      confirmBox({title:`Trocar para ${MODE_NM[k]}?`, text:`A partida de ${MODE_NM[G.mode]} acaba aqui e todos vão para a configuração do novo jogo.`, ok:'Trocar de jogo', no:'Voltar', onOk: () => startMode(k)}); return true; }
    startMode(d.mode); return true;
  }
  if (d.kick){
    // dois toques para confirmar
    if (!t.classList.contains('armed')){ t.classList.add('armed'); t.textContent = 'Remover?'; setTimeout(() => { if (t.isConnected){ t.classList.remove('armed'); t.innerHTML = svg('<path d="M6 6l12 12M18 6 6 18"/>', 2.2); } }, 2500); return true; }
    kickPlayer(d.kick); return true;
  }
  if (d.bs){ S.g.balS = d.bs; save(); syncSheet(); setTimeout(() => balloon({id:'demo', name: P().name || 'Exemplo', accent:P().accent, icon:P().icon}, pick(['typing','drawing','erasing','ready']), true), 60); return true; }
  if (d.g === 'baltest'){ balloon({id:'demo', name: P().name || 'Exemplo', accent:P().accent, icon:P().icon}, pick(['typing','drawing','erasing','ready','join']), true); return true; }
  if (d.gal){ const g = galList().find(x => x.id === d.gal); if (g) openViewer(g); return true; }
  const a = d.g; if (!a) return false;
  if (a === 'tminus' || a === 'tplus') stepTimer(a === 'tplus' ? 1 : -1);
  else if (a === 'startT') startTimer(S.g.timerDur * 1000);
  else if (a === 'stopT') stopTimer();
  else if ((a === 'zero' || a === 'zeroNet') && zeroArm < Date.now()){ zeroArm = Date.now() + 3500; syncSheet(); setTimeout(() => { if (zeroArm && zeroArm <= Date.now() + 50){ zeroArm = 0; syncSheet(); } }, 3600); }
  else if (a === 'zero'){ zeroArm = 0; S.profiles.forEach(q => q.score = 0); save(); syncSheet(); renderScoreTag(); }
  else if (a === 'zeroNet'){ zeroArm = 0; NET.scores = {}; pushRoster(); syncSheet(); }
  else if (a === 'create'){ if ((S.g.netMode || 'online') === 'online'){ if (onlineOK()) createRoomOnline(); } else createRoom(); }
  else if (a === 'join'){ if ((S.g.netMode || 'online') === 'online'){ if (onlineOK()) openJoinOnline(); } else openJoin(); }
  else if (a === 'invite'){ if (NET.mode === 'online') openInviteOnline(); else openInvite(); }
  else if (a === 'tv') openTvPair();
  else if (a === 'openroom') openSheet('room', 'sala');
  else if (a === 'gotab'){ gtab = t.dataset.tab2; syncSheet(true); }
  else if (a === 'player') openSheet('player');
  else if (a === 'modeopen'){ modeMin = false; closeSheet(); }
  else if (a === 'restart'){ if (!G || NET.role !== 'host') return true;
    const k = G.mode;
    confirmBox({title:'Recomeçar a partida?', text:`O placar de ${MODE_NM[k]} volta a zero e todos voltam para a configuração. As regras escolhidas continuam.`, ok:'Recomeçar', no:'Voltar', warn:true, onOk: () => { if (G && G.mode === k) startMode(k); }}); }
  else if (a === 'end') endRoom();
  else if (a === 'leave') leaveRoom();
  else if (a === 'reveal') revealAll();
  else if (a === 'round'){ newRound(); }
  else if (a === 'collect') collectAll();
  else if (a === 'undoround'){ act({t:'undo'}); closeSheet(); }
  return true;
}


/* ================= laboratório (escondido): sala simulada com jogadores de mentira ================= */
// libera tocando 7 vezes na versão, em Ajustes. Fica só neste aparelho.
const BOT_NAMES = ['Ana','Beto','Caju','Duda','Enzo','Fafá','Gui','Helô','Iago','Juju','Kiko','Lara'];
const BOT_POOL = [['Pizza','Pizza','pizza','Sorvete','Chocolate'],['Azul','azul','Vermelho','Azul','Verde'],['Cachorro','Gato','Cachorro','cachorro','Papagaio'],['Praia','Praia','Montanha','praia','Cachoeira'],['Café','Café','Chá','Suco','café']];
const BOT_WORDS = {A:'Abacaxi,Amarelo,Ana,Arara,Aracaju,Advogado,Arroz,Anel,Adidas,Avatar',B:'Banana,Bege,Bruno,Baleia,Bahia,Bombeiro,Bolo,Bola,Boné,Batman',C:'Caju,Cinza,Carla,Cachorro,Curitiba,Cozinheiro,Coxinha,Cadeira,Coca-Cola,Carros',D:'Damasco,Dourado,Daniel,Dromedário,Dinamarca,Dentista,Doce de leite,Dado,Dell,Divertida Mente',E:'Ervilha,Esmeralda,Eduardo,Elefante,Espanha,Engenheiro,Empada,Escova,Elma Chips,Encanto',F:'Figo,Fúcsia,Fernanda,Foca,Fortaleza,Fotógrafo,Feijoada,Faca,Fiat,Frozen',G:'Goiaba,Grená,Gabriel,Girafa,Goiânia,Garçom,Guaraná,Garfo,Gol,Gladiador',H:'Hortelã,Havana,Helena,Hipopótamo,Holanda,Historiador,Hambúrguer,Harpa,Havaianas,Hulk',I:'Inhame,Índigo,Igor,Iguana,Itália,Instrutor,Iogurte,Ímã,Ipiranga,Interestelar',J:'Jaca,Jade,Juliana,Jacaré,Japão,Jornalista,Jujuba,Jarra,Jeep,Jumanji',K:'Kiwi,Kaki,Karina,Koala,Kuwait,Kickboxer,Kibe,Kit,Kibon,Kung Fu Panda',L:'Limão,Lilás,Lucas,Leão,Londres,Lixeiro,Lasanha,Lápis,Lacoste,Lilo e Stitch',M:'Manga,Marrom,Maria,Macaco,Manaus,Médico,Macarrão,Mesa,Mizuno,Moana',N:'Nectarina,Neve,Natália,Naja,Natal,Nutricionista,Nhoque,Navalha,Nike,Nemo',O:'Oliva,Ocre,Otávio,Onça,Olinda,Oculista,Omelete,Óculos,Omo,Oppenheimer',P:'Pera,Prata,Pedro,Pato,Paris,Professor,Pizza,Panela,Puma,Procurando Nemo',Q:'Quiabo,Quartzo,Quitéria,Quati,Quênia,Químico,Queijo,Quadro,Qualy,Quarteto Fantástico',R:'Romã,Rosa,Rafael,Rato,Recife,Repórter,Risoto,Relógio,Reebok,Rei Leão',S:'Siriguela,Salmão,Sofia,Sapo,Salvador,Sapateiro,Sushi,Sofá,Samsung,Shrek',T:'Tomate,Turquesa,Tiago,Tatu,Teresina,Taxista,Tapioca,Tesoura,Tramontina,Titanic',U:'Uva,Uva-passa,Ursula,Urso,Uruguai,Urologista,Umbu,Unha,Uber,Up',V:'Vagem,Verde,Vitória,Vaca,Veneza,Veterinário,Vatapá,Vela,Vivo,Velozes e Furiosos',W:'Wasabi,Wengé,Wagner,Wallaby,Washington,Web designer,Waffle,Walkman,Whirlpool,Wall-E',X:'Xuxu,Xadrez,Xuxa,Xexéu,Xangai,Xerife,Xis-salada,Xícara,Xiaomi,X-Men',Y:'Yakisoba,Yellow,Yasmin,Yak,York,Youtuber,Yakult,Yoyô,Yamaha,Yesterday',Z:'Zimbro,Zinco,Zeca,Zebra,Zâmbia,Zelador,Zabaione,Zíper,Zara,Zootopia'};
const SIM = {bots:[], iv:0, round:0};
function devHTML(){
  const n = SIM.bots.filter(b => !b.dead).length;
  const real = NET.role === 'host' && NET.mode !== 'sim';
  return `<div class="sec"><div class="sec-t">Laboratório</div>
    ${n ? `${fsub(`${n} jogador${n > 1 ? 'es' : ''} de mentira ${real ? 'nesta sala' + (NET.mode === 'online' ? ' (o telão funciona normalmente)' : '') : 'na sala simulada'}.`)}<div class="nv-row"><button class="nbtn press" data-dev="add">+1 jogador</button><button class="nbtn pri press" data-dev="end">${real ? 'Tirar os de mentira' : 'Encerrar simulação'}</button></div>`
      : real ? `${fsub('Põe jogadores automáticos na sua sala. Eles digitam, marcam Pronto, respondem e reagem, e aparecem no telão.')}<div class="nv-row"><button class="nbtn press" data-dev="3">+3</button><button class="nbtn press" data-dev="5">+5</button><button class="nbtn pri press" data-dev="8">+8 jogadores</button></div>`
      : `${fsub('Abre uma sala de teste com jogadores automáticos. Eles digitam, marcam Pronto, respondem nos modos e reagem. Com internet, a sala é de verdade: dá para ligar o telão.')}<div class="nv-row"><button class="nbtn press" data-dev="3">3</button><button class="nbtn press" data-dev="5">5</button><button class="nbtn pri press" data-dev="8">8 jogadores</button></div>`}
    <div class="nv-row" style="margin-top:8px"><button class="nbtn press" data-dev="log">Copiar registro da rede</button><button class="nbtn press" data-dev="off">Esconder laboratório</button></div></div>`;
}
/* ---------- laboratório › animações do Conexões: dispara cada efeito na hora, numa sala simulada ---------- */
const LAB = () => { const L = S.g.lab || (S.g.lab = {fx:'enc', p:6, n:3}); if (!L.ds) L.ds = 'card'; return L; };
function labHTML(){
  const L = LAB(), b = (k, v, t, on) => `<button class="nbtn press ${on ? 'pri' : ''}" data-lab="${k}" data-v="${v}">${t}</button>`;
  const sg = (k, opts, cur) => `<div class="seg" data-labseg="${k}">${opts.map(([v, l]) => `<button data-v="${v}" ${pressed(v === cur)}>${l}</button>`).join('')}</div>`;
  const P = [3, 4, 5, 6, 7, 8], N = []; for (let i = 2; i <= L.p; i++) N.push(i);
  return `<div class="sec"><div class="sec-t">Animações do Conexões</div>
    ${fsub('Abre uma sala de mentira já na revelação e dispara o efeito escolhido. Não use com gente de verdade na sala.')}
    <div class="labl">Efeito do match</div>${sg('fx', [['enc', 'Encontro'], ['fan', 'Leque de cartas']], L.fx)}
    <div class="labl">Jogadores na mesa</div>${sg('p', P.map(v => [String(v), v]), String(L.p))}
    <div class="labl">Pensaram igual · <b>${cxStreak(L.n, L.p).t}</b></div>${sg('n', N.map(v => [String(v), v]), String(L.n))}
    <div class="labg">${b('go', 'match', 'Ver match', true)}${b('go', 'vote', 'Votação')}${b('go', 'ok', 'Vale')}${b('go', 'bad', 'Não vale')}${b('go', 'end', 'Fim de jogo')}${b('go', 'write', 'Tela de escrever')}</div>
    ${fsub('Depois do primeiro, um painel pequeno fica por cima do jogo para repetir sem voltar aqui.')}</div>
    <div class="sec"><div class="sec-t">Animações da Adedonha</div>
    ${fsub('Sorteia uma letra numa partida de mentira, no estilo escolhido. O sorteio pode enganar no final, então repita para ver as variações.')}
    <div class="labl">Sorteio da letra</div>${sg('ds', DRAW_ST, L.ds)}
    <div class="labg">${b('go', 'letter', 'Sortear letra', true)}${b('go', 'stopend', 'Fim de jogo')}</div></div>
    <div class="sec"><div class="sec-t">Animações do Rabisco Sem Fio</div>
    ${fsub('Monta uma partida de mentira com os cadernos já preenchidos e para no ponto escolhido. Na revelação, toque em Mostrar a próxima página.')}
    <div class="labg">${b('go', 'rsdeal', 'Sorteio da palavra', true)}${b('go', 'rsrev', 'Revelação')}${b('go', 'rsend', 'Fim de jogo')}</div></div>
    <div class="sec"><div class="sec-t">Animações do Super Senha</div>
    ${fsub('Monta uma partida de mentira com jogadores de mentira e começa uma vez com este celular marcando. Na testa, toque à direita (acertou), à esquerda (pular) ou segure (anular).')}
    <div class="labg">${b('go', 'ssnt', 'Pilha na testa', true)}${b('go', 'ssplate', 'Letreiro')}${b('go', 'sstv', 'Controle (telão)')}${b('go', 'sslr', 'Rajada')}${b('go', 'ssdraw', 'Sorteio das equipes')}${b('go', 'ssend', 'Fim de jogo')}</div></div>`;
}
let labBusy = false;
async function labRun(what){
  if (labBusy) return; const L = LAB(), W = ms => new Promise(r => setTimeout(r, ms));
  const bots = () => SIM.bots.filter(b => !b.dead).length;
  if (NET.role && !(NET.role === 'host' && gPlayers().length - 1 <= bots())){ toast('Saia da sala com gente de verdade para ver as animações'); return; }
  labBusy = true; MV.labOn = true;
  // a folha fecha primeiro e o jogo aparece inteiro antes do efeito começar (para não perder o início)
  if (document.body.classList.contains('settings')){ closeSheet(); await W(420); }
  if (G && modeMin){ modeMin = false; renderMode(); await W(250); }
  try {
    const need = Math.max(L.p, what === 'end' ? 4 : 3) - 1;
    if (!NET.role){ simStart(need); await W(700 + need * 400); }
    else if (bots() < need){ for (let i = bots(); i < need; i++){ simAddBot(); await W(380); } await W(500); }
    if (/^ss/.test(what)){ await ssLab(what, W); return; }
    if (what === 'rsdeal' || what === 'rsrev' || what === 'rsend'){
      if (TM.run) stopTimer(); startMode('rabisco'); await W(500);
      act({t:'cfg', k:'dt', v:0}); act({t:'cfg', k:'rounds', v:1}); act({t:'start'}); await W(500);
      if (what === 'rsdeal') return;
      act({t:'dealGo'}); await W(300);
      for (let s = 1; s <= G.S && G.phase === 'step'; s++) G.order.slice().forEach(id => rsAct(id, s % 2 ? {t:'rsDraw', d: rsScribble()} : {t:'rsGuess', x: pick(RS_WORDS)}, false));
      if (what === 'rsrev'){ if (G.phase === 'reveal'){ act({t:'rsPick', i:0}); act({t:'rsNext'}); await W(900); act({t:'rsNext'}); } return; }
      gAll().forEach((id, i) => { G.totals[id] = [9, 7, 7, 4, 3, 2, 1, 0][i] || 0; });
      G.round = 1; G.phase = 'end'; G.v0 = Date.now(); gPush(); return;
    }
    if (what === 'letter' || what === 'stopend'){
      // Adedonha: partida nova a cada vez (o sorteio só acontece a partir da configuração)
      if (TM.run) stopTimer(); startMode('stop'); await W(500);
      G.cfg.draw = L.ds; gPush();
      if (what === 'letter'){ act({t:'start'}); return; }
      const ids = gAll(); ids.forEach((id, i) => { G.totals[id] = [58, 47, 47, 31, 22, 15, 9, 4][i] || 2; });
      G.round = 3; G.phase = 'end'; G.v0 = Date.now(); gPush(); return;
    }
    const ready = G && G.mode === 'con' && G.phase === 'reveal';
    if (what === 'write'){
      if (!G || G.mode !== 'con') startMode('con');
      if (G.phase !== 'setup'){ hostClear(cxT); if (TM.run) stopTimer(); G.phase = 'setup'; gPush(); await W(300); }
      act({t:'start'}); await W(400); act({t:'go'}); return;
    }
    if (!ready){
      if (!G || G.mode !== 'con') startMode('con');
      if (G.phase !== 'setup'){ hostClear(cxT); if (TM.run) stopTimer(); G.phase = 'setup'; gPush(); }
      await W(400); act({t:'start'}); await W(500); act({t:'go'}); await W(400);
      gAll().forEach(id => { G.ans[id] = Array(10).fill('Avião'); }); MV.cxa = Array(10).fill('Avião'); cxCollect(); await W(2000);
    }
    hostClear(cxT); G.cfg.rev = 'tap'; G.cfg.mfx = L.fx;
    const all = gAll(), P = Math.min(L.p, all.length), o = [...all.filter(id => id !== myId()), myId()].slice(-P).reverse();
    if (what === 'end'){
      o.forEach((id, i) => { G.totals[id] = [14, 11, 9, 7, 5, 4, 3, 2][i] || 1; G.stars[id] = [3, 2, 2, 1, 0][i] || 0; Object.assign(cxSt(id), {m:[4, 3, 3, 1, 0][i] || 0, solo:[5, 6, 2, 3, 4][i] || 1, bad:[1, 0, 3, 1, 2][i] || 0, blank:[0, 2, 0, 4, 1][i] || 0, vy:[6, 8, 2, 9, 3][i] || 1, vn:[2, 1, 7, 0, 3][i] || 0, fast:[1, 0, 0, 1, 0][i] || 0, long:['Avião', 'Batata frita com cheddar', 'Elfo', 'Mar', 'Sol'][i] || 'Lua'}); });
      G.mates[[o[0], o[1]].sort().join('|')] = 3; G.big = {who:o.slice(0, 3), t:'Gandalf', lbl:'Mago + Personagem', r:1}; G.table = 1; G.best = {id:o[2], t:'Vassoura voadora', lbl:'Mago + Viagem', r:1};
      if (TM.run) stopTimer(); G.phase = 'end'; G.round = Math.max(1, G.round); G.v0 = Date.now(); gPush(); return;
    }
    G.order = o.slice(); G.ord = o.slice(); G.pend = false; G.groups = [];
    const n = Math.min(L.n, P), who = o.slice(0, n - 1), me = what === 'match' ? o[n - 1] : o.find(id => id !== myId()) || o[0];
    if (what === 'match') G.groups = [{id: ++G.gseq, t:'Avião', key: cxKey('Avião'), who, bad:false, ts: ++G.tick}];
    G.ri = G.ord.indexOf(me); G.cur = {id: me, t:'Avião', key: cxKey('Avião'), st:'flip', at: Date.now(), n: ++G.curN}; gPush();
    await W(950); hostClear(cxT);
    if (what === 'match'){ Object.assign(G.cur, {st:'match', gi:0, at:Date.now()}); gPush(); cxTimer(cxMatchMs(n), cxCommit); }
    else if (what === 'vote'){ Object.assign(G.cur, {st:'vote', yes:[me], no:[], at:Date.now()}); gPush(); }
    else { Object.assign(G.cur, {st:'verdict', ok: what === 'ok', at:Date.now()}); gPush(); cxTimer(2000, cxCommit); }
  } finally { labBusy = false; labBar(); }
}
/* painel flutuante do laboratório: fica por cima do jogo para repetir os efeitos na hora */
function labBar(){
  let el = $('#labBar'); const on = S.g.dev && MV.labOn && G && (G.mode === 'con' || G.mode === 'stop');
  if (!on){ if (el) el.remove(); return; }
  if (!el){ el = document.createElement('div'); el.id = 'labBar'; document.body.appendChild(el);
    el.addEventListener('click', e => { const t = e.target.closest('button'); if (!t) return; const L = LAB(), d = t.dataset;
      if (d.lx === 'min'){ MV.labMin = !MV.labMin; labBar(); return; }
      if (d.lx === 'off'){ MV.labOn = false; labBar(); return; }
      if (d.lx === 'fx'){ L.fx = L.fx === 'enc' ? 'fan' : 'enc'; save(); labBar(); return; }
      if (d.lx === 'ds'){ L.ds = d.v; save(); labBar(); return; }
      if (d.lx === 'p'){ L.p = Math.max(3, Math.min(8, L.p + +d.d)); L.n = Math.min(L.n, L.p); save(); labBar(); return; }
      if (d.lx === 'n'){ L.n = Math.max(2, Math.min(L.p, L.n + +d.d)); save(); labBar(); return; }
      if (d.lg) labRun(d.lg); }); }
  const L = LAB();
  el.className = MV.labMin ? 'min' : '';
  if (!MV.labMin && G.mode === 'stop'){ el.className = '';
    el.innerHTML = `<div class="lb-r">${DRAW_ST.map(([v, l]) => `<button class="${L.ds === v ? 'lb-fx' : ''}" data-lx="ds" data-v="${v}">${l.replace("-", "\u2011")}</button>`).join('')}<button data-lx="min" aria-label="Recolher">${ico('chev')}</button><button data-lx="off" aria-label="Fechar">${ico('no')}</button></div>
    <div class="lb-r lb-go"><button class="pri" data-lg="letter">Sortear letra</button><button data-lg="stopend">Fim de jogo</button></div>`; return; }
  el.innerHTML = MV.labMin ? `<button data-lx="min">Lab</button>` : `<div class="lb-r"><button class="lb-fx" data-lx="fx">${L.fx === 'enc' ? 'Encontro' : 'Leque'}</button>
    <span class="lb-st"><button data-lx="p" data-d="-1">−</button><em>mesa ${L.p}</em><button data-lx="p" data-d="1">+</button></span>
    <span class="lb-st"><button data-lx="n" data-d="-1">−</button><em>iguais ${L.n}</em><button data-lx="n" data-d="1">+</button></span>
    <button data-lx="min" aria-label="Recolher">${ico('chev')}</button><button data-lx="off" aria-label="Fechar">${ico('no')}</button></div>
    <div class="lb-r lb-go"><button class="pri" data-lg="match">${cxStreak(L.n, L.p).t.replace('!', '')}</button><button data-lg="vote">Votação</button><button data-lg="ok">Vale</button><button data-lg="bad">Não vale</button><button data-lg="end">Fim</button></div>`;
}
let verTaps = 0, verT = 0;
sheetBody.addEventListener('click', e => {
  if (e.target.closest('#verSec')){
    clearTimeout(verT); verT = setTimeout(() => verTaps = 0, 2500);
    if (++verTaps >= 7){ verTaps = 0; S.g.dev = !S.g.dev; save(); toast(S.g.dev ? 'Laboratório liberado' : 'Laboratório escondido'); syncSheet(); }
    return;
  }
  const lb = e.target.closest('[data-lab]'); if (lb){ labRun(lb.dataset.v); return; }
  const ls = e.target.closest('[data-labseg] > button');
  if (ls){ const L = LAB(), k = ls.parentNode.dataset.labseg, v = ls.dataset.v;
    L[k] = k === 'fx' || k === 'ds' ? v : +v; if (L.n > L.p) L.n = L.p; save(); syncSheet(); return; }
  const b = e.target.closest('[data-dev]'); if (!b) return;
  const v = b.dataset.dev;
  if (v === 'off'){ S.g.dev = false; save(); syncSheet(); return; }
  // diagnóstico: o que a rede fez nesta sessão (entradas, quedas, voltas), para mandar quando algo der errado
  if (v === 'log'){ const txt = `Lousa ${$('#verSec') ? $('#verSec').textContent : ''} · ${navigator.userAgent}\n` + NLOG.map(l => l.join(' ')).join('\n');
    (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('Registro copiado. Cole na conversa'), () => toast('Não deu para copiar')); return; }
  if (v === 'end'){ simEnd(); syncSheet(); return; }
  if (v === 'add'){ simAddBot(); syncSheet(); return; }
  simStart(+v); syncSheet();
});
function simStart(n){
  if (NET.role === 'host'){ for (let i = 0; i < n; i++) setTimeout(simAddBot, 250 + i * 380); toast(`Entrando ${n} jogadores de mentira`); return; }
  if (NET.role){ toast('Saia da sala atual antes de simular'); return; }
  // com internet a simulação vira uma sala de verdade: o telão e outros celulares podem entrar junto
  if (onlineOK()){
    createRoomOnline(); if (NET.role !== 'host') return;
    nvClose(); SIM.bots = []; SIM.round = 0; NET.scores = {};
    for (let i = 0; i < n; i++) setTimeout(simAddBot, 250 + i * 380);
    toast(`Sala ${NET.code} com ${n} jogadores de mentira`);
    return;
  }
  NET.role = 'host'; NET.mode = 'sim'; NET.code = 'SIM'; NET.feed = []; NET.hostName = P().name || 'Anfitrião'; NET.scores = {}; NET.phase = 'writing'; NET.gallery = null; NET.live = {};
  roomAwake(true); SIM.bots = []; SIM.round = 0;
  pushRoster();
  for (let i = 0; i < n; i++) setTimeout(simAddBot, 250 + i * 380);
  clearInterval(SIM.iv); SIM.iv = setInterval(simPulse, 1500);
  toast(`Simulação com ${n} jogadores`);
}
function simEnd(){
  clearInterval(SIM.iv); SIM.iv = 0;
  const bots = SIM.bots; SIM.bots = [];
  bots.forEach(b => { botKill(b); if (NET.peers.get(b.card.id) === b.pe) NET.peers.delete(b.card.id); if (G && G.ans) delete G.ans[b.card.id]; });
  if (NET.mode === 'sim' && NET.role === 'host') endRoom();
  else if (NET.role === 'host'){ pushRoster(); if (G) gPush(); }
}
/* os de mentira também entram numa sala de verdade (com internet ou por QR): dá para testar o telão e os celulares juntos */
function simAddBot(){
  if (NET.role !== 'host') return;
  if (!SIM.iv) SIM.iv = setInterval(simPulse, 1500);
  const used = new Set(SIM.bots.map(b => b.card.name)), name = BOT_NAMES.find(x => !used.has(x)) || ('Bot ' + (SIM.bots.length + 1));
  const ik = Object.keys(ICONS);
  const bot = {t:[], dead:false, key:'', ans:{}, voted:{}};
  bot.card = {id:'bot-' + uid().slice(0, 6), name, icon: ik[(SIM.bots.length * 7 + 3) % ik.length], accent: ACCENTS[(SIM.bots.length * 5 + 2) % ACCENTS.length], theme: P().theme};
  bot.pe = {open:true, st:'idle', card:null, send: m => botRecv(bot, m), close: () => botKill(bot)};
  NET.peers.set(bot.card.id, bot.pe); SIM.bots.push(bot);
  hostMsg(bot.pe, {k:'hello', p: bot.card});
  botThink(bot);
}
function botKill(b){ b.dead = true; b.t.forEach(clearTimeout); b.t = []; if (b.pe) b.pe.open = false; }
const botLater = (b, ms, f) => { b.t.push(setTimeout(() => { if (!b.dead && NET.role === 'host') f(); }, ms)); };
const botSend = (b, m) => { if (!b.dead && b.pe.open) hostMsg(b.pe, m); };
const brnd = (a, z) => a + Math.random() * (z - a);
function botSnap(b){
  const d = snapOf(P()); d.name = b.card.name; d.icon = b.card.icon; d.accent = b.card.accent; d.strokes = []; d.ref = null;
  d.text = b.text || ''; return d;
}
// palavras de verdade; a posição da categoria ajuda a acertar o tipo (nome, animal, cidade...) e às vezes repete para dar empate
function botWord(L, i, name){ const l = (BOT_WORDS[L] || L + 'ato').split(','); const n = normT(name || ''); const k = /nome/.test(n) ? 2 : /animal/.test(n) ? 3 : /cidade|estado|pais/.test(n) ? 4 : /profiss/.test(n) ? 5 : /comida/.test(n) ? 6 : /objeto/.test(n) ? 7 : /marca/.test(n) ? 8 : /filme|serie/.test(n) ? 9 : /fruta|verdura/.test(n) ? 0 : /^cor\b|\bcor$/.test(n) ? 1 : -1; return k >= 0 && Math.random() < .8 ? l[k] : pick(l); }
/* mensagens do anfitrião para o jogador de mentira */
function botRecv(b, m){
  if (b.dead) return;
  if (m.k === 'kick' || m.k === 'bye'){ botKill(b); return; }
  if ((m.k === 'reveal' || m.k === 'collect') && b === SIM.bots.find(x => !x.dead)) SIM.round++;
  if (m.k === 'reveal' || m.k === 'collect'){ botLater(b, brnd(250, 1200), () => botSend(b, {k:'snap', d: botSnap(b), final:true})); return; }
  if (m.k === 'gallery'){ if (Math.random() < .45) botLater(b, brnd(1500, 6000), () => botSend(b, {k:'react', e: pick(REACTS)})); return; }
  if (m.k === 'round' || m.k === 'roster' || m.k === 'gs' || m.k === 'timer' || m.k === 'spect') botThink(b);
}
/* cada jogador de mentira olha o estado do jogo e decide o que fazer, uma vez por situação */
function botThink(b){
  if (b.dead) return;
  if (G && G.mode === 'rabisco'){ rsBotThink(b, G); return; }
  if (G && G.mode === 'senha'){ ssBotThink(b, G); return; }
  const g = G, phase = g ? g.mode + ':' + g.phase + ':' + (g.round || 0) + ':' + (g.letter || '') + ':' + (g.si || 0) + (g.mode === 'con' ? ':' + (g.pi || 0) + ':' + (g.ri || 0) + ':' + (g.cur ? g.cur.n + g.cur.st : '') + ':' + (g.pend ? 1 : 0) + ':' + ((g.roll || {}).n || 0) : '') : 'free:' + NET.phase;
  if (phase === b.key) return;
  b.key = phase;
  if (!g || (g.mode === 'fluxo' && (g.phase === 'write'))){
    if (NET.phase !== 'writing' || b.pe.spect) return;
    if (revModeNow() === 'timer' && !TM.run){ b.key = ''; return; } // no tempo igual, só começam quando o tempo corre
    const pool = BOT_POOL[SIM.round % BOT_POOL.length];
    b.text = pick(pool);
    botLater(b, brnd(600, 3500), () => botSend(b, {k:'st', s:'typing'}));
    if (Math.random() < .25) botLater(b, brnd(3500, 6000), () => botSend(b, {k:'st', s:'erasing'}));
    if (!NET.secret) botLater(b, brnd(4000, 7000), () => botSend(b, {k:'snap', d: botSnap(b)}));
    botLater(b, brnd(6000, 9000), () => botSend(b, {k:'st', s:'idle'}));
    if (revTogether()) botLater(b, brnd(5000, 16000), () => { if (NET.phase === 'writing') botSend(b, {k:'ready', v:true}); });
    return;
  }
  if (g.mode === 'con'){ cxBotThink(b, g); return; }
  if (g.mode === 'stop'){
    const ga = a => botSend(b, {k:'ga', a});
    if (g.phase === 'setup'){
      g.cats.forEach((c, i) => { if (b.voted[c.id]) return; b.voted[c.id] = 1; botLater(b, brnd(400, 4000) + i * 120, () => ga({t:'catVote', id: c.id, v: Math.random() < .75 ? 1 : -1})); });
      if (!b.added && Math.random() < .3){ b.added = 1; botLater(b, brnd(1500, 5000), () => ga({t:'catAdd', name: pick(['Time de futebol','Instrumento','Bebida','Esporte','Doce'])})); }
      b.key = ''; // continua votando nas categorias novas
      return;
    }
    if (g.phase === 'play'){
      b.ans = {};
      botLater(b, brnd(300, 1500), () => botSend(b, {k:'st', s:'typing'}));
      g.final.forEach((_, i) => botLater(b, brnd(2000, Math.max(4000, (g.cfg.time || 60) * 700)), () => {
        if (Math.random() < .85) b.ans[i] = botWord(g.letter, i, g.final[i]);
        ga({t:'ans', a: Object.assign({}, b.ans)});
      }));
      return;
    }
    if (g.phase === 'stopping' || g.phase === 'collect'){ ga({t:'ans', a: Object.assign({}, b.ans)}); return; }
    if (g.phase === 'review' && g.seq){
      const it = g.seq[g.si];
      if (it && !it.recap && it.id !== b.card.id && !voteCanon(it.ci, it.id)) botLater(b, brnd(700, 3200), () => { if (G && G.seq && G.si === g.si) ga({t:'vote', k: it.id + '|' + it.ci, v: Math.random() < .82 ? 1 : -1}); });
      return;
    }
    if (g.phase === 'review' && g.marks){ if (Math.random() < .15){ const others = Object.keys(g.ans || {}).filter(id => id !== b.card.id); if (others.length) botLater(b, brnd(1000, 4000), () => ga({t:'bad', k: pick(others) + '|' + Math.floor(Math.random() * g.final.length)})); } b.key = phase + ':' + (g.ci || 0) + ':' + (g.pi || 0); return; }
  }
}
/* pulso: mantém os de mentira "vivos" e percebe rodada nova */
function simPulse(){
  if (NET.role !== 'host' || !SIM.bots.some(b => !b.dead)){ clearInterval(SIM.iv); SIM.iv = 0; return; }
  for (const b of SIM.bots) if (!b.dead){ b.pe.seen = Date.now(); botThink(b); }
}
/* ================= viewport / início ================= */
const vv = window.visualViewport;
/* o "voltar" do Android fecha o teclado mas deixa o cursor piscando: quando o teclado some, a edição termina */
let vvMax = vv ? vv.height : innerHeight;
function kbWatch(){
  if (!vv) return;
  if (!editing){ vvMax = vv.height; kbOpen = false; return; }
  if (vv.height > vvMax) vvMax = vv.height;
  if (vv.height < vvMax * .78) kbOpen = true;
  else if (kbOpen && vv.height > vvMax * .9){ kbOpen = false; txt.blur(); }
}
/* o iPhone dispara dezenas de eventos de rolagem enquanto se digita: junta tudo num ajuste por quadro e só mexe no que mudou */
let vvRaf = 0, vvLast = '';
function fitVV(){ if (vvRaf) return; vvRaf = requestAnimationFrame(() => { vvRaf = 0; fitVVNow(); }); }
function fitVVNow(){
  kbWatch(); fullH(); if (!vv || presenting) return;
  const h = Math.round(vv.height), t = Math.round(vv.offsetTop), mOn = typeof modeEl !== 'undefined' && !modeEl.hidden;
  const sig = h + ',' + t + ',' + mOn; if (sig === vvLast) return; vvLast = sig;
  // com um modo aberto, a altura do quadro não muda (mudar faria a lousa ser redesenhada a cada tecla); só a tela do modo acompanha
  if (!mOn || !app.style.height) app.style.height = h + 'px';
  app.style.top = t + 'px';
  // as telas dos modos acompanham a parte visível (acima do teclado): no iPhone a página não fica "presa" lá embaixo
  if (mOn){ modeEl.style.top = (t + 58) + 'px'; modeEl.style.bottom = 'auto'; modeEl.style.height = Math.max(160, h - 58) + 'px'; }
  // teclado aberto: telas que se ajustam (Conexões, um por vez) escondem o que não cabe
  if (typeof modeEl !== 'undefined') modeEl.classList.toggle('kbo', !!(mOn && h < fullH() * .8));
}
// o teclado pode fechar enquanto a apresentação ou um modo está na frente: reajusta a altura quando voltar
const refitVV = () => { [60, 350, 800].forEach(ms => setTimeout(() => { if (!document.activeElement || document.activeElement === document.body){ const se = document.scrollingElement; if (se && se.scrollTop) se.scrollTop = 0; } fitVV(); }, ms)); };
document.addEventListener('focusout', refitVV);
if (vv){ vv.addEventListener('resize', fitVV); vv.addEventListener('scroll', fitVV); fitVV(); }
let roW = 0, roH = 0;
new ResizeObserver(() => { if (board.clientWidth === roW && board.clientHeight === roH) return; roW = board.clientWidth; roH = board.clientHeight; render(); }).observe(board);
if (document.fonts){
  document.fonts.ready.then(() => render());
  document.fonts.addEventListener && document.fonts.addEventListener('loadingdone', () => render());
  Object.values(FONTS).forEach(f => { try{ document.fonts.load(`${f.w} 40px ${f.f}`).catch(() => {}); }catch(_){} });
}
document.addEventListener('gesturestart', e => e.preventDefault());
txt.textContent = P().text;
updateFsBtn();
updateMuteBtn();
applyTheme(); applyLay();
if (S.g.balS === 'bolhas') S.g.balS = 'live';
armBack();
// voltou depois de fechar sem querer: retoma a sala (só no modo com internet)
setTimeout(() => {
  let ss = null; try{ ss = JSON.parse(localStorage.getItem(SESS) || 'null'); }catch(_){}
  nlog('boot', JSON.stringify(ss), !!NET.role, NV.mode, onlineOK());
  if (!ss || TV.on || NET.role || NV.mode === 'joinOn' || TV.auto || Date.now() - ss.t > 3 * 3600e3 || !onlineOK() || !ss.code) return;
  if (ss.role === 'host'){ createRoomOnline(ss); return; }
  const base = ss.retry || Date.now(); NV.resume = {code: ss.code, base, until: base + 600000};
  toast(`Voltando para a sala ${ss.code}…`, 'Cancelar', () => { NV.resume = null; joinStop(); joinSeq++; clearSess(); if (NET.room && !NET.role){ const r = NET.room; NET.room = null; r.leave().catch(() => {}); } });
  joinRoomOnline(ss.code);
}, 600);
// o quadro guarda o que ficou da última vez; avisa para não confundir com uma partida em andamento
if (!TV.on && (P().text.trim() || P().strokes.length) && !localStorage.getItem('lousa.sess')) setTimeout(() => toast('Quadro da última vez', 'Limpar', () => $('#clearBtn').click()), 900);
// link de convite (#sala-CODIGO): abre direto a entrada na sala
(function(){
  const m = (location.hash || '').match(/^#sala-([A-Za-z]{2,6}-\d{2}|\d{4})$/);
  if (!m) return;
  try{ history.replaceState(null, '', location.pathname + location.search); }catch(_){}
  if (onlineOK()) setTimeout(() => openJoinOnline(m[1].toUpperCase()), 400);
})();
cmPoly();
if (TV.on) tvBoot();
// gancho só para testes automatizados no arquivo local
if (location.protocol === 'file:') window.__ev = src => eval(src);
// no site (https), guarda o app para abrir sem internet
if ('serviceWorker' in navigator && location.protocol === 'https:' && !/claude\.(ai|site)|claudeusercontent/.test(location.hostname)) navigator.serviceWorker.register('sw.js', {updateViaCache:'none'}).then(r => r.update()).catch(() => {});
})();
