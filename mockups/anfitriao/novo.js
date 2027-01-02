/* mockup: controles do anfitrião e pausa em todos os jogos. Entra no fim do app.js, no mesmo escopo */
const HM_I = {pause:'<path d="M8.5 5v14M15.5 5v14" stroke-width="4"/>', x:'<path d="M6 6l12 12M18 6L6 18"/>', swap:'<path d="M4 8h13M13.500 4.500 17 8l-3.500 3.500M20 16H7M10.500 12.500 7 16l3.500 3.500"/>', skip:'<path d="M5 5.500v13l9.500-6.500zM19 5v14"/>', back:'<path d="M9 7 4 12l5 5M4.500 12H15a5 5 0 0 1 0 10" transform="translate(0 -2.500)"/>', vote:'<path d="M4 12.500h4l1.500 2.500h5l1.500-2.500h4V20H4zM8.500 7.500l2.500 2.500 4.500-5.500"/>', eye:'<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>', pen:'<path d="M4 20l1-4.500L16 4.500l3.500 3.500-11 11zM13.500 7l3.500 3.500"/>', ban:'<circle cx="12" cy="12" r="8.500"/><path d="M6 6l12 12"/>', pts:'<path d="M4 8h8M8 4v8M13 17h7M5 20 19 4"/>', flag:'<path d="M6 21V4M6 5h11l-2 3.500 2 3.500H6"/>', stop:'<rect x="6" y="6" width="12" height="12" rx="2.500"/>', next:'<path d="M5 12h13M13 6.500l5.500 5.500L13 17.500"/>', loop:'<path d="M4 12a8 8 0 0 1 13.700-5.600L20 8.500M20 4v4.500h-4.500M20 12a8 8 0 0 1-13.700 5.600L4 15.500M4 20v-4.500h4.500"/>', users:'<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20a6.500 6.500 0 0 1 13 0M16 4.800a3.500 3.500 0 0 1 0 6.400M18.500 14.500a6.500 6.500 0 0 1 3 5.500"/>', hot:'<path d="M12 21a6.500 6.500 0 0 0 6.500-6.500c0-4.500-4-6-4.500-11.500-3 1.500-4.500 4-4.500 6.500C8.500 9 8 8 8 7c-1.500 2-2.500 4.500-2.500 7.500A6.500 6.500 0 0 0 12 21z"/>', dice:'<rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="9" cy="9" r=".8"/><circle cx="15" cy="15" r=".8"/><circle cx="15" cy="9" r=".8"/><circle cx="9" cy="15" r=".8"/>', talk:'<path d="M5 5h14a1.600 1.600 0 0 1 1.600 1.600v8.800A1.600 1.600 0 0 1 19 17h-7l-4.500 3.500V17H5a1.600 1.600 0 0 1-1.600-1.600V6.600A1.600 1.600 0 0 1 5 5z"/>', net:'<path d="M4 4l16 16M5 12.500a10 10 0 0 1 4-2.600M15 10a10 10 0 0 1 4 2.500M9 16.300a4.500 4.500 0 0 1 6 0"/>', cog:'<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.600"/><circle cx="8" cy="17" r="2.600"/>'};
const hmI = (k, c = 'hm-i') => `<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true">${HM_I[k]}</svg>`;
const hmLive = () => !!(G && NET.role === 'host' && !TV.on && !/^(setup|end)$/.test(G.phase));
function hmBtn(){ return hmLive() && !/^(impostor|cara)$/.test(G.mode) ? `<button class="icon-btn press hm-b" data-hm="open" aria-label="Controles do anfitrião">${hmI('cog', 'hm-bi')}</button>` : ''; }
/* ações dos jogos de palco: as de hoje, agora com ícone */
const HM_ST = {swap:'swap', goclue:'talk', close:'stop', govote:'vote', note:'pen', prev:'back', skip:'skip', f0:'loop', f1:'vote', flip:'swap', pts:'pts', ban:'ban', pimx:'hot', pimf:'hot', pimr:'dice', pimv:'hot'};
function hmActs(){
  const p = G.phase, A = a => () => act(a), D = s => () => { const b = modeEl.querySelector(s); if (b) b.click(); }, has = s => !!modeEl.querySelector(s);
  if (G.mode === 'impostor' || G.mode === 'cara') return (G.mode === 'cara' ? caCT() : imCT()).filter(x => x[2] !== 'plus').map(x => [HM_ST[x[2]] || 'next', x[0], x[1], () => { const b = document.createElement('button'); b.dataset.im = 'h-' + x[2]; b.innerHTML = `<b class="im-hr1">${x[0]}</b><small class="im-hr2">${x[1]}</small>`; if (x[3]) b.dataset.cf = 1; b.hidden = true; IMS.e.appendChild(b); b.click(); b.remove(); }]);
  if (G.mode === 'stop') return {
    draw: [['dice', 'Sortear outra letra', 'A letra de agora volta para o sorteio', A({t:'draw'})]],
    play: [['stop', 'Encerrar a escrita', 'Recolhe as respostas de todos agora', A({t:'hstop'}), 1]],
    review: [['next', 'Passar para a próxima', 'Valem os votos dados até aqui', A({t:'si', d:1})], ['back', 'Voltar uma resposta', 'Para rever a que acabou de passar', A({t:'si', d:-1})]],
    summary: [['back', 'Revisar a rodada', 'Volta às respostas desta letra', A({t:'back'})]]}[p] || [];
  if (G.mode === 'con') return {
    write: [['stop', 'Encerrar a escrita', 'Recolhe as conexões de todos agora', A({t:'end'}), 1]],
    reveal: [['eye', 'Revelar a próxima', 'Sem esperar quem está na vez', A({t:'rev'})], ['next', 'Próximo par', 'Quando todas as respostas já saíram', A({t:'next'})]],
    score: [['pts', 'Corrigir os pontos', 'Dê ou tire pontos de qualquer pessoa', D('[data-cx="adjt"]')]]}[p] || [];
  if (G.mode === 'fluxo') return [...(p === 'write' ? [['stop', 'Recolher as respostas', 'Sem esperar quem ainda não terminou', () => collectAll(true), 1]] : []), ...(p === 'judge' ? [['pts', 'Corrigir o placar', 'Dê ou tire peixes de qualquer pessoa', D('[data-m="fadjt"]')]] : []), ...(G.hist && G.hist.length && p !== 'judge' ? [['back', 'Corrigir a rodada anterior', 'Reabre a última conferência', A({t:'undo'}), 1]] : [])];
  if (G.mode === 'rabisco') return {
    bag: [['dice', 'Sortear agora', 'Sem esperar mais palavras', A({t:'bagGo'})]], deal: [['next', 'Começar sem esperar', 'Quem não escolheu recebe uma palavra', A({t:'dealGo'})]],
    step: [['skip', 'Seguir sem esperar', 'Quem não entregou fica com a página vazia', A({t:'rsSkip'}), 1]],
    reveal: G.ri >= 0 ? [['next', 'Virar o próximo cartão', 'No lugar do dono do caderno', A({t:'rsNext'})], ['back', 'Voltar um cartão', 'Para rever o que passou', A({t:'rsBack'})]] : []}[p] || [];
  if (G.mode === 'senha') return {
    prep: [['skip', 'Pular esta vez', 'A vez passa para os próximos', A({t:'ssSkipTurn'}), 1]], play: [['stop', 'Encerrar a vez', 'Valem as marcas feitas até aqui', A({t:'ssEndTurn'}), 1]],
    bag: [['stop', 'Fechar o saco', 'Sem esperar mais senhas', A({t:'ssBagClose'})]], vez: [['next', 'Próxima vez', 'Fecha a conferência desta', A({t:'ssNext'})]]}[p] || [];
  if (G.mode === 'traco') return {
    pick: [['skip', 'Pular a vez', 'Outra pessoa desenha agora', A({t:'tcSkip'}), 1]], draw: [['skip', 'Pular a vez', 'Este desenho acaba sem valer pontos', A({t:'tcSkip'}), 1]],
    show: [['next', 'Próximo desenho', 'Passa os pontos e chama a próxima pessoa', A({t:'tcNext'})]]}[p] || [];
  return [];
}
const hmTime = () => TM.run || TM.paused;
function hmHTML(){
  const L = hmActs(), r = (ic, n, d, at, c = '') => `<button class="hm-r ${c}" ${at}><span class="hm-ic">${hmI(ic)}</span><span class="hm-tx"><span class="hm-n">${n}</span><span class="hm-d">${d}</span></span></button>`;
  return `<div class="hm-h"><b class="hm-ht">Controles do anfitrião</b><button class="hm-x" data-hm="shut" aria-label="Fechar">${hmI('x')}</button></div>
    ${G.pz ? '' : `<button class="hm-p" data-hm="pause"><span class="hm-ic">${hmI('pause')}</span><span class="hm-tx"><span class="hm-n">Pausar a partida</span><span class="hm-d">O tempo para e a tela de todos fica coberta</span></span></button>`}
    ${hmTime() ? `<div class="hm-tm"><button class="hm-q" data-hm="t-15">−15 s</button><span class="hm-tv"><b class="hm-tn"></b><span class="hm-tl">para acabar</span></span><button class="hm-q" data-hm="t30">+30 s</button></div>` : ''}
    ${L.length && !G.pz ? `<div class="hm-l">Agora</div><div class="hm-g">${L.map((x, i) => r(x[0], x[1], x[2], `data-hm="a${i}"`)).join('')}</div>` : ''}
    <div class="hm-l">Partida</div><div class="hm-g">${r('users', 'Quem está na sala', 'Convidar, ver a conexão ou remover alguém', 'data-hm="room"')}${r('flag', 'Encerrar a partida', 'Vai direto para o resultado final', 'data-hm="end"', 'hm-end')}</div>`;
}
let hmEl = null, hmIv = 0, hmL = [];
const hmTick = () => { const n = hmEl && hmEl.querySelector('.hm-tn'); if (n) n.textContent = fmtT(TM.paused ? TM.left : tmLeft()); };
function hmOpen(){
  if (hmEl || !hmLive()) return; hmL = hmActs(); hmEl = document.createElement('div'); hmEl.className = 'hm'; hmEl.innerHTML = `<div class="hm-s" data-hm="shut"></div><div class="hm-c" role="dialog" aria-label="Controles do anfitrião">${hmHTML()}</div>`;
  document.body.appendChild(hmEl); hmTick(); hmIv = setInterval(hmTick, 200); const e = hmEl; e.classList.add('pre'); requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => { if (hmEl !== e) return; e.classList.remove('pre'); e.querySelector('.hm-c').style.transition = 'none'; e.offsetWidth; e.querySelector('.hm-c').style.transition = ''; e.classList.add('on'); })));
}
function hmShut(){ const e = hmEl; if (!e) return; hmEl = null; clearInterval(hmIv); e.style.pointerEvents = 'none'; e.classList.add('off'); e.classList.remove('on'); setTimeout(() => e.remove(), 320); }
function hmEnd(){ hmShut(); confirmBox({title:'Encerrar a partida?', text:'Vai direto para o resultado final.', ok:'Encerrar', no:'Voltar', warn:true, onOk: () => { if (G.pz){ G.pz = null; pzOff(); } if (TM.run || TM.paused) stopTimer(); if (G.mode === 'senha') act({t:'ssEndNow'}); else if (/^(impostor|cara)$/.test(G.mode)) act({t:'finish'}); else { G.phase = 'end'; G.v0 = Date.now(); gPush(); } }}); }
document.addEventListener('click', e => {
  const b = e.target.closest('[data-hm]'); if (!b) return; e.stopPropagation(); e.preventDefault(); const k = b.dataset.hm;
  if (k === 'open') hmOpen(); else if (k === 'shut') hmShut();
  else if (k === 'pause'){ const r = b.querySelector('.hm-ic').getBoundingClientRect(); hmShut(); gPause('host', myId(), r); }
  else if (k === 'go') gResume(); else if (k === 't-15' || k === 't30'){ adjTimer(k === 't30' ? 30 : -15); hmTick(); hideToast(); pzSub(); }
  else if (k === 'room'){ hmShut(); toast('Abre a Sala, na aba Pessoas'); } else if (k === 'end') hmEnd();
  else if (k[0] === 'a'){ const x = hmL[+k.slice(1)]; hmShut(); if (!x) return; if (x[4]) confirmBox({title: x[1] + '?', text: x[2] + '.', ok:'Confirmar', no:'Voltar', onOk: x[3]}); else x[3](); }
}, true);
imCtl = hmOpen;

/* ---------- pausa: G.pz = {at, why, id, go} ---------- */
let pzEl = null;
const pzNow = () => G && G.pz ? G.pz.at : 0;
function gPause(why, id, from){
  if (!G || G.pz) return; G.pz = {at: hostNow(), why, id, go:0, tm: TM.run}; if (TM.run){ pauseTimer(); hideToast(); }
  pzAn = document.getAnimations().filter(a => a.playState === 'running' && !(a.effect.target && a.effect.target.closest('.hm,.pz'))); pzAn.forEach(a => a.pause());
  pzOn(from);
}
let pzAn = [];
/* ---- as placas do relógio do jogo são a cena inteira ----
   Entrada: as placas saem do relógio, as barras saem do botão Pausar e se abrem entre elas. Volta: as placas se juntam numa só, que
   conta 3, 2, 1 com a virada do próprio relógio, e cada uma voa de volta para o lugar dela. Só depois do pouso o tempo corre. */
let pzS = null;
const pzC = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), pzIO = x => { x = pzC(x); return x * x * x * (x * (x * 6 - 15) + 10); },
  pzSp = x => { x = pzC(x); return x >= 1 ? 1 : 1 - Math.exp(-6.2 * x) * Math.cos(7.4 * x) * (1 - x * x * x); }, pzMx = (a, b, u) => a + (b - a) * u;
/* o relógio que está à vista: cada algarismo com a medida e as cores dele */
function pzClk(){
  const L = [...document.querySelectorAll('.tp-ps,.tp-n')].filter(e => { if (e.closest('.pz,.hm,.pz-fb')) return 0; const r = e.getBoundingClientRect(); return r.width > 12 && r.height > 8 && r.top >= 0 && r.bottom < innerHeight && r.left >= 0 && r.right <= innerWidth && getComputedStyle(e).visibility !== 'hidden'; }).sort((a, b) => b.offsetHeight - a.offsetHeight), e = L[0]; if (!e) return null;
  const t = e.matches('.tp-ps'), D = [...e.querySelectorAll(t ? '.tp-t' : '.tp-nc:not(.tp-pt)')].filter(x => x.offsetWidth).map(x => { const r = x.getBoundingClientRect(), g = getComputedStyle(x), c = t ? x.querySelector(':scope > .tp-f .tp-c') : x.lastChild; return {c: c ? c.textContent : '', x: r.left + r.width / 2, y: r.top + r.height / 2, s: t ? r.height : r.height * .8, k: ['--tp-f', '--tp-e', '--tp-x'].map(v => g.getPropertyValue(v).trim())}; });
  return D.length && D.every(d => /^\d$/.test(d.c)) ? {e, D, t} : null;
}
class PzStage {
  constructor(e, from, c){
    this.e = e; this.from = from; this.c = c; this.q = s => e.querySelector(s); this.B = this.q('.pz-bars'); this.L = this.q('.pz-fl'); this.W = [0, 1].map(() => { const b = document.createElement('i'); b.className = 'pz-fb'; this.L.append(b); return b; });
    this.T = []; if (c) this.tiles(c.D.map(d => d.c), c); this.mode = 'hold'; this.k = calm(); this.lay(); addEventListener('resize', this.rs = () => { this.lay(); if (this.mode === 'hold') this.rest(); });
    if (c) c.e.classList.add('pz-hid'); this.an = requestAnimationFrame(this.f = () => { if (this.dead) return; this.step && this.step(performance.now() - this.t0); this.an = requestAnimationFrame(this.f); });
  }
  tiles(L, c){ this.T.forEach(t => t.w.remove()); this.T = L.map((ch, i) => { const t = new TPC.Tile(ch), w = document.createElement('div'); w.className = 'pz-w1'; w.append(t.e); const k = c && (c.D[i] || c.D[0]).k; if (c && c.t && k[0]) ['--tp-f', '--tp-e', '--tp-x'].forEach((v, j) => t.e.style.setProperty(v, k[j])); else t.e.classList.add('pz-cl'); this.L.append(w); return {t, w}; }); }
  /* os lugares no meio: as placas em volta das duas barras */
  lay(){
    const r = this.B.getBoundingClientRect(), n = this.T.length, H = r.height, F = this.F = n ? Math.min(H, (innerWidth - 48) / (n * .7 + (n - 2) * .07 + .78)) : H; this.cx = r.left + r.width / 2; this.cy = r.top + H / 2;
    this.L.style.fontSize = F + 'px'; const gap = .78, tot = n * .7 + Math.max(0, n - 2) * .07 + gap; let x = -tot / 2; this.H = this.T.map((_, i) => { if (i === n - 2) x += gap; else if (i) x += .07; const v = x + .35; x += .7; return v * F; }); this.bx = n ? (-tot / 2 + (n - 2) * .7 + Math.max(0, n - 3) * .07 + gap / 2) * F : 0;
    this.bw = (n ? .17 : .36) * F; this.bd = (n ? .145 : .29) * F; this.bh = (n ? .74 : 1) * F;
  }
  put(i, x, y, s, r, sy){ this.T[i].w.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) rotate(${(r || 0).toFixed(2)}deg) scale(${s.toFixed(4)},${(s * (sy || 1)).toFixed(4)})`; }
  bar(j, x, y, w, h, r, o, rr){ const b = this.W[j].style; b.width = Math.max(.5, w) + 'px'; b.height = Math.max(.5, h) + 'px'; b.borderRadius = Math.min(w / 2, h / 2, this.F * (rr || (this.H.length ? .07 : .12))) + 'px'; b.transform = `translate(${(x - w / 2).toFixed(2)}px,${(y - h / 2).toFixed(2)}px) rotate(${(r || 0).toFixed(2)}deg)`; b.opacity = o == null ? 1 : o; }
  rest(){ this.T.forEach((_, i) => this.put(i, this.cx + this.H[i], this.cy, 1)); [-1, 1].forEach((d, j) => this.bar(j, this.cx + this.bx + d * this.bd, this.cy, this.bw, this.bh)); }
  run(f){ this.t0 = performance.now(); this.step = f; }
  arc(a, b, u, i){ const v = pzIO(u), y = pzIO(Math.pow(pzC(u), .82)); return [pzMx(a.x, b.x, v), pzMx(a.y, b.y, y), pzMx(a.s, b.s, v), Math.sin(Math.PI * pzC(u)) * (b.x > a.x ? 1 : -1) * (5 + i * 1.5)]; }
  enter(){
    if (this.k){ this.rest(); return; } const f = this.from, n = this.T.length, D = this.c && this.c.D, x = f ? f.left + f.width / 2 : this.cx, y = f ? f.top + f.height / 2 : this.cy, h0 = f ? f.height * .36 : 0;
    /* a cor do jogo nasce do botão; as placas já vêm por cima dela */
    const bk = this.q('.pz-bk'), R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 20; bk.animate([{clipPath:`circle(${f ? f.width / 2 : 0}px at ${x}px ${y}px)`}, {clipPath:`circle(${R}px at ${x}px ${y}px)`}], {duration:680, easing:'cubic-bezier(.45,0,.15,1)'});
    this.run(t => {
      const op = pzSp((t - 760) / 620), near = 1 - op;
      this.T.forEach((_, i) => { const u = (t - 40 - (n - 1 - i) * 55) / 680, d = D[i], sh = (i >= n - 2 ? -1 : 1) * near * this.F * .22, p = this.arc({x: d.x, y: d.y, s: d.s / this.F}, {x: this.cx + this.H[i] + sh, y: this.cy, s:1}, u, i), q = pzC((t - 40 - (n - 1 - i) * 55 - 680) / 300), sq = q > 0 && q < 1 ? 1 - Math.sin(q * Math.PI) * .05 : 1; this.put(i, p[0], p[1], p[2], p[3], sq); if (!this.c.t) this.T[i].w.style.opacity = pzC(t / 160); });
      [-1, 1].forEach((d, j) => { const u = (t - (n ? 130 : 40) - j * 50) / 720, v = pzIO(u), tx = this.cx + this.bx, g = n ? op : pzSp((t - 560) / 620), bw = pzMx(h0 * .3, this.bw, n ? pzMx(v * .7, 1, g) : v), bh = pzMx(h0, this.bh, n ? pzMx(v * .7, 1, g) : pzMx(v * .8, 1, g)), dd = pzMx(h0 * .3, this.bd, n ? g : pzMx(v * .7, 1, g));
        this.bar(j, pzMx(x, tx, pzIO(u * 1.5)) + d * dd, pzMx(y, this.cy, pzIO(Math.pow(pzC(u), .8))), bw, bh, Math.sin(Math.PI * pzC(u)) * -7, f ? 1 : pzC(t / 200)); });
      if (t > 1480){ this.step = null; this.rest(); this.T.forEach(o => o.w.style.opacity = ''); } });
    const E = 'cubic-bezier(.22,1,.36,1)', N = this.e.querySelectorAll('.pz-p').length;
    ['.pz-t', '.pz-s', '.pz-f'].forEach((s, i) => { const q = this.q(s); if (q) q.animate([{opacity:0, transform:'translateY(22px)'}, {opacity:1, transform:'none'}], {duration:560, delay:470 + i * 80, easing:E, fill:'backwards'}); });
    this.e.querySelectorAll('.pz-p').forEach((p, i) => p.animate([{opacity:0, transform:'translateY(20px) scale(.6)'}, {opacity:1, transform:'none'}], {duration:620, delay:600 + i * Math.min(50, 420 / N), easing:'cubic-bezier(.3,1.35,.5,1)', fill:'backwards'}));
  }
  /* o anfitrião somou ou tirou tempo com a partida parada: as placas viram no lugar */
  time(t){ const L = [...t].filter(c => c !== ':'); if (!this.T.length || this.mode !== 'hold') return; if (L.length !== this.T.length){ this.tiles(L, this.c); this.lay(); this.step = null; this.rest(); } else L.forEach((c, i) => this.T[i].t.set(c)); }
  leave(done){
    this.mode = 'go'; this.step = null; const n = this.T.length, k = this.k, e = this.e, out = (s, d, y) => e.querySelectorAll(s).forEach((x, i, L) => x.animate([{opacity: getComputedStyle(x).opacity, transform:'none'}, {opacity:0, transform:`translateY(${y}px)`}], {duration:s === '.pz-p' ? 280 : 220, delay:d + i * Math.min(25, 160 / L.length), easing:'cubic-bezier(.5,0,.8,.5)', fill:'forwards'}));
    e.querySelector('.pz-f') && (e.querySelector('.pz-f').style.pointerEvents = 'none'); out('.pz-f', 0, 26); out('.pz-p', 0, 18); out('.pz-s', 0, 14); out('.pz-t', 0, 14);
    if (!n){ const t = new TPC.Tile(''), w = document.createElement('div'); w.className = 'pz-w1'; t.e.classList.add('pz-cl'); w.append(t.e); w.style.opacity = 0; this.L.append(w); this.T = [{t, w}]; }
    const M = this.T.length - 1, top = this.T[M], T1 = 430, ST = 820, was = this.T.map(o => o.t.ch), H0 = n ? this.H.slice() : [0]; top.w.style.zIndex = 3; const BIG = Math.min(1.75, innerHeight * .42 / this.F), CY = innerHeight * .46; let seen = 0, go = 0, land = 0, tg = null, out2 = null;
    this.run(t => {
      if (!go){
        /* juntar: as barras se fecham e as placas entram uma atrás da outra */
        const u = pzIO(t / 420), z = pzIO((t - 170) / 560), S = pzMx(1, BIG, z), Y = pzMx(this.cy, CY, z);
        if (n){ const b = pzC(t / 260), v = pzIO(b); [-1, 1].forEach((d, j) => this.bar(j, this.cx + pzMx(this.bx + d * this.bd, 0, u), Y, pzMx(this.bw, this.bw * .5, v), this.bh * (1 - v), 0, 1 - pzC((t - 200) / 60))); this.T.forEach((o, i) => this.put(i, this.cx + H0[i] * (1 - u), Y, S)); if (u >= 1) this.T.forEach((o, i) => { o.w.style.visibility = i === M ? '' : 'hidden'; }); }
        else { const on = t >= 400, a = pzMx(this.bd + this.bw / 2, this.F * .35, pzIO(t / 300)), b = pzMx(this.bd - this.bw / 2, -this.F * .35, pzIO((t - 60) / 340)); [-1, 1].forEach((d, j) => this.bar(j, this.cx + d * (a + b) / 2 * S, Y, (a - b) * S, this.bh * S, 0, on ? 0 : 1, pzMx(.12, .16, pzIO(t / 300)) * S)); top.w.style.opacity = on ? 1 : 0; this.put(0, this.cx, Y, S); }
        const c = Math.floor((t - T1) / ST); if (t >= T1 && c < 3 && c + 1 > seen){ seen = c + 1; top.t.set(String(3 - c)); if (!k) top.t.hop(.25 + c * .2); if (ac()) timerTick(1); }
        if (t < T1 + 3 * ST) return; go = t; const c1 = pzClk(); tg = c1; if (c1) c1.e.classList.add('pz-hid'); const R0 = c1 ? null : [...document.querySelectorAll('[data-hm=open],[data-im=ctl]')].find(x => x.offsetWidth && !x.closest('.pz')), rb = R0 && R0.getBoundingClientRect();
        if (c1 && !n && c1.D.length > 1 || c1 && c1.D.length !== this.T.length){ const old = top.t.ch; this.T.forEach(o => o.w.remove()); this.T = []; this.tiles(c1.D.map(() => old), c1); }
        out2 = c1 ? {x: c1.D.reduce((a, d) => a + d.x, 0) / c1.D.length, y: c1.D[0].y} : rb ? {x: rb.left + rb.width / 2, y: rb.top + rb.height / 2} : {x: this.cx, y: CY};
        this.T.forEach((o, i) => { o.w.style.visibility = ''; o.w.style.zIndex = i === this.T.length - 1 ? 3 : 1; });
        const R = Math.hypot(Math.max(out2.x, innerWidth - out2.x), Math.max(out2.y, innerHeight - out2.y)) + 20; this.q('.pz-bk').animate([{clipPath:`circle(${R}px at ${out2.x}px ${out2.y}px)`}, {clipPath:`circle(0px at ${out2.x}px ${out2.y}px)`}], {duration:k ? 1 : 760, delay:k ? 0 : 60, easing:'cubic-bezier(.55,0,.25,1)', fill:'both'});
      }
      /* voltar: cada placa vira para o algarismo dela no caminho e pousa no lugar dela */
      const g = t - go, N = this.T.length;
      if (tg) tg.D.forEach((d, i) => { const q = (g - i * 60) / 700, o = this.T[i]; if (q > .1 && !o.f){ o.f = 1; o.t.set(d.c); } const p = this.arc({x: this.cx, y: CY, s: BIG}, {x: d.x, y: d.y, s: d.s / this.F}, k ? 1 : q, i), l = pzC((g - i * 60 - 700) / 240), sq = l > 0 && l < 1 ? 1 - Math.sin(l * Math.PI) * .12 : 1; this.put(i, p[0], p[1], p[2], p[3], sq); if (!tg.t) o.w.style.opacity = 1 - pzC((q - .8) / .2); });
      else { const q = g / 700, p = this.arc({x: this.cx, y: CY, s: BIG}, {x: out2.x, y: out2.y, s:.02}, k ? 1 : q, 0); this.put(0, p[0], p[1], Math.max(.001, p[2]), p[3]); top.w.style.opacity = 1 - pzC((q - .82) / .18); }
      if (g > (k ? 60 : 760 + (tg ? N - 1 : 0) * 60 + 200) && !land){ land = 1; this.step = null; done(); }
    });
  }
  end(){ this.dead = 1; cancelAnimationFrame(this.an); removeEventListener('resize', this.rs); document.querySelectorAll('.pz-hid').forEach(x => x.classList.remove('pz-hid')); this.e.remove(); }
}
function gResume(){ const z = G && G.pz; if (!z || z.go) return; z.go = 1; if (pzS) pzS.leave(pzEnd); else pzEnd(); }
/* tudo que é hora dentro de G anda o tempo que a pausa durou; o prazo que faltava continua faltando */
function pzEnd(){
  const z = G && G.pz; if (!z){ pzOff(); return; } const d = hostNow(1) - z.at, sh = o => { for (const k in o){ const v = o[k]; if (typeof v === 'number' && v > 1.6e12 && v < 4e12) o[k] = v + d; else if (v && typeof v === 'object') sh(v); } };
  G.pz = null; sh(G); const H = [...HLT.values()]; HLT.clear(); H.forEach(o => { clearTimeout(o.id); hostLaterAs(o, Math.max(30, o.due - z.at)); });
  pzAn.forEach(a => { try{ a.play(); }catch(_){} }); pzAn = []; if (z.tm){ resumeTimer(); hideToast(); } SIM.bots.forEach(b => { b.key = ''; }); gPush(); SIM.bots.forEach(b => botThink(b)); pzOff();
}
function hostLaterAs(o, ms){ const t = setTimeout(() => { if (hostHeld()) return; HLT.delete(o.id); o.fn(); }, ms); o.due = Date.now() + ms; HLT.set(o.id, o); o.id2 = t; }
function pzSub(){ const s = pzEl && pzEl.querySelector('.pz-s'); if (s) s.textContent = pzTxt(); if (pzS && TM.paused) pzS.time(fmtT(TM.left)); }
function pzTxt(){ const out = gTable().filter(r => r.st === 'off').map(r => r.name); const t = ''; return out.length ? `Esperando ${nameList2(out)} voltar.${t}` : `${NET.role === 'host' && !window.PZV && !TV.on ? 'Você parou' : esc(gName(G.pz.id)) + ' parou'} o jogo.${t}`; }
const nameList2 = L => L.length < 2 ? L[0] : L.slice(0, -1).join(', ') + ' e ' + L[L.length - 1];
function pzPl(){ return gTable().map(r => { const c = avCol(r), off = r.st === 'off'; return `<div class="pz-p ${off ? 'out' : ''}"><span class="pz-av" style="background:${c};color:${inkOn(c) || '#17130c'}">${r.icon && ICONS[r.icon] ? `<svg class="pz-ai" viewBox="0 0 24 24">${ICONS[r.icon]}</svg>` : `<b class="pz-al">${esc((r.name || 'J')[0].toUpperCase())}</b>`}${off ? `<i class="pz-of">${ico('net', 2.8)}</i>` : ''}</span><span class="pz-nm" style="font-size:calc(${Math.min(13, 118 / Math.max(5, (r.name || '').length)).toFixed(1)}*var(--u))">${esc(r.name || 'Jogador')}</span></div>`; }).join(''); }
const pzN = tv => { const n = gTable().length, m = tv ? 9 : n > 12 ? 5 : 4; return Math.ceil(n / Math.ceil(n / m)); };
function pzOn(from){
  if (pzS) pzS.end(); const clk = pzClk(); const host = NET.role === 'host' && !window.PZV, tv = TV.on, e = pzEl = document.createElement('div'); e.className = `pz g-${G.mode} ${tv ? 'tv' : ''} ${gTable().length > 8 ? 'many' : ''}`; if (tv) e.style.setProperty('--u', innerHeight / 560 + 'px');
  e.innerHTML = `<div class="pz-bk"><div class="pz-bg">${gcBg(G.mode)}</div></div><div class="pz-m"><div class="pz-bars"></div><b class="pz-t">Partida pausada</b><div class="pz-s">${pzTxt()}</div><div class="pz-pl" style="--n:${pzN(tv)}">${pzPl()}</div></div>
    ${tv ? '' : `<div class="pz-f">${host ? `<button class="pz-hm press" data-hm="open" aria-label="Controles do anfitrião">${hmI('cog', 'hm-bi')}</button><button class="pz-go" data-hm="go">Continuar</button>` : '<span class="pz-w">O anfitrião continua a partida</span>'}</div>`}<div class="pz-fl"></div>`;
  document.body.appendChild(e); pzS = new PzStage(e, from, clk); pzS.enter();
}
function pzOff(){ const x = pzS; pzS = pzEl = null; if (x) requestAnimationFrame(() => requestAnimationFrame(() => x.end())); }
/* fases em que o jogo usa a lousa: o botão entra na barra do alto, junto dos outros, e nunca fica por cima da folha */
setInterval(() => {
  const on = hmLive() && !modeOpen() && !document.body.classList.contains('ssplay') && !G.pz; let f = document.getElementById('hmFl');
  if (!f){ if (!on) return; f = document.createElement('button'); f.id = 'hmFl'; f.className = 'icon-btn press hm-tb'; f.dataset.hm = 'open'; f.setAttribute('aria-label', 'Controles do anfitrião'); f.innerHTML = hmI('cog', 'hm-bi'); document.getElementById('gameBtn').before(f); f.offsetWidth; }
  f.classList.toggle('hm-in', !!on); f.inert = !on;
  document.body.classList.toggle('hmtop', !!on && innerWidth < 440);
}, 120);
/* vez do Super Senha */
setInterval(() => { const p = document.querySelector('#ssPlay .ss-ctlw'); if (p && hmLive() && !p.querySelector('.hm-ssf')) p.insertAdjacentHTML('beforeend', `<button class="hm-ssf press" data-hm="open" aria-label="Controles do anfitrião">${hmI('cog', 'hm-bi')}</button>`); }, 150);

/* cenas da página */
const HM_SC = {con:['write'], stop:null, fluxo:null, rabisco:null, senha:['sstv'], impostor:['imclue'], cara:['caask'], traco:['tcvez']};
async function hmScene(k){
  hmShut(); if (G) G.pz = null; if (pzS){ pzS.end(); pzS = pzEl = null; } pzAn = []; const ok = HM_SC[k], w = ms => new Promise(r => setTimeout(r, ms));
  if (ok){ await labRun(ok[0]); await w(300); }
  else { await labRun('write'); labStart(k); act({t:'start'}); await w(k === 'stop' ? 3600 : 700); if (k === 'stop'){ G.cfg.time = 120; act({t:'go'}); } if (k === 'rabisco') act({t:'dealGo'}); if (k === 'fluxo'){ await w(1500); if (!TM.run) startTimer(60000); } }
  MV.labOn = false; labBar(); hideToast(); parent.postMessage({hmok: k}, '*');
}
addEventListener('message', e => { const d = e.data || {}; if (d.esq){ S.g.scheme = d.esq; applyTheme(); } if (d.hm) hmScene(d.hm); });
setTimeout(() => parent.postMessage({hmok: 1}, '*'), 600);
