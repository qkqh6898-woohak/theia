// same team on both sides, no commander: A should win about half. arg3=1 tests alternating turn order
const X=require('../../site/chess.js'),S=+process.argv[2],N=+process.argv[3]||12;let a=0,n=0,dr=0;
for(let g=0;g<N;g++){const G=new X.Game(X.seeded(S+g));G.P[0].bot=true;G.bot(G.P[0]);while(!G.over&&G.round<60){if([5,10,16,20].includes(G.round))for(const p of G.alive()){const s=G.side(p);for(let k=0;k<12;k++){const f=new X.Fight({...s,lead:null},{...s,lead:null},X.seeded(S*77+g*991+p.i*37+k));while(!f.over){f.step(.05);f.ev.length=0}n++;if(f.over==='A')a++;else if(f.over==='draw')dr++;}}G.resolve();if(!G.over)G.start();}}
console.log(a,n,(100*a/n).toFixed(1)+'%',dr);
