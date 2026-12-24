// Super Senha: a pilha de cartas com marcas rápidas, uma atropelando a outra (pular, acertar, anular, desfazer).
// Falha com PILHA (carta fora de ordem, sumida, de costas ou sobrando), SOBRA (efeito que não saiu da tela ou animação sem fim),
// FIM (encerrar a vez no meio do pulo deixa carta à vista) e ERRO. Roda também com movimento reduzido.
// Uso: node tests/ss-cartas.js
const { launch, phone, room } = require('./lib');
const TELAS = [['testa', 'ssnt', 839, 412], ['controle', 'sstv', 412, 839], ['rajada', 'sslr', 412, 839]], bad = [];
const SEQ = ['s', 'so', 'oos', 'sus', 'ofo', 'ssu', 'uuo'];
(async () => {
  const b = await launch();
  await Promise.all(TELAS.flatMap(([k, lab, w, h]) => ['no-preference', 'reduce'].map(async rm => {
    const H = await phone(b, {ctx: {viewport: {width: w, height: h}, reducedMotion: rm}}), id = `${k}${rm === 'reduce' ? ' calma' : ''}`; await room(H, 5);
    await H.evaluate(w => { window.__ev(`ssLab('${w}', ms => new Promise(r => setTimeout(r, ms)))`); }, lab);
    await H.waitForFunction(() => document.querySelector('#ssPlay'), null, {timeout: 9000}); await H.waitForTimeout(6300);
    await H.ev(`(G.cfg.skipTo = 'deck', G.cfg.encSkip = 'yes', G.cfg.skips = 99, G.tn.q.forEach((x, i) => { x.s = i % 3 == 1 ? 'enc' : i % 3 == 2 ? 'bag' : ''; }), G.tn.id += 'z', gPush(), 1)`); await H.waitForTimeout(900);
    for (const q of SEQ){
      for (const c of q){ await H.ev(c === 'u' ? `(ssUndo(), 1)` : `(ssMark('${c}'), 1)`); await H.waitForTimeout(275); }
      await H.waitForTimeout(1200);   // espera acalmar (no máximo 9 s: com a máquina cheia tudo atrasa)
      await H.waitForFunction(() => !document.querySelector('.ss-cfx > *,.ss-okr,.ss-okt,.ss-dts,.ss-flyc') && !document.querySelector('.ss-pile').getAnimations({subtree: true}).some(a => a.playState === 'running'), null, {timeout: 8000}).catch(() => {});
      const r = await H.evaluate(() => { const Q = JSON.parse(window.__ev(`JSON.stringify(ssView(G.tn, G.tn.log).Q.slice(0, 5).map(i => G.tn.q[i].w))`));
        const cs = [...document.querySelectorAll('.ss-pile .ss-card')].map(c => ({z: +c.style.zIndex, w: c.querySelector('.ss-wd').textContent.trim(), up: c.classList.contains('up'), o: getComputedStyle(c).opacity, tw: c.classList.contains('ss-tw')})).sort((a, b) => b.z - a.z);
        return {Q, cs, log: window.__ev('G.tn.log'), fx: document.querySelectorAll('.ss-cfx > *,.ss-okr,.ss-okt,.ss-dts,.ss-flyc').length, an: document.querySelector('.ss-pile').getAnimations({subtree: true}).filter(a => a.playState === 'running').length}; });
      if (r.cs.length !== r.Q.length || r.cs.some((c, i) => !c.w.startsWith(r.Q[i].split(' ')[0]) || c.up !== !i || c.o !== '1' || c.tw)) bad.push(`PILHA ${id} ${q} ${JSON.stringify(r)}`);
      if (r.fx || r.an) bad.push(`SOBRA ${id} ${q} efeitos ${r.fx} animações ${r.an}`);
      if (process.env.LOG) console.log(id, q, r.log, r.cs.length);
    }
    await H.ev(`(ssMark('o'), 1)`); await H.waitForTimeout(150); await H.ev(`(act({t:'ssEndTurn'}), 1)`); await H.waitForTimeout(1450);
    let f = 9; for (let i = 0; i < 6 && f; i++){ if (i) await H.waitForTimeout(500); f = await H.evaluate(() => { const s = document.querySelector('.ss-stage'); if (!s) return 0; const R = s.getBoundingClientRect(); return [...document.querySelectorAll('.ss-stage .ss-card,.ss-cfx > *')].filter(c => { const q = c.getBoundingClientRect(); return getComputedStyle(c).visibility !== 'hidden' && +getComputedStyle(c).opacity && q.top < R.bottom - 1 && q.bottom > R.top; }).length; }); }
    if (f) bad.push(`FIM ${id} ${f} à vista`); if (H.errs.length) bad.push(`ERRO ${id} ${H.errs[0]}`); await H.context().close();
  })));
  await b.close(); console.log(bad.length ? bad.join('\n') : 'CARTAS ok'); process.exit(bad.length ? 1 : 0);
})();
