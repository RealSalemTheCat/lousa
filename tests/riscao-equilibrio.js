// Riscão: quanto quem desenha ganha perto de quem adivinha, em cada pontuação, da mesa de 3 à de 16. Usa a conta do app (tcPay, tcCut, TC_GP, TC_LV);
// a chance de acertar cada nível é estimativa (P). Falha se desenhar vale mais que a metade dos pontos da partida em mesa de 6 ou mais,
// ou se a pontuação Leve paga menos que a Clássica. Uso: node tests/riscao-equilibrio.js
const { launch, hostTv } = require('./lib'); let bad = 0;
(async () => {
  const b = await launch(), { H } = await hostTv(b, { n: 4, w: 1280, h: 720 }); await H.ev(`(startMode('traco'), 1)`);
  const r = await H.ev(`(() => { const P1 = [.88, .72, .5, .33], W = ['bola7', 'cavalos', 'cachorros', 'pedra no sapato'], lg = p => Math.log(p / (1 - p)), sg = x => 1 / (1 + Math.exp(-x)), nr = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.283 * Math.random()), out = [];
    for (const n of [3, 4, 6, 8, 12, 16]) for (const pt of ['clas', 'leve', 'festa']){ G.cfg.pt = pt; const L = []; for (let lv = 0; lv < 4; lv++){ let best = [-1]; const t = {lv, bp:0, w: W[lv]}, f = tcFull1(t), mx = tcHintMax(t); for (let h = 0; h <= mx; h++){ t.hint = h; const c = tcCut(t); let D = 0, g = 0; for (let k = 0; k < 6000; k++){ const q = nr() * 1.1; let H1 = 0; for (let i = 1; i < n; i++) if (Math.random() < sg(lg(P1[lv]) * 1.35 + q + nr() * .6 + h * .35)) H1++; for (let i = 0; i < H1; i++) g += TC_GP[i] || 3; if (H1) D += Math.max(1, tcPay(f, H1, n - 1) - c) + (H1 === n - 1 ? 5 : 0); } if (D > best[0]) best = [D, g]; } L.push([best[0] / 6000, 100 * best[0] / (best[0] + best[1])]); } out.push([n, pt, L]); } G.cfg.pt = 'clas'; return out; })()`);
  console.log('pontos por desenho e parte da partida que vem de desenhar: fácil | média | difícil | Virada'); let cl;
  for (const [n, pt, L] of r){ if (pt === 'clas') cl = L; const av = L.slice(0, 3), x = n >= 6 && av.some(q => q[1] > 50) || pt !== 'clas' && av.some((q, i) => q[0] < cl[i][0]); if (x) bad++; console.log(x ? 'FALHA' : '  ok ', String(n).padStart(2), pt.padEnd(6), L.map(q => `${q[0].toFixed(1).padStart(5)} ${q[1].toFixed(0).padStart(3)}%`).join(' | ')); }
  await b.close(); process.exit(bad ? 1 : 0);
})();
