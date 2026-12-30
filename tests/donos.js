// De quem é cada classe do app.css. Usado por classes.js.
//  pref    prefixos do modo: toda classe nova dele começa com um destes
//  antigas nomes sem prefixo que ainda são só dele. A lista só diminui: ao migrar, troque o nome no app e tire daqui
//  pronto  true = modo migrado: vale a conferência completa (nenhuma regra de fora entra, nenhuma regra dele sai)
// Classe que não está aqui é do app (base ou componente usado por mais de um jogo).
const l = s => s.trim().split(/\s+/);
//  usa     componente de outro modo que ele aproveita de propósito: o Impostor abre o mesmo saco preto do Super Senha
const SACO = /^ss-(bag|tvbag|tvbn|tvnl|tvprog|tvpg|tvpn|addf|berr|dots|knot|mine|mouth|mw|prog|rope|tuft|slip|sac|old|kbo|inbk)/;
const DONOS = {
  senha: { nome: 'Super Senha', pref: ['ss-'], pronto: true, antigas: [] },
  vitrine: { nome: 'Vitrine', pref: ['gc-', 'gv-', 'gv'], antigas: [] },
  impostor: { nome: 'Impostor', pref: ['im-'], pronto: true, antigas: ['im'], usa: SACO },
  // É a Sua Cara: o palco é o do Impostor, o saco e a lista de nomes são do Super Senha
  cara: { nome: 'É a Sua Cara', pref: ['ca-'], pronto: true, antigas: ['ca'], usa: /^(im$|im-|ss-(bag|tvbag|tvbn|tvnl|tvprog|tvpg|tvpn|addf|berr|dots|knot|mine|mouth|mw|prog|rope|tuft|slip|sac|old|kbo|inbk|inroom|pchip|nm|sub))/ },
  traco: { nome: 'Riscão', pref: ['tc-'], pronto: true, antigas: [] },
  prendas: { nome: 'Prendas', pref: ['pr-'], pronto: true, antigas: [], usa: /^(im$|im-|ca$|mix-)/ },   // cena do palco do Impostor e do É a Sua Cara, mais os ajustes
  final: { nome: 'Final das partidas', pref: ['pf-'], antigas: [] },   // .pf-tr* (placar lacrado) também entra nos placares dos jogos
  stop: { nome: 'Adedonha', pref: ['adx-', 'vtc-', 'cfr-', 'ltr-', 'stp-', 'tvst-'], antigas: l(`
    cact cat cats cideas cmore cname cstat ctag c-in c-fila c-me c-out s-in s-fila s-out s-vet entra fixada vetada let lets lkey madd mtabs need tvl-cats yn`) },
  fluxo: { nome: 'Segue o Fluxo', pref: ['flx-', 'tvf-'], antigas: [] },
  con: { nome: 'Conexões', pref: ['cx', 'tvcx', 'tvx-', 'tvrl', 'tvrp'], antigas: l(`mtag`) },
  rabisco: { nome: 'Rabisco Sem Fio', pref: ['rs', 'tvrs-'], pronto: true, antigas: [] },
};
const TODAS = Object.entries(DONOS);
const ANT = new Map(TODAS.flatMap(([m, d]) => d.antigas.map(c => [c, m])));
const APP = new Set(l('rsum cxi'));                       // começam como um modo mas são do app
const dono = c => APP.has(c) ? null : ANT.get(c) || (TODAS.find(([, d]) => d.pref.some(p => c.startsWith(p))) || [null])[0];
module.exports = { DONOS, dono };
