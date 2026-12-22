// De quem é cada classe do app.css. Usado por classes.js.
//  pref    prefixos do modo: toda classe nova dele começa com um destes
//  antigas nomes sem prefixo que ainda são só dele. A lista só diminui: ao migrar, troque o nome no app e tire daqui
//  pronto  true = modo migrado: vale a conferência completa (nenhuma regra de fora entra, nenhuma regra dele sai)
// Classe que não está aqui é do app (base ou componente usado por mais de um jogo).
const l = s => s.trim().split(/\s+/);
const DONOS = {
  senha: { nome: 'Super Senha', pref: ['ss-'], pronto: true, antigas: [] },
  vitrine: { nome: 'Vitrine', pref: ['gc-'], antigas: [] },
  stop: { nome: 'Adedonha', pref: ['adx-'], antigas: l(`
    bigletter cact cat cats cban cchip cctl cideas cmore cname corner cpick cadj cpt cpts crow cstat ctag ctop cw c-in c-fila c-me c-out s-in s-fila s-out s-vet entra fixada vetada
    dbc dbeat dbi dbk dblur dcards dconf dfc dfc2 dfl2 dflip dfly dgl dglow dgrid dhl dlab dland dlate dorb dpend dq dreel dring drw dstage dstrip dsw dwin
    rs k-u k-r k-d k-b let lets lkey madd mcats mlab mtabs need rbad rlist sc-draw sc-play sc-rv sc-stop sc-vote sfx-bar sfx-bg sfx-burst sfx-fan sfx-glow sfx-next sfx-ring sfx-spot sfx-stage sfx-t sfx-truth sfx-who
    stopbtn stopfx truth tv-race tv-spin tvc tvc-f tvc-grid tvc-k tvc-p tvc-t tvc-who tvd tvd-box tvd-cats tvd-fx tvd-lb tvd-reel tvd-row tvd-sw tvl-cats tvp-cats tvp-l tvp-let tvr tvr-n tvr-nm tvr-run tvr-tr tvs tvs-oct tvs-sub tvs-who
    tvstp tvstp-box tvsv tvsv-av tvsv-hist tvsv-hl tvsv-n tvsv-note tvsv-r tvsv-v tvsv-votes tvv tvv-av tvv-hist tvv-n tvv-stamp tvv-t tvv-votes tvv-who
    v-gold v-no v-ok v-split v-zero vbadge vbody vcap vcnt vcoin vcoin2 vdup vdust vemit vface vg vgl vgp vgrp vhalo vhit vin vmem vnear vpc vprog vpts vreel vsa vsame vspin vst vstack vstrip vsweep vtcard vtime vwho vans yn`) },
  fluxo: { nome: 'Segue o Fluxo', pref: ['flx-', 'tvf-'], antigas: l(`fish flow fn fpool frow ftab ghd glab gmem gp gpts groups grp pool rcard rflash sc-judge tv-fishes tv-pool tv-pool-b`) },
  con: { nome: 'Conexões', pref: ['cx', 'tvcx', 'tvx-', 'tvrl', 'tvrp'], antigas: l(`fan ii mtag matched pg pip sc-cwrite sc-rev sc-roll tvr-pips k-m`) },
  rabisco: { nome: 'Rabisco Sem Fio', pref: ['rs', 'tvrs-'], antigas: l(`sc-rsrev`) },
};
const TODAS = Object.entries(DONOS);
const ANT = new Map(TODAS.flatMap(([m, d]) => d.antigas.map(c => [c, m])));
const APP = new Set(l('rsum cxi'));                       // começam como um modo mas são do app
const dono = c => APP.has(c) ? null : ANT.get(c) || (TODAS.find(([, d]) => d.pref.some(p => c.startsWith(p))) || [null])[0];
module.exports = { DONOS, dono };
