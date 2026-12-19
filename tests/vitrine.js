// Janela da Sala e vitrine de jogos (v139, "lista firme"). Falha com:
//  ABAS      as abas mudam de lugar quando se troca de aba (a janela mudou de altura)
//  ROLA      a vitrine precisa rolar (anfitrião sem jogo)
//  ALTURA    os cartões dos jogos têm alturas diferentes
//  ARTE      a arte sai do cartão
//  CORTA     texto do cartão cortado ou saindo do cartão
//  SELO      o marcador "em jogo"/"agora" cobre texto ou arte
//  VAZA      regra de fora da vitrine (sem citar gpick, gcard, gc-*, a cor do jogo ou a arte lg-*) pega elemento da vitrine
//  TOQUE     tocar no cartão não abre o jogo
//  NOME      classe da vitrine definida em mais de um bloco com valores diferentes
// Uso: node tests/vitrine.js   (TELAS=360x740,412x915 para escolher; quadros em tests/out/vit-*.png)
const fs = require('fs'), path = require('path');
const { ROOT, launch, phone, room, done } = require('./lib');
const TELAS = (process.env.TELAS || '360x740,360x800,375x667,390x844,412x915').split(',').map(s => s.split('x').map(Number));
const CSS = fs.readFileSync(path.join(ROOT, 'app.css'), 'utf8');
// o que é da vitrine; regra base do app que pode pegar tudo (reset, botão, toque) fica na lista BASE;
// "body.x *" (ex.: modo leve desliga animações) também é base
const OWN = /\.(gpick|gcard|gc-[\w-]+|g-(stop|fluxo|con|rabisco|senha)|lg-[\w-]+|cxi)\b/;
const BASE = new Set(['*', '*::before', '*::after', 'svg', 'button', '.press', 'button:disabled', 'b', 'i', 'em', 'small']);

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
        for (const t of ['sala', 'modos', 'rodada', 'placar']){
          await H.ev(`openSheet('room','${t}')`); await H.waitForTimeout(700);
          tops[t] = await H.ev(`Math.round(document.querySelector('#tabs').getBoundingClientRect().top)`);
        }
        const tv = Object.values(tops);
        if (Math.max(...tv) - Math.min(...tv) > 1) fail('ABAS', `${tag} ${fase} ${JSON.stringify(tops)}`);
        await H.ev(`openSheet('room','modos')`); await H.waitForTimeout(1300);
        await H.shot(`vit-${tag}-${fase}`);
        const m = await H.evaluate(() => window.__ev(`(() => {
          const R = e => e.getBoundingClientRect(), out = {cards: [], scroll: sheetBody.scrollHeight - sheetBody.clientHeight};
          for (const c of sheetBody.querySelectorAll('.gcard, .gc-free')){
            const rc = R(c), o = {k: c.className.match(/g-(\\w+)|gc-free/)[0], h: Math.round(rc.height), art: 0, cut: [], now: 0};
            const art = c.querySelector('.gc-art');
            if (art) for (const e of art.querySelectorAll('*')){ const r = R(e); if (!r.width) continue;
              const d = Math.max(rc.left - r.left, r.right - rc.right, rc.top - r.top, r.bottom - rc.bottom); if (d > o.art) o.art = Math.round(d); }
            for (const e of c.querySelectorAll('.gc-n, .gc-t, .gc-pt, .gc-fn, .gc-fd')){ const r = R(e);
              if (e.scrollWidth > e.clientWidth + 1 || r.right > rc.right - 2 || r.bottom > rc.bottom - 2 || r.top < rc.top + 2) o.cut.push(e.className); }
            // marcador do jogo atual: não pode cobrir texto nem arte
            const ov = (a, z) => Math.max(0, Math.min(a.right, z.right) - Math.max(a.left, z.left)) * Math.max(0, Math.min(a.bottom, z.bottom) - Math.max(a.top, z.top));
            for (const nw of c.querySelectorAll('.gc-now, .gc-on')){ const a = R(nw);
              for (const z of c.querySelectorAll('.gc-n, .gc-t, .gc-fn, .gc-fd, .gc-art *')) if (!nw.contains(z)) o.now += Math.round(ov(a, R(z))); }
            out.cards.push(o); }
          return out; })()`));
        const gh = m.cards.filter(c => c.k !== 'gc-free').map(c => c.h);
        console.log(tag, fase, 'abas', tv[0], 'rola', m.scroll, 'alturas', gh.join('/'), m.cards.find(c => c.k === 'gc-free') ? 'lousa ' + m.cards.find(c => c.k === 'gc-free').h : '');
        if (fase === 'sala' && m.scroll > 2) fail('ROLA', `${tag} sobra ${m.scroll}px`);
        // tocar num cartão abre o jogo (o clique procura gcard / gc-free)
        if (fase === 'sala'){ await H.click('.gcard.g-stop'); await H.waitForTimeout(400);
          if (await H.ev(`G ? G.mode : ''`) !== 'stop') fail('TOQUE', `${tag} tocar na Adedonha não abriu o jogo`); }
        if (Math.max(...gh) - Math.min(...gh) > 1) fail('ALTURA', `${tag} ${fase} ${gh.join('/')}`);
        for (const c of m.cards){
          if (c.art > 1) fail('ARTE', `${tag} ${fase} ${c.k} sai ${c.art}px`);
          if (c.cut.length) fail('CORTA', `${tag} ${fase} ${c.k} ${c.cut.join(',')}`);
          if (c.now) fail('SELO', `${tag} ${fase} ${c.k}`);
        }
      }
      // regras que pegam a vitrine sem citar a vitrine
      if (w === 390){
        const hits = await H.evaluate(css => {
          const els = [...document.querySelectorAll('.gpick, .gpick *')], hits = {};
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
