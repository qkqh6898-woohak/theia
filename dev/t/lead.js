// how often each commander skill fires, when, and how much it wins
const X=require('../../site/chess.js'),S=+process.argv[2],N=+process.argv[3]||25,o={};
for(let g=0;g<N;g++){const G=new X.Game(X.seeded(S+g));G.P[0].bot=true;G.bot(G.P[0]);
 while(!G.over&&G.round<60){const d=new Map();for(const m of G.M){const f=G.fight(m);const u0=[...f.uses];const at=[null,null];while(!f.over){const b=[...f.uses];f.step(.1);f.ev.length=0;for(const s of[0,1])if(f.uses[s]<b[s]&&at[s]==null)at[s]=f.t;}
  if(m[1])for(const s of[0,1]){const k=m[s].lead;const q=o[k]=o[k]||{n:0,fired:0,t:0,win:0};q.n++;if(at[s]!=null){q.fired++;q.t+=at[s];}if(f.over===(s?'B':'A'))q.win++;}d.set(m,f);}G.resolve(d);if(!G.over)G.start();}}
console.log(JSON.stringify(o));
