/* página de teste do Riscão: entra no fim do app.js, dentro do mesmo escopo. Nada disto vai para o app */
(() => {
  const el = document.createElement('div'); el.className = 'dm-bg'; let on = false, livre = false;
  el.innerHTML = `<div class="dm-in"><h1 class="dm-t">Riscão</h1><p class="dm-p">Um desenha, a mesa adivinha ao vivo. Aqui os outros jogadores são de mentira.</p>
    <button class="nbtn pri press dm-b" data-dm="d">Quero desenhar</button><button class="nbtn press dm-b" data-dm="a">Quero adivinhar</button><button class="nbtn press dm-b" data-dm="r">Girar a roleta do desafio</button><button class="nbtn press dm-b" data-dm="p">Montar a partida</button><button class="nbtn press dm-b" data-dm="j">Tela de jogos</button><button class="nbtn press dm-b" data-dm="h">Como joga</button><button class="nbtn press dm-b" data-dm="f">Final da partida</button><button class="nbtn press dm-b" data-dm="l">Só testar as ferramentas</button>
    <button class="nbtn press dm-b" data-dm="s">Testar o som</button><p class="dm-n dm-s" hidden></p>
    <p class="dm-n">Dois dedos aproximam a folha. Um toque de dois dedos desfaz.</p></div>`;
  document.body.appendChild(el);
  const volta = document.createElement('button'); volta.className = 'dm-v'; volta.textContent = 'Voltar aos testes'; volta.hidden = true; document.body.appendChild(volta);
  const menu = () => { volta.style.top = ''; on = livre = false; volta.hidden = true; el.hidden = false; el.animate([{opacity:0}, {opacity:1}], 220); };
  const sai = () => el.animate([{opacity:1}, {opacity:0}], 260).finished.then(() => { el.hidden = true; });
  if (!P().name || /^Jogador/.test(P().name)) P().name = 'Você'; S.g.desc = false; save(); render();
  // a página abre dentro de um quadro, que não percebe o teclado do celular: com o campo aberto, conta com uns 42% da tela
  if (window.top !== window && 'ontouchstart' in window && vv){ let k = 0; const H = Object.getOwnPropertyDescriptor(VisualViewport.prototype, 'height').get, real = () => H.call(vv); let full = real(); Object.defineProperty(vv, 'height', {configurable:true, get(){ const r = real(); return k && r > full * .9 ? r - k : r; }});
    const put = on => { if (!on === !k) return; if (on) full = real(); k = on ? Math.round(Math.min(screen.height * .4, full * .5)) : 0; vv.dispatchEvent(new Event('resize')); };
    document.addEventListener('focusin', e => { if (e.target.id === 'tcIn') setTimeout(() => put(true), 60); }); document.addEventListener('focusout', e => { if (e.target.id === 'tcIn') setTimeout(() => { if (!document.activeElement || document.activeElement.id !== 'tcIn') put(false); }, 80); }); }
  const espera = async f => { for (let i = 0; i < 80 && !f(); i++) await new Promise(r => setTimeout(r, 100)); };
  // toca e mede o que saiu do app: diz se o problema está na página ou no volume do aparelho
  const som = async () => { const p = el.querySelector('.dm-s'); S.g.mute = false; if (!S.g.vol) S.g.vol = .7; save(); ac(); p.hidden = false; p.textContent = 'Tocando…'; await new Promise(r => setTimeout(r, 900));
    ac(); const a = AC, t0 = a ? a.currentTime : 0, an = a && a.createAnalyser(); if (an) master.connect(an); tcSnd('acertou'); let mx = 0; for (let i = 0; i < 14; i++){ await new Promise(r => setTimeout(r, 60)); if (!an) continue; const f = new Float32Array(an.fftSize); an.getFloatTimeDomainData(f); mx = Math.max(mx, ...f.map(Math.abs)); } if (an) master.disconnect(an);
    const ok = a && a.state === 'running' && a.currentTime > t0 && mx > .01; p.textContent = ok ? 'O som saiu do app. Se você não ouviu, aumente o volume de mídia do celular e veja se ele não está no silencioso ou ligado a um fone.' : `O navegador bloqueou o som (${a ? a.state : 'sem áudio'}, ${mx.toFixed(2)}). Me mande esta frase.`; };
  el.addEventListener('click', async e => {
    const b = e.target.closest('[data-dm]'); if (!b || on) return; if (b.dataset.dm === 's') return som(); on = true; ac(); const k = b.dataset.dm;
    if (k === 'l'){ if (NET.role) simEnd(); setMode('draw'); livre = true; volta.hidden = false; return sai(); }
    if (!NET.role) simStart(5); b.textContent = 'Chamando a mesa…'; await espera(() => SIM.bots.length >= 5); await new Promise(r => setTimeout(r, 500));
    if (k === 'j'){ b.textContent = 'Tela de jogos'; livre = true; volta.hidden = false; await sai(); openSheet('room', 'modos'); return; }
    if (k === 'h' || k === 'f'){ b.textContent = k === 'h' ? 'Como joga' : 'Final da partida'; volta.hidden = false; volta.style.top = '14px'; livre = true; sai(); labRun(k === 'h' ? 'tchow' : 'tcend'); return; }
    startMode('traco'); await espera(() => SSB && SSB.length); if (k === 'p'){ b.textContent = 'Montar a partida'; return sai(); } act({t:'start'});
    const me = myId(), o = G.order.filter(x => x !== me); G.order = k !== 'a' ? [me, ...o] : [o[0], me, ...o.slice(1)];
    if (k === 'r') Object.assign(G.cfg, {tw:'draw', twx:1}); if (k !== 'a') G.totals = Object.fromEntries(G.order.map((x, i) => [x, i ? 9 + i : 2])); G.ti = -1; tcTurn(); gPush();
    b.textContent = {d:'Quero desenhar', a:'Quero adivinhar', r:'Girar a roleta do desafio'}[k]; sai();
  });
  volta.addEventListener('click', () => { if (G) endMode(); closeSheet(); const l = document.getElementById('labBar'); if (l) l.remove(); menu(); }); setInterval(() => { if (on && !livre && el.hidden && !G) menu(); }, 600);
})();
