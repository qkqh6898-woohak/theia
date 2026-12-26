// how strong is a full trait team against random boards of the same size and stars
const X=require('../../site/chess.js'),r=X.seeded(7),ids=Object.keys(X.U);
const place=L=>{const m=L.map(id=>({id,star:2,items:[]})).sort((a,b)=>X.CM[X.U[a.id].cls].rg-X.CM[X.U[b.id].cls].rg);return m.map((u,i)=>({...u,r:Math.floor(i/6),c:i%6,uid:i+1}))};
const rnd=n=>{const a=ids.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a.slice(0,n)};
const out=[];for(const k in X.TRAITS){const M=ids.filter(i=>[X.U[i].el,X.U[i].cls,X.U[i].grp].includes(k));
 for(const n of X.TRAITS[k].at){for(const size of [Math.max(n,8)]){let w=0,N=120;for(let g=0;g<N;g++){const T=M.slice().sort(()=>r()-.5).slice(0,n),rest=rnd(30).filter(i=>!M.includes(i)).slice(0,size-n);
  const f=new X.Fight({units:place([...T,...rest]),bless:[]},{units:place(rnd(size)),bless:[]},r).run();w+=f.over==='A'?1:f.over==='draw'?.5:0}out.push(`${k}${n}/${size}:${(w/N).toFixed(2)}`)}}}
console.log(out.join(' '));
