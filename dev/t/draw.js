const C=require('../../site/core.js'),X=require('../../site/chess.js');let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
const tier=Object.fromEntries(Object.values(X.U).map(u=>[u.id,u.r]));const N=+process.argv[2]||150;
const run=(st,lv,evo)=>{C.BASE[st]=lv;let w=0;for(let i=0;i<N;i++){const s=C.newSave(0);const d=C.draw(s,st,tier,X.ODDS,rnd);if(d.team.length!==5||new Set(d.team).size!==5)throw 1;const b=new C.Battle(d,st,rnd);let k=0;while(!b.over&&k++<4000)b.step(.05);w+=b.over==='win'}return w/N};
if(process.argv[3]){console.log(C.STAGES.map((_,st)=>`${st+1}:L${C.BASE[st]}=${Math.round(100*run(st,C.BASE[st]))}`).join(' '))}
else for(let st=0;st<15;st++){const r=[];for(let lv=1;lv<=40;lv+=st<3?1:2){const w=run(st,lv);r.push(lv+':'+Math.round(w*100));if(w>.9)break}console.log(st+1,r.slice(-9).join(' '))}
