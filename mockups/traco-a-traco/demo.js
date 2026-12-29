/* página de teste do Traço a Traço: entra no fim do app.js, dentro do mesmo escopo. Nada disto vai para o app */
(() => {
  const el = document.createElement('div'); el.className = 'dm-bg'; let on = false, livre = false;
  el.innerHTML = `<div class="dm-in"><h1 class="dm-t">Traço a Traço</h1><p class="dm-p">Um desenha, a mesa adivinha ao vivo. Aqui os outros jogadores são de mentira.</p>
    <button class="nbtn pri press dm-b" data-dm="d">Quero desenhar</button><button class="nbtn press dm-b" data-dm="a">Quero adivinhar</button><button class="nbtn press dm-b" data-dm="l">Só testar a lupa</button>
    <p class="dm-n">Na lousa, toque na lupa ou abra dois dedos para aproximar.</p></div>`;
  document.body.appendChild(el);
  const volta = document.createElement('button'); volta.className = 'dm-v'; volta.textContent = 'Voltar aos testes'; volta.hidden = true; document.body.appendChild(volta);
  const menu = () => { on = livre = false; volta.hidden = true; el.hidden = false; el.animate([{opacity:0}, {opacity:1}], 220); };
  const sai = () => el.animate([{opacity:1}, {opacity:0}], 260).finished.then(() => { el.hidden = true; });
  if (!P().name || /^Jogador/.test(P().name)) P().name = 'Você'; S.g.desc = false; save();
  const espera = async f => { for (let i = 0; i < 80 && !f(); i++) await new Promise(r => setTimeout(r, 100)); };
  el.addEventListener('click', async e => {
    const b = e.target.closest('[data-dm]'); if (!b || on) return; on = true; ac(); const k = b.dataset.dm;
    if (k === 'l'){ if (NET.role) simEnd(); setMode('draw'); livre = true; volta.hidden = false; return sai(); }
    if (!NET.role) simStart(5); b.textContent = 'Chamando a mesa…'; await espera(() => SIM.bots.length >= 5); await new Promise(r => setTimeout(r, 500));
    startMode('traco'); await espera(() => SSB && SSB.length); act({t:'start'});
    const me = myId(), o = G.order.filter(x => x !== me); G.order = k === 'd' ? [me, ...o] : [o[0], me, ...o.slice(1)];
    if (k === 'd') G.totals = Object.fromEntries(G.order.map((x, i) => [x, i ? 9 + i : 2])); G.ti = -1; tcTurn(); gPush();
    b.textContent = k === 'd' ? 'Quero desenhar' : 'Quero adivinhar'; sai();
  });
  volta.addEventListener('click', menu); setInterval(() => { if (on && !livre && el.hidden && !G) menu(); }, 600);
})();
