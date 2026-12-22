// De quem é cada classe do app.css. Usado por classes.js.
//  pref    prefixos do modo: toda classe nova dele começa com um destes
//  antigas nomes sem prefixo que ainda são só dele. A lista só diminui: ao migrar, troque o nome no app e tire daqui
//  pronto  true = modo migrado: vale a conferência completa (nenhuma regra de fora entra, nenhuma regra dele sai)
// Classe que não está aqui é do app (base ou componente usado por mais de um jogo).
const l = s => s.trim().split(/\s+/);
const DONOS = {
  senha: { nome: 'Super Senha', pref: ['ss-'], pronto: true, antigas: [] },
  vitrine: { nome: 'Vitrine', pref: ['gc-'], antigas: [] },
  stop: { nome: 'Adedonha', pref: ['adx-', 'vtc-', 'ltr-', 'stp-', 'tvst-'], antigas: l(`
    cact cat cats cban cchip cctl cideas cmore cname cpick cadj cpt cpts crow cstat ctag ctop cw c-in c-fila c-me c-out s-in s-fila s-out s-vet entra fixada vetada k-u k-r k-d k-b let lets lkey madd mtabs need rbad rlist sc-rv tv-race tv-spin tvc tvc-f tvc-grid tvc-k tvc-p tvc-t tvc-who tvl-cats tvr tvr-n tvr-nm tvr-run tvr-tr vtime yn`) },
  fluxo: { nome: 'Segue o Fluxo', pref: ['flx-', 'tvf-'], antigas: l(`fish flow ghd glab gmem gp gpts groups grp sc-judge`) },
  con: { nome: 'Conexões', pref: ['cx', 'tvcx', 'tvx-', 'tvrl', 'tvrp'], antigas: l(`mtag`) },
  rabisco: { nome: 'Rabisco Sem Fio', pref: ['rs', 'tvrs-'], pronto: true, antigas: [] },
};
const TODAS = Object.entries(DONOS);
const ANT = new Map(TODAS.flatMap(([m, d]) => d.antigas.map(c => [c, m])));
const APP = new Set(l('rsum cxi'));                       // começam como um modo mas são do app
const dono = c => APP.has(c) ? null : ANT.get(c) || (TODAS.find(([, d]) => d.pref.some(p => c.startsWith(p))) || [null])[0];
module.exports = { DONOS, dono };
