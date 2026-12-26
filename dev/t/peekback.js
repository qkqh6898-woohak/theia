// guest scouts the host; the host reloads: scouting must show the new state. And a guest whose replay is behind must stop when the result shows.
window.peekback=async()=>{await meet('vs');const t0=Date.now();while(!(U(0).G&&U(1).G&&!U(1).D.sync)&&Date.now()-t0<15000)await zz(60);await zz(1500);
 const d=W(1).document,b=d.querySelector('#cp [data-p="0"]');b.click();await zz(300);const a=d.querySelector('#cpan').innerText.replace(/\n/g,' ');
 const p=back(0,6000);await p;await zz(2500);U(0).G.P[0];const c=d.querySelector('#cpan').innerText.replace(/\n/g,' ');return{before:a,after:c,hidden:d.querySelector('#cpan').hidden,gold:U(1).G.P[0].gold,errs:[0,1].map(i=>W(i).errs)}};
