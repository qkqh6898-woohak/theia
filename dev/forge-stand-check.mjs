// Drives the real card workshop: forges a card from every test picture (dev/forge-stand-pics.py), puts them in the team, fights,
// then checks old records, reload and removal. usage: node dev/forge-stand-check.mjs <url> <cdp port> <picsDir> <outDir>
import { readdir } from 'node:fs/promises'; import { browser, zz } from './forge-stand-cdp.mjs';
const [, , url, port, pics, out] = process.argv, b = await browser({ url, port: +port, out }), { ev, shot, files, size } = b; let bad = 0;
const ok = (name, good, extra = '') => { if (!good) bad++; console.log((good ? 'ok   ' : 'FAIL ') + name + (extra === '' ? '' : ': ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)))); };
const want = { 1: 'alpha', 2: 'plain', 3: 'plain', 4: 'card', 5: 'card', 6: 'plain', 7: 'card', 8: 'card', 9: 'plain', 10: 'card', 11: 'plain' };
const DB = `const db=await new Promise((r,j)=>{const o=indexedDB.open('theia-card-studio');o.onsuccess=()=>r(o.result);o.onerror=()=>j(o.error)}); const run=(m,f)=>new Promise((r,j)=>{const t=db.transaction('cards',m),x=f(t.objectStore('cards'));t.oncomplete=()=>{db.close();r(x.result)};t.onerror=()=>j(t.error)});`;
const list = () => ev(`${DB} return (await run('readonly',s=>s.getAll())).map(r=>({id:r.id,name:r.name,stand:r.stand,kb:r.standBlob?Math.round(r.standBlob.size/1024):0,art:Core.BY[r.id]?.standArt||''}))`);
await ev(`Shell.S.cleared=7; Shell.save(); const x=q('#modal .rw-x'); x&&x.click(); q('#nav [data-v=map]').click(); await z(500);`);
const names = (await readdir(pics)).filter(f => /^\d+-/.test(f)).sort((a, c) => parseInt(a) - parseInt(c));
await ev(`q('#adventure-forge').click(); await z(400)`); await shot('w0-empty');
for (const f of names) {
  const n = parseInt(f), t = Date.now(); await files('.card-forge input[name=art]', [pics + '/' + f]);
  const note = await ev(`for(let i=0;i<100&&!q('.forge-stand-note').dataset.stand;i++) await z(40); await z(250); const f=q('.forge-figure'); return {k:q('.forge-stand-note').dataset.stand,t:q('.forge-stand-note').textContent,fig:!!f&&f.naturalHeight+'x'+f.naturalWidth}`);
  ok('note ' + f, note.k === want[n] && !!note.fig === (want[n] !== 'card'), { ...note, ms: Date.now() - t - 250 });
  await shot('w' + n);
  const saved = await ev(`const t=q('.card-forge input[name=title]'); t.value='시험 ${n}'; t.dispatchEvent(new Event('input',{bubbles:true})); q('[data-analyze]').click(); for(let i=0;i<200&&q('[data-save]').disabled;i++) await z(50); if(${n}===2) await z(200); return q('.forge-status').textContent`);
  if (n === 2) { await shot('w2-analysed'); await size(740, 360); await zz(300); await shot('w2-analysed-740'); await size(844, 390); }
  const done = await ev(`q('[data-save]').click(); for(let i=0;i<200&&!/저장 완료/.test(q('.forge-status').textContent);i++) await z(50); return q('.forge-status').textContent+'|'+q('.forge-stand-note').textContent`);
  ok('saved ' + f, /저장 완료/.test(done) && /단색이면/.test(done), saved + ' > ' + done.split('|')[0]);
}
let rows = await list(); const at = n => rows.find(r => r.name === '시험 ' + n);
ok('records', names.every(f => { const n = parseInt(f), r = at(n); return r.stand === want[n] && !!r.kb === (want[n] !== 'card') && !!r.art === (want[n] !== 'card'); }), rows.map(r => `${r.name} ${r.stand} ${r.kb}KB`).join(', '));
await ev(`q('.card-forge [data-close]').click()`);
const fight = async (name, ids, stage = 0) => {
  const r = await ev(`Shell.S.adventureTeam=${JSON.stringify(ids)}; Shell.save(); const nav=q('#nav [data-v=home]'); if(nav.offsetParent) nav.click(); else q('#bk').click(); await z(400); (q('#nav [data-v=map]').offsetParent?q('#nav [data-v=map]'):q('.lb [data-go=map]')).click(); await z(600); const st=document.querySelectorAll('[data-stage]')[${stage}]; st&&st.click(); await z(200); q('#go').click(); await z(2600); const H=q('.adv-field').getBoundingClientRect(); return [...document.querySelectorAll('.ally')].map(a=>{const i=a.querySelector('.adv-media'),r=a.getBoundingClientRect(); return a.className.replace('ally ','')+' '+(i.naturalWidth||i.videoWidth?'loaded':'EMPTY')+' '+Math.round(r.width)+'x'+Math.round(r.height)+'@'+Math.round(r.bottom-H.bottom)})`);
  ok(name, r.length === ids.length && !r.join().includes('EMPTY'), r.join(', ')); await shot(name); return r;
};
const quit = () => ev(`q('#quit').click(); await z(500); const y=[...document.querySelectorAll('#modal button')].find(b=>/나가기|포기|그만/.test(b.textContent)); y&&y.click(); await z(700); return q('#fight').hidden`);
const id = n => at(n).id;
for (const [w, h] of [[844, 390], [740, 360]]) { await size(w, h); await zz(300);
  await fight(`b-figures-${w}`, [id(1), id(2), 'asset_naia_0032', id(3), id(6)]); await quit();
  await fight(`b-cards-${w}`, [id(4), 'asset_naia_0092', id(5), id(7), id(8)]); await quit();
  await fight(`b-mixed-${w}`, [id(9), id(7), id(11), id(10), 'asset_naia_0012']); await quit(); }
await size(844, 390);
// an old record: no stand, no standBlob
await ev(`${DB} await run('readwrite',s=>{const g=s.getAll(); g.onsuccess=()=>{for(const r of g.result){delete r.stand; delete r.standBlob; s.put(r);}}; return g;})`);
ok('stripped', (await list()).every(r => !r.stand && !r.kb));
await b.go(); await zz(6000); rows = await list();
ok('old records filled on load', names.every(f => { const n = parseInt(f); return at(n).stand === want[n] && !!at(n).art === (want[n] !== 'card'); }), rows.map(r => `${r.name} ${r.stand} ${r.kb}KB`).join(', '));
const count = `let n=0; const old=TheiaCardStand.make; TheiaCardStand.make=(...a)=>{n++; return old(...a)}; await z(3500); return n`;
await b.go(); ok('second load makes nothing again', await ev(count) === 0); rows = await list(); ok('reload keeps figures', !!at(1).art && !!at(2).art);
await ev(`const x=q('#modal .rw-x'); x&&x.click();`); await fight('b-old-records', [id(1), id(2), id(3), id(6), id(4)]); await quit();
// removal: the figure lives inside the card's record; a card that goes while its figure is being made does not come back
await ev(`${DB} await run('readwrite',s=>{const g=s.get('${id(2)}'); g.onsuccess=()=>{const r=g.result; delete r.stand; delete r.standBlob; s.put(r);}; s.delete('${id(1)}'); return g;})`);
await b.go(); await ev(`const old=TheiaCardStand.make; TheiaCardStand.make=async(...a)=>{const r=await old(...a); ${DB} await run('readwrite',s=>s.delete('${id(2)}')); return r;}`); await zz(4000);
const left = await list(); ok('deleted cards stay deleted', left.length === names.length - 2, left.length);
// a failing figure never blocks saving
await ev(`TheiaCardStand.make=()=>Promise.reject(Error('x')); const x=q('#modal .rw-x'); x&&x.click(); q('#nav [data-v=map]').offsetParent?q('#nav [data-v=map]').click():q('.lb [data-go=map]').click(); await z(500); q('#adventure-forge').click(); await z(300)`);
await files('.card-forge input[name=art]', [pics + '/' + names[1]]);
ok('saves although the figure failed', /저장 완료/.test(await ev(`await z(500); q('[data-analyze]').click(); for(let i=0;i<200&&q('[data-save]').disabled;i++) await z(50); q('[data-save]').click(); for(let i=0;i<100&&!/저장 완료/.test(q('.forge-status').textContent);i++) await z(50); return q('.forge-status').textContent`)));
console.log(b.errors.length ? 'PAGE ERRORS\n' + b.errors.join('\n') : 'page errors: 0', '| failed checks:', bad); await b.close(); process.exitCode = bad ? 1 : 0;
