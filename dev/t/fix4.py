import re
p='site/chess-ui.js'; s=open(p,encoding='utf-8',newline='').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:70]); s=s.replace(a,b)
r("D.w = pvp ? [A.units, B.units] : null;","D.w = pvp ? structuredClone([A.units, B.units]) : null;")
r("const dh = D.role ? 0 : me.hp - D.hp; mark0();","const dh = me.hp - D.hp; mark0();")
r("const dh = D.role ? num(o.dh, -99, 99) : 0;","const dh = num(o.dh, -999, 999), h0 = me.hp;")
r("G.sync(p.i, n, d, dh); for (const k in d) D.pool[k] += d[k];","G.sync(p.i, n, d, dh); D.hp += me.hp - h0; for (const k in d) D.pool[k] += d[k];")
r("  function lead() { const b = $('#cld')","  const more = e => { const f = () => e.classList.toggle('more', e.scrollTop + e.clientHeight < e.scrollHeight - 8); e.onscroll = f; f(); }; // a small arrow while a list goes on below\n  function lead() { const b = $('#cld')")
r("    const g = G.income(me); $('#cgold')","    more($('#ci')); more($('#ct')); const g = G.income(me); $('#cgold')")
open(p,'w',encoding='utf-8',newline='').write(s)
p='site/chess.js'; s=open(p,encoding='utf-8',newline='').read()
r("for (const it of x.items) if (k.items.length < 2) k.items.push(it); else p.items.push(it);","for (const it of x.items) this.give(p, k, it);")
r("    equip(p, k, u) {","    give(p, u, it) { const j = it.length === 1 ? u.items.findIndex(x => x.length === 1) : -1; if (j >= 0) u.items[j] = fuse(u.items[j], it); else if (u.items.length < 2) u.items.push(it); else p.items.push(it); }\n    equip(p, k, u) {")
r("this.heal(u, u.max * .33 * q)","this.heal(u, u.max * .45 * q)")
r("s > Math.min(1.3, A.length * .5)","s > Math.min(1, A.length * .38)")
open(p,'w',encoding='utf-8',newline='').write(s)
a=open('codex/a36.txt',encoding='utf-8-sig').read(); css=re.search(r"```css\n(.*?)```",a,re.S)[1]; tx=re.search(r'"gotSold".*',a)[0]
p='site/duo-text.js'; s=open(p,encoding='utf-8',newline='').read(); i=s.index(' "got":'); s=s[:i]+' '+tx+'\n'+s[i:]; open(p,'w',encoding='utf-8',newline='').write(s)
p='site/land2.css'; s=open(p,encoding='utf-8',newline='').read(); s+='\n/* codex/a36.txt */\n'+css; open(p,'w',encoding='utf-8',newline='').write(s)
