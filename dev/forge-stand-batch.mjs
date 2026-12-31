// Measures site/card-stand.js on real art: every standing figure is put on plain backgrounds and cut out again, then compared
// with the original; every rectangular card picture must stay a card. usage: node dev/forge-stand-batch.mjs <url> <cdp port> <outDir>
import { writeFile } from 'node:fs/promises'; import { browser } from './forge-stand-cdp.mjs';
const [, , url, port, out] = process.argv, b = await browser({ url, port: +port, out });
const run = async (bg, step = 1) => b.ev(`
  const ids=(await (await fetch('stand-assets.js')).text()).match(/asset_naia_\\d+/g).filter((_,i)=>i%${step}===0), rows=[];
  for(const id of ids){ const f=new Image(); f.src='assets/stand/'+id+'.webp'; await f.decode();
    const w=f.width+120,h=f.height+90,c=Object.assign(document.createElement('canvas'),{width:w,height:h}),g=c.getContext('2d',{willReadFrequently:true});
    g.drawImage(f,60,45); const T=g.getImageData(0,0,w,h).data; g.globalCompositeOperation='destination-over';
    const bg=${JSON.stringify(bg)}; if(Array.isArray(bg)){ const l=g.createLinearGradient(0,0,w*.3,h); l.addColorStop(0,bg[0]); l.addColorStop(1,bg[1]); g.fillStyle=l;} else g.fillStyle=bg; g.fillRect(0,0,w,h);
    const j=await new Promise(r=>c.toBlob(r,'image/jpeg',.88)), i=await createImageBitmap(j); g.globalCompositeOperation='source-over'; g.drawImage(i,0,0);
    const d=g.getImageData(0,0,w,h), t=performance.now(), r=TheiaCardStand.cut(d.data,w,h), ms=performance.now()-t; let eat=0,left=0,on=0,edge=0,ne=0;
    for(let p=3;p<T.length;p+=4){ const a=T[p]; if(a>230){on++; if(d.data[p]<128&&r.kind!=='card')eat++;} else if(a<20){ if(d.data[p]>128&&r.kind!=='card')left++; } else {ne++; edge+=Math.abs(a-d.data[p])/255;} }
    rows.push({id,kind:r.kind,why:r.why,eat:+(eat/on*100).toFixed(2),left:+(left/on*100).toFixed(2),edge:+(edge/ne).toFixed(3),rest:+(r.rest*100).toFixed(1),weak:+(r.weak*100).toFixed(1),pocket:+(r.pocket*100).toFixed(1),even:r.even,ms:Math.round(ms)}); }
  return rows;`);
const all = {};
for (const bg of ['#ffffff', '#f2f0ec', '#101014', '#7fc8a0', ['#cfe2f5', '#f6dce6'], ['#303a60', '#8a6a90']]) {
  const r = all[bg] = await run(bg), ok = r.filter(x => x.kind === 'plain'), p = (k, q) => { const s = ok.map(x => x[k]).sort((a, b) => a - b); return s[Math.floor(s.length * q)] ?? '-'; };
  const why = {}; r.forEach(x => { const k = x.kind === 'plain' ? 'figure' : x.why; why[k] = (why[k] || 0) + 1; });
  console.log(String(bg), JSON.stringify(why), 'eaten% p50/p90/max', p('eat', .5), p('eat', .9), p('eat', .9999), 'left%', p('left', .5), p('left', .9), p('left', .9999), 'edge', p('edge', .5), 'ms', p('ms', .5), p('ms', .9999));
  console.log('   flat share p50/max', p('even', .5)?.toFixed?.(2), p('even', .9999)?.toFixed?.(2), 'cards', r.filter(x => x.kind === 'card').map(x => x.id.slice(-4) + ':' + x.pocket).join(' '));
  console.log('   worst eaten', ok.sort((a, b) => b.eat - a.eat).slice(0, 6).map(x => `${x.id.slice(-4)}:${x.eat}/r${x.rest}/w${x.weak}/p${x.pocket}`).join(' '));
}
const cards = await b.ev(`const o=[]; for(const c of Core.adventureCards().filter(c=>/custom-cards/.test(c.art||''))){ const r=await TheiaCardStand.make(await (await fetch(c.art)).blob()); o.push({id:c.id,kind:r.kind,why:r.why}); } return o;`);
const n = {}; cards.forEach(c => { const k = c.kind === 'card' ? c.why : c.kind; n[k] = (n[k] || 0) + 1; }); console.log('card pictures', JSON.stringify(n), cards.filter(c => c.kind !== 'card').map(c => c.id).join(' '));
await writeFile(out + '/batch.json', JSON.stringify({ all, cards })); console.log(b.errors.length ? b.errors : 'page errors: 0'); await b.close();
