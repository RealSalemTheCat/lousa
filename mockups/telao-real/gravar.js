// Mockup do Telão sobre o app de verdade: grava as mensagens de uma partida de mentira (node gravar.js 5), e o montar.py junta as duas versões do app
// (python3 montar.py <pasta da main>) em tests/out/demo, com a página que troca entre hoje e nova.
const { launch, hostTv, wait } = require('../../tests/lib'); const fs=require('fs');
(async()=>{ const n=+process.argv[2], b=await launch(); const {H,T,st,end}=await hostTv(b,{n:n-1,w:1366,h:768}); await end();
 const pull=()=>H.ev(`(()=>{const q=window.__q; window.__q=[]; return [Date.now(),q]})()`);
 await H.ev(`startMode('stop')`); await wait(500); await H.ev(`(G.cfg.time=60,G.cfg.ncat=8,gPush(),1)`); await wait(5000); await H.ev(`act({t:'start'})`); await wait(300);
 await H.ev(`(G.round=2, gPlayers().forEach((r,i)=>{(G.totals||(G.totals={}))[r.id]=[45,40,65,30,20,55][i%6]}), gPush(), 1)`);
 await wait(4500); const out=[]; let t0=0;
 // foto do estado: sala + tudo
 await H.ev(`(window.__q=[], tvFull ? 0 : 0, 1)`); await H.ev(`(hostMsg(NET.peers.get('tvp'), {k:'tvsync'}),1)`); await wait(300); await H.ev(`(act({t:'go'}),1)`);
 const s=Date.now(); let stopped=0; while(Date.now()-s<42000){ const [t,q]=await pull(); if(!t0) t0=t; q.forEach(m=>out.push([t-t0,JSON.parse(m)])); if(Date.now()-s>36000&&!stopped){stopped=1; await H.ev(`stopNow(gPlayers()[2].id)`);} if(!stopped&&await H.ev(`G.phase!=='play'`)) {stopped=1; console.log('parou em',Date.now()-s);} await wait(50); }
 const sala=await H.ev(`({k:'sala',code:NET.code,name:'Ítalo'})`);
 fs.writeFileSync(`${__dirname}/../../tests/out/jogo-${n}.json`,JSON.stringify({t0,sala:{k:'sala',code:sala.code,name:'Anfitrião'},m:out})); console.log(n,out.length,[...new Set(out.map(x=>x[1].k))].join()); await b.close(); process.exit(0)})().catch(e=>{console.log(e);process.exit(1)});
