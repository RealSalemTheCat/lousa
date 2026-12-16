// Fila de avatares durante e depois do match (Conexões): mede quadro a quadro e falha se algum avatar
// for trocado ou mudar de tamanho de uma vez. node fila-match.js [enc|fan] [mesa] [iguais]
const { launch, phone, room, done } = require('./lib');
const FX = process.argv[2] || 'enc', N = +process.argv[3] || 6, IG = +process.argv[4] || 3;
(async () => { const b = await launch(), H = await phone(b); await room(H, N);
 await H.ev(`startMode('con')`); await H.waitForTimeout(500); await H.ev(`act({t:'cfg',k:'rev',v:'auto'}); act({t:'cfg',k:'mfx',v:'${FX}'})`); await H.ev(`act({t:'start'})`); await H.waitForTimeout(4200);
 await H.ev(`act({t:'go'})`); await H.waitForTimeout(700);
 await H.ev(`gAll().forEach(id=>{G.ans[id]=Array(10).fill('Avião')}); MV.cxa=Array(10).fill('Avião'); cxCollect()`); await H.waitForTimeout(2600);
 // logger
 await H.ev(`(()=>{ let n=0; window.__L=[]; const t0=performance.now(); let ordEl=null;
   const f=()=>{ const box=document.querySelector('#cxOrd'); if(box){ if(box!==ordEl){ window.__L.push({t:performance.now()-t0, ev:'novo #cxOrd'}); ordEl=box; }
     const row=[...box.children].map(e=>{ if(!e.__id) e.__id=++n; const r=e.getBoundingClientRect(); const a=e.querySelector('.mav'); const cs=getComputedStyle(e);
       return {id:e.__id,k:e.dataset.k,c:e.className,x:+r.left.toFixed(1),w:+r.width.toFixed(1),y:+r.top.toFixed(1),o:+cs.opacity,io:e.style.opacity, bs:a?getComputedStyle(a).boxShadow.length:0}; });
     window.__L.push({t:+(performance.now()-t0).toFixed(0), st:G.cur?G.cur.st:'-', ri:G.ri, row}); }
     if(performance.now()-t0<9000) requestAnimationFrame(f); }; requestAnimationFrame(f); })()`);
 await H.ev(`(()=>{ G.ord=gAll().slice(); })()`); 
 await H.ev(`(()=>{ clearTimeout(cxT); const o=G.ord; G.groups=[{id:++G.gseq,t:'Avião',key:cxKey('Avião'),who:o.slice(0,${IG - 1}),bad:false,ts:++G.tick}]; G.ri=${IG - 1}; G.cur={id:o[${IG - 1}],t:'Avião',key:cxKey('Avião'),st:'flip',at:Date.now(),n:++G.curN}; gPush(); })()`);
 await H.waitForTimeout(800);
 await H.ev(`(()=>{ clearTimeout(cxT); Object.assign(G.cur,{st:'match',gi:0,at:Date.now()}); gPush(); cxTimer(cxMatchMs(${IG}), cxCommit); })()`);
 await H.waitForTimeout(8500);
 const L = await H.ev('window.__L');
 // análise: saltos entre quadros
 let prev = null;
 for (const f of L){ if (f.ev){ console.log(f.t, f.ev); continue; }
   if (prev){ const pm = new Map(prev.row.map(r => [r.k, r]));
     for (const r of f.row){ const p = pm.get(r.k); if (!p){ console.log(f.t, 'novo', r.k); continue; }
       const d = []; if (p.id !== r.id) d.push('ELEMENTO TROCADO'); if (Math.abs(p.x - r.x) > 2.5) d.push('x ' + p.x + '→' + r.x); if (Math.abs(p.w - r.w) > 2) d.push('w ' + p.w + '→' + r.w);
       if (Math.abs(p.y - r.y) > 2) d.push('y ' + p.y + '→' + r.y); if (Math.abs(p.o - r.o) > .12) d.push('op ' + p.o + '→' + r.o); if (p.c !== r.c) d.push('classe "' + p.c + '"→"' + r.c + '"'); if (p.io !== r.io) d.push('inline op "' + p.io + '"→"' + r.io + '"'); if (p.bs!==r.bs) d.push('sombra');
       if (d.length) console.log(f.t, f.st, r.k.slice(0, 6), d.join(' | '));
       // salto: elemento trocado ou tamanho mudando de uma vez (sumir/voltar para a cópia do efeito é troca de opacidade de propósito)
       if (p.id !== r.id || Math.abs(p.w - r.w) > 2.5) H.errs.push(`salto em ${Math.round(f.t)} ms: ${d.join(' ')}`); } }
   prev = f; }
 await done(b, [H]); })();
