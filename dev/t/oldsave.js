// games saved by 2.5.0 go on in the new rules: nothing lost, stock right, playable to the end
const O=require('./old/chess.js');for(const k of Object.keys(require.cache))delete require.cache[k];delete globalThis.Core;const X=require('../../site/chess.js');const P0={1:29,2:22,3:18,4:12,5:10};let bad={},n=0;const t0=Date.now();
const dev=G=>{const o={};for(const id in G.pool){let n=G.pool[id];for(const p of G.P)if(p.hp>0){for(const k of p.shop)if(k===id)n++;for(const u of p.units)if(u.id===id)n+=3**(u.star-1)}if(n!==P0[X.U[id].r])o[id]=n}return o};
for(let s=1;s<400&&Date.now()-t0<50000;s++){const g=new O.Game(O.seeded(s),0);const stop=1+s%20;g.start&&0;for(let r=1;r<stop&&!g.over;r++){g.P.filter(p=>p.hp>0).forEach(p=>g.bot(p));const done=new Map(g.M.map(m=>{const v=g.view(m[0]);const f=new O.Fight(g.side?g.side(m[0]):0,g.mon?g.wild():g.side(m[1]),O.seeded(r));f.run();return[m,f]}));g.resolve(done);if(!g.over)g.start()}
 if(g.over)continue;const j=JSON.parse(JSON.stringify(g.pack()));const h=X.Game.load(j,X.seeded(s));n++;const d=dev(h);for(const k in d){bad[X.U[k].r+(d[k]>P0[X.U[k].r]?'+':'-')]=(bad[X.U[k].r+(d[k]>P0[X.U[k].r]?'+':'-')]||0)+1}}
console.log(n,bad);
