// real rosters of two different players, each pair fought from both seats, commander skills on: does seat A win more than half?
const X=require('../../site/chess.js'),S=+process.argv[2],N=+process.argv[3]||10;let a=0,n=0;
for(let g=0;g<N;g++){const G=new X.Game(X.seeded(S+g));G.P[0].bot=true;G.bot(G.P[0]);while(!G.over&&G.round<60){if(G.round%3===1&&!G.mon){const L=G.alive();for(let i=0;i+1<L.length;i+=2){const p=G.side(L[i]),q=G.side(L[i+1]);for(let k=0;k<6;k++)for(const[x,y]of[[p,q],[q,p]]){const f=new X.Fight(x,y,X.seeded(S*77+g*991+i*37+k+G.round*7));while(!f.over){f.step(.05);f.ev.length=0}n++;if(f.over==='A')a++;}}}G.resolve();if(!G.over)G.start();}}
console.log(a,n,(100*a/n).toFixed(1)+'%');
