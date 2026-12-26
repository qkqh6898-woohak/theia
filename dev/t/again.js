// play to the last screen quickly (our team has 1 health), then both ask for one more
window.qq=(i,s)=>W(i).document.querySelector(s);
window.till=async(f,ms=20000)=>{const t=Date.now();while(!f()&&Date.now()-t<ms)await zz(150);return !!f()};
window.toEnd=async()=>{let set=0;for(let k=0;k<12;k++){log.length=0;const g=[0,1].map(i=>U(i).G);if(g[0].round>=4&&!set++)for(const i of[0,1]){for(const p of U(i).G.P)if(p.i<2)p.hp=1;else p.units.forEach(u=>u.star=3);}
  await play(1,{ms:14000});if([0,1].some(i=>qq(i,'.fin-rank')))break;}return[0,1].map(i=>[U(i).G&&U(i).G.round,U(i).D&&[U(i).D.solo,U(i).D.end,U(i).D.pal,U(i).D.g],cov(i)])};
window.fin=()=>[0,1].map(i=>[qq(i,'#cov')?.innerText.replace(/\s+/g,' ').slice(-90),qq(i,'#cagst')?.textContent,qq(i,'#cduoagain')?.hidden,qq(i,'#cduoagain')?.disabled]);
// versus: the host falls first, the friend plays on alone, then both ask again
window.vsAgain=async()=>{await meet('vs');for(const i of[0,1])qq(i,'#cpick').click();await zz(400);let set=0;for(let k=0;k<16;k++){log.length=0;if(U(0).G.round>=4&&!set++)for(const i of[0,1]){const G=U(i).G;G.P[0].hp=1;G.P.forEach((p,j)=>{if(j>1)p.units.forEach(u=>u.star=3)});}
  await play(1,{ms:9000});if(qq(0,'.fin-rank'))break;}
 await zz(3500);const a=[brief(),fin()];await zz(600);
 const u=U(1),me=()=>U(1).G.P[1];for(let k=0;k<14&&!qq(1,'.fin-rank');k++){me().hp=1;U(1).G.P.forEach((p,j)=>{if(j>1)p.units.forEach(u=>u.star=3)});if(!U(1).f){U(1).G.bot(me());qq(1,'#cov').hidden=true;qq(1,'#cgo2').disabled=false;qq(1,'#cgo2').click();}await till(()=>qq(1,'.fin-rank')||!U(1).f,9000);await zz(300);}
 await zz(900);const b=fin();qq(0,'#cduoagain').click();await zz(700);qq(1,'#cduoagain')?.click();const ok=await till(()=>U(0).G&&U(1).G&&U(1).G.round===1&&U(0).G.round===1,12000);await zz(600);return[a,b,ok,brief(),[0,1].map(i=>W(i).errs)]};
// what a guest bought just before a reload must survive it
window.buyReload=async()=>{await meet('co');for(const i of[0,1])qq(i,'#cpick').click();await zz(500);const s0=W(1).localStorage;qq(1,'#cshop [data-s]').click();const had=U(1).G.P[1].units.map(u=>u.id);await back(1,3500);return[had,U(1).G.P[1].units.map(u=>u.id),U(0).G.P[1].units.map(u=>u.id),U(0).G.P[1].gold,U(1).G.P[1].gold]};
// one leaves the last screen for the menu; then a guest reloads on it
window.leaveEnd=async()=>{await meet('co');for(const i of[0,1])qq(i,'#cpick').click();await zz(400);await toEnd();await till(()=>qq(0,'.fin-rank')&&qq(1,'.fin-rank'),20000);await zz(900);const a=fin().map(x=>x.slice(1));qq(0,'#cduoagain').click();await zz(900);const b=fin().map(x=>x.slice(1));qq(1,'#cok').click();await zz(1200);const c=[qq(0,'#cagst').textContent,qq(0,'#cduoagain').hidden,qq(1,'.drooms')?.innerText];await boot(1);await zz(1200);qq(1,'[data-v=chess]').click();await zz(900);return[a,b,c,qq(1,'.drooms')?.innerText,qq(1,'.dmake strong')?.textContent,[0,1].map(i=>W(i).errs)]};
// a phone still running an older version in the same room
window.oldNew=async()=>{for(const i of[0,1])W(i).document.querySelector('[data-v=chess]').click();await zz(1500);const D=W(0).eval('Duo');const p=await W(0).claude?.use('room');const r=[];if(p){await p.presence({v:7});}await zz(1500);r.push(qq(1,'.dnone').textContent);qq(1,'#dhost').click();await zz(1500);r.push(qq(1,'.dwait p').textContent);return r};
