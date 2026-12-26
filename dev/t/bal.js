// bots only: how often a side that fields each knight / trait wins (round 8 and later), and mean game length
const X=require('../../site/chess.js'),S=+process.argv[2],N=+process.argv[3]||20,A={},B={};let len=0;
const add=(o,k,w)=>{const e=o[k]=o[k]||[0,0];e[0]++;e[1]+=w};
for(let g=0;g<N;g++){const G=new X.Game(X.seeded(S*1000+g),2);G.P[0].bot=true;G.bot(G.P[0]);
 while(!G.over&&G.round<60){const done=new Map();for(const m of G.M){const f=G.fight(m).run();done.set(m,f);if(m[1]&&G.round>=8&&f.over!=='draw')[0,1].forEach(i=>{const w=(f.over==='A')===(i===0)?1:0;const L=G.board(m[i]);for(const u of L)add(A,u.id+u.star,w);for(const t of X.traits(L))if(t.lv)add(B,t.k+t.lv,w)})}
  G.resolve(done);if(!G.over)G.start();}len+=G.round}
console.log(JSON.stringify({A,B,len,N}));
