// Bateria de rede: celulares de verdade (abas) com servidores de mentira e ligação direta real entre as abas.
// Uso: node tests/rede.js [cenário]. Cenários: teste, direta, convidado, ponte, queda, servidor, dorme, mesa, versoes, lenta, malha, volta, removido, telao, desenho, permissao
const { servidores, launchRede, celular, ate } = require('./servidores');
const { OUT } = require('./lib'), path = require('path');
const only = process.argv[2], fails = [];
const say = (k, ok, v) => { console.log((ok ? 'ok      ' : 'FALHOU  ') + k.padEnd(62), v == null ? '' : v); if (!ok) fails.push(k); };
const dentro = (H, n) => H.ev(`[...NET.peers.values()].filter(p => p.card && p.open && !p.tv).length >= ${n}`);
const via = p => p.ev(`NET.role === 'guest' && NET.host ? (NET.host.relay ? 'ponte' : 'direto') : 'fora'`);
const log = (p, k) => p.ev(`NLOG.filter(l => l[1] === '${k}').length`);
// anota, em cada celular, quando cada estado do jogo chegou e quando cada animação começou
const anota = p => p.ev(`(window.__gs = [], window.__fx = [], guestMsg0 = (o => m => { if (m.k === 'gs' && m.g) window.__gs.push([m.g.v, Date.now(), tvSigOf(m.g)]); o(m); })(guestMsg0),
  gPush = (o => () => { o(); if (G) window.__gs.push([G.v, Date.now(), tvSigOf(G)]); })(gPush),
  drawFx = (o => st => { window.__fx.push(['sorteio', Date.now() - G.dAt]); o(st); })(drawFx), cxFlip = (o => anim => { if (G.cur) window.__fx.push([anim ? 'carta' : 'carta pronta', Date.now() - G.cur.at]); o(anim); })(cxFlip), 1)`);
const zera = p => p.ev(`(window.__gs = [], window.__fx = [], 1)`);
const compara = async (H, G) => { const h = await H.ev(`window.__gs`), g = await G.ev(`window.__gs`), fx = await G.ev(`window.__fx`), hv = new Map(h.map(x => [x[0], x[1]])), gv = new Set(g.map(x => x[0]));
  // fases diferentes que o anfitrião mostrou e o convidado nunca recebeu
  const fas = [...new Set(h.map(x => x[2]))].filter(f => !g.some(x => x[2] === f)), d = g.filter(x => hv.has(x[0])).map(x => x[1] - hv.get(x[0])).sort((a, b) => a - b);
  return { env: h.length, rec: h.filter(x => gv.has(x[0])).length, fas, med: d[d.length >> 1] || 0, max: d[d.length - 1] || 0, fx }; };
const C = {
  // teste de rede dentro do app: tudo no ar, um servidor fora, nada no ar
  async teste(b){
    const s = await servidores({ relays: 3, brokers: 3 }), p = await celular(b, s, { nome: 'Ana' });
    const roda = async nome => { await p.ev(`(openNetTest(), 1)`); await ate(() => p.ev(`NT.t && !NT.on`), 20000); await p.screenshot({ path: path.join(OUT, `rede-${nome}.png`) }); return p.ev(`JSON.stringify({k: ntVerdict().k, r: ntOk(NT.rel).length, b: ntOk(NT.br).length, l: NT.loop.ok})`).then(JSON.parse); };
    await p.ev(`(S.g.scheme = 'light', save(), applyTheme(), 1)`);
    let v = await roda('tudo'); say('[teste] todos os servidores respondem', v.r === 3 && v.b === 3 && v.l, JSON.stringify(v));
    s.brokers[0].cai(); s.relays[0].cai(); await p.ev(`(S.g.scheme = 'dark', save(), applyTheme(), 1)`);
    v = await roda('parte'); say('[teste] acusa um servidor fora de cada tipo', v.r === 2 && v.b === 2, JSON.stringify(v));
    s.relays.forEach(r => r.cai()); v = await roda('sem-encontro'); say('[teste] sem encontro: só pela ponte', v.k === 'bridge-only', v.k);
    s.brokers.forEach(r => r.cai()); v = await roda('nada'); say('[teste] nada no ar: rede bloqueia', v.k === 'none', v.k);
    // internet lenta: na primeira volta ninguém responde a tempo, na segunda sim
    { const z = await servidores({ relays: 3, brokers: 3 }), q = await celular(b, z, { nome: 'Beto' }), t0 = Date.now(); z.brokers.forEach(x => { x.abre = () => new Promise(r => setTimeout(r, Date.now() - t0 < 8000 ? 30000 : 300)); });
      await q.ev(`(openNetTest(), 1)`); let cedo = ''; await ate(async () => { const k = await q.ev(`ntVerdict().k`); if (k !== 'run' && !cedo) cedo = k; return q.ev(`NT.t && !NT.on`); }, 40000, 200);
      const B = await q.ev(`ntOk(NT.br).length`); say('[teste] internet lenta: repete antes de acusar a ponte', B === 3 && cedo !== 'no-bridge' && cedo !== 'none', `${B} de 3, primeiro resultado ${cedo}`); await q.context().close(); z.close(); }
    const t = await p.ev(`netLogTxt()`); say('[teste] texto copiado sem endereço IP', !/\d+\.\d+\.\d+\.\d+(?!:\d)/.test(t.split('\n').slice(1).join('\n').replace(/127\.0\.0\.1:\d+/g, '')), t.split('\n').length + ' linhas');
    // um só servidor da ponte de pé: dá para jogar, mas avisa a pouca folga (a direta é posta como boa, aqui não há STUN)
    const fino = await p.ev(`(NT.ice = {pub:true, vary:false, host:1}, NT.rel = [1,2,3].map(() => ({u:'wss://x', ok:true, ms:9})), NT.br = [{u:'wss://y', ok:true, ms:9, rt:3}, {u:'wss://z', ok:false, ms:9, why:'não conectou'}], ntDraw(), JSON.stringify([ntVerdict().k, (NT.br[1].ok = true, ntVerdict().k)]))`);
    await p.ev(`(NT.br[1].ok = false, ntDraw(), 1)`); await p.screenshot({ path: path.join(OUT, 'rede-folga.png') });
    say('[teste] avisa a pouca folga só com um servidor da ponte', fino === '["thin","ok"]', fino);
    // cada jeito de falhar aparece com o próprio nome, e o aviso muda quando só uma reserva responde
    s.relays.forEach(r => r.volta()); s.brokers[1].volta(); s.brokers[1].mudo = true;
    v = await roda('sem-ponte'); const w = await p.ev(`NT.br.map(x => x.why).join(' | ')`);
    say('[teste] sem ponte: separa recusa de silêncio', v.k === 'no-bridge' && /^não conectou \(\d+ tentativas\) \| sem resposta \| não conectou/.test(w), w);
    const d0 = await p.ev(`ntVerdict().d`); await p.ev(`(NT.brX = [{u:'wss://x', ok:true, ms:9, rt:3, why:''}], ntDraw(), 1)`);
    const d1 = await p.ev(`ntVerdict().d`); await p.screenshot({ path: path.join(OUT, 'rede-reserva.png') });
    say('[teste] avisa que só um servidor extra respondeu', !/servidor extra/.test(d0) && /servidor extra/.test(d1), d1);
    s.brokers.forEach(r => r.cai()); await p.ev(`(createRoomOnline(), 1)`); await p.waitForTimeout(3000);
    say('[teste] a sala registra a ponte que não abriu', await log(p, 'mq-fail') >= 3 && /Ponte aberta agora: 0 de 3/.test(await p.ev(`netLogTxt()`)));
    const key = await p.ev(`TVR.key`);
    // no file:// o navegador às vezes perde o que foi guardado ao recarregar: a sessão é posta de volta antes de o app abrir
    await p.addInitScript(v => localStorage.setItem('lousa.sess', v), await p.ev(`localStorage.getItem(SESS)`)); await p.reload(); await p.waitForTimeout(1500);
    const l = await p.ev(`netLogTxt()`); say('[teste] registro copiado sem a chave da sala', !!key && !l.includes(key) && / boot host /.test(l), (l.match(/.* boot .*/g) || []).pop());
    s.close(); return [p];
  },
  // ligação direta real; a lista da Sala diz por onde cada um está
  async direta(b){
    const s = await servidores(), H = await celular(b, s, { nome: 'Ana' }), G1 = await celular(b, s, { nome: 'Beto' }), G2 = await celular(b, s, { nome: 'Caju', semDireta: true });
    await H.ev(`(createRoomOnline(), 1)`); await H.waitForTimeout(800); const code = await H.ev('NET.code');
    await G1.ev(`(joinRoomOnline('${code}'), 1)`); const ms = await ate(() => dentro(H, 1), 15000);
    say('[direta] convidado entra', ms >= 0, ms + ' ms · ' + await via(G1));
    await G2.ev(`(joinRoomOnline('${code}'), 1)`); const m2 = await ate(() => dentro(H, 2), 20000);
    say('[direta] quem não fecha a direta entra pela ponte', m2 >= 0 && await via(G2) === 'ponte', m2 + ' ms');
    await H.ev(`(nvClose(), openSheet('room', 'sala'), 1)`); await H.waitForTimeout(700);
    const way = await H.evaluate(() => [...document.querySelectorAll('.plist .prow-s')].map(e => (e.textContent.match(/pela ponte|direto/) || [])[0]).filter(Boolean).sort().join(','));
    say('[direta] a Sala do anfitrião mostra o caminho de cada um', way === 'direto,pela ponte', way);
    await H.screenshot({ path: path.join(OUT, 'rede-sala.png') });
    s.close(); return [H, G1, G2];
  },
  // listas de encontro diferentes (versão antiga e nova): basta um servidor em comum, nos dois sentidos e sem a ponte
  async versoes(b){
    const s = await servidores({ relays: 3 }), [c, v, n] = s.relays, ps = []; s.brokers.forEach(r => r.cai());
    for (const [nome, h, g] of [['anfitrião antigo, convidado novo', [v, c], [n, c]], ['anfitrião novo, convidado antigo', [n, c], [v, c]]]){
      const H = await celular(b, { relays: h, brokers: s.brokers }, { nome: 'Ana' }), G = await celular(b, { relays: g, brokers: s.brokers }, { nome: 'Beto' }); ps.push(H, G);
      await H.ev(`(createRoomOnline(), 1)`); await H.waitForTimeout(800); await G.ev(`(joinRoomOnline('${await H.ev('NET.code')}'), 1)`);
      const ms = await ate(() => dentro(H, 1), 15000); say('[versoes] ' + nome, ms >= 0 && await via(G) === 'direto', ms + ' ms');
    }
    s.close(); return ps;
  },
  // o segundo convidado fecha com o primeiro, mas não com o anfitrião (o caso relatado): não pode esperar por quem não manda na sala
  async convidado(b){
    const s = await servidores(), [H, G1, G2] = await Promise.all([['Ana'], ['Beto'], ['Caju']].map(([nome]) => celular(b, s, { nome })));
    await H.ev(`(createRoomOnline(), 1)`); await H.waitForTimeout(800); const code = await H.ev('NET.code');
    await G1.ev(`(joinRoomOnline('${code}'), 1)`); await ate(() => dentro(H, 1), 15000);
    await H.ev(`(window.__nd = true, 1)`);
    await G2.ev(`(joinRoomOnline('${code}'), 1)`); const ms = await ate(() => dentro(H, 2), 20000);
    say('[convidado] entra sem ficar preso a outro convidado', ms >= 0 && ms < 4000 && await G2.ev(`Object.keys(NET.room.getPeers()).length`) === 0, `${ms} ms · ${await via(G2)}`);
    s.close(); return [H, G1, G2];
  },
  // malha menor: cada convidado se liga só ao anfitrião, por qualquer caminho, e acha o anfitrião que recarregou.
  // VELHO=/pasta põe na sala um convidado com o app daquela pasta (versão antiga)
  async malha(b){
    const s = await servidores({ relays: 4 }), nomes = ['Ana', 'Beto', 'Caju', 'Duda', 'Edu', 'Fabi'], P = [];
    for (const n of nomes) P.push(await celular(b, s, { nome: n, semDireta: n === 'Fabi', url: n === 'Edu' && process.env.VELHO ? 'file://' + process.env.VELHO + '/index.html' : '' }));
    const [H, ...G] = P, lig = p => p.ev(`Object.keys(NET.room.getPeers()).length`), max = process.env.VELHO ? 2 : 1;
    await H.ev(`(createRoomOnline(), nvClose(), 1)`); await H.waitForTimeout(800); const code = await H.ev('NET.code');
    for (const [i, g] of G.entries()){ await g.evaluate(() => { window.__pc = 0; const O = RTCPeerConnection; window.RTCPeerConnection = new Proxy(O, { construct(t, a){ window.__pc++; return new t(...a); } }); }); await g.ev(`(joinRoomOnline('${code}'), 1)`); await ate(() => dentro(H, i + 1), 20000); }
    await H.waitForTimeout(3000); let v = await Promise.all(G.map(via)), n = await Promise.all(G.map(lig)), pc = await Promise.all(G.map(g => g.evaluate(() => window.__pc)));
    say('[malha] todos entram, um só pela ponte', v.filter(x => x === 'direto').length === 4 && v[4] === 'ponte', v.join(' '));
    say('[malha] cada convidado ligado só ao anfitrião', n.filter((x, i) => i !== 3).every(x => x <= max) && pc.filter((x, i) => i !== 3).every(x => x <= 6), `ligados ${n.join(' ')} · tentativas ${pc.join(' ')}`);
    // o de ponte passa a conseguir a direta: acha o anfitrião pelo endereço que veio pela ponte
    await G[4].ev(`(window.__nd = false, 1)`); say('[malha] quem está na ponte passa para a direta', await ate(async () => await via(G[4]) === 'direto', 90000) >= 0 && await lig(G[4]) <= max);
    // o anfitrião reabre a sala: todos o acham de novo e continuam sem se ligar entre si
    await H.ev(`(window.__r0 = NET.room, hostRefresh(), 1)`);
    const ms = await ate(async () => await H.ev(`!!NET.room && NET.room !== window.__r0 && Object.keys(NET.room.getPeers()).length >= 5`) && (await Promise.all(G.map(via))).every(x => x === 'direto'), 60000); await H.waitForTimeout(1500); n = await Promise.all(G.map(lig));
    say('[malha] anfitrião que reabriu a sala: todos voltam à direta', ms >= 0, `${ms} ms · ligados ${n.join(' ')}`); say('[malha] e a lista segue completa', await dentro(H, 5));
    s.close(); return P;
  },
  // o celular do anfitrião dorme, a internet dele cai e, quando ele volta, todos já tinham sido dados como fora
  async volta(b){
    const s = await servidores({ relays: 4 }), [H, G1, G2] = await Promise.all(['Ana', 'Beto', 'Caju'].map(nome => celular(b, s, { nome })));
    const vis = v => H.evaluate(v => { for (const [k, x] of [['visibilityState', v], ['hidden', v === 'hidden']]) Object.defineProperty(document, k, { value: x, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, v);
    s.brokers.forEach(q => q.cai());   // sem ponte: só a sala direta pode trazer a mesa de volta
    await H.ev(`(createRoomOnline(), nvClose(), 1)`); await H.waitForTimeout(800); const code = await H.ev('NET.code');
    for (const g of [G1, G2]) await g.ev(`(joinRoomOnline('${code}'), 1)`); await ate(() => dentro(H, 2), 20000);
    await vis('hidden'); s.relays.forEach(r => r.cai()); await H.ev(`(Object.values(NET.room.getPeers()).forEach(o => (o.connection || o).close()), 1)`);
    await H.waitForTimeout(7000); await H.ev(`(NET.peers.forEach(pe => peOut(pe)), 1)`); s.relays.forEach(r => r.volta());
    await vis('visible'); say('[volta] ninguém presente quando o anfitrião volta', !await dentro(H, 1));
    const ms = await ate(() => dentro(H, 2), 60000); say('[volta] a sala reabre e todos voltam', ms >= 0 && ms < 6000, ms + ' ms');
    s.close(); return [H, G1, G2];
  },
  // removido não é banido: entra de novo pelo código, pela direta e pela ponte. Quem estava sem sinal na hora volta sozinho, recebe o aviso e fica fora
  async removido(b){
    const s = await servidores(), [H, G1, G2, G3] = await Promise.all([['Ana'], ['Beto'], ['Caju', true], ['Duda']].map(([nome, semDireta]) => celular(b, s, { nome, semDireta }))), G = [G1, G2, G3];
    await H.ev(`(createRoomOnline(), nvClose(), 1)`); await H.waitForTimeout(800); const code = await H.ev('NET.code'), id = await Promise.all(G.map(g => g.ev('myId()')));
    for (const [i, g] of G.entries()){ await g.ev(`(joinRoomOnline('${code}'), 1)`); await ate(() => dentro(H, i + 1), 20000); }
    // entrar de novo recarrega a página, e no file:// o que foi guardado se perde: a identidade do celular é posta de volta (sem a sessão)
    for (const g of G) await g.addInitScript(l => { for (const [k, v] of JSON.parse(l)) localStorage.setItem(k, v); }, await g.ev(`(save(), JSON.stringify(Object.entries(localStorage).filter(e => e[0] !== SESS)))`));
    const tem = i => H.ev(`[...NET.peers.values()].some(p => p.open && p.card && p.card.id === '${id[i]}')`), fora = g => g.ev(`NET.role !== 'guest'`);
    say('[removido] os três entram', await dentro(H, 3), (await Promise.all(G.map(via))).join(' '));
    for (const [i, por] of [[0, 'direto'], [1, 'ponte']]){
      await H.ev(`(kickPlayer('${id[i]}'), 1)`); say(`[removido] sai da sala (${por})`, await ate(() => fora(G[i]), 6000) >= 0 && !await tem(i));
      await H.waitForTimeout(6000); say(`[removido] e não volta sozinho (${por})`, await fora(G[i]) && !await tem(i));
      await G[i].ev(`(joinRoomOnline('${code}'), 1)`); const ms = await ate(() => tem(i), 25000); await H.waitForTimeout(2500); say(`[removido] entra de novo pelo código (${por})`, ms >= 0 && await tem(i) && await via(G[i]) === por, `${ms} ms · ${await via(G[i])}`);
    }
    // o aviso se perde, como num celular sem sinal: ele se apresenta de novo com a mesma entrada
    await H.ev(`([...NET.peers.values()].filter(p => p.card && p.card.id === '${id[2]}').forEach(p => { p.send = () => {}; p.close = () => {}; }), kickPlayer('${id[2]}'), 1)`);
    await H.waitForTimeout(700); say('[removido] sem sinal: ele ainda acha que está na sala', !await fora(G3) && !await tem(2));
    await G3.ev(`(Object.values(NET.room.getPeers()).forEach(o => (o.connection || o).close()), 1)`); let voltou = false; const ms = await ate(async () => { voltou = voltou || await tem(2); return fora(G3); }, 40000);
    say('[removido] sem sinal: ao voltar recebe o aviso e fica fora', ms >= 0 && !voltou, ms + ' ms'); await G3.ev(`(joinRoomOnline('${code}'), 1)`); say('[removido] e também pode entrar de novo pelo código', await ate(() => tem(2), 25000) >= 0);
    s.close(); return [H, ...G];
  },
  // o Telão não pede as letras de novo: o anfitrião minimiza (congela), recarrega, ou some por muito tempo. Em sala nova, pede
  async telao(b){
    const bH = await launchRede(), s = await servidores(), H = await celular(bH, s, { nome: 'Ana' }), G1 = await celular(b, s, { nome: 'Beto' }), espera = ms => new Promise(r => setTimeout(r, ms));
    const T = await celular(b, s, { hash: '#telao' }); await T.setViewportSize({ width: 1280, height: 720 }); await espera(800);
    const vis = v => H.evaluate(v => { for (const [k, x] of [['visibilityState', v], ['hidden', v === 'hidden']]) Object.defineProperty(document, k, { value: x, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, v);
    const viva = async c => T.ev(`NET.role === 'guest' && !TV.lost && !TV.far && TV.heard > 0 && NET.code === '${c}'`), foto = n => T.screenshot({ path: path.join(OUT, `rede-telao-${n}.png`) }), cena = () => T.ev(`G && G.gid + G.phase`);
    const selo = () => T.evaluate(() => document.querySelector('#tvLink b').textContent), letras = () => T.evaluate(() => !!document.querySelector('.tvpair-code'));
    await H.ev(`(createRoomOnline(), 1)`); await espera(1500); const c = await H.ev('NET.code'); await G1.ev(`(joinRoomOnline('${c}'), 1)`); await ate(() => dentro(H, 1), 20000);
    await H.ev(`(openTvPair(), tvPairHost('${await T.ev('TV.pair.code')}'), 1)`); say('[telao] entra pelas letras', await ate(() => viva(c), 10000) >= 0);
    await H.ev(`(nvClose(), startMode('con'), Object.assign(G.cfg, {time:0}), act({t:'start'}), 1)`); await espera(5000); await H.ev(`(act({t:'go'}), 1)`); await espera(2500); const g0 = await cena();
    // 75 s congelado: antes a TV largava a sala em 30 s
    const FORA = +(process.env.FORA || 75) * 1000, pids = (await (await bH.newBrowserCDPSession()).send('SystemInfo.getProcessInfo')).processInfo.map(p => p.id);
    await vis('hidden'); pids.forEach(p => process.kill(p, 'SIGSTOP')); await espera(FORA);
    say('[telao] anfitrião fora: a TV segura a cena e avisa', await cena() === g0 && !await letras() && await selo() === 'Esperando o anfitrião', await selo()); await foto('espera');
    pids.forEach(p => process.kill(p, 'SIGCONT')); await vis('visible');
    let ms = await ate(() => viva(c), 20000); say('[telao] o anfitrião volta e a TV volta sozinha', ms >= 0 && ms < 8000 && await cena() === g0, ms + ' ms');
    // muito tempo fora: as letras voltam à tela, com a sala ainda na escuta
    await vis('hidden'); pids.forEach(p => process.kill(p, 'SIGSTOP')); await ate(() => T.ev('TV.lost'), 40000); await T.ev(`(TV.heard -= TV_FAR, 1)`);
    say('[telao] muito tempo fora: mostra as letras e diz que a sala volta', await ate(letras, 5000) >= 0 && /volta sozinha/.test(await T.evaluate(() => document.querySelector('.tvpair-note').textContent))); await espera(1500); await foto('letras');
    pids.forEach(p => process.kill(p, 'SIGCONT')); await vis('visible');
    ms = await ate(async () => await viva(c) && await cena() === g0, 20000); say('[telao] volta das letras direto para a partida', ms >= 0 && ms < 8000, ms + ' ms'); await espera(1500); await foto('volta');
    // o Android fechou o app: a página recarrega e reabre a mesma sala
    await H.ev(`(hostSaveNow(), 1)`); const dv = await H.ev(`JSON.stringify(Object.entries(localStorage))`);
    await H.addInitScript(l => { if (location.href !== 'about:blank' && !sessionStorage.getItem('posto')){ sessionStorage.setItem('posto', '1'); for (const [k, v] of JSON.parse(l)) localStorage.setItem(k, v); } }, dv);
    await H.goto('about:blank'); await espera(35000); await H.goto(require('./lib').URL);
    ms = await ate(async () => await viva(c) && await H.ev('tvPeers().length === 1'), 25000); say('[telao] anfitrião que recarregou: a TV volta sozinha', ms >= 0 && await cena() === g0, ms + ' ms');
    // sala encerrada e outra aberta: a TV pede as letras (escolha do dono)
    await H.ev(`(endRoom(), 1)`); await espera(2000); await H.ev(`(createRoomOnline(), 1)`); await espera(6000);
    say('[telao] sala nova: a TV mostra as letras e não entra sozinha', await letras() && await H.ev('tvPeers().length === 0') && await T.ev('!NET.role'));
    s.close(); const e = H.errs; await bH.close(); G1.errs.push(...e); return [G1, T];
  },
  // a mesma partida vista por um convidado direto e por um na ponte com atraso: nenhuma fase some, as animações rodam inteiras
  async ponte(b){
    const s = await servidores(), [H, G1, G2] = await Promise.all([['Ana'], ['Beto'], ['Caju', true]].map(([nome, semDireta]) => celular(b, s, { nome, semDireta })));
    s.brokers.forEach(q => { q.lat = +process.env.LAT || 300; q.jit = 150; });
    await H.ev(`(createRoomOnline(), nvClose(), 1)`); await H.waitForTimeout(800); const code = await H.ev('NET.code');
    await G1.ev(`(joinRoomOnline('${code}'), 1)`); await G2.ev(`(joinRoomOnline('${code}'), 1)`); say('[ponte] os dois entram', await ate(() => dentro(H, 2), 20000) >= 0, await via(G1) + ', ' + await via(G2));
    await H.waitForTimeout(3500); for (const p of [H, G1, G2]) await p.ev(`(globalThis.tvSigOf = g => [g.gid, g.mode, g.phase, g.round, g.ci, g.si, g.ri, g.spin, g.cur && g.cur.n, g.cur && g.cur.st].join('|'), 1)`);
    for (const p of [H, G1, G2]) await anota(p);
    await H.ev(`(startMode('stop'), 1)`); await H.waitForTimeout(400); await H.ev(`(act({t:'start'}), 1)`); await H.waitForTimeout(5500);
    for (const p of [G1, G2]){ const r = await compara(H, p); console.log('        sorteio', await via(p), JSON.stringify(r)); const f = r.fx.find(x => x[0] === 'sorteio');
      say(`[ponte] sorteio começa junto com o anfitrião (${await via(p)})`, r.fas.length === 0 && f && Math.abs(f[1]) < 250, f && f[1] + ' ms'); }
    await H.ev(`(act({t:'go'}), 1)`); await H.waitForTimeout(500); for (const p of [H, G1, G2]) await zera(p);
    // Conexões: fases curtas em sequência
    await H.ev(`(startMode('con'), act({t:'cfg',k:'rev',v:'auto'}), 1)`); await H.waitForTimeout(400); await H.ev(`(act({t:'start'}), 1)`); await H.waitForTimeout(4500); await H.ev(`(act({t:'roll',k:1}), 1)`); await H.waitForTimeout(1500); await H.ev(`(act({t:'go'}), 1)`); await H.waitForTimeout(700);
    for (const p of [H, G1, G2]) await p.ev(`(MV.cxa = Array(10).fill('${p === G2 ? 'Navio' : 'Avião'}'), 1)`); await H.ev(`(cxCollect(), 1)`); await H.waitForTimeout(3800);
    for (let i = 0; i < 3; i++){ await H.ev(`(act({t:'rev'}), 1)`); await H.waitForTimeout(1500); await H.ev(`(G.cur && G.cur.st === 'vote' && gAll().filter(id => id !== G.cur.id).forEach(id => cxVote(id, 1)), 1)`); await H.waitForTimeout(2500); }
    await H.waitForTimeout(700);
    for (const p of [G1, G2]){ const r = await compara(H, p); console.log('        conexões', await via(p), JSON.stringify(r));
      say(`[ponte] nenhuma fase some no Conexões (${await via(p)})`, r.fas.length === 0, `${r.rec} de ${r.env} estados`);
      const c = r.fx.filter(x => x[0].startsWith('carta')); say(`[ponte] cartas viram com animação (${await via(p)})`, c.length > 0 && c.every(x => x[0] === 'carta'), c.map(x => x[1]).join(' ') + ' ms'); }
    s.close(); return [H, G1, G2];
  },
  // a ligação direta cai no meio da partida: segue pela ponte sem recarregar e sem "saiu"; depois volta para a direta
  async queda(b){
    const s = await servidores(), [H, G1] = await Promise.all([['Ana'], ['Beto']].map(([nome]) => celular(b, s, { nome })));
    await H.ev(`(createRoomOnline(), nvClose(), 1)`); await H.waitForTimeout(800); const code = await H.ev('NET.code');
    await G1.ev(`(joinRoomOnline('${code}'), window.__marca = 1)`); await ate(() => dentro(H, 1), 15000); await ate(() => G1.ev(`!!NET.br`), 5000);
    await H.ev(`(window.__saiu = 0, balloon = (o => (c, k, d) => { if (k === 'leave' || k === 'join') window.__saiu++; return o(c, k, d); })(balloon), startMode('stop'), 1)`); await H.waitForTimeout(500);
    await H.ev(`(act({t:'start'}), 1)`); await H.waitForTimeout(4500); await H.ev(`(act({t:'go'}), 1)`); await H.waitForTimeout(600);
    await G1.ev(`(window.__nd = true, Object.values(NET.room.getPeers()).forEach(o => o.connection.close()), act({t:'ans', a:{0:'Gato'}}), 1)`); await H.ev(`(window.__nd = true, 1)`);
    const ms = await ate(() => G1.ev(`onBridge()`), 20000); say('[queda] passa para a ponte', ms >= 0 && ms < 16000, ms + ' ms');
    const id = await G1.ev('myId()'), r = await ate(() => H.ev(`!!((G.ans || {})['${id}'] || {})[0]`), 12000); say('[queda] a resposta dada durante a queda chega', r >= 0, r + ' ms');
    await H.waitForTimeout(4500); say('[queda] sem recarregar e sem "saiu/entrou"', await G1.evaluate(() => window.__marca === 1) && await H.evaluate(() => window.__saiu) === 0, 'avisos: ' + await H.evaluate(() => window.__saiu));
    await Promise.all([H, G1].map(p => p.ev(`(window.__nd = false, NET.dirAt = 0, 1)`)));
    const v = await ate(() => G1.ev(`!onBridge() && NET.role === 'guest'`), 80000); say('[queda] volta para a direta quando ela fecha', v >= 0, v + ' ms');
    await H.waitForTimeout(4000); await H.ev(`(stopNow(myId()), 1)`); say('[queda] continua recebendo o jogo', await ate(async () => await G1.ev('G.phase') === await H.ev('G.phase') && await G1.ev('G.v') === await H.ev('G.v') && await H.ev('G.phase') !== 'play', 6000) >= 0, await G1.ev('G.phase') + ' · ' + await via(G1));
    s.close(); return [H, G1];
  },
  // na ponte: um servidor cai (nada muda), depois todos (o convidado alcança o estado certo quando voltam, sem recarregar)
  async servidor(b){
    const s = await servidores(), [H, G1, G2] = await Promise.all([['Ana'], ['Beto', true], ['Caju', true]].map(([nome, semDireta]) => celular(b, s, { nome, semDireta })));
    s.brokers.forEach(q => { q.lat = 150; q.jit = 100; });
    await H.ev(`(createRoomOnline(), nvClose(), 1)`); await H.waitForTimeout(800); const code = await H.ev('NET.code');
    for (const p of [G1, G2]) await p.ev(`(joinRoomOnline('${code}'), window.__marca = 1)`); say('[servidor] dois entram pela ponte', await ate(() => dentro(H, 2), 20000) >= 0);
    await H.ev(`(startMode('stop'), 1)`); await H.waitForTimeout(1200); const igual = async () => (await Promise.all([G1, G2].map(p => p.ev('G && G.v')))).every((v, i, a) => v === a[0]) && await G1.ev('G.v') === await H.ev('G.v');
    say('[servidor] um quadro só para os dois', await H.ev(`tvRelayMulti()`));
    s.brokers[0].cai(); await H.ev(`(act({t:'start'}), 1)`); say('[servidor] um caído: o jogo segue', await ate(igual, 3000) >= 0 && await G1.ev('G.phase') === 'draw');
    s.brokers[1].cai(); await H.waitForTimeout(500); await H.ev(`(act({t:'go'}), 1)`); await H.waitForTimeout(6000); s.brokers.forEach(x => x.volta());
    const m = await ate(async () => await igual() && await G1.ev('G.phase') === 'play', 25000); say('[servidor] todos caídos 6 s: alcança ao voltar', m >= 0, m + ' ms');
    say('[servidor] ninguém recarregou', (await Promise.all([G1, G2].map(p => p.evaluate(() => window.__marca)))).every(x => x === 1));
    s.close(); return [H, G1, G2];
  },
  // o anfitrião some por 55 s (tela apagada): quem está direto e quem está na ponte esperam sem recarregar em laço
  async dorme(b){
    const s = await servidores(), [H, G1, G2] = await Promise.all([['Ana'], ['Beto'], ['Caju', true]].map(([nome, semDireta]) => celular(b, s, { nome, semDireta })));
    await H.ev(`(createRoomOnline(), nvClose(), 1)`); await H.waitForTimeout(800); const code = await H.ev('NET.code');
    for (const p of [G1, G2]) await p.ev(`(joinRoomOnline('${code}'), window.__marca = 1)`); await ate(() => dentro(H, 2), 20000); await ate(() => G1.ev(`!!NET.br`), 5000);
    await H.ev(`(window.__hm = hostMsg, hostMsg = () => {}, 1)`); await H.waitForTimeout(48000); await H.ev(`(hostMsg = window.__hm, 1)`);
    const m = await ate(async () => await dentro(H, 2) && await G1.ev('Date.now() - NET.hostSeen < 7500') && await G2.ev('Date.now() - NET.hostSeen < 7500'), 15000);
    say('[dorme] os dois continuam na sala quando ele volta', m >= 0, `${m} ms · ${await via(G1)}, ${await via(G2)}`);
    say('[dorme] ninguém recarregou', (await Promise.all([G1, G2].map(p => p.evaluate(() => window.__marca)))).every(x => x === 1));
    s.close(); return [H, G1, G2];
  },
  // celular em rede móvel lenta, com a mesa cheia: a ponte demora a abrir e a sala direta gasta a internet que ela precisa
  async lenta(b){
    const espera = ms => new Promise(r => setTimeout(r, ms)), texto = p => p.evaluate(() => (document.querySelector('#nvSt') || {}).textContent || '');
    const caso = async (nome, abre, opt, fim) => {
      const s = await servidores(), H = await celular(b, s, { nome: 'Ana' }), G = await celular(b, s, { nome: 'Beto', ...opt });
      await H.ev(`(createRoomOnline(), 1)`); await H.waitForTimeout(1500); const code = await H.ev('NET.code');
      s.brokers.forEach(q => { q.lat = 600; abre(q, G); });
      await G.ev(`(openJoinOnline('${opt.errado ? (code === '1234' ? '4321' : '1234') : code}'), 1)`); await fim(G, H, s); s.close(); return [H, G];
    };
    const entra = async (k, p, H, de, a) => { const ms = await ate(() => dentro(H, 1), 62000); say(`[lenta] ${k}`, ms >= de && ms <= a, `${ms} ms · ${await via(p)} · ${await log(p, 'g-light') ? 'largou a direta' : 'com a direta aberta'}`); };
    return (await Promise.all([
      // cada servidor leva 12 s para abrir: antes a conexão era jogada fora aos 9 s, sem fim
      caso('devagar', q => { q.abre = () => espera(12000); }, { semDireta: true }, async (G, H) => { await G.waitForTimeout(11000); await G.screenshot({ path: path.join(OUT, 'rede-lenta.png') }); const t = await texto(G); say('[lenta] diz que a internet está lenta', /Internet lenta/.test(t), t); await entra('ponte que leva 12 s para abrir', G, H, 0, 9000); }),
      // a ponte só abre com a sala direta fechada
      caso('cheia', (q, G) => { q.abre = async () => { while (await G.ev('!!NET.room').catch(() => false)) await espera(200); await espera(4000); }; }, { semDireta: true }, (G, H) => entra('mesa cheia: larga a direta e a ponte abre', G, H, 8000, 20000)),
      // 24 s para abrir: passa do tempo antigo de desistir (28 s)
      caso('tarde', q => { const t = Date.now() + 30000; q.abre = () => espera(Math.max(3000, t - Date.now())); }, { semDireta: true }, (G, H) => entra('ponte que só abre depois de 30 s', G, H, 28000, 58000)),
      // a ponte nunca abre e a direta só fecha mais tarde: ela volta
      caso('sem ponte', q => { q.mudo = true; }, { semDireta: true }, async (G, H) => { await G.waitForTimeout(15000); await G.ev(`(window.__nd = false, 1)`); await entra('ponte muda: a direta volta e entra por ela', G, H, 0, 45000); say('[lenta] por ligação direta', await via(G) === 'direto'); }),
      // entrou pela ponte depois de largar a direta: com a internet livre, a direta volta e assume
      caso('volta à direta', (q, G) => { q.abre = async () => { while (await G.ev('!!NET.room').catch(() => false)) await espera(200); await espera(3000); }; }, { semDireta: true }, async (G, H) => { await G.ev(`(NET_AGAIN = 12000, 1)`); await entra('larga a direta e entra pela ponte', G, H, 8000, 20000); const p = await via(G); await G.ev(`(window.__nd = false, 1)`);
        const ms = await ate(async () => await via(G) === 'direto', 40000); await G.waitForTimeout(4500); say('[lenta] depois passa para a direta sozinho', p === 'ponte' && ms >= 0 && await via(G) === 'direto', `${p}, direto em ${ms} ms`); }),
      // código errado numa rede boa: avisa no tempo de sempre
      caso('errado', () => {}, { errado: true }, async G => { const ms = await ate(async () => /Sala não encontrada/.test(await texto(G)), 62000, 200); say('[lenta] código errado avisa no tempo de sempre', ms > 20000 && ms < 34000, ms + ' ms'); }),
      caso('nada', q => { q.mudo = true; }, { semDireta: true }, async G => { const ms = await ate(async () => /não respondeu a tempo/.test(await texto(G)), 70000, 200); say('[lenta] nada responde: diz que é a internet', ms > 50000 && ms < 64000, ms + ' ms'); await G.screenshot({ path: path.join(OUT, 'rede-lenta-fim.png') }); }),
    ])).flat();
  },
  // Android 17 sem a permissão "Dispositivos por perto": a direta falha na mesma rede, o app avisa só quem precisa, pede e volta para a sala
  async permissao(b){
    const caso = async (nome, g, h, fim) => {
      const s = await servidores(), cel = { nome: 'Ana' }, H = await celular(b, s, cel), G = await celular(b, s, { nome: 'Beto', semDireta: true });
      const põe = (p, o) => p.ev(`(NT_AV = ${o.v}, lpIp = async () => '${o.ip}', 1)`);
      if (g.cel) await G.evaluate(() => Object.defineProperty(navigator, 'connection', { value: { type: 'cellular' }, configurable: true }));
      await põe(H, h); await põe(G, g); await H.ev(`(createRoomOnline(), nvClose(), 1)`); await H.waitForTimeout(800); await G.ev(`(joinRoomOnline('${await H.ev('NET.code')}'), 1)`); await ate(() => dentro(H, 1), 20000);
      await fim(G, H); s.close(); return [H, G];
    };
    const tem = p => p.evaluate(() => (document.querySelector('#cfm .cfm-c > b') || {}).textContent || ''), A = { v: 17, ip: '200.1.1.1' }, V = { v: 16, ip: '200.1.1.1' };
    const quieto = (nome, g, h) => caso(nome, g, h, async (G, H) => { const ms = await ate(async () => await log(G, 'rtc-err') > 0, 45000); await G.waitForTimeout(7000); say(`[permissao] ${nome}: nenhum aviso`, ms >= 0 && !await tem(G) && !await tem(H), await tem(G) || await tem(H)); });
    return (await Promise.all([
      caso('precisa', A, V, async (G, H) => {
        await ate(() => tem(G), 50000); say('[permissao] avisa o convidado, e só ele', await tem(G) === 'Ligar direto com a mesa?' && !await tem(H), await tem(G)); await G.waitForTimeout(700);
        for (const sch of ['dark', 'light']){ await G.ev(`(S.g.scheme = '${sch}', save(), applyTheme(), 1)`); await G.waitForTimeout(500); await G.screenshot({ path: path.join(OUT, `permissao-1-${sch}.png`) }); }
        await G.evaluate(() => { window.__u = []; window.fetch = (u, o) => { window.__u.push([u, o.targetAddressSpace]); return Promise.reject(new TypeError('x')); }; }); await G.click('#cfm [data-c="ok"]'); await ate(async () => /Falta/.test(await tem(G)), 9000);
        say('[permissao] pede pela rede local e, sem resposta, ensina o caminho', /Falta uma/.test(await tem(G)) && (await G.evaluate(() => window.__u[0][1])) === 'local'); await G.waitForTimeout(700);
        for (const sch of ['dark', 'light']){ await G.ev(`(S.g.scheme = '${sch}', save(), applyTheme(), 1)`); await G.waitForTimeout(500); await G.screenshot({ path: path.join(OUT, `permissao-2-${sch}.png`) }); }
        for (const [w, h] of [[320, 568], [740, 360]]){ await G.setViewportSize({ width: w, height: h }); await G.waitForTimeout(400); await G.screenshot({ path: path.join(OUT, `permissao-2-${w}.png`) }); const q = await G.evaluate(() => { const c = document.querySelector('.cfm-c').getBoundingClientRect(); return c.top >= 0 && c.bottom <= innerHeight && c.left >= 0 && c.right <= innerWidth; }); say(`[permissao] o cartão cabe em ${w} × ${h}`, q); }
        await G.setViewportSize({ width: 412, height: 839 }); await G.evaluate(() => { window.__velha = 1; });
        // o navegador de teste às vezes perde o localStorage de file:// ao recarregar: confere que a sessão foi gravada antes e a põe de volta
        await G.evaluate(() => addEventListener('pagehide', () => sessionStorage.setItem('dv', JSON.stringify(Object.entries(localStorage)))));
        await G.addInitScript(() => { const l = sessionStorage.getItem('dv'); if (l && !sessionStorage.getItem('posto')){ sessionStorage.setItem('posto', '1'); for (const [k, v] of JSON.parse(l)) localStorage.setItem(k, v); } });
        await G.click('#cfm [data-c="ok"]');
        const ms = await ate(async () => !await G.evaluate(() => window.__velha) && await via(G) !== 'fora', 40000); say('[permissao] recarrega e volta sozinho para a sala', ms >= 0, ms + ' ms');
        const dv = await G.evaluate(() => sessionStorage.getItem('dv') || ''); say('[permissao] guarda a sala antes de recarregar', /lousa\.sess/.test(dv) && /retry/.test(dv)); }),
      caso('anfitrião', V, A, async (G, H) => { await ate(() => tem(H), 50000); say('[permissao] avisa o anfitrião quando é ele', await tem(H) === 'Ligar direto com a mesa?' && !await tem(G), await tem(H)); }),
      quieto('outra rede', { v: 17, ip: '200.2.2.2' }, V), quieto('dados móveis', { ...A, cel: 1 }, V), quieto('Android antigo e iPhone', { v: 0, ip: '200.1.1.1' }, V),
    ])).flat();
  },
  // Riscão: um convidado desenha, os outros (metade pela ponte, com atraso) veem os traços, adivinham e a conta fecha igual em todos
  async desenho(b){
    const s = await servidores(), P = await Promise.all(Array.from({ length: 5 }, (_, i) => celular(b, s, { nome: 'J' + i, semDireta: i > 0 && i % 2 === 0 }))), H = P[0], D = P[2], O = P.filter(p => p !== D);
    s.brokers.forEach(q => { q.lat = +process.env.LAT || 200; q.jit = 150; });
    await H.ev(`(createRoomOnline(), nvClose(), 1)`); await H.waitForTimeout(800); const code = await H.ev('NET.code'); for (const p of P.slice(1)) await p.ev(`(joinRoomOnline('${code}'), 1)`);
    const m = await ate(() => dentro(H, 4), 40000); say('[desenho] os 4 entram', m >= 0, m + ' ms · ' + (await Promise.all(P.slice(1).map(via))).join(' '));
    const id = await Promise.all(P.map(p => p.ev('myId()')));
    await H.ev(`(startMode('traco'), ssBank(), 1)`); await H.waitForTimeout(1200); await H.ev(`(act({t:'start'}), G.order = ${JSON.stringify([id[2], id[0], id[1], id[3], id[4]])}, G.ti = -1, G.round = 1, G.step = 0, tcTurn(), gPush(), 1)`);
    say('[desenho] quem desenha recebe as cartas', await ate(() => D.ev(`!!(tcMyW() && tcMyW().o && document.querySelector('.tc-c'))`), 6000) >= 0);
    await H.waitForTimeout(2300); await D.ev(`(act({t:'tcPick', i:0}), 1)`); say('[desenho] todos na mesma tela', await ate(async () => (await Promise.all(P.map(p => p.ev(`G.phase`)))).every(x => x === 'draw'), 5000) >= 0); await H.waitForTimeout(4000);
    const w = await H.ev('TCD.w'), v = await Promise.all(O.slice(1).map(p => p.ev(`JSON.stringify(G) + JSON.stringify(TCW)`))); say('[desenho] a palavra só está com quem desenha', !v.some(x => x.includes(w)));
    // 12 traços de 40 pontos em ~7 s, como um dedo; ponte derrubada no meio
    await D.ev(`(window.__t0 = Date.now(), (async () => { for (let i = 0; i < 12; i++){ const st = {t:'brush', c:'#ffc53d', s:8, p:[]}; P().strokes.push(st); for (let j = 0; j < 40; j++){ st.p.push([20 + j * 6, 40 + i * 25 + Math.sin(j / 4) * 12]); await new Promise(r => setTimeout(r, 14)); } } window.__fim = Date.now(); })(), 1)`);
    await H.waitForTimeout(2500); const meio = await Promise.all(O.map(p => p.ev('TCM.L.length'))); say('[desenho] a mesa vê durante o desenho', meio.every(x => x > 0), meio.join(' '));
    s.brokers[0].cai(); await ate(() => D.ev('!!window.__fim'), 12000); const conta = p => p.ev(`TCM.L.length + '/' + TCM.L.reduce((a, s) => a + s.p.length, 0)`), quer = await D.ev(`P().strokes.length + '/' + P().strokes.reduce((a, s) => a + s.p.length, 0)`);
    const q = await ate(async () => (await Promise.all(O.map(conta))).every(x => x === quer), 9000); say('[desenho] o desenho chega inteiro em todos, com um servidor caído', q >= 0, `${quer} · ${(await Promise.all(O.map(conta))).join(' ')} · ${q} ms`);
    for (const p of O) await p.ev(`(act({t:'tcG', x: ${JSON.stringify(w)}, at: hostNow()}), 1)`); say('[desenho] todos acertam e a vez fecha', await ate(async () => (await Promise.all(P.map(p => p.ev(`G.phase === 'show' && G.tn.hits.length`)))).every(x => x === 4), 14000) >= 0);
    const t = await Promise.all(P.map(p => p.ev(`JSON.stringify(Object.entries(G.totals).sort())`))); say('[desenho] os pontos são iguais em todos', t.every(x => x === t[0]), t[0].replace(/"[^"]*"/g, '·'));
    s.close(); return P;
  },
  // mesa cheia: 9 convidados, metade pela ponte
  async mesa(b){
    const s = await servidores(), P = await Promise.all(Array.from({ length: 10 }, (_, i) => celular(b, s, { nome: 'J' + i, semDireta: i > 0 && i % 2 === 0 }))), H = P[0];
    s.brokers.forEach(q => { q.lat = 150; q.jit = 100; });
    await H.ev(`(createRoomOnline(), nvClose(), 1)`); await H.waitForTimeout(800); const code = await H.ev('NET.code');
    for (const p of P.slice(1)) await p.ev(`(joinRoomOnline('${code}'), 1)`);
    const m = await ate(() => dentro(H, 9), 40000); say('[mesa] os 9 entram', m >= 0, m + ' ms · ' + (await Promise.all(P.slice(1).map(via))).join(' '));
    await H.ev(`(startMode('stop'), 1)`); await H.waitForTimeout(800); await H.ev(`(act({t:'start'}), 1)`);
    say('[mesa] todos recebem o sorteio', await ate(async () => (await Promise.all(P.map(p => p.ev('G && G.phase + G.letter')))).every((v, i, a) => v && v === a[0] && v.startsWith('draw')), 4000) >= 0);
    s.close(); return P;
  },
};
(async () => {
  const b = await launchRede(); let errs = [];
  for (const k of Object.keys(C)) if (!only || only === k){
    const ps = await C[k](b).catch(e => { say(`[${k}]`, false, e.message); return []; });
    for (const p of ps){ errs.push(...p.errs); if (process.env.LOG) console.log(await p.ev(`JSON.stringify(NLOG.slice(-30))`).catch(() => '')); await p.context().close(); }
  }
  console.log(fails.length ? `FALHOU: ${fails.length}` : 'tudo ok', 'errs', JSON.stringify(errs));
  await b.close(); process.exit(fails.length || errs.length ? 1 : 0);
})();
