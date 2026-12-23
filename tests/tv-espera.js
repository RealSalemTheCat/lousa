// Segue o Fluxo e lousa livre: a mesa revela, e o Telão só mostra o resultado quando o anfitrião volta para o jogo, junto com o celular dele.
// Uso: node tests/tv-espera.js   (quadros tests/out/tve-*.png)
// PREVIA=1 deixa aberto o painel do Telão e confere a prévia do celular contra a TV (PREVIA: a prévia passou na frente ou não acompanhou).
// Falha com: ANTES (a TV mostrou resultado, quadro ou capa antes do celular), DEMORA (a TV ficou para trás), CONTAGEM (3, 2, 1 em outro ritmo),
// PRESA (a TV não andou), FALTAM e CONTA ("Cada um": o anfitrião mostrou sem o aviso de quem falta, ou a conta do botão errou), CAPA (com "Anfitrião vira", a TV mostrou os quadros antes dele), SETE (conferir sem revelar perdeu a galeria).
const { launch, phone, wait } = require('./lib');
(async () => {
  const b = await launch(), bad = [], no = (k, x) => bad.push(k + ' ' + x), errs = [];
  const caso = async (nome, {rvl = 'count', fx = 'own', livre = false, each = false, por = false} = {}) => {
    const H = await phone(b), T = await phone(b, {hash:'#telao', scheme:'', ctx:{viewport:{width:1280, height:720}, isMobile:false, hasTouch:false}});
    await H.ev(`(S.g.rvl = '${rvl}', S.g.rvlFx = '${fx}', S.g.autoAll = false, S.g.revMode = '${each ? 'each' : 'together'}', simStart(4), 1)`); await wait(2600);
    await H.ev(`(botThink = () => {}, NET.code = '4821', window.__q = [], NET.peers.set('pt', {open:true, st:'idle', card:null, close(){}, send(o){ window.__q.push(JSON.stringify(o)); }}), 1)`);
    await T.ev(`(TV.pair && (() => { const P = TV.pair; TV.pair = null; if (TVC.R) TVC.R.unsub('p/' + P.code); })(), NET.role = 'guest', NET.host = {open:true, send(){}}, NET.code = '4821', NET.rules = {rev:'together', rvl:'count'}, 1)`);
    await H.ev(`(hostMsg(NET.peers.get('pt'), {k:'hello', p:{id:'tvX', name:'Telão', tv:true}}), 1)`);
    let run = true; const pump = (async () => { while (run){ const q = await H.ev(`(() => { const q = window.__q; window.__q = []; const p = NET.peers.get('pt'); p.seen = Date.now(); p.open = true; return q; })()`); if (q.length) await T.ev(`(${JSON.stringify(q)}.forEach(x => { const m = JSON.parse(x); guestMsg(m); }), 1)`); await wait(20); } })();
    // hora em que cada coisa apareceu, marcada por cada tela
    const olho = p => p.evaluate(() => { window.__a = {}; const m = (k, s) => { if (!__a[k] && s) __a[k] = Date.now(); }; setInterval(() => {
      const w = !document.body.classList.contains('presenting') && document.querySelector('.flx-on'); m('agua', w); m('resultado', document.querySelector('.tvf-g')); m('galeria', document.querySelector('.tv-scw:not(.out) .tv-gal')); m('capa', document.querySelector('.tv-scw:not(.out) .tvw.anon'));
      m('mostra', document.body.classList.contains('presenting') && document.querySelector('.cover, #cover') !== null && !window.__ev('coverOn'));
      const cd = document.querySelector('#cd'), n = cd && !cd.hidden && cd.querySelector('span'); if (n) m('n' + n.textContent, 1); document.querySelectorAll('.tv-cd b').forEach(e => { if (+getComputedStyle(e).opacity > .5) m('n' + e.textContent, 1); }); }, 30); });
    await olho(H); await olho(T); let fr = null; if (process.env.PREVIA){ await H.ev('(openTvPair(), 1)'); await wait(2500); fr = H.frames().find(f => f.url().includes('telao-previa')); await olho(fr); } const a = p => p.evaluate(() => window.__a);
    // "Cada um": todos mostram, o anfitrião por último; a TV abre com ele e só segue quando ele fecha
    if (por){ await H.ev(`(startMode('fluxo'), 1)`); await wait(500); await H.ev(`(act({t:'start'}), 1)`); await wait(1200);
      await H.ev('(SIM.bots.forEach(b => b.t.splice(0).forEach(clearTimeout)), 1)');
      const pr = f => H.ev(`(SIM.bots.${f}.forEach(b => botSend(b, {k:'st', s:'show'})), P().text = 'Pizza', render(), 1)`), btn = () => H.ev(`$('#showBtn').textContent.replace(/\\s+/g, ' ').trim()`);
      await pr('slice(0, 2)'); await wait(700); await H.shot(`tve-${nome}-faltam`); if (!/Mostrar ?2\/4/.test(await btn())) no('CONTA', await btn());
      await H.click('#showBtn', {force:true}); await wait(900); await H.shot(`tve-${nome}-aviso`); let t = await a(T); if (await H.ev('presenting')) no('FALTAM', 'mostrou sem avisar');
      await wait(3600); await pr('slice(2)'); await wait(700); await T.shot(`tve-${nome}-sofalta`); if (!/4\/4/.test(await btn())) no('CONTA', await btn());
      await H.click('#showBtn', {force:true}); const t0 = Date.now(); await wait(1000); if (!await H.ev('presenting')) no('PRESA', nome + ' não mostrou'); await wait(9000); t = await a(T); await T.shot(`tve-${nome}-espera`);
      if (!t.galeria) no('PRESA', nome + ' sem galeria'); else console.log(nome, 'galeria na TV', t.galeria - t0, 'ms depois do toque'); if (t.agua || t.resultado) no('ANTES', nome);
      await H.ev('(exitPresent(), 1)'); await wait(2500); t = await a(T); const h = await a(H), d = t.agua - h.agua; console.log(nome, 'água na TV', d, 'ms do celular'); if (!t.agua || !h.agua) no('PRESA', nome); else if (d < -60) no('ANTES', `${nome} ${d} ms`); else if (d > 700) no('DEMORA', `${nome} ${d} ms`);
    }
    else {
    if (!livre){ await H.ev(`(startMode('fluxo'), 1)`); await wait(500); await H.ev(`(act({t:'start'}), 1)`); await wait(1500); }
    await H.ev(`(P().text = 'Pizza', render(), ${each ? 'collectAll()' : 'revealAll()'}, 1)`); await wait(1500);
    if (each){ await wait(9500); const h = await a(H), t = await a(T); if (!t.agua) no('PRESA', nome); else if (!t.galeria) no('SETE', nome); console.log(nome, 'água na TV', t.agua - h.agua, 'ms depois'); }
    else {
      if (rvl === 'host'){ await wait(2500); await T.shot(`tve-${nome}-capa`); if ((await a(T)).galeria) no('CAPA', nome); if (!(await a(T)).capa) no('PRESA', nome + ' sem capa'); await H.ev('(unveilAll(), 1)'); }
      await wait(livre ? 4000 : 10500);   // bem mais que os 7 s de antes
      let t = await a(T), h = await a(H); await T.shot(`tve-${nome}-espera`); if (!t.galeria) no('PRESA', nome + ' sem galeria'); if (t.agua || t.resultado) no('ANTES', nome + ' resultado');
      if (rvl === 'count') for (const n of [3, 2, 1]) if (Math.abs((t['n' + n] - h['n' + n])) > 350) no('CONTAGEM', `${nome} ${n}: ${t['n' + n] - h['n' + n]} ms`);
      if (h.mostra && t.galeria - h.mostra < -150) no('ANTES', `${nome} galeria ${t.galeria - h.mostra} ms`);
      console.log(nome, 'galeria na TV', t.galeria - h.mostra, 'ms do celular');
      if (!livre){ await H.ev('(exitPresent(), 1)'); await wait(2500); t = await a(T); h = await a(H); const d = t.agua - h.agua; await T.shot(`tve-${nome}-agua`); console.log(nome, 'água na TV', d, 'ms do celular');
        if (!t.agua) no('PRESA', nome); else if (d < -60) no('ANTES', `${nome} água ${d} ms`); else if (d > 700) no('DEMORA', `${nome} ${d} ms`); }
    }
    }
    if (fr){ const p = fr.isDetached() ? {} : await a(fr), t = await a(T); for (const k of ['galeria', 'capa', 'resultado']) if (t[k] && (!p[k] || Math.abs(p[k] - t[k]) > 500)) no('PREVIA', `${nome} ${k} ${p[k] ? p[k] - t[k] + ' ms' : 'não apareceu'}`); console.log(nome, 'prévia menos TV:', ['galeria', 'capa', 'resultado'].filter(k => t[k]).map(k => k + ' ' + (p[k] - t[k])).join(' · ')); await H.shot(`tve-${nome}-previa`); }
    run = false; await pump; errs.push(...H.errs, ...T.errs); await H.context().close(); await T.context().close();
  };
  const S = process.env.SO; if (S) { await caso(S, {each:true, por:S === 'cada'}); } else {
  await caso('contagem'); await caso('carta', {fx:'card'}); await caso('direto', {rvl:'now', fx:'card'}); await caso('anfitriao', {rvl:'host'}); await caso('livre', {rvl:'host', livre:true}); await caso('conferir', {each:true}); await caso('cada', {each:true, por:true});
  }
  console.log('com problema:', JSON.stringify(bad), 'errs', JSON.stringify(errs)); await b.close(); process.exit(bad.length || errs.length ? 1 : 0);
})();
