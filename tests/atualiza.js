// Versão nova publicada com o app aberto: o aviso nos três pontinhos e "Atualizar" no meio de uma partida, no anfitrião e no convidado.
//  AVISO  o ponto, o item do menu ou o botão não aparecem (ou aparecem sem versão nova)   SEMREDE  sem internet recarregou, ou não disse nada
//  VOLTA  depois de atualizar, a pessoa não voltou para a mesma partida, no mesmo ponto    TEXTO  o que estava escrito se perdeu   VERSAO  a página continuou na versão antiga
// Uso: node tests/atualiza.js   (quadros tests/out/atualiza-*.png)
const http = require('http'), fs = require('fs'), path = require('path');
const { servidores, launchRede, celular, ate } = require('./servidores'), { ROOT } = require('./lib');
const wait = ms => new Promise(r => setTimeout(r, ms)), F = [], say = (k, ok, v = '') => { console.log((ok ? 'ok      ' : 'FALHOU  ') + k, v); if (!ok) F.push(k); };
(async () => {
  let nova = 0, caiu = false; const V = +fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').match(/lousa-v(\d+)/)[1];
  const srv = http.createServer((q, r) => {
    if (caiu){ q.socket.destroy(); return; }
    const f = path.join(ROOT, decodeURIComponent(q.url.split(/[?#]/)[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(ROOT) || !fs.existsSync(f)){ r.writeHead(404).end(); return; }
    let d = fs.readFileSync(f); if (/app\.js$|sw\.js$|index\.html$/.test(f)){ d = String(d).replace("if (location.protocol === 'file:') window.__ev", 'window.__ev'); if (nova) d = d.replace(`lousa-v${V}`, `lousa-v${nova}`).replace(`const VER = ${V}`, `const VER = ${nova}`).replaceAll(`?v=${V}`, `?v=${nova}`); }
    r.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/json' }[path.extname(f)] || 'application/octet-stream' }).end(d); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${srv.address().port}/`;
  const b = await launchRede(), bH = await launchRede(), s = await servidores(), H = await celular(bH, s, { nome: 'Ana', url }), [A, B] = await Promise.all(['Beto', 'Caju'].map(nome => celular(b, s, { nome, url })));
  const foto = (p, n) => p.screenshot({ path: path.join(ROOT, `tests/out/atualiza-${n}.png`) }), olha = p => p.ev(`(UP.at = 0, upCheck())`).then(() => wait(300));
  await H.ev(`(createRoomOnline(), 1)`); await wait(800); const c = await H.ev('NET.code'); for (const g of [A, B]) await g.ev(`(joinRoomOnline('${c}'), 1)`);
  say('sala com três', await ate(() => H.ev(`gPlayers().length === 3`), 20000) >= 0);
  await H.ev(`(nvClose(), startMode('con'), Object.assign(G.cfg, {time:0}), act({t:'start'}), 1)`); await wait(600); await H.ev(`(act({t:'go'}), 1)`);
  await ate(() => A.ev(`!!G && G.phase === 'write'`), 15000);
  const est = p => p.ev(`JSON.stringify([G && G.gid, G && G.phase, G && G.round])`), a0 = await est(H);
  const inp = p => p.locator('.mode input:visible, .mode textarea:visible').first();
  for (const [p, w] of [[H, 'Sol'], [A, 'Mar']]){ try{ await inp(p).fill(w, { timeout: 5000 }); }catch(_){ say('TEXTO campo da escrita não abriu', false); } }
  await wait(700); const txt = p => p.ev(`JSON.stringify((MV.cxa || []).filter(Boolean))`), t0 = [await txt(H), await txt(A)];
  await olha(H); say('AVISO nada aparece sem versão nova', await H.ev(`$('#upBtn').hidden && !$('#moreBtn').classList.contains('up')`));
  say('TEXTO escrito antes de atualizar', t0[0] === '["Sol"]' && t0[1] === '["Mar"]', t0.join(' '));
  nova = V + 1; await olha(H); await olha(A);
  for (const [p, n] of [[H, 'anfitrião'], [A, 'convidado']]) say(`AVISO ponto e item no menu, ${n}`, await p.ev(`!$('#upBtn').hidden && $('#moreBtn').classList.contains('up')`));
  // sem internet: nada muda
  caiu = true; await H.ev(`(window.__marca = 1, upGo())`); await wait(400);
  say('SEMREDE fica na partida e avisa', await H.evaluate(() => window.__marca === 1 && /internet/i.test(document.querySelector('#toastMsg').textContent)) && await est(H) === a0); caiu = false;
  for (const [p, n, i] of [[A, 'convidado', 1], [H, 'anfitrião', 0]]){
    let dlg = 0; p.on('dialog', d => { dlg++; d.accept(); });
    await p.evaluate(() => { window.__marca = 1; document.querySelector('#upBtn').click(); }); await wait(500); await foto(p, `${n}-pergunta`);
    await p.evaluate(() => { const b = [...document.querySelectorAll('button')].filter(b => b.offsetParent && b.textContent.trim() === 'Atualizar' && b.id !== 'toastAct'); b[b.length - 1].click(); });
    const t = Date.now(); say(`VERSAO página nova, ${n}`, await ate(() => p.evaluate(() => !window.__marca && !!window.__ev).catch(() => false), 20000) >= 0 && await p.ev('VER') === nova, dlg ? '(o navegador perguntou)' : ''); if (dlg) F.push('pergunta do navegador');
    const ok = await ate(async () => (await est(p).catch(() => '')) === a0, 25000); say(`VOLTA mesma partida e fase, ${n}`, ok >= 0, `${Date.now() - t} ms ${await est(p)}`);
    await wait(1200); say(`TEXTO continua, ${n}`, await txt(p) === t0[i], `${t0[i]} -> ${await txt(p)}`); await foto(p, n);
  }
  say('VOLTA os três seguem juntos', await ate(() => H.ev(`gPlayers().length === 3 && !HW.till`), 20000) >= 0 && await est(B) === a0);
  const e = [H, A, B].flatMap(p => p.errs); if (e.length) say('ERRO ' + e.slice(0, 3).join(' | '), false);
  await b.close(); await bH.close(); s.close(); srv.close(); console.log(F.length ? 'com problema: ' + F.length : 'tudo certo'); process.exit(F.length ? 1 : 0);
})().catch(e => { console.log('FALHOU', e.message); process.exit(1); });
