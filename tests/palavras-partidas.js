// Palavra partida: percorre as telas de telas.js e acusa palavra que quebra no meio ("Banan/a") em vez de diminuir ou ir para a linha de baixo.
// Uso: node tests/palavras-partidas.js [base stop fluxo con rabisco senha impostor cara traco]   (CEL=360x740, padrão 320x640 e 360x740; TELAO=1 confere o Telão)
// Falha com PARTIDA: palavra, classe do texto e as telas. Só vale palavra com até MAX letras (padrão 14): uma sem espaços pode não caber em lugar nenhum.
const { launch } = require('./lib');
const { ROTEIRO, abrir } = require('./telas');
const MAX = +process.env.MAX || 14, MODOS = process.argv.slice(2).length ? process.argv.slice(2) : ['base', 'stop', 'fluxo', 'con', 'rabisco', 'senha', 'impostor', 'cara', 'traco'];
const TAM = (process.env.CEL ? [process.env.CEL] : ['320x640', '360x740']).map(x => x.split('x').map(Number));
const MEDE = `(() => { const R = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let t; (t = w.nextNode());){ const p = t.parentElement; if (!p || !t.data.trim() || /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.tagName) || p.isContentEditable || p.closest('#board,canvas,.mini')) continue;
    if (!p.checkVisibility || !p.checkVisibility()) continue;
    for (const m of t.data.matchAll(/[\\p{L}\\p{N}]{2,}/gu)){ if (m[0].length > ${MAX}) continue; const g = document.createRange(); g.setStart(t, m.index); g.setEnd(t, m.index + m[0].length);
      // palavra inteira numa linha = um retângulo só, mesmo inclinada; partida = um por linha (reticências também dão dois, na mesma altura)
      const L = [...g.getClientRects()].filter(r => r.width > 1); if (L.some(r => Math.abs(r.top - L[0].top) > L[0].height * .5)) R.push(m[0] + ' em .' + (String(p.className).trim() || p.parentElement.className).split(/\\s+/)[0]); } }
  return R; })()`;
(async () => {
  const b = await launch(), achou = new Map(), errs = [], fila = MODOS.flatMap(m => TAM.map(t => [m, t]));
  const um = async () => { for (let j; (j = fila.shift());){ const [m, [w, h]] = j, S = await abrir(b, { w, h, tv: process.env.TELAO ? { w: 1845, h: 955 } : null });
    S.cb = async (q, nome, p) => { for (const x of await p.evaluate(MEDE)){ const k = x + ' (' + (q === 'tv' ? 'tv' : w) + ')'; achou.set(k, (achou.get(k) || new Set()).add(nome)); } };
    try{ await ROTEIRO[m](S); }catch(e){ errs.push(`${m} ${w}: ${e.message.split('\n')[0]}`); } errs.push(...new Set(S.errs)); await S.close(); console.log(m, w, 'ok'); } };
  await Promise.all([um(), um(), um(), um()]); await b.close();
  for (const [k, t] of achou) console.log('PARTIDA', k, ' ← ', [...t].slice(0, 4).join(', '));
  console.log(achou.size ? 'bad ["' + achou.size + ' partidas"]' : 'palavras ok', '\nerrs', errs); process.exit(achou.size || errs.length ? 1 : 0);
})();
