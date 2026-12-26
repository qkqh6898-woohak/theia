import re,json
a=open('codex/a105.txt',encoding='utf-8').read()
css=re.search(r"```css\n(.*?)```",a,re.S)[1];J=json.loads(re.search(r"```json\n(.*?)```",a,re.S)[1])
p='site/chess.js';s=open(p,encoding='utf-8',newline='').read()
for k,v in J.items():
    q=lambda t:"'"+t.replace('·',' · ' if '%·' in t else '·').replace('공격력 · 체력','공격력·체력')+"'"
    def f(m):
        n=len(m[2].split(','));assert n==len(v['d']),k
        return m[1]+m[2]+f"], c: {q(v['c'])}, d: ["+', '.join(map(q,v['d']))+'] }'
    s,n=re.subn(rf"(    {k}: \{{ n: '[^']+', at: \[)([^\]]*)\], d: \[.*?\] \}}",f,s);assert n==1,k
s=s.replace('// trait text: [need, text]','// at: knights needed per step, c: what every step shares, d: one line per step')
open(p,'w',encoding='utf-8',newline='').write(s)
p='site/chess-ui.js';s=open(p,encoding='utf-8',newline='').read()
i=s.index("    $('#ct').innerHTML = ld + (T.length");j=s.index("    $('#ct').querySelectorAll('button').forEach(b => b.onclick = () => trait")
new='''    const row = t => {
      const d = X.TRAITS[t.k], top = d.at[d.at.length - 1], nx = d.at.find(a => a > t.v) || top, near = d.at[t.lv] === t.v + 1;
      const label = `${d.n} ${t.v}/${nx}, ${t.lv ? `${t.lv}단계 켜짐` : '꺼짐'}${near ? ', 다음 단계까지 1명' : ''}`;
      return `<button class="tr ${t.lv ? `act s${t.lv}${t.v >= top ? ' max' : ''}` : 'off'}${near ? ' near' : ''}" data-t="${t.k}" aria-label="${label}"><i class="hex">${ico('t-' + t.k, 'trait-icon')}</i><b>${t.v}<s>/${nx}</s></b>${t.lv ? `<span>${d.n}</span>` : ''}</button>`;
    }, offs = T.filter(t => !t.lv);
    // live traits get a row each, the rest share a grid of icons
    $('#ct').innerHTML = ld + (T.length ? T.filter(t => t.lv).map(row).join('') + (offs.length ? `<div class="offs">${offs.map(row).join('')}</div>` : '') : '<span class="dim">기사를 배치하면 속성·직업·진영 시너지가 보여요.</span>');
'''
s=s[:i]+new+s[j:]
o="b = `${d.d.map((t, i) => `<p class=\"${now === i + 1 ? 'hot' : ''}\">${d.at[i]}종 · ${t}</p>`).join('')}<div class=\"pfs\">"
assert s.count(o)==1
s=s.replace(o,"b = `<p class=\"tc\">${d.c}</p><ol class=\"tsteps\">${d.d.map((t, i) => `<li class=\"s${i + 1} ${now === i + 1 ? 'hot' : ''}\"><b>${d.at[i]}</b>${t}</li>`).join('')}</ol><div class=\"pfs\">")
open(p,'w',encoding='utf-8',newline='').write(s)
for n in '1234': css=css.replace(f'.tr.on.t{n}',f'.tr.act.s{n}')
css=css.replace('.tr.on:is(.t4,.max)','.tr.act:is(.s4,.max)').replace('.tr.on','.tr.act').replace('500 10px/1 system-ui,sans-serif','500 10px/1 inherit').replace('teia-sheen','theia-sheen')
css=css.replace('font:500 10px/1 inherit;','font-size:10px; font-weight:600; line-height:1; min-height:0;')
css+='''#app #chess#chess #ct .tr::before { display:none; }
#app #chess#chess #ct .tr.act::after { display:none; }
#app #chess#chess #ct .tr.off { height:18px; }
#app #chess#chess #ct .tr.act { height:19px; }
#app #chess#chess #cpan .tc { color:#e6ded4; }
#app #chess#chess #cpan .tsteps { list-style:none; margin:2px 0 4px; padding:0; }
#app #chess#chess #cpan .tsteps li { display:flex; gap:6px; align-items:baseline; color:#c9cfda; }
#app #chess#chess #cpan .tsteps li b { flex:0 0 14px; text-align:right; color:inherit; }
#app #chess#chess #cpan .tsteps li.hot { color:#ffe391; font-weight:700; }
'''
p='site/arena.css';c=open(p,encoding='utf-8',newline='').read()
c+='\n/* 2.8.0: live traits as short rows, sleeping traits as a grid of icons (look by Codex a105) */\n'+css
open(p,'w',encoding='utf-8',newline='').write(c)
