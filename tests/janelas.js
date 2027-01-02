// Nada aparece nem some de repente: abre cada janela do app, fecha de todos os jeitos (X, fundo, voltar do celular, arrastar, botão que
// confirma, o jogo que muda) e olha quadro a quadro se houve passagem. O vigia olha TODA camada solta da página (filhas do body e do #app),
// então janela nova já entra; aqui só falta dizer como abrir (tabela CASOS).
// Falha com SOME (sumiu sem passagem), SURGE (apareceu sem passagem), ABRE (não abriu), FICA (não fechou), SOBRA (ficou algo da saída),
// TROCA (uma janela ou página que dá lugar a outra com a folha aberta: a altura pula, ou o que estava à vista some de um quadro para o outro),
// BORDA (o desfoque atrás da folha não anda junto com ela, ou ela salta quando é largada no meio do arraste),
// PESO (a abertura pesa no celular: a lousa de trás redesenhada, desfoque grande refeito a cada quadro, ou dezenas de peças animando ao mesmo tempo),
// LINHAS (ajuste ou lista que muda e empurra o resto de um quadro para o outro) e ERRO.
// node tests/janelas.js [parte do nome do caso]   (PARTE=1/3 roda um terço, CEL=1280x800 PANES=center|side, SCH=light, FOTOS=1 grava quadros jn-*)
const { launch, phone, room, wait } = require('./lib');
const bad = [], no = (k, t) => { bad.push(k); console.log(k, t); }, so = process.argv[2], F = process.env.FOTOS, PANES = process.env.PANES;
const VIGIA = `(() => {
  // efeitos passageiros, que não são janela: têm teste próprio
  const FORA = '.ripple,.adx-ov,.flx-ov,.flx-flash,.stp-fx,.tp-cv,.tp-sm,.tp-bg,.tp-bp,.tp-mn,.pg-gh,.rotlayer,.turn,.tfreeze,#labCv,#labBar,.cj-ou,.cj-gh,.pf,#ssPlay,#ssCv,.ss-gf,.bals,.rx,.szpv,script,svg,header,main,footer,.cd,.lb-cv';
  const M = new Map(), V = window.__vg = {L: [], on: true, cj: -1e4, dt: 0, t: 0};
  const nm = e => e.id ? '#' + e.id : '.' + [...e.classList].slice(0, 2).join('.');
  // o quanto se vê: área dentro da tela vezes a opacidade, na peça mais visível
  const see = (e, o, d) => { if (e.hidden) return 0; const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden') return 0; o *= +s.opacity; if (o < .02) return 0;
    const r = e.getBoundingClientRect(), w = Math.min(r.right, innerWidth) - Math.max(r.left, 0), h = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
    const own = s.backgroundColor !== 'rgba(0, 0, 0, 0)' || s.backgroundImage !== 'none'; let v = own && w > 0 && h > 0 ? w * h * o : 0;
    if (!v && d < 3) for (const c of e.children) v = Math.max(v, see(c, o, d + 1)); return v; };
  const sobre = e => { let o = 1; while ((e = e.parentElement) && e !== document.body) o *= +getComputedStyle(e).opacity; return o; };   // a folha esmaece e leva junto o que está nela
  const tick = () => { if (!V.on) return; const t = performance.now(); if (V.t) V.dt = Math.max(V.dt, t - V.t); V.t = t; const S = new Set([...document.querySelectorAll('body > *, #app > *, .sheet > .ttp, .top > .more, .board > .dpanel, .board > .timer')].filter(e => !e.matches(FORA) && e.id !== 'app'));
    const cj = document.body.classList.contains('cjon'), me = [...document.querySelectorAll('#app > .mode')].filter(e => !e.matches('.mode-out'))[0]; if (cj){ V.cj = t; M.delete(me); S.delete(me); }
    for (const e of new Set([...S, ...M.keys()])){ let m = M.get(e); const v = e.isConnected ? see(e, sobre(e), 0) : 0; if (!m){ if (!v) continue; m = {h: [[t - 16, 0]], n: nm(e)}; M.set(e, m); }
      const p = m.h[m.h.length - 1][1]; m.h.push([t, v]); if (m.h.length > 60) m.h.shift();
      if (v && !p){ m.in = t; m.mx = 0; m.mid = 0; }
      if (v){ m.mx = Math.max(m.mx, v); if (m.in){ m.first = m.first || v; if (Math.abs(v - m.first) > m.mx * .06) m.mid = 1; if (t - m.in > 420){ if (!m.mid && m.mx > 900 && !e.matches('.mode-out') && !(e === me && t - V.cj < 900)) V.L.push({k: 'SURGE', n: m.n}); m.in = 0; m.first = 0; } } }
      if (!v && p){ const b = m.h.filter(x => t - x[0] < 420 && x[1]), top = Math.max(...b.map(x => x[1])), q = b.some(x => x[1] < top * .9), curta = m.in; if (!q && top > 900 && !(e === me && document.querySelector('.mode-out'))) V.L.push({k: 'SOME', n: m.n, c: curta ? 1 : 0}); m.in = 0; m.first = 0; }
      if (!e.isConnected) M.delete(e); }
    requestAnimationFrame(tick); }; tick(); })()`;
// logo depois de abrir: nenhum backdrop-filter que passe de um quarto da tela, e no máximo 55 animações com fim ao mesmo tempo
const PESO = () => { const o = [], T = innerWidth * innerHeight; for (const e of document.querySelectorAll('body *')) for (const ps of [null, '::before', '::after']){ if (e.id === 'blr' || e.matches('.cfm-s')) continue; const s = getComputedStyle(e, ps); if (ps && (s.content === 'none' || s.content === 'normal')) continue; if (!s.backdropFilter || s.backdropFilter === 'none' || s.visibility === 'hidden' || +s.opacity < .02) continue;
    const r = e.getBoundingClientRect(), w = Math.min(r.right, innerWidth) - Math.max(r.left, 0), h = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0); if (w > 0 && h > 0 && w * h > T * .25) o.push(`desfoque em ${Math.round(w * h / T * 100)}% da tela (${e.id || e.className})`); }
  const n = document.getAnimations().filter(a => a.effect && a.effect.getComputedTiming().iterations !== Infinity).length; if (n > 55) o.push(n + ' animações ao mesmo tempo'); return o; };
const back = H => H.evaluate(() => history.back()), tap = s => H => H.click(s);
const drag = s => async H => { const r = await H.locator(s).boundingBox(), x = r.x + r.width / 2, y = r.y + r.height / 2; await H.mouse.move(x, y); await H.mouse.down(); for (let i = 1; i <= 8; i++){ await H.mouse.move(x, y + i * 25); await wait(8); } await H.mouse.up(); };
const at = (x, y) => H => H.mouse.click(x, y), ev = x => H => H.ev(`(${x}, 1)`);
const big = (process.env.CEL || '').split('x')[0] >= 900;
const FOLHA = (fundo, extra = {}) => ({ x: tap('#doneBtn'), voltar: back, ...(big ? (PANES === 'center' ? { fundo: at(30, 400) } : {}) : { fundo, arrastar: drag('#sheetTitle') }), ...extra });
const scr = at(200, 4), CX = s => ({ x: tap(s + ' button[data-c="no"]'), fundo: H => H.locator(s + ' .cfm-s').click({ position: { x: 5, y: 5 } }), voltar: back });
const FASE = big ? {} : { fase: ev(`act({t:'start'})`) };   // em tela grande a folha fica ao lado do jogo quando a partida anda
const setup = m => `startMode('${m}')`, SH = `!win`, NC = `!$('#cfm')`;
// nome: [como preparar, como abrir, está aberta?, jeitos de fechar, está fechada?]
const CASOS = {
  jogador: ['', `openSheet('player')`, `win === 'player'`, FOLHA(scr), SH],
  tema: ['', `openSheet('theme')`, `win === 'theme'`, FOLHA(at(200, 200)), SH],
  ajustes: ['', `openSheet('settings')`, `win === 'settings'`, FOLHA(at(200, 200)), SH],
  sala: ['', `openSheet('room','sala')`, `win === 'room'`, FOLHA(scr, { jogo: ev(`startMode('con')`), mostrar: ev('present()') }), SH],
  'sala no jogo': [setup('con'), `openSheet('room','modos')`, `win === 'room'`, FOLHA(scr, { voltarJogo: ev(`gameClick($('[data-g=modeopen]') || {dataset:{g:'modeopen'}})`), troca: ev(`startMode('stop')`) }), SH],
  'jogador no jogo': [setup('con'), `openSheet('player')`, `win === 'player'`, FOLHA(scr, FASE), SH],
  'ajustes no jogo': [setup('con'), `openSheet('settings')`, `win === 'settings'`, FOLHA(at(200, 200), FASE), SH],
  resumo: [setup('con'), `openPv(myId())`, `win === 'pv'`, FOLHA(scr), SH],
  tempo: [setup('con'), `tjOpen()`, `win === 'tp'`, FOLHA(scr, { pronto: tap('[data-tj="close"]') }), SH],
  predefinicoes: [setup('con'), `(MV.pdMenu = '', openSheet('pd'))`, `win === 'pd'`, FOLHA(scr, { usar: tap('[data-pd="use"]'), comeca: ev(`act({t:'start'})`) }), SH],
  'ajustes do tema': [`(openSheet('theme'), P().theme = Object.keys(THEME_TOOLS)[0], changed())`, `(ttOpen = true, renderTT())`, `!ttPanel.hidden && ttOpen`, { x: tap('#ttClose'), fundo: H => H.click('#ttScrim', { position: { x: 20, y: 8 } }), voltar: back, ...(big ? {} : { arrastar: drag('#ttTitle') }), app: ev('closeSheet()') }, `ttPanel.hidden`],
  confirmar: [setup('con'), `confirmBox({title:'T', text:'x', ok:'Vai', onOk(){}})`, `!!$('#cfm')`, { ...CX('#cfm'), ok: tap('#cfm [data-c="ok"]') }, NC],
  'confirmar na sala': [setup('con'), `(openSheet('room','modos'), confirmBox({title:'T', text:'x', ok:'Vai', onOk(){}}))`, `!!$('#cfm')`, { ok: tap('#cfm [data-c="ok"]') }, NC + ' && !win'],
  numero: [setup('con'), `numBox({title:'T', v:5, min:1, max:9, onOk(){}})`, `!!$('#cfm')`, { ...CX('#cfm'), ok: tap('#cfm [data-c="ok"]') }, NC],
  'nome da predefinicao': [setup('con'), `pdName('')`, `!!$('#cfm')`, { ...CX('#cfm'), ok: tap('#cfm [data-c="ok"]') }, NC],
  mais: ['', `toggleMore(true)`, `!moreMenu.hidden`, { fora: at(200, 500), voltar: back, item: tap('#settingsBtn') }, `moreMenu.hidden`],
  tempoRapido: [`startTimer(60)`, `timerEl.click()`, `!tpop.hidden`, { fora: at(200, 700), mais: tap('[data-tp="more"]'), cancelar: tap('[data-tp="stop"]'), voltar: back }, `tpop.hidden`],
  quadro: ['', `openViewer(Object.assign(snapOf(P()), {name:'Ana', accent:'#ff8fb1', text:'Oi'}))`, `!$('#viewer').hidden`, { toque: at(200, 400), voltar: back }, `$('#viewer').hidden`],
  saguao: ['NET.myReady = true', `openLobby()`, `!lobEl.hidden`, { x: tap('#lobClose'), voltar: back, mostrar: ev('present()') }, `lobEl.hidden`],
  rede: ['', `openNetTest()`, `!nv.hidden`, { x: tap('#netov [data-nv="close"]'), voltar: back }, `nv.hidden`],
  convite: ['', `openInviteOnline()`, `!nv.hidden`, { x: tap('#netov [data-nv="close"]'), voltar: back }, `nv.hidden`],
  telao: ['', `openTvPair()`, `!nv.hidden`, { x: tap('#netov [data-nv="close"]'), voltar: back }, `nv.hidden`],
  categorias: [setup('senha'), `mixCatOpen()`, `!!$('#mixCw')`, { x: tap('#mixCw .mix-cx'), fundo: at(200, 6), voltar: back, comeca: H => H.ev(`ssBank().then(() => (act({t:'ssStart'}), 1))`) }, `!$('#mixCw')`],
  'carta e letreiro': [setup('senha'), `ssLkOpen()`, `!!$('#ssLk')`, { x: tap('#ssLk .ss-lkx'), fundo: at(200, 4), voltar: back, comeca: H => H.ev(`ssBank().then(() => (act({t:'ssStart'}), 1))`) }, `!$('#ssLk')`],
  'inclinação': [setup('senha'), `ssAgOpen()`, `!!$('#ssAg')`, { x: tap('#ssAg .ss-lkx'), fundo: at(200, 4), voltar: back }, `!$('#ssAg')`],
  banidas: [setup('senha'), `ssBanOpen()`, `!!$('#ssBn')`, { x: tap('#ssBn .ss-lkx'), fundo: at(200, 4), voltar: back }, `!$('#ssBn')`],
  'já saíram': [setup('senha') + `, S.g.ssUsed = ['girafa', 'leao']`, `hsOpen()`, `!!$('#hsW')`, { x: tap('#hsW .ss-lkx'), fundo: at(200, 4), voltar: back }, `!$('#hsW')`],
  guardadas: [setup('senha'), `ssSackOpen()`, `!!$('#ssSk')`, { x: tap('#ssSk .ss-lkx'), fundo: at(200, 4), voltar: back }, `!$('#ssSk')`],
  dica: [`(startMode('impostor'), G.cfg.cl = 'write', act({t:'start'}))`, `(G.phase = 'write', G.step = 1, G.order = G.order.length ? G.order : gPlayers().map(p => p.id), imClueBox())`, `!!$('#cfm')`, { ...CX('#cfm'), vez: ev(`(G.step++, IMS && IMS.live())`) }, NC],
  resposta: [setup('impostor'), `imAskBox()`, `!!$('#cfm')`, CX('#cfm'), NC],
  'controles do anfitrião': ["(startMode('con'), act({t:'start'}))", 'hmOpen()', "!!$('.hm')", { x: tap('.hm button[data-hm="shut"]'), fundo: at(200, 20), voltar: back }, "!$('.hm')"],
  prendas: [`(startMode('cara'), Object.assign(G.cfg, {prn:true}), gPush())`, `openSheet('pr')`, "win === 'pr'", FOLHA(scr, { pronto: tap('[data-pr="ok"]'), comeca: ev(`act({t:'start'})`), desliga: ev(`act({t:'cfg', k:'prn', v:false})`) }), SH],
  'prendas no impostor': [`(startMode('impostor'), Object.assign(G.cfg, {prn:true}), gPush())`, `openSheet('pr')`, "win === 'pr'", FOLHA(scr, { pronto: tap('[data-pr="ok"]') }), SH],
  'como joga': [setup('cara'), `act({t:'cj', i:0})`, `!!CJ.el`, { x: ev(`act({t:'cj', i:-1})`), voltar: back }, `!CJ.el && !document.querySelector('.cj')`],
  jogo: ['', `startMode('con')`, `!modeEl.hidden`, { voltar: back, botao: ev('(modeMin = true, renderMode())'), encerrar: ev('endMode()'), tema: ev(`openSheet('theme')`), escrita: ev(`(startMode('fluxo'), act({t:'start'}))`) }, `modeEl.hidden`],
};
const FECHA = `(closeSheet('now'), nvClose(), toggleMore(false), closeLobby(), presenting && exitPresent(), NET.myReady = false, cancelTimer(), tpop.hidden = true, ['cfm','mixCw','ssLk','ssAg','ssBn','ssSk','hsW'].forEach(i => { const e = document.getElementById(i); if (e) e.remove(); }), modeMin = false, G && endMode(), $('#viewer').hidden = true, 1)`;
(async () => {
  const b = await launch(), H = await phone(b, { scheme: process.env.SCH || 'dark' }); if (PANES) await H.ev(`(S.g.panes = '${PANES}', save(), applyTheme(), 1)`);
  await room(H, 4); await H.ev(`(S.g.fx = 'full', applyScheme(), 1)`); await H.ev(`(botThink = () => {}, 1)`); await H.evaluate(VIGIA);
  const PT = process.env.PARTE && process.env.PARTE.split('/').map(Number); let k = 0;
  const lv = async () => { const L = await H.evaluate(() => { const l = window.__vg.L; window.__vg.L = []; return l; }); return [...new Set(L.filter(x => !/toast/.test(x.n)).map(x => `${x.k} ${x.n}${x.c ? ' (logo depois de abrir)' : ''}`))]; };
  for (const [n, [pre, abre, on, how, off]] of Object.entries(CASOS)){
    if (so && !n.includes(so) || PT && k++ % PT[1] !== PT[0] - 1) continue;
    for (const [h, f] of Object.entries(how)) for (let vez = 1; vez < 4; vez++){
      const q = `${n} · ${h}`; await H.ev(FECHA).catch(e => no('ERRO', q + ' limpar ' + e.message)); await wait(420);
      if (pre) await H.ev(`(${pre}, 1)`).catch(e => no('ERRO', q + ' ' + e.message)); await wait(650); await lv();
      await H.ev(`(${abre}, 1)`).catch(e => no('ERRO', q + ' ' + e.message)); await wait(120);
      if (h === Object.keys(how)[0] && vez === 1) (await H.evaluate(PESO)).forEach(x => no('PESO', `${n}: ${x}`));
      await wait(580);
      if (!await H.ev(on)){ no('ABRE', q); break; }
      const lento = [];
      lento.push(...(await lv()).map(x => [x.split(' ')[0], `${q}: ao abrir, ${x.slice(6)}`]));
      await H.ev(`(armBack(), 1)`);
      if (F) await H.shot(`jn-${n}-${h}-0`.replace(/ /g, '_'));
      let e = 0; const p = Promise.race([f(H), wait(2500).then(() => { throw new Error('não deu para tocar'); })]).catch(x => { e = 1; no('FICA', q + ' ' + x.message.split('\n')[0]); });
      if (F) for (let i = 1; i < 5; i++){ await wait(30); await H.shot(`jn-${n}-${h}-${i}`.replace(/ /g, '_')); }
      await p; if (e) break; await wait(900);
      if (!await H.ev(off)) no('FICA', q);
      const s = await H.ev(`(() => { const s = $('#sheet'), o = []; if (!win && getComputedStyle(s).display !== 'none') o.push('folha'); if (!win && s.getAttribute('style')) o.push('estilo na folha: ' + s.getAttribute('style')); if (getComputedStyle($('#scrim')).display !== 'none' && !win) o.push('fundo escuro'); return o.join(); })()`); if (s) no('SOBRA', q + ': ' + s);
      lento.push(...(await lv()).map(x => [x.split(' ')[0], `${q}: ${x}`]));
      // computador engasgado perde os quadros da passagem: nesse caso o caso roda de novo, em vez de acusar à toa
      const dt = await H.evaluate(() => { const d = window.__vg.dt; window.__vg.dt = 0; return d; }); if (lento.length && dt > 80 && vez < 3) continue;
      lento.forEach(x => no(...x)); break;
    }
  }
  // o desfoque anda preso à borda de cima da folha, da abertura ao fim: nunca chega depois dela, nem some antes (queixa do dono na v260)
  // BORDA (desfoque solto da folha, ou a folha salta ao ser largada no meio do arraste); PESO também se a lousa de trás é redesenhada ao abrir
  if (!big && !PT && !so || so === 'borda' || PT && PT[0] === 3) {
    await H.ev(FECHA); await wait(400); await H.ev(`(G && endMode(), 1)`); await wait(500);
    const grava = () => H.evaluate(() => { const L = window.__bd = []; window.__bon = 1; const k = () => { if (!window.__bon) return; if (document.body.classList.contains('shpre')){ window.__bp = (window.__bp || 0) + 1; requestAnimationFrame(k); return; } const s = document.querySelector('#sheet'), b = document.querySelector('#blr'), c = document.querySelector('#scrim'), v = e => getComputedStyle(e).display !== 'none'; if (v(s)) L.push([s.getBoundingClientRect().top, v(b) ? b.getBoundingClientRect().bottom : null, +getComputedStyle(b).opacity, +getComputedStyle(c).opacity]); requestAnimationFrame(k); }; k(); });
    const ve = async (n, solto) => { const L = await H.evaluate(() => { window.__bon = 0; return window.__bd; }); if (!L.length) return no('BORDA', n + ': a folha não apareceu'); if (L.some(x => x[1] == null)) no('BORDA', n + ': folha sem o desfoque em ' + L.filter(x => x[1] == null).length + ' de ' + L.length + ' quadros');
      const d = L.filter(x => x[1] != null).map(x => x[1] - x[0]); if (d.some(x => x < 20 || x > 40)) no('BORDA', `${n}: desfoque de ${Math.round(Math.min(...d))} a ${Math.round(Math.max(...d))} px da borda (era para ser 30)`);
      if (solto && Math.max(...L.map(x => x[0])) > solto) no('BORDA', `${n}: a folha saltou até ${Math.round(Math.max(...L.map(x => x[0])))} px`); };
    for (const w of [`openSheet('player')`, `openSheet('room','sala')`]){
      await H.ev(`(window.__rd = 0, window.__ro = window.__ro || render, render = () => { window.__rd++; window.__ro(); }, 1)`);
      await grava(); await H.ev(`(${w}, window.__ze = [...new Set($('#sheet').getAnimations({subtree:true}).filter(a => { const k = a.effect.getKeyframes()[0]; return k && k.opacity === '0'; }).map(a => a.animationName || 'sem nome'))], 1)`); const r = await H.evaluate(() => window.__rd); await wait(700); await ve(w + ' ao abrir');
      // a folha é pintada antes de andar, e nada dentro dela começa com opacidade 0: o navegador não pinta o que tem 0, e a pintura cairia no meio da subida (queixa do dono na v261)
      const pr = await H.evaluate(() => { const n = window.__bp || 0; window.__bp = 0; return n; }), ze = await H.evaluate(() => window.__ze);
      if (pr < 2) no('PESO', w + ': a folha começou a subir sem ter sido pintada antes'); if (pr > 12) no('PESO', w + `: a folha esperou ${pr} quadros para subir`); if (ze.length) no('PESO', 'cascata que começa com opacidade 0: ' + ze.join(', '));
      if (r) no('PESO', w + ': a lousa inteira foi redesenhada antes de a folha subir');
      const t = await H.locator('#sheetTitle').boundingBox(), x = t.x + t.width / 2, y = t.y + t.height / 2; await grava(); await H.mouse.move(x, y); await H.mouse.down(); for (let i = 1; i < 9; i++){ await H.mouse.move(x, y + i * 10); await wait(20); } await wait(120); await H.mouse.up(); await wait(450); await ve(w + ' arrastada e solta', t.y + 130);
      await grava(); await H.click('#doneBtn'); await wait(500); await ve(w + ' ao fechar');
    }
  }
  // linhas dos ajustes e das listas: o que fica desliza até o lugar novo, em vez de pular
  if (!PT && !so || so === 'linhas' || PT && PT[0] === 1) for (const [n, pre, quem, muda] of [
    ['mostrar descrições', setup('impostor'), `[...modeEl.querySelectorAll('.mgt')][1]`, `optFlip()`],
    ['esconder descrições', '', `[...modeEl.querySelectorAll('.mgt')][1]`, `optFlip()`],
    ['trocar o jogo do Super Senha', setup('senha'), `modeEl.querySelector('.ss-gpick')`, `act({t:'ssCfg', k:'mode', v:'lr'})`],
    ['jogador novo na Sala', `openSheet('room','sala')`, `sheetBody.querySelector('#feed')`, `simAddBot()`],
  ]){
    if (pre){ await H.ev(FECHA); await wait(400); await H.ev(`(${pre}, 1)`); await wait(900); }
    const r = await H.ev(`new Promise(ok => { const f = () => { const e = ${quem}; return e ? e.getBoundingClientRect().top : null; }, L = [f()]; ${muda}; const t = performance.now(), k = () => { L.push(f()); performance.now() - t < 600 ? requestAnimationFrame(k) : ok(L); }; k(); })`);
    const a = r[0], z = r[r.length - 1], d = Math.abs(z - a); if (Math.min(a, z) > H.viewportSize().height) continue;   // fora da tela não precisa passagem
    if (d < 8){ if (!process.env.CEL) no('LINHAS', `${n}: nada mudou de lugar (${a} para ${z}), o caso não testa nada`); }
    else if (!r.some(y => y != null && Math.abs(y - a) > d * .1 && Math.abs(y - z) > d * .1)) no('LINHAS', `${n}: pulou de ${Math.round(a)} para ${Math.round(z)}`);
    const s = await H.ev(`document.querySelectorAll('.fl-out').length`); if (s) no('SOBRA', `${n}: ${s} linhas da saída`);
  }
  // uma janela que dá lugar a outra, na ida e na volta: a altura anda e o que estava à vista sai por cima do que chega
  if (!PT && !so || so === 'troca' || PT && PT[0] === 2 % PT[1]) for (const [n, pre, passos] of [
    ['Regras da lousa', `openSheet('room','modos')`, [`$('[data-tab2=rodada]').click()`, `$('#tjBack').click()`]],
    ['tempo pela Sala', `openSheet('room','rodada')`, [`$('#sheet [data-tj=open]').click()`, `$('[data-tj=fine]').click()`, `$('#tjBack').click()`, `$('[data-tj=close]').click()`]],
    ['tempo pelos Ajustes', `openSheet('settings')`, [`$('#sheet [data-tj=open]').click()`, `$('[data-tj=close]').click()`]],
    ['tempo e o X', `openSheet('room','rodada')`, [`$('#sheet [data-tj=open]').click()`, `$('#doneBtn').click()`]],
    ['resumo pela Sala', `(startMode('con'), act({t:'start'}), openSheet('room','placar'))`, [`$('#sheet [data-pv]').click()`, `$('#doneBtn').click()`]],
    ['jogador pela Sala', `(NET.role || 0, openSheet('room','sala'))`, [`gameClick({dataset:{g:'player'}, classList:{contains: () => false}})`]],
    ['vitrine e a Sala', `(NET.peers.set('tvp', {open:true, tv:{}, st:'idle', card:null, close(){}, send(){}}), openSheet('room','modos'))`, [`$('[data-gv=open]').click()`, `$('#doneBtn').click()`]],
    ['laboratório pelo menu', `openSheet('settings')`, [`$('#labBtn').click()`]],
  ]){
    await H.ev(FECHA); await wait(400); await H.ev(`(endMode && G && endMode(), 1)`); await wait(300); await H.ev(`(${pre}, 1)`); await wait(900);
    for (const [i, p] of passos.entries()){
      const r = await H.ev(`new Promise(ok => { const s = $('#sheet'), h = () => s.getBoundingClientRect().height, L = [], w0 = win + gtab + !!MV.tjFine, a = h(); ${p}; const t = performance.now(); let u = t, dt = 0;
        const k = () => { const n = performance.now(), g = s.querySelector('.sh-gh'); dt = Math.max(dt, n - u); u = n; L.push([h(), g ? +getComputedStyle(g).opacity : 0]); n - t < 700 ? requestAnimationFrame(k) : ok({a, z: h(), L, dt, foi: win + gtab + !!MV.tjFine !== w0, sobra: s.querySelectorAll('.sh-gh').length}); }; k(); })`);
      if (r.dt > 90) continue;   // computador engasgado: os quadros da passagem se perderam
      const q = `${n}, passo ${i + 1}`; if (!r.foi) no('TROCA', q + ': não trocou'); if (r.sobra) no('SOBRA', q);
      if (!r.L.some(x => x[1] > .15 && x[1] < .95)) no('TROCA', q + ': o que estava à vista sumiu de uma vez');
      const d = Math.abs(r.z - r.a), m = Math.max(...r.L.map((x, j) => Math.abs(x[0] - (j ? r.L[j - 1][0] : r.a)))); if (d > 30 && m > d * .6) no('TROCA', `${q}: a altura pulou ${Math.round(m)} de ${Math.round(d)} px`);
    }
  }
  H.errs.forEach(e => no('ERRO', e));
  console.log(bad.length ? `FALHOU ${bad.length}: ` + [...new Set(bad)].join(' ') : 'janelas ok'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
