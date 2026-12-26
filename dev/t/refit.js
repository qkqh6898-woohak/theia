// changing items during a fight gives the same numbers as wearing them from the start
const X=require('../../site/chess.js'),I=Object.keys(X.ITEMS).filter(i=>i!=='x'&&!i.includes('g'));let bad=0,n=0;
const side=(items)=>({units:[{id:'argo',star:2,items,r:0,c:2,uid:1},{id:'nyx',star:1,items:['aa'],r:0,c:3,uid:2},{id:'elf',star:1,items:[],r:2,c:3,uid:3}],bless:[],lead:null,uses:0});
for(const a of I)for(const b of [null,...I]){const L=b?[a,b]:[a];const f=new X.Fight(side([]),side([]),X.seeded(3)),g=new X.Fight(side(L),side([]),X.seeded(3));f.refit(0,1,L);const u=f.U[0],v=g.U[0];n++;
 for(const k of ['atk','max','hp','iv','crit','dr','sk','ls','rgn','cd2','bulk','reap','dodge','book','sap','rg','giant','chain','thorn','storm','ward','rev','mana'])if(Math.abs(u[k]-v[k])>1e-9){bad++;if(bad<8)console.log(L.join(),k,u[k],v[k])}
 f.refit(0,1,[]);const w=new X.Fight(side([]),side([]),X.seeded(3)).U[0];for(const k of ['atk','max','hp','iv','ward','rev','rg'])if(Math.abs(u[k]-w[k])>1e-9){bad++;if(bad<8)console.log('off',L.join(),k,u[k],w[k])}
 f.refit(0,1,L);f.run()}
{const f=new X.Fight(side([]),side([]),X.seeded(3)),u=f.U[0];u.hp=200;for(let i=0;i<10;i++){f.refit(0,1,['ce','ee']);f.refit(0,1,[])}console.log('hp after 10 swaps',u.hp)}
console.log('refit',n,'bad',bad);
const G=new X.Game(X.seeded(1),0),p=G.P[0];p.items=['a','b','x','c'];console.log(G.combine(p,0,1),p.items.join(),G.combine(p,1,2),G.combine(p,0,0));p.units=[{uid:9,id:'ice',star:1,items:['ab','c'],r:0,c:0,b:null}];console.log(G.equip(p,1,p.units[0]),p.items.join(),p.units[0].items.length);
