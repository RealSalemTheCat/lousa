// Janela da Sala e escolha de jogos ("estante de capas"). Falha com:
//  ABAS      as abas mudam de lugar quando se troca de aba (a janela mudou de altura)
//  ROLA      menos de duas fileiras de capas inteiras à vista ao abrir (anfitrião sem jogo, acima de 800 px de altura)
//  ALTURA    as capas têm alturas diferentes
//  ARTE      a arte sai da capa
//  CORTA     texto do cartão cortado ou saindo do cartão
//  SOBRE     arte por cima de texto ou de botão
//  AGORA     o alto não mostra o que está acontecendo, ou a capa dele se repete embaixo
//  PARADA    a arte do jogo em uso não se mexe
//  VAZA      regra de fora da vitrine (sem citar gpick, gcard, gc-* ou a cor do jogo) pega elemento da vitrine
//  TOQUE     tocar no cartão não abre o jogo
//  VAO       menos de 8 px entre duas peças da Sala, uma embaixo da outra (anfitrião e convidado)
//  NOME      classe da vitrine definida em mais de um bloco com valores diferentes
// Uso: node tests/vitrine.js   (TELAS=360x740,412x915 para escolher; quadros em tests/out/vit-*.png)
const fs = require('fs'), path = require('path');
const { ROOT, launch, phone, room, done } = require('./lib');
const TELAS = (process.env.TELAS || '320x568,360x640,360x740,375x667,390x844,412x915').split(',').map(s => s.split('x').map(Number));
const CSS = fs.readFileSync(path.join(ROOT, 'app.css'), 'utf8');
// o que é da vitrine; regra base do app que pode pegar tudo (reset, botão, toque) fica na lista BASE;
// "body.x *" (ex.: modo leve desliga animações) também é base
const OWN = /\.(gpick|gcard|gc-[\w-]+|g-(stop|fluxo|con|rabisco|senha|impostor|cara|traco|free)|cxi)\b/;
const BASE = new Set(['*', '*::before', '*::after', 'svg', 'button', '.press', 'button:disabled', 'b', 'i', 'em', 'small']);

// peças da folha coladas uma embaixo da outra
const VAO = () => { const B = document.querySelector('.sheet-body'), K = [...B.querySelectorAll('.mgroup,.nbtn,.rm-c,.seg')].filter(e => e.offsetWidth), o = [];
  for (const a of K) for (const c of K){ if (a === c || a.contains(c) || c.contains(a)) continue; const x = a.getBoundingClientRect(), y = c.getBoundingClientRect(), g = y.top - x.bottom;
    if (g > -4 && g < 7.5 && Math.min(x.right, y.right) > Math.max(x.left, y.left) + 5) o.push(`${g.toFixed(1)}px antes de "${c.innerText.slice(0, 24)}"`); } return o; };

(async () => {
  const b = await launch(), pages = [], fails = [];
  const fail = (k, s) => { fails.push(`${k} ${s}`); console.log('  FALHA', k, s); };
  for (const [w, h] of TELAS){
    for (const sch of ['dark', 'light']){
      if (sch === 'light' && w !== 390) continue; // tema claro: um tamanho basta
      const H = await phone(b, { scheme: sch, ctx: { viewport: { width: w, height: h } } }); pages.push(H);
      const tag = `${w}x${h}-${sch}`;
      // fora da sala: só as abas
      for (const fase of ['fora', 'sala', 'jogo']){
        if (fase === 'sala') await room(H, 5);
        if (fase === 'jogo'){ await H.ev(`closeSheet()`); await H.ev(`startMode('con')`); await H.waitForTimeout(600); }
        const tops = {};
        for (const t of ['sala', 'modos', 'placar']){
          await H.ev(`openSheet('room','${t}')`); await H.waitForTimeout(700);
          tops[t] = await H.ev(`Math.round(document.querySelector('#tabs').getBoundingClientRect().top)`);
          let perto = await H.evaluate(VAO); for (let i = 0; i < 4 && perto.length; i++){ await H.waitForTimeout(400); perto = await H.evaluate(VAO); } if (perto.length) fail('VAO', `${tag} ${fase} ${t} ${perto.join(' | ')}`);
          if (fase === 'sala' && t === 'sala'){ // a mesma aba como o convidado a vê
            const g = await H.ev(`(()=>{ NET.role = 'guest'; syncSheet(); const r = (${VAO})(), b = !!sheetBody.querySelector('[data-g="leave"]'); NET.role = 'host'; syncSheet(); return {r, b}; })()`);
            if (!g.b || g.r.length) fail('VAO', `${tag} convidado ${g.b ? g.r.join(' | ') : 'sem o botão Sair da sala'}`); }
        }
        const tv = Object.values(tops);
        if (Math.max(...tv) - Math.min(...tv) > 1) fail('ABAS', `${tag} ${fase} ${JSON.stringify(tops)}`);
        await H.ev(`openSheet('room','modos')`); await H.waitForTimeout(1200);
        await H.shot(`vit-${tag}-${fase}`);
        const m = await H.evaluate(() => window.__ev(`(() => {
          const R = e => e.getBoundingClientRect(), out = {cards: [], scroll: sheetBody.scrollHeight - sheetBody.clientHeight};
          for (const c of sheetBody.querySelectorAll('.gcard, .gc-top')){
            const rc = R(c), o = {k: (c.matches('.gc-top') ? 'alto ' : '') + c.className.match(/ g-(\\w+)/)[1], h: Math.round(rc.height), art: 0, cut: [], now: 0};
            const art = c.querySelector('.gc-art');
            if (art) for (const e of art.querySelectorAll('*')){ const r = R(e); if (!r.width) continue;
              const d = Math.max(rc.left - r.left, r.right - rc.right, rc.top - r.top, r.bottom - rc.bottom); if (d > o.art) o.art = Math.round(d); }
            for (const e of c.querySelectorAll('.gc-n, .gc-t, .gc-pt, .gc-s, .gc-b, .gc-st')){ const r = R(e);
              if (e.scrollWidth > e.clientWidth + 1 || r.right > rc.right - 2 || r.bottom > rc.bottom - 2 || r.top < rc.top + 2) o.cut.push(e.className); }
            // peças da arte (não as caixas dela) sobre texto ou botão
            const ov = (a, z) => Math.max(0, Math.min(a.right, z.right) - Math.max(a.left, z.left) - 2) * Math.max(0, Math.min(a.bottom, z.bottom) - Math.max(a.top, z.top) - 3);
            const range = e => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); };
            for (const p of c.querySelectorAll('.gc-let, .gc-stp, .gc-die, .gc-sf, .gc-br, .gc-fish, .gc-nb')) for (const z of c.querySelectorAll('.gc-n, .gc-t, .gc-s, .gc-b')) o.now += Math.round(ov(R(p), range(z)));
            o.faixa = c.matches('.gc-odd > :last-child'); out.cards.push(o); }
          return out; })()`));
        const gh = m.cards.filter(c => !c.k.startsWith('alto') && !c.faixa).map(c => c.h);
        console.log(tag, fase, 'abas', tv[0], 'rola', m.scroll, 'alturas', gh.join('/'));
        const top = m.cards.filter(c => c.k.startsWith('alto')).map(c => c.k.slice(5)), want = fase === 'fora' ? '' : fase === 'jogo' ? 'con' : 'free';
        if (top.join() !== want || (want && m.cards.some(c => c.k === want))) fail('AGORA', `${tag} ${fase} no alto: ${top.join()}`);
        if (fase === 'jogo' && !await H.evaluate(async () => { for (let i = 0; i < 40; i++){ if (document.querySelector('.gc-top .gc-a').getAnimations({subtree: true}).length) return true; await new Promise(r => setTimeout(r, 100)); } return false; })) fail('PARADA', tag);
        if (fase === 'sala' && h > 800 && !await H.ev(`[...sheetBody.querySelectorAll('.gcard')].slice(0, 4).every(c => c.getBoundingClientRect().bottom < innerHeight)`)) fail('ROLA', `${tag} menos de duas fileiras de capas à vista`);
        // tocar num cartão abre o jogo 
        if (fase === 'sala'){ await H.click('.gcard.g-stop'); await H.waitForTimeout(400);
          if (await H.ev(`G ? G.mode : ''`) !== 'stop') fail('TOQUE', `${tag} tocar na Adedonha não abriu o jogo`); }
        if (Math.max(...gh) - Math.min(...gh) > 1) fail('ALTURA', `${tag} ${fase} ${gh.join('/')}`);
        for (const c of m.cards){
          if (c.art > 1) fail('ARTE', `${tag} ${fase} ${c.k} sai ${c.art}px`);
          if (c.cut.length) fail('CORTA', `${tag} ${fase} ${c.k} ${c.cut.join(',')}`);
          if (c.now) fail('SOBRE', `${tag} ${fase} ${c.k} ${c.now}`);
        }
      }
      // regras que pegam a vitrine sem citar a vitrine
      if (w === 390){
        const hits = await H.evaluate(css => {
          const els = [...document.querySelectorAll('.gpick, .gpick *')].filter(e => !e.closest('.gc-now, .mgroup')), hits = {};
          const walk = rules => { for (const r of rules){
            if (r.cssRules && !r.selectorText){ if (r.media && !matchMedia(r.media.mediaText).matches) continue; walk(r.cssRules); continue; }
            if (!r.selectorText) continue;
            for (const sel of r.selectorText.split(',')){ const s = sel.trim(); let n = 0; try{ n = els.filter(e => e.matches(s)).length; }catch(_){ continue; } if (n) hits[s] = (hits[s] || 0) + n; } } };
          const sh = new CSSStyleSheet(); sh.replaceSync(css); walk(sh.cssRules); return hits; }, CSS);
        for (const [s, n] of Object.entries(hits)) if (!OWN.test(s) && !BASE.has(s) && !/^(html|body)\S* \*$/.test(s)) fail('VAZA', `${tag} "${s}" pega ${n}`);
      }
    }
  }
  // nome de classe da vitrine em dois blocos com valores diferentes (fora de @container e @keyframes)
  const top = CSS.replace(/@container[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '').replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
  const seen = {};
  for (const m of top.matchAll(/(^|\})\s*([^{}@]+)\{([^{}]*)\}/g)){
    for (const sel of m[2].split(',').map(s => s.trim())){
      if (!/^\.(gpick|gcard|gc-[\w-]+)$/.test(sel)) continue;
      const props = m[3].split(';').map(p => p.split(':')[0].trim()).filter(Boolean);
      for (const p of props){ const k = sel + ' ' + p; if (seen[k] && seen[k] !== m[3]) fail('NOME', `${sel} define ${p} em dois blocos`); seen[k] = m[3]; }
    }
  }
  if (/\.mcard\b/.test(CSS)) fail('VAZA', 'a classe genérica .mcard voltou ao app.css');
  console.log(fails.length ? `${fails.length} falhas` : 'vitrine ok');
  if (fails.length) pages[0].errs.push(...fails);
  await done(b, pages);
})();
