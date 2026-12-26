const strip=t=>(t||'').replace(/<br>|<\/?row>/g,' ').replace(/<[^>]+>/g,'').replace(/%i:\w+%/g,'').replace(/\s+/g,' ').trim();
(async()=>{const j=await(await fetch('https://raw.communitydragon.org/latest/cdragon/tft/ko_kr.json')).json();const by=Object.fromEntries(j.items.map(i=>[i.apiName,i]));const o=[];
for(const i of j.items){const c=i.composition||[];if(c.length!==2||!/^TFT_Item_/.test(i.apiName)||c.some(x=>/Spatula|FryingPan/.test(x)))continue;const e=i.effects||{};const st=Object.entries(e).filter(([k,v])=>/^(AD|AP|AS|Health|Armor|MagicResist|CritChance|Mana|BonusDamage|StatOmnivamp|Durability)$/.test(k)).map(([k,v])=>k+Math.round(v*100)/100).join(' ');
 o.push(`${i.name}=${c.map(x=>by[x]?.name||x).join('+')} | ${st} | ${strip(i.desc).replace(/@([^@]+)@/g,(m,k)=>{const n=k.split('*')[0];return e[n]!=null?Math.round(e[n]*(k.includes('*100')?100:1)*100)/100:'?'}).slice(0,150)}`)}
console.log(o.join('\n'));
const S=j.setData.find(s=>s.mutator==='TFTSet18')||j.setData.find(s=>s.mutator==='TFTSet17');const R={};for(const c of S.champions)if(c.traits.length&&c.cost<=5){const k=c.cost+' '+(c.role||'');const b=R[k]=R[k]||{n:0,hp:0,d:0,as:0,m:0,rg:0};b.n++;for(const[x,y]of[['hp','hp'],['d','damage'],['as','attackSpeed'],['m','mana'],['rg','range']])b[x]+=c.stats[y]||0}
console.log(Object.entries(R).sort().map(([k,b])=>`${k} n${b.n} hp${b.hp/b.n|0} ad${b.d/b.n|0} as${(b.as/b.n).toFixed(2)} mana${b.m/b.n|0} rg${(b.rg/b.n).toFixed(1)}`).join('\n'));
const V=j.setData.filter(s=>/^TFTSet1[3-8]$/.test(s.mutator));for(const s of V)console.log('#',s.number,s.traits.filter(t=>t.effects.some(e=>e.minUnits>=7)).map(t=>t.name+': '+strip(t.desc).slice(0,130)).join(' ; '));
})()
