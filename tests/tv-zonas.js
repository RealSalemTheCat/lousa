// Telão: mede as zonas da tela a cada 100 ms, do pareamento ao fim de cada jogo, em vários tamanhos de tela e mesas.
// Grava o retângulo de .tv-top, .tv-main, #tvStrip, .tv-foot e do conteúdo da cena. Falha se:
//   - alguma zona muda de tamanho ou posição dentro de uma mesma cena (ZONA);
//   - o conteúdo da cena encosta ou passa por cima do cabeçalho ou da faixa de jogadores (INVADE);
//   - algo da cena (texto, cartão) sai do palco por dentro (VAZA);
//   - algum nó é reinserido (MOVIDOS) ou a escala da cena muda (ESCALAS).
// Uso: node tests/tv-zonas.js                       (todas as telas e mesas, 2 de cada vez, ~25 min)
//      TELAS=1845x955 MESAS=5 JOGOS=con node tests/tv-zonas.js
//      JOGOS=pair,lobby,stop,con,fluxo,rs   FOTOS=0 (sem imagens)   PAR=1 (uma combinação por vez)
// Imagens: tests/out/tvz-<tela>-<mesa>-<cena>.png (uma por cena, no meio dela) e relatório em tests/out/tvz-relatorio.txt
const { chromium } = require('playwright');
const fs = require('fs');
const { URL, OUT } = require('./lib');
const ALL_T = ['1845x955', '1836x948', '1920x1080', '3840x2160', '800x1280'];
const TELAS = (process.env.TELAS || ALL_T.join(',')).split(',');
const MESAS = (process.env.MESAS || '2,5,11').split(',').map(Number);
const JOGOS = (process.env.JOGOS || 'pair,lobby,stop,con,fluxo,rs').split(',');
const FOTOS = process.env.FOTOS !== '0', PAR = +(process.env.PAR || 2);
const NOMES = ['Maria Eduarda', 'Ana', 'Beto Carvalho', 'Caju', 'Duda', 'Enzo Gabriel', 'Fafá', 'Gui', 'Heloísa', 'Iago', 'Juju', 'Kiko', 'Lara'];

const GAPS = `(() => { const out = {}; const sc = document.querySelector('#tv'); if (!sc) return '';
  const icons = sc.querySelectorAll('.tv-av, .mav, svg, .tvx-n, .tvk-pos, .pos');
  for (const ic of icons){ if (ic.closest('svg') !== ic && ic.tagName.toLowerCase() !== 'svg' && ic.closest('svg')) continue;
    if (ic.tagName.toLowerCase() === 'svg' && ic.parentElement && ic.parentElement.children.length === 1 && ic.parentElement.textContent.trim() === '') { /* ícone dentro de caixa: mede a caixa */ }
    const box = (ic.tagName.toLowerCase() === 'svg' && ic.parentElement && ic.parentElement.children.length === 1 && !ic.parentElement.textContent.trim()) ? ic.parentElement : ic;
    const r = box.getBoundingClientRect(); if (r.width < 8 || r.height < 8) continue; const cs = getComputedStyle(box); if (cs.visibility === 'hidden') continue;
    let nx = box.nextElementSibling; while (nx && (!nx.textContent.trim() || getComputedStyle(nx).display === 'none')) nx = nx.nextElementSibling;
    let txt = null; if (nx) txt = nx; else { const tn = [...box.parentNode.childNodes].slice([...box.parentNode.childNodes].indexOf(box) + 1).find(n => n.nodeType === 3 && n.nodeValue.trim()); if (tn){ const rg = document.createRange(); rg.selectNodeContents(tn); txt = rg; } }
    if (!txt) continue; const q = txt.getBoundingClientRect(); if (!q.width) continue;
    if (Math.abs((q.top + q.bottom) / 2 - (r.top + r.bottom) / 2) > r.height * .6) continue; // não está na mesma linha
    const gap = q.left - r.right, k = (box.parentElement.className.baseVal !== undefined ? '' : String(box.parentElement.className).split(' ')[0]) + '>' + (box.className.baseVal !== undefined ? 'svg' : String(box.className).split(' ')[0]);
    const ratio = +(gap / r.height).toFixed(2); if (!out[k]) out[k] = [Math.round(r.height), Math.round(gap), ratio]; }
  const off = [...sc.querySelectorAll('.tv-av, .mav')].filter(a => { const r = a.getBoundingClientRect(); if (r.width < 8) return false; const k = a.firstElementChild; let q;
    if (k) q = k.getBoundingClientRect(); else { const rg = document.createRange(); rg.selectNodeContents(a); q = rg.getBoundingClientRect(); }
    return q.width && Math.abs((q.left + q.right) / 2 - (r.left + r.right) / 2) > r.width * .12; }).map(a => a.parentElement.className.toString().split(' ')[0]);
  return Object.entries(out).map(([k, v]) => k + ' h' + v[0] + ' gap' + v[1] + ' (' + v[2] + ')').join(' | ') + (off.length ? ' | DESCENTRADO ' + [...new Set(off)].join(',') : ''); })()`;
// roda dentro da TV: amostra a cada 100 ms
const SAMPLER = `(() => {
  if (window.__z) return; const Z = window.__z = {s:[], deep:[], mv:[], n:0};
  const R = e => { if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
  const vis = e => { const cs = getComputedStyle(e); return cs.display !== 'none' && cs.visibility !== 'hidden'; };
  const rm = new Map();
  new MutationObserver(ms => ms.forEach(m => { m.removedNodes.forEach(n => rm.set(n, performance.now())); m.addedNodes.forEach(n => { if (rm.has(n) && performance.now() - rm.get(n) < 80 && n.nodeType === 1) Z.mv.push((G ? G.mode + '/' + G.phase : 'free') + ' ' + String(n.className).slice(0, 24) + ' em ' + String(m.target.className).slice(0, 20)); }); })).observe(document.querySelector('#tv'), {subtree:true, childList:true});
  const key = () => { const w = document.querySelector('.tv-scw:not(.out)'); return w ? w.dataset.k : '-'; };
  setInterval(() => {
    const w = document.querySelector('.tv-scw:not(.out)'), sc = w && w.querySelector('.tv-sc');
    let box = null;
    if (sc){ let l = 1e9, t = 1e9, r = -1e9, b = -1e9;
      for (const k of sc.children){ if (k.classList.contains('tv-gone')) continue; const cs = getComputedStyle(k); if (cs.position === 'absolute' || cs.position === 'fixed' || cs.display === 'none') continue;
        const q = k.getBoundingClientRect(); if (!q.width && !q.height) continue; l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); b = Math.max(b, q.bottom); }
      if (l < 1e8) box = [Math.round(l), Math.round(t), Math.round(r - l), Math.round(b - t)];
      // caixa de layout (sem as animações dos filhos), já com o ajuste de escala da cena: é ela que diz se a cena "pulou"
      const sR = sc.getBoundingClientRect(), sK = sc.offsetWidth ? sR.width / sc.offsetWidth : 1; let L2 = 1e9, T2 = 1e9, R2 = -1e9, B2 = -1e9;
      for (const k of sc.children){ if (k.classList.contains('tv-gone')) continue; const cs = getComputedStyle(k); if (cs.position === 'absolute' || cs.position === 'fixed' || cs.display === 'none' || (!k.offsetWidth && !k.offsetHeight)) continue;
        L2 = Math.min(L2, k.offsetLeft); T2 = Math.min(T2, k.offsetTop); R2 = Math.max(R2, k.offsetLeft + k.offsetWidth); B2 = Math.max(B2, k.offsetTop + k.offsetHeight); }
      if (L2 < 1e8) Z.lay = [L2, T2, R2 - L2, B2 - T2].map(v => Math.round(v * sK)).concat([Math.round(sR.left), Math.round(sR.top)]); else Z.lay = null;
      Z.kids = [...sc.children].map(k => (k.dataset.k || k.className) + ':' + Math.round(k.getBoundingClientRect().height)).join(' '); }
    const st = document.querySelector('#tvStrip');
    Z.s.push({t: Math.round(performance.now()), k: key(), ph: G ? G.mode + '/' + G.phase : (NET.role ? 'free' : 'pair'),
      top: R(document.querySelector('.tv-top')), main: R(document.querySelector('.tv-main')), strip: st && vis(st) ? R(st) : null,
      foot: R(document.querySelector('.tv-foot')), box, lay: Z.lay, kids: Z.kids, tf: sc ? sc.style.transform : '', ani: !!(w && (w.classList.contains('in') && w.getAnimations().some(a => a.playState === 'running')))});
  }, 100);
  // vazamento por dentro: qualquer elemento visível da cena fora do palco (ignora camadas de efeito e o que está recortado)
  setInterval(() => {
    const w = document.querySelector('.tv-scw:not(.out)'), sc = w && w.querySelector('.tv-sc'), main = document.querySelector('.tv-main'); if (!sc || !main) return;
    if (w.getAnimations().some(a => a.playState === 'running')) return;
    const M = main.getBoundingClientRect(), out = [];
    const walk = (e, clip) => {
      for (const c of e.children){
        if (c.classList.contains('tv-gone') || /\\b(cxfx|tvd-fx|tv-fx|cxflyer|vfx|dglow)\\b/.test(String(c.className))) continue;
        const cs = getComputedStyle(c); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) continue;
        // o que está animando agora (dado entrando, confete) é efeito de passagem: não conta
        if (c.getAnimations().some(a => a.playState === 'running')) continue;
        const r = c.getBoundingClientRect();
        let cl = clip; if (cs.overflow !== 'visible' || cs.overflowY !== 'visible') cl = clip ? {top: Math.max(clip.top, r.top), bottom: Math.min(clip.bottom, r.bottom)} : r;
        if (r.width > 2 && r.height > 2 && (c.children.length === 0 || c.childNodes.length && [...c.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim()))){
          // visível só o que o recorte deixa
          const vt = Math.max(r.top, clip ? clip.top : -1e9), vb = Math.min(r.bottom, clip ? clip.bottom : 1e9);
          if (vb > vt + 2 && (vt < M.top - 2 || vb > M.bottom + 2)) out.push(String(c.getAttribute('class') || c.tagName).slice(0, 30) + ' ' + Math.round(vt) + '..' + Math.round(vb) + ' palco ' + Math.round(M.top) + '..' + Math.round(M.bottom));
        }
        walk(c, cl);
      }
    };
    walk(sc, null);
    if (out.length) Z.deep.push({k: key(), l: out.slice(0, 4)});
  }, 400);
})()`;

async function combo(browser, tela, mesa, rel){
  const [w, h] = tela.split('x').map(Number), tag = tela + '-' + mesa;
  const H = await (await browser.newContext({viewport:{width:420, height:860}})).newPage();
  const T = await (await browser.newContext({viewport:{width:w, height:h}})).newPage();
  for (const p of [H, T]){ p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); }
  const ev = (p, s) => p.evaluate(s => window.__ev(s), s);
  const shot = async (n, ms) => { await T.waitForTimeout(ms || 1200); if (FOTOS) await T.screenshot({path: `${OUT}/tvz-${tag}-${n}.png`});
    // DUMP=1: medidas de cada filho da cena (para achar quem não cabe)
    // GAPS=1: distância entre cada ícone/avatar e o texto ao lado (em proporção ao tamanho do ícone)
    if (process.env.GAPS) console.log('GAPS ' + n + ' ' + await ev(T, GAPS));
    if (process.env.DUMP) console.log(n, await ev(T, `(()=>{ const sc=document.querySelector('.tv-scw:not(.out) .tv-sc'), m=document.querySelector('.tv-main').getBoundingClientRect(); if(!sc) return ''; const f=x=>Math.round(x); const d=e=>{const q=e.getBoundingClientRect(); return (e.dataset.k||e.className).toString().slice(0,14)+' '+f(q.top)+'..'+f(q.bottom);}; return 'palco '+f(m.top)+'..'+f(m.bottom)+' '+sc.style.transform+' | '+[...sc.children].map(k=>d(k)+' ['+[...k.children].map(d).join(', ')+']').join(' | '); })()`)); };
  await H.goto(URL); await T.goto(URL + '#telao');
  await T.waitForTimeout(200); await ev(T, SAMPLER);
  await H.waitForTimeout(900);
  await ev(H, `(P().name = 'SalemTheCat', BOT_NAMES.splice(0, BOT_NAMES.length, ...${JSON.stringify(NOMES)}), 1)`);
  // pareamento: o servidor do telão demora e depois conecta (a mensagem "Conectando…" some)
  if (JOGOS.includes('pair')){
    await ev(T, `(window.__ok0 = TVC.R && TVC.R.ok, 1)`);
    await ev(T, `(TVC.R && (TVC.R.ok = () => false), tvSoon(), 1)`); await shot('00-pair-con', 2500);
    await ev(T, `(TVC.R && (TVC.R.ok = () => true), tvSoon(), 1)`); await shot('01-pair', 2500);
  }
  // liga a TV a uma sala de mentira, com um fio falso entre os dois
  await ev(H, `(window.__q = [], 1)`);
  await ev(H, `simStart(${mesa - 1})`); await H.waitForTimeout(300);
  await ev(H, `(NET.code='4821', NET.peers.set('tvp', {open:true, st:'idle', card:null, close(){}, send(o){ window.__q.push(JSON.stringify(o)); }}), hostMsg(NET.peers.get('tvp'), {k:'hello', p:{id:'tvX', name:'Telão', tv:true}}), 1)`);
  await ev(T, `(TV.pair && (()=>{const P=TV.pair;TV.pair=null;if(TVC.R)TVC.R.unsub('p/'+P.code);})(), NET.role='guest', NET.host={open:true,send(){}}, NET.code='4821', NET.hostSeen=Date.now(), NET.rules={rev:'together', rvl:'count'}, 1)`);
  let run = true;
  const pump = (async () => { while (run){ try{ const q = await ev(H, `(()=>{const q=window.__q||[]; window.__q=[]; const tp=NET.peers.get('tvp'); if (tp){ tp.seen=Date.now(); tp.open=true; } return q})()`); if (q.length) await ev(T, `(${JSON.stringify(q)}).forEach(x=>guestMsg(JSON.parse(x))),(NET.hostSeen=Date.now()),1`); }catch(e){} await new Promise(r => setTimeout(r, 100)); } })();
  await T.waitForTimeout(800 + mesa * 400);
  if (JOGOS.includes('lobby')){
    await shot('02-lobby', 1500);
    // entra e sai alguém
    await ev(H, `simAddBot()`); await shot('03-lobby-in', 1800);
    await ev(H, `(()=>{const id=gAll().slice(-1)[0]; const pe=[...NET.peers.values()].find(p=>p.card&&p.card.id===id); if(pe){pe.open=false; pushRoster();} return 1})()`); await shot('04-lobby-out', 1800);
  }
  if (JOGOS.includes('stop')){
    await ev(H, `startMode('stop')`); await shot('10-stop-lounge', 2500);
    await ev(H, `act({t:'start'})`); await shot('11-stop-draw', 3500);
    await ev(H, `act({t:'go'})`); await shot('12-stop-play', 6000);
    await ev(H, `stopNow(NET.roster[1] ? NET.roster[1].id : 'host')`); await shot('13-stop-stop', 900);
    await H.waitForTimeout(4000); await shot('14-stop-review', 2000);
    await ev(H, `act({t:'ci', d:1})`); await shot('15-stop-review2', 2000);
    await ev(H, `G.ci = G.final.length - 1; act({t:'ci', d:1})`); await shot('16-stop-sum', 2500);
    await ev(H, `act({t:'finish'})`);
    // FIM=1: quadros da cerimônia em tempos fixos (pódio, classificação e destaques entrando)
    if (process.env.FIM){ let t0 = 0; for (const t of [600, 1500, 2600, 3800, 4800, 6000, 7000, 8200, 9400, 11000, 13500]){ await shot('17-fim-' + String(t).padStart(5, '0'), t - t0); t0 = t; } }
    else await shot('17-stop-end', 7000);
    await ev(H, `endMode()`); await T.waitForTimeout(800);
  }
  if (JOGOS.includes('con')){
    await ev(H, `startMode('con')`); await shot('20-con-lounge', 2000);
    await ev(H, `act({t:'start'})`); await shot('21-con-roll', 4500);
    await ev(H, `act({t:'roll', k:2})`); await shot('22-con-reroll', 2500);
    await ev(H, `act({t:'go'})`); await shot('23-con-write', 6000);
    await ev(H, `cxCollect()`); await shot('24-con-collect', 800);
    await shot('25-con-reveal', 3500); await shot('26-con-reveal2', 4000);
    await ev(H, `G.pi = 9; G.ri = G.ord.length; G.cur = null; G.pend = true; gPush(); cxClosePair(); gPush()`); await shot('28-con-score', 2500);
    await ev(H, `act({t:'finish'})`); await shot('29-con-end', 6000);
    await ev(H, `endMode()`); await T.waitForTimeout(800);
  }
  if (JOGOS.includes('fluxo')){
    await ev(H, `startMode('fluxo')`); await shot('30-fl-lounge', 2000);
    await ev(H, `act({t:'start'})`); await shot('31-fl-write', 5000);
    await ev(H, `revealAll()`); await shot('32-fl-cd', 1200); await shot('33-fl-gal', 8000);
    await shot('34-fl-judge', 4500);
    await ev(H, `act({t:'confirm'})`); await shot('35-fl-break', 2500);
    await ev(H, `G.left = 0; G.phase = 'end'; G.v0 = Date.now(); gPush()`); await shot('36-fl-end', 6000);
    await ev(H, `endMode()`); await T.waitForTimeout(800);
  }
  if (JOGOS.includes('rs')){
    await ev(H, `startMode('rabisco')`); await shot('40-rs-lounge', 2000);
    await ev(H, `act({t:'cfg',k:'rounds',v:1})`); await ev(H, `act({t:'cfg',k:'dt',v:0})`);
    await ev(H, `act({t:'start'})`); await shot('41-rs-deal', 2500);
    await ev(H, `act({t:'dealOk', w:'Tartaruga'})`); await shot('42-rs-draw', 3000);
    for (let i = 0; i < 80 && await ev(H, `G.phase`) === 'step'; i++){
      await ev(H, `(!G.done[myId()] && act(G.step % 2 ? {t:'rsDraw', d: rsScribble()} : {t:'rsGuess', x:'Tartaruga'}), 1)`); await H.waitForTimeout(600);
      if (i === 3) await shot('43-rs-guess', 300);
    }
    await shot('44-rs-pick', 1800);
    await ev(H, `act({t:'rsPick', i:0})`); await shot('45-rs-back', 1500);
    for (let k = 0; k < 3; k++){ await ev(H, `act({t:'rsNext'})`); await T.waitForTimeout(1300); if (k === 0) await shot('46-rs-card', 600); }
    await shot('47-rs-card3', 1500);
    await ev(H, `G.rp = G.S + 2; gPush()`); await shot('48-rs-res', 2500);
    // o mesmo caderno dado como certo, com todos pontuando: a folha troca e o carimbo bate de novo (RSRES=1 grava quadros da animação)
    await ev(H, `(() => { if (!(G.ri >= 0)) G.ri = 0; G.rp = G.S + 2; const nb = G.nb[G.ri], jd = nb.jd || (nb.jd = {}); jd.o = true; nb.w = 'Caranguejo'; if (nb.pg[G.S - 1]) nb.pg[G.S - 1].t = 'Paralelepípedo'; nb.pg.forEach((x, p) => { if (x && !rsScore(nb).ok[p]) jd[p] = true; }); gPush(); })()`);
    if (process.env.RSRES && FOTOS) { for (const t of [150, 450, 900, 1150, 1350, 1600, 2000, 2600]) { await T.waitForTimeout(t - (globalThis.__t0 || 0)); globalThis.__t0 = t; await T.screenshot({path: `${OUT}/tvz-${tag}-48c-${t}.png`}); } globalThis.__t0 = 0; }
    await shot('48b-rs-res-ok', 2600);
    { const o = await ev(T, `(() => { const a = document.querySelector('.tvrs-sheet'), b = document.querySelector('.tvrs-stage'); if (!a || !b) return 'sem folha'; const r = a.getBoundingClientRect(), q = b.getBoundingClientRect(); const w = [...a.querySelectorAll('.tvrs-w')].find(x => x.scrollWidth > x.clientWidth + 1 || x.getClientRects().length > 1 && x.textContent.indexOf(' ') < 0); return r.bottom > q.bottom + 1 || r.top < q.top - 1 ? 'folha passa da faixa: ' + Math.round(r.top - q.top) + ' / ' + Math.round(r.bottom - q.bottom) : w ? 'palavra não cabe: ' + w.textContent : ''; })()`);
      if (o) T.errs.push('rs-res ' + o); }
    await ev(H, `G.rdone = G.order.map((x, i) => i).slice(0, -1); G.ri = G.order.length - 1; G.rp = G.S + 2; gPush(); act({t:'rsNext'})`); await shot('49-rs-recap', 2500);
    await ev(H, `act({t:'rsRound'})`); await shot('50-rs-end', 6000);
    await ev(H, `endMode()`); await T.waitForTimeout(800);
  }
  run = false; await pump;
  const Z = await T.evaluate(() => window.__z);
  await T.context().close(); await H.context().close();
  return analyse(tag, w, h, Z, [...H.errs.map(e => 'celular: ' + e), ...T.errs.map(e => 'tv: ' + e)], rel);
}

function analyse(tag, W, Hh, Z, errs, rel){
  const probs = [], byK = new Map(), seenCross = {};
  for (const s of Z.s){ if (!byK.has(s.k)) byK.set(s.k, []); byK.get(s.k).push(s); }
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  for (const [k, L] of byK){
    // os 0,8 s iniciais da cena são a entrada; zonas não podem mudar nem nela
    for (const z of ['top', 'main', 'strip', 'foot']){
      const vals = [...new Set(L.map(s => JSON.stringify(s[z])))];
      if (vals.length > 1) probs.push(`ZONA ${z} muda em "${k}" (${L[0].ph}): ${vals.slice(0, 4).join(' → ')}${vals.length > 4 ? ' …(' + vals.length + ')' : ''}`);
    }
    const sc = [...new Set(L.map(s => (s.tf.match(/scale\(([\d.]+)/) || ['', '1'])[1]))];
    if (sc.length > 1) probs.push(`ESCALA muda em "${k}" (${L[0].ph}): ${sc.join(' → ')}`);
    // salto: depois da entrada, o bloco da cena muda de posição ou de tamanho de uma vez (mais de 6 px em 100 ms)
    let prev = null, jumps = [];
    for (const s of L){ if (!s.lay || s.ani){ prev = null; continue; } if (prev){ const d = Math.max(...s.lay.map((v, i) => Math.abs(v - prev.lay[i]))); if (d > 6){ jumps.push(`${d}px` + (prev.kids !== s.kids ? ` [${prev.kids} → ${s.kids}]` : '')); if (process.env.JDBG) console.log('JDBG', k, s.t, JSON.stringify(prev.lay), '→', JSON.stringify(s.lay), prev.tf, '→', s.tf); } } prev = s; }
    if (jumps.length) probs.push(`SALTO em "${k}" (${L[0].ph}): ${jumps.length}x (${jumps.slice(0, 6).join(', ')})`);
    // conteúdo invade cabeçalho ou faixa (depois da entrada da cena)
    let inv = null;
    for (const s of L){ if (!s.box || s.ani) continue; const [x, y, bw, bh] = s.box, top = s.top[1] + s.top[3], bot = s.strip ? s.strip[1] : s.foot[1];
      if (y < top - 1) inv = `sobe ${top - y}px no cabeçalho`; else if (y + bh > bot + 1) inv = `desce ${y + bh - bot}px na ${s.strip ? 'faixa' : 'margem de baixo'}`; else if (x < -1 || x + bw > W + 1) inv = 'sai pela lateral';
      if (inv){ probs.push(`INVADE em "${k}" (${s.ph}): ${inv}`); break; } }
  }
  // zonas que mudam entre cenas (informativo: o palco deveria ter tamanho estável por tela)
  const across = {}; for (const z of ['top', 'strip', 'foot']) across[z] = [...new Set(Z.s.map(s => s[z] ? s[z][3] : 0))];
  const deep = new Map(); for (const d of Z.deep){ const m = deep.get(d.k) || new Map(); d.l.forEach(x => { const c = x.split(' ')[0]; if (!m.has(c)) m.set(c, x); }); deep.set(d.k, m); }
  for (const [k, m] of deep) probs.push(`VAZA em "${k}": ${[...m.values()].slice(0, 5).join(' | ')}`);
  const mv = [...new Set(Z.mv)]; if (mv.length) probs.push('MOVIDOS ' + JSON.stringify(mv));
  errs.forEach(e => probs.push('ERRO ' + e));
  const head = `== ${tag}: ${Z.s.length} amostras, ${byK.size} cenas; alturas entre cenas: cabeçalho ${across.top.join('/')}, faixa ${across.strip.join('/')}, rodapé ${across.foot.join('/')}`;
  rel.push(head, ...probs.map(p => '  X ' + p));
  console.log(head); probs.forEach(p => console.log('  X ' + p));
  return probs.length;
}

(async () => {
  const browser = await chromium.launch();
  const jobs = []; for (const t of TELAS) for (const m of MESAS) jobs.push([t, m]);
  const rel = []; let bad = 0, i = 0;
  const worker = async () => { while (i < jobs.length){ const [t, m] = jobs[i++]; try{ bad += await combo(browser, t, m, rel); }catch(e){ bad++; console.log('  X FALHA', t, m, e.message.split('\n')[0]); rel.push(`== ${t}-${m}: FALHA ${e.message}`); } } };
  await Promise.all(Array.from({length: Math.min(PAR, jobs.length)}, worker));
  fs.writeFileSync(OUT + '/tvz-relatorio.txt', rel.join('\n') + '\n');
  await browser.close();
  console.log(bad ? `FALHOU: ${bad} problema(s)` : 'tudo certo');
  process.exit(bad ? 1 : 0);
})();
