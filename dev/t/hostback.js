// the partner buys, and before that reaches the host the host reloads: the purchase must survive on both phones
window.hostback=async mode=>{await meet(mode);const W0=()=>U(0),W1=()=>U(1);const t0=Date.now();while(!(W0().G&&W1().G&&!W1().D.sync)&&Date.now()-t0<15000)await zz(60);await zz(2500);
 const me=()=>W1().G.P[1],d=W(1).document;const had=[me().units.length,me().gold];const p=back(0,5000);await zz(30);d.querySelector('#cshop [data-s]:enabled').click();const now=[me().units.length,me().gold];await p;await zz(5000);
 const h=W0().G.P[1],s=(a,b)=>JSON.stringify([a.units.map(u=>[u.id,u.star]),a.gold,a.shop])===JSON.stringify([b.units.map(u=>[u.id,u.star]),b.gold,b.shop]);
 return{mode,had,now,after:[me().units.length,me().gold],host:[h.units.length,h.gold],same:s(me(),h),pool:JSON.stringify(W0().G.pool)===JSON.stringify(W1().G.pool),min:Math.min(...Object.values(W0().G.pool)),errs:[0,1].map(i=>W(i).errs)}};
