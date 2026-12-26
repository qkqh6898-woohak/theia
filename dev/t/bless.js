// average final place (1 best) of every blessing by the round it was taken, and of every commander skill
const X=require(process.argv[4]||'../../site/chess.js'),S=+process.argv[2],N=+process.argv[3]||30,o={},t0=Date.now();
const add=(k,p)=>{const q=o[k]=o[k]||[0,0];q[0]++;q[1]+=p;};
for(let g=0;g<N&&Date.now()-t0<95000;g++){const G=new X.Game(X.seeded(S*1000+g));G.P[0].bot=true;G.bot(G.P[0]);const T=new Map();const L=G.P.map(p=>p.lead);
 const scan=()=>{for(const p of G.P)for(const b of p.bless){const k=p.i+b;if(!T.has(k))T.set(k,[p.i,b,G.round]);}};scan();
 while(!G.over&&G.round<60){const d=new Map();for(const m of G.M){const f=G.fight(m);while(!f.over){f.step(.1);f.ev.length=0;}d.set(m,f);}G.resolve(d);if(!G.over){G.start();scan();}}
 const pl=G.P.map(p=>p.place||1);G.P.forEach((p,i)=>add('L '+L[i],pl[i]));for(const [i,b,r] of T.values()){add('B '+b,pl[i]);add('B'+(r<6?4:r<12?10:16)+' '+b,pl[i]);}}
console.log(JSON.stringify(o));
