// where three kinds of people finish. args: seed games bias
const X=require('../../site/chess.js'),S=+process.argv[2],N=+process.argv[3],B=+process.argv[4],out={};
const kinds={
 // buys whatever is on the left, drops it anywhere, never levels, rerolls or uses items
 lost(G,p,r){for(let k=0;k<12;k++){const i=p.shop.findIndex(id=>id&&X.U[id].cost<=p.gold);if(i<0)break;if(!G.buy(p,i)){const b=G.bench(p)[0];if(!b)break;G.sell(p,b);if(!G.buy(p,i))break}}for(const u of G.bench(p)){if(G.board(p).length>=G.cap(p))break;const c=[];for(let a=0;a<3;a++)for(let b=0;b<6;b++)if(!G.board(p).some(x=>x.r===a&&x.c===b))c.push([a,b]);const t=c[Math.floor(r()*c.length)];G.move(p,u,{r:t[0],c:t[1]})}},
 // follows the badges: buys pairs first, gives items away, levels with spare gold, strongest team on the board
 badge(G,p){for(let k=0;k<12;k++){const own=id=>p.units.filter(u=>u.id===id).length;const L=p.shop.map((id,i)=>[id,i]).filter(x=>x[0]&&X.U[x[0]].cost<=p.gold).sort((a,b)=>own(b[0])-own(a[0]));if(!L.length)break;if(!G.buy(p,L[0][1])){const b=G.bench(p).sort((a,b)=>a.star-b.star||own(a.id)-own(b.id))[0];if(!b||b.star>1)break;G.sell(p,b)}}if(p.gold>=8)G.buyXp(p);G.fill(p);for(let i=p.items.length-1;i>=0;i--){const u=G.board(p).find(u=>u.items.length<2);if(u)G.equip(p,i,u)}}};
kinds.bot=(G,p)=>{p.bot=true;G.bot(p);p.bot=false};
for(const k in kinds){const pl=[];let rd=0;for(let g=0;g<N;g++){const r=X.seeded(S+g*7),G=new X.Game(r,B),me=G.P[0],sd=G.side.bind(G);G.side=p=>{const s=sd(p);s.bot=true;return s};while(!G.over&&me.hp>0&&G.round<60){if(me.pickLead)G.lead(me,me.pickLead[0]);if(me.offer)G.choose(me,me.offer[0]);kinds[k](G,me,r);G.resolve();if(!G.over&&me.hp>0)G.start()}pl.push(me.place||1);rd+=G.round}
 out[k]={avg:+(pl.reduce((a,b)=>a+b)/N).toFixed(2),win:Math.round(100*pl.filter(x=>x===1).length/N),top4:Math.round(100*pl.filter(x=>x<=4).length/N),rounds:Math.round(rd/N)}}
console.log('bias',B,JSON.stringify(out));
