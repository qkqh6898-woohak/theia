// each new item does what its text says (small fixed fights)
const X=require('../../site/chess.js'),mk=(A,B,s=1)=>new X.Fight({units:A,bless:[]},{units:B,bless:[]},X.seeded(s));
const U=(id,it,r=0,c=2)=>({id,star:2,items:it,r,c}),ok=(n,v)=>console.log(v?'ok ':'BAD',n);
let f=mk([U('eng',['ef'])],[U('ice',[])]);ok('helm',f.U[0].helm===8);
f=mk([U('ice',['ce','cd'])],[U('ass',[])]);let u=f.U[0];f.dmg(f.U[1],u,1e6);ok('revive+shield',u.hp>0&&u.sh>0&&!u.ward);
f=mk([U('ice',['be','bc'])],[U('ass',[])]);u=f.U[0];u.hp=u.max*.5;f.U[1].hp=1;f.raw(u,f.U[1],50);ok('reap on thorns',u.hp>u.max*.7);
f=mk([U('mage',['df'])],[U('ice',[])]);f.dmg(f.U[0],f.U[1],1,1);ok('sap',Math.abs(f.U[1].sapT-3)<.01);
f=mk([U('mage',['de'])],[U('ice',[])]);u=f.U[0];u.hp=10;f.cast(u,f.U[1]);ok('book',u.hp>u.max*.14);
f=mk([U('ice',['cf'])],[U('eng',[])]);let m=0;for(let i=0;i<2000;i++){f.ev=[];f.U[0].hp=f.U[0].max;f.dmg(f.U[1],f.U[0],1);m+=f.ev.some(e=>e.t==='miss')}ok('dodge '+m/20+'%',Math.abs(m/2000-.2)<.04);
f=mk([U('eng',['ff'])],[U('ice',[])]);ok('crit',Math.abs(f.U[0].crit-.52)<.001&&Math.abs(f.U[0].cd2-1.85)<.001);
f=mk([U('eng',['ae'])],[U('ice',[])]);ok('bulk',f.U[0].bulk===.02);f=mk([U('eng',['ee'])],[U('ice',[])]);ok('regen',Math.abs(f.U[0].rgn-.015)<1e-9);
// a save from the version before
const old=require(process.argv[2]),g=new old.Game(old.seeded(5));g.bot(g.P[0]);for(let i=0;i<9;i++){g.resolve();g.start()}const o=JSON.parse(JSON.stringify(g.pack())),n=X.Game.load(o,X.seeded(3)),T={1:72,2:66,3:54,4:40,5:30};
const tot=id=>n.pool[id]+n.P.reduce((a,p)=>a+(p.hp>0?p.units.filter(u=>u.id===id).reduce((s,u)=>s+3**(u.star-1),0)+p.shop.filter(x=>x===id).length:0),0);
ok('old save pool',Object.keys(X.U).filter(i=>n.pool[i]!=null).every(id=>tot(id)===T[X.U[id].r]));for(let i=0;i<8&&!n.over;i++){n.resolve();n.start()}ok('old save plays on',n.round>10);
