// Camadas: um efeito que voa ou salta (moeda, "+5", aviso de tempo, peixe, selo) não pode passar POR TRÁS de barra, texto, avatar ou cartão.
// Abre as cenas do laboratório, com um Telão na sala, e a cada quadro pergunta ao navegador quem está na frente do efeito (elementsFromPoint).
// Uso: node tests/camadas.js [stop|fluxo|con|rabisco|impostor|cara|all]   (N=6 mesa, CEL=360x640, CENA=adok,match, TUDO=1 mostra também os liberados)
// Falha com ATRAS: efeito ← o que o cobre (cena, aparelho, em quantos quadros; até 4 é só passagem).
// O Super Senha tem teste próprio.
const { launch, phone, wait, URL } = require('./lib');
const WHICH = process.argv[2] || 'all', N = +process.env.N || 6;
// efeitos soltos: só os que se movem por cima do jogo (brilho, anel, poeira e confete de fundo ficam atrás de propósito)
const FX = '.adx-pip,.adx-coin,.adx-loss,.adx-bit,.adx-sg,.adx-fly,.vtc-coin,.vtc-cap,.vtc-st,.cxcoin,.cxpip,.cxslap,.cxstamp,.cxfan-p,.flx-pip,.flx-fish,.flx-chip,.rstamp,.rsstamp,.tvrs-stamp,.tv-rxn,.pg-gh,.im-vf,.im-ve,.im-bl,.tc-fl,.tc-ht';
// cobertura de propósito: [efeito, quem cobre, motivo]
const OK = [['.adx-loss', '.adx-shard'], ['.adx-sg', '.adx-dvw'], ['.adx-sg', '.vtc-ans'], ['.adx-sg', '.vtc-same'], ['.im-', '.im-dk'], ['.tc-fl', '.tc-wvs'], ['.tc-fl', '.tc-hc']];   // a passagem do Riscão cobre a tela inteira; a tinta do acerto é um canvas transparente que passa por cima da lista; estilhaço do próprio número; a barra da divisão passa por trás dos textos
const MEDE = `(() => { if (window.__cm) return 1; const st = document.createElement('style'); st.textContent = '*{pointer-events:auto!important}'; document.head.appendChild(st); const R = window.__cm = {on:false, m:{}, v:{}};
  const op = e => { let o = 1; for (; e && e !== document.body; e = e.parentElement) o *= +getComputedStyle(e).opacity; return o; };
  const nm = e => (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\\s+/).filter(c => !/^(press|on|live)$/.test(c)).slice(0, 2).join('.') : e.closest('[class]') ? '.' + String(e.closest('[class]').getAttribute('class')).split(' ')[0] + ' ' + e.tagName.toLowerCase() : e.tagName.toLowerCase());
  const pinta = (e, x, y) => { const c = getComputedStyle(e); if (e.tagName === 'CANVAS' || e.tagName === 'IMG' || e.ownerSVGElement) return true; const a = /rgba?\\([^)]*?,\\s*([\\d.]+)\\)$/.exec(c.backgroundColor), al = c.backgroundColor.startsWith('rgba') ? +a[1] : /\\//.test(c.backgroundColor) ? parseFloat(c.backgroundColor.split('/')[1]) : 1; if (al > .3) return true;
    for (const t of e.childNodes) if (t.nodeType === 3 && t.data.trim()){ const g = document.createRange(); g.selectNodeContents(t); for (const r of g.getClientRects()) if (x >= r.left && x <= r.right && y >= r.top + r.height * .2 && y <= r.bottom - r.height * .2) return true; } return false; };
  // leque do Conexões abrindo ou fechando: as cartas viram um monte e a da frente cobre o selo da de trás, de propósito (com o leque aberto continua valendo)
  const monte = (f, e) => { const a = f.closest('.cxfan'), b = e.closest('.cxfan'); if (!a || !b || a === b) return false; const p = a.getBoundingClientRect(), q = b.getBoundingClientRect(), d = Math.abs(p.left + p.width / 2 - q.left - q.width / 2) / Math.max(p.width, q.width); (R.d || (R.d = [])).push(+d.toFixed(2)); return d < .6; };
  const fx = ${JSON.stringify(FX)}, passo = () => { requestAnimationFrame(passo); if (!R.on || document.getElementById('labCv')) return;
    const seen = new Set(); document.querySelectorAll(fx).forEach(f => { const b = f.getBoundingClientRect(); if (b.width < 3 || b.height < 3 || op(f) < .35) return; const n = nm(f); R.v[n] = (R.v[n] || 0) + 1;
      for (const [px, py] of [[.5, .5], [.25, .3], [.75, .3], [.25, .7], [.75, .7]]){ const x = b.left + b.width * px, y = b.top + b.height * py; if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue;
        const L = document.elementsFromPoint(x, y), i = L.findIndex(e => e === f || f.contains(e)); if (i <= 0) continue;
        for (const e of L.slice(0, i)){ if (e.closest(fx) || e.closest('#labBar,.lb-cv,.cxcf,.stp-fx,.tv-dock')) continue; if (op(e) < .35 || !pinta(e, x, y)) continue; if (monte(f, e)) break; const k = n + ' ← ' + nm(e); if (!seen.has(k)){ seen.add(k); R.m[k] = (R.m[k] || 0) + 1; } break; } } }); };
  passo(); return 1; })()`;
(async () => {
  const b = await launch(), H = await phone(b, {scheme: process.env.SCH || 'dark'}), achou = new Map(), vistos = {cel:{}, tv:{}};
  await H.ev(`(S.g.dev = true, S.g.lab = {fx:'enc', p:${N}, n:${Math.min(3, N)}, ds:'card'}, save(), 1)`);
  const T = await (await b.newContext({viewport:{width:1920, height:1080}})).newPage(); T.on('pageerror', e => H.errs.push('TV ' + e.message)); T.ev = x => T.evaluate(x => window.__ev(x), x);
  await T.goto(URL + '#telao'); await wait(1200); await H.ev(`(simStart(0), 1)`); await wait(500);
  await H.ev(`(window.__q = [], NET.peers.set('tvp', {open:true, st:'idle', card:null, close(){}, send(o){ window.__q.push(JSON.stringify(o)); }}), hostMsg(NET.peers.get('tvp'), {k:'hello', p:{id:'tvX', name:'Telão', tv:true}}), 1)`);
  await T.ev(`(TV.pair && (() => { const P = TV.pair; TV.pair = null; if (TVC.R) TVC.R.unsub('p/' + P.code); })(), NET.role = 'guest', NET.host = {open:true, send(){}}, NET.code = '4821', NET.rules = {rev:'together', rvl:'count'}, 1)`);
  let pump = 1; (async () => { while (pump){ try{ const q = await H.ev(`(() => { const q = window.__q; window.__q = []; const t = NET.peers.get('tvp'); if (t){ t.seen = Date.now(); t.open = true; } return q; })()`); if (q.length) await T.ev(`(${JSON.stringify(q)}.forEach(m => guestMsg(JSON.parse(m))), 1)`); }catch(_){} await wait(60); } })();
  await H.evaluate(MEDE); await T.evaluate(MEDE);
  const SC = await H.ev('LAB_SC'), only = process.env.CENA && process.env.CENA.split(',');
  for (const m of Object.keys(SC)){ if (m === 'senha' || WHICH !== 'all' && WHICH !== m) continue;
    for (const [s] of SC[m]){ if (only && !only.includes(s)) continue;
      for (const fx of s === 'match' ? ['enc', 'fan'] : ['']){ if (fx) await H.ev(`(S.g.lab.fx = '${fx}', 1)`);
        for (const p of [H, T]) await p.evaluate(`(window.__cm.m = {}, window.__cm.v = {}, window.__cm.on = true)`);
        await H.ev(`(labRun('${s}'), 1)`); for (let i = 0; i < 300 && await H.ev('labBusy'); i++) await wait(50); await wait(/sum|end/.test(s) ? 6500 : 5000);
        for (const [p, q] of [[H, 'cel'], [T, 'tv']]){ const r = await p.evaluate(`(window.__cm.on = false, {m: window.__cm.m, v: window.__cm.v})`); for (const k in r.v) vistos[q][k] = (vistos[q][k] || 0) + r.v[k];
          for (const k in r.m) if (r.m[k] > 4){ const e = achou.get(q + ' ' + k) || []; e.push(`${s}${fx ? '-' + fx : ''}×${r.m[k]}`); achou.set(q + ' ' + k, e); } } } } }
  pump = 0; const livre = k => OK.some(([a, c]) => k.includes(a) && k.split(' ← ')[1].includes(c)), bad = [];
  console.log('efeitos vistos', JSON.stringify(vistos));
  for (const [k, e] of achou){ if (!livre(k)) bad.push(k); if (!livre(k) || process.env.TUDO) console.log((livre(k) ? 'liberado ' : 'ATRAS ') + k + '   ' + e.join(' ')); }
  console.log(bad.length ? 'bad ' + JSON.stringify(bad) : 'camadas ok', '\nerrs', H.errs); await b.close(); process.exit(bad.length || H.errs.length ? 1 : 0);
})();
