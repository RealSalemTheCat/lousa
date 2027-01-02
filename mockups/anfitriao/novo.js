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
  document.body.appendChild(hmEl); hmTick(); hmIv = setInterval(hmTick, 200); hmEl.offsetWidth; hmEl.classList.add('on');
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
function gResume(){
  const z = G && G.pz; if (!z || z.go) return; z.go = 1; const e = pzEl, q = s => e.querySelector(s), O = {duration:420, easing:'cubic-bezier(.3,0,.2,1)', fill:'forwards'}, k = calm();
  q('.pz-f').style.pointerEvents = 'none'; ['.pz-f', '.pz-pl', '.pz-s'].forEach(s => { const x = q(s); if (x) x.animate([{opacity:1}, {opacity:0}], {duration:260, fill:'forwards'}); });
  const t = q('.pz-t'); t.animate([{opacity:1}, {opacity:0}], {duration:180, fill:'forwards'}).onfinish = () => { t.textContent = 'Voltando'; t.animate([{opacity:0}, {opacity:1}], {duration:220, fill:'forwards'}); };
  const w = q('.pz-bars').offsetWidth, bw = q('.pz-bar').offsetWidth, m = (w - bw) / 2; q('.pz-b1').animate([{transform:'none'}, {transform:`translateX(${m}px)`}], O); q('.pz-b2').animate([{transform:'none'}, {transform:`translateX(${-m}px)`}], O);
  const n = q('.pz-num'); [3, 2, 1].forEach((v, i) => setTimeout(() => {
    if (!i){ n.textContent = v; n.style.opacity = 1; n.animate([{transform:'scaleX(.49)'}, {transform:'scaleX(1.06)', offset:.6}, {transform:'none'}], {duration:k ? 1 : 300}); e.querySelectorAll('.pz-bar').forEach(b => b.style.visibility = 'hidden'); }
    else n.animate([{transform:'scaleY(1)'}, {transform:'scaleY(.04)'}], {duration:k ? 1 : 120, easing:'ease-in'}).onfinish = () => { n.textContent = v; n.animate([{transform:'scaleY(.04)'}, {transform:'scaleY(1.05)', offset:.65}, {transform:'none'}], {duration:k ? 1 : 220}); };
    if (ac()) timerTick(1); }, 400 + i * 850));
  setTimeout(pzEnd, 400 + 3 * 850);
}
/* tudo que é hora dentro de G anda o tempo que a pausa durou; o prazo que faltava continua faltando */
function pzEnd(){
  const z = G && G.pz; if (!z){ pzOff(); return; } const d = hostNow(1) - z.at, sh = o => { for (const k in o){ const v = o[k]; if (typeof v === 'number' && v > 1.6e12 && v < 4e12) o[k] = v + d; else if (v && typeof v === 'object') sh(v); } };
  G.pz = null; sh(G); const H = [...HLT.values()]; HLT.clear(); H.forEach(o => { clearTimeout(o.id); hostLaterAs(o, Math.max(30, o.due - z.at)); });
  pzAn.forEach(a => { try{ a.play(); }catch(_){} }); pzAn = []; if (z.tm){ resumeTimer(); hideToast(); } SIM.bots.forEach(b => { b.key = ''; }); gPush(); SIM.bots.forEach(b => botThink(b)); pzOff();
}
function hostLaterAs(o, ms){ const t = setTimeout(() => { if (hostHeld()) return; HLT.delete(o.id); o.fn(); }, ms); o.due = Date.now() + ms; HLT.set(o.id, o); o.id2 = t; }
function pzSub(){ const s = pzEl && pzEl.querySelector('.pz-s'); if (s) s.textContent = pzTxt(); }
function pzTxt(){ const out = gTable().filter(r => r.st === 'off').map(r => r.name); const t = TM.paused ? ` Faltam ${fmtT(TM.left)}.` : ''; return out.length ? `Esperando ${nameList2(out)} voltar.${t}` : `${NET.role === 'host' && !window.PZV && !TV.on ? 'Você parou' : esc(gName(G.pz.id)) + ' parou'} o jogo.${t}`; }
const nameList2 = L => L.length < 2 ? L[0] : L.slice(0, -1).join(', ') + ' e ' + L[L.length - 1];
function pzPl(){ return gTable().map(r => { const c = avCol(r), off = r.st === 'off'; return `<div class="pz-p ${off ? 'out' : ''}"><span class="pz-av" style="background:${c};color:${inkOn(c) || '#17130c'}">${r.icon && ICONS[r.icon] ? `<svg class="pz-ai" viewBox="0 0 24 24">${ICONS[r.icon]}</svg>` : `<b class="pz-al">${esc((r.name || 'J')[0].toUpperCase())}</b>`}${off ? `<i class="pz-of">${ico('net', 2.8)}</i>` : ''}</span><span class="pz-nm" style="font-size:calc(${Math.min(13, 118 / Math.max(5, (r.name || '').length)).toFixed(1)}*var(--u))">${esc(r.name || 'Jogador')}</span></div>`; }).join(''); }
const pzN = tv => { const n = gTable().length, m = tv ? 9 : n > 12 ? 5 : 4; return Math.ceil(n / Math.ceil(n / m)); };
function pzOn(from){
  if (pzEl) pzEl.remove(); const host = NET.role === 'host' && !window.PZV, tv = TV.on, e = pzEl = document.createElement('div'); e.className = `pz g-${G.mode} ${tv ? 'tv' : ''} ${gTable().length > 8 ? 'many' : ''}`; if (tv) e.style.setProperty('--u', innerHeight / 560 + 'px');
  e.innerHTML = `<div class="pz-bg">${gcBg(G.mode)}</div><div class="pz-m"><div class="pz-bars"><i class="pz-bar pz-b1"></i><i class="pz-bar pz-b2"></i><b class="pz-num"></b></div><b class="pz-t">Partida pausada</b><div class="pz-s">${pzTxt()}</div><div class="pz-pl" style="--n:${pzN(tv)}">${pzPl()}</div></div>
    ${tv ? '' : `<div class="pz-f">${host ? `<button class="pz-hm press" data-hm="open" aria-label="Controles do anfitrião">${hmI('cog', 'hm-bi')}</button><button class="pz-go" data-hm="go">Continuar</button>` : '<span class="pz-w">O anfitrião continua a partida</span>'}</div>`}`;
  document.body.appendChild(e); if (calm()) return;
  const W = innerWidth, H = innerHeight, x = from ? from.left + from.width / 2 : W / 2, y = from ? from.top + from.height / 2 : H / 2, R = Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) + 20, E = 'cubic-bezier(.22,1,.36,1)';
  e.animate([{clipPath:`circle(${from ? 20 : 0}px at ${x}px ${y}px)`}, {clipPath:`circle(${R}px at ${x}px ${y}px)`}], {duration:620, easing:'cubic-bezier(.5,0,.2,1)'});
  const B = e.querySelector('.pz-bars'), r = B.getBoundingClientRect(), dx = x - r.left - r.width / 2, dy = y - r.top - r.height / 2;
  B.animate([{transform:`translate(${dx}px,${dy}px) scale(${from ? .17 : .6})`}, {transform:`translate(0,-${r.height * .05}px) scale(1.06)`, offset:.72}, {transform:'none'}], {duration:720, easing:E});
  ['.pz-t', '.pz-s', '.pz-f'].forEach((s, i) => { const q = e.querySelector(s); if (q) q.animate([{opacity:0, transform:'translateY(18px)'}, {opacity:1, transform:'none'}], {duration:420, delay:330 + i * 70, easing:E, fill:'backwards'}); });
  e.querySelectorAll('.pz-p').forEach((p, i) => p.animate([{opacity:0, transform:'scale(.5)'}, {opacity:1, transform:'scale(1.08)', offset:.6}, {opacity:1, transform:'none'}], {duration:400, delay:440 + i * Math.min(45, 400 / gTable().length), easing:E, fill:'backwards'}));
}
/* sai fechando sobre o relógio do jogo: é dali que o tempo volta a correr */
function pzOff(){
  const e = pzEl; pzEl = null; if (!e) return; e.style.pointerEvents = 'none'; const c = [...document.querySelectorAll('.tp-v,.ss-clk,.tp-sl,.tp-ba')].map(x => x.getBoundingClientRect()).find(r => r.width > 8 && r.top < innerHeight), x = c ? c.left + c.width / 2 : innerWidth / 2, y = c ? c.top + c.height / 2 : innerHeight / 2, R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 20;
  e.animate([{clipPath:`circle(${R}px at ${x}px ${y}px)`}, {clipPath:`circle(0px at ${x}px ${y}px)`}], {duration:calm() ? 1 : 520, easing:'cubic-bezier(.6,0,.3,1)', fill:'forwards'}).onfinish = () => e.remove();
}
/* fases em que o jogo usa a lousa: o botão fica no canto da folha */
setInterval(() => { const on = hmLive() && !modeOpen() && !document.body.classList.contains('ssplay') && !G.pz; let f = document.getElementById('hmFl'); if (!on){ if (f) f.remove(); return; } if (!f){ f = document.createElement('button'); f.id = 'hmFl'; f.className = 'hm-fl press'; f.dataset.hm = 'open'; f.setAttribute('aria-label', 'Controles do anfitrião'); f.innerHTML = hmI('cog', 'hm-bi'); document.body.appendChild(f); } const r = board.getBoundingClientRect(); f.style.top = r.top + 10 + 'px'; f.style.right = innerWidth - r.right + 10 + 'px'; f.style.opacity = document.body.classList.contains('rsink') ? .15 : 1; }, 120);
/* vez do Super Senha */
setInterval(() => { const p = document.querySelector('#ssPlay .ss-ctlw'); if (p && hmLive() && !p.querySelector('.hm-ssf')) p.insertAdjacentHTML('beforeend', `<button class="hm-ssf press" data-hm="open" aria-label="Controles do anfitrião">${hmI('cog', 'hm-bi')}</button>`); }, 150);

/* cenas da página */
const HM_SC = {con:['write'], stop:null, fluxo:null, rabisco:null, senha:['sstv'], impostor:['imclue'], cara:['caask'], traco:['tcvez']};
async function hmScene(k){
  hmShut(); if (G) G.pz = null; if (pzEl){ pzEl.remove(); pzEl = null; } pzAn = []; const ok = HM_SC[k], w = ms => new Promise(r => setTimeout(r, ms));
  if (ok){ await labRun(ok[0]); await w(300); }
  else { await labRun('write'); labStart(k); act({t:'start'}); await w(k === 'stop' ? 3600 : 700); if (k === 'stop'){ G.cfg.time = 120; act({t:'go'}); } if (k === 'rabisco') act({t:'dealGo'}); if (k === 'fluxo'){ await w(1500); if (!TM.run) startTimer(60000); } }
  MV.labOn = false; labBar(); hideToast(); parent.postMessage({hmok: k}, '*');
}
addEventListener('message', e => { const d = e.data || {}; if (d.esq){ S.g.scheme = d.esq; applyTheme(); } if (d.hm) hmScene(d.hm); });
setTimeout(() => parent.postMessage({hmok: 1}, '*'), 600);
