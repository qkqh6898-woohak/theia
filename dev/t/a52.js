// a full bench plus two 3-grade knights: a sent third one must not land off the bench
const X=require('../../site/chess.js');const G=new X.Game(X.seeded(5),2,'co'),[a,b]=G.P;const ids=Object.keys(X.U);let k=9000;
const mk=(id,star,b)=>({uid:k++,id,star,items:[],r:null,c:null,b});
b.units=[mk(ids[0],3,0),mk(ids[0],3,1),...[2,3,4,5,6,7].map(i=>mk(ids[i],1,i))];const u=mk(ids[0],3,0);a.units=[u];a.out=u;a.units=[];const g=b.gold;
const got=G.deliver();console.log(JSON.stringify({got,bench:b.units.map(x=>x.b),n:b.units.length,gold:[g,b.gold],out:a.out}));
