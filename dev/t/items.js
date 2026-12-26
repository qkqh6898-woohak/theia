// which finished item helps each knight most: same random 5v5 (2-grade), only the item changes
const X=require('../../site/chess.js'),K=+process.argv[2],N=+process.argv[3]||300,ids=Object.keys(X.U).filter(k=>X.U[k].grp),I=Object.keys(X.ITEMS).filter(i=>i.length===2);
const id=ids[K];if(!id)process.exit();const R={};
const team=(rnd,must)=>{const P=ids.filter(x=>x!==must).sort(()=>rnd()-.5).slice(0,must?4:5);if(must)P.unshift(must);const o=[];const c=[0,0,0];for(const k of P){const r=X.CM[X.U[k].cls].rg<=1?0:2;const cs=[2,3,1,4,0,5];o.push({id:k,star:2,items:[],r,c:cs[c[r]++]})}return o};
for(let n=0;n<N;n++){const s=n*7919+K,r=X.seeded(s),A=team(r,id),B=team(r);for(const i of ['',...I]){A[0].items=i?[i]:[];const f=new X.Fight({units:A.map(u=>({...u})),bless:[]},{units:B.map(u=>({...u,items:[]})),bless:[]},X.seeded(s+1)).run();R[i||'-']=(R[i||'-']||0)+(f.over==='A'?1:f.over==='draw'?.5:0)}}
console.log(id,Object.entries(R).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+Math.round(v/N*100)).join('  '));
