// public trait tables per season, read once, only a summary is kept
(async()=>{const j=await(await fetch('https://raw.communitydragon.org/latest/cdragon/tft/ko_kr.json')).json();const o=[];
for(const s of j.setData.sort((a,b)=>a.number-b.number)){if(!/^TFTSet\d+(_\d)?$/.test(s.mutator||''))continue;
 const C=s.champions.filter(c=>c.traits.length&&c.cost<=6);o.push(`\n## ${s.number} ${s.name} ${s.mutator} units ${C.length}`);
 o.push(s.traits.map(t=>`${t.name}[${t.effects.map(e=>e.minUnits).join('/')}]${C.filter(c=>c.traits.includes(t.name)).length}`).join(', '))}
require('fs').writeFileSync('raw/tft_sets.txt',o.join('\n'));console.log(o.join('\n').slice(0,14000));
const last=j.setData.filter(s=>/^TFTSet\d+$/.test(s.mutator)).sort((a,b)=>b.number-a.number)[0];const by={};for(const c of last.champions){if(c.traits.length&&c.cost<=5){const b=by[c.cost]=by[c.cost]||{n:0,hp:0,d:0,a:0};b.n++;b.hp+=c.stats.hp||0;b.d+=c.stats.damage||0;b.a+=c.stats.armor||0}}
console.log('\nstats',last.number,Object.entries(by).map(([k,b])=>`${k}:n${b.n} hp${b.hp/b.n|0} ad${b.d/b.n|0} ar${b.a/b.n|0}`).join(' '));
})().catch(e=>console.log('ERR',e.message))
