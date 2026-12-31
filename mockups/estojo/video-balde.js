// Vídeo do balde antes e depois, em dois celulares com o app de verdade: node mockups/estojo/video-balde.js saida.mp4
const { launch, phone, wait } = require('../../tests/lib.js'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
(async () => {
  const b = await launch(), D = fs.mkdtempSync(path.join(os.tmpdir(), 'balde-')), W = 360, Hh = 700, ctx = { viewport: { width: W, height: Hh }, deviceScaleFactor: 1.5 };
  const A = [await phone(b, { scheme: 'light', ctx }), await phone(b, { scheme: 'light', ctx })], gato = fs.readFileSync(__dirname + '/gato.js', 'utf8');
  for (const [i, H] of A.entries()){ await H.ev(`setMode('draw'); S.ui.color='#ffad2a'; S.ui.gap=${!!i}; plTool('fill')`); await H.addStyleTag({ content: '#nameTag,.empty{display:none!important}.dedo{position:fixed;left:-22px;top:-22px;width:44px;height:44px;border-radius:50%;background:rgba(40,40,60,.32);border:2px solid rgba(255,255,255,.85);z-index:9999;pointer-events:none;opacity:0}.fr{position:fixed;width:44px;height:44px;margin:-22px;border-radius:50%;border:3px solid #e11d48;z-index:9998;pointer-events:none}' });
    await H.ev(`(() => { ${gato}; window.__L = gatoFresta(bw, bh); const p = P(); p.ref = {w:bw, h:bh}; p.strokes = []; render(); const d = document.createElement('i'); d.className = 'dedo'; document.body.append(d); const r = drawCv.getBoundingClientRect(); window.__o = [r.left, r.top]; })()`); }
  await wait(900);
  let n = 0, last; const fr = async (rep = 1) => { const x = await Promise.all(A.map((H, i) => H.screenshot({ path: `${D}/${i}-${n}.png` }))); last = n; n++; for (let i = 1; i < rep; i++){ [0, 1].forEach(j => fs.copyFileSync(`${D}/${j}-${last}.png`, `${D}/${j}-${n}.png`)); n++; } };
  const all = x => Promise.all(A.map(H => H.ev(x)));
  const N = await A[0].ev(`window.__L.reduce((a, s) => a + s.p.length, 0)`);
  for (let q = 0; q <= N; q += 14){ await all(`(() => { let k = ${q}; P().strokes = []; for (const s of window.__L){ if (k <= 0) break; P().strokes.push(Object.assign({}, s, {p: s.p.slice(0, k)})); k -= s.p.length; } drReset(); render(); })()`); await fr(); }
  await all(`P().strokes = window.__L.slice(); drReset(); render()`); await fr(8);
  // as duas frestas
  await all(`[0, 10].forEach(i => { const s = window.__L[i].p, a = s[0], z = s[s.length-1], e = document.createElement('i'); e.className = 'fr'; e.style.left = (a[0]+z[0])/2 + window.__o[0] + 'px'; e.style.top = (a[1]+z[1])/2 + window.__o[1] + 'px'; document.body.append(e); })`); await fr(28); await all(`document.querySelectorAll('.fr').forEach(e => e.remove())`); await fr(6);
  const dedo = (x, y, o, s = 1) => all(`(() => { const d = document.querySelector('.dedo').style; d.opacity = ${o}; d.transform = 'translate(${x}px,${y}px) scale(${s})'; })()`);
  const toca = async (x0, y0, x, y) => { for (let i = 0; i <= 10; i++){ const e = 1 - (1 - i/10) ** 3; await dedo(x0 + (x-x0)*e, y0 + (y-y0)*e, Math.min(1, i/4)); await fr(); } await dedo(x, y, 1, .78); await fr(3); await Promise.all(A.map(H => H.mouse.click(x, y))); await wait(60); await dedo(x, y, 1, .9); await fr(4); for (let i = 1; i <= 5; i++){ await dedo(x, y, 1 - i/5); await fr(); } };
  const o = await A[0].ev('window.__o'), w = await A[0].ev('[bw, bh]'), c = [o[0] + w[0]*.38, o[1] + w[1]*.4], k = Math.min(w[0]/390, w[1]/700);
  await toca(W/2, 560, c[0], c[1] - 40*k); await fr(24);
  await all(`S.ui.color='#ff3b3b'; renderPanel()`); await fr(8);
  await toca(W/2, 560, c[0] + 168*k, c[1] - 150*k); await fr(55);
  const F = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', tx = (t, x) => `drawtext=fontfile=${F}:text='${t}':fontsize=34:fontcolor=white:x=${x}-tw/2:y=26`, w2 = W * 1.5;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '20', '-i', D + '/0-%d.png', '-framerate', '20', '-i', D + '/1-%d.png', '-filter_complex', `[0][1]hstack,pad=iw+60:ih+110:30:90:0x1b1a20,${tx('Antes (desligado)', 30 + w2/2)},${tx('Agora (ligado)', 30 + w2*1.5)}`, '-pix_fmt', 'yuv420p', '-crf', '20', '-movflags', '+faststart', process.argv[2]], { stdio: 'inherit' });
  fs.rmSync(D, { recursive: true }); console.log(n, 'quadros', A.flatMap(H => H.errs)); await b.close();
})();
