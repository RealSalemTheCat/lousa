// Quadros antes/depois: percorre as telas do app (telas.js) na versão de referência e na atual e falha se algo mudou sem querer.
// Celular de 360 e 412 px nos dois temas e Telão deitado e em pé (o Telão é sempre escuro). O relógio e o acaso são de mentira,
// então o mesmo código dá o mesmo quadro; mudança de propósito entra em tests/quadros-esperado.txt.
//  MUDOU    a tela ficou diferente (antes | depois | diferença na pasta que o teste diz no fim)
//  SUMIU    a tela existia na referência e não aparece mais
//  ERRO     o roteiro não chegou ao fim ou a página deu erro na versão atual
// Uso: node tests/quadros.js [base stop fluxo con rabisco senha impostor cara]   (sem nada: todos)
//   REF=v150   commit de referência (padrão: onde este branch saiu da main)
//   SO=360d    só uma combinação (360d 360l 412d 412l; as de 412 levam o Telão)    PAR=3 quantas ao mesmo tempo
// Cada execução tem pasta própria (tests/out/quadros/run-<processo>), então vários podem rodar ao mesmo tempo; só a referência é comum.
//   SEM='#hmFl'  esconde uma peça nova que está em toda tela, para ver se ALÉM dela algo mudou
//   IGUAL=1    compara a versão atual com ela mesma (confere se o roteiro é estável)
const fs = require('fs'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
const { chromium } = require('playwright');
const { ROOT, OUT } = require('./lib');
const { MODOS, ROTEIRO, abrir } = require('./telas');
const DIR = path.join(OUT, 'quadros'), RUN = path.join(DIR, 'run-' + process.pid), DIF = path.join(RUN, 'dif'), APP = ['index.html', 'app.css', 'app.js', 'palavras.js', 'perguntas.js', 'vendor'];
const COMB = { '360d': { w: 360, h: 740, scheme: 'dark' }, '360l': { w: 360, h: 740, scheme: 'light' },
  '412d': { w: 412, h: 839, scheme: 'dark', tv: { w: 1845, h: 955 } }, '412l': { w: 412, h: 839, scheme: 'light', tv: { w: 800, h: 1280 } } };
const LIM = 16, MIN = 8;   // um ponto conta como diferente a partir de 16 (de 255); menos de 8 pontos é ruído de suavização
// sem isto o navegador aproveita pedaços do desenho anterior e, com a máquina ocupada, a mesma tela sai com alguns pontos diferentes
const NAV = { args: ['--disable-partial-raster'] };
// grava com outro nome e troca no fim: quem roda ao mesmo tempo nunca lê pela metade
const poe = (f, d) => { const t = `${f}.${process.pid}`; fs.writeFileSync(t, d); fs.renameSync(t, f); };
const apaga = d => fs.rmSync(d, { recursive: true, force: true });
const git = (...a) => cp.execFileSync('git', ['-C', ROOT, ...a], { maxBuffer: 1 << 28 });
const sh1 = (...b) => { const h = crypto.createHash('sha1'); b.forEach(x => h.update(x)); return h.digest('hex').slice(0, 10); };
const files = d => fs.statSync(d).isDirectory() ? fs.readdirSync(d).sort().flatMap(f => files(path.join(d, f))) : [d];

function ref(){
  let r = process.env.REF; if (!r) for (const m of ['origin/main', 'main']) try{ r = git('merge-base', 'HEAD', m).toString().trim(); break; }catch(_){}
  if (!r) throw new Error('sem referência: use REF=<commit>');
  const sha = git('rev-parse', '--short=10', r + '^{commit}').toString().trim(), dir = path.join(DIR, 'app-' + sha);
  if (!fs.existsSync(path.join(dir, 'index.html'))){ const t = `${dir}.${process.pid}`; fs.mkdirSync(t, { recursive: true }); cp.execFileSync('tar', ['-x', '-C', t], { input: git('archive', sha, ...APP) });
    try{ fs.renameSync(t, dir); }catch(e){ apaga(t); if (!fs.existsSync(path.join(dir, 'index.html'))) throw e; } }   // outra execução pode ter chegado antes
  return { sha, dir };
}
async function grava(b, root, out, comb, modo){
  const S = await abrir(b, { root, ...COMB[comb] }), feitas = [];
  S.cb = async (onde, nome, p) => {
    if (process.env.SEM) await p.evaluate(x => { if (document.getElementById('sem-q')) return; const e = document.createElement('style'); e.id = 'sem-q'; e.textContent = x + '{display:none!important}'; document.head.append(e); }, process.env.SEM);
    await p.evaluate(() => { const w = document.createTreeWalker(document.body, 4); let n; while ((n = w.nextNode())) if (/versão \d+/.test(n.data)) n.data = n.data.replace(/versão \d+/, 'versão N'); });
    const k = `${onde}:${nome}`; if (feitas.includes(k)) throw new Error('tela com nome repetido: ' + k); feitas.push(k);
    poe(path.join(out, `${comb}-${onde}-${nome}.png`), await p.screenshot()); };
  let erro = ''; try{ await ROTEIRO[modo](S); }catch(e){ erro = e.message.split('\n')[0]; }
  await S.close(); return { feitas, erro, errs: [...new Set(S.errs)] };
}
/* compara dois PNG no próprio navegador; devolve quantos pontos mudaram e, se passou do limite, a imagem lado a lado */
async function compara(p, a, z){
  if (a.equals(z)) return { n: 0 };
  return p.evaluate(async ([a, z, LIM, MIN]) => {
    const im = async s => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); return i; }, A = await im(a), Z = await im(z), w = Math.max(A.width, Z.width), h = Math.max(A.height, Z.height);
    const px = i => { const c = new OffscreenCanvas(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); return x.getImageData(0, 0, w, h); }, da = px(A), dz = px(Z), out = new ImageData(w, h);
    let n = 0, x0 = w, y0 = h, x1 = 0, y1 = 0;
    for (let i = 0; i < da.data.length; i += 4){ const d = Math.max(Math.abs(da.data[i] - dz.data[i]), Math.abs(da.data[i + 1] - dz.data[i + 1]), Math.abs(da.data[i + 2] - dz.data[i + 2])), g = (dz.data[i] + dz.data[i + 1] + dz.data[i + 2]) / 12;
      out.data.set(d >= LIM ? [255, 0, 90, 255] : [g, g, g, 255], i); if (d >= LIM){ n++; const x = i / 4 % w, y = i / 4 / w | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
    if (n < MIN) return { n: 0 };
    const c = document.createElement('canvas'); c.width = w * 3 + 20; c.height = h; const g = c.getContext('2d'); g.drawImage(A, 0, 0); g.drawImage(Z, w + 10, 0); const t = new OffscreenCanvas(w, h); t.getContext('2d').putImageData(out, 0, 0); g.drawImage(t, 2 * w + 20, 0);
    return { n, box: [x0, y0, x1, y1], img: c.toDataURL('image/png').split(',')[1] };
  }, [a.toString('base64'), z.toString('base64'), LIM, MIN]);
}
function esperado(){
  const v = 'v' + (fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8').match(/const VER = (\d+)/) || [])[1], f = path.join(__dirname, 'quadros-esperado.txt');
  const L = (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '').split('\n').map(l => l.trim()).filter(l => l && l[0] !== '#').map(l => l.split(/\s+/)).filter(l => l[0] === v)
    .map(l => ({ re: new RegExp('^' + (/^(tv|cel):/.test(l[1]) ? '' : '(tv|cel):') + l[1].replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$'), l: l[1], usada: false }));
  return { L, ok: k => { const m = L.filter(x => x.re.test(k)); m.forEach(x => { x.usada = true; }); return m.length > 0; } };
}
(async () => {
  const pede = process.argv.slice(2); for (const m of pede) if (!ROTEIRO[m]) throw new Error('modo desconhecido: ' + m);
  const modos = pede.length ? pede : MODOS, combs = process.env.SO ? process.env.SO.split(',') : Object.keys(COMB);
  fs.mkdirSync(DIR, { recursive: true });
  const igual = !!process.env.IGUAL, R = igual ? { sha: 'atual', dir: ROOT } : ref(), t0 = Date.now();
  const soma = d => sh1(...APP.flatMap(f => files(path.join(d, f))).map(f => fs.readFileSync(f)));
  if (!igual && soma(R.dir) === soma(ROOT)){ console.log('app igual à referência', R.sha, '(nada para comparar)'); return; }
  const chave = sh1(fs.readFileSync(path.join(__dirname, 'telas.js')), fs.readFileSync(__filename)), antes = igual ? path.join(RUN, 'antes') : path.join(DIR, `antes-${R.sha}-${chave}`), depois = path.join(RUN, 'depois');
  for (const d of fs.readdirSync(DIR).filter(d => /^run-/.test(d) && Date.now() - fs.statSync(path.join(DIR, d)).mtimeMs > 864e5)) apaga(path.join(DIR, d));   // execuções de mais de um dia
  apaga(RUN);
  for (const d of [depois, DIF, antes]) fs.mkdirSync(d, { recursive: true });
  const b = await chromium.launch(NAV), esp = esperado(), falhas = [], fila = modos.flatMap(m => combs.map(c => [m, c])); let total = 0, mudou = 0;
  const um = async () => { const p = await (await b.newContext()).newPage();
    for (let j; (j = fila.shift());){ const [m, c] = j, nota = path.join(antes, `${c}-${m}.json`);
      if (!fs.existsSync(nota)) poe(nota, JSON.stringify(await grava(b, R.dir, antes, c, m)));   // a referência fica guardada: só é gravada uma vez
      const A = JSON.parse(fs.readFileSync(nota)), Z = await grava(b, ROOT, depois, c, m); let nm = 0; const dif = [];
      if (A.erro) console.log(`  aviso: a referência não terminou o roteiro ${m} (${c}): ${A.erro}`);
      if (Z.erro || Z.errs.length) falhas.push(`ERRO ${m} (${c}): ${[Z.erro, ...Z.errs].filter(Boolean).join(' / ')}`);
      for (const k of A.feitas) if (!Z.feitas.includes(k) && !esp.ok(k)) falhas.push(`SUMIU ${k} (${c})`);
      for (const k of Z.feitas){ total++; if (!A.feitas.includes(k)) continue; const f = `${c}-${k.replace(':', '-')}.png`;
        const r = await compara(p, fs.readFileSync(path.join(antes, f)), fs.readFileSync(path.join(depois, f))); if (!r.n) continue;
        dif.push([k, f, r]); }
      // meio de animação oscila 1 ou 2 ms em poucas telas: antes de acusar, as duas versões são gravadas de novo. Mudança de verdade nunca bate
      let ficam = dif; const novas = dif.filter(([k]) => !esp.ok(k));
      if (novas.length && (novas.length <= 40 || novas.every(([, , r]) => r.n <= 60))){ const A2 = `${RUN}/antes-2`, Z2 = `${RUN}/depois-2`; fs.mkdirSync(A2, { recursive: true }); fs.mkdirSync(Z2, { recursive: true });
        await grava(b, R.dir, A2, c, m); await grava(b, ROOT, Z2, c, m); const some = new Set(), le = (d, f) => fs.existsSync(path.join(d, f)) && fs.readFileSync(path.join(d, f));
        for (const [k, f] of novas) for (const x of [antes, A2]) for (const y of [depois, Z2]) if (!some.has(k) && le(x, f) && le(y, f) && !(await compara(p, le(x, f), le(y, f))).n) some.add(k);
        ficam = dif.filter(([k]) => !some.has(k)); }
      for (const [k, f, r] of ficam){ nm++; mudou++; fs.writeFileSync(path.join(DIF, f), Buffer.from(r.img, 'base64')); if (!esp.ok(k)) falhas.push(`MUDOU ${k} (${c}): ${r.n} pontos entre ${r.box.slice(0, 2)} e ${r.box.slice(2)}`); }
      console.log(`${m} ${c}: ${Z.feitas.length} telas, ${nm} diferentes${ficam.length < dif.length ? ` (${dif.length - ficam.length} só oscilaram: ${dif.filter(x => !ficam.includes(x)).map(([k]) => k).join(", ")})` : ''}`); } };
  await Promise.all(Array.from({ length: +process.env.PAR || 3 }, um));
  esp.L.filter(x => !x.usada && modos.length === MODOS.length).forEach(x => console.log('  aviso: nada mudou em', x.l, '(tire de quadros-esperado.txt)'));
  falhas.sort().forEach(f => console.log('FALHA', f));
  console.log(`${total} telas comparadas com ${R.sha}, ${mudou} diferentes, ${falhas.length} sem querer, ${Math.round((Date.now() - t0) / 1000)} s`);
  if (fs.readdirSync(DIF).length){ console.log('imagens em', path.relative(ROOT, DIF)); for (const d of ['antes', 'antes-2', 'depois', 'depois-2']) apaga(path.join(RUN, d)); } else apaga(RUN);
  await b.close(); process.exit(falhas.length ? 1 : 0);
})().catch(e => { console.log('FALHA', e.message); apaga(RUN); process.exit(1); });
