import re
p='site/chess-ui.js'; s=open(p,encoding='utf-8',newline='').read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:60]); s=s.replace(a,b)
r("function done() { if (!f) save(); later(); draw(); }","function done() { if (me.hp > 0 && !G.over) save(); later(); draw(); } // also in battle: what was bought stays bought, the round is simply fought again")
r("if (!mine || !x) return end(); banner(x); D && (D.wait = 1);","if (!mine || !x) return end(); D && (D.wait = 1); draw(); banner(x); // the shop and gold on screen are already the next round's\n   ")
r("<p>장착할 기사를 선택하세요.</p>`; }","${f ? '' : '<p>장착할 기사를 선택하세요.</p>'}`; }")
r("(!D.pvp && !D.res)) return;","!D.res) return;")
r("function settle2() { // host: both fights are over","function settle2() { // host: both phones saw their fight end (the partner's last purchases come with that message)")
r("aim = false; root.classList.remove('aiming', 'dragging'); els.clear(); root.hidden = false;","aim = false; grew = 0; root.classList.remove('aiming', 'dragging'); els.clear(); root.hidden = false;")
open(p,'w',encoding='utf-8',newline='').write(s)
p='site/chess.js'; s=open(p,encoding='utf-8',newline='').read()
r("this.ev.push({ t: 'hit', a, b, d, crit, sk });\n" if "this.ev.push({ t: 'hit', a, b, d, crit, sk });\n" in s else "this.ev.push({ t: 'hit', a, b, d, crit, sk });\r\n","this.ev.push({ t: 'hit', a, b, d, crit, sk }); const gone = b.hp <= 0;\n")
r("if (b.hp <= 0) this.fall(b);\n    }\n    fall","if (gone) this.fall(b);\n    }\n    fall") if "\r\n" not in s else r("if (b.hp <= 0) this.fall(b);\r\n    }\r\n    fall","if (gone) this.fall(b);\r\n    }\r\n    fall")
open(p,'w',encoding='utf-8',newline='').write(s)
