// how often each piece of advice fits a lost fight of the bots
const X=require('../../site/chess.js'),o={};let n=0;const inc=k=>o[k]=(o[k]||0)+1;
for(let g=0;g<40;g++){const G=new X.Game(X.seeded(9000+g));G.P[0].bot=true;G.bot(G.P[0]);while(!G.over&&G.round<40){const d=new Map();for(const m of G.M){const f=G.fight(m);while(!f.over){f.step(.1);f.ev.length=0;}d.set(m,f);if(m[1]&&f.over==='B'){n++;const w=f.first,S=f.S[0].units,s=w&&w.b.side===0&&S.find(u=>u.uid===w.b.uid);if(s&&w.t<=8&&X.CM[w.b.cls].rg>=3&&(s.r===0||S.every(u=>u.r>0))&&m[0].units.some(u=>X.U[u.id].cls==='knight'))inc('soft');if(m[1].lv-m[0].lv>=2)inc('low');if(m[0].gold>=60)inc('rich');}}G.resolve(d);if(!G.over)G.start();}}
console.log(n,o);
