/* mockup da tela dos pontos do Riscão: entra no fim do app.js, no mesmo escopo, e troca só a primeira parte do fim da vez.
   RX.k: 'res' = Respingo (uma bola de tinta no meio) ou 'mar' = Maré (a tinta sobe pela tela). O placar continua o do app */
const RX = {k:'res'}, RXC = {ink:'#17130c'};
function rxPlan(t){
  const bk = Object.fromEntries(t.bk || []), m = tcLv(t)[1], n = t.hits.length, V = Math.max(0, (bk.lv || 0) + (bk.miss || 0)), b = Math.round(V / m), st = Math.min(430, 2100 / Math.max(1, n)), p = {n, hit:[], S:[], end:0};
  if (!n){ p.end = 500; return p; }
  let v = 0, T = 560; for (let i = 0; i < n; i++){ const to = Math.round(b * (i + 1) / n); p.hit.push({at: T + i * st, land: T + i * st + 330, v: to}); v = to; }
  T += (n - 1) * st + 330 + 520; const l = t.lv === 3 ? 'Carta Virada' : tcLv(t)[0];
  if (m > 1){ { const q = t.lv === 3 ? Math.round(V / 3) : V - b; p.pt = t.lv === 3 ? [V - q * 2, q, q] : [b, q]; } p.S.push({k:'x', at: T, hit: T + 1250, x:'×' + String(m).replace('.', ','), l, v: V}); v = V; T += 1250 + 1050; } else v = V;
  if (bk.tw){ v += bk.tw; p.S.push({k:'tw', at: T, hit: T + 420, x:'+' + bk.tw, l:'Desafio', v}); T += 1150; }
  if (bk.hint){ v += bk.hint; p.S.push({k:'hint', at: T, hit: T + 380, x: tcSg(bk.hint), l: tcHnL(t), v}); T += 1100; }
  if (bk.full){ v += bk.full; p.S.push({k:'full', at: T, hit: T + 620, x:'+' + bk.full, l:'Todos acertaram', v}); T += 1500; }
  p.tot = v; p.end = T + 60; return p;
}
tcCaT = t => { const p = rxPlan(t); return {h: p.hit.map(h => h.land), c: 0, a: p.S.map(s => s.hit), end: p.end}; };
tcCaH = () => 300;
tcPtHTML = function(t){
  const p = rxPlan(t), n = t.hits.length, tot = t.g[t.d] || 0;
  if (!n) return `<div class="tc-scx tq tq-0" data-k="pt" data-list><div class="tc-cad" data-k="d" data-pk="${esc(t.d)}">${tcScAv(t.d)}<span class="tc-can">${tcScN(t.d)}</span><strong class="tc-cat">0</strong></div><p class="tc-scm" data-k="m">Ninguém acertou, então ninguém ganhou pontos.</p></div>`;
  return `<div class="tc-scx tq tq-${RX.k} ${n > 7 ? 'tq-m' : ''}" data-k="pt" data-list style="--c:${tvAcc(t.d)}"><canvas class="tq-c" data-k="cv" data-keep></canvas>
    ${t.hits.map((h, i) => `<div class="tc-cah tq-p" data-k="h${esc(h.id)}" data-pk="${esc(h.id)}" data-i="${i}">${tcScAv(h.id)}${tcScN(h.id)}<strong class="tc-cav">+${t.g[h.id] || 0}</strong></div>`).join('')}
    <div class="tc-cad tq-d" data-k="d" data-pk="${esc(t.d)}">${tcScAv(t.d)}<span class="tq-dn">${tcScN(t.d)}</span><strong class="tc-cat tq-t">${tot ? '+' + tot : '0'}</strong></div>
    <p class="tq-r" data-k="r"><span class="tq-i">${n} de ${t.N} acertaram</span>${p.S.map(s => `<span class="tq-i tq-k-${s.k}"><b class="tq-x">${s.x}</b> ${s.l}</span>`).join('')}</p></div>`;
};
class Rx {
  constructor(x, t){
    this.x = x; this.t = t; this.p = rxPlan(t); this.c = x.querySelector('.tq-c'); this.g = this.c.getContext('2d'); this.k = RX.k; this.P = []; this.D = []; this.F = []; this.B = []; this.G = []; this.st = []; this.spl = [];
    this.H = [...x.querySelectorAll('.tq-p')]; this.d = x.querySelector('.tq-d'); this.I = [...x.querySelectorAll('.tq-i')]; this.col = tvAcc(t.d); this.lc = tcLv(t)[2]; this.v = 0; this.nv = 0; this.ns = 0; this.nvs = 0; this.sh = 0; this.ms = 0; this.R = 0; this.Rv = 0; this.dim = 0; this.seed = 7;
    this.N = this.k === 'res' ? 84 : 90; this.a = new Float32Array(this.N); this.b = new Float32Array(this.N); this.size(); this.L = this.k === 'mar' ? -30 : 0; this.Lv = 0; this.kk = 0; this.O = new Set();
  }
  rnd(){ this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  size(){
    const W = this.W = this.x.offsetWidth, H = this.H0 = this.x.offsetHeight, px = this.px = 34, pt = this.pt = 170, pb = this.pb = this.k === 'mar' ? 40 : 70; this.cw = W + px * 2; this.ch = H + pt + pb; const q = Math.min(2.5, devicePixelRatio || 1); this.q = q;
    this.c.width = this.cw * q; this.c.height = this.ch * q; Object.assign(this.c.style, {left: -px + 'px', top: -pt + 'px', width: this.cw + 'px', height: this.ch + 'px'}); const n = this.H.length;
    if (this.k === 'res'){ const rh = Math.max(20, this.x.querySelector('.tq-r').offsetHeight), up = rh - 20; this.d.style.bottom = rh + 10 + 'px'; this.cx = W / 2; this.cy = (H - up) * .53; this.RM = Math.min(80, (H - up) * .25); const m = n > 7, a0 = m ? -200 : n > 4 ? -176 : -90 - (n - 1) * 27, a1 = m ? 20 : n > 4 ? -4 : -90 + (n - 1) * 27, rx = Math.min(W * .43, 176), ry = this.cy - (m ? 20 : 24);
      this.pos = this.H.map((e, i) => { const a = (n === 1 ? -90 : a0 + (a1 - a0) * i / (n - 1)) * Math.PI / 180; return [this.cx + Math.cos(a) * rx, this.cy + Math.sin(a) * ry]; }); }
    else { this.rh = this.x.querySelector('.tq-r').offsetHeight; const two = n > 7, k = two ? Math.ceil(n / 2) : n; this.cx = W / 2; this.RM = H - 104; this.pos = this.H.map((e, i) => { const r = i >= k ? 1 : 0, c = r ? n - k : k, j = r ? i - k : i; return [W * (j + .5) / Math.max(c, 3) + (c < 3 ? W * (3 - c) / 6 : 0), 22 + r * 44]; }); }
    this.H.forEach((e, i) => { e.style.left = this.pos[i][0] + 'px'; e.style.top = this.pos[i][1] + 'px'; });
  }
  tR(v){ return this.k === 'res' ? 30 + (this.RM - 30) * Math.min(1, Math.sqrt(v / 26)) : this.rh + 48 + (this.RM - this.rh - 48) * Math.min(1, Math.pow(v / 26, .75)); }
  ang(i){ const [x, y] = this.pos[i]; return Math.atan2(y - this.cy, x - this.cx); }
  surf(x){ const i = Math.max(0, Math.min(this.N - 1.001, (x + this.px) / this.cw * (this.N - 1))), j = i | 0, z = this.a[j] + (this.a[j + 1] - this.a[j]) * (i - j); return this.H0 + 4 - this.L - z - Math.sin(x / 47 + this.ms / 520) * 3.2 - Math.sin(x / 23 - this.ms / 390) * 1.4; }
  hitAt(o, f, w){ const N = this.N; if (this.k === 'res'){ const c = ((o + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * N; for (let i = -w; i <= w; i++) this.b[((Math.round(c) + i) % N + N) % N] += f * (1 + Math.cos(Math.PI * i / w)) / 2; } else { const c = Math.round((o + this.px) / this.cw * (N - 1)); for (let i = -w; i <= w; i++) if (c + i >= 0 && c + i < N) this.b[c + i] += f * (1 + Math.cos(Math.PI * i / w)) / 2; } }
  put(n, x, y, col, o = {}){ for (let i = 0; i < n; i++){ const a = o.a === undefined ? this.rnd() * 6.28 : o.a + (this.rnd() - .5) * (o.w || 1), s = (o.s || 260) * (.35 + this.rnd() * .9); this.P.push({x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: (o.r || 5) * (.4 + this.rnd() * .9), c: Array.isArray(col) ? col[i % col.length] : col, l: 0, m: o.m || .75, g: o.g === undefined ? 900 : o.g, st: this.rnd() < (o.st || 0)}); } }
  number(v, k){ this.v0 = this.nv; this.v = v; this.vt = this.ms; this.nvs += k; }
  drop(i, d = 330, r = 10, big){ const [x, y] = this.pos[i], c = tvAcc(this.t.hits[i].id); let q; if (this.k === 'res'){ const a = this.ang(i) + (big ? (this.rnd() - .5) * .9 : 0); q = {a, tx: () => [this.cx + Math.cos(a) * this.R * .9, this.cy + Math.sin(a) * this.R * .9]}; } else { const xx = big ? x + (this.rnd() - .5) * 60 : x + (this.cx - x) * .35; q = {a: xx, tx: () => [xx, this.surf(xx)]}; } this.D.push(Object.assign(q, {x, y, c, t: this.ms, d, r, big, tr: []})); }
  bump(i, k = 1){ const e = this.H[i] && this.H[i].firstElementChild; if (e && this.live && !calm()) e.animate([{transform:'none'}, {transform:`translateY(${5 * k}px) scale(${1 + .14 * k},${1 - .16 * k})`, offset:.3}, {transform:`translateY(${-9 * k}px) scale(${1 - .08 * k},${1 + .12 * k})`, offset:.55}, {transform:'none'}], {duration:430, easing:'ease-out'}); }
  land(D){
    const [x, y] = D.tx(); if (this.k === 'res'){ this.hitAt(D.a, -430 * D.r / 10, 9); this.put(D.big ? 4 : 10, x, y, D.c, {a: D.a, w: 2.2, s: 300, r: 5, st:.5}); this.st.push({a: D.a, c: D.c, t: this.ms, k: D.big ? .5 : 1}); }
    else { this.hitAt(D.a, -560 * D.r / 10, 6); this.put(D.big ? 4 : 11, x, y, D.c, {a: -1.57, w: 1.5, s: 380, r: 5}); this.st.push({x: D.a, c: D.c, t: this.ms, k: D.big ? .6 : 1}); }
  }
  /* o que acontece em cada hora: f(antes, agora) */
  at(u0, u1){
    const on = z => u0 < z && u1 >= z, p = this.p, s = (k, i) => this.live && tcSnd(k, i);
    p.hit.forEach((h, i) => { if (on(h.at - 130)) this.bump(i); if (on(h.at)){ this.drop(i); this.O.add(this.H[i]); } if (on(h.land)){ this.number(h.v, 5); s('ponto', i); if (!i) this.born = 1; } });
    p.S.forEach((e, j) => {
      const el = this.I[j + 1];
      if (e.k === 'x'){ if (on(e.at)){ this.X = {t: this.ms, x: e.x}; this.dimT = 1; s('rxsobe', this.t.lv); } if (on(e.hit - 160)) this.X.go = this.ms;
        if (on(e.hit + 430)) this.dimT = 0; if (on(e.hit)){ this.X = null; this.number(e.v, 15); this.lv = this.ms; this.sh = 5 + this.t.lv * 4; s('rxbate', this.t.lv);
          if (this.k === 'res'){ for (let i = 0; i < this.N; i++) this.b[i] += 260 + 420 * Math.pow(Math.abs(Math.sin(i / this.N * Math.PI * (3 + this.t.lv * 2))), 3); this.put(14 + this.t.lv * 8, this.cx, this.cy, [this.lc, this.col], {s: 560 + this.t.lv * 110, r: 7, m: .95, st: .6}); } else { this.hitAt(this.cx, -2300 - this.t.lv * 450, 9); this.put(34 + this.t.lv * 16, this.cx, this.surf(this.cx), [this.col, this.lc, this.col], {a: -1.57, w: 1.35, s: 760, r: 8, m: 1.2}); }
          this.G.push({t: this.ms, c: this.lc, k: 1}); this.bg = {t: this.ms, c: this.lc}; el && this.O.add(el); } }
      else if (e.k === 'tw'){ if (on(e.at)){ this.X = {t: this.ms, x: e.x, sm: 1, go: this.ms + 230}; s('rxsobe', 0); } if (on(e.hit)){ this.X = null; this.number(e.v, 9); this.sh = 4; s('rxbate', 0); this.all(300); this.put(20, this.cx, this.my(), ['#b39bff', this.col], {s: 420, r: 6, st:.4}); el && this.O.add(el); } }
      else if (e.k === 'hint'){ if (on(e.at)){ if (this.k === 'res') this.hitAt(1.05, 520, 7); else this.hitAt(this.cx + 74, -500, 8); } if (on(e.hit)){ this.number(e.v, -6); s('tira'); this.dr = {t: this.ms, x: e.x}; el && this.O.add(el); } }
      else if (e.k === 'full'){ const n = this.H.length; for (let i = 0; i < n; i++) for (let w = 0; w < (n > 7 ? 2 : 3); w++) if (on(e.at + 60 + w * 95 + i * Math.min(24, 160 / n))){ if (!w) this.bump(i, 1.5); this.drop(i, 340, 8, 1); s('pinga', i + w * 3); }
        if (on(e.hit)){ this.number(e.v, 13); this.sh = 6; s('todos'); this.all(360); const C = this.t.hits.map(h => tvAcc(h.id)); this.put(56, this.cx, this.my(), C, {s: 640, r: 6, m: 1.25, st:.4}); this.G.push({t: this.ms, c: C[0], k: 1}, {t: this.ms + 90, c: C[1 % C.length], k: .8}); el && this.O.add(el); } }
    });
    if (on(120)) this.O.add(this.I[0]);
    if (on(p.end)){ this.number(p.tot, 8); this.all(150); s('pousa'); this.d.classList.add('ok'); }
  }
  all(f){ if (this.k === 'res') for (let i = 0; i < this.N; i++) this.b[i] += f * (.7 + .5 * Math.sin(i * .6)); else { this.hitAt(this.W * .2, f * 1.6, 9); this.hitAt(this.W * .8, f * 1.6, 9); } }
  my(){ return this.k === 'res' ? this.cy : this.surf(this.cx); }
  step(dt){
    const N = this.N, a = this.a, b = this.b, wr = this.k === 'res', K = wr ? 95 : 26, C = wr ? 760 : 1500, D = wr ? 5.2 : 2.6; this.ms += dt * 1000;
    for (let i = 0; i < N; i++){ const l = a[wr ? (i + N - 1) % N : Math.max(0, i - 1)], r = a[wr ? (i + 1) % N : Math.min(N - 1, i + 1)]; b[i] += (-K * a[i] + C * (l + r - 2 * a[i]) - D * b[i]) * dt; } let s = 0; for (let i = 0; i < N; i++){ a[i] += b[i] * dt; s += a[i]; } if (!wr){ s /= N; const lo = 58 - this.L; for (let i = 0; i < N; i++){ a[i] -= s * .05; if (a[i] < lo){ a[i] = lo; if (b[i] < 0) b[i] *= -.25; } a[i] = Math.min(a[i], 120); } const y = this.H0 - Math.max(this.L, 66) - (a[N >> 1] + a[(N >> 1) - 6] + a[(N >> 1) + 6]) / 3 * .5 + 42; this.yy = this.yy === undefined ? y : this.yy + (y - this.yy) * Math.min(1, dt * 11); } else for (let i = 0; i < N; i++) a[i] = Math.max(-this.R * .55, Math.min(this.R * .75, a[i]));
    const tg = this.born ? this.tR(this.v) * (this.dimT && this.X ? (wr ? .84 : .93) : 1) : wr ? 0 : 26, k = this.dimT ? 90 : 210; if (wr){ this.Rv += ((tg - this.R) * k - this.Rv * 15) * dt; this.R = Math.max(0, this.R + this.Rv * dt); } else { this.Lv += ((tg - this.L) * k * .45 - this.Lv * 10) * dt; this.L += this.Lv * dt; }
    this.nvs += (-this.ns * 260 - this.nvs * 15) * dt; this.ns += this.nvs * dt; this.sh *= Math.exp(-dt * 8); this.dim += ((this.dimT ? 1 : 0) - this.dim) * Math.min(1, dt * 9);
    if (this.vt !== undefined){ const q = Math.min(1, (this.ms - this.vt) / 300); this.nv = this.v0 + (this.v - this.v0) * (1 - (1 - q) * (1 - q)); }
    this.D = this.D.filter(d => { if (this.ms - d.t < d.d) return true; this.land(d); return false; });
    this.P = this.P.filter(p => { p.l += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.st && p.l > .16 + p.r * .012){ if (this.spl.length < 70 && this.k === 'res' && this.free(p.x, p.y)) this.spl.push({x: p.x, y: p.y, r: p.r * (1 + this.rnd() * .7), c: p.c, a: Math.atan2(p.vy, p.vx), t: this.ms}); return false; } return p.l < p.m; });
  }
  free(x, y){ return y > 0 && y < this.H0 - 78 && this.pos.every(([a, b]) => Math.hypot(a - x, b + 12 - y) > 38); }
  txt(s, x, y, z, fill, rot = 0, al = 1){ const g = this.g; g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha = al; g.font = `800 ${z.toFixed(1)}px 'Bricolage Grotesque',system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.lineWidth = Math.max(4, z * .17); g.strokeStyle = RXC.ink; const m = z * .35; g.strokeText(s, 0, m); g.fillStyle = fill; g.fillText(s, 0, m); g.restore(); }
  ring(){ const g = this.g, N = this.N, pt = i => { i = (i + N) % N; const a = i / N * Math.PI * 2, r = Math.max(0, this.R * (1 + .025 * Math.sin(a * 3 + this.ms / 430) + .018 * Math.sin(a * 5 - this.ms / 310)) + this.a[i] * Math.min(1, this.R / 40)); return [this.cx + Math.cos(a) * r, this.cy + Math.sin(a) * r]; }; g.beginPath(); for (let i = 0; i <= N; i++){ const p = pt(i), q = pt(i + 1), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; i ? g.quadraticCurveTo(p[0], p[1], m[0], m[1]) : g.moveTo(m[0], m[1]); } g.closePath(); }
  draw(){
    const g = this.g, q = this.q, ms = this.ms, res = this.k === 'res', C = (x, y, r) => { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, 6.2832); g.fill(); }; g.setTransform(q, 0, 0, q, this.px * q, this.pt * q); g.clearRect(-this.px, -this.pt, this.cw, this.ch);
    if (this.live){ this.x.classList.add('go'); this.O.forEach(e => e.classList.add('on')); }
    const sx = Math.sin(ms / 17) * this.sh, sy = Math.cos(ms / 13) * this.sh; this.x.style.transform = this.sh > .3 ? `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px)` : ''; { const z = this.bg ? (ms - this.bg.t) / 1000 : 1; this.x.style.setProperty('--ds', z < .5 ? 0 : 1); } this.x.style.setProperty('--dm', (1 - this.dim).toFixed(2));
    // tinta que grudou em volta
    this.spl = this.spl.filter(p => ms - p.t < 1300); this.spl.forEach(p => { const u = (ms - p.t) / 1000, k = Math.min(1, u / .09) * (u > .9 ? Math.max(0, 1 - (u - .9) / .4) : 1); g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.scale(1.25 * k, .85 * k); g.fillStyle = p.c; C(0, 0, p.r); g.restore(); });
    // anel do impacto
    this.G = this.G.filter(r => { const u = (ms - r.t) / 520; if (u >= 1) return false; if (u < 0) return true; const e = 1 - Math.pow(1 - u, 3); g.strokeStyle = r.c; g.globalAlpha = 1 - u; g.lineWidth = 16 * (1 - u) + 1; g.beginPath(); if (res) g.arc(this.cx, this.cy, this.R + e * 120 * r.k, 0, 6.2832); else g.ellipse(this.cx, this.my(), 30 + e * 210 * r.k, 8 + e * 34, 0, 0, 6.2832); g.stroke(); g.globalAlpha = 1; return true; });
    const L = this.t.lv; if (this.bg) this.star();
    const paint = () => { g.fillStyle = this.col; g.fill(); g.save(); g.clip();
      this.st.forEach((s, i) => { const u = (ms - s.t) / 1000, gr = 1 - Math.exp(-u * 5), z = res ? this.R : 70; g.fillStyle = s.c; if (res){ const a0 = s.a + u * .22; for (let m = 11; m >= 0; m--){ const q = m / 11, a = a0 - q * 1.5 * gr, d = this.R * (.86 - q * .5 * gr), rr = z * (.34 - q * .25) * (.6 + .4 * gr) * s.k; C(this.cx + Math.cos(a) * d, this.cy + Math.sin(a) * d, rr); } }
        else { const w = (26 + 82 * gr) * Math.sqrt(s.k), xc = s.x + Math.sin(u * .5 + i * 2) * 14, th = (8 + 5 * gr) * s.k, y = x => this.surf(x) + 14 + gr * (12 + (i % 3) * 15) + Math.sin(x / 26 + i * 2 + ms / 700) * 5; g.beginPath(); for (let m = 0; m <= 16; m++){ const q = m / 16 * 2 - 1, x = xc + q * w; g[m ? 'lineTo' : 'moveTo'](x, y(x) - th * (1 - q * q) * (1 + .4 * q)); } for (let m = 16; m >= 0; m--){ const q = m / 16 * 2 - 1, x = xc + q * w; g.lineTo(x, y(x) + th * (1 - q * q) * (1 - .4 * q)); } g.fill(); } }); };
    const ball = () => { this.ring(); paint(); g.fillStyle = 'rgba(0,0,0,.13)'; g.beginPath(); g.arc(this.cx, this.cy, this.R * 1.8, 0, 6.2832); g.arc(this.cx - this.R * .1, this.cy - this.R * .13, this.R * .98, 0, 6.2832, true); g.fill(); g.restore(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineCap = 'round'; g.lineWidth = Math.max(2, this.R * .07); g.beginPath(); g.arc(this.cx, this.cy, this.R * .78, 3.5, 4.15); g.stroke(); g.beginPath(); g.arc(this.cx, this.cy, this.R * .78, 4.35, 4.42); g.stroke(); };
    const cp = res ? this.copies() : null; if (res){ if (cp){ g.fillStyle = this.col; cp.forEach(c => this.neck(c)); cp.forEach(c => { g.save(); g.translate(c.x, c.y); g.scale(c.z * c.sx, c.z / c.sx); g.translate(-this.cx, -this.cy); ball(); g.restore(); }); } else if (this.R > 2) ball(); }
    else { const Y = this.H0 + this.pb, x0 = -this.px, x1 = this.W + this.px; g.globalAlpha = .45; g.fillStyle = this.col; g.beginPath(); g.moveTo(x0, Y); for (let x = x0; x <= x1; x += 8) g.lineTo(x, this.surf(this.W - x) - 7 - Math.sin(x / 38 + ms / 600) * 4); g.lineTo(x1, Y); g.fill(); g.globalAlpha = 1; g.beginPath(); g.moveTo(x0, Y); for (let x = x0; x <= x1; x += 5) g.lineTo(x, this.surf(x)); g.lineTo(x1, Y); g.closePath(); paint(); g.restore(); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 3; g.beginPath(); for (let x = x0; x <= x1; x += 5) x > x0 ? g.lineTo(x, this.surf(x) + 2) : g.moveTo(x, this.surf(x) + 2); g.stroke(); }
    // gotas no ar, com rastro
    this.D.forEach(d => { const u = (ms - d.t) / d.d, [tx, ty] = d.tx(), e = u * u * (1.6 - .6 * u), up = res ? 1 : .35, mx = (d.x + tx) / 2 + (res ? (d.y - ty) * .28 : 0), my = Math.min(d.y, ty) - 34 * up + (res ? (tx - d.x) * .1 : 0), pt = z => { z = Math.max(0, z); const w = 1 - z; return [w * w * d.x + 2 * w * z * mx + z * z * tx, w * w * d.y + 2 * w * z * my + z * z * ty]; }; g.fillStyle = d.c; for (let i = 22; i >= 0; i--){ const [x, y] = pt(e - i * .013 * (1 + u)); C(x, y, d.r * (1 - i * .042) * Math.min(1, u * 5 + .3)); } });
    this.P.forEach(p => { g.fillStyle = p.c; const s = Math.hypot(p.vx, p.vy), k = Math.min(2, 1 + s / 600), z = Math.min(1, (p.m - p.l) * 5); g.save(); g.translate(p.x, p.y); g.rotate(Math.atan2(p.vy, p.vx)); g.scale(k, 1 / Math.sqrt(k)); C(0, 0, p.r * z); g.restore(); });
    if (cp) cp.forEach(c => this.txt('' + c.v, c.x, c.y, (26 + this.R * .44) * Math.min(1, c.z * 1.1), '#fff', 0, 1)); else if (this.born){ const y = res ? this.cy : Math.min(this.yy, this.H0 - this.rh - 34), z = (res ? 26 + this.R * .44 : 60) * Math.max(.3, 1 + this.ns); this.txt('' + Math.round(this.nv), this.cx, y, z, '#fff'); this.ny = y; }
    if (this.dr){ const u = (ms - this.dr.t) / 950; if (u < 1){ const x = res ? this.cx + this.R * .62 + u * 26 : this.cx + 86, y = (res ? this.cy + this.R * .6 : this.my() + 40) + (res ? 70 : 60) * u * u; g.fillStyle = this.col; if (res) C(x, y, 17 * (1 - u * .4)); this.txt(this.dr.x, x + (res ? 4 : 0), y, 27 * Math.min(1, .4 + u * 7), '#ff8f73', .1 + u * .2, u > .7 ? (1 - u) / .3 : 1); } }
    if (this.X){ const [x, y, z, r] = this.xy(); this.txt(this.X.x, x, y, z, this.X.sm ? '#c9b8ff' : this.lc, r); }
    if (!res){ const x = 40, y = this.surf(x), s = Math.atan2(this.surf(x + 14) - this.surf(x - 14), 28); this.d.style.transform = `translate(0,${(y - 24).toFixed(1)}px) rotate(${(s * .8).toFixed(3)}rad)`; }
  }
  /* a multiplicação à vista: a bola se reparte em cópias dela mesma (duas, três, ou uma e meia), que giram e se chocam no meio */
  copies(){
    const X = this.X, L = this.t.lv; if (!X || X.sm || this.k !== 'res' || !this.p.pt) return null; const u = this.ms - X.t, o = Math.min(1, Math.max(0, (u - 90) / 430)), k = 1.9, e = 1 + (k + 1) * Math.pow(o - 1, 3) + k * Math.pow(o - 1, 2); let s = o ? e : 0; if (X.go !== undefined && this.ms > X.go){ const w = Math.min(1, (this.ms - X.go) / 160); s *= 1 - w * w * w; } if (s <= .01) return null;
    const T = L === 3, d = (T ? 70 : 74) * s, tw = Math.sin(u / 210) * .09 * s, wob = Math.sin(u / 95) * .05 * Math.exp(-Math.max(0, u - 300) / 300); return this.p.pt.map((v, i) => { const a = (T ? [90, 210, 330][i] : [180, 0][i]) * Math.PI / 180 + tw, half = L === 1 && i === 1, z = 1 + ((T ? .6 : half ? .52 : .74) - 1) * Math.min(1, s); return {x: this.cx + Math.cos(a) * d * (half ? 1.02 : 1), y: this.cy + Math.sin(a) * d * (T ? .8 : 1), z, sx: 1 + wob + (1 - o) * .16, v, s, a}; });
  }
  neck(c){ const g = this.g, q = Math.max(0, 1 - c.s * 1.1); if (q <= .05) return; const w = this.R * c.z * q, dx = Math.cos(c.a + Math.PI / 2), dy = Math.sin(c.a + Math.PI / 2), mx = (c.x + this.cx) / 2, my = (c.y + this.cy) / 2, r = this.R * c.z * .8; g.beginPath(); g.moveTo(c.x + dx * r, c.y + dy * r); g.quadraticCurveTo(mx + dx * w * .5, my + dy * w * .5, this.cx + dx * r * q, this.cy + dy * r * q); g.lineTo(this.cx - dx * r * q, this.cy - dy * r * q); g.quadraticCurveTo(mx - dx * w * .5, my - dy * w * .5, c.x - dx * r, c.y - dy * r); g.fill(); }
  /* o choque: a tinta na cor do nível se abre atrás da bola, com pontas redondas, e volta para dentro dela */
  star(){
    const g = this.g, u = (this.ms - this.bg.t) / 1000; if (u > .85){ this.bg = null; return; } const L = this.t.lv, n = 9 + L * 2, k = u < .12 ? Math.sin(u / .12 * Math.PI / 2) * 1.08 : u < .34 ? 1.08 - (u - .12) * .36 : Math.max(0, 1 - Math.pow((u - .34) / .48, 2)), R = this.R, cy = this.my(), h = (j, z) => { const v = Math.sin((j + 1) * z) * 43758.5; return v - Math.floor(v); };
    // braços de tinta desiguais: uns finos e longos, outros curtos e largos, e uma gota que se solta da ponta
    const A = Array.from({length:n}, (_, j) => { const q = h(j, 12.9); return {a: (j + .15 + h(j, 7.7) * .7) / n * Math.PI * 2, l: 14 + L * 7 + q * (44 + L * 12), w: .19 - q * .1}; }); g.fillStyle = this.bg.c; g.beginPath();
    for (let i = 0; i <= 200; i++){ const a = i / 200 * Math.PI * 2; let r = R * .9 + R * .3 * k; A.forEach(o => { let d = Math.abs(a - o.a); d = Math.min(d, Math.PI * 2 - d) / o.w; r += o.l * k * Math.exp(-d * d); }); const x = this.cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.fill();
    A.forEach((o, j) => { const r = R * 1.2 + o.l * k, e = r + (6 + 26 * Math.min(1, u * 4)) * k, z = (4 + o.l * .07) * k; g.beginPath(); g.arc(this.cx + Math.cos(o.a) * (r - 4), cy + Math.sin(o.a) * (r - 4), z, 0, 6.2832); g.fill(); if (o.l > 34 && k > .1){ g.beginPath(); g.arc(this.cx + Math.cos(o.a) * e, cy + Math.sin(o.a) * e, z * .72, 0, 6.2832); g.fill(); } });
  }
  /* o multiplicador: surge pequeno, incha tremendo no alto e desce de uma vez */
  xy(){ const X = this.X, u = Math.min(1, (this.ms - X.t) / (X.sm ? 200 : 420)), top = this.k === 'res' ? this.cy - this.RM * .95 - 34 : 34, big = X.sm ? 42 : 58 + this.t.lv * 9, e = 1 - Math.pow(1 - u, 3) + Math.sin(u * Math.PI) * .22; let y = top, z = big * e, r = -.14 + Math.sin(this.ms / 26) * .035 * u; if (X.go !== undefined && this.ms > X.go){ const w = Math.min(1, (this.ms - X.go) / 160); y = top - Math.sin(Math.min(1, w * 2.2) * Math.PI) * 20 + (this.my() - top) * w * w * w; z = big * (1 + .5 * Math.sin(w * Math.PI)); r *= 1 - w; } return [this.cx, y, z, r]; }
  to(u){ let n = 0; while (this.ms < u && n++ < 4000){ const a = this.ms; this.step(1 / 120); this.at(a, this.ms); } }
}
tcCaDraw = function(x, t){ if (!t.hits.length) return; const r = x._rx && x._rx.k === RX.k ? x._rx : null; if (r && r.W === x.offsetWidth && r.H0 === x.offsetHeight && r.fim){ return; } const s = x._rx = new Rx(x, t); s.to(s.p.end + 1600); s.fim = 1; s.P = []; s.draw(); x.querySelectorAll('.tq-p,.tq-i,.tq-d').forEach(e => e.classList.add('on')); rxLoop(x, t, s); };
/* depois de pousar, a tinta segue viva bem de leve */
function rxLoop(x, t, s){ let l = performance.now(); const f = now => { if (!x.isConnected || x._rx !== s || !tcTn() || G.tn.q !== t.q || calm()) return; const d = Math.min(60, now - l); l = now; if (s.H0 !== x.offsetHeight || s.W !== x.offsetWidth) s.size(); s.to(s.ms + d); s.draw(); requestAnimationFrame(f); }; requestAnimationFrame(f); }
tcCaRun = function(x, p, t, age){
  if (!t.hits.length) return; x._on = 1; const s = x._rx = new Rx(x, t); if (age > 60) s.to(age); s.live = 1; x.querySelectorAll('.on').forEach(e => e.classList.remove('on')); x.classList.add('go');
  let l = performance.now(); const f = now => { if (!x.isConnected || x._rx !== s || !tcTn() || G.tn.q !== t.q){ x._on = 0; return; } const d = Math.min(60, now - l); l = now; if (s.H0 !== x.offsetHeight || s.W !== x.offsetWidth) s.size(); s.to(s.ms + d); s.draw(); if (s.ms > s.p.end + 1800){ s.fim = 1; x._on = 0; } requestAnimationFrame(f); }; requestAnimationFrame(f);
};
{ const old = tcSnd; tcSnd = function(k, i = 0){
  if (!/^rx|^pinga$|^ponto$/.test(k)) return old(k, i); if (TV.on ? !TV.snd : S.g.mute) return; if (!ac()) return; try{ tvLoud(() => {
    if (k === 'ponto'){ const f = 392 * Math.pow(1.0595, [0, 2, 4, 7, 9, 12, 14, 16][i % 8]); tone({f: f * 2.2, f2: f, dur:.13, vol:.1}); tone({f: f * 2, dur:.2, vol:.06, type:'triangle', delay:.02}); noise({f:700, f2:2200, dur:.1, vol:.05}); }
    else if (k === 'pinga'){ const f = 500 + (i % 9) * 70; tone({f: f * 1.7, f2: f, dur:.07, vol:.05}); }
    else if (k === 'rxsobe'){ tone({f:110, f2: 330 + i * 120, dur:1.05, vol:.08, type:'triangle', att:.6}); noise({f:400, f2: 2600 + i * 1200, dur:1.08, vol:.05 + i * .015, att:.8}); [0, .16, .3].slice(0, 1 + Math.min(2, i)).forEach((d, j) => tone({f: 260 + j * 90, f2: 520 + j * 150, dur:.13, vol:.09, delay: .1 + d})); }
    else if (k === 'rxbate'){ tone({f:210, f2:42, dur:.5, vol:.26}); tone({f:320, f2:90, dur:.22, vol:.14, type:'triangle'}); noise({f:2600, f2:260, dur:.42, vol:.13 + i * .03}); arp([523, 784, 1047, 1319].slice(0, 2 + Math.min(2, i)), {dur:.42, vol:.09, type:'triangle', step:.055, delay:.09}); if (i >= 2) noise({f:900, f2:300, dur:1.1, vol:.05, att:.1, delay:.15}); }
  }); }catch(_){} }; }
