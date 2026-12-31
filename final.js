/* A final das partidas: placar final, pódio, destaques e classificação, em 3D (classes pf-, no fim de app.css).
   Carregado sob demanda pelo app (pfLoad), junto com vendor/three.min.js. Quem conversa com o jogo é o bloco "a final" do app.js:
   aqui só chegam dados prontos (veja pfData) e um relógio.

   Tudo na cena é uma conta do tempo t, em segundos (0 = o cenário cobriu a tela; a passagem começa em -2,9): state(t) diz onde
   está cada coisa e r3 (3D) ou r2 (sem 3D) desenham. Nada guarda estado entre quadros, então dá para pular, entrar no meio e
   continuar depois de uma queda.

   Três níveis: 2 = completa, 1 = leve (3D sem sombra nem reflexo), 0 = sem 3D (figuras planas). A escolha é automática e desce
   se o aparelho não acompanhar. */
window.LousaFinal = (() => {
  const $ = (s, r) => r.querySelector(s),
    $$ = (s, r) => [...r.querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const sv = (p, w = 2.3) => `<svg class="pf-sv" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  // navegador antigo de TV (Chromium 90) não tem roundRect
  if (!CanvasRenderingContext2D.prototype.roundRect)
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      const q = (Array.isArray(r) ? (r.length === 4 ? r : [r[0], r[0], r[0], r[0]]) : [r, r, r, r]).map(v => Math.min(v, w / 2, h / 2));
      this.moveTo(x + q[0], y);
      this.arcTo(x + w, y, x + w, y + h, q[1]);
      this.arcTo(x + w, y + h, x, y + h, q[2]);
      this.arcTo(x, y + h, x, y, q[3]);
      this.arcTo(x, y, x + w, y, q[0]);
      this.closePath();
    };
  /* ---------- som: pelo motor do app, que cuida do volume e do Telão calado ---------- */
  let SND = null,
    AHEAD = 0; // quanto falta para a hora do som: ele é marcado um pouco antes, e um engasgo da cena não o engole
  function tone(f, dur, vol, type = 'sine', f2, dl = 0, up) {
    if (SND) SND.tone({ f, f2: f2 || undefined, dur, vol: vol * 0.5, type, delay: dl + AHEAD, att: up ? dur * 0.9 : undefined });
  }
  function noise(dur, vol, f0, f1, dl = 0, up) {
    if (SND) SND.noise({ f: f0, f2: f1, dur, vol: vol * 0.5, q: 0.8, delay: dl + AHEAD, att: up ? dur * 0.9 : undefined });
  }
  // TV e celular quase não tocam abaixo de 120 Hz: todo som grave leva junto uma voz mais aguda
  const S = {
    boom: (k = 1) => {
      tone(130, 0.7, 0.5 * k, 'sine', 34);
      tone(62, 0.9, 0.35 * k, 'triangle', 30);
      tone(260, 0.4, 0.2 * k, 'triangle', 90);
      noise(0.35, 0.28 * k, 900, 120);
    },
    stop: k => {
      tone(170 - k * 3, 0.28, 0.22, 'square', 70);
      noise(0.16, 0.16, 1600, 300);
      tone(400 + k * 30, 0.18, 0.1, 'triangle');
    },
    tick: k => tone(260 * 2 ** (k / 12), 0.07, 0.05, 'triangle'),
    beat: () => {
      tone(74, 0.22, 0.45, 'sine', 45);
      tone(66, 0.26, 0.35, 'sine', 40, 0.2);
      tone(196, 0.12, 0.16, 'triangle', 110);
      tone(175, 0.14, 0.12, 'triangle', 98, 0.2);
    },
    rise: d => noise(d, 0.3, 200, 5200, 0, 1),
    // as torres da disputa disparam: um tranco, o vento e uma nota por torre, cada vez mais agudas
    climb: (d, m) => {
      S.boom(0.9);
      noise(d, 0.42, 240, 6400, 0, 1);
      for (let i = 0; i < m; i++) tone([147, 175, 220][i], d, 0.15, 'sawtooth', [784, 932, 1175][i], 0, 1);
      for (let i = 0, a = 0.25; a < d - 0.1; i++, a += Math.max(0.07, 0.24 - i * 0.014)) tone(330 * 2 ** (i / 12), 0.09, 0.17, 'triangle', 0, a);
    },
    // uma torre passa a outra
    zip: k => {
      noise(0.34, 0.22, 900 + k * 500, 260);
      tone(620 + k * 160, 0.26, 0.05, 'triangle', 180);
    },
    // quem venceu despenca lá do alto: um assobio que desce, no silêncio
    fall: d => {
      tone(1760, d, 0.13, 'sine', 330, 0, 1);
      noise(d, 0.2, 3600, 500, 0, 1);
    },
    // a revelação: um sopro que enche em a segundos, a batida no auge e o que sobra se desfaz em b, com as peças batendo umas nas outras
    wipe: (a, b) => {
      noise(a + 0.06, 0.55, 700, 6500, 0, 1);
      noise(b + 0.25, 0.5, 6500, 420, a);
      tone(150, 0.55, 0.5, 'sine', 40, a);
      tone(330, 0.4, 0.28, 'triangle', 90, a);
      tone(784, 0.5, 0.1, 'sawtooth', 392, a);
      for (let i = 0; i < 9; i++) tone(300 + ((i * 7) % 5) * 70, 0.06, 0.09, 'triangle', 160, a + 0.03 + i * 0.034);
    },
    win: () => {
      S.boom(1.2);
      [
        [392, 494, 587],
        [440, 554, 659],
        [523, 659, 784, 1047],
      ].forEach((c, i) =>
        c.forEach(f => {
          tone(f, i === 2 ? 2.2 : 0.3, 0.09, 'sawtooth', 0, 0.12 + i * 0.22);
          tone(f / 2, i === 2 ? 2 : 0.3, 0.07, 'triangle', 0, 0.12 + i * 0.22);
        }),
      );
      noise(2.4, 0.12, 6000, 2500, 0.5);
    },
    pop: () => {
      noise(0.5, 0.12, 2400, 300);
      tone(90, 0.3, 0.16, 'sine', 40);
    },
    // a tela de destaques sobe: um sopro, e cada medalha pousa no pódio com uma nota
    page: l => {
      noise(0.5, 0.22, 500, 2600, 0, 0.3);
      l.forEach((a, i) => {
        tone([523, 659, 784][i] || 784, 0.4, 0.1, 'triangle', 0, a);
        noise(0.12, 0.14, 1500, 400, a);
      });
    },
    back: () => noise(0.4, 0.2, 2400, 500, 0, 0.1),
    ding: () => [1319, 1760, 2637].forEach((f, i) => tone(f, 0.9, 0.07, 'sine', 0, i * 0.06)),
  };
  /* ---------- contas ---------- */
  const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
    sg = (t, a, d, f = x => x) => f(cl((t - a) / d)),
    lp = (a, b, p) => a + (b - a) * p;
  const E = {
    o: x => 1 - (1 - x) ** 3,
    i: x => x * x * x,
    s: x => x * x * (3 - 2 * x),
    // começa e acaba parado, sem tranco: para o que a câmera segue de perto
    ss: x => x * x * x * (x * (6 * x - 15) + 10),
    io: x => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2),
    b: x => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2),
    bn: x => {
      const n = 7.5625,
        d = 2.75;
      return x < 1 / d ? n * x * x : x < 2 / d ? n * (x -= 1.5 / d) * x + 0.75 : x < 2.5 / d ? n * (x -= 2.25 / d) * x + 0.9375 : n * (x -= 2.625 / d) * x + 0.984375;
    },
  };
  const rng = s => {
    let h = s * 9301 + 49297;
    return () => (h = (h * 16807 + 11) % 2147483647) / 2147483647;
  };
  let TR = window.THREE;
  const V3 = (x, y, z) => new TR.Vector3(x, y, z);
  /* ---------- peças ---------- */
  function rbox(w, h, d, r) {
    // caixa de cantos arredondados, com a textura da caixa comum
    const g = new TR.BoxGeometry(w, h, d, 5, 5, 5),
      p = g.attributes.position,
      n = g.attributes.normal,
      uv = g.attributes.uv,
      mp = (v, H) => {
        const k = Math.round((v / H + 1) * 2.5);
        return [-H, -H + r * 0.3, -H + r, H - r, H - r * 0.3, H][k];
      },
      a = V3(),
      b = V3();
    for (let i = 0; i < p.count; i++) {
      a.set(mp(p.getX(i), w / 2), mp(p.getY(i), h / 2), mp(p.getZ(i), d / 2));
      b.set(cl(a.x, -w / 2 + r, w / 2 - r), cl(a.y, -h / 2 + r, h / 2 - r), cl(a.z, -d / 2 + r, d / 2 - r));
      a.sub(b).normalize();
      n.setXYZ(i, a.x, a.y, a.z);
      a.multiplyScalar(r).add(b);
      p.setXYZ(i, a.x, a.y, a.z);
      const f = (i / 36) | 0,
        [U, V] = f < 2 ? [d, h] : f < 4 ? [w, d] : [w, h],
        q = (k, L) => [0, (r * 0.3) / L, r / L, 1 - r / L, 1 - (r * 0.3) / L, 1][Math.round(k * 5)];
      uv.setXY(i, q(uv.getX(i), U), q(uv.getY(i), V));
    }
    return g;
  }
  function merge(gs) {
    const o = { position: [], normal: [], uv: [] },
      ix = [];
    let b = 0;
    gs.forEach(g => {
      for (const k in o) o[k].push(...g.attributes[k].array);
      const c = g.attributes.position.count,
        q = g.index ? [...g.index.array] : [...Array(c).keys()];
      q.forEach(i => ix.push(i + b));
      b += c;
    });
    const r = new TR.BufferGeometry();
    for (const k in o) r.setAttribute(k, new TR.Float32BufferAttribute(o[k], k === 'uv' ? 2 : 3));
    r.setIndex(ix);
    return r;
  }
  function cvs(w, h, f, rep) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    f(c.getContext('2d'), w, h);
    const t = new TR.CanvasTexture(c);
    t.colorSpace = TR.SRGBColorSpace;
    t.anisotropy = 8;
    if (rep) {
      t.wrapS = t.wrapT = TR.RepeatWrapping;
    }
    return t;
  }
  const face = f =>
    cvs(256, 256, x => {
      x.fillStyle = '#fff';
      x.fillRect(0, 0, 256, 256);
      x.strokeStyle = 'rgba(0,0,0,.16)';
      x.lineWidth = 9;
      x.beginPath();
      x.roundRect(27, 27, 202, 202, 24);
      x.stroke();
      f(x);
    });
  /* desenhos das peças: servem à textura do 3D e à versão sem 3D. Cada jogo usa a arte que já tem no app */
  const PQ = []; // desenhos das peças do Junta 5, que o app manda prontos
  const FT = (x, t, X, Y, s, c, m) => {
    x.fillStyle = c;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = `800 ${s}px "Bricolage Grotesque",sans-serif`;
    if (m) {
      const w = x.measureText(t).width;
      if (w > m) x.font = `800 ${(s * m) / w}px "Bricolage Grotesque",sans-serif`;
    }
    x.fillText(t, X, Y);
  };
  const RR = (x, a, b, w, h, r, c) => {
    x.fillStyle = c;
    x.beginPath();
    x.roundRect(a, b, w, h, r);
    x.fill();
  };
  const LN = (x, p, c, w, s = 1, X = 0, Y = 0) => {
    x.save();
    x.translate(X, Y);
    x.scale(s, s);
    x.strokeStyle = c;
    x.lineWidth = w;
    x.lineCap = x.lineJoin = 'round';
    x.stroke(new Path2D(p));
    x.restore();
  };
  const DOOD = [
    'M20 70V45h34v25M14 47L37 26 60 47M32 70V56h10v14',
    'M37 34a13 13 0 1 0 .1 0M37 12v9M37 73v9M8 47h9M57 47h9M16 26l6 6M58 26l-6 6M16 68l6-6M58 68l-6-6',
    'M18 34l-2-16 13 9h16l13-9-2 16c6 18-6 32-19 32S12 52 18 34M29 42v3M45 42v3M33 55q4 4 8 0',
    'M10 48c12-20 34-20 46 0-12 20-34 20-46 0M56 48l14-12v24zM22 44h.1',
    'M12 66c4-24 48-24 50 0zM22 66v8M52 66v8M62 56c12-2 10-16 2-14',
    'M37 74V44M37 44c-24 0-22-26-2-24 6-14 28-6 22 6 12 6 4 20-20 18',
    'M37 12l7 18 19 1-15 12 5 19-16-11-16 11 5-19-15-12 19-1z',
    'M37 14c-16 0-26 11-26 24h52c0-13-10-24-26-24M37 38v26c0 8-11 8-11 0',
    'M37 10c14 0 22 10 22 22S47 56 37 58C27 56 15 44 15 32S23 10 37 10M37 58l-4 6h8zM37 64c-6 6 6 8 0 14',
    'M16 28h32v24c0 12-32 12-32 0zM48 32c14-2 14 18 0 16M24 20c-4-6 4-6 0-12M36 20c-4-6 4-6 0-12',
    'M8 56h58l-9 14H18zM36 56V14M36 16l22 32H36M30 24L14 48h16',
    'M44 12c-20 4-28 26-14 40 10 10 26 8 32-2-20 4-32-20-18-38M60 22l2 5 5 2-5 2-2 5-2-5-5-2 5-2z',
    'M14 40c0-26 46-26 46 0v30l-8-7-7 7-8-7-8 7-7-7-8 7zM29 38v4M45 38v4',
    'M22 60V26l28-8v34M22 60a7 6 0 1 1-14 0 7 6 0 0 1 14 0M50 52a7 6 0 1 1-14 0 7 6 0 0 1 14 0',
  ];
  /* cada mundo: altura da peça, céu, cores e as peças (cor, desenho da frente) */
  const cyc = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const SW = [
    ['girafa', 'Animais', '#3ddc84'],
    ['pizza', 'Comidas', '#ffad2a'],
    ['caju', 'Frutas', '#ff7a45'],
    ['violão', 'Música', '#ffd24a'],
    ['praia', 'Lugares', '#5aa9ff'],
    ['pijama', 'Roupas', '#e58cff'],
    ['saci', 'Folclore', '#3fd3c6'],
    ['futebol', 'Esportes', '#ff5d6c'],
    ['coruja', 'Animais', '#3ddc84'],
    ['brigadeiro', 'Comidas', '#ffad2a'],
    ['dentista', 'Profissões', '#ff8fb1'],
    ['foguete', 'Veículos', '#4fc3f7'],
    ['abacaxi', 'Frutas', '#ff7a45'],
    ['relógio', 'Acessórios', '#e58cff'],
    ['girassol', 'Plantas', '#7bd88f'],
    ['sanfona', 'Música', '#ffd24a'],
    ['castelo', 'Lugares', '#5aa9ff'],
    ['bicicleta', 'Esportes', '#ff5d6c'],
    ['polvo', 'Animais', '#3ddc84'],
    ['pipoca', 'Comidas', '#ffad2a'],
    ['vulcão', 'Natureza', '#9ccc65'],
    ['chapéu', 'Roupas', '#e58cff'],
    ['astronauta', 'Profissões', '#ff8fb1'],
    ['arco-íris', 'Natureza', '#9ccc65'],
  ];
  /* cada mundo: altura da peça, céu, peças (cor, desenho da frente) e o ponto da frente que tem a cor dos lados (sd) */
  const mx = (a, b, k) => {
    const h = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)),
      A = h(a),
      B = h(b);
    return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k))})`;
  };
  /* a máscara do Impostor: a mesma do jogo, com os olhos olhando para um lado */
  const MKP = 'M6 31C6 17 27 14 50 23C73 14 94 17 94 31C94 52 77 58 64 51C58 47.5 54 45 50 45C46 45 42 47.5 36 51C23 58 6 52 6 31Z',
    MKC = ['#7c1150', '#590936', '#12606b', '#0b4650', '#3d1a86', '#2a1063'];
  const MSK = (x, X, Y, s, dx = 0, dy = 0, k = 0) => {
    x.save();
    x.translate(X - 50 * s, Y - 34 * s);
    x.scale(s, s);
    const p = (d, f) => {
      x.fillStyle = f;
      x.fill(new Path2D(d));
    };
    p('M9 28L-7 15L-2 31L-10 41L10 37Z', k ? '#ffb629' : '#b01c6c');
    p('M91 28L107 15L102 31L110 41L90 37Z', k ? '#ffb629' : '#d12a83');
    p(MKP, MKC[k]);
    p('M50 45C46 45 42 47.5 36 51C23 58 6 52 6 31C6 40 20 45 34 41C42 39 46 38 50 38C54 38 58 39 66 41C80 45 94 40 94 31C94 52 77 58 64 51C58 47.5 54 45 50 45Z', MKC[k + 1]);
    x.strokeStyle = '#ffc46b';
    x.lineWidth = 2.8;
    x.stroke(new Path2D(MKP));
    x.strokeStyle = 'rgba(255,170,215,.75)';
    x.lineWidth = 2.6;
    x.lineCap = 'round';
    x.stroke(new Path2D('M12 28C15 20 31 18.5 47 25'));
    x.fillStyle = '#ffe3a3';
    x.beginPath();
    x.arc(50, 29, 3.4, 0, 7);
    x.fill();
    for (const e of [31, 69]) {
      x.save();
      x.beginPath();
      x.ellipse(e, 34, 10, 8.6, 0, 0, 7);
      x.clip();
      x.fillStyle = '#fff';
      x.fillRect(e - 11, 22, 22, 24);
      x.fillStyle = '#1b0a16';
      x.beginPath();
      x.arc(e + dx, 34.5 + dy, 5.2, 0, 7);
      x.fill();
      x.fillStyle = '#fff';
      x.beginPath();
      x.arc(e + dx + 1.8, 32.6 + dy, 1.6, 0, 7);
      x.fill();
      x.fillStyle = MKC[k + 1];
      x.fillRect(e - 11, 22, 22, 6);
      x.restore();
    }
    x.restore();
  };
  const W = {
    stop: {
      h: 0.82,
      r: 0.09,
      sky: ['#5a0628', '#d81e4e', '#ffb23e'],
      sd: [0.04, 0.5],
      pc: cyc(24, i => {
        const c = ['#ff3355', '#ffa61c', '#1ea8ff', '#2fcf74', '#a55cff', '#ffe9b8'][i % 6];
        return [
          c,
          x => {
            RR(x, 0, 0, 256, 214, 0, c);
            x.strokeStyle = 'rgba(0,0,0,.17)';
            x.lineWidth = 8;
            x.beginPath();
            x.roundRect(22, 20, 212, 174, 22);
            x.stroke();
            FT(x, 'ABCDEFGHIJKLMNOPQRSTUVXZ'[i], 128, 115, 160, '#1d0a12');
          },
        ];
      }),
    },
    con: {
      h: 0.88,
      r: 0.15,
      sky: ['#260f63', '#6d33e6', '#ff9d4d'],
      sd: [0.04, 0.5],
      pc: cyc(24, i => {
        const c = ['#ff5266', '#ffbe1f', '#f6ecd6', '#1fcfc0', '#a274ff'][i % 5];
        return [
          c,
          x => {
            RR(x, 0, 0, 256, 230, 0, c);
            x.drawImage(PQ[i], 44, 31, 168, 168);
          },
        ];
      }),
    },
    rabisco: {
      h: 0.9,
      r: 0.045,
      sky: ['#12145c', '#3b3ff0', '#ff9ac4'],
      sd: [0.07, 0.5],
      pc: cyc(24, i => {
        const c = ['#e8363d', '#f0b400', '#1fa745', '#1e78ea', '#8246f5', '#ee3f94'][i % 6];
        return [
          c,
          x => {
            RR(x, 0, 0, 256, 235, 0, '#fffdf6');
            x.fillStyle = 'rgba(70,80,150,.16)';
            for (let k = 1; k < 7; k++) x.fillRect(0, k * 36 - 6, 256, 3);
            RR(x, 0, 0, 44, 235, 0, c);
            x.fillStyle = 'rgba(0,0,0,.16)';
            x.fillRect(40, 0, 4, 235);
            LN(x, DOOD[i % DOOD.length], ['#2b2f8f', '#d9661a', '#c2325a', '#1a7fc4', '#2c7d3f', '#7a45c9'][(i * 5 + 2) % 6], 4.4, 2.3, 64, 16);
          },
        ];
      }),
    },
    /* Riscão: quadros verdes com moldura de madeira e um desenho a giz colorido */
    traco: {
      h: 0.86,
      r: 0.04,
      sky: ['#3a0f08', '#f0641e', '#ffd07a'],
      sd: [0.05, 0.52],
      pc: cyc(24, i => {
        const c = ['#c98a4b', '#b8743a', '#d69a5c'][i % 3];
        return [
          c,
          x => {
            RR(x, 0, 0, 256, 225, 0, c);
            x.fillStyle = 'rgba(0,0,0,.16)';
            x.fillRect(0, 205, 256, 20);
            RR(x, 15, 15, 226, 195, 10, ['#1f3a30', '#22333f', '#33263f'][(i >> 1) % 3]);
            LN(x, DOOD[i % DOOD.length], ['#ff8a5c', '#ffc53d', '#4fdc92', '#74bfff', '#ff8fb1', '#f4f1e8'][(i * 5 + 1) % 6], 4.4, 2.5, 46, 15);
          },
        ];
      }),
    },
    senha: {
      h: 0.6,
      r: 0.05,
      sky: ['#5a2100', '#ee7d05', '#ffc233'],
      sd: [0.04, 0.93],
      pc: SW.map(([w, a, c]) => [
        c,
        x => {
          RR(x, 0, 0, 256, 157, 0, '#fffaf0');
          RR(x, 0, 0, 256, 42, 0, c);
          FT(x, a, 128, 23, 25, '#17171c');
          FT(x, w, 128, 100, 66, '#17171c', 220);
        },
      ]),
    },
    // É a Sua Cara: fotos instantâneas, cada uma com uma careta
    cara: {
      h: 1.16,
      r: 0.05,
      sky: ['#04211f', '#0b6b52', '#7fe08a'],
      sd: [0.035, 0.5],
      pc: cyc(24, i => {
        const c = ['#1fc77e', '#ffb629', '#ff5d8f', '#4fb8ff', '#e3f05a', '#b993ff'][i % 6],
          f = ['#ffd9a8', '#ffb27a', '#8fd6ff', '#f3c6ff', '#ffe27a'][i % 5];
        return [
          '#fffaf0',
          x => {
            RR(x, 0, 0, 256, 300, 0, '#fffaf0');
            RR(x, 17, 17, 222, 216, 10, c);
            x.save();
            x.beginPath();
            x.rect(17, 17, 222, 216);
            x.clip();
            x.fillStyle = f;
            x.beginPath();
            x.arc(128, 142, 82, 0, 7);
            x.fill();
            x.strokeStyle = x.fillStyle = '#17130c';
            x.lineWidth = 11;
            x.lineCap = 'round';
            for (const s of [-1, 1]) {
              x.beginPath();
              if (i % 3 === 1) x.arc(128 + s * 33, 132, 13, Math.PI, 0);
              else x.arc(128 + s * 33, 125, 10, 0, 7);
              if (i % 3 === 1) x.stroke();
              else x.fill();
            }
            x.beginPath();
            if (i % 3 === 2) x.arc(128, 176, 17, 0, 7);
            else x.arc(128, 152, 37, 0.25, Math.PI - 0.25);
            if (i % 3) x.fill();
            else x.stroke();
            x.restore();
            RR(x, 62, 256, 132, 12, 6, '#cfd8cc');
          }
        ];
      })
    },
    impostor: {
      h: 0.8,
      r: 0.1,
      mask: 1,
      sky: ['#2a0626', '#a3146a', '#ff5f9e'],
      sd: [0.035, 0.5],
      pc: cyc(24, i => {
        const c = ['#ff3f9c', '#ffb629', '#8a3df0', '#fff0d8', '#16b8a6', '#c2185b'][i % 6],
          d = mx(c, '#2a0626', i % 6 === 3 ? 0.16 : 0.3);
        return [
          c,
          x => {
            RR(x, 0, 0, 256, 205, 0, c);
            x.save();
            x.beginPath();
            x.roundRect(20, 18, 216, 169, 22);
            x.clip();
            x.fillStyle = d;
            if (i % 4 === 3) {
              for (let a = 0; a < 4; a++)
                for (let b = 0; b < 3; b++) {
                  const X = 47 + a * 54,
                    Y = 46 + b * 57;
                  x.fillStyle = (a + b) % 2 ? d : mx(c, '#ffffff', i % 6 === 3 ? 0.7 : 0.42);
                  x.beginPath();
                  x.moveTo(X, Y - 28.5);
                  x.lineTo(X + 27, Y);
                  x.lineTo(X, Y + 28.5);
                  x.lineTo(X - 27, Y);
                  x.fill();
                }
              x.fillStyle = '#ffc46b';
              for (let a = 0; a < 5; a++)
                for (let b = 0; b < 2; b++) {
                  x.beginPath();
                  x.arc(20 + a * 54, 74.5 + b * 57, 5, 0, 7);
                  x.fill();
                }
            } else {
              x.globalAlpha = 0.55;
              for (let a = 0; a < 5; a++)
                for (let b = 0; b < 4; b++)
                  if ((a + b) % 2) {
                    const X = 20 + a * 54,
                      Y = 18 + b * 57;
                    x.beginPath();
                    x.moveTo(X, Y - 28.5);
                    x.lineTo(X + 27, Y);
                    x.lineTo(X, Y + 28.5);
                    x.lineTo(X - 27, Y);
                    x.fill();
                  }
              x.globalAlpha = 1;
              MSK(x, 128, 103, 1.62, [-3, 0, 3][i % 3], [0, 2, -2][(i >> 1) % 3], [0, 4, 2][i % 6 === 0 || i % 6 === 5 ? 1 : i % 6 === 2 ? 2 : 0]);
            }
            x.restore();
          },
        ];
      }),
    },
    fluxo: {
      h: 0.33,
      r: 0.1,
      sky: ['#013a78', '#0793ea', '#4fd9ff'],
      pc: ['#ff3b2f', '#ffb000', '#00b2ff', '#ff4796', '#12d183'].map(c => [
        c,
        x => {
          RR(x, 0, 0, 256, 86, 43, '#ffffff');
          x.save();
          x.beginPath();
          x.roundRect(0, 0, 256, 86, 43);
          x.clip();
          x.fillStyle = c;
          x.fillRect(0, 0, 34, 86);
          x.fillRect(84, 0, 88, 86);
          x.fillRect(222, 0, 34, 86);
          x.fillStyle = 'rgba(0,0,0,.14)';
          x.fillRect(0, 66, 256, 20);
          x.restore();
        },
      ]),
    },
  };
  /* bloco do dono, como o alto de uma coluna: placa escura com o nome, friso dourado e o corpo na cor dele com os pontos */
  const PW = 1.44,
    PH = 0.44,
    TR0 = 0.04,
    BW = 1.28,
    BB = 0.54,
    BH = PH + TR0 + BB,
    LF = '"Lilita One","Bricolage Grotesque",sans-serif';
  const lmw = t => {
    mcx.font = '100px ' + LF;
    return mcx.measureText(t).width / 100;
  };
  const ink = (x, t, z, s, X, Y, fill, st, lw, ex) => {
    x.font = `${s * z}px ${LF}`;
    x.textAlign = 'center';
    x.textBaseline = 'alphabetic';
    x.lineJoin = 'round';
    if (st) {
      x.strokeStyle = st;
      x.lineWidth = lw * 2 * z;
      for (let i = 0; i <= 6; i++) x.strokeText(t, X * z, (Y + (ex * i) / 6) * z);
    }
    x.fillStyle = fill;
    x.fillText(t, X * z, Y * z);
  };
  /* placa: o nome fica numa linha sempre que der; só quebra entre palavras e se a letra crescer com isso */
  const plate = (x, z, nm, c) => {
    const g = x.createLinearGradient(0, 0, 0, PH * z);
    g.addColorStop(0, mx(c, '#1a0a26', 0.44));
    g.addColorStop(1, mx(c, '#0c0414', 0.68));
    x.fillStyle = g;
    x.fillRect(0, 0, PW * z, PH * z);
    x.strokeStyle = mx(c, '#ffffff', 0.25);
    x.globalAlpha = 0.55;
    x.lineWidth = 0.012 * z;
    x.beginPath();
    x.roundRect(0.045 * z, 0.04 * z, (PW - 0.09) * z, (PH - 0.08) * z, 0.045 * z);
    x.stroke();
    x.globalAlpha = 1;
    let L = [nm],
      s = Math.min(0.32, 1.26 / lmw(nm));
    const l = two(nm, 1);
    if (l.length > 1) {
      const q = Math.min(0.185, 1.26 / Math.max(...l.map(lmw)));
      if (q > s * 1.06) {
        L = l;
        s = q;
      }
    }
    L.forEach((t, i) => ink(x, t, z, s, PW / 2, L.length > 1 ? PH / 2 + (i ? s * 0.75 : -s * 0.26) : PH / 2 + s * 0.345, '#fff', mx(c, '#0c0414', 0.86), 0.016, 0.012));
  };
  const body = (x, z, c, v, k) => {
    const g = x.createLinearGradient(0, 0, 0, BB * z);
    g.addColorStop(0, mx(c, '#ffffff', 0.1));
    g.addColorStop(1, mx(c, '#12041c', 0.16));
    x.fillStyle = g;
    x.fillRect(0, 0, BW * z, BB * z);
    x.fillStyle = 'rgba(255,255,255,.13)';
    x.beginPath();
    x.moveTo(0.1 * z, 0);
    x.lineTo(0.42 * z, 0);
    x.lineTo(0.2 * z, BB * z);
    x.lineTo(-0.12 * z, BB * z);
    x.fill();
    x.beginPath();
    x.moveTo(0.5 * z, 0);
    x.lineTo(0.58 * z, 0);
    x.lineTo(0.36 * z, BB * z);
    x.lineTo(0.28 * z, BB * z);
    x.fill();
    x.strokeStyle = 'rgba(255,255,255,.42)';
    x.lineWidth = 0.013 * z;
    x.beginPath();
    x.roundRect(0.055 * z, 0.05 * z, (BW - 0.11) * z, (BB - 0.1) * z, 0.05 * z);
    x.stroke();
    const s = 0.5 * k,
      f = x.createLinearGradient(0, 0.1 * z, 0, 0.45 * z);
    f.addColorStop(0.35, '#ffffff');
    f.addColorStop(1, mx(c, '#ffffff', 0.72));
    ink(x, v, z, s, BW / 2, BB / 2 + s * 0.33, f, mx(c, '#14061e', 0.74), 0.045, 0.035);
  };
  const deep = (c, k = 0.45) => mx(c, '#000000', k);
  const cv0 = (w, h, f) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    f(c.getContext('2d'));
    return c;
  };
  const H0 = { stop: 214, con: 230, rabisco: 235, traco: 225, senha: 157, fluxo: 86, impostor: 205, cara: 300 },
    faceC = (g, i, z = 256) =>
      cv0(z, Math.round(z * W[g].h), x => {
        x.scale(z / 256, x.canvas.height / H0[g]);
        W[g].pc[i % W[g].pc.length][1](x);
      });
  /* todas as frentes numa folha só: a mesa inteira vira um desenho por quadro */
  const AX = 6,
    atlasC = (g, z) => {
      const n = W[g].pc.length,
        h = Math.round(z * W[g].h),
        r = Math.ceil(n / AX);
      return cv0(z * AX, h * r, x => {
        for (let i = 0; i < n; i++) x.drawImage(faceC(g, i, z), (i % AX) * z, Math.floor(i / AX) * h);
      });
    };
  /* figuras de quem joga: o ícone, a letra ou, na equipe, os ícones de quem está nela. Ficam prontas antes da cena (prep) */
  const IMG = {};
  const ldI = (src, c, z) => {
    const k = c + z + src;
    return (
      IMG[k] ||
      (IMG[k] = new Promise(r => {
        const m = new Image();
        m.onload = () => r(m);
        m.onerror = () => r(null);
        m.src =
          'data:image/svg+xml,' +
          encodeURIComponent(
            (/^<svg/.test(src)
              ? src
              : `<svg viewBox="0 0 24 24" fill="none" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" stroke="${c}">${src}</svg>`
            )
              .replace(/^<svg/, `<svg xmlns="http://www.w3.org/2000/svg" width="${z}" height="${z}"`)
              .replace(/currentColor/g, c),
          );
      }))
    );
  };
  const prep = D =>
    Promise.all([
      ...D.rows
        .flatMap(r => [r, ...(r.mem || [])])
        .map(
          p =>
            p.ic &&
            ldI(p.ic, p.oc, 300).then(m => {
              p.img = m;
            }),
        ),
      ...(D.faces || []).map((f, i) =>
        ldI(f, '#1c1030', 340).then(m => {
          PQ[i] = m;
        }),
      ),
    ]);
  const face1 = (x, p, X, Y, z) => (p.img ? x.drawImage(p.img, X - z / 2, Y - z / 2, z, z) : FT(x, p.lt, X, Y + z * 0.06, z, p.oc));
  /* ficha de uma pessoa: ring = cor do aro; low = ícone mais baixo, para caber a máscara */
  const tokC = (p, ring, low) =>
    cv0(512, 512, x => {
      x.scale(2, 2);
      x.beginPath();
      x.arc(128, 128, ring ? 126 : 128, 0, 7);
      x.fillStyle = ring || p.c;
      x.fill();
      if (ring) {
        x.beginPath();
        x.arc(128, 128, 104, 0, 7);
        x.fillStyle = p.c;
        x.fill();
      }
      if (p.mem && p.mem.length > 1) {
        const M = p.mem.slice(0, 4),
          n = M.length,
          R = n > 2 ? 39 : 45;
        M.forEach((q, i) => {
          const X = n === 3 && i === 2 ? 128 : 128 + (i % 2 ? 1 : -1) * R * 1.02,
            Y = n < 3 ? 128 : 128 + (i > 1 ? 1 : -1) * R * (n === 3 ? 0.9 : 1.02);
          x.beginPath();
          x.arc(X, Y, R, 0, 7);
          x.fillStyle = q.c;
          x.fill();
          x.lineWidth = 5;
          x.strokeStyle = '#fff';
          x.stroke();
          face1(x, q, X, Y, R * 1.15);
        });
        return;
      }
      const q = (p.mem && p.mem[0]) || p;
      if (low) face1(x, q, 128, 168, q.img ? 92 : 86);
      else face1(x, q, 128, 128, q.img ? 148 : 150);
    });
  const av = p => {
    const one = (q, c) => `<span class="pf-av ${c || ''}" style="--pfc:${q.c};--pfo:${q.oc}">${q.ic ? sv(q.ic) : `<span class="pf-avl">${esc(q.lt)}</span>`}</span>`;
    return p.mem && p.mem.length > 1
      ? `<span class="pf-av pf-avt" style="--pfc:${p.c}">${p.mem
          .slice(0, 4)
          .map(q => one(q, 'pf-avm'))
          .join('')}</span>`
      : one((p.mem && p.mem[0]) || p);
  };
  const maskC = () => cv0(440, 200, x => MSK(x, 220, 100, 3.3, 0, 0));
  const tex = c => {
    const t = new TR.CanvasTexture(c);
    t.colorSpace = TR.SRGBColorSpace;
    t.anisotropy = 16;
    return t;
  };
  const glowC = () =>
    cv0(128, 128, x => {
      const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.25, 'rgba(255,255,255,.45)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, 128, 128);
    });
  const GOLD = ['#ffb80f', '#d5deea', '#e07f3a'];
  // a passagem do auge, em segundos antes e depois da troca: as peças explodem do meio das torres para fora
  const WD = [0.2, 0.4],
    GP = 2.7;
  /* medir e quebrar nomes: nunca no meio da palavra */
  const mcx = document.createElement('canvas').getContext('2d'),
    mw = (t, f, w = 800) => {
      mcx.font = `${w} 100px "${f}",sans-serif`;
      return mcx.measureText(t).width / 100;
    };
  const two = (t, min) => {
    const p = t.split(' ');
    if (p.length < 2 || t.length < min) return [t];
    let b = null;
    for (let i = 1; i < p.length; i++) {
      const q = [p.slice(0, i).join(' '), p.slice(i).join(' ')],
        m = Math.max(q[0].length, q[1].length);
      if (!b || m < b.m) b = { q, m };
    }
    return b.q;
  };
  class Label {
    // z = pontos da imagem por unidade da cena; um = placa e corpo numa imagem só (sem 3D)
    constructor(nm, c, z, um) {
      const cv = (w, h) => {
        const e = document.createElement('canvas');
        e.width = Math.round(w * z);
        e.height = Math.round(h * z);
        return e;
      };
      this.col = c;
      this.z = z;
      this.um = um;
      if (um) {
        this.c = cv(PW, BH);
        const x = (this.x = this.c.getContext('2d'));
        x.save();
        x.beginPath();
        x.roundRect(0, 0, PW * z, PH * z, 0.07 * z);
        x.clip();
        plate(x, z, nm, c);
        x.restore();
        x.fillStyle = '#ffc83d';
        x.fillRect(0.035 * z, PH * z, (PW - 0.07) * z, TR0 * z);
        x.translate(((PW - BW) / 2) * z, (PH + TR0) * z);
        x.beginPath();
        x.roundRect(0, 0, BW * z, BB * z, [0, 0, 0.08 * z, 0.08 * z]);
        x.clip();
      } else {
        this.p = cv(PW, PH);
        plate(this.p.getContext('2d'), z, nm, c);
        this.c = cv(BW, BB);
        this.x = this.c.getContext('2d');
      }
      this.set(0, 1);
    }
    set(v, k) {
      k = Math.round(k * 50) / 50;
      if (this.v === v && this.k === k) return false;
      this.v = v;
      this.k = k;
      body(this.x, this.z, this.col, v, k);
      return true;
    }
  }
  /* ---------- a final ---------- */
  const MET = ['linear-gradient(#ffe58a,#e79a12)', 'linear-gradient(#fff,#a9b0bd)', 'linear-gradient(#ffc08a,#b8622a)'],
    CROWN = '<svg class="pf-dqw" viewBox="0 0 64 44" aria-hidden="true"><path d="M6 40 2 12l15 12L32 3l15 21 15-12-4 28z" fill="#ffc928" stroke="#a86400" stroke-width="3" stroke-linejoin="round"/><path d="M8 34h48" stroke="#fff0b0" stroke-width="4" stroke-linecap="round"/><circle cx="32" cy="24" r="4" fill="#ff4f7d"/></svg>';
  const some = (l, max = 3) => (l.length > max ? `${l.slice(0, max - 1).join(', ')} e mais ${l.length - max + 1}` : l.join(', ').replace(/, ([^,]*)$/, ' e $1'));
  const rg = (c, a) => `rgba(${[1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)).join(',')},${a})`;
  /* ---------- a final ----------
   host = a caixa que ela ocupa; D = dados (pfData, no app.js);
   o = {tv: Telão (ninguém toca), q: nível mais alto permitido, slow: TV em Modo Desempenho, calm: movimento reduzido, pad: margem de
   segurança da TV em %, snd: {tone, noise} ou null, start: performance.now() em que a final começou, pick(id): tocou numa pessoa,
   level(q): o nível desceu, from(): {lock, faces, rect} da tela que está à vista (a final nasce dela) ou null, past(): a luz cobriu tudo} */
  class Show {
    constructor(host, D, o) {
      this.host = host;
      this.D = D;
      this.o = o;
      this.raf = 0;
      this.GLs = {};
      this.lv = null;
      this.lo = 0;
      this.t0 = o.start + 2900;
      this.tb = 0;
      this.from = o.from || null; // a tela do jogo ainda está à vista, por baixo
      this.pg = 0; // celular: a tela de destaques está aberta
    }
    level() {
      const n = navigator;
      if (this.lv == null) this.lv = !TR ? 0 : (n.deviceMemory && n.deviceMemory <= 2) || n.hardwareConcurrency <= 2 || /CrKey/.test(n.userAgent) ? 1 : 2;
      this.lv = Math.min(this.lv, this.o.calm ? 0 : this.o.q);
      if (this.lv)
        try {
          this.gl(this.lv);
        } catch (_) {
          this.lv = 0;
        }
      return this.lv;
    }
    gl(q) {
      if (this.GLs[q]) return this.GLs[q];
      const R = new TR.WebGLRenderer({ antialias: q > 1, alpha: true, powerPreference: 'high-performance' });
      R.toneMapping = TR.NoToneMapping;
      R.shadowMap.enabled = q > 1;
      R.shadowMap.type = TR.PCFSoftShadowMap;
      // a placa de vídeo largou o desenho (memória, app em segundo plano): segue sem 3D
      R.domElement.addEventListener('webglcontextlost', e => {
        e.preventDefault();
        if (this.dead) return;
        this.lv = this.o.q = 0;
        setTimeout(() => this.dead || this.build(), 0);
      });
      return (this.GLs[q] = R);
    }
    /* o palco tem medida própria e é ampliado até encher a caixa: deitado (TV, computador) parte de 1280 x 720; em pé, da largura de um celular */
    size() {
      const w = this.host.clientWidth,
        h = this.host.clientHeight,
        tv = (this.tv = w / h > 1.15 && (this.o.tv || w >= 700)),
        k = (this.k = tv ? Math.max(this.o.tv ? 0.2 : 0.72, Math.min(w / 1280, h / 720)) : Math.max(this.o.tv ? 0.2 : 1, Math.min(w / 400, h / 700)));
      // celular em pé: o pódio em 3D fica sozinho e um botão leva aos destaques, noutra tela, em 2D
      this.sep = !tv && !this.o.tv;
      this.W = Math.round(w / k);
      this.H = Math.round(h / k);
      this.hw = w;
      this.hh = h;
    }
    build() {
      let q = this.level();
      const D = this.D,
        w = (this.w = W[this.D.g]),
        n = D.n;
      this.clear();
      this.size();
      this.q = q;
      const box = (this.box = document.createElement('div'));
      box.className = 'pf-in' + (this.o.tv ? ' pf-tv' : '') + (this.tv ? ' pf-wide' : '');
      box.style.cssText = `width:${this.W}px;height:${this.H}px;transform:scale(${this.k})`;
      this.host.append(box);
      const r = (this.root = document.createElement('div'));
      r.className = 'pf-fn';
      w.sky.forEach((c, i) => r.style.setProperty('--pfs' + i, c));
      r.style.setProperty('--pfrz', Math.hypot(this.W, this.H) * 1.1 + 'px');
      r.style.setProperty('--pfg', D.c1);
      box.append(r);
      this.el = (c, h = '', s = '') => {
        const e = document.createElement('div');
        e.className = 'pf-ab ' + c;
        e.innerHTML = h;
        e.style.cssText = s;
        r.append(e);
        return e;
      };
      this.g1 = D.c1;
      this.g2 = D.c2;
      this.tanh = (Math.tan((21 * Math.PI) / 180) * this.W) / this.H;
      this.K = Math.ceil((n > 8 ? 11 : 9) / w.h);
      this.npr = q > 1 ? (this.tv ? 42 : 30) : q ? 16 : 10;
      this.ncf = q > 1 ? 240 : q ? 110 : 70;
      // sorteios fixos: a mesma cena em todos os aparelhos e a cada redesenho
      const rd = rng(11),
        V = w.pc.length,
        tot = (this.tot = n * this.K + this.npr);
      this.pv = Array.from({ length: tot }, (_, i) => {
        const t = Math.floor(i / this.K),
          k = i % this.K;
        return i < n * this.K ? (t * 5 + k * [7, 11, 13, 17][t % 4]) % V : (i * 7) % V;
      });
      this.ob = Array.from({ length: n * this.K }, () => [rd() * 6.283, rd(), rd(), rd() * 3 - 1.5]);
      this.pj = Array.from({ length: tot }, () => [(rd() - 0.5) * 0.34, (rd() - 0.5) * 0.06, (rd() - 0.5) * 0.06]);
      this.pp = Array.from({ length: this.npr }, () => {
        const s = rd() < 0.5 ? -1 : 1;
        return {
          x: s * (3.6 + rd() * 7),
          y: rd(),
          z: -3 - rd() * 9,
          s: 0.6 + rd() * 0.9,
          a: rd() * 6,
          b: rd() * 6,
          v: 0.2 + rd() * 0.5,
          fx: s * (4.6 + rd() * 8),
          fy: rd() * 8 + 0.4,
          fz: -8 - rd() * 8,
        };
      });
      this.cd = Array.from({ length: this.ncf }, (_, i) => ({
        s: i % 2 ? 1 : -1,
        vx: 0,
        k: 1 + rd() * 5.5,
        vy: 7 + rd() * 7,
        vz: (rd() - 0.65) * 5,
        w: 4 + rd() * 9,
        p: rd() * 6,
        d: rd() * 0.35,
        ax: rd() * 6.283,
      }));
      this.cd.forEach(c => {
        c.vx = -c.s * c.k;
      });
      this.cc = [this.g1, this.g2, '#ffffff', '#ffd24a', ...w.pc.map(p => p[0])];
      this.times();
      // as peças da passagem: uma grade solta, um pouco maior que a tela
      {
        const N = q > 1 ? (this.tv ? 84 : 48) : q ? (this.tv ? 44 : 30) : this.tv ? 40 : 28,
          a = this.W / this.H,
          X = 1.12,
          Y = 1.12,
          cl0 = Math.max(2, Math.round(Math.sqrt((N * X * a) / Y))),
          rw = Math.ceil(N / cl0),
          z = Math.sqrt((4 * X * a * Y) / (cl0 * rw)),
          r = rng(29);
        this.wc = mx(w.sky[0], w.sky[1], 0.55);
        this.wps = Array.from({ length: cl0 * rw }, (_, i) => {
          const c = i % cl0,
            l = Math.floor(i / cl0),
            d = 3.6 + r() * 3.6,
            u = ((c + 0.5 + (l % 2 ? 0.25 : -0.25)) / cl0) * 2 - 1,
            y = ((l + 0.5) / rw) * 2 - 1;
          return { x: X * u + ((r() - 0.5) * z * 0.5) / a, y: Y * y + (r() - 0.5) * z * 0.5, d, k: 1.12 - ((d - 3.6) / 3.6) * 0.12, s: z * (1.25 + r() * 0.35), v: Math.floor(r() * V), a: (r() - 0.5) * 1.5 + 0.5, b: (r() - 0.5) * 1.6, c: (r() - 0.5) * 1.4, e: (r() - 0.5) * 3, f: (r() - 0.5) * 4 };
        }).sort((a, b) => b.d - a.d);
      }
      this.lbs = D.rows.map(r => new Label(r.nm, r.c, r.rk === 1 ? 560 : q > 1 ? 380 : 260, !q));
      if (!q) this.rays = this.el('pf-rays');
      q ? this.b3() : this.b2();
      this.hud();
      this.trB();
      // desenha o pódio uma vez, sem mostrar: o que só aparece no fim (palco, coroa, confetes) é preparado agora, não no meio do salto
      if (q) {
        const a = (performance.now() - this.t0) / 1000;
        if (a < this.T.Tc) for (const x of [this.T.Tc + this.OP + 2, this.T.Tx, this.from ? 0 : a]) this.r3(x, this.state(x));
      }
      r.onclick = e => this.tap(e);
      return this;
    }
    tap(e) {
      if (this.o.tv || e.target.closest('button,.pf-dq,.pf-cl')) return;
      if (this.t < this.T.Tc - 0.2) {
        this.skT = this.t + 3;
        return;
      } // no meio da revelação, o toque só mostra o botão de pular
      if (this.t < this.T.Tc + 2.2) return;
      const b = this.root.getBoundingClientRect(),
        X = (e.clientX - b.left) / this.k,
        Y = (e.clientY - b.top) / this.k;
      let g = -1,
        d = 64;
      this.S.P.forEach((o, i) => {
        const p = this.S.pr(o.x, o.h + (i < 3 ? -0.1 : 0.4 * o.s), o.z),
          q = Math.hypot(p[0] - X, (p[1] - Y) * 0.7);
        if (q < d) {
          d = q;
          g = i;
        }
      });
      if (g >= 0) this.o.pick(this.D.rows[g].pv);
    }
    skip() {
      this.t0 -= Math.max(0, this.T.Tx - 0.7 - this.t) * 1000;
      this.sn = this.T.Tx - 0.65;
    }

    clear() {
      this.trX();
      this.box?.remove();
      this.box = null;
      this._tr = undefined;
      this.hop = [];
    }
    /* ---------- tempos e lugares: iguais nas três versões ---------- */
    times() {
      const { D, tv, w } = this,
        R = D.rows,
        n = D.n,
        gs = [];
      R.slice()
        .reverse()
        .forEach(r => {
          const l = gs[gs.length - 1];
          l && l.s === r.s ? l.ix.push(R.indexOf(r)) : gs.push({ f: r.f, s: r.s, ix: [R.indexOf(r)] });
        });
      const m = gs.length,
        tie = gs[m - 1].ix.length > 1,
        fin = tie ? gs[m - 1].ix : [...gs[m - 1].ix, ...gs[m - 2].ix],
        nd = m - (tie ? 1 : 2),
        T0 = 3.6;
      let t = T0,
        h = 2.2;
      for (let i = 0; i < nd; i++) {
        const left = nd - 1 - i;
        t += left < 3 ? 1.5 : cl(6 / Math.max(1, nd - 3), 0.55, 1.2);
        h += left < 3 ? 1 : 0.7;
        gs[i].t = t;
        gs[i].h = h;
      }
      const Td = t + (nd ? 1.4 : 0.2),
        Ts = Td + 2.6;
      gs.slice(nd).forEach(g => {
        g.t = Ts;
        g.h = h + 3;
      });
      const Tb = Ts + (tie ? 1.35 : 0.6),
        // a corrida (Tb a Tx) só ganha força: no auge (Tx) vem a revelação, sem pausa antes, e a coroação (Tc).
        // A câmera roda em volta das duas e tudo acelera até o último instante. No auge (Tx) uma passagem curta cobre a tela (wipe): a cena
        // troca escondida atrás dela, e quem venceu já está ali, no alto, despencando
        Tx = Tb + 4.6,
        Tc = Tx;
      // da coroação até quem venceu tocar o pódio, e até a câmera abrir e os outros subirem
      this.LD = 0.85;
      this.OP = this.LD + 0.95;
      // quando os pontos, parados desde a largada, mudam
      const Tv = Tc + this.LD;
      this.gs = gs;
      this.T = { T0, Td, Ts, Tb, Tx, Tc, Tv, tie, fin, nd, hd: h, END: Tc + 8.6, Tp: Tc + (this.sep ? 4.2 : 4.9), T1: 1.95 };
      this.gr = R.map((_, i) => gs.find(g => g.ix.includes(i)));
      // a corrida inteira sai de duas contas, somadas aqui de 5 em 5 ms: quanto as torres subiram e em que ponto da troca de liderança
      // estão. Torres, câmera, inclinação, riscos e sons leem as mesmas duas, então nada anda fora do ritmo dos outros
      this.run = [[0, 0]];
      for (let v = 0, a = 0, b = 0; v < Tc - Tb + 1; v += 0.005) {
        const k = this.vel(Tb + v);
        this.run.push([(a += 26 * k * 0.005), (b += (1.5 + 3 * k * k) * 0.005)]);
      }
      // fileiras em degraus: ninguém tampa ninguém
      const cols = tv ? (n <= 8 ? n : 8) : n <= 3 ? n : n <= 8 ? Math.ceil(n / 2) : 4,
        rows = (this.rows = Math.ceil(n / cols)),
        sx = tv ? 1.62 : 1.52,
        dz = 3.25;
      this.pos = [];
      R.map((x, i) => [x.o, i])
        .sort((a, b) => a[0] - b[0])
        .forEach(([, i], k) => {
          const rw = Math.floor(k / cols),
            c = Math.min(cols, n - rw * cols);
          this.pos[i] = [((k % cols) - (c - 1) / 2) * sx, (rw - (rows - 1) / 2) * dz];
        });
      const ord = fin.slice().sort((a, b) => this.pos[a][0] - this.pos[b][0]);
      this.dl = ord;
      // sorteio igual em todo aparelho, que não diz quem venceu: para que lado a câmera gira
      this.fk = ord[Math.floor(rng(R.reduce((a, x) => (a * 31 + x.nm.length * 7 + Math.abs(x.f) * 13 + x.nm.charCodeAt(0)) % 99991, 7))() * ord.length)];
      this.duel = {};
      ord.forEach((i, k) => (this.duel[i] = [(k - (ord.length - 1) / 2) * (tv ? 3 : 1.9), 0]));
      const px = tv ? 1.64 : 1.52,
        c1 = Math.max(3, Math.round(1.9 / w.h)),
        c2 = tie ? c1 : Math.max(2, Math.round(1.15 / w.h)),
        c3 = Math.max(1, Math.min(c2 - 1, Math.round(0.5 / w.h))),
        ps = (this.pps = w.h > 0.7 ? 0.8 : 0.96);
      this.pc = [c1, c2, c3];
      this.pod = [0, 1, 2].map(i => ({ x: [0, -px, px][i] + (n === 2 ? px / 2 : 0), h: this.pc[i] * w.h * ps + BH }));
      // o meio de quem venceu na disputa e no pódio, e a distância da câmera na coroação
      const wi = R.map((_, i) => i).filter(i => R[i].rk === 1),
        md = l => (Math.min(...l) + Math.max(...l)) / 2;
      this.wx = [md(wi.map(i => this.duel[i][0])), md(wi.filter(i => i < 3).map(i => this.pod[i].x))];
      // o giro: duas voltas, até as duas ficarem lado a lado de novo, sem ninguém na frente, e a velocidade com que chega à troca
      this.gz = (this.fk === ord[0] ? 1 : -1) * 12.566;
      this.gw = (this.gz * GP) / (Tx - Tb - 0.5);
      this.cw = tie ? (wi.length > 2 ? 9.5 : 6.8) : 4.8;
      const nr = n - 3;
      this.aud = i => {
        const k = i - 3,
          c0 = tv ? nr : Math.min(7, nr),
          row = Math.floor(k / c0),
          c = Math.min(c0, nr - row * c0),
          s = Math.min(tv ? 0.62 : 0.6, ((tv ? 8.6 : 4.3) / c0) * 0.86);
        return { x: ((k % c0) - (c - 1) / 2) * s * 1.16, z: tv ? 3 + row * 0.8 : 2.95 + row * 0.72, s: s * 0.95 };
      };
      const e = (this.ev = []);
      e.push(
        // com cadeado, ele se debate; sem cadeado, o vento da roda das pessoas
        ...((this.from ? this.from().lock : D.last.seal) ? [[-2.15, () => tone(420, 0.07, 0.1, 'triangle')], ...[0, 1, 2, 3].map(i => [-1.95 + i * 0.11, () => noise(0.05, 0.12, 3200, 1800)])] : [[-2.4, () => noise(0.95, 0.16, 500, 2800)], [-2.1, () => tone(330, 0.5, 0.05, 'triangle', 160)]]),
        [
          -1.5,
          () => {
            noise(0.1, 0.25, 4200, 900);
            tone(988, 0.5, 0.09, 'triangle');
            tone(1319, 0.7, 0.08, 'triangle', 0, 0.08);
          },
        ],
        [-1.4, () => S.rise(1.3)],
        [0.42, () => S.boom(0.7)],
        [0.74, () => S.boom(1.05)],
        [1.9, () => noise(1, 0.22, 500, 3600)],
        ...Array.from({ length: 8 }, (_, i) => [2.35 + i * 0.1, () => S.tick(i)]),
      );
      gs.slice(0, nd).forEach((g, i) => e.push([g.t, () => S.stop(i)]));
      for (let i = 0; i < (Td - T0) / 0.17; i++) e.push([T0 + i * 0.17, () => S.tick((i % 12) + Math.floor(i / 8))]);
      // as duas sobem devagar e juntas: o coração acelera
      [0.3, 1.05, 1.7, 2.25].forEach(q => e.push([Td + q, S.beat]));
      for (let i = 0; i < 12; i++) e.push([Td + 0.3 + i * 0.18, () => S.tick(10 + i)]);
      e.push(
        [Ts, () => S.boom(0.6)],
        [Ts + 0.35, S.beat],
        [Tb, () => S.climb(Tx - Tb, Math.min(3, fin.length))],
        // cada vez que uma passa a outra
        ...this.run.flatMap((q, i, a) => (i && i * 0.005 < Tx - Tb - 0.2 && Math.floor(q[1] / Math.PI) > Math.floor(a[i - 1][1] / Math.PI) ? [[Tb + i * 0.005, () => S.zip(i * 0.004)]] : [])),
        // o coração dispara junto
        ...[1, 1.75, 2.4, 2.95, 3.4, 3.8, 4.15].map(q => [Tb + q, S.beat]),
        [Tx - WD[0], () => S.wipe(...WD)],
        [Tx + 0.2, () => S.fall(this.LD - 0.2)],
        [Tc + this.LD, S.win],
        [Tc + this.LD + 0.63, S.ding],
      );
      if (this.q) for (let i = 0; i < 4; i++) e.push([Tc + this.LD + 1.1 + i * 0.8, S.pop]);
      this.hx = D.aw;
      if (!this.sep) this.hx.forEach((a, i) => {
        const at = this.T.Tp + 0.45 + i * (tv ? 0.9 : 0.45);
        e.push([at, () => tone(880 * 1.12 ** i, 0.5, 0.06, 'sine')]);
        (a.ix.length ? a.ix : R.map((_, j) => j)).forEach((j, q) => this.hop.push([at + 0.1 + q * 0.06, j]));
      });
      if (w.mask) {
        R.forEach((_, i) =>
          e.push([
            0.14 + i * 0.05,
            () => {
              noise(0.05, 0.08, 2600, 900);
              tone(260 + i * 30, 0.09, 0.06, 'triangle', 520);
            },
          ]),
        );
        gs.forEach(g => e.push([g.t < Ts ? g.t + 0.12 : Tc + 0.34, () => noise(0.35, 0.2, 3000, 300)]));
      }
    }
    // a passagem que limpa a tela, de -1 (começa) a 1 (acabou); em 0, no auge, ela cobre tudo
    wipe(t) {
      const q = t - this.T.Tx,
        v = q / WD[+(q >= 0)];
      return v > -1 && v < 1 ? { v } : null;
    }
    // uma peça da passagem: lugar na tela (-1 a 1 nos dois eixos), giro e tamanho
    wpc(q, { v }) {
      // nasce miúda no meio das torres, cresce até bater na lente e sai para fora, abrindo a tela a partir do centro
      const g = v < 0 ? Math.exp(2.4 * v) : 1,
        o = Math.max(0, v) * 3.1 * q.k,
        a = Math.atan2(q.y, q.x + 0.001);
      return [q.x * g + Math.cos(a) * o, q.y * g + Math.sin(a) * o, q.a + v * q.e, q.b + v * q.f, q.c + v * q.e * 0.6, v < 0 ? g : 1 + 0.5 * v];
    }
    // velocidade da corrida (0 a 1): arranca e ganha força até o último instante, cada vez mais (curva que se acalma no fim tira a tensão)
    vel(t) {
      const { Tb, Tx } = this.T;
      return sg(t, Tb, 0.9, E.ss) * lp(0.4, 1, sg(t, Tb + 0.3, Tx - Tb - 0.3) ** 2.4) * (1 - sg(t, Tx, 0.5, E.s));
    }
    at(t, j) {
      const v = cl((t - this.T.Tb) / 0.005, 0, this.run.length - 1.001),
        i = Math.floor(v);
      return lp(this.run[i][j], this.run[i + 1][j], v - i);
    }
    // quanto as torres da disputa já subiram, igual para elas e para a câmera
    up(t) {
      return this.at(t, 0);
    }
    // quem está na frente: vai de um lado para o outro sem parar
    ph(t) {
      return this.at(t, 1);
    }
    // o giro no ar de quem venceu: de frente no alto, para a mesa ver quem é, e girando na queda
    spin(t) {
      return 6.2832 * sg(t, this.T.Tc + this.LD * 0.35, this.LD * 0.65 + 0.12, E.s);
    }
    F(t) {
      const { gs, T } = this;
      if (t < T.T0) return 2.2;
      let a = T.T0,
        h = 2.2;
      for (let i = 0; i < T.nd; i++) {
        const g = gs[i];
        if (t < g.t) {
          const x = (t - a) / (g.t - a);
          return lp(h, g.h, x * 0.6 + E.s(x) * 0.4);
        }
        a = g.t;
        h = g.h;
      }
      if (t < T.Td) return h;
      return h + 3 * sg(t, T.Td + 0.1, 2.4, E.s);
    }
    score(t) {
      const { gs, T, D } = this,
        s0 = D.inv ? gs[0].f + 3 : 0;
      let a = T.T0,
        f = s0;
      if (t < a) return s0;
      for (let i = 0; i < gs.length; i++) {
        const g = gs[i],
          b = i < T.nd ? g.t : T.Ts;
        if (i === T.nd && !T.tie) a = T.Td;
        if (t < b) return lp(f, g.f, i < T.nd ? (t - a) / (b - a) : cl((this.F(t) - T.hd) / 3));
        f = g.f;
        a = b;
        if (i >= T.nd) return f;
      }
      return f;
    }
    frame(ix, duel) {
      // enquadra as torres que ainda sobem
      const p = ix.map(i => (duel ? this.duel[i] : this.pos[i])),
        xs = p.map(q => q[0]),
        zs = p.map(q => q[1]),
        x0 = Math.min(...xs),
        x1 = Math.max(...xs),
        z0 = Math.min(...zs),
        z1 = Math.max(...zs),
        el = z1 > z0 ? (this.tv ? 0.5 : 0.66) : 0.2,
        tv = this.tv;
      return {
        x: (x0 + x1) / 2,
        z: (z0 + z1) / 2,
        el,
        d: Math.max(((x1 - x0) / 2 + (tv ? 1.75 : 1) + (this.rows > 2 ? 0.75 : 0)) / this.tanh + (z1 - z0) / 2, ((z1 - z0) * Math.sin(el) + (tv ? 4.3 : 5)) / 2 / 0.384 + (z1 - z0) * 0.3),
        dy: tv ? -0.55 : this.D.n > 8 ? -1.7 : -0.75,
      };
    }
    state(t) {
      const { T, D, tv, w } = this,
        R = D.rows,
        n = D.n,
        fin = t >= T.Tc,
        u = t - T.Tc,
        F = this.F(t),
        pn = (this.pn = tv || this.sep ? 0 : sg(t, T.Tp, 0.9, E.io)),
        L = [],
        s = { fin, u, F, pn, P: L, shake: 0 };
      const hit = (a, k) => {
        const q = t - a;
        if (q > 0 && q < 0.7) s.shake += k * Math.exp(-q * 7);
      };
      if (this.q) {
        hit(0.42, 0.05);
        hit(0.74, 0.12);
        this.gs.slice(0, T.nd).forEach(g => hit(g.t, 0.05));
        hit(T.Tx, 0.16);
        hit(T.Tc + this.LD, 0.3);
      }
      R.forEach((r, i) => {
        const g = this.gr[i],
          win = r.rk === 1,
          o = { i, x: 0, z: 0, h: 0, s: t < -0.03 ? 0 : 1, ps: 1, ty: 0, sy: 1, ry: 0, rz: 0, dim: 0, cnt: this.K, lead: T.fin.includes(i), bk: fin ? +(i < 3) : sg(t, 2.25 + (i % 8) * 0.05, 0.45, E.b) };
        L.push(o);
        if (!fin) {
          let p = this.pos[i],
            h = t >= g.t ? g.h : F;
          const q = t - g.t;
          if (q > 0 && q < 1 && !o.lead) h -= 0.2 * Math.exp(-q * 6) * Math.cos(q * 26);
          const d = this.duel[i],
            k = d ? sg(t, T.Td - 0.7, 1.2, E.io) : 0;
          if (d) p = [lp(p[0], d[0], k), lp(p[1], d[1], k)];
          if (o.lead && t > T.Tb - 0.45) {
            const k = this.dl.indexOf(i);
            h -= 0.4 * sg(t, T.Tb - 0.45, 0.45, E.s) * (1 - sg(t, T.Tb, 0.35, E.s));
            h += this.up(t);
            // uma passa a outra várias vezes, e a ordem não diz nada sobre quem venceu
            h += sg(t, T.Tb + 0.15, 0.8, E.s) * lp(0.2, 0.85, this.vel(t)) * Math.sin(this.ph(t) + (k * 6.283) / this.dl.length);
            o.rn = this.up(t);
          }
          o.x = p[0];
          o.z = p[1];
          o.h = h;
          if (!o.lead && q > 0) {
            o.dim = sg(q, 0.3, 0.4);
            if (g.t < T.Ts) o.h = h - 11 * sg(q, 0.5, 0.75, E.i);
          }
          if ((q < 0 || o.lead) && t > T.T0) o.ty = Math.abs(Math.sin(t * 6 + i * 1.7)) * 0.06 * (1 - sg(t, T.Tb - 0.5, 0.4));
          if (t < T.T0)
            o.ty =
              Math.sin(t * 3.2 + i * 1.3) * 0.07 * sg(t, 0.1, 0.4) * (1 - sg(t, 2.2, 0.3)) +
              [0.42, 0.74].reduce((a, b) => a + (t > b ? 0.32 * Math.exp(-(t - b) * 6) * Math.sin(Math.min(3.14, (t - b) * 9)) : 0), 0) -
              0.12 * sg(t, 2.6, 0.08) * (1 - sg(t, 2.68, 0.25, E.o));
          if (q > 0 && q < 1.4 && !o.lead) o.rz = 0.3 * Math.sin(q * 13) * Math.exp(-q * 3);
          if (o.lead && t > T.Ts) o.rz = (o.lean || 0) + Math.sin(t * 31 + i * 2) * (0.03 * sg(t, T.Ts, 0.5) * (1 - sg(t, T.Tb, 0.4)) + 0.02 * this.vel(t));
        } else if (i < 3) {
          const p = this.pod[i];
          o.x = p.x;
          o.h = p.h + 0.12;
          o.cnt = this.pc[i];
          o.ps = this.pps;
          o.cap = 1;
          o.s = i && !win ? 1 : 1.16;
          if (win) {
            const q = u - this.LD;
            const y = sg(u, 0, this.LD);
            // aparece no ponto mais alto, quase parado, e cai cada vez mais depressa
            o.ty = 6 * (1 - ((y - 0.12) / 0.88) ** 2);
            o.ry = this.spin(t);
            if (q > 0) o.sy = 1 - 0.28 * Math.exp(-q * 8) * Math.cos(q * 22);
            if (q > 1.2) o.ty += Math.max(0, Math.sin(u * 4.2 + i)) * 0.1;
          } else {
            // o 2º e o 3º só sobem do chão do palco quando a câmera abre: a primeira imagem é só de quem venceu
            const r = u - this.OP - (i - 1) * 0.22;
            o.ty = Math.max(0, Math.sin(u * 5 + i * 1.7)) * 0.09 * sg(r, 0.6, 0.4);
            o.h = lp(-1.3, o.h, sg(r, 0, 0.6, E.b));
            if (r <= 0) o.s = o.cnt = o.bk = 0;
          }
        } else {
          const a = this.aud(i);
          o.x = a.x;
          o.z = a.z;
          const r = sg(u, this.OP + 0.3 + (i - 3) * 0.05, 0.45, E.b);
          o.s = a.s * r;
          o.ps = a.s * 0.94 * r;
          o.cnt = +(r > 0);
          o.h = w.h * o.ps - 0.34;
          o.ty = Math.max(0, Math.sin(u * (5 + (i % 3) * 0.6) + i * 1.7)) * 0.24 * a.s;
          o.rz = Math.sin(u * 4 + i) * 0.1;
        }
        if (fin)
          for (const [a, j] of this.hop)
            if (j === i && t > a && t < a + 0.75) {
              const v = (t - a) / 0.75;
              o.ty += Math.sin(v * 3.14) * 0.62 * o.s;
              o.ry += E.io(v) * 6.283;
            }
      });
      // câmera
      let c;
      if (!fin) {
        let f = this.frame(R.map((_, i) => i));
        this.gs.slice(0, T.nd).forEach((g, j) => {
          if (t > g.t) {
            const al = R.map((_, i) => i).filter(i => this.gr[i].t > g.t + 0.01),
              k = sg(t, g.t + 0.3, 0.95, E.s),
              b = this.frame(al);
            f = { x: lp(f.x, b.x, k), z: lp(f.z, b.z, k), el: lp(f.el, b.el, k), d: lp(f.d, b.d, k), dy: lp(f.dy, b.dy, k) };
          }
        });
        const kd = sg(t, T.Td - 0.7, 1.3, E.io);
        if (kd) {
          const b = this.frame(T.fin, 1);
          f = { x: lp(f.x, b.x, kd), z: lp(f.z, b.z, kd), el: lp(f.el, 0.13, kd), d: lp(f.d, Math.max(b.d, tv ? 8 : 0), kd), dy: lp(f.dy, tv ? -0.5 : -1, kd) };
          f.d *= 1 - 0.1 * sg(t, T.Td + 0.6, T.Tb - T.Td - 0.6, E.s);
          // tela baixa com a pergunta em duas linhas: a câmera sobe o bastante para as fichas ficarem embaixo dela
          const cb = this.H / (2 * f.d * Math.tan((21 * Math.PI) / 180));
          f.dy += kd * Math.max(0, 1.65 - f.dy - (this.H / 2 - this.hqb - 6) / cb);
        }
        const op = 1 - sg(t, 2.75, 1.15, E.io),
          od = tv ? 11 : 3.4 / this.tanh + 1.5 + Math.max(0, this.rows - 2) * 1.4;
        const th = (tv ? 0.16 : 0.2) * Math.sin((t - 3) * 0.5) * (1 - kd) * (1 - op) + op * -0.12 * (1 - sg(t, 0, 2.6, E.o));
        f = { x: lp(f.x, 0, op), z: lp(f.z, 0, op), el: lp(f.el, 0.16, op), d: lp(f.d, od * lp(1.25, 1, sg(t, 0, 1.5, E.o)), op), dy: lp(f.dy, tv ? 1.5 : 1.75, op) };
        let y = (t < T.T0 ? 2.2 : F) + f.dy,
          fov = 42;
        c = { lx: f.x, ly: y, lz: f.z, x: f.x + Math.sin(th) * f.d * Math.cos(f.el), y: y + Math.sin(f.el) * f.d, z: f.z + Math.cos(th) * f.d * Math.cos(f.el), fov, off: 0, roll: 0 };
        if (t > T.Tb) {
          // (sem 3D as peças são figuras de frente: a câmera desce menos, senão a ficha tampa o nome)
          // a perseguição: as torres disparam e a câmera fica para trás, no pé delas, olhando para cima. Ela corre atrás, cada vez mais perto,
          // e tomba para o lado de quem está na frente, cada vez mais
          let tr = this.vel(t) ** 2 * (this.q ? 1 : 0.4);
          const v = t - T.Tb,
            k = this.vel(t),
            g = sg(v, 0, 1.15, E.ss),
            tp = F + this.up(t),
            cp = sg(v, 0.7, T.Tx - T.Tb - 0.7, E.s),
            sw = Math.sin(this.ph(t) - 0.55),
            b0 = sg(v, 0, 1, E.ss),
            by = tp + f.dy,
            a = lp(by + Math.sin(f.el) * f.d, tp - lp(8.2, 3.7, cp) * (this.q ? 1 : 0.12), g),
            fl = F - 1.4,
            mix = (o, w) => Object.keys(o).forEach(j => (c[j] = lp(c[j], o[j], w)));
          Object.assign(c, {
            lx: f.x + sw * 0.3 * g,
            ly: lp(by, tp - 0.2, g),
            x: lp(f.x + Math.sin(0.16 * b0) * f.d, f.x + sw * (tv ? 1.9 : 0.95), g),
            y: (a + fl + Math.sqrt((a - fl) ** 2 + 0.6 * b0)) / 2,
            z: lp(f.z + f.d * lp(1, 1.12, b0), f.z + (tv ? lp(6, 4.6, cp) : lp(5.4, 4.2, cp)) * (this.q ? 1 : 1.55), g),
            fov: lp(42, tv ? 64 : 74, g) + 14 * k * k * g,
            roll: g * lp(0.2, 0.4, cp) * Math.sin(this.ph(t) - 0.35),
          });
          if (this.q) {
            // roda em volta das duas, cada vez mais depressa, chega mais perto e abre a lente: nada se acalma antes da troca
            const x = sg(t, T.Tb + 0.5, T.Tx - T.Tb - 0.5),
              az = this.gz * x ** GP,
              d = lp(tv ? 9 : 8, Math.max(...T.fin.map(i => Math.abs(this.duel[i][0]))) + (tv ? 3.4 : 3.75), x * x),
              w = sg(v, 0.5, 1.6, E.ss);
            s.az = az;
            s.aw = w;
            mix({ lx: f.x, ly: tp + 0.3, x: f.x + Math.sin(az) * d, y: tp + 0.3 - lp(2.4, 1.5, x * x), z: f.z + Math.cos(az) * d, fov: lp(58, tv ? 74 : 80, x ** 3), roll: -Math.sign(this.gz) * 0.42 * x ** 3 }, w);
          }
          tr *= 1 + 1.2 * k ** 6;
          c.x += tr * 0.035 * (Math.sin(t * 27) + Math.sin(t * 39 + 2));
          c.y += tr * 0.035 * (Math.sin(t * 31 + 1) + Math.sin(t * 43));
          c.roll += tr * 0.008 * Math.sin(t * 23);
        }
      } else {
        // primeiro só quem venceu, de perto, do ar até o pódio; depois a câmera abre e os outros aparecem
        const q = sg(u, this.OP - 0.25, 1.9, E.io),
          h = this.pod[0].h,
          nr = n - 3,
          D0 = (tv ? 12.6 : (n === 2 ? 12 : 13.6) * (this.H < 600 ? 1.08 : 1)) * lp(1, 1.32, pn),
          // a lente começa colada em quem venceu e recua de uma vez
          ds = lp(this.cw * (1 - 0.42 * Math.exp(-u * 8)), D0, q),
          // no giro a volta continua do outro lado da troca, na mesma velocidade, e se acalma de frente para quem venceu
          gd = 1.1,
          az = this.q ? ((-this.gw * gd) / 3) * (1 - sg(u, 0, gd)) ** 3 : 0,
          th = az + Math.sin(u * 0.5) * 0.07 * q,
          ee = lp(-0.12, 0.13, q),
          ly = L[0].ty * (1 - q) * +(u < this.LD) + lp(h + 0.12 + 0.5, tv ? 2.75 : lp(this.H < 600 ? 2.7 : 2.55, 2.35, pn), q),
          lx = this.wx[1] * (1 - q);
        s.az = az;
        c = { lx, ly, lz: 0, x: lx + Math.sin(th) * ds, y: ly + Math.sin(ee) * ds + 0.2 * q, z: Math.cos(th) * ds, fov: 42, off: this.sep ? 34 * sg(t, T.Tp - 0.2, 0.9, E.io) : pn * this.H * 0.19, roll: this.q ? -Math.sign(this.gz) * 0.42 * (1 - sg(u, 0, this.LD, E.o)) : 0 };
      }
      c.x += Math.sin(t * 71) * s.shake;
      c.y += Math.sin(t * 83 + 1) * s.shake;
      s.c = c;
      s.ry = fin ? Math.atan2(c.x - c.lx, c.z - c.lz) : lp(Math.atan2(c.x - c.lx, c.z - c.lz) * (1 - 0.6 * this.vel(t)), s.az || 0, s.aw || 0);
      s.wp = this.wipe(t);
      const fw = [c.lx - c.x, c.ly - c.y, c.lz - c.z],
        fl = Math.hypot(...fw);
      fw.forEach((_, i) => (fw[i] /= fl));
      const rl = Math.hypot(fw[0], fw[2]),
        rt = [-fw[2] / rl, 0, fw[0] / rl],
        up = [rt[1] * fw[2] - rt[2] * fw[1], rt[2] * fw[0] - rt[0] * fw[2], rt[0] * fw[1] - rt[1] * fw[0]],
        cr = Math.cos(c.roll || 0),
        sr = Math.sin(c.roll || 0),
        k = this.H / 2 / Math.tan((c.fov * Math.PI) / 360);
      rt.forEach((a, i) => {
        const b = up[i];
        rt[i] = a * cr + b * sr;
        up[i] = b * cr - a * sr;
      });
      s.pr = (x, y, z) => {
        const a = x - c.x,
          b = y - c.y,
          e = z - c.z,
          d = a * fw[0] + b * fw[1] + e * fw[2];
        return [this.W / 2 + ((a * rt[0] + b * rt[1] + e * rt[2]) / d) * k, this.H / 2 - ((a * up[0] + b * up[1] + e * up[2]) / d) * k - c.off, d, k / d];
      };
      s.tilt = Math.abs(fw[1]);
      {
        const sc = Math.round(this.score(t));
        s.up = this.lbs.map((l, i) => {
          const a = this.gr[i].t,
            dq = L[i].lead && !T.tie,
            st = dq ? t >= T.Tv : t >= a;
          // na disputa os pontos param no mesmo número para todos e só mudam na revelação
          return l.set(st || (fin && !(dq && R[i].rk === 1)) ? R[i].f : sc, st && !fin && !dq ? 1 + 0.22 * Math.exp(-(t - a) * 7) : 1);
        });
      }
      // baile: cada ficha entra de máscara; ela cai quando o lugar da pessoa é revelado
      s.mk = w.mask
        ? L.map((o, i) => {
            const tf = o.lead ? T.Tc + (R[i].rk === 1 ? 0.34 : this.OP + 0.9) : this.gr[i].t + 0.12,
              q = t - tf,
              a = sg(t, 0.12 + (i % 8) * 0.05, 0.4, E.b);
            o.msk = a > 0.4 && q <= 0;
            if (a <= 0.01 || q > 1.5 || (fin && !o.lead)) return null;
            const d = i % 2 ? 1 : -1,
              e = Math.max(0, q),
              sh = q > -0.5 && q < 0 ? Math.sin(t * 60) * 0.06 : 0;
            return { x: o.x + d * e * 1.3, y: o.h + o.ty + (0.5 + 0.13) * o.s + e * 2.6 - e * e * 5.5, z: o.z + e * 0.8, ry: s.ry + o.ry, rz: o.rz + sh + d * e * 5, s: a * o.s * 1.12 };
          })
        : [];
      s.cr = (T.tie ? [0, 1] : [0])
        .filter(() => fin && u > this.LD + 0.38)
        .map(j => {
          const o = L[j],
            f = sg(u, this.LD + 0.38, 0.6, E.bn),
            k = o.s * 0.92;
          return { x: o.x, y: lp(o.h + o.ty + 5, o.h + o.ty + (0.5 + 0.5) * o.s + 0.06, f), z: 0, s: k, ry: u * 0.8, rz: (1 - f) * 0.5 };
        });
      return s;
    }
    // onde está a peça k da torre i: girando em volta do título, mergulhando para o lugar ou já na pilha
    pz(o, k, t, s) {
      const { w, T } = this,
        j = o.i * this.K + k,
        z = this.pj[j],
        fin = s.fin,
        lo = fin ? 0.3 : 1,
        sp = 0,
        // na perseguição os blocos ficam para trás e outros nascem embaixo da placa, então a torre corre pela câmera
        rn = !fin && o.rn ? o.rn * Math.min(1, (13 * w.h) / 26) : 0,
        sl = rn ? (k + Math.floor(rn / w.h)) % o.cnt + ((rn / w.h) % 1) - 1 : k,
        kv = Math.ceil((this.D.n > 8 ? 2.4 : 3.6) / w.h);
      if (k >= o.cnt) return null;
      let X = o.x + z[1] * (1 + sp) * lo,
        Y = o.h - (o.cap ? 0.12 : 0) - (fin && o.i > 2 ? 0 : BH) - (sl + 0.5) * w.h * o.ps,
        Z = o.z + z[2] * lo,
        a = 0,
        b = z[0] * (1 + sp * 4) * lo + sp * t * 3,
        c = 0,
        S = o.ps;
      // vista de lado, a peça que nasce embaixo da placa cresce ali, sem atravessá-la
      if (rn && sl < 0 && this.q) {
        S *= sl + 1;
        Y = o.h - BH - (sl + 1) * 0.5 * w.h;
      }
      if (!fin && t < T.T0) {
        const q = this.ob[j];
        if (k >= kv) Y -= 12 * (1 - sg(t, 2.3, 1, E.o));
        else {
          const p = sg(t, T.T1 + k * 0.05 + q[1] * 0.12, 0.8, E.io);
          if (p < 1) {
            const tv = this.tv,
              g = q[0] + t * 1.25 + 0.6 * (t > T.T1 ? (t - T.T1) ** 2 : 0),
              r = tv ? 4.6 + q[1] * 2.6 : 2.1 + q[1] * 1.5,
              f = 1 - p,
              in0 = sg(t, 0.05 + q[2] * 0.55, 0.55, E.b);
            X = lp(Math.cos(g) * r, X, p);
            Z = lp(Math.sin(g) * r * (tv ? 0.45 : 0.75) - (tv ? 3 : 1.4), Z, p);
            Y = lp(2.2 + (tv ? 2.5 : 4.1) + Math.sin(g * 2 + q[3]) * 0.5 + (q[2] - 0.5) * (tv ? 2.6 : 5.2), Y, p) + Math.sin(p * 3.14) * 0.8;
            a = f * (q[3] + t * 1.1);
            b = lp(q[0] + t * 1.4, b, p);
            c = f * Math.sin(t + q[0]) * 0.6;
            S = lp(0.62 * in0, o.ps, p);
          }
        }
      }
      return S > 0.01 ? [X, Y, Z, a, b, c, S] : null;
    }
    prop(k, t, s) {
      const p = this.pp[k],
        a = p.a + p.v * t,
        b = p.b + p.v * t * 0.8;
      return s.fin
        ? [p.fx, p.fy + Math.sin(t * p.v + p.a) * 0.25, p.fz, a, b, p.s * 0.8 * sg(s.u, 0.1, this.LD, E.s)]
        : this.back(p, t, s, a, b);
    }
    // as peças soltas do fundo ficam para trás na corrida: são elas que dão a medida da velocidade
    back(p, t, s, a, b) {
      const up = this.up(t),
        g = (((p.y * 26 - s.F * 0.25 - up * 0.8) % 26) + 26) % 26,
        e = up ? Math.min(1, g / 3, (26 - g) / 4) : 1;
      const w = this.q ? sg(t, this.T.Tb, 1, E.s) : 0,
        q = 9.5 + p.y * 4;
      return [lp(p.x + s.c.lx, Math.sin(p.a * 7) * q, w), s.F + up - 11 + g, lp(p.z + s.c.lz - 2, Math.cos(p.a * 7) * q, w), a, b, p.s * 0.75 * e];
    }
    conf(c, v) {
      const q = v - c.d;
      if (q <= 0) return null;
      if (q < 2.2) {
        const k = (1 - Math.exp(-1.7 * q)) / 1.7;
        return [c.s * 3.4 + c.vx * k * 1.25, -0.6 + c.vy * k * 1.25 - 0.94 * q * q, c.vz * k + 0.4, q];
      }
      const g = (q * 0.9 + c.p) % 5.2;
      return [c.vx * 1.05 * (this.tv ? 1.8 : 0.72) + Math.sin(q + c.p) * 0.3, 7 - g * 1.75, c.vz * 0.8 - 0.6, q];
    }
    /* ---------- 3D ---------- */
    res(q) {
      // pontos da tela por unidade do palco; nunca mais que o total que o aparelho dá conta (Telão 4K, tablet)
      const d = devicePixelRatio * this.k,
        p = q > 1 ? (this.lo ? Math.min(1.25, Math.max(1, d)) : cl(d, 1.5, 2)) : q ? Math.min(1.25, Math.max(1, d)) : Math.min(d, this.o.slow ? 0.75 : 1.5);
      return Math.min(p, Math.sqrt((q > 1 && !this.lo ? 2.8e6 : 1.4e6) / (this.W * this.H)));
    }
    b3() {
      const { D, w, tv, q, g1, g2, W: Wd, H } = this,
        full = q > 1,
        lbs = this.lbs,
        R = (this.R = this.gl(q)),
        n = D.n,
        rd = rng(5);
      R.setPixelRatio(this.res(q));
      R.setSize(Wd, H, false);
      R.domElement.className = 'pf-cn';
      this.root.prepend(R.domElement);
      if (full && !this.env) {
        const s = new TR.Scene(),
          bx = new TR.BoxGeometry(1, 1, 1),
          add = (c, i, p, k) => {
            const m = new TR.Mesh(bx, new TR.MeshBasicMaterial({ color: new TR.Color(c).multiplyScalar(i), side: 2 }));
            m.position.set(...p);
            m.scale.set(...k);
            s.add(m);
          };
        add('#777a90', 0.5, [0, 0, 0], [20, 20, 20]);
        add('#fff', 9, [0, 9, 0], [9, 0.2, 9]);
        add('#fff', 7, [-9, 2, 3], [0.2, 7, 3]);
        add('#ffd9a0', 6, [9, 3, -1], [0.2, 8, 4]);
        add('#fff', 5, [0, 2, 9], [6, 2, 0.2]);
        const g = new TR.PMREMGenerator(R);
        this.env = g.fromScene(s, 0.03).texture;
        g.dispose();
      }
      [this.sc, this.wsc].forEach(z =>
        z?.traverse(o => {
          o.geometry?.dispose();
          [].concat(o.material || []).forEach(m => {
            m.map?.dispose();
            m.dispose();
          });
        }),
      );
      const sc = (this.sc = new TR.Scene());
      this.cam = new TR.PerspectiveCamera(42, Wd / H, 0.1, 120);
      const U = (this.U = { fy: { value: -3 }, fh: { value: 5 }, fc: { value: new TR.Color(w.sky[0]) } });
      const mat = (this.mat = ({ metalness, roughness, envMapIntensity, cell, ...o }) => {
        const m = full
          ? new TR.MeshStandardMaterial({ envMap: this.env, envMapIntensity: envMapIntensity ?? 0.5, metalness: metalness || 0, roughness: roughness ?? 0.4, ...o })
          : new TR.MeshLambertMaterial(o);
        m.customProgramCacheKey = () => 'f' + (cell || '');
        m.onBeforeCompile = s => {
          if (cell)
            s.vertexShader = s.vertexShader
              .replace('#include <common>', '#include <common>\nattribute vec2 aCell;')
              .replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv=(aCell+vMapUv)/vec2(${cell[0]}.,${cell[1]}.);`);
          s.uniforms.ufy = U.fy;
          s.uniforms.ufh = U.fh;
          s.uniforms.ufc = U.fc;
          s.vertexShader = s.vertexShader
            .replace('#include <common>', '#include <common>\nvarying float vWY;')
            .replace(
              '#include <project_vertex>',
              '#include <project_vertex>\nvec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvWY=(modelMatrix*wq).y;\n#ifdef USE_INSTANCING_COLOR\nif(instanceColor.r>1.001)vWY=1e4;\n#endif',
            );
          s.fragmentShader = s.fragmentShader
            .replace('#include <common>', '#include <common>\nvarying float vWY;uniform float ufy;uniform float ufh;uniform vec3 ufc;')
            .replace('#include <opaque_fragment>', 'outgoingLight=mix(ufc,outgoingLight,smoothstep(ufy,ufy+ufh,vWY));\n#include <opaque_fragment>');
        };
        return m;
      });
      if (full) {
        this.sky = new TR.Mesh(
          new TR.SphereGeometry(60, 32, 20),
          new TR.ShaderMaterial({
            side: 1,
            depthWrite: false,
            uniforms: { a: { value: new TR.Color(w.sky[0]) }, b: { value: new TR.Color(w.sky[1]) }, c: { value: new TR.Color(w.sky[2]) }, m: { value: 0 }, t: { value: 0 } },
            vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
            fragmentShader: `varying vec3 v;uniform vec3 a,b,c;uniform float m,t;void main(){float h=v.y;vec3 k=mix(a,b,smoothstep(-.62,.18,h));float n=sin(v.x*5.+t*.15+sin(h*6.))*sin(h*7.-t*.1+sin(v.z*4.));k+=b*.3*smoothstep(.1,1.,n);
      vec2 q=vec2(v.x,h-.1);float r=length(q),an=atan(q.y,q.x),ry=smoothstep(-.15,.35,sin(an*14.+t*.25))*.6+smoothstep(.2,.8,sin(an*9.-t*.17))*.4;vec3 f=mix(b*1.12,c*1.02,smoothstep(.8,.0,r));f+=c*ry*.4*smoothstep(1.15,.05,r);f=mix(b*.62,f,smoothstep(-.4,.0,h));k=mix(k,f,m);gl_FragColor=vec4(k,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`,
          }),
        );
        sc.add(this.sky);
      } else {
        this.sky = null;
        this.rays = this.el('pf-rays');
        this.root.insertBefore(this.rays, R.domElement);
      }
      sc.add(new TR.HemisphereLight('#fff', w.sky[1], full ? 1 : 2.1));
      const key = (this.key = new TR.DirectionalLight('#fff4e0', full ? 2.7 : 2.6));
      sc.add(key, key.target);
      if (full) {
        key.castShadow = true;
        key.shadow.mapSize.set(1024, 1024);
        Object.assign(key.shadow.camera, { left: -7, right: 7, top: 8, bottom: -8, near: 1, far: 44 });
        key.shadow.bias = -0.0006;
        key.shadow.normalBias = 0.03;
      }
      this.rim = full
        ? [g1, g2].map(c => {
            const l = new TR.PointLight(c, 50, 22, 1.6);
            sc.add(l);
            return l;
          })
        : [];
      // peças: uma malha por desenho; no Fluxo, duas (a boia e as faixas brancas)
      const flx = D.g === 'fluxo',
        cnt = w.pc.map((_, v) => this.pv.filter(x => x === v).length),
        ct = [];
      this.map = this.pv.map(v => [v, (ct[v] = (ct[v] ?? -1) + 1)]);
      const inst = (g, m, N) => {
        const o = new TR.InstancedMesh(g, m, N);
        o.castShadow = o.receiveShadow = full;
        o.frustumCulled = false;
        for (let i = 0; i < N; i++) o.setColorAt(i, new TR.Color('#fff'));
        sc.add(o);
        return o;
      };
      if (flx) {
        const tg = new TR.TorusGeometry(0.35, 0.165, full ? 14 : 8, full ? 36 : 20);
        tg.rotateX(Math.PI / 2);
        const st = [];
        for (let i = 0; i < 4; i++) {
          const h = new TR.TorusGeometry(0.35, 0.172, full ? 12 : 8, full ? 8 : 5, Math.PI / 5);
          h.rotateX(Math.PI / 2);
          h.rotateY((i * Math.PI) / 2 + 0.47);
          st.push(h);
        }
        const sg0 = merge(st);
        this.lay = w.pc.map(([c], v) => [inst(tg, mat({ color: c }), cnt[v]), inst(sg0, mat({ color: '#ffffff' }), cnt[v])]);
      } else {
        // todas as peças numa malha só: cada uma mostra um pedaço da folha de desenhos
        const g = rbox(1, w.h - 0.02, 1, w.r),
          uv = g.attributes.uv;
        for (let i = 72; i < 144; i++) uv.setXY(i, ...w.sd);
        const V = w.pc.length,
          ny = Math.ceil(V / AX);
        g.setAttribute('aCell', new TR.InstancedBufferAttribute(new Float32Array(this.pv.flatMap(v => [v % AX, ny - 1 - Math.floor(v / AX)])), 2));
        this.lay = [[inst(g, mat({ map: tex(atlasC(D.g, full ? 384 : 200)), roughness: 0.42, cell: [AX, ny] }), this.tot)]];
        this.map = this.pv.map((_, j) => [0, j]);
      }
      // o bloco do dono de cada torre
      {
        const cs = g => {
            const uv = g.attributes.uv;
            for (let i = 0; i < 144; i++) uv.setXY(i, 0.015, 0.5);
            return g;
          },
          gp = cs(rbox(PW, PH, 0.96, 0.07)),
          gb = cs(rbox(BW, BB, 0.88, 0.08)),
          gt = rbox(PW - 0.06, TR0 + 0.02, 0.92, 0.02),
          mt = mat({ color: '#ffc02e', metalness: 0.8, roughness: 0.25, envMapIntensity: 1.5 });
        this.bk = D.rows.map((r, i) => {
          const o = new TR.Group(),
            a = (g, m, y) => {
              const e = new TR.Mesh(g, m);
              e.position.y = y;
              e.castShadow = e.receiveShadow = full;
              o.add(e);
              return m;
            };
          a(gt, mt, BH / 2 - PH - TR0 / 2);
          sc.add(o);
          return { o, m: [a(gp, mat({ map: tex(lbs[i].p), roughness: 0.35 }), BH / 2 - PH / 2), a(gb, mat({ map: tex(lbs[i].c), roughness: 0.4 }), -BH / 2 + BB / 2)] };
        });
      }
      const gm = mat({ color: '#ffb80f', metalness: 0.85, roughness: 0.2, envMapIntensity: 1.5 });
      // fichas
      const disc = new TR.CylinderGeometry(0.44, 0.44, 0.16, full ? 56 : 28).rotateX(Math.PI / 2),
        fc = new TR.CircleGeometry(0.4, full ? 56 : 28),
        rg = new TR.TorusGeometry(0.44, 0.055, full ? 14 : 6, full ? 60 : 28);
      this.tk = D.rows.map((x, i) => {
        const o = new TR.Group(),
          rim = mat({ color: x.c, metalness: 0.6, roughness: 0.28, envMapIntensity: 1.3 }),
          fm = new TR.MeshBasicMaterial({ map: tex(tokC(x)), toneMapped: false }),
          b = new TR.Mesh(disc, rim),
          mB = fm.map,
          mA = w.mask ? tex(tokC(x, 0, 1)) : mB,
          t = new TR.Mesh(rg, rim),
          f = new TR.Mesh(fc, fm),
          f2 = f.clone();
        f.position.z = 0.085;
        f2.position.z = -0.085;
        f2.rotation.y = Math.PI;
        b.castShadow = t.castShadow = full;
        o.add(b, t, f, f2);
        sc.add(o);
        return { o, rim, fm, mA, mB, c: new TR.Color(x.c), m: new TR.Color(GOLD[Math.min(3, x.rk) - 1]) };
      });
      this.mks = w.mask
        ? (() => {
            const m = new TR.MeshBasicMaterial({ map: tex(maskC()), transparent: true, side: 2, toneMapped: false, alphaTest: 0.02 }),
              g = new TR.PlaneGeometry(1.1, 0.5);
            return D.rows.map(() => {
              const o = new TR.Mesh(g, m);
              sc.add(o);
              return o;
            });
          })()
        : [];
      this.crw = [0, 1].map(() => {
        const o = new TR.Group(),
          a = (g, x, y, z) => {
            const m = new TR.Mesh(g, gm);
            m.position.set(x, y, z);
            m.castShadow = full;
            o.add(m);
          };
        a(new TR.CylinderGeometry(0.3, 0.27, 0.16, 28, 1), 0, 0, 0);
        a(new TR.TorusGeometry(0.29, 0.035, 8, 28).rotateX(Math.PI / 2), 0, -0.07, 0);
        for (let i = 0; i < 6; i++) {
          const q = (i / 6) * 6.283 + 0.26,
            x = Math.cos(q) * 0.27,
            z = Math.sin(q) * 0.27;
          a(new TR.ConeGeometry(0.095, 0.27, 10), x, 0.2, z);
          a(new TR.SphereGeometry(0.05, 10, 8), x, 0.36, z);
        }
        sc.add(o);
        return o;
      });
      // palco: dois degraus foscos, com friso; as torres ficam em cima dele, inteiras
      const st = (this.stg = new TR.Group()),
        cy = (r, h, y, c, o = {}) => {
          const m = new TR.Mesh(new TR.CylinderGeometry(r, r + 0.04, h, 72), mat({ color: c, roughness: 0.75, envMapIntensity: 0.25, ...o }));
          m.position.y = y;
          m.receiveShadow = full;
          st.add(m);
        },
        top = new TR.Color(w.sky[1]).lerp(new TR.Color('#fff'), 0.14),
        Z = tv ? 1.35 : 1;
      cy(2.75, 0.34, -0.17, top);
      cy(4.2 * Z, 0.34, -0.51, new TR.Color(w.sky[1]).multiplyScalar(0.72));
      [
        [2.76, -0.02],
        [4.21 * Z, -0.36],
      ].forEach(([r, y]) => {
        const m = new TR.Mesh(new TR.TorusGeometry(r, 0.045, 8, 96).rotateX(Math.PI / 2), new TR.MeshBasicMaterial({ color: '#ffdf8a' }));
        m.position.y = y;
        st.add(m);
      });
      const sh = new TR.MeshBasicMaterial({ map: tex(glowC()), color: '#000', transparent: true, opacity: 0.6, depthWrite: false }),
        pl = (x, z, s) => {
          const m = new TR.Mesh(new TR.PlaneGeometry(s, s).rotateX(-Math.PI / 2), sh);
          m.position.set(x, z > 2 ? -0.33 : 0.012, z);
          st.add(m);
        };
      this.D.rows.forEach((_, i) => {
        if (i < 3) pl(this.pod[i].x, 0.1, 2.3);
        else {
          const a = this.aud(i);
          pl(a.x, a.z, a.s * 2.2);
        }
      });
      sc.add(st);
      this.cap = [0, 1, 2].map(
        i =>
          D.rows[i] &&
          (() => {
            const o = new TR.Mesh(rbox(1.2, 0.12, 1.2, 0.04), mat({ color: GOLD[Math.min(3, D.rows[i].rk) - 1], metalness: 0.95, roughness: 0.2, envMapIntensity: 1.5 }));
            o.castShadow = o.receiveShadow = full;
            sc.add(o);
            return o;
          })(),
      );
      this.cf = new TR.InstancedMesh(
        new TR.PlaneGeometry(0.13, 0.2),
        full ? new TR.MeshStandardMaterial({ side: 2, roughness: 0.35, metalness: 0.35, envMap: this.env }) : new TR.MeshBasicMaterial({ side: 2 }),
        this.ncf,
      );
      this.cf.frustumCulled = false;
      for (let i = 0; i < this.ncf; i++) this.cf.setColorAt(i, new TR.Color(this.cc[i % this.cc.length]));
      sc.add(this.cf);
      const gt = tex(glowC()),
        pts = (N, sz, c) => {
          const g = new TR.BufferGeometry();
          g.setAttribute('position', new TR.BufferAttribute(new Float32Array(N * 3), 3));
          const m = new TR.Points(g, new TR.PointsMaterial({ map: gt, size: sz, color: c, transparent: true, depthWrite: false, blending: 2, toneMapped: false }));
          m.frustumCulled = false;
          sc.add(m);
          return m;
        },
        v = V3();
      this.fw = full ? [g1, g2, '#ffd24a', '#ffffff'].map(c => pts(110, 0.3, c)) : [];
      this.fd = Array.from({ length: 110 }, () =>
        v
          .set(rd() - 0.5, rd() - 0.5, rd() - 0.5)
          .normalize()
          .multiplyScalar(0.75 + rd() * 0.35)
          .toArray(),
      );
      this.stk = new TR.InstancedMesh(new TR.BoxGeometry(0.03, 2.6, 0.03), new TR.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.75 }), full ? 50 : 20);
      this.stk.frustumCulled = false;
      this.sd = Array.from({ length: 50 }, () => {
        const a = rd() * 6.283,
          k = 1.3 + rd() * 3.5;
        return [Math.cos(a) * k, rd(), -Math.abs(Math.sin(a) * k) - 0.6];
      });
      sc.add(this.stk);
      this.halo = new TR.Sprite(new TR.SpriteMaterial({ map: gt, color: '#fff0b8', transparent: true, depthWrite: false, blending: 2, toneMapped: false }));
      sc.add(this.halo);
      this.ring = [0, 1, 2].map(() => {
        const m = new TR.Mesh(
          new TR.RingGeometry(0.86, 1, 56).rotateX(-Math.PI / 2),
          new TR.MeshBasicMaterial({ color: g2, transparent: true, side: 2, depthWrite: false, blending: 2, toneMapped: false }),
        );
        sc.add(m);
        return m;
      });
      this.sea = null;
      if (flx) {
        this.sea = new TR.Mesh(
          new TR.PlaneGeometry(70, 70, full ? 60 : 24, full ? 60 : 24).rotateX(-Math.PI / 2),
          mat({ color: '#0a86cf', envMapIntensity: 0.42, roughness: 0.2, metalness: 0.2, transparent: true, opacity: 0.86 }),
        );
        sc.add(this.sea);
        const f = merge([
          new TR.SphereGeometry(0.24, 16, 12).scale(1.45, 1, 0.55),
          new TR.ConeGeometry(0.3, 0.34, 3)
            .rotateZ(-Math.PI / 2)
            .scale(1, 1, 0.22)
            .translate(-0.44, 0, 0),
          new TR.ConeGeometry(0.16, 0.24, 3).scale(1.2, 1, 0.2).translate(-0.02, 0.27, 0),
          new TR.SphereGeometry(0.05, 8, 6).translate(0.2, 0.06, 0.11),
          new TR.SphereGeometry(0.05, 8, 6).translate(0.2, 0.06, -0.11),
        ]);
        this.fish = new TR.InstancedMesh(f, mat({ roughness: 0.3 }), 14);
        this.fish.frustumCulled = false;
        const cc = ['#ffb52e', '#ff6fa8', '#fff', '#ff7a4a'];
        for (let i = 0; i < 14; i++) this.fish.setColorAt(i, new TR.Color(cc[i % 4]));
        sc.add(this.fish);
      }
      // a passagem: uma cena à parte, com câmera e luz próprias, desenhada por cima. Assim ela é a mesma antes e depois da troca
      {
        const W = this.wps,
          z = (this.wsc = new TR.Scene()),
          k2 = new TR.DirectionalLight('#fff4e0', full ? 2.7 : 2.6),
          g0 = this.lay[0][0].geometry;
        k2.position.set(-4, 6, 8);
        z.add(new TR.HemisphereLight('#fff', w.sky[1], full ? 1.2 : 2.1), k2);
        this.wcm = new TR.PerspectiveCamera(42, this.W / this.H, 0.5, 30);
        const I = (g, m, l) => {
          const o = new TR.InstancedMesh(g, m, l.length);
          o.frustumCulled = false;
          o.userData.l = l;
          l.forEach((_, i) => o.setColorAt(i, new TR.Color(1.004, 1.004, 1.004)));
          z.add(o);
          return o;
        };
        if (flx) this.wly = w.pc.flatMap((_, v) => this.lay[v].map(o => I(o.geometry, o.material, W.filter(q => q.v === v)))).filter(o => o.count);
        else {
          const g = g0.clone();
          g.setAttribute('aCell', new TR.InstancedBufferAttribute(new Float32Array(W.flatMap(q => [q.v % AX, Math.ceil(w.pc.length / AX) - 1 - Math.floor(q.v / AX)])), 2));
          this.wly = [I(g, this.lay[0][0].material, W)];
        }
        // atrás das peças, um véu: nenhuma fresta mostra a troca. É a luz da explosão, que abre a partir do centro
        this.wvl = new TR.Mesh(
          new TR.PlaneGeometry(2, 2),
          new TR.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            uniforms: { c: { value: new TR.Color(this.wc) }, h: { value: new TR.Color(w.sky[2]) }, e: { value: new TR.Color(w.sky[1]) }, v: { value: 0 }, a: { value: this.W / this.H } },
            vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=vec4(p,.999,1.);}',
            fragmentShader:
              'varying vec2 p;uniform vec3 c,h,e;uniform float v,a;void main(){float r=length(p*vec2(a,1.))/length(vec2(a,1.)),o=v<0.?1.-smoothstep(0.,.35,r-(v+1.)*(v+1.)*1.36+.35):smoothstep(v*1.4-.3,v*1.4,r);vec3 z=mix(mix(vec3(1.,.95,.8),h,smoothstep(0.,.45,r)),e,smoothstep(.35,1.,r));gl_FragColor=vec4(z,o);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
          }),
        );
        this.wvl.frustumCulled = false;
        this.wvl.renderOrder = -1;
        z.add(this.wvl);
      }
      this.M = new TR.Matrix4();
      this.Q = new TR.Quaternion();
      this.EU = new TR.Euler();
      this.col = new TR.Color();
    }
    r3(t, s) {
      const { T, w, M, Q, EU, cam, K } = this,
        { c, fin, u, P: L, F } = s,
        n = L.length,
        A = this._a || (this._a = V3()),
        B = this._b || (this._b = V3()),
        O = V3(c.lx, c.ly, c.lz),
        mk = (x, y, z, a, b, d, k) => {
          Q.setFromEuler(EU.set(a, b, d));
          return M.compose(A.set(x, y, z), Q, typeof k === 'number' ? B.set(k, k, k) : B.set(...k));
        };
      cam.fov = c.fov;
      cam.position.set(c.x, c.y, c.z);
      cam.lookAt(O);
      if (c.roll) cam.rotateZ(c.roll);
      c.off ? cam.setViewOffset(this.W, this.H, 0, c.off, this.W, this.H) : cam.clearViewOffset();
      cam.updateProjectionMatrix();
      if (this.sky) {
        this.sky.position.copy(cam.position);
        const m = this.sky.material.uniforms;
        m.t.value = t;
        m.m.value = fin ? 1 : Math.max(0.85 * this.vel(t), 0.9 * (1 - sg(t, 2.6, 1)));
      } else this.rayS(t, s);
      const ca = Math.cos(s.az || 0),
        sa = Math.sin(s.az || 0);
      // no giro a luz acompanha a câmera: ninguém fica no escuro atrás das torres
      this.key.position.set(c.lx - 4 * ca + 7 * sa, c.ly + 9, c.lz + 4 * sa + 7 * ca);
      this.key.target.position.copy(O);
      this.rim.forEach((l, i) => l.position.set(c.lx + (i ? 4.5 : -4.5), c.ly + 2, c.lz - 3));
      this.U.fy.value = fin ? -9 : F + this.up(t) - (n > 8 ? 9.5 : 7.6) - 14 * (1 - sg(t, 2.4, 1.3));
      this.U.fh.value = fin ? 1 : 5;
      const put = (j, m, d) => {
        const [v, ix] = this.map[j];
        this.col.setScalar(d < 0 ? 1.004 : 1 - 0.6 * d);
        for (const l of this.lay[v]) {
          l.setMatrixAt(ix, m);
          l.setColorAt(ix, this.col);
        }
      };
      L.forEach((o, i) => {
        for (let k = 0; k < K; k++) {
          const p = this.pz(o, k, t, s);
          put(i * K + k, p ? mk(...p) : mk(0, -99, 0, 0, 0, 0, 0.001), o.dim);
        }
        const b = this.bk[i];
        b.o.visible = o.bk > 0.01;
        if (b.o.visible) {
          if (s.up[i]) b.m[1].map.needsUpdate = true;
          b.o.position.set(o.x + 0.15 * sa, o.h - (o.cap ? 0.12 : 0) - BH / 2, o.z + 0.15 * ca);
          b.o.rotation.y = s.az || 0;
          b.o.scale.setScalar(o.bk * (this.D.rows[i].rk === 1 && t > T.Tv ? 1 + 0.28 * Math.exp(-(t - T.Tv) * 5) * Math.sin(Math.min(3.14, (t - T.Tv) * 14 + 0.5)) : 1));
          b.m.forEach(m => m.color.setScalar(1 - 0.35 * o.dim));
        }
      });
      for (let k = 0; k < this.npr; k++) {
        const p = this.prop(k, t, s);
        put(n * K + k, mk(...p.slice(0, 5), 0, p[5]), -1);
      }
      this.lay.flat().forEach(l => {
        l.instanceMatrix.needsUpdate = l.instanceColor.needsUpdate = true;
      });
      L.forEach((o, i) => {
        const k = this.tk[i];
        k.o.visible = o.s > 0;
        k.o.position.set(o.x, o.h + o.ty + 0.5 * o.s * o.sy, o.z);
        k.o.rotation.set(0, s.ry + o.ry, o.rz);
        k.o.scale.set(o.s * (2 - o.sy), o.s * o.sy, o.s);
        k.rim.color.copy(k.c).lerp(k.m, o.cap ? 1 : 0).multiplyScalar(1 - 0.45 * o.dim);
        k.fm.color.setScalar(1 - 0.45 * o.dim);
        k.fm.map = o.msk ? k.mA : k.mB;
      });
      this.mks.forEach((m, i) => {
        const q = s.mk[i];
        m.visible = !!q;
        if (q) {
          const f = 0.13 * q.s;
          m.position.set(q.x + Math.sin(q.ry) * f, q.y, q.z + Math.cos(q.ry) * f);
          m.rotation.set(0, q.ry, q.rz);
          m.scale.setScalar(q.s);
        }
      });
      this.stg.visible = fin;
      this.cap.forEach((m, i) => {
        if (m) {
          m.visible = fin;
          if (fin) m.position.set(L[i].x, L[i].h - 0.06, 0);
          if (fin && !L[i].s) m.visible = false;
        }
      });
      this.crw.forEach((m, j) => {
        const k = s.cr[j];
        m.visible = !!k;
        if (k) {
          m.position.set(k.x, k.y, k.z);
          m.scale.setScalar(k.s);
          m.rotation.set(0.12, k.ry, k.rz);
        }
      });
      const last = this.gs
          .slice(0, T.nd)
          .filter(g => t >= g.t)
          .pop(),
        ev = [last && !fin ? [last.t, last.ix[0], 1.6] : null, null, fin ? [T.Tc + this.LD, 0, 5] : null];
      this.ring.forEach((m, i) => {
        const e = ev[i],
          q = e ? (t - e[0]) / 0.7 : 2;
        m.visible = q >= 0 && q < 1;
        if (m.visible) {
          const k = lp(0.4, e[2], E.o(q)),
            o = L[e[1]];
          m.scale.set(k, 1, k);
          m.position.set(o.x, i > 1 ? 0.1 : o.h + 0.06, o.z);
          m.material.opacity = 1 - q;
        }
      });
      this.halo.visible = fin;
      if (fin) {
        const q = sg(u, this.LD, 0.5, E.o);
        this.halo.position.set(T.tie ? this.pod[1].x / 2 : L[0].x, L[0].h + 0.6, -0.8);
        this.halo.scale.setScalar(q * (4.4 + Math.sin(u * 2) * 0.2) + 6 * (1 - sg(u, this.LD, 0.8)) * q);
        this.halo.material.opacity = 0.4 * q;
      }
      this.cf.visible = fin && u > this.LD;
      if (this.cf.visible) {
        this.cd.forEach((d, i) => {
          const p = this.conf(d, u - this.LD);
          this.cf.setMatrixAt(i, p ? mk(p[0], p[1], p[2], p[3] * d.w, d.ax, p[3] * d.w * 0.6, 1) : mk(0, -99, 0, 0, 0, 0, 0.001));
        });
        this.cf.instanceMatrix.needsUpdate = true;
      }
      this.fw.forEach((m, j) => {
        const cy = 3.2,
          q = u - 1.5 - j * 0.8,
          k = Math.floor(q / cy),
          v = q - k * cy;
        m.visible = fin && q > 0 && v < 1.7;
        if (m.visible) {
          const r = rng(j * 7 + k * 13 + 3);
          r();
          const X = (r() < 0.5 ? -1 : 1) * (this.tv ? 2.8 + r() * 4 : 0.9 + r() * 1.9),
            Y = 4.2 + r() * 1.8,
            p = m.geometry.attributes.position,
            e = 1 - Math.exp(-v * 3.4);
          this.fd.forEach((d, i) => p.setXYZ(i, X + d[0] * 2.2 * e, Y + d[1] * 2.2 * e - v * v * 0.55, -4 + d[2] * 2.2 * e));
          p.needsUpdate = true;
          m.material.opacity = 1 - sg(v, 0.5, 1.2);
          m.material.size = 0.34 * (1 - v * 0.35);
        }
      });
      const sv = fin ? 0.55 * sg(u, this.LD * 0.3, this.LD * 0.3) * (1 - sg(u, this.LD * 0.85, this.LD * 0.15)) : this.vel(t);
      this.stk.visible = sv > 0.02;
      this.stk.material.opacity = 0.6 * Math.min(1, sv * 1.6);
      if (this.stk.visible) {
        for (let i = 0; i < this.stk.count; i++) {
          const d = this.sd[i];
          M.makeScale(1, 1 + 3.5 * sv, 1);
          M.setPosition(c.lx + d[0] * ca + d[2] * sa, c.ly + 9 - ((((d[1] * 18 + this.up(t) * 1.7 + (fin ? L[0].ty * 2 : 0)) % 18) + 18) % 18), d[2] * ca - d[0] * sa);
          this.stk.setMatrixAt(i, M);
        }
        this.stk.instanceMatrix.needsUpdate = true;
      }
      if (this.sea) {
        const y = fin ? -1.05 : F - (this.rows > 1 ? 5.2 : 3.6) - (1 - sg(t, 0.6, 1)) * 0,
          p = this.sea.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i),
            z = p.getZ(i);
          p.setY(i, Math.sin(x * 0.9 + t * 1.7) * 0.09 + Math.sin(z * 1.2 - t * 1.3) * 0.08 + Math.sin((x + z) * 0.5 + t) * 0.1);
        }
        p.needsUpdate = true;
        if (this.q > 1) this.sea.geometry.computeVertexNormals();
        this.sea.position.y = y;
        for (let i = 0; i < 14; i++) {
          const q = (t * 0.5 + i * 0.37) % 1,
            sx = i % 2 ? -1 : 1,
            v = q * 3.14;
          this.fish.setMatrixAt(
            i,
            mk(
              (fin ? sx * (4.6 + (i % 4) * 0.5) : c.lx + sx * (3 + (i % 4) * 0.8)) + (q - 0.5) * 1.6,
              y - 0.3 + Math.sin(v) * (1.7 + (i % 3) * 0.4),
              (fin ? -1.4 : c.lz) - (i % 5) * 0.8,
              0,
              0,
              Math.cos(v) * 1.1,
              1.05,
            ),
          );
        }
        this.fish.instanceMatrix.needsUpdate = true;
      }
      this.R.render(this.sc, cam);
      if (s.wp) {
        const h = Math.tan((21 * Math.PI) / 180),
          a = this.W / this.H;
        this.wly.forEach(l => {
          l.userData.l.forEach((q, i) => {
            const [x, y, rx, ry, rz, k] = this.wpc(q, s.wp);
            l.setMatrixAt(i, mk(x * h * a * q.d, y * h * q.d, -q.d, rx, ry, rz, q.s * h * q.d * k));
          });
          l.instanceMatrix.needsUpdate = true;
        });
        this.wvl.material.uniforms.v.value = s.wp.v;
        this.R.autoClear = false;
        this.R.clearDepth();
        this.R.render(this.wsc, this.wcm);
        this.R.autoClear = true;
      }
    }
    rayS(t, s) {
      const o = s.fin ? 0.34 : t < 3.6 ? 0.3 * (1 - sg(t, 2.6, 0.9)) : t > this.T.Tb ? 0.32 * this.vel(t) : 0;
      this.rays.style.opacity = o;
      if (this.q && o) this.rays.style.transform = `rotate(${t * 4}deg)`;
    }
    /* ---------- sem 3D: a mesma cena, com as peças prontas em figuras planas ---------- */
    b2() {
      const c = (this.c2 = document.createElement('canvas')),
        w = this.w;
      const k = (this.dpr = this.res(0));
      c.className = 'pf-cn';
      c.width = this.W * k;
      c.height = this.H * k;
      this.root.insertBefore(c, this.rays.nextSibling);
      this.x = c.getContext('2d');
      const z = this.tv ? 170 : 150,
        flx = this.D.g === 'fluxo',
        rnd = (src, r, z = this.tv ? 170 : 150) =>
          cv0(z, Math.round((z * src.height) / src.width), x => {
            if (r) {
              x.beginPath();
              x.roundRect(0, 0, z, x.canvas.height, z * r);
              x.clip();
            }
            x.drawImage(src, 0, 0, z, x.canvas.height);
            if (r) {
              const g = x.createLinearGradient(0, 0, 0, x.canvas.height);
              g.addColorStop(0, 'rgba(255,255,255,.3)');
              g.addColorStop(0.14, 'rgba(255,255,255,0)');
              g.addColorStop(0.84, 'rgba(0,0,0,0)');
              g.addColorStop(1, 'rgba(0,0,0,.28)');
              x.fillStyle = g;
              x.fillRect(0, 0, z, x.canvas.height);
            }
          });
      this.s2 = w.pc.map((_, i) => rnd(faceC(this.D.g, i), flx ? 0 : 0.1));
      this.t2 = this.D.rows.map(r => [rnd(tokC(r, '#ffffff')), rnd(tokC(r, GOLD[Math.min(3, r.rk) - 1]), 0, r.rk === 1 ? 360 : 200), w.mask ? rnd(tokC(r, '#ffffff', 1)) : null]);
      this.m2 = w.mask ? maskC() : null;
      this.c2w = cv0(120, 80, x => {
        x.fillStyle = '#ffc21f';
        x.strokeStyle = '#a8690c';
        x.lineWidth = 5;
        x.lineJoin = 'round';
        x.beginPath();
        x.moveTo(12, 72);
        x.lineTo(6, 22);
        x.lineTo(34, 44);
        x.lineTo(60, 8);
        x.lineTo(86, 44);
        x.lineTo(114, 22);
        x.lineTo(108, 72);
        x.closePath();
        x.fill();
        x.stroke();
      });
    }
    r2(t, s) {
      const x = this.x,
        { T, w, K } = this,
        { c, fin, u, P: L } = s,
        k = this.dpr;
      x.setTransform(k, 0, 0, k, 0, 0);
      x.clearRect(0, 0, this.W, this.H);
      this.rayS(t, s);
      const im = (m, X, Y, z, W, r = 0, a = 1, kx = 1) => {
        const p = s.pr(X, Y, z);
        if (p[2] < 0.5) return;
        const d = p[3] * W,
          h = (d * m.height) / m.width;
        x.globalAlpha = a;
        if (r || kx !== 1) {
          x.save();
          x.translate(p[0], p[1]);
          x.rotate(-r);
          x.scale(kx, 1);
          x.drawImage(m, -d / 2, -h / 2, d, h);
          x.restore();
        } else x.drawImage(m, p[0] - d / 2, p[1] - h / 2, d, h);
      };
      for (let i = 0; i < this.npr; i++) {
        const p = this.prop(i, t, s);
        im(this.s2[this.pv[L.length * K + i]], p[0], p[1], p[2], p[5], p[4], 0.75);
      }
      if (this.vel(t) > 0.02) {
        x.globalAlpha = 0.5 * this.vel(t);
        x.fillStyle = '#fff';
        for (let i = 0; i < 16; i++) x.fillRect((i * 67) % this.W, ((i * 131 + this.up(t) * 85) % (this.H + 300)) - 300, 2, 220);
      }
      if (fin) {
        const e = (r, y, c1) => {
            const a = s.pr(0, y, 0),
              b = s.pr(0, y, r);
            x.globalAlpha = 1;
            x.fillStyle = c1;
            x.beginPath();
            x.ellipse(a[0], a[1], r * a[3], Math.max(6, b[1] - a[1]), 0, 0, 7);
            x.fill();
          },
          Z = this.tv ? 1.35 : 1;
        e(4.2 * Z, -0.68, 'rgba(0,0,0,.35)');
        e(4.2 * Z, -0.36, '#ffdf8a');
        e(4.16 * Z, -0.4, mx(w.sky[1], '#000000', 0.25));
        e(2.78, -0.3, mx(w.sky[1], '#000000', 0.4));
        e(2.76, 0, '#ffdf8a');
        e(2.72, -0.03, mx(w.sky[1], '#ffffff', 0.2));
      }
      const vis = L.slice().sort((a, b) => a.z - b.z);
      for (const o of vis) {
        for (let j = Math.min(o.cnt, Math.ceil(9 / w.h)) - 1; j >= 0; j--) {
          const q = this.pz(o, j, t, s);
          if (!q) continue;
          const p = s.pr(q[0], q[1], q[2]);
          if (p[1] > this.H + 60 || p[1] < -80) continue;
          im(this.s2[this.pv[o.i * K + j]], q[0], q[1], q[2] + 0.4 * q[6], q[6], t < T.T0 ? q[5] + q[3] * 0.5 : 0, 1);
        }
        if (o.bk > 0.01) im(this.lbs[o.i].c, o.x, o.h - (o.cap ? 0.12 : 0) - BH / 2, o.z + 0.5, PW * o.bk);
        if (o.dim) {
          x.globalAlpha = 1;
        }
        if (o.cap) {
          const p = s.pr(o.x, o.h - 0.06, 0.4);
          x.globalAlpha = 1;
          x.fillStyle = GOLD[Math.min(3, this.D.rows[o.i].rk) - 1];
          x.fillRect(p[0] - 0.6 * p[3], p[1] - 0.07 * p[3], 1.2 * p[3], 0.14 * p[3]);
        }
        if (o.s) im(this.t2[o.i][o.msk ? 2 : o.cap ? 1 : 0], o.x, o.h + o.ty + 0.5 * o.s, o.z + 0.2, o.s * 0.98, o.rz, 1 - 0.45 * o.dim, o.ry ? Math.max(0.08, Math.abs(Math.cos(o.ry))) : 1);
      }
      s.mk.forEach(q => q && im(this.m2, q.x, q.y, q.z + 0.25, 1.1 * q.s, q.rz));
      s.cr.forEach(r => im(this.c2w, r.x, r.y + 0.12, 0.2, (0.72 * r.s) / 0.92, -r.rz));
      if (fin && u > this.LD)
        this.cd.forEach((d, i) => {
          const p = this.conf(d, u - this.LD);
          if (!p) return;
          const q = s.pr(p[0], p[1], p[2]);
          if (q[2] < 0.5) return;
          const z = q[3] * 0.15;
          x.globalAlpha = 1;
          x.fillStyle = this.cc[i % this.cc.length];
          x.fillRect(q[0], q[1], z * (0.3 + 0.7 * Math.abs(Math.sin(p[3] * d.w))), z * 1.4);
        });
      x.globalAlpha = 1;
      if (s.wp) {
        const W = this.W / 2,
          H = this.H / 2,
          { v } = s.wp,
          cor = (c, a) => c.replace('rgb', 'rgba').replace(')', `,${a})`),
          D = Math.hypot(W, H),
          R = v < 0 ? (v + 1) ** 2 * 1.36 : 0,
          g = x.createRadialGradient(W, H, v < 0 ? Math.max(0, R - 0.35) * D : Math.max(0, v * 1.4 - 0.3) * D, W, H, Math.max(0.01, v < 0 ? R : Math.max(0.3, v * 1.4)) * D);
        g.addColorStop(0, v < 0 ? cor(this.wc, 1) : cor(this.wc, sg(-v * 1.4, -0.3, 0.3)));
        g.addColorStop(1, cor(this.wc, +(v >= 0)));
        x.fillStyle = g;
        x.fillRect(0, 0, this.W, this.H);
        for (const q of this.wps) {
          const [a, b, , , c, k] = this.wpc(q, s.wp),
            m = this.s2[q.v],
            d = q.s * H * k;
          x.save();
          x.translate(W + a * W, H - b * H);
          x.rotate(c);
          x.drawImage(m, -d / 2, (-d / 2) * (m.height / m.width), d, (d * m.height) / m.width);
          x.restore();
        }
      }
    }
    /* ---------- da tela da última rodada para o show ----------
       Com a tela do jogo à vista (from), nada é montado: o cadeado que abre é o dela e cada pessoa sai do lugar em que está. Sem cadeado,
       as pessoas se juntam numa roda e a luz nasce do meio dela. Sem tela anterior (quem entrou agora), vale a tela própria (.pf-tr) */
    trF() {
      const { D, W: w, H: h, k, box } = this,
        z = box.getBoundingClientRect(),
        A = this.from(),
        n = D.n,
        dim = (this.dim = document.createElement('div')),
        f = (this.fly = document.createElement('div')),
        at = l => {
          const q = l.map(A.rect),
            x0 = Math.min(...q.map(r => r.left)),
            x1 = Math.max(...q.map(r => r.right)),
            y0 = Math.min(...q.map(r => r.top)),
            y1 = Math.max(...q.map(r => r.bottom));
          return [((x0 + x1) / 2 - z.left) / k, ((y0 + y1) / 2 - z.top) / k, Math.max(...q.map(r => Math.min(r.width, r.height))) / k];
        };
      this.scr = null;
      this.trs = A.faces.flat();
      this.lks = A.lock;
      this.shk = A.lock && $('.pf-trh', A.lock);
      this.lkp = A.lock ? at([A.lock]) : [w / 2, h * 0.47, 0];
      const [cx, cy] = this.lkp,
        z1 = Math.min(w, h) * (n > 8 ? 0.1 : 0.13),
        R = Math.min(w * 0.36, h * 0.3, Math.max(z1 * 1.35, (n * z1 * 1.5) / 6.283));
      dim.className = 'pf-dim';
      dim.style.cssText = `--pfx:${cx}px;--pfy:${cy}px;--pfd0:${A.lock ? 0 : 0.72}`;
      box.insertBefore(dim, this.root);
      f.className = 'pf-fly';
      f.innerHTML = '<i class="pf-tro"></i>';
      box.append(f);
      this.o1 = $('.pf-tro', f);
      const s0 = this.state(0),
        L = D.rows.map((r, i) => i).sort((a, b) => D.rows[a].o - D.rows[b].o);
      this.fl0 = L.map((i, j) => {
        const src = A.faces[i],
          a = src.length ? at(src) : null,
          o = s0.P[i],
          p = s0.pr(o.x, o.h + o.ty + 0.5, o.z),
          g = { src, a, i, th: (j / n) * 6.283 - 1.571, R, zr: Math.min(z1, ((6.283 * R) / n) * 0.8), b: [p[0], p[1], p[3] * 0.98] },
          e = (g.n = document.createElement('div'));
        g.z = Math.max(40, g.b[2], Math.min(120, a ? a[2] : 0));
        g.d = A.lock ? -1.45 + j * Math.min(0.055, 0.5 / n) : -2.5 + j * Math.min(0.06, 0.5 / n);
        e.className = 'pf-flf';
        e.innerHTML = av(D.rows[i]);
        e.firstChild.style.setProperty('--pfz', g.z + 'px');
        f.append(e);
        return g;
      });
    }
    /* a tela do jogo volta a ser como era: ícones, cadeado */
    trX() {
      (this.trs || []).forEach(e => {
        e.style.visibility = '';
        delete e.dataset.pfh;
      });
      if (this.lks && this.from) {
        this.lks.style.transform = '';
        this.lks.style.removeProperty('--pfgl');
        if (this.shk) this.shk.style.transform = '';
      }
      this.trs = null;
    }
    leave() {
      if (!this.from) return;
      this.trX();
      this.lks = this.shk = null;
      this.from = null;
      if (this.dim) this.dim.remove();
      this.dim = null;
      this.gone = 1; // daqui em diante só os ícones que ainda estão pousando
    }
    /* o tempo desta parte (u). Quem abre atrasado vê a passagem inteira, mais depressa, e um engasgo do aparelho não a pula: cada quadro anda
       no máximo 0,1 s. A cena espera por ela (min(t, u), em draw) e depois alcança a hora de todos aos poucos (lagD) */
    trU(t) {
      if (this.ul == null) {
        this.ul = t > 3 ? 9 : -2.65;
        this.ut = t;
      }
      const v = t < 0.3 ? cl((0.3 - this.ul) / (0.3 - t), 0.9, 2) : 2;
      this.ul += Math.min(0.1, Math.max(0, t - this.ut)) * v;
      this.ut = t;
      if (t - this.ul > 6.5) this.ul = 9; // ficou em segundo plano ou alguém pulou: vai direto para a hora de todos
      return this.ul;
    }
    trFT(t) {
      const u = this.trU(t);
      if (u >= 0.3) {
        if (this.from) this.o.past();
        this.leave();
        this.fly.style.display = 'none';
        this.root.style.clipPath = '';
        this.gone = 2;
        this.lag = u < 9 ? Math.max(0, t - u) : 0;
        this.te = t;
        this.lagD = Math.max(1.5, this.lag);
        return;
      }
      const [cx, cy] = this.lkp,
        lock = !!this.lks || this.lk1,
        R0 = Math.hypot(Math.max(cx, this.W - cx), Math.max(cy, this.H - cy)) + 4,
        p = sg(u, -1.42, 1.15, x => x * x * (2.2 - 1.2 * x)),
        r = p * R0;
      this.lk1 = lock;
      this.shut = p <= 0;
      if (p >= 1) this.root.style.clipPath = '';
      else this.root.style.clipPath = `circle(${r.toFixed(1)}px at ${cx}px ${cy}px)`;
      this.o1.style.cssText = `left:${cx}px;top:${cy}px;width:${2 * r}px;height:${2 * r}px;opacity:${p > 0 && p < 1 ? 1 : 0}`;
      if (this.dim) this.dim.style.opacity = sg(u, -2.6, lock ? 1 : 0.8, E.s);
      if (this.lks) {
        const q = sg(u, -2, 0.45),
          sh = q > 0 && q < 1 ? Math.sin(u * 70) * 9 * q : 0,
          op = sg(u, -1.55, 0.22, E.b);
        this.lks.style.transform = `rotate(${sh}deg) scale(${1 + 0.35 * op})`;
        if (this.shk) this.shk.style.transform = `translateY(${-3.2 * op}px) rotate(${op * 24}deg)`;
        this.lks.style.setProperty('--pfgl', op);
      }
      // a roda: ganha velocidade, se fecha um instante antes da luz e se abre com ela
      const spin = 1.1 * Math.pow(Math.max(0, u + 2.5), 2.1),
        sq = 1 - 0.3 * sg(u, -1.85, 0.42, E.io) + 0.5 * sg(u, -1.43, 0.3, E.o);
      this.fl0.forEach(f => {
        const go = lock ? f.d : -1.43,
          p = sg(u, go, -0.06 - go, E.io);
        let x, y, z, o, s;
        if (lock) {
          const a = f.a || [cx, cy, 0];
          x = lp(a[0], f.b[0], p);
          y = lp(a[1], f.b[1], p) - Math.sin(p * 3.14) * 70;
          z = lp(a[2], f.b[2], p) * (1 + 0.3 * Math.sin(p * 3.14));
          o = f.a ? sg(u, f.d - 0.16, 0.16) : p > 0 ? 1 : 0;
          s = u >= f.d;
        } else {
          const j = sg(u, f.d, 0.78, E.io),
            th = f.th + spin,
            q = f.R * sq,
            X = cx + Math.cos(th) * q,
            Y = cy + Math.sin(th) * q,
            a = f.a || [cx, cy, 0];
          x = lp(lp(a[0], X, j), f.b[0], p);
          y = lp(lp(a[1], Y, j) - Math.sin(j * 3.14) * 26, f.b[1], p) - Math.sin(p * 3.14) * 40;
          z = lp(lp(a[2], f.zr, j), f.b[2], p) * (1 + 0.16 * Math.sin(j * 3.14) + 0.25 * Math.sin(p * 3.14));
          o = f.a ? sg(u, f.d - 0.14, 0.14) : j > 0 ? 1 : 0;
          s = u >= f.d;
        }
        if (!this.gone && s !== f.s) {
          f.s = s;
          f.src.forEach(e => {
            e.style.visibility = s ? 'hidden' : '';
            s ? (e.dataset.pfh = 1) : delete e.dataset.pfh;
          });
        }
        f.n.style.transform = `translate(${x - f.z / 2}px,${y - f.z / 2}px) scale(${(z / f.z).toFixed(3)})`;
        f.n.style.opacity = o * (1 - sg(u, 0.02, 0.14));
      });
      // a luz cobriu a tela inteira: por baixo o jogo já pode mudar para o fim
      if (p >= 1 && this.from) this.o.past();
    }
    trB() {
      this.gone = 0;
      if (this.from) return this.trF();
      if (this.ul != null) return (this.gone = 2); // refeita depois da passagem
      const { D, tv, W: w, H: h, k, box } = this,
        L = D.rows.map((r, i) => [r, i]).sort((a, b) => a[0].o - b[0].o),
        Z = D.last;
      const lk = `<span class="pf-trl">${Z.seal ? '<svg class="pf-sv" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path class="pf-trh" d="M8 11V8a4 4 0 0 1 8 0v3"/><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor"/></svg>' : sv('<path d="M12 3l2.4 5 5.6.8-4 3.9.9 5.5L12 15.6 7.1 18.2l.9-5.5-4-3.9 5.6-.8z"/>')}</span>`;
      const ro = L.map(([r, i]) => `<div class="pf-trr" data-i="${i}">${av(r)}<b class="pf-trn">${esc(r.nm)}</b><span class="pf-trp">${r.a == null ? '' : esc(r.a)}</span></div>`).join('');
      const tx = `<span class="pf-trx"><b class="pf-trk1">${Z.k}</b><small class="pf-trk2">${Z.d}</small></span>`,
        hd = `<div class="pf-trt"><b class="pf-trt1">${Z.t}</b><small class="pf-trt2">${esc(D.nm)}</small></div>`;
      const e = (this.scr = document.createElement('div'));
      e.className = 'pf-tr';
      e.innerHTML = tv
        ? `${hd}<div class="pf-trk">${lk}${tx}</div><div class="pf-trg" style="--pfcols:${D.n > 8 ? 4 : Math.min(4, Math.ceil(D.n / 2))}">${ro}</div>`
        : `${hd}<div class="pf-trb ${this.o.tv && D.n > 7 ? 'pf-trb2' : ''}"><div class="pf-trk">${lk}${tx}</div>${ro}</div>`;
      box.insertBefore(e, this.root);
      const f = (this.fly = document.createElement('div'));
      f.className = 'pf-fly';
      box.append(f);
      const z = box.getBoundingClientRect(),
        at = x => {
          const q = x.getBoundingClientRect();
          return [(q.left + q.width / 2 - z.left) / k, (q.top + q.height / 2 - z.top) / k, q.width / k];
        };
      this.lks = $('.pf-trl', e);
      this.lkp = at(this.lks);
      this.shk = $('.pf-trh', e);
      f.innerHTML = '<i class="pf-tro"></i>';
      this.o1 = $('.pf-tro', f);
      const s0 = this.state(0);
      this.fl0 = $$('.pf-trr', e).map((x, j) => {
        const i = +x.dataset.i,
          a = at($('.pf-av', x)),
          o = s0.P[i],
          p = s0.pr(o.x, o.h + o.ty + 0.5, o.z),
          n = document.createElement('div'),
          z = Math.max(40, p[3] * 0.98);
        n.className = 'pf-flf';
        n.innerHTML = av(D.rows[i]);
        n.firstChild.style.setProperty('--pfz', z + 'px');
        f.append(n);
        return { x, n, a: [a[0], Math.min(a[1], h + 30), a[2]], b: [p[0], p[1], p[3] * 0.98], z, d: -1.45 + j * Math.min(0.055, 0.5 / D.n) };
      });
    }
    trT(t) {
      this.shut = false;
      if (this.gone === 2) return;
      if (this.from || this.gone) return this.trFT(t);
      const on = t < 0.3;
      if (this._tr !== on) {
        this._tr = on;
        this.scr.style.display = this.fly.style.display = on ? '' : 'none';
        if (!on) this.root.style.clipPath = '';
      }
      if (!on) return;
      const [cx, cy] = this.lkp,
        R0 = Math.hypot(Math.max(cx, this.W - cx), Math.max(cy, this.H - cy)),
        p = sg(t, -1.42, 1.15, x => x * x * (2.2 - 1.2 * x)),
        r = p * R0;
      this.root.style.clipPath = `circle(${r.toFixed(1)}px at ${cx}px ${cy}px)`;
      this.o1.style.cssText = `left:${cx}px;top:${cy}px;width:${2 * r}px;height:${2 * r}px;opacity:${p > 0 && p < 1 ? 1 : 0}`;
      const q = sg(t, -2, 0.45),
        sh = q > 0 && q < 1 ? Math.sin(t * 70) * 9 * q : 0,
        op = sg(t, -1.55, 0.22, E.b);
      this.lks.style.transform = `rotate(${sh}deg) scale(${1 + 0.35 * op})`;
      if (this.shk) this.shk.style.transform = `translateY(${-3.2 * op}px) rotate(${op * 24}deg)`;
      this.lks.style.setProperty('--pfgl', op);
      this.fl0.forEach(f => {
        const p = sg(t, f.d, -0.06 - f.d, E.io),
          s = t < f.d;
        f.n.style.visibility = s ? 'hidden' : '';
        const a = $('.pf-av', f.x);
        a.style.visibility = s ? '' : 'hidden';
        f.x.style.opacity = 1 - sg(t, f.d, 0.4);
        f.x.style.transform = s ? '' : `scale(${1 - 0.06 * sg(t, f.d, 0.4)})`;
        const z = (lp(f.a[2], f.b[2], p) / f.z) * (1 + 0.3 * Math.sin(p * 3.14));
        f.n.style.transform = `translate(${lp(f.a[0], f.b[0], p) - f.z / 2}px,${lp(f.a[1], f.b[1], p) - Math.sin(p * 3.14) * 70 - f.z / 2}px) scale(${z.toFixed(3)})`;
        f.n.style.opacity = 1 - sg(t, 0.02, 0.14);
      });
    }
    /* ---------- textos ---------- */
    hud() {
      const { D, tv, W: w, H: h, T, o } = this,
        R = D.rows,
        n = D.n,
        k = tv ? 1.6 : Math.min(1.15, w / 372),
        el = this.el,
        px = tv ? ((o.pad || 0) / 100) * w : 0,
        py = (this.py = ((o.pad || 0) / 100) * h);
      el('pf-vg');
      this.hn = el('pf-hn', `<i class="pf-hni">${D.ic}</i><b class="pf-hnt">${esc(D.nm)}</b>`, `--pff:${21 * k}px;top:${(tv ? 26 : h * 0.07) + py}px`);
      const f1 = Math.min(tv ? 150 : 112 * k, w * 0.27);
      this.ti = el('pf-ti', '<b class="pf-tiw">Placar</b><b class="pf-tiw">final</b>', `--pff:${f1}px;top:${(tv ? 96 : h * 0.07 + 58 * k) + py}px`);
      this.tw = $$('.pf-tiw', this.ti);
      this.hq = el('pf-hq', '', `--pff:${30 * k}px;top:${(tv ? 34 : h * 0.05) + py}px`);
      // os nomes na ordem em que estão na tela: T.fin começa por quem venceu
      this.hqt = this.dl.length === 2 ? this.dl.map(i => R[i].nm.replace(/ /g, '\u00a0')).join(' ou ') + '?' : 'Quem vence?';
      this.hq.textContent = this.hqt;
      this.hqb = this.hq.offsetTop + this.hq.offsetHeight;
      this.hq.textContent = '';
      this.hr = el('pf-hr', '', `--pff:${19 * k}px;--pfm:${w - 24}px`);
      this.hrk = '';
      const per = tv ? n : n > 8 ? 8 : n,
        z = Math.min(tv ? 44 : 38, (w - 16) / per - 6);
      this.sl = el(
        'pf-sl',
        R.map((x, i) => `<div class="pf-s1"><i class="pf-s1n">${i + 1}</i>${av(x)}</div>`).join(''),
        `--pfz:${z}px;grid-template-columns:repeat(${per},${z + (tv ? 16 : 6)}px);gap:7px 0;padding-bottom:${12 + py}px`,
      );
      this.s1 = $$('.pf-s1', this.sl);
      // quem venceu: numa linha, ou em duas se a letra crescer com isso; a conta do tamanho é pela largura de verdade
      const nmw = T.fin.map(i => R[i].nm),
        w1 = T.tie ? 'Empate' : R[0].big || R[0].nm,
        big = l => Math.min((tv ? 122 : 112 * k) / (l.length > 1 ? 1.5 : 1), (w - (tv ? 790 : 34)) / Math.max(...l.map(x => mw(x, 'Bricolage Grotesque')))),
        b2 = two(w1, 1),
        W1 = big([w1]) >= big(b2) * 0.78 ? [w1] : b2;
      this.nf = big(W1);
      this.nt = (tv ? 16 : h * 0.03) + py;
      this.nm = el('pf-big', W1.map(q => `<div>${[...q].map(x => `<span class="pf-bl">${x === ' ' ? '&nbsp;' : esc(x)}</span>`).join('')}</div>`).join(''), `--pff:${this.nf}px;top:${this.nt}px`);
      this.nl = $$('.pf-bl', this.nm);
      this.nl2 = W1.length > 1;
      this.nh = this.nf * W1.length * 0.95;
      this.ns = el(
        'pf-sub',
        esc(T.tie ? (nmw.length > 3 ? `${nmw.length} ${D.team ? 'equipes' : 'pessoas'} dividem o topo` : `${some(nmw)} dividem o topo`) : D.why),
        `--pff:${tv ? 30 : 20}px;top:${this.nt + this.nh + this.nf * 0.12}px`,
      );
      const hx = this.hx
        .map(
          a =>
            `<div class="pf-hx" style="background:linear-gradient(120deg,${rg(a.c, 0.18)},${rg(a.c, 0)} 65%),var(--panel2);box-shadow:inset 0 0 0 1px ${rg(a.c, 0.45)}"><span class="pf-hxi" style="background:${a.c}">${sv(a.ic, 2)}</span><div class="pf-hxt"><small class="pf-hx1">${esc(a.t)}</small><b class="pf-hx2">${a.who.length ? a.who.map((p, k, l) => `${k && k === l.length - 1 ? 'e ' : ''}<span class="pf-hxw">${esc(p.nm)}${k < l.length - 2 ? ',' : ''}</span>`).join(' ') : 'A mesa toda'}</b><p class="pf-hx3">${esc(a.d)}</p></div>${a.who.length ? `<span class="pf-hxa">${a.who.slice(0, 4).map(av).join('')}</span>` : ''}</div>`,
        )
        .join('');
      const row = x =>
          `<button class="pf-rw ${x.me ? 'me' : ''}" ${o.tv ? 'tabindex="-1"' : `data-pv="${esc(x.pv)}"`}><i class="pf-rwp">${x.rk}º</i>${av(x)}<b class="pf-rwn">${esc(x.nm)}</b><span class="pf-rwv">${x.x || ''}${x.f}</span>${o.tv ? '' : sv('<path d="M9 6l6 6-6 6"/>', 2.4)}</button>`,
        rw = R.map(row).join('');
      const mn = o.tv ? '' : `<button class="icon-btn press" data-pff="min" aria-label="Minimizar">${sv('<path d="M6 9l6 6 6-6"/>', 2)}</button>`,
        note = D.note ? `<p class="pf-d">${D.note}</p>` : '',
        ft = o.tv ? '' : `<div class="pf-f">${D.foot}</div>`;
      this.cl = null;
      this.pnl = null;
      if (tv) {
        const fh = ft ? 70 : 0,
          rh = Math.min(44, (h - 116 - fh - 2 * py - (D.note ? 40 : 0)) / n - 5);
        this.cl = [
          el('pf-cl', `<div class="pf-h"><span class="pf-ht">Classificação</span>${mn}</div>${rw}${note}${ft}`, `left:${26 + px}px;top:${34 + py}px;gap:5px;--pfrh:${rh}px;width:300px`),
          el('pf-cl', `${hx ? '<div class="pf-h"><span class="pf-ht">Destaques da partida</span></div>' : ''}${hx}<div class="pf-x">${o.tv ? '' : D.extra}</div>`, `width:350px;gap:9px`),
        ];
        this.cx = [360 + px, 440 + px];
        const c = this.cl[1],
          zf = Math.min(1, (h - 60 - 2 * py) / c.scrollHeight);
        c.style.zoom = zf;
        c.style.top = (34 + py) / zf + 'px';
        c.style.right = (26 + px) / zf + 'px';
      } else if (this.sep) {
        this.go = el('pf-go', `<button class="nbtn pri press pf-gob" data-pff="dq">${hx ? 'Ver destaques' : 'Ver classificação'}</button>${mn}`);
        this.dqh = { hx, row, mn, note, ft };
        this.dq = null;
        if (this.pg) this.page(1);
      } else {
        this.pnl = el(
          'pf-pn',
          `<div class="pf-t">${hx ? '<div class="pf-tb"><b class="pf-tbb" data-pft="0" aria-pressed="true">Destaques</b><b class="pf-tbb" data-pft="1" aria-pressed="false">Classificação</b></div>' : '<b class="pf-ht">Classificação</b>'}</div><div class="pf-b">${hx}</div><div class="pf-b" hidden><div class="pf-rws ${n > 6 ? 'two' : ''}">${rw}</div>${note}</div>`,
          `height:${Math.round(h * (h < 600 ? 0.56 : 0.53))}px;padding-bottom:${py}px`,
        );
        this.pb = $$('.pf-b', this.pnl);
        if (!hx) this.tb = 1;
        if (this.tb) this.tab(this.tb, 1);
        this.pb.forEach(b => {
          const was = b.hidden;
          b.hidden = false;
          const f = Math.min(1, b.clientHeight / b.scrollHeight);
          [...b.children].forEach(c => {
            c.style.zoom = f;
          });
          b.hidden = was;
        }); // na TV em pé ninguém rola: diminui até caber
      }
      this.sk = o.tv ? null : el('pf-sk', '<button class="pf-skb press" data-pff="skip">Pular para o pódio</button>');
      this.hxs = this.sep ? [] : $$('.pf-hx', this.root);
      this.fl = el('pf-fl');
    }
    /* celular: a tela de destaques, em 2D, cobre a cena inteira. As medalhas do pódio em 3D passam por cima dela e pousam no pódio de lá */
    page(still) {
      const { D, o } = this,
        R = D.rows,
        H = this.dqh,
        top = R.slice(0, 3),
        rest = R.slice(3).map(H.row).join(''),
        x = `<div class="pf-x">${D.extra}</div>`,
        ord = [1, 0, 2].filter(i => top[i]),
        cw = Math.min(this.W - 28, 440) / ord.length - 14;
      const pod = ord
        .map(i => {
          const p = top[i],
            j = Math.min(p.rk, 3) - 1,
            fs = Math.min(18, cw / Math.max(...p.nm.split(' ').map(q => mw(q, 'Lilita One', 400))));
          return `<button class="pf-dqi press ${p.me ? 'me' : ''}" data-i="${i}" data-pv="${esc(p.pv)}" style="--pfdz:${j ? 66 : 88}px;--pfdh:${[118, 90, 72][j]}px;--pfdm:${MET[j]};--pfd1:${mx(p.c, '#ffffff', 0.1)};--pfd2:${mx(p.c, '#12041c', 0.35)};--pfdf:${fs}px"><span class="pf-dqm">${j ? '' : CROWN}${av(p)}</span><span class="pf-dqn">${esc(p.nm)}</span><span class="pf-dqk"><span class="pf-dqx">${p.f}</span><span class="pf-dql">${p.rk}º${p.x || ''}</span></span></button>`;
        })
        .join('');
      const e = (this.dq = this.el(
        'pf-dq',
        `<div class="pf-dqb"></div><div class="pf-dqh"><div class="pf-dqt"><b class="pf-dqt1">Fim da partida</b><span class="pf-dqt2">${esc(D.sub || D.nm)}</span></div><button class="icon-btn press" data-pff="pod" aria-label="Voltar ao pódio">${sv('<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/>', 2)}</button>${H.mn}</div>
        <div class="pf-dqs"><div class="pf-dqp" style="background:radial-gradient(circle at 50% 34%,${D.c1},${mx(D.c1, '#1a0626', 0.42)})"><div class="pf-dqg" style="--pfcols:${ord.length}">${pod}</div></div>${H.hx ? `<b class="pf-dqa">Destaques</b>${H.hx}${x}` : ''}${rest ? `<b class="pf-dqa">Classificação</b>${rest}` : ''}${H.note}<p class="pf-d">Toque em alguém para ver a partida, rodada a rodada.</p>${H.hx ? '' : x}</div>${H.ft}`,
      ));
      const A = (q, k, v) => q && q.animate(k, { fill: 'backwards', ...v }),
        q1 = s => e.querySelector(s),
        SP = 'cubic-bezier(.3,1.5,.5,1)',
        IO = 'cubic-bezier(.65,0,.3,1)',
        EO = 'cubic-bezier(.2,.8,.2,1)';
      this.pg = 1;
      if (still || o.calm) return this.pause();
      // onde cada medalha está agora na cena; ela sai de lá, e a cena fica parada por baixo até a volta
      const M = this.S.P.slice(0, 3).map(p => this.S.pr(p.x, p.h + p.ty + 0.5 * p.s, p.z).concat(p.s));
      this.lift = 1;
      this.draw(this.t);
      this.lift = 0;
      this.pause();
      const h = this.H,
        Z = 760,
        dl = i => [190, 95, 0][i];
      SND = o.snd;
      S.page(ord.map(i => (dl(i) + Z) / 1000).sort((a, b) => a - b));
      A(q1('.pf-dqb'), [{ transform: 'translateY(102%)' }, { transform: 'none' }], { duration: 560, easing: IO });
      A(q1('.pf-dqh'), [{ opacity: 0, transform: 'translateY(-16px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: 430, easing: EO });
      A(q1('.pf-dqp'), [{ transform: `translateY(${h}px)` }, { transform: 'none' }], { duration: 620, delay: 60, easing: EO });
      A(q1('.pf-f'), [{ transform: 'translateY(110%)' }, { transform: 'none' }], { duration: 420, delay: 120, easing: EO });
      $$('.pf-dqi', e).forEach(b => {
        const i = +b.dataset.i,
          m = b.querySelector('.pf-dqm'),
          w = m.offsetWidth,
          d = dl(i),
          [X, Y, , pz, ps] = M[i],
          k0 = (pz * ps) / w,
          c = m.cloneNode(true);
        let x1 = w / 2,
          y1 = w / 2;
        // o lugar final é medido pelo leiaute, sem as animações
        for (let q = m; q && q !== e; q = q.offsetParent) {
          x1 += q.offsetLeft;
          y1 += q.offsetTop;
        }
        c.querySelector('.pf-dqw')?.remove();
        c.classList.add('pf-dqf');
        ['--pfdz', '--pfdm'].forEach(v => c.style.setProperty(v, b.style.getPropertyValue(v)));
        e.append(c);
        m.style.visibility = 'hidden';
        c.animate(
          Array.from({ length: 21 }, (_, j) => {
            const u = j / 20,
              v = E.s(u),
              up = Math.sin(Math.PI * u) * (i ? 50 : 84);
            return { transform: `translate(${lp(X, x1, v) - w / 2}px,${lp(Y, y1, v) - up - w / 2}px) scale(${lp(k0, 1, v)})` };
          }),
          { duration: Z, delay: d, fill: 'both' },
        ).onfinish = () => {
          m.style.visibility = '';
          c.remove();
        };
        A(m, [{ transform: 'none' }, { transform: 'translateY(5px) scale(1.12,.86)', offset: 0.3 }, { transform: 'translateY(-5px) scale(.95,1.06)', offset: 0.62 }, { transform: 'none' }], { duration: 360, delay: d + Z, fill: 'none', easing: 'ease-out' });
        A(b.querySelector('.pf-dqk'), [{ transform: 'scaleY(0)' }, { transform: 'none' }], { duration: 480, delay: d + 330, easing: SP });
        A(b.querySelector('.pf-dqn'), [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: d + Z - 60, easing: EO });
        ['.pf-dqx', '.pf-dql'].forEach(q => A(b.querySelector(q), [{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'none' }], { duration: 360, delay: d + Z + 20, easing: SP }));
        A(b.querySelector('.pf-dqw'), [{ opacity: 0, transform: 'translateY(-46px) rotate(-18deg)', easing: 'cubic-bezier(.5,0,.9,.6)' }, { opacity: 1, transform: 'rotate(4deg)', offset: 0.6 }, { transform: 'translateY(-7px) rotate(-3deg)', offset: 0.8 }, { opacity: 1, transform: 'none' }], { duration: 560, delay: d + Z + 40 });
      });
      [...e.querySelector('.pf-dqs').children].slice(1, 14).forEach((q, i) => A(q, [{ opacity: 0, transform: 'translateY(34px) scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 460, delay: 560 + i * 75, easing: SP }));
    }
    // volta ao pódio: a cena recomeça por baixo e a tela desce
    podium() {
      const e = this.dq;
      if (!e) return;
      this.pg = 0;
      this.dq = null;
      this.play();
      if (this.o.calm) return e.remove();
      S.back();
      e.style.pointerEvents = 'none';
      e.animate([{ transform: 'none' }, { transform: 'translateY(102%)' }], { duration: 460, easing: 'cubic-bezier(.65,0,.3,1)', fill: 'forwards' }).onfinish = () => e.remove();
    }
    // correção com a tela aberta: cada um desliza do lugar de antes para o novo, e o número que mudou pula
    dqSpots() {
      return this.dq && new Map($$('[data-pv]', this.dq).map(b => [b.dataset.pv, { r: b.getBoundingClientRect(), v: b.querySelector('.pf-dqx,.pf-rwv').textContent }]));
    }
    dqMove(old, top) {
      const e = this.dq;
      if (!e || !old) return;
      e.querySelector('.pf-dqs').scrollTop = top;
      if (this.o.calm) return;
      $$('[data-pv]', e).forEach(b => {
        const a = old.get(b.dataset.pv),
          r = b.getBoundingClientRect(),
          v = b.querySelector('.pf-dqx,.pf-rwv');
        if (!a) return;
        const x = (a.r.left + a.r.width / 2 - r.left - r.width / 2) / this.k,
          y = (a.r.bottom - r.bottom) / this.k;
        if (Math.abs(x) + Math.abs(y) > 2) b.animate([{ transform: `translate(${x}px,${y}px)` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.3,1.25,.5,1)' });
        if (a.v !== v.textContent) v.animate([{ transform: 'none' }, { transform: 'scale(1.45)', offset: 0.35 }, { transform: 'none' }], { duration: 480, delay: 120, easing: 'ease-out' });
      });
    }
    tab(v, still) {
      v = +v;
      this.tb = v;
      if (!this.pnl) return;
      $$('.pf-tbb', this.pnl).forEach(b => b.setAttribute('aria-pressed', +b.dataset.pft === v));
      this.pb.forEach((b, i) => {
        b.hidden = i !== v;
      });
      if (!still && !this.o.calm)
        $$(v ? '.pf-rw' : '.pf-hx', this.pb[v]).forEach((e, k) => {
          if (v)
            e.animate(
              [
                { opacity: 0, transform: 'translateY(14px)' },
                { opacity: 1, transform: 'none' },
              ],
              { duration: 320, delay: Math.min(k, 8) * 35, easing: 'cubic-bezier(.2,1.2,.4,1)', fill: 'backwards' },
            );
        });
    }
    foot(h) {
      const e = $('.pf-f', this.root);
      if (e) e.innerHTML = h;
      if (this.dqh) this.dqh.ft = `<div class="pf-f">${h}</div>`;
    }
    extra(h) {
      const e = $('.pf-x', this.root);
      this.D.extra = h;
      if (e && !this.o.tv) e.innerHTML = h;
    }
    jump(id) {
      const j = this.D.rows.findIndex(r => r.pv === id || (r.ids || []).includes(id));
      if (j >= 0 && this.t != null) this.hop.push([this.t + 0.05, j]);
    }
    hudT(t, s) {
      const { T, D, tv, H: h, py } = this,
        R = D.rows,
        u = s.u,
        fin = s.fin,
        op = (e, o) => {
          if (e._o !== o) {
            e._o = o;
            e.style.opacity = o;
            e.style.visibility = o ? '' : 'hidden';
          }
        },
        tx = (e, v) => {
          if (e._v !== v) {
            e._v = v;
            e.textContent = v;
          }
        };
      {
        const p = sg(t, 0.1, 0.45, E.b),
          x = sg(t, 2.25, 0.4, E.i);
        this.hn.style.transform = `translateY(${-x * 160}px) scale(${lp(0.6, 1, p)})`;
        op(this.hn, cl(p * 2) * (1 - x));
        const e = sg(t, 2.15, 0.5, E.i);
        this.tw.forEach((b, i) => {
          const q = t - (0.3 + i * 0.32),
            a = cl(q / 0.13),
            z = q < 0.13 ? lp(3, 1, a * a) : 1 - 0.1 * Math.exp(-(q - 0.13) * 9) * Math.cos((q - 0.13) * 24);
          b.style.transform = `scale(${(z * lp(1, 1.5, e)).toFixed(3)})`;
          b.style.opacity = cl(a * 1.6) * (1 - e);
        });
        op(this.ti, t > 0.25 && e < 1 ? 1 : 0);
      }
      // alto da tela: a pergunta da vez e, quando alguém para, quem foi
      let g = null,
        nx = null;
      for (const q of this.gs.slice(0, T.nd)) {
        if (t >= q.t) g = q;
        else if (!nx) nx = q;
      }
      const ga = g ? t - g.t : 9,
        nxt = nx ? nx.t - (g ? g.t : 0) : 1.1,
        show = g && ga < Math.max(0.5, nxt * 0.72) && t < T.Td,
        ha = sg(t, T.T0 - 0.3, 0.3) * (1 - sg(t, T.Tb - 0.1, 0.25));
      const res = show;
      if (res) {
        const r = R[g.ix[0]],
          id = '' + g.s,
          c = r.c;
        if (this.hrk !== id) {
          this.hrk = id;
          const H = this.hr;
          H.style.boxShadow = `0 0 0 .13em #ffc83d,0 .36em 0 .1em ${mx(c, '#12041c', 0.6)},0 1em 1.7em rgba(0,0,0,.4)`;
          H.innerHTML = `<em class="pf-hrp" style="background:linear-gradient(${mx(c, '#ffffff', 0.12)},${mx(c, '#12041c', 0.16)});--pfsk:${mx(c, '#14061e', 0.74)}">${r.rk}º</em><div class="pf-hrn" style="background:linear-gradient(${mx(c, '#160a20', 0.66)},${mx(c, '#0c0414', 0.82)})">${av(r)}<span class="pf-hrt"><b class="pf-hr1">${esc(some(g.ix.map(i => R[i].nm)))}</b><small class="pf-hr2">${esc(D.lbl(r.f))}</small></span></div>`;
        }
        const q = t - g.t,
          e = sg(q, 0, 0.28, E.b);
        this.hr.style.transform = `translate(-50%,${(tv ? 26 : h * 0.04) + py - (1 - e) * 24}px) scale(${lp(0.7, 1, e)})`;
        op(this.hr, cl(e * 2) * ha);
      } else op(this.hr, 0);
      const txt = t >= T.Td - 0.2 ? (t >= T.Ts && T.tie ? 'Pararam juntos!' : this.hqt) : nx ? `Quem fica em ${R[nx.ix[0]].rk}º?` : '';
      if (txt) tx(this.hq, txt);
      op(this.hq, res || !txt ? 0 : ha);
      this.s1.forEach((e, i) => {
        const q = this.gr[i],
          on = R[i].rk > 1 && t >= q.t && q.t < T.Ts,
          p = on ? sg(t, q.t + 0.25, 0.4, E.b) : 0,
          a = e.children[1];
        a.style.transform = `translateY(${(1 - p) * -40}px) scale(${lp(1.7, 1, p)})`;
        a.style.opacity = on ? cl(p * 2) : 0;
      });
      const so = sg(t, T.T0 - 0.4, 0.5, E.o) * (1 - sg(t, T.Tb - 0.1, 0.35, E.i));
      this.sl.style.transform = `translateY(${(1 - so) * 110}%)`;
      op(this.fl, +(fin ? (u > this.LD ? 0.6 * (1 - sg(u, this.LD, 0.4, E.o)) : 0) : 0).toFixed(3));
      this.nl.forEach((e, i) => {
        const p = sg(u, this.LD + 0.08 + i * 0.04, 0.42, E.b);
        e.style.transform = p === 1 ? '' : `translateY(${(1 - p) * -60}%) scale(${lp(2.4, 1, cl(p, 0, 1.3))}) rotate(${(1 - p) * (i % 2 ? 14 : -14)}deg)`;
        e.style.opacity = cl(p * 2.4);
      });
      const z = lp(1, this.nl2 ? 0.4 : 0.52, s.pn);
      this.nm.style.transform = `scale(${z})`;
      {
        const p = sg(u, this.LD + 1.9, 0.4, E.b);
        this.ns.style.transform = `translateY(${(1 - p) * 20 - this.nh * (1 - z) - s.pn * 2}px) scale(${lp(1, 0.88, s.pn)})`;
        op(this.ns, cl(p) * (1 - cl(s.pn * 2)));
      }
      if (this.sep) {
        const p = sg(t, T.Tp, 0.5, E.b);
        this.go.style.transform = `translateY(${(1 - p) * 70}px)`;
        op(this.go, cl(p * 2));
      } else if (this.pnl) {
        this.pnl.style.transform = `translateY(${(1 - sg(t, T.Tp, 0.9, E.io)) * 104}%)`;
        this.pnl.style.visibility = fin ? '' : 'hidden';
        // TV em pé: destaques e classificação se revezam, sem ninguém tocar
        if (this.hx.length) {
          const q = t - T.Tp - 2 - this.hx.length * 0.45,
            v = q < 7 ? 0 : 1 - (Math.floor((q - 7) / 9) % 2);
          if (v !== this.tb) this.tab(v);
        }
      } else {
        const a = sg(u, 3, 0.6, E.o);
        this.cl.forEach((c, i) => {
          c.style.transform = `translateX(${(1 - a) * this.cx[i] * (i ? 1 : -1)}px)`;
          op(c, a ? 1 : 0);
        });
      }
      if (this.sk) op(this.sk, t < T.Tc - 0.4 ? cl((this.skT || -9) - t) : 0);
      this.hxs.forEach((e, i) => {
        const p = sg(t, T.Tp + (tv ? 0 : 0.45) + i * (tv ? 0.9 : 0.45), 0.5, E.b);
        e.style.transform = p === 1 ? '' : `translateY(${(1 - p) * 26}px) scale(${lp(0.86, 1, p)})`;
        e.style.opacity = cl(p * 2);
      });
    }
    draw(t) {
      this.t = t;
      this.trT(t);
      // enquanto a luz não abriu, a cena não se vê: sem desenhá-la, a passagem anda solta em qualquer aparelho
      if (this.shut) return;
      if (this.gone === 1 || this.from) t = Math.min(t, this.ul);
      else if (this.lag && t >= this.te && t < this.te + this.lagD) t -= this.lag * (1 - E.s((t - this.te) / this.lagD));
      const s = (this.S = this.state(t));
      if (this.lift) {
        s.P.slice(0, 3).forEach(o => (o.s = 0)); // as medalhas foram para a tela de destaques
        s.cr = [];
      }
      this.q ? this.r3(t, s) : this.r2(t, s);
      this.hudT(t, s);
    }
    /* marca os sons dos próximos 0,3 s. Depois de um engasgo ainda toca o que passou há menos de 0,6 s; pular a revelação
       (salto de vários segundos) não solta tudo de uma vez */
    sound(t) {
      const to = t + 0.3,
        from = Math.max(this.sn, t - 0.6);
      if (SND && to > from)
        this.ev.forEach(([a, fn]) => {
          if (a > from && a <= to) {
            AHEAD = Math.max(0, a - t);
            try {
              fn();
            } catch (_) {}
            AHEAD = 0;
          }
        });
      this.sn = Math.max(this.sn, to);
    }
    /* ---------- o relógio ---------- */
    play() {
      if (this.dead) return;
      if (!this.box) this.build();
      cancelAnimationFrame(this.raf);
      if (this.o.calm) this.t0 = performance.now() - (this.T.END + 60) * 1000;
      SND = this.o.snd;
      // com a tela de destaques aberta a cena não se vê: fica parada, sem gastar bateria
      if (this.pg) {
        this.raf = 0;
        return this.draw((performance.now() - this.t0) / 1000);
      }
      // os sons já marcados não tocam de novo quando a cena é refeita no meio
      const now0 = (performance.now() - this.t0) / 1000;
      this.sn = this.sn > now0 && this.sn < now0 + 0.4 ? this.sn : now0 - 0.05;
      let pv = 0,
        ds = [],
        fr = 0;
      const fim = Math.max(this.T.END, this.T.Tp + this.hx.length * 0.9 + 2);
      const f = now => {
        if (this.dead || !this.box.isConnected) return;
        const t = (now - this.t0) / 1000;
        // movimento reduzido e Modo Desempenho: a festa acaba e a cena fica parada
        if (this.o.calm || (this.o.slow && this.tv && t > fim)) {
          this.draw(this.o.calm ? fim : t);
          this.raf = 0;
          return;
        }
        this.raf = requestAnimationFrame(f);
        if (t > this.T.END + 45 && (fr ^= 1)) return; // cena parada há muito tempo: metade dos quadros
        this.sound(t);
        this.draw(t);
        // desce de nível se o aparelho não acompanha: primeiro menos pontos, depois a versão leve, depois sem 3D
        if (this.q && t < this.T.Tb && !this.shut) {
          if (pv) ds.push(now - pv);
          if (ds.length >= 24) {
            const m = ds.slice(6).sort((a, b) => a - b)[9];
            ds = [];
            if (m > (this.q > 1 ? 30 : 48)) {
              if (this.q > 1 && !this.lo) {
                this.lo = 1;
                this.R.setPixelRatio(this.res(2));
                this.R.setSize(this.W, this.H, false);
              } else {
                this.lv = this.q - 1;
                this.o.level(this.lv);
                this.build();
              }
            }
          }
        }
        pv = now;
      };
      this.raf = requestAnimationFrame(f);
    }
    pause() {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
    // os pontos mudaram depois do fim (correção do anfitrião) ou alguém trocou de nome: refaz e segue do mesmo instante
    set(D) {
      const old = this.dqSpots(),
        top = old && this.dq.querySelector('.pf-dqs').scrollTop;
      this.D = D;
      if (!this.box) return;
      this.build();
      this.dqMove(old, top);
      if (this.raf) this.play();
      else this.draw((performance.now() - this.t0) / 1000);
    }
    resize() {
      if (!this.dead && this.box && (this.host.clientWidth !== this.hw || this.host.clientHeight !== this.hh) && this.host.clientWidth && this.host.clientHeight) {
        this.build();
        if (this.raf) this.play();
        else this.draw((performance.now() - this.t0) / 1000);
      }
    }
    stop() {
      this.dead = true;
      this.pause();
      this.clear();
      for (const q in this.GLs) {
        this.GLs[q].dispose();
        this.GLs[q].forceContextLoss();
      }
      this.GLs = {};
    }
  }
  return {
    Show,
    prep,
    three: () => {
      TR = window.THREE;
    },
  };
})();
