/* página de teste do estojo de desenho: entra no fim do app.js, dentro do mesmo escopo. Nada disto vai para o app */
(() => {
  if (!P().name || /^Jogador/.test(P().name)) P().name = 'Você'; save(); setMode('draw'); render();
  const b = document.createElement('button'); b.className = 'dm-v'; b.style.cssText = 'left:auto;right:20px;top:72px;transform:none'; b.textContent = 'Testar no Riscão'; document.body.appendChild(b);
  const st = document.createElement('style'); st.textContent = '#nameTag{display:none!important}'; document.head.appendChild(st);
  // desenho pronto com frestas, para testar o balde com “Tapa frestas” ligada e desligada
  /*GATO*/
  const g = document.createElement('button'); g.className = 'dm-v'; g.style.cssText = 'left:20px;right:auto;top:72px;transform:none;transition:opacity .2s'; g.textContent = 'Gato com frestas'; document.body.appendChild(g);
  g.addEventListener('click', () => { const p = P(); setMode('draw'); p.ref = {w: bw, h: bh}; p.strokes = gatoFresta(bw, bh); H().u.length = H().r.length = 0; S.ui.color = '#ffad2a'; plTool('fill'); drReset(); save(); render(); empty.hidden = true; });
  drawCv.addEventListener('pointerdown', () => { g.style.opacity = 0; g.style.pointerEvents = 'none'; }); addEventListener('pointerup', () => setTimeout(() => { g.style.opacity = 1; g.style.pointerEvents = ''; }, 900));
  let on = false; const espera = async f => { for (let i = 0; i < 80 && !f(); i++) await new Promise(r => setTimeout(r, 100)); };
  // o botão sai da frente enquanto se risca
  drawCv.addEventListener('pointerdown', () => { b.style.opacity = 0; b.style.pointerEvents = 'none'; }); addEventListener('pointerup', () => setTimeout(() => { b.style.opacity = 1; b.style.pointerEvents = ''; }, 900)); b.style.transition = 'opacity .2s';
  b.addEventListener('click', async () => {
    if (on){ on = false; g.hidden = false; if (G) endMode(); if (NET.role) simEnd(); closeSheet(); setMode('draw'); b.textContent = 'Testar no Riscão'; b.style.top = '72px'; return; }
    on = true; g.hidden = true; b.textContent = 'Chamando a mesa…'; if (!NET.role) simStart(4); await espera(() => SIM.bots.length >= 4); await new Promise(r => setTimeout(r, 500));
    startMode('traco'); await espera(() => SSB && SSB.length); act({t:'start'}); const me = myId(); G.order = [me, ...G.order.filter(x => x !== me)]; G.ti = -1; tcTurn(); gPush(); b.textContent = 'Voltar à lousa'; b.style.top = '138px';
  });
})();
