/* página de escolha: o app de verdade com uma partida de mentira. Nada disto vai para o app */
(() => {
  const C = {dif:['Difícil, 3 de 5', 2, 3, 5, 2, 0], tod:['Todos acertam', 1, 5, 5, 0, 0], vir:['Carta Virada', 3, 4, 5, 1, 0], che:['Mesa cheia', 2, 11, 13, 1, 0], des:['Com desafio', 1, 4, 5, 0, 5], fac:['Fácil, 1 acerta', 0, 1, 5, 0, 0]}; let cs = 'dif', tm, last = null, busy = 0;
  const el = document.createElement('div'); el.className = 'dm-bg'; document.body.appendChild(el); const bar = document.createElement('div'); bar.className = 'dm-v'; bar.hidden = true; document.body.appendChild(bar);
  const menu = () => { bar.hidden = true; el.hidden = false; el.innerHTML = `<div class="dm-in"><h1 class="dm-t">Riscão: pontos e cartas</h1><p class="dm-p">Ligue o som. Cada cena repete quantas vezes você quiser.</p>
    <h2 class="dm-h">Tela dos pontos</h2><div class="dm-s">${Object.entries(C).map(([k, v]) => `<button class="dm-c press" data-dc="${k}" aria-pressed="${k === cs}">${v[0]}</button>`).join('')}</div>
    <div class="dm-r"><button class="nbtn pri press dm-b" data-dm="res">Respingo</button></div>
    <h2 class="dm-h">Cartas de palavra</h2><p class="dm-p">Toque numa carta para ver a escolha.</p><div class="dm-r">${[['onda', 'Onda'], ['gota', 'Gotas'], ['pote', 'Potes']].map(x => `<button class="nbtn pri press dm-b" data-dm="${x[0]}">${x[1]}</button>`).join('')}</div>
    <h2 class="dm-h">O que a mesa vê na escolha</h2><div class="dm-s">${TC_LV.map((l, i) => `<button class="dm-c press" data-dm="m${i}">${l[0]}</button>`).join('')}</div>
    <button class="nbtn press dm-b" data-dm="tema">Trocar entre claro e escuro</button></div>`; }; menu();
  { const old = toast; toast = function(m, ...z){ if (!/^Simulação/.test(m)) old(m, ...z); }; }
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const mesa = async n => { if (NET.role && SIM.bots.length !== n){ simEnd(); await wait(300); } if (!NET.role) simStart(Math.min(n, 5)); for (let i = 0; i < 90 && SIM.bots.length < Math.min(n, 5); i++) await wait(80); while (SIM.bots.length < n){ simAddBot(); await wait(60); } for (let i = 0; i < 60 && gPlayers().length < n + 1; i++) await wait(80); await ssBank(); };
  const nova = async n => { await mesa(n); clearTimeout(TC_ME.sa); tcBotThink = () => {}; startMode('traco'); const me = myId(), O = [me, ...gPlayers().map(r => r.id).filter(i => i !== me)]; Object.assign(G.cfg, {ptime:90, time:240, tw:'free', endm:'rounds', rounds:6}); Object.assign(G, {round:2, stats:{}, order:O, ti:-1, totals:Object.fromEntries(O.map((i, j) => [i, [12, 25, 19, 15, 22, 11][j % 6]]))}); tcTurn(); return O; };
  const joga = async k => {
    if (busy) return; busy = 1; last = k; ac(); try{
    if (k === 'res'){ const [, lv, h, n, hint, bp] = C[cs]; RX.k = k; const O = await nova(n), t = G.tn; TCD.opts[0] = {w:'Guarda-chuva', c:'Objetos', lv}; TCD.opts.length = 1; tcPick(0); if (bp){ t.tw = 'five'; t.bp = bp; }
      const D = tcSkD('guarda-chuva') || []; let s = 0; TCM.ref = TC_SKL.ref || {w:400, h:470}; P().strokes = []; tcIn({k:'tcd', q:t.q, s:++s, o:D.map(x => ['n', x]), look:TC_SKL.look, ref:TCM.ref}); t.t0 = Date.now() - 41000; t.hint = hint; O.slice(1, h + 1).forEach((id, i) => t.hits.push({id, at: t.t0 + 9000 + i * 4300})); tcClose(t.q); }
    else if (/^m\d$/.test(k)){ await nova(5); const O = G.order, t = G.tn; t.d = O[1]; G.ti = 1; t.n = 4; TCW = null; TCD.opts = [0, 1, 2, 3].map(lv => ({w:'Guarda-chuva', c:'Objetos', lv})); RXK.k = 'gota'; gPush(); await wait(60); renderMode(); const q = t.q; el.hidden = true; bar.hidden = false; await wait(3000); if (G && G.tn && G.tn.q === q && G.phase === 'pick'){ rkMesa(+k[1]); await wait(60); TCD.w = 'Guarda-chuva'; tcPick(+k[1]); } }
    else { RXK.k = k; await nova(5); G.totals[myId()] = 3; t: { const t = G.tn; TCD.opts = [{w:'Peixe', c:'Animais', lv:0}, {w:'Guarda-chuva', c:'Objetos', lv:1}, {w:'Engarrafamento', c:'Lugares', lv:2}, {w:'Chutar o balde', c:'Expressões e ditados', lv:3}]; t.n = 4; TCW = {q:t.q, o:TCD.opts}; } gPush(); await wait(60); renderMode(); }
    el.hidden = true; bar.hidden = false; const nx = {onda:['gota', 'Gotas'], gota:['pote', 'Potes'], pote:['onda', 'Onda']}[k]; bar.innerHTML = `<button class="nbtn press" data-dm="menu">Voltar</button>${nx ? `<button class="nbtn press" data-dm="${nx[0]}">${nx[1]}</button>` : ''}<button class="nbtn pri press" data-dm="${k}">Repetir</button>`;
    } finally { busy = 0; } };
  document.addEventListener('click', e => { const c = e.target.closest('[data-dc]'); if (c){ cs = c.dataset.dc; return menu(); } const b = e.target.closest('[data-dm]'); if (!b) return; e.stopPropagation(); e.preventDefault(); const k = b.dataset.dm; if (k === 'menu'){ if (G) endMode(); closeSheet(); return menu(); } if (k === 'tema'){ S.g.scheme = document.documentElement.dataset.scheme === 'dark' ? 'light' : 'dark'; save(); applyTheme(); return; } joga(k); }, true);
  window.__joga = (k, c) => { if (c) cs = c; return joga(k); };
})();
