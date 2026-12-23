// Nome de jogador sem espaço sobrando ("Ana ," nos textos dos jogos). Falha com DIGITADO (campo do nome), SALVO (nome antigo
// guardado no celular), ANTIGO (nome que chega de quem está em versão antiga, nos dois sentidos) e TELA (espaço antes de vírgula
// ou nome com espaço numa tela dos jogos). Uso: node tests/nomes.js
const { pair } = require('./netlib'), { launch, phone, URL, done } = require('./lib');
const fails = [], eq = (k, a, b) => { console.log(k, JSON.stringify(a)); if (JSON.stringify(a) !== JSON.stringify(b)) fails.push(`${k}: ${JSON.stringify(a)}, esperado ${JSON.stringify(b)}`); };
(async () => {
  const b = await launch(), H = await phone(b);
  // digitando de verdade: o espaço do meio continua funcionando, o do fim não é guardado e some do campo ao sair
  await H.ev(`openSheet('player')`); await H.waitForTimeout(500); await H.fill('#nameIn', ''); await H.locator('#nameIn').pressSequentially(' Ana  Lu ', {delay: 30});
  eq('DIGITADO nome', await H.ev('P().name'), 'Ana Lu'); eq('DIGITADO campo durante', await H.inputValue('#nameIn'), ' Ana  Lu ');
  await H.press('#nameIn', 'Enter'); eq('DIGITADO campo depois', await H.inputValue('#nameIn'), 'Ana Lu');
  await H.fill('#nameIn', '   '); await H.press('#nameIn', 'Enter'); eq('DIGITADO só espaços', await H.ev('meCard().name'), 'Jogador');
  // nomes que versões antigas deixaram no aparelho (jogador e lista de nomes do Super Senha)
  await H.waitForTimeout(400);
  await H.evaluate(() => { const k = Object.keys(localStorage).find(k => { try{ return JSON.parse(localStorage.getItem(k)).profiles; }catch(_){} }), j = JSON.parse(localStorage.getItem(k)); j.profiles[0].name = 'Bia\u00a0 '; j.g.ssNames = [{id: 'nm-1', name: 'Caio ', on: true}]; localStorage.setItem(k, JSON.stringify(j)); });
  await H.goto('about:blank'); await H.goto(URL); await H.waitForTimeout(1200);
  eq('SALVO', await H.ev(`[P().name, ssNames()[0].name]`), ['Bia', 'Caio']); await H.context().close();

  // convidado em versão antiga: o cartão dele e o quadro chegam com espaço
  const { H: A, Gp } = await pair(b, {bots: 2});
  const id = await Gp.ev('myId()');
  await A.ev(`__fromGuest({k:'hello', p:Object.assign({}, NET.peers.get('gw').card, {name:'Dudu '})})`);
  eq('ANTIGO na sala', await A.ev(`NET.roster.find(r => r.id === '${id}').name`), 'Dudu');
  await A.ev(`(NET.secret = false, __fromGuest({k:'snap', d:Object.assign(snapOf(P()), {name:'Dudu '})}))`);
  eq('ANTIGO no quadro', await A.ev(`NET.live['${id}'].name`), 'Dudu');
  // telas dos jogos com esse convidado: o nome e a vírgula colados
  for (const m of ['stop', 'fluxo', 'con', 'rabisco', 'senha']){
    await A.ev(`startMode('${m}')`); await A.waitForTimeout(700);
    eq('TELA ' + m, await A.ev(`[gName('${id}'), (G.cards['${id}'] || {}).name, / ,/.test(modeEl.innerText)]`), ['Dudu', 'Dudu', false]);
  }
  // anfitrião em versão antiga: lista, nome da sala, galeria e cartões da partida chegam com espaço
  eq('ANTIGO anfitrião', await Gp.ev(`(() => { const l = NET.roster.map(r => Object.assign({}, r, {name: 'Edu '}));
    guestMsg({k:'roster', list: l, room: {name: 'Edu ', phase: 'writing', secret: true}}); guestMsg({k:'gallery', list: [{id: 'x', name: 'Edu '}]});
    guestMsg({k:'gs', g: Object.assign({}, G, {cards: {x: {id: 'x', name: 'Edu '}}})}); return [NET.roster[0].name, NET.hostName, NET.gallery[0].name, G.cards.x.name]; })()`), ['Edu', 'Edu', 'Edu', 'Edu']);
  fails.forEach(f => console.log('FALHA', f)); A.errs.push(...fails);
  await done(b, [A, Gp]);
})();
